interface ValidationResult {
  isValid: boolean;
  type: 'person' | 'radio' | 'unknown';
  id: string;
  entity?: any;
  error?: string;
}

interface ActionResult {
  action: 'checkout' | 'return' | 'conflict' | 'error';
  entity: any;
  message: string;
  requiresConfirmation?: boolean;
}

export class BarcodeProcessor {
  private cache = new Map<string, any>();
  private pendingActions: ActionResult[] = [];

  // Regex patterns for ID detection
  private static readonly RADIO_PATTERN = /^R(\d+)$/i;
  private static readonly PERSON_PATTERN = /^(\d+)$/;

  /**
   * Normalize and detect ID type from barcode input
   */
  static normalizeAndDetect(input: string): { type: 'person' | 'radio' | 'unknown'; id: string; normalizedId: string } {
    const trimmed = input.trim().toUpperCase();

    const radioMatch = this.RADIO_PATTERN.exec(trimmed);
    if (radioMatch) {
      return {
        type: 'radio',
        id: radioMatch[1],
        normalizedId: `R${radioMatch[1]}`
      };
    }

    const personMatch = this.PERSON_PATTERN.exec(trimmed);
    if (personMatch) {
      return {
        type: 'person',
        id: personMatch[1],
        normalizedId: personMatch[1]
      };
    }

    return {
      type: 'unknown',
      id: trimmed,
      normalizedId: trimmed
    };
  }

  /**
   * Validate ID against database schema and cache
   */
  async validateId(input: string): Promise<ValidationResult> {
    const detection = BarcodeProcessor.normalizeAndDetect(input);

    if (detection.type === 'unknown') {
      return {
        isValid: false,
        type: 'unknown',
        id: detection.normalizedId,
        error: `Invalid ID format: ${input}. Expected R### for radios or ### for persons.`
      };
    }

    // Check cache first
    const cacheKey = `${detection.type}:${detection.normalizedId}`;
    if (this.cache.has(cacheKey)) {
      const entity = this.cache.get(cacheKey);
      return {
        isValid: true,
        type: detection.type,
        id: detection.normalizedId,
        entity
      };
    }

    // Database lookup
    try {
      let entity;
      if (detection.type === 'radio') {
        entity = await window.databaseAPI.query(
          'SELECT * FROM radios WHERE id = ? AND active = 1',
          [detection.normalizedId]
        );
      } else {
        entity = await window.databaseAPI.query(
          'SELECT * FROM persons WHERE id = ? AND active = 1',
          [detection.normalizedId]
        );
      }

      if (!entity || entity.length === 0) {
        return {
          isValid: false,
          type: detection.type,
          id: detection.normalizedId,
          error: `${detection.type === 'radio' ? 'Radio' : 'Person'} ID ${detection.normalizedId} not found in database.`
        };
      }

      // Cache the result
      this.cache.set(cacheKey, entity[0]);

      return {
        isValid: true,
        type: detection.type,
        id: detection.normalizedId,
        entity: entity[0]
      };
    } catch (error) {
      return {
        isValid: false,
        type: detection.type,
        id: detection.normalizedId,
        error: `Database error: ${error.message}`
      };
    }
  }

  /**
   * Determine action based on current state and resolve conflicts
   */
  async determineAction(validation: ValidationResult): Promise<ActionResult> {
    if (!validation.isValid) {
      return {
        action: 'error',
        entity: null,
        message: validation.error!
      };
    }

    // Check current assignment status
    try {
      const currentAssignment = await window.databaseAPI.query(
        'SELECT * FROM radio_assignments WHERE person_id = ? OR radio_id = ? AND status = "active"',
        [validation.type === 'person' ? validation.id : null, validation.type === 'radio' ? validation.id : null]
      );

      if (currentAssignment && currentAssignment.length > 0) {
        // Conflict: Already checked out
        return {
          action: 'conflict',
          entity: validation.entity,
          message: `${validation.type === 'radio' ? 'Radio' : 'Person'} ${validation.id} is already checked out. Return automatically?`,
          requiresConfirmation: true
        };
      }

      // Available for checkout
      return {
        action: 'checkout',
        entity: validation.entity,
        message: `Ready to check out ${validation.type} ${validation.id}`
      };

    } catch (error) {
      return {
        action: 'error',
        entity: validation.entity,
        message: `Error checking assignment status: ${error.message}`
      };
    }
  }

  /**
   * Process barcode input through complete workflow
   */
  async processBarcode(input: string): Promise<ActionResult> {
    console.log('🔍 Processing barcode input:', input);

    // Step 1: Normalize and detect
    const detection = BarcodeProcessor.normalizeAndDetect(input);
    console.log('📋 ID Detection:', detection);

    // Step 2: Validate against database
    const validation = await this.validateId(input);
    console.log('✅ Validation result:', validation);

    if (!validation.isValid) {
      return {
        action: 'error',
        entity: null,
        message: validation.error!
      };
    }

    // Step 3: Determine action and handle conflicts
    const actionResult = await this.determineAction(validation);
    console.log('🎯 Action determined:', actionResult);

    return actionResult;
  }

  /**
   * Add action to pending batch
   */
  addToBatch(action: ActionResult): void {
    this.pendingActions.push(action);
  }

  /**
   * Get pending actions for preview
   */
  getPendingActions(): ActionResult[] {
    return [...this.pendingActions];
  }

  /**
   * Clear pending actions
   */
  clearBatch(): void {
    this.pendingActions = [];
  }

  /**
   * Commit batch actions to database
   */
  async commitBatch(): Promise<{ success: boolean; results: any[]; errors: string[] }> {
    const results = [];
    const errors = [];

    for (const action of this.pendingActions) {
      try {
        if (action.action === 'checkout') {
          // Create assignment record
          const result = await window.databaseAPI.query(
            'INSERT INTO radio_assignments (person_id, radio_id, day_number, checked_out_at, status) VALUES (?, ?, ?, ?, ?)',
            [
              action.entity.type === 'person' ? action.entity.id : null,
              action.entity.type === 'radio' ? action.entity.id : null,
              new Date().getDay(),
              new Date().toISOString(),
              'active'
            ]
          );
          results.push(result);
        } else if (action.action === 'return') {
          // Update assignment record
          const result = await window.databaseAPI.query(
            'UPDATE radio_assignments SET checked_in_at = ?, status = ? WHERE (person_id = ? OR radio_id = ?) AND status = "active"',
            [
              new Date().toISOString(),
              'completed',
              action.entity.type === 'person' ? action.entity.id : null,
              action.entity.type === 'radio' ? action.entity.id : null
            ]
          );
          results.push(result);
        }
      } catch (error) {
        errors.push(`Error processing ${action.entity.id}: ${error.message}`);
      }
    }

    // Clear batch after commit
    this.clearBatch();

    return {
      success: errors.length === 0,
      results,
      errors
    };
  }

  /**
   * Clear cache (useful for refreshing data)
   */
  clearCache(): void {
    this.cache.clear();
  }
}

export default BarcodeProcessor;
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

class DatabaseManager {
  constructor() {
    this.db = null;
    this.dbPath = null;
  }

  async initialize(userDataPath) {
    // Create database directory if it doesn't exist
    const dbDir = path.join(userDataPath, 'database');
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    this.dbPath = path.join(dbDir, 'radio-control.db');
    this.db = new Database(this.dbPath);

    // Enable foreign keys and WAL mode for better performance
    this.db.pragma('foreign_keys = ON');
    this.db.pragma('journal_mode = WAL');

    // Initialize schema
    await this.initializeSchema();

    console.log('Database initialized at:', this.dbPath);
    return this.dbPath;
  }

  async initializeSchema() {
    const schemaPath = path.join(__dirname, '../database/schema.sql');

    if (fs.existsSync(schemaPath)) {
      const schema = fs.readFileSync(schemaPath, 'utf8');
      // Split by semicolon and execute each statement
      const statements = schema.split(';').filter(stmt => stmt.trim());

      for (const statement of statements) {
        if (statement.trim()) {
          try {
            this.db.exec(statement.trim());
          } catch (error) {
            console.error('Error executing schema statement:', error.message);
            console.error('Statement:', statement.trim());
          }
        }
      }
    } else {
      console.warn('Schema file not found, creating basic tables');
      this.createBasicTables();
    }
  }

  createBasicTables() {
    // Fallback basic table creation
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS persons (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        region TEXT,
        phone TEXT,
        room TEXT,
        language TEXT,
        active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS radios (
        id TEXT PRIMARY KEY,
        model TEXT,
        status TEXT DEFAULT 'available',
        active BOOLEAN DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS radio_assignments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        person_id TEXT NOT NULL,
        radio_id TEXT NOT NULL,
        day_number INTEGER NOT NULL,
        checked_out_at DATETIME,
        checked_in_at DATETIME,
        status TEXT DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (person_id) REFERENCES persons(id),
        FOREIGN KEY (radio_id) REFERENCES radios(id)
      );

      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
  }

  // Database operations
  query(sql, params = []) {
    try {
      if (sql.trim().toUpperCase().startsWith('SELECT')) {
        const stmt = this.db.prepare(sql);
        return stmt.all(params);
      } else {
        const stmt = this.db.prepare(sql);
        return stmt.run(params);
      }
    } catch (error) {
      console.error('Database query error:', error);
      throw error;
    }
  }

  // Import operations
  async importPersons(persons, options = {}) {
    console.log('🔍 Starting importPersons with:', persons.length, 'records');

    const { mode = 'merge', validate = true } = options;
    const results = {
      imported: 0,
      updated: 0,
      failed: 0,
      errors: []
    };

    if (!persons || persons.length === 0) {
      results.errors.push('No persons data provided');
      return results;
    }

    try {
      const insertStmt = this.db.prepare(`
        INSERT OR REPLACE INTO persons (id, name, region, phone, room, language, email, department, position, active, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `);

      const selectStmt = this.db.prepare('SELECT id FROM persons WHERE id = ?');

      const transaction = this.db.transaction((persons) => {
        for (const person of persons) {
          try {
            console.log('📝 Processing person:', person.id, person.name);
            console.log('🔍 Full person data:', JSON.stringify(person, null, 2));

            if (validate && (!person.id || !person.name)) {
              const error = `Invalid person data: ID (${person.id}) and name (${person.name}) required`;
              console.log('❌ Validation failed:', error);
              results.errors.push(error);
              results.failed++;
              continue;
            }

            const existing = selectStmt.get(person.id);
            console.log('🔍 Existing record found:', !!existing);

            // Convert all values to safe SQLite types (strings or null, booleans to integers)
            const values = [
              person.id || null,
              person.name || null,
              person.region || null,
              person.phone || null,
              person.room || null,
              person.language || null,
              person.email || null,
              person.department || null,
              person.position || null,
              person.active !== undefined ? (person.active ? 1 : 0) : 1
            ].map(val => {
              // Ensure all values are safe for SQLite
              if (val === null || val === undefined) return null;
              if (typeof val === 'boolean') return val ? 1 : 0;
              if (typeof val === 'string') return val;
              if (typeof val === 'number') return val;
              return String(val); // Convert everything else to string
            });

            console.log('🔧 Binding values:', values.map((v, i) => `${i}: ${typeof v} = ${v}`));

            const result = insertStmt.run(...values);

            console.log('💾 Insert result:', result);

            if (existing) {
              results.updated++;
            } else {
              results.imported++;
            }
          } catch (error) {
            const errorMsg = `Error importing person ${person.id}: ${error.message}`;
            console.error('❌ Person import error:', errorMsg);
            results.errors.push(errorMsg);
            results.failed++;
          }
        }
      });

      console.log('🔄 Executing transaction...');
      transaction(persons);
      console.log('✅ Transaction completed');

    } catch (error) {
      console.error('❌ Transaction failed:', error);
      results.errors.push(`Transaction failed: ${error.message}`);
      results.failed = persons.length;
    }

    console.log('📊 Import results:', results);
    return results;
  }

  async importRadios(radios, options = {}) {
    const { mode = 'merge', validate = true } = options;
    const results = {
      imported: 0,
      updated: 0,
      failed: 0,
      errors: []
    };

    const insertStmt = this.db.prepare(`
      INSERT OR REPLACE INTO radios (id, model, frequency, serial_number, purchase_date, status, notes, location, active, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);

    const transaction = this.db.transaction((radios) => {
      for (const radio of radios) {
        try {
          if (validate && !radio.id) {
            results.errors.push(`Invalid radio data: ID required`);
            results.failed++;
            continue;
          }

          const existing = this.db.prepare('SELECT id FROM radios WHERE id = ?').get(radio.id);

          const radioValues = [
            radio.id,
            radio.model || null,
            radio.frequency || null,
            radio.serial_number || null,
            radio.purchase_date || null,
            radio.status || 'available',
            radio.notes || null,
            radio.location || null,
            radio.active !== undefined ? (radio.active ? 1 : 0) : 1
          ].map(val => {
            // Ensure all values are safe for SQLite
            if (val === null || val === undefined) return null;
            if (typeof val === 'boolean') return val ? 1 : 0;
            if (typeof val === 'string') return val;
            if (typeof val === 'number') return val;
            return String(val); // Convert everything else to string
          });

          insertStmt.run(...radioValues);

          if (existing) {
            results.updated++;
          } else {
            results.imported++;
          }
        } catch (error) {
          results.errors.push(`Error importing radio ${radio.id}: ${error.message}`);
          results.failed++;
        }
      }
    });

    transaction(radios);
    return results;
  }

  // Utility methods
  getTableInfo(tableName) {
    try {
      return this.db.prepare(`PRAGMA table_info(${tableName})`).all();
    } catch (error) {
      return [];
    }
  }

  getRowCount(tableName) {
    try {
      const result = this.db.prepare(`SELECT COUNT(*) as count FROM ${tableName}`).get();
      return result.count;
    } catch (error) {
      return 0;
    }
  }

  close() {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }

  // Backup and restore
  async createBackup(backupPath) {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      this.db.backup(backupPath)
        .then(() => resolve(backupPath))
        .catch(reject);
    });
  }
}

module.exports = DatabaseManager;
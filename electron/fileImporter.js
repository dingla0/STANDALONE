const XLSX = require('xlsx');
const csv = require('csv-parser');
const Papa = require('papaparse');
const fs = require('fs');
const path = require('path');

class FileImporter {
  constructor(databaseManager) {
    this.db = databaseManager;
  }

  async importFile(filePath, options = {}) {
    const {
      tableName = 'persons', // Default to persons table
      sheetName = null,       // For Excel files, specific sheet
      hasHeaders = true,      // Whether first row contains headers
      mode = 'merge',         // merge, replace, append
      columnMapping = null,   // Custom column mapping
      validateData = true     // Enable data validation
    } = options;

    const fileExtension = path.extname(filePath).toLowerCase();
    let data = [];

    try {
      // Parse file based on extension
      switch (fileExtension) {
        case '.xlsx':
        case '.xls':
          data = await this.parseExcelFile(filePath, sheetName, hasHeaders);
          break;
        case '.csv':
          data = await this.parseCSVFile(filePath, hasHeaders);
          break;
        default:
          throw new Error(`Unsupported file type: ${fileExtension}`);
      }

      // Apply column mapping if provided
      if (columnMapping) {
        data = this.applyColumnMapping(data, columnMapping);
      }

      // Normalize column names
      data = this.normalizeColumnNames(data);

      // Import data to database
      const results = await this.importToDatabase(data, tableName, { mode, validate: validateData });

      // Log import history
      await this.logImportHistory(filePath, fileExtension, tableName, results);

      return {
        success: true,
        data: results,
        recordCount: data.length,
        message: `Successfully processed ${data.length} records`
      };

    } catch (error) {
      console.error('File import error:', error);
      return {
        success: false,
        error: error.message,
        recordCount: 0
      };
    }
  }

  async parseExcelFile(filePath, sheetName = null, hasHeaders = true) {
    const workbook = XLSX.readFile(filePath);

    // Get sheet name - use first sheet if not specified
    const targetSheet = sheetName || workbook.SheetNames[0];

    if (!workbook.Sheets[targetSheet]) {
      throw new Error(`Sheet "${targetSheet}" not found. Available sheets: ${workbook.SheetNames.join(', ')}`);
    }

    const worksheet = workbook.Sheets[targetSheet];

    // Convert to JSON with headers
    const jsonData = XLSX.utils.sheet_to_json(worksheet, {
      header: hasHeaders ? 1 : undefined,
      defval: '', // Default value for empty cells
      blankrows: false // Skip blank rows
    });

    return jsonData;
  }

  async parseCSVFile(filePath, hasHeaders = true) {
    return new Promise((resolve, reject) => {
      const results = [];
      const fileStream = fs.createReadStream(filePath);

      // Use PapaParse for better CSV handling
      Papa.parse(fileStream, {
        header: hasHeaders,
        skipEmptyLines: true,
        transformHeader: (header) => header.trim(),
        transform: (value) => value.trim(),
        complete: (result) => {
          if (result.errors.length > 0) {
            console.warn('CSV parsing warnings:', result.errors);
          }
          resolve(result.data);
        },
        error: (error) => {
          reject(new Error(`CSV parsing error: ${error.message}`));
        }
      });
    });
  }

  applyColumnMapping(data, mapping) {
    return data.map(row => {
      const mappedRow = {};
      Object.keys(mapping).forEach(targetColumn => {
        const sourceColumn = mapping[targetColumn];
        mappedRow[targetColumn] = row[sourceColumn] || '';
      });
      return mappedRow;
    });
  }

  normalizeColumnNames(data) {
    if (data.length === 0) return data;

    // Common column name mappings
    const columnMappings = {
      // Person fields
      'person_id': ['id', 'person id', 'personid', 'user_id', 'userid'],
      'id': ['person_id', 'person id', 'personid', 'user_id', 'userid'],
      'name': ['full_name', 'fullname', 'person_name', 'personname', 'display_name'],
      'region': ['department', 'dept', 'division', 'area', 'zone'],
      'phone': ['telephone', 'tel', 'phone_number', 'phonenumber', 'mobile'],
      'room': ['room_number', 'roomnumber', 'office', 'location'],
      'language': ['lang', 'locale', 'preferred_language'],
      'email': ['email_address', 'emailaddress', 'e_mail'],

      // Radio fields
      'radio_id': ['radio id', 'radioid', 'device_id', 'deviceid'],
      'model': ['radio_model', 'device_model', 'type'],
      'frequency': ['freq', 'channel', 'radio_frequency'],
      'serial_number': ['serial', 'sn', 'serial_no', 'serialno'],
      'status': ['radio_status', 'device_status', 'state'],
      'purchase_date': ['purchased', 'buy_date', 'acquisition_date']
    };

    return data.map(row => {
      const normalizedRow = {};

      Object.keys(row).forEach(originalKey => {
        const lowerKey = originalKey.toLowerCase().trim();
        let normalizedKey = originalKey;

        // Find matching normalized key
        Object.keys(columnMappings).forEach(targetKey => {
          if (columnMappings[targetKey].includes(lowerKey) || lowerKey === targetKey) {
            normalizedKey = targetKey;
          }
        });

        normalizedRow[normalizedKey] = row[originalKey];
      });

      return normalizedRow;
    });
  }

  async importToDatabase(data, tableName, options = {}) {
    switch (tableName.toLowerCase()) {
      case 'persons':
        return await this.db.importPersons(data, options);
      case 'radios':
        return await this.db.importRadios(data, options);
      default:
        throw new Error(`Import not supported for table: ${tableName}`);
    }
  }

  async logImportHistory(filePath, fileType, tableName, results) {
    const filename = path.basename(filePath);
    const summary = JSON.stringify({
      imported: results.imported,
      updated: results.updated,
      failed: results.failed,
      errors: results.errors.slice(0, 10) // Limit error log size
    });

    try {
      this.db.query(`
        INSERT INTO import_history (filename, file_type, table_name, records_imported, records_updated, records_failed, import_summary)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [filename, fileType, tableName, results.imported, results.updated, results.failed, summary]);
    } catch (error) {
      console.warn('Could not log import history:', error.message);
    }
  }

  // Utility methods
  async getFileInfo(filePath) {
    const fileExtension = path.extname(filePath).toLowerCase();
    const filename = path.basename(filePath);

    try {
      const stats = fs.statSync(filePath);
      const result = {
        filename,
        extension: fileExtension,
        size: stats.size,
        modified: stats.mtime,
        supported: ['.xlsx', '.xls', '.csv'].includes(fileExtension)
      };

      // For Excel files, get sheet information
      if (['.xlsx', '.xls'].includes(fileExtension)) {
        const workbook = XLSX.readFile(filePath);
        result.sheets = workbook.SheetNames;
        result.defaultSheet = workbook.SheetNames[0];
      }

      return result;
    } catch (error) {
      throw new Error(`Could not read file info: ${error.message}`);
    }
  }

  async previewFile(filePath, options = {}) {
    const { maxRows = 10, sheetName = null } = options;
    const fileExtension = path.extname(filePath).toLowerCase();

    try {
      let data = [];

      switch (fileExtension) {
        case '.xlsx':
        case '.xls':
          data = await this.parseExcelFile(filePath, sheetName, true);
          break;
        case '.csv':
          data = await this.parseCSVFile(filePath, true);
          break;
        default:
          throw new Error(`Unsupported file type: ${fileExtension}`);
      }

      return {
        columns: data.length > 0 ? Object.keys(data[0]) : [],
        preview: data.slice(0, maxRows),
        totalRows: data.length
      };
    } catch (error) {
      throw new Error(`Could not preview file: ${error.message}`);
    }
  }
}

module.exports = FileImporter;
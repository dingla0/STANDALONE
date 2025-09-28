-- Radio Control Database Schema
-- Optimized for import from Excel/CSV files

-- Persons table (imported from Excel/CSV)
CREATE TABLE IF NOT EXISTS persons (
  id TEXT PRIMARY KEY,           -- Person ID (from barcode or Excel)
  name TEXT NOT NULL,            -- Full name
  region TEXT,                   -- Region/Department
  phone TEXT,                    -- Phone number
  room TEXT,                     -- Room number
  language TEXT,                 -- Preferred language
  email TEXT,                    -- Email address (optional)
  department TEXT,               -- Department (optional)
  position TEXT,                 -- Job position (optional)
  active BOOLEAN DEFAULT 1,      -- Active status
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Radios table (imported from Excel/CSV or manually managed)
CREATE TABLE IF NOT EXISTS radios (
  id TEXT PRIMARY KEY,           -- Radio ID (from barcode or Excel)
  model TEXT,                    -- Radio model
  frequency TEXT,                -- Operating frequency
  serial_number TEXT,            -- Serial number
  purchase_date DATE,            -- Purchase date
  status TEXT DEFAULT 'available', -- available, checked_out, maintenance, retired
  notes TEXT,                    -- Additional notes
  location TEXT,                 -- Storage location
  active BOOLEAN DEFAULT 1,      -- Active status
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Radio assignments/transactions
CREATE TABLE IF NOT EXISTS radio_assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  person_id TEXT NOT NULL,
  radio_id TEXT NOT NULL,
  day_number INTEGER NOT NULL,   -- Day number for tracking
  checked_out_at DATETIME,       -- Check-out timestamp
  checked_in_at DATETIME,        -- Check-in timestamp (NULL if still checked out)
  checked_out_by TEXT,           -- Who processed the checkout
  checked_in_by TEXT,            -- Who processed the checkin
  notes TEXT,                    -- Transaction notes
  status TEXT DEFAULT 'active',  -- active, completed, cancelled
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (person_id) REFERENCES persons(id),
  FOREIGN KEY (radio_id) REFERENCES radios(id)
);

-- Application settings and configuration
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Import history for tracking file imports
CREATE TABLE IF NOT EXISTS import_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filename TEXT NOT NULL,
  file_type TEXT NOT NULL,       -- csv, xlsx, xls
  table_name TEXT NOT NULL,      -- persons, radios, etc.
  records_imported INTEGER,
  records_updated INTEGER,
  records_failed INTEGER,
  import_summary TEXT,           -- JSON summary of import
  imported_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  imported_by TEXT
);

-- Data validation rules (configurable via imports)
CREATE TABLE IF NOT EXISTS validation_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  table_name TEXT NOT NULL,
  column_name TEXT NOT NULL,
  rule_type TEXT NOT NULL,       -- required, unique, regex, length, etc.
  rule_value TEXT,               -- Rule parameter (regex pattern, max length, etc.)
  error_message TEXT,
  active BOOLEAN DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_persons_name ON persons(name);
CREATE INDEX IF NOT EXISTS idx_persons_region ON persons(region);
CREATE INDEX IF NOT EXISTS idx_radios_status ON radios(status);
CREATE INDEX IF NOT EXISTS idx_assignments_person ON radio_assignments(person_id);
CREATE INDEX IF NOT EXISTS idx_assignments_radio ON radio_assignments(radio_id);
CREATE INDEX IF NOT EXISTS idx_assignments_day ON radio_assignments(day_number);
CREATE INDEX IF NOT EXISTS idx_assignments_status ON radio_assignments(status);

-- Insert default application settings
INSERT OR IGNORE INTO app_settings (key, value, description) VALUES
('active_day', '1', 'Current active day number'),
('app_version', '1.0.0', 'Application version'),
('database_version', '1.0', 'Database schema version'),
('import_mode', 'merge', 'Default import mode: merge, replace, append'),
('auto_backup', 'true', 'Automatic backup enabled'),
('backup_retention_days', '30', 'Days to keep backup files'),
('default_checkout_duration', '8', 'Default checkout duration in hours'),
('require_checkin_confirmation', 'true', 'Require confirmation for check-in'),
('allow_duplicate_assignments', 'false', 'Allow same radio to multiple people'),
('barcode_prefix_person', '', 'Expected prefix for person barcodes'),
('barcode_prefix_radio', '', 'Expected prefix for radio barcodes');

-- Insert default validation rules
INSERT OR IGNORE INTO validation_rules (table_name, column_name, rule_type, rule_value, error_message) VALUES
('persons', 'id', 'required', NULL, 'Person ID is required'),
('persons', 'name', 'required', NULL, 'Person name is required'),
('persons', 'id', 'unique', NULL, 'Person ID must be unique'),
('radios', 'id', 'required', NULL, 'Radio ID is required'),
('radios', 'id', 'unique', NULL, 'Radio ID must be unique'),
('radio_assignments', 'person_id', 'required', NULL, 'Person ID is required for assignment'),
('radio_assignments', 'radio_id', 'required', NULL, 'Radio ID is required for assignment');
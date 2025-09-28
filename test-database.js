// Test database initialization and import functionality
const DatabaseManager = require('./electron/database');
const FileImporter = require('./electron/fileImporter');
const path = require('path');

async function testDatabase() {
  console.log('🔍 Testing database initialization and import...');

  try {
    // Initialize database
    const db = new DatabaseManager();
    const dbPath = await db.initialize('./test-data');
    console.log('✅ Database initialized at:', dbPath);

    // Test schema by checking tables
    const tables = ['persons', 'radios', 'radio_assignments', 'app_settings'];
    for (const table of tables) {
      const count = db.getRowCount(table);
      console.log(`📊 Table '${table}': ${count} rows`);
    }

    // Test file import
    const fileImporter = new FileImporter(db);

    // Test CSV import with sample data
    const personsFile = path.join(__dirname, 'database', 'sample-persons.csv');
    const radiosFile = path.join(__dirname, 'database', 'sample-radios.csv');

    console.log('\n📁 Testing file imports...');

    // Import persons
    try {
      const personsResult = await fileImporter.importFile(personsFile, {
        tableName: 'persons',
        hasHeaders: true,
        mode: 'merge'
      });

      if (personsResult.success) {
        console.log('✅ Persons import successful:', personsResult.data);
      } else {
        console.log('❌ Persons import failed:', personsResult.error);
      }
    } catch (error) {
      console.log('❌ Persons import error:', error.message);
    }

    // Import radios
    try {
      const radiosResult = await fileImporter.importFile(radiosFile, {
        tableName: 'radios',
        hasHeaders: true,
        mode: 'merge'
      });

      if (radiosResult.success) {
        console.log('✅ Radios import successful:', radiosResult.data);
      } else {
        console.log('❌ Radios import failed:', radiosResult.error);
      }
    } catch (error) {
      console.log('❌ Radios import error:', error.message);
    }

    // Check final counts
    console.log('\n📊 Final table counts:');
    for (const table of tables) {
      const count = db.getRowCount(table);
      console.log(`   ${table}: ${count} rows`);
    }

    // Test query functionality
    console.log('\n🔍 Testing queries...');
    const persons = db.query('SELECT COUNT(*) as count FROM persons');
    console.log('   Persons query result:', persons);

    const radios = db.query('SELECT COUNT(*) as count FROM radios');
    console.log('   Radios query result:', radios);

    db.close();
    console.log('\n✅ All tests completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack trace:', error.stack);
  }
}

// Run the test
testDatabase();
// Debug script to test import functionality step by step
const fs = require('fs');
const path = require('path');

console.log('🔍 Debugging import process step by step...');

// Step 1: Check if sample files exist
const personsFile = path.join(__dirname, 'database', 'sample-persons.csv');
const radiosFile = path.join(__dirname, 'database', 'sample-radios.csv');

console.log('📁 Checking sample files...');
console.log('Persons file exists:', fs.existsSync(personsFile));
console.log('Radios file exists:', fs.existsSync(radiosFile));

if (fs.existsSync(personsFile)) {
    const content = fs.readFileSync(personsFile, 'utf8');
    console.log('📊 Persons file content preview:');
    console.log(content.split('\n').slice(0, 3).join('\n'));
    console.log(`Total lines: ${content.split('\n').length}`);
}

if (fs.existsSync(radiosFile)) {
    const content = fs.readFileSync(radiosFile, 'utf8');
    console.log('📻 Radios file content preview:');
    console.log(content.split('\n').slice(0, 3).join('\n'));
    console.log(`Total lines: ${content.split('\n').length}`);
}

// Step 2: Test Papa Parse
console.log('\n🧪 Testing Papa Parse...');
try {
    const Papa = require('papaparse');
    if (fs.existsSync(personsFile)) {
        const csvContent = fs.readFileSync(personsFile, 'utf8');
        const parsed = Papa.parse(csvContent, {
            header: true,
            skipEmptyLines: true
        });
        console.log('✅ Papa Parse successful');
        console.log('Parsed data preview:', parsed.data.slice(0, 2));
        console.log(`Records parsed: ${parsed.data.length}`);
        console.log('Errors:', parsed.errors);
    }
} catch (error) {
    console.error('❌ Papa Parse error:', error.message);
}

// Step 3: Test file path resolution
console.log('\n📍 Testing file path resolution...');
console.log('Current directory:', __dirname);
console.log('Persons file absolute path:', path.resolve(personsFile));
console.log('Radios file absolute path:', path.resolve(radiosFile));

console.log('\n✅ Debug complete!');
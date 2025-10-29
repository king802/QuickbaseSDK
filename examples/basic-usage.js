/**
 * Basic Usage Examples for Quickbase Wrapper
 *
 * This file demonstrates the fundamental operations you can perform
 * with the Quickbase wrapper interface.
 */

import { QuickbaseWrapper } from '../src/wrapper/QuickbaseWrapper.js';
import dotenv from 'dotenv';

dotenv.config();

const qb = new QuickbaseWrapper(
    process.env.QB_REALM,
    process.env.QB_USER_TOKEN
);

/**
 * Example 1: Create a new app with tables and fields
 */
async function createNewApp() {
    console.log('\n=== Creating New App ===\n');

    // Create app
    const app = await qb.createApp({
        name: 'CRM System',
        description: 'Customer relationship management system'
    });

    console.log(`Created app: ${app.name} (${app.id})`);
    console.log(`App URL: ${app.getUrl()}`);

    // Create Customers table
    const customersTable = await app.createTable({
        name: 'Customers',
        description: 'Customer information',
        fields: [
            {
                label: 'Company Name',
                fieldType: 'text',
                required: true,
                unique: true
            },
            {
                label: 'Contact Email',
                fieldType: 'email',
                required: true
            },
            {
                label: 'Phone',
                fieldType: 'phone',
                required: false
            },
            {
                label: 'Industry',
                fieldType: 'text-multiple-choice',
                properties: {
                    choices: ['Technology', 'Healthcare', 'Finance', 'Retail', 'Other']
                }
            },
            {
                label: 'Annual Revenue',
                fieldType: 'currency',
                required: false
            },
            {
                label: 'Active',
                fieldType: 'checkbox',
                properties: {
                    defaultValue: true
                }
            }
        ]
    });

    console.log(`Created table: ${customersTable.name} (${customersTable.id})`);

    // Create Contacts table
    const contactsTable = await app.createTable({
        name: 'Contacts',
        description: 'Individual contacts',
        fields: [
            {
                label: 'First Name',
                fieldType: 'text',
                required: true
            },
            {
                label: 'Last Name',
                fieldType: 'text',
                required: true
            },
            {
                label: 'Email',
                fieldType: 'email',
                required: true
            },
            {
                label: 'Title',
                fieldType: 'text',
                required: false
            }
        ]
    });

    console.log(`Created table: ${contactsTable.name} (${contactsTable.id})`);

    return { app, customersTable, contactsTable };
}

/**
 * Example 2: Work with records using the wrapper
 */
async function workWithRecords(tableId) {
    console.log('\n=== Working with Records ===\n');

    const table = qb.table(tableId);

    // Create a single record
    const customer = await table.createRecord({
        6: { value: 'Acme Corporation' },       // Company Name
        7: { value: 'contact@acme.com' },       // Email
        8: { value: '555-1234' },               // Phone
        9: { value: 'Technology' },             // Industry
        10: { value: 1000000 },                 // Revenue
        11: { value: true }                     // Active
    });

    console.log('Created customer:', customer);

    // Create multiple records
    const newCustomers = await table.createRecords([
        {
            6: { value: 'TechStart Inc' },
            7: { value: 'info@techstart.com' },
            9: { value: 'Technology' },
            11: { value: true }
        },
        {
            6: { value: 'HealthCare Plus' },
            7: { value: 'support@healthcare.com' },
            9: { value: 'Healthcare' },
            11: { value: true }
        }
    ]);

    console.log(`Created ${newCustomers.metadata.createdRecordIds.length} new customers`);

    // Query records
    const techCompanies = await table.queryRecords(
        qb.query()
            .equals(9, 'Technology')  // Industry = Technology
            .isTrue(11)                // Active = true
            .orderBy(6, 'ASC')        // Sort by Company Name
    );

    console.log(`Found ${techCompanies.data.length} technology companies:`,
        techCompanies.data.map(r => r[6]?.value)
    );

    // Update a record
    const recordId = customer[3]?.value;
    await table.updateRecord({
        3: { value: recordId },
        10: { value: 1500000 }  // Update revenue
    });

    console.log(`Updated customer record ${recordId}`);

    // Find one record
    const foundCustomer = await table.findOne({
        6: 'Acme Corporation'
    });

    console.log('Found customer:', foundCustomer[6]?.value);

    return table;
}

/**
 * Example 3: Advanced queries with QBL
 */
async function advancedQueries(tableId) {
    console.log('\n=== Advanced Queries ===\n');

    const table = qb.table(tableId);

    // Complex query with multiple conditions
    const results = await table.queryRecords(
        qb.query()
            .where(9, 'EX', 'Technology')           // Industry = Technology
            .and(10, 'GT', 500000)                  // Revenue > 500k
            .and(11, 'EX', true)                    // Active = true
            .orderBy(10, 'DESC')                    // Sort by revenue descending
            .limit(10)                              // Top 10 results
    );

    console.log(`Found ${results.data.length} high-value tech companies`);

    // Pagination example
    const page1 = await table.queryRecords(
        qb.query()
            .isTrue(11)                             // Active customers
            .page(1, 20)                            // Page 1, 20 per page
    );

    console.log(`Page 1: ${page1.data.length} records`);

    // Search across text fields
    const searchResults = await table.search('acme');
    console.log(`Search results for 'acme': ${searchResults.data.length} records`);

    // Get all records with automatic pagination
    const allRecords = await table.queryAll();
    console.log(`Total records in table: ${allRecords.data.length}`);

    // Using query builder fluent API
    const recentHighValue = await table.queryRecords(
        qb.query()
            .greaterThan(10, 1000000)               // Revenue > 1M
            .contains(6, 'Inc')                     // Company name contains 'Inc'
            .sortByDesc(10)                         // Highest revenue first
            .select(3, 6, 7, 10)                    // Only select specific fields
            .limit(5)
    );

    console.log('High-value companies:', recentHighValue.data);
}

/**
 * Example 4: Bulk operations
 */
async function bulkOperations(tableId) {
    console.log('\n=== Bulk Operations ===\n');

    const table = qb.table(tableId);

    // Create 100 sample records
    const sampleRecords = Array.from({ length: 100 }, (_, i) => ({
        6: { value: `Company ${i + 1}` },
        7: { value: `contact${i + 1}@example.com` },
        9: { value: ['Technology', 'Healthcare', 'Finance'][i % 3] },
        10: { value: Math.floor(Math.random() * 5000000) + 100000 },
        11: { value: Math.random() > 0.2 }
    }));

    // Create in batches
    console.log('Creating 100 sample records in batches...');
    const results = await table.batch.createRecords(sampleRecords, 25);
    console.log(`Created ${results.length} batches`);

    // Query all with automatic pagination
    console.log('Fetching all records...');
    const all = await table.queryAll();
    console.log(`Total records: ${all.data.length}`);

    // Bulk update
    const recordsToUpdate = all.data.slice(0, 10).map(record => ({
        3: { value: record[3].value },  // Record ID
        11: { value: true }              // Set all to active
    }));

    await table.batch.updateRecords(recordsToUpdate);
    console.log('Updated 10 records');
}

/**
 * Example 5: Working with app metadata
 */
async function workWithMetadata(appId) {
    console.log('\n=== Working with App Metadata ===\n');

    const app = qb.app(appId);

    // Get app statistics
    const stats = await app.getStats();
    console.log('App Statistics:', {
        tables: stats.tableCount,
        totalFields: stats.fieldCount,
        totalRecords: stats.recordCount
    });

    // Export app schema
    const schema = await app.exportSchema();
    console.log('App Schema:', {
        name: schema.app.name,
        tables: schema.tables.map(t => ({
            name: t.name,
            fieldCount: t.fields.length
        }))
    });

    // Get all tables
    const tables = await app.getTables();
    console.log(`Found ${tables.length} tables`);

    // Find table by name
    const customersTable = await app.findTableByName('Customers');
    if (customersTable) {
        console.log(`Found Customers table: ${customersTable.id}`);

        // Get fields
        const fields = await customersTable.getFields();
        console.log('Fields:', fields.map(f => ({
            label: f.label,
            type: f.fieldType
        })));
    }

    // Validate app structure
    const validation = await app.validate();
    console.log('Validation:', validation.valid ? 'PASSED' : 'FAILED');
    if (!validation.valid) {
        console.log('Issues:', validation.issues);
    }
}

/**
 * Example 6: Upsert operations
 */
async function upsertExample(tableId) {
    console.log('\n=== Upsert Operations ===\n');

    const table = qb.table(tableId);

    // Upsert based on email field (field 7)
    const customersData = [
        {
            6: { value: 'Acme Corp Updated' },
            7: { value: 'contact@acme.com' },      // Key field
            10: { value: 2000000 }
        },
        {
            6: { value: 'New Company' },
            7: { value: 'new@company.com' },       // Key field
            10: { value: 500000 }
        }
    ];

    const results = await qb.upsertRecords(tableId, customersData, 7);
    console.log('Upsert results:', results);
}

/**
 * Example 7: Clone and copy operations
 */
async function cloneOperations(appId) {
    console.log('\n=== Clone Operations ===\n');

    const app = qb.app(appId);

    // Clone app structure (no data)
    const clonedApp = await app.clone('CRM System - Copy', false);
    console.log(`Cloned app: ${clonedApp.name} (${clonedApp.id})`);

    // Clone table with data
    const table = await app.findTableByName('Customers');
    if (table) {
        const clonedTable = await table.clone('Customers - Backup', appId, true);
        console.log(`Cloned table: ${clonedTable.name} (${clonedTable.id})`);
    }
}

/**
 * Main function - run all examples
 */
async function main() {
    try {
        // Example 1: Create new app
        const { app, customersTable, contactsTable } = await createNewApp();

        // Example 2: Work with records
        await workWithRecords(customersTable.id);

        // Example 3: Advanced queries
        await advancedQueries(customersTable.id);

        // Example 4: Bulk operations
        await bulkOperations(customersTable.id);

        // Example 5: Work with metadata
        await workWithMetadata(app.id);

        // Example 6: Upsert
        await upsertExample(customersTable.id);

        // Example 7: Clone operations
        await cloneOperations(app.id);

        console.log('\n=== All Examples Completed Successfully! ===\n');

    } catch (error) {
        console.error('Error:', error.message);
        console.error(error.stack);
    }
}

// Uncomment to run examples
// main();

export {
    createNewApp,
    workWithRecords,
    advancedQueries,
    bulkOperations,
    workWithMetadata,
    upsertExample,
    cloneOperations
};

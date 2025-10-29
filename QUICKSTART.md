# Quickbase SDK - Quick Start Guide

Get started with the Quickbase SDK in 5 minutes!

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   ```

   Edit `.env`:
   ```env
   QB_REALM=your-realm
   QB_USER_TOKEN=QB-USER-TOKEN_your_token_here
   ```

## Basic Example

Create a file `my-app.js`:

```javascript
import { QuickbaseWrapper } from './src/wrapper/QuickbaseWrapper.js';
import dotenv from 'dotenv';

dotenv.config();

const qb = new QuickbaseWrapper(
    process.env.QB_REALM,
    process.env.QB_USER_TOKEN
);

async function main() {
    // 1. Create an app
    const app = await qb.createApp({
        name: 'Task Manager',
        description: 'Simple task management app'
    });

    console.log(`Created app: ${app.getUrl()}`);

    // 2. Create a table with fields
    const tasks = await app.createTable({
        name: 'Tasks',
        description: 'Track your tasks',
        fields: [
            {
                label: 'Task Name',
                fieldType: 'text',
                required: true
            },
            {
                label: 'Status',
                fieldType: 'text-multiple-choice',
                properties: {
                    choices: ['To Do', 'In Progress', 'Done']
                }
            },
            {
                label: 'Priority',
                fieldType: 'text-multiple-choice',
                properties: {
                    choices: ['High', 'Medium', 'Low'],
                    defaultValue: 'Medium'
                }
            },
            {
                label: 'Due Date',
                fieldType: 'date',
                required: false
            }
        ]
    });

    console.log(`Created table: ${tasks.getUrl()}`);

    // 3. Create some tasks
    await tasks.createRecords([
        {
            6: { value: 'Complete project proposal' },
            7: { value: 'In Progress' },
            8: { value: 'High' },
            9: { value: '2024-12-31' }
        },
        {
            6: { value: 'Review documentation' },
            7: { value: 'To Do' },
            8: { value: 'Medium' }
        },
        {
            6: { value: 'Team meeting' },
            7: { value: 'To Do' },
            8: { value: 'Low' }
        }
    ]);

    console.log('Created 3 tasks');

    // 4. Query high priority tasks
    const highPriority = await tasks.queryRecords(
        qb.query()
            .equals(8, 'High')
            .orderBy(9, 'ASC')  // Sort by due date
    );

    console.log(`High priority tasks: ${highPriority.data.length}`);
    highPriority.data.forEach(task => {
        console.log(`- ${task[6]?.value}`);
    });

    // 5. Update a task
    const firstTask = highPriority.data[0];
    await tasks.updateRecord({
        3: { value: firstTask[3].value },  // Record ID
        7: { value: 'Done' }                // Status
    });

    console.log('Updated task status to Done');

    // 6. Get statistics
    const stats = await app.getStats();
    console.log(`\nApp Stats:`, stats);
}

main().catch(console.error);
```

Run it:

```bash
node my-app.js
```

## Common Patterns

### 1. Query Records

```javascript
const table = qb.table('bsmgdfskx');

// Find active records
const active = await table.queryRecords(
    qb.query()
        .isTrue(11)          // Active checkbox
        .orderBy(6, 'ASC')   // Sort by name
);

// Complex query
const results = await table.queryRecords(
    qb.query()
        .contains(6, 'Acme')
        .greaterThan(10, 1000000)
        .before(12, '2024-12-31')
        .limit(10)
);

// Get all records (auto-pagination)
const all = await table.queryAll();
```

### 2. Create and Update

```javascript
// Create single record
const record = await table.createRecord({
    6: { value: 'Company Name' },
    7: { value: 'email@example.com' }
});

// Create multiple
await table.createRecords([
    { 6: { value: 'Company 1' } },
    { 6: { value: 'Company 2' } }
]);

// Update
await table.updateRecord({
    3: { value: recordId },
    6: { value: 'Updated Name' }
});

// Upsert (update if exists, create if not)
await qb.upsertRecords(tableId, records, 7);  // Use field 7 as key
```

### 3. Work with Apps

```javascript
// Get existing app
const app = await qb.getApp('bsmgdfskx');

// Get all tables
const tables = await app.getTables();

// Find table by name
const customersTable = await app.findTableByName('Customers');

// Export schema
const schema = await app.exportSchema();

// Clone app
const backup = await app.clone('Backup - 2024', true);
```

### 4. Manage Fields

```javascript
const table = qb.table(tableId);

// Get fields
const fields = await table.getFields();

// Find field by name
const emailField = await table.findFieldByName('Email');

// Create field
await table.createField({
    label: 'Notes',
    fieldType: 'text-multi-line',
    required: false
});

// Update field
await table.updateField(fieldId, {
    label: 'Updated Label',
    required: true
});
```

### 5. Bulk Operations

```javascript
// Create 1000 records in batches of 100
await table.batch.createRecords(largeArray, 100);

// Query all with pagination handled automatically
const allRecords = await table.queryAll();
console.log(`Total: ${allRecords.data.length}`);
```

## Query Builder Cheat Sheet

```javascript
qb.query()
    // Comparisons
    .equals(fieldId, value)
    .notEquals(fieldId, value)
    .greaterThan(fieldId, value)
    .lessThan(fieldId, value)
    .greaterThanOrEqual(fieldId, value)
    .lessThanOrEqual(fieldId, value)

    // Text
    .contains(fieldId, 'text')
    .startsWith(fieldId, 'prefix')

    // Dates
    .before(fieldId, date)
    .after(fieldId, date)
    .onOrBefore(fieldId, date)
    .onOrAfter(fieldId, date)

    // Boolean
    .isTrue(fieldId)
    .isFalse(fieldId)
    .hasValue(fieldId)
    .isEmpty(fieldId)

    // Sorting
    .orderBy(fieldId, 'ASC')
    .sortBy(fieldId)
    .sortByDesc(fieldId)

    // Pagination
    .limit(100)
    .skip(50)
    .page(2, 25)  // Page 2, 25 per page

    // Fields
    .select(3, 6, 7, 10)  // Only return these fields

    // Build
    .build()
```

## Field Types

Common field types:

```javascript
{
    label: 'Text Field',
    fieldType: 'text'
}

{
    label: 'Email',
    fieldType: 'email'
}

{
    label: 'Dropdown',
    fieldType: 'text-multiple-choice',
    properties: {
        choices: ['Option 1', 'Option 2', 'Option 3']
    }
}

{
    label: 'Price',
    fieldType: 'currency'
}

{
    label: 'Active',
    fieldType: 'checkbox',
    properties: {
        defaultValue: true
    }
}

{
    label: 'Due Date',
    fieldType: 'date'
}

{
    label: 'Assigned To',
    fieldType: 'user'
}
```

## Migrations

Generate and run schema migrations:

```javascript
import { MigrationManager } from './src/migrations/MigrationManager.js';

const migrationManager = new MigrationManager(qb);

// Generate migration
await migrationManager.generateMigration('add_products_table', {
    template: 'createTable'
});

// Run migrations
await migrationManager.migrate(appId);

// Rollback
await migrationManager.rollback(appId, { steps: 1 });
```

## Next Steps

1. Read the [Full Documentation](./WRAPPER_GUIDE.md)
2. Explore [Examples](./examples/)
3. Review the [API Reference](./WRAPPER_GUIDE.md#api-reference)

## Common Issues

**Authentication Error**
- Check your QB_REALM and QB_USER_TOKEN in `.env`
- Ensure token has proper permissions

**Field ID Not Found**
- Field IDs start at 6 (1-5 are reserved by Quickbase)
- Use `table.getFields()` to see all field IDs

**Rate Limiting**
- Use batch operations for large datasets
- Quickbase limits: 1000 requests per 5 minutes

## Resources

- [Quickbase API Docs](https://developer.quickbase.com/)
- [QBL Reference](https://help.quickbase.com/user-assistance/formulas.html)
- [Field Types](https://help.quickbase.com/user-assistance/field_types.html)

---

Happy building! 🚀

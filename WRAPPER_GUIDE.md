# Quickbase SDK Wrapper - Developer Guide

A comprehensive, developer-friendly wrapper for working with Quickbase via QBL (Quickbase Query Language) and JSON APIs. This SDK provides high-level abstractions for building and maintaining Quickbase applications, with a focus on metadata and structure management.

## Table of Contents

1. [Installation](#installation)
2. [Quick Start](#quick-start)
3. [Core Concepts](#core-concepts)
4. [API Reference](#api-reference)
5. [QBL Query Builder](#qbl-query-builder)
6. [Working with Apps](#working-with-apps)
7. [Working with Tables](#working-with-tables)
8. [Working with Records](#working-with-records)
9. [Migrations](#migrations)
10. [Advanced Patterns](#advanced-patterns)
11. [Examples](#examples)

---

## Installation

```bash
npm install
```

## Quick Start

```javascript
import { QuickbaseWrapper } from './src/wrapper/QuickbaseWrapper.js';

// Initialize the wrapper
const qb = new QuickbaseWrapper('your-realm', 'QB-USER-TOKEN xxx');

// Create an app
const app = await qb.createApp({
    name: 'My App',
    description: 'Built with Quickbase SDK'
});

// Create a table
const table = await app.createTable({
    name: 'Customers',
    description: 'Customer data',
    fields: [
        {
            label: 'Company Name',
            fieldType: 'text',
            required: true
        },
        {
            label: 'Email',
            fieldType: 'email',
            required: true
        }
    ]
});

// Create records
await table.createRecord({
    6: { value: 'Acme Corp' },
    7: { value: 'contact@acme.com' }
});

// Query records
const results = await table.queryRecords(
    qb.query()
        .contains(6, 'Acme')
        .orderBy(6, 'ASC')
);

console.log(results.data);
```

---

## Core Concepts

### Architecture

The SDK is organized into layers:

```
┌─────────────────────────────────────┐
│   High-Level Wrappers               │
│   (QuickbaseWrapper, AppWrapper,    │
│    TableWrapper)                    │
├─────────────────────────────────────┤
│   Query Builder (QBL)               │
│   Migration Manager                 │
├─────────────────────────────────────┤
│   API Client (REST)                 │
│   (QuickbaseClient)                 │
├─────────────────────────────────────┤
│   Quickbase REST API                │
└─────────────────────────────────────┘
```

### Key Components

1. **QuickbaseWrapper** - Main entry point, provides access to all operations
2. **AppWrapper** - High-level app operations (create tables, manage metadata)
3. **TableWrapper** - Table operations (CRUD, queries, field management)
4. **QueryBuilder** - Fluent API for building QBL queries
5. **MigrationManager** - Schema versioning and migrations

---

## API Reference

### QuickbaseWrapper

Main wrapper class for all Quickbase operations.

```javascript
import { QuickbaseWrapper } from './src/wrapper/QuickbaseWrapper.js';

const qb = new QuickbaseWrapper(realm, userToken);
```

#### Methods

| Method | Description | Returns |
|--------|-------------|---------|
| `app(appId)` | Get app wrapper | AppWrapper |
| `createApp(options)` | Create new app | AppWrapper |
| `getApp(appId)` | Get app details | AppWrapper |
| `deleteApp(appId)` | Delete app | Promise\<boolean\> |
| `table(tableId)` | Get table wrapper | TableWrapper |
| `getTables(appId)` | Get all tables | Promise\<TableWrapper[]\> |
| `query()` | Create query builder | QueryBuilder |
| `queryRecords(tableId, query)` | Query records | Promise\<Object\> |
| `getRecord(tableId, recordId)` | Get single record | Promise\<Object\> |
| `createRecords(tableId, records)` | Create records | Promise\<Object\> |
| `updateRecords(tableId, records)` | Update records | Promise\<Object\> |
| `upsertRecords(tableId, records, keyField)` | Upsert records | Promise\<Object\> |
| `deleteRecords(tableId, query)` | Delete records | Promise\<Object\> |

#### Namespaced Operations

**Bulk Operations** (`qb.bulk`)

```javascript
// Create records in batches
await qb.bulk.createRecords(tableId, records, batchSize);

// Update in batches
await qb.bulk.updateRecords(tableId, records, batchSize);

// Query all with automatic pagination
const all = await qb.bulk.queryAll(tableId, query);
```

**Field Operations** (`qb.fields`)

```javascript
// Get all fields
const fields = await qb.fields.getAll(tableId);

// Create field
await qb.fields.create(tableId, fieldConfig);

// Update field
await qb.fields.update(fieldId, tableId, fieldConfig);

// Delete field
await qb.fields.delete(fieldId, tableId);
```

**Relationship Operations** (`qb.relationships`)

```javascript
// Create relationship
await qb.relationships.create(parentTableId, childTableId, lookupFields);

// Update relationship
await qb.relationships.update(relationshipId, tableId, config);

// Delete relationship
await qb.relationships.delete(relationshipId, tableId);
```

**Report Operations** (`qb.reports`)

```javascript
// Get all reports
const reports = await qb.reports.getAll(tableId, appId);

// Create report
await qb.reports.create(tableId, appId, reportConfig);
```

**Webhook Operations** (`qb.webhooks`)

```javascript
// Get webhooks
const webhooks = await qb.webhooks.getAll(appId);

// Create webhook
await qb.webhooks.create(appId, webhookConfig);

// Delete webhook
await qb.webhooks.delete(appId, eventId);
```

**Utility Operations** (`qb.utils`)

```javascript
// Format record for API
const formatted = qb.utils.formatRecord({
    companyName: 'Acme Corp',
    email: 'contact@acme.com'
});

// Parse record from API
const parsed = qb.utils.parseRecord(qbRecord);
```

---

## QBL Query Builder

Fluent interface for building Quickbase queries.

### Basic Usage

```javascript
const query = qb.query()
    .equals(6, 'Acme Corp')
    .greaterThan(10, 1000000)
    .orderBy(6, 'ASC')
    .limit(10)
    .build();

const results = await qb.queryRecords(tableId, query);
```

### Comparison Operators

```javascript
// Equality
.equals(fieldId, value)
.notEquals(fieldId, value)

// Text matching
.contains(fieldId, 'text')
.startsWith(fieldId, 'prefix')

// Numeric comparisons
.greaterThan(fieldId, value)
.lessThan(fieldId, value)
.greaterThanOrEqual(fieldId, value)
.lessThanOrEqual(fieldId, value)

// Date comparisons
.before(fieldId, date)
.after(fieldId, date)
.onOrBefore(fieldId, date)
.onOrAfter(fieldId, date)

// Boolean checks
.isTrue(fieldId)
.isFalse(fieldId)
.hasValue(fieldId)
.isEmpty(fieldId)
```

### Chaining Conditions

```javascript
// AND conditions (default)
const query = qb.query()
    .equals(9, 'Technology')
    .and(10, 'GT', 500000)
    .and(11, 'EX', true);

// OR conditions
const query = qb.query()
    .equals(9, 'Technology')
    .or(9, 'EX', 'Healthcare');
```

### Sorting

```javascript
// Single sort
.orderBy(fieldId, 'ASC')
.sortBy(fieldId)           // ASC by default
.sortByDesc(fieldId)       // DESC

// Multiple sorts
.orderBy(9, 'ASC')
.orderBy(10, 'DESC')
```

### Pagination

```javascript
// Limit results
.limit(100)

// Skip records
.skip(50)

// Page helper
.page(2, 25)  // Page 2, 25 records per page
```

### Selecting Fields

```javascript
// Select specific fields
.select(3, 6, 7, 10)  // Only return these field IDs
```

### Grouping

```javascript
// Group by fields
.groupBy(9, 10)  // Group by industry and revenue
```

### Raw QBL

```javascript
// Use raw QBL for complex queries
const query = QueryBuilder.raw("{6.EX.'Acme'}OR{6.EX.'TechStart'}");
```

### QBL Operators Reference

```javascript
QueryBuilder.OPERATORS = {
    EQUALS: 'EX',
    NOT_EQUALS: 'XEX',
    CONTAINS: 'CT',
    NOT_CONTAINS: 'XCT',
    STARTS_WITH: 'SW',
    NOT_STARTS_WITH: 'XSW',
    BEFORE: 'BF',
    AFTER: 'AF',
    ON_OR_BEFORE: 'OBF',
    ON_OR_AFTER: 'OAF',
    GREATER_THAN: 'GT',
    LESS_THAN: 'LT',
    GREATER_THAN_OR_EQUAL: 'GTE',
    LESS_THAN_OR_EQUAL: 'LTE'
};
```

---

## Working with Apps

### AppWrapper API

```javascript
const app = qb.app(appId);
```

#### Methods

| Method | Description | Returns |
|--------|-------------|---------|
| `fetch()` | Load app details | AppWrapper |
| `update(options)` | Update app | AppWrapper |
| `delete()` | Delete app | Promise\<boolean\> |
| `getTables()` | Get all tables | Promise\<TableWrapper[]\> |
| `getTable(tableId)` | Get specific table | Promise\<TableWrapper\> |
| `findTableByName(name)` | Find table by name | Promise\<TableWrapper\> |
| `createTable(options)` | Create new table | Promise\<TableWrapper\> |
| `getWebhooks()` | Get all webhooks | Promise\<Array\> |
| `createWebhook(config)` | Create webhook | Promise\<Object\> |
| `deleteWebhook(eventId)` | Delete webhook | Promise\<Object\> |
| `exportSchema()` | Export app schema | Promise\<Object\> |
| `clone(newName, cloneData)` | Clone app | Promise\<AppWrapper\> |
| `getStats()` | Get app statistics | Promise\<Object\> |
| `search(term, options)` | Search across tables | Promise\<Array\> |
| `validate()` | Validate app structure | Promise\<Object\> |
| `getUrl()` | Get app URL | String |

#### Examples

**Create App with Tables**

```javascript
const app = await qb.createApp({
    name: 'Project Management',
    description: 'Track projects and tasks'
});

const projectsTable = await app.createTable({
    name: 'Projects',
    fields: [
        { label: 'Name', fieldType: 'text', required: true },
        { label: 'Status', fieldType: 'text-multiple-choice',
          properties: { choices: ['Active', 'Completed', 'On Hold'] }
        },
        { label: 'Budget', fieldType: 'currency' }
    ]
});
```

**Export Schema**

```javascript
const schema = await app.exportSchema();
console.log(JSON.stringify(schema, null, 2));
```

**Clone App**

```javascript
// Clone structure only
const devCopy = await app.clone('Dev Environment', false);

// Clone with data
const backup = await app.clone('Backup - 2024', true);
```

**App Statistics**

```javascript
const stats = await app.getStats();
console.log(`Tables: ${stats.tableCount}`);
console.log(`Total Fields: ${stats.fieldCount}`);
console.log(`Total Records: ${stats.recordCount}`);
```

**Search Across App**

```javascript
const results = await app.search('project alpha');
results.forEach(result => {
    console.log(`Found in ${result.tableName}: ${result.records.length} records`);
});
```

---

## Working with Tables

### TableWrapper API

```javascript
const table = qb.table(tableId);
// or
const table = await app.getTable(tableId);
```

#### Methods

| Method | Description | Returns |
|--------|-------------|---------|
| `fetch()` | Load table details | TableWrapper |
| `update(options)` | Update table | TableWrapper |
| `delete()` | Delete table | Promise\<boolean\> |
| `getFields(refresh)` | Get all fields | Promise\<Array\> |
| `getField(fieldId)` | Get specific field | Promise\<Object\> |
| `findFieldByName(name)` | Find field by name | Promise\<Object\> |
| `createField(config)` | Create field | Promise\<Object\> |
| `updateField(fieldId, config)` | Update field | Promise\<Object\> |
| `deleteField(fieldId)` | Delete field | Promise\<boolean\> |
| `query()` | Create query builder | QueryBuilder |
| `queryRecords(query)` | Query records | Promise\<Object\> |
| `queryAll(query)` | Query all (auto-paginate) | Promise\<Object\> |
| `getRecord(recordId)` | Get single record | Promise\<Object\> |
| `find(criteria)` | Find matching records | Promise\<Object\> |
| `findOne(criteria)` | Find first match | Promise\<Object\> |
| `createRecord(record)` | Create record | Promise\<Object\> |
| `createRecords(records)` | Create multiple | Promise\<Object\> |
| `updateRecord(record)` | Update record | Promise\<Object\> |
| `updateRecords(records)` | Update multiple | Promise\<Object\> |
| `upsertRecords(records, keyField)` | Upsert records | Promise\<Array\> |
| `deleteRecords(query)` | Delete records | Promise\<Object\> |
| `deleteRecord(recordId)` | Delete single record | Promise\<Object\> |
| `getRecordCount(query)` | Get count | Promise\<number\> |
| `search(term, options)` | Search text fields | Promise\<Object\> |
| `getReports()` | Get reports | Promise\<Array\> |
| `createReport(config)` | Create report | Promise\<Object\> |
| `exportSchema()` | Export table schema | Promise\<Object\> |
| `clone(newName, targetAppId, cloneData)` | Clone table | Promise\<TableWrapper\> |
| `validate()` | Validate structure | Promise\<Array\> |
| `getUrl()` | Get table URL | String |

#### Examples

**Create Fields**

```javascript
const table = qb.table(tableId);

await table.createField({
    label: 'Priority',
    fieldType: 'text-multiple-choice',
    required: true,
    properties: {
        choices: ['High', 'Medium', 'Low'],
        defaultValue: 'Medium'
    }
});
```

**Query with Fluent API**

```javascript
const results = await table.queryRecords(
    table.query()
        .equals(9, 'Technology')
        .greaterThan(10, 1000000)
        .sortByDesc(10)
        .limit(10)
);
```

**Find Records**

```javascript
// Simple find
const records = await table.find({
    6: 'Acme Corp',        // Exact match
    11: true               // Checkbox = true
});

// Find with operators
const records = await table.find({
    10: { operator: 'GT', value: 500000 }  // Revenue > 500k
});

// Find one
const record = await table.findOne({ 7: 'contact@acme.com' });
```

**Batch Operations**

```javascript
// Create 1000 records in batches of 100
await table.batch.createRecords(records, 100);

// Update in batches
await table.batch.updateRecords(updates, 50);
```

**Search Text Fields**

```javascript
const results = await table.search('acme', {
    fieldTypes: ['text', 'rich-text', 'email']
});
```

---

## Working with Records

### Record Format

Quickbase uses a field ID-based format:

```javascript
// API format
const record = {
    3: { value: 123 },              // Record ID
    6: { value: 'Acme Corp' },      // Text field
    7: { value: 'contact@acme.com' },  // Email field
    10: { value: 1000000 },         // Currency field
    11: { value: true }             // Checkbox field
};
```

### Create Records

```javascript
// Single record
const result = await table.createRecord({
    6: { value: 'Acme Corp' },
    7: { value: 'contact@acme.com' }
});

// Multiple records
const results = await table.createRecords([
    { 6: { value: 'Company 1' }, 7: { value: 'c1@example.com' } },
    { 6: { value: 'Company 2' }, 7: { value: 'c2@example.com' } }
]);

// Bulk create (batched automatically)
await qb.bulk.createRecords(tableId, largeRecordArray, 100);
```

### Update Records

```javascript
// Single update
await table.updateRecord({
    3: { value: recordId },  // Must include record ID
    10: { value: 2000000 }   // Updated field
});

// Multiple updates
await table.updateRecords([
    { 3: { value: 1 }, 11: { value: true } },
    { 3: { value: 2 }, 11: { value: false } }
]);
```

### Upsert Records

```javascript
// Upsert based on email field (field 7)
await table.upsertRecords([
    { 6: { value: 'Acme Corp' }, 7: { value: 'contact@acme.com' } },
    { 6: { value: 'New Corp' }, 7: { value: 'new@corp.com' } }
], 7);  // Field 7 is the key
```

### Delete Records

```javascript
// Delete by query
await table.deleteRecords(
    table.query().equals(11, false)  // Delete inactive
);

// Delete specific record
await table.deleteRecord(recordId);
```

### Query Records

```javascript
// Simple query
const results = await table.queryRecords(
    table.query().equals(9, 'Technology')
);

// Complex query
const results = await table.queryRecords(
    table.query()
        .where(9, 'EX', 'Technology')
        .and(10, 'GT', 500000)
        .and(11, 'EX', true)
        .orderBy(10, 'DESC')
        .limit(10)
        .select(3, 6, 7, 10)  // Only specific fields
);

// Query all (handles pagination)
const all = await table.queryAll();
console.log(`Total: ${all.data.length} records`);
```

---

## Migrations

Manage schema changes with version control.

### MigrationManager

```javascript
import { MigrationManager } from './src/migrations/MigrationManager.js';

const migrationManager = new MigrationManager(qb, './migrations');
```

### Generate Migration

```javascript
// Default migration
await migrationManager.generateMigration('add_customer_notes');

// Create table migration
await migrationManager.generateMigration('Products', {
    template: 'createTable'
});

// Add field migration
await migrationManager.generateMigration('priority_field', {
    template: 'addField'
});
```

### Migration File Structure

```javascript
// migrations/20240101120000_add_products.js
export default {
    version: '1704110400000',
    description: 'Add products table',

    async up(app, qb) {
        const table = await app.createTable({
            name: 'Products',
            fields: [
                { label: 'Name', fieldType: 'text', required: true },
                { label: 'SKU', fieldType: 'text', unique: true },
                { label: 'Price', fieldType: 'currency' }
            ]
        });

        console.log(`Created Products table: ${table.id}`);
        return table;
    },

    async down(app, qb) {
        const table = await app.findTableByName('Products');
        if (table) {
            await table.delete();
            console.log('Deleted Products table');
        }
    }
};
```

### Run Migrations

```javascript
// Dry run first
const dryRun = await migrationManager.migrate(appId, { dryRun: true });
console.log(dryRun.migrations);

// Run migrations
const result = await migrationManager.migrate(appId);
console.log(`Applied ${result.migrations.length} migrations`);
```

### Rollback

```javascript
// Rollback last migration
await migrationManager.rollback(appId, { steps: 1 });

// Rollback last 3 migrations
await migrationManager.rollback(appId, { steps: 3 });
```

### Compare Schemas

```javascript
const diff = await migrationManager.compareSchemas(devAppId, prodAppId);

console.log('Tables added:', diff.tables.added);
console.log('Tables removed:', diff.tables.removed);
console.log('Tables modified:', diff.tables.modified);
```

---

## Advanced Patterns

### Working with Relationships

```javascript
// Create relationship
await qb.relationships.create(parentTableId, childTableId, [
    parentField1Id,
    parentField2Id
]);

// This creates lookup fields in the child table
```

### Formula Fields

```javascript
import { FormulaBuilder } from './src/qbl/QueryBuilder.js';

const formula = new FormulaBuilder()
    .field(10)  // Revenue field
    .raw(' * ')
    .number(0.15)  // 15% commission
    .build();

await table.createField({
    label: 'Commission',
    fieldType: 'formula-numeric',
    properties: {
        formula: formula
    }
});
```

### Conditional Field Creation

```javascript
const fields = await table.getFields();

// Only create if doesn't exist
if (!fields.find(f => f.label === 'Priority')) {
    await table.createField({
        label: 'Priority',
        fieldType: 'text-multiple-choice',
        properties: { choices: ['High', 'Medium', 'Low'] }
    });
}
```

### Data Transformation Pipeline

```javascript
// Extract from source
const sourceRecords = await sourceTable.queryAll();

// Transform
const transformed = sourceRecords.data.map(record => ({
    6: { value: record[6]?.value?.toUpperCase() },
    7: { value: record[7]?.value },
    10: { value: (record[10]?.value || 0) * 1.1 }  // 10% increase
}));

// Load to target
await targetTable.createRecords(transformed);
```

### Error Handling

```javascript
try {
    await table.createRecord(record);
} catch (error) {
    if (error.response?.status === 400) {
        console.error('Validation error:', error.response.data.message);
    } else if (error.response?.status === 401) {
        console.error('Authentication failed');
    } else {
        console.error('Unknown error:', error.message);
    }
}
```

---

## Examples

See the `examples/` directory for complete examples:

- `basic-usage.js` - Fundamental operations
- `migration-example.js` - Schema migration patterns

Run examples:

```bash
node examples/basic-usage.js
node examples/migration-example.js
```

---

## Field Types Reference

| Field Type | fieldType Value | Use Case |
|------------|----------------|----------|
| Text | `text` | Short text |
| Multi-line Text | `text-multi-line` | Long text |
| Rich Text | `rich-text` | Formatted text |
| Multiple Choice | `text-multiple-choice` | Dropdown |
| Numeric | `numeric` | Numbers |
| Currency | `currency` | Money |
| Rating | `rating` | Star rating |
| Percent | `percent` | Percentages |
| Duration | `duration` | Time spans |
| Date | `date` | Date only |
| DateTime | `datetime` | Date + time |
| Timestamp | `timestamp` | Auto timestamp |
| Checkbox | `checkbox` | Boolean |
| User | `user` | Single user |
| Multi-user | `multiuser` | Multiple users |
| Email | `email` | Email address |
| Phone | `phone` | Phone number |
| URL | `url` | Website link |
| File | `file` | File attachment |
| Record ID | `recordid` | Unique ID |
| DB Link | `dblink` | Table relationship |

---

## Tips and Best Practices

### 1. Use Query Builder for Complex Queries

```javascript
// Good
const results = await table.queryRecords(
    qb.query()
        .equals(9, 'Tech')
        .greaterThan(10, 1000000)
);

// Less readable
const results = await qb.queryRecords(tableId, {
    where: "{9.EX.'Tech'}AND{10.GT.1000000}"
});
```

### 2. Cache Field Metadata

```javascript
// Cache fields for repeated access
const fields = await table.getFields();
const emailField = fields.find(f => f.label === 'Email');

// Reuse emailField.id instead of looking up repeatedly
```

### 3. Use Batch Operations for Large Datasets

```javascript
// Process 10,000 records efficiently
await table.batch.createRecords(records, 100);
```

### 4. Always Handle Errors

```javascript
try {
    await table.createRecord(record);
} catch (error) {
    console.error('Failed to create record:', error.message);
    // Handle appropriately
}
```

### 5. Use Migrations for Schema Changes

```javascript
// Don't modify schema directly in app code
// Use migrations for version control
await migrationManager.migrate(appId);
```

---

## Support

For issues, questions, or contributions, please refer to the main project documentation.

## License

See LICENSE file in the project root.

---

**Built with ❤️ for Quickbase developers**

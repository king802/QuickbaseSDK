/**
 * Migration Examples for Quickbase Wrapper
 *
 * This file demonstrates how to use the migration system
 * to version and manage your Quickbase app schemas.
 */

import { QuickbaseWrapper } from '../src/wrapper/QuickbaseWrapper.js';
import { MigrationManager } from '../src/migrations/MigrationManager.js';
import dotenv from 'dotenv';

dotenv.config();

const qb = new QuickbaseWrapper(
    process.env.QB_REALM,
    process.env.QB_USER_TOKEN
);

const migrationManager = new MigrationManager(qb, './migrations');

/**
 * Example 1: Generate a new migration
 */
async function generateMigration() {
    console.log('\n=== Generating Migration ===\n');

    // Generate a default migration
    const result1 = await migrationManager.generateMigration('add_customer_preferences');
    console.log(result1.message);

    // Generate a create table migration
    const result2 = await migrationManager.generateMigration('Products', {
        template: 'createTable'
    });
    console.log(result2.message);

    // Generate an add field migration
    const result3 = await migrationManager.generateMigration('priority_field', {
        template: 'addField'
    });
    console.log(result3.message);
}

/**
 * Example 2: Run migrations
 */
async function runMigrations(appId) {
    console.log('\n=== Running Migrations ===\n');

    // Dry run first
    console.log('Dry run:');
    const dryRunResult = await migrationManager.migrate(appId, { dryRun: true });
    console.log(dryRunResult.message);
    console.log('Migrations to be applied:', dryRunResult.migrations);

    // Run actual migrations
    console.log('\nRunning migrations:');
    const result = await migrationManager.migrate(appId);
    console.log(result.message);
    console.log('Applied migrations:', result.migrations);
}

/**
 * Example 3: Rollback migrations
 */
async function rollbackMigrations(appId) {
    console.log('\n=== Rolling Back Migrations ===\n');

    // Rollback last migration
    const result = await migrationManager.rollback(appId, { steps: 1 });
    console.log(result.message);
    console.log('Rolled back:', result.migrations);
}

/**
 * Example 4: Compare schemas between environments
 */
async function compareSchemas(devAppId, prodAppId) {
    console.log('\n=== Comparing Schemas ===\n');

    const differences = await migrationManager.compareSchemas(devAppId, prodAppId);

    console.log('Schema Differences:');
    console.log('Tables added:', differences.tables.added.length);
    console.log('Tables removed:', differences.tables.removed.length);
    console.log('Tables modified:', differences.tables.modified.length);

    if (differences.tables.added.length > 0) {
        console.log('\nNew tables in dev:');
        differences.tables.added.forEach(table => {
            console.log(`  - ${table.name} (${table.fields.length} fields)`);
        });
    }

    if (differences.tables.modified.length > 0) {
        console.log('\nModified tables:');
        differences.tables.modified.forEach(table => {
            console.log(`  - ${table.name}`);
            console.log(`    Fields added: ${table.fields.added.length}`);
            console.log(`    Fields removed: ${table.fields.removed.length}`);
            console.log(`    Fields modified: ${table.fields.modified.length}`);
        });
    }
}

/**
 * Example 5: Create a sample migration programmatically
 */
async function createSampleMigration() {
    const migrationContent = `/**
 * Sample Migration - Create Sales Pipeline
 */

export default {
    version: '${Date.now()}',
    description: 'Create sales pipeline tables and fields',

    async up(app, qb) {
        // Create Opportunities table
        const opportunities = await app.createTable({
            name: 'Opportunities',
            description: 'Sales opportunities',
            fields: [
                {
                    label: 'Opportunity Name',
                    fieldType: 'text',
                    required: true
                },
                {
                    label: 'Stage',
                    fieldType: 'text-multiple-choice',
                    properties: {
                        choices: [
                            'Prospecting',
                            'Qualification',
                            'Proposal',
                            'Negotiation',
                            'Closed Won',
                            'Closed Lost'
                        ]
                    }
                },
                {
                    label: 'Amount',
                    fieldType: 'currency',
                    required: true
                },
                {
                    label: 'Close Date',
                    fieldType: 'date',
                    required: true
                },
                {
                    label: 'Probability',
                    fieldType: 'percent',
                    properties: {
                        min: 0,
                        max: 100
                    }
                },
                {
                    label: 'Owner',
                    fieldType: 'user',
                    required: true
                }
            ]
        });

        console.log(\`Created Opportunities table: \${opportunities.id}\`);

        // Create Activities table
        const activities = await app.createTable({
            name: 'Activities',
            description: 'Sales activities and tasks',
            fields: [
                {
                    label: 'Activity Type',
                    fieldType: 'text-multiple-choice',
                    properties: {
                        choices: ['Call', 'Email', 'Meeting', 'Demo', 'Other']
                    }
                },
                {
                    label: 'Subject',
                    fieldType: 'text',
                    required: true
                },
                {
                    label: 'Description',
                    fieldType: 'text-multi-line',
                    required: false
                },
                {
                    label: 'Due Date',
                    fieldType: 'datetime',
                    required: true
                },
                {
                    label: 'Completed',
                    fieldType: 'checkbox',
                    properties: {
                        defaultValue: false
                    }
                }
            ]
        });

        console.log(\`Created Activities table: \${activities.id}\`);

        return { opportunities, activities };
    },

    async down(app, qb) {
        // Remove tables in reverse order
        const activities = await app.findTableByName('Activities');
        if (activities) {
            await activities.delete();
            console.log('Deleted Activities table');
        }

        const opportunities = await app.findTableByName('Opportunities');
        if (opportunities) {
            await opportunities.delete();
            console.log('Deleted Opportunities table');
        }
    }
};
`;

    return migrationContent;
}

/**
 * Example 6: Version control workflow
 */
async function versionControlWorkflow(appId) {
    console.log('\n=== Version Control Workflow ===\n');

    const app = qb.app(appId);

    // Step 1: Export current schema
    console.log('1. Exporting current schema...');
    const schema = await app.exportSchema();

    // Save to file (you would use fs.writeFile in real code)
    console.log(`   Exported ${schema.tables.length} tables`);

    // Step 2: Create migration for new feature
    console.log('\n2. Creating migration for new feature...');
    await migrationManager.generateMigration('add_reporting_tables', {
        template: 'createTable'
    });

    // Step 3: Run migrations
    console.log('\n3. Running migrations...');
    const migrationResult = await migrationManager.migrate(appId);
    console.log(`   ${migrationResult.message}`);

    // Step 4: Validate changes
    console.log('\n4. Validating app structure...');
    const validation = await app.validate();
    console.log(`   Validation: ${validation.valid ? 'PASSED' : 'FAILED'}`);

    // Step 5: Compare with production
    console.log('\n5. Ready to promote to production');
    console.log('   Use compareSchemas() to review differences');
}

/**
 * Main function
 */
async function main() {
    try {
        // Get app ID from environment or parameter
        const appId = process.env.QB_APP_ID;

        if (!appId) {
            console.log('Please set QB_APP_ID environment variable');
            return;
        }

        // Example 1: Generate migrations
        await generateMigration();

        // Example 2: Run migrations
        // await runMigrations(appId);

        // Example 3: Rollback
        // await rollbackMigrations(appId);

        // Example 4: Compare schemas (need two app IDs)
        // await compareSchemas(devAppId, prodAppId);

        // Example 5: Sample migration content
        const sampleMigration = await createSampleMigration();
        console.log('\nSample migration created:');
        console.log(sampleMigration.substring(0, 500) + '...');

        // Example 6: Version control workflow
        // await versionControlWorkflow(appId);

        console.log('\n=== Migration Examples Completed! ===\n');

    } catch (error) {
        console.error('Error:', error.message);
        console.error(error.stack);
    }
}

// Uncomment to run
// main();

export {
    generateMigration,
    runMigrations,
    rollbackMigrations,
    compareSchemas,
    createSampleMigration,
    versionControlWorkflow
};

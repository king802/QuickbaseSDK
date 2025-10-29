import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * MigrationManager - Handles schema migrations and versioning
 */
export class MigrationManager {
    constructor(qbWrapper, migrationsPath = './migrations') {
        this.qb = qbWrapper;
        this.migrationsPath = migrationsPath;
        this.migrations = [];
    }

    /**
     * Load all migrations from directory
     */
    async loadMigrations() {
        try {
            const files = await fs.readdir(this.migrationsPath);
            const migrationFiles = files
                .filter(f => f.endsWith('.js'))
                .sort(); // Sort to ensure order

            this.migrations = [];
            for (const file of migrationFiles) {
                const filePath = path.join(this.migrationsPath, file);
                const migration = await import(filePath);
                this.migrations.push({
                    name: file,
                    ...migration.default
                });
            }

            return this.migrations;
        } catch (error) {
            if (error.code === 'ENOENT') {
                // Directory doesn't exist, create it
                await fs.mkdir(this.migrationsPath, { recursive: true });
                return [];
            }
            throw error;
        }
    }

    /**
     * Get migration status from app variables
     */
    async getMigrationStatus(appId) {
        try {
            // In Quickbase, we could store migration status in a dedicated table
            // For now, we'll return a simple object
            return {
                appliedMigrations: [],
                currentVersion: '0'
            };
        } catch (error) {
            return {
                appliedMigrations: [],
                currentVersion: '0'
            };
        }
    }

    /**
     * Run pending migrations
     */
    async migrate(appId, options = {}) {
        const { dryRun = false, targetVersion = null } = options;

        await this.loadMigrations();
        const status = await this.getMigrationStatus(appId);
        const app = this.qb.app(appId);

        const pendingMigrations = this.migrations.filter(
            m => !status.appliedMigrations.includes(m.name)
        );

        if (pendingMigrations.length === 0) {
            return { message: 'No pending migrations', migrations: [] };
        }

        const results = [];

        for (const migration of pendingMigrations) {
            if (targetVersion && migration.version > targetVersion) {
                break;
            }

            try {
                console.log(`Running migration: ${migration.name}`);

                if (!dryRun) {
                    await migration.up(app, this.qb);
                    status.appliedMigrations.push(migration.name);
                    status.currentVersion = migration.version;
                }

                results.push({
                    name: migration.name,
                    version: migration.version,
                    status: dryRun ? 'dry-run' : 'applied',
                    description: migration.description
                });
            } catch (error) {
                results.push({
                    name: migration.name,
                    version: migration.version,
                    status: 'failed',
                    error: error.message
                });
                throw new Error(`Migration ${migration.name} failed: ${error.message}`);
            }
        }

        return {
            message: `Applied ${results.length} migration(s)`,
            migrations: results
        };
    }

    /**
     * Rollback last migration
     */
    async rollback(appId, options = {}) {
        const { steps = 1, dryRun = false } = options;

        await this.loadMigrations();
        const status = await this.getMigrationStatus(appId);
        const app = this.qb.app(appId);

        const appliedMigrations = this.migrations
            .filter(m => status.appliedMigrations.includes(m.name))
            .reverse()
            .slice(0, steps);

        if (appliedMigrations.length === 0) {
            return { message: 'No migrations to rollback', migrations: [] };
        }

        const results = [];

        for (const migration of appliedMigrations) {
            try {
                console.log(`Rolling back migration: ${migration.name}`);

                if (!dryRun && migration.down) {
                    await migration.down(app, this.qb);
                    const index = status.appliedMigrations.indexOf(migration.name);
                    status.appliedMigrations.splice(index, 1);
                }

                results.push({
                    name: migration.name,
                    version: migration.version,
                    status: dryRun ? 'dry-run' : 'rolled-back',
                    description: migration.description
                });
            } catch (error) {
                results.push({
                    name: migration.name,
                    version: migration.version,
                    status: 'failed',
                    error: error.message
                });
                throw new Error(`Rollback ${migration.name} failed: ${error.message}`);
            }
        }

        return {
            message: `Rolled back ${results.length} migration(s)`,
            migrations: results
        };
    }

    /**
     * Generate a new migration file
     */
    async generateMigration(name, options = {}) {
        const timestamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
        const filename = `${timestamp}_${name}.js`;
        const filepath = path.join(this.migrationsPath, filename);

        const template = options.template || 'default';
        const content = this.getMigrationTemplate(name, template);

        await fs.mkdir(this.migrationsPath, { recursive: true });
        await fs.writeFile(filepath, content);

        return {
            filename,
            filepath,
            message: `Created migration: ${filename}`
        };
    }

    /**
     * Get migration template
     */
    getMigrationTemplate(name, template = 'default') {
        const templates = {
            default: `/**
 * Migration: ${name}
 * Generated: ${new Date().toISOString()}
 */

export default {
    version: '${Date.now()}',
    description: '${name}',

    /**
     * Run the migration
     * @param {AppWrapper} app - App wrapper instance
     * @param {QuickbaseWrapper} qb - Quickbase wrapper instance
     */
    async up(app, qb) {
        // Add your migration logic here
        // Example:
        // const table = await app.createTable({
        //     name: 'My New Table',
        //     description: 'Created by migration'
        // });
        //
        // await table.createField({
        //     label: 'Name',
        //     fieldType: 'text',
        //     required: true
        // });
    },

    /**
     * Rollback the migration
     * @param {AppWrapper} app - App wrapper instance
     * @param {QuickbaseWrapper} qb - Quickbase wrapper instance
     */
    async down(app, qb) {
        // Add your rollback logic here
        // Example:
        // const table = await app.findTableByName('My New Table');
        // if (table) {
        //     await table.delete();
        // }
    }
};
`,

            createTable: `/**
 * Migration: ${name}
 * Generated: ${new Date().toISOString()}
 */

export default {
    version: '${Date.now()}',
    description: 'Create table: ${name}',

    async up(app, qb) {
        const table = await app.createTable({
            name: '${name}',
            description: 'Created by migration',
            fields: [
                {
                    label: 'Name',
                    fieldType: 'text',
                    required: true
                },
                {
                    label: 'Description',
                    fieldType: 'text-multi-line',
                    required: false
                },
                {
                    label: 'Status',
                    fieldType: 'text-multiple-choice',
                    properties: {
                        choices: ['Active', 'Inactive', 'Pending']
                    }
                }
            ]
        });

        return table;
    },

    async down(app, qb) {
        const table = await app.findTableByName('${name}');
        if (table) {
            await table.delete();
        }
    }
};
`,

            addField: `/**
 * Migration: ${name}
 * Generated: ${new Date().toISOString()}
 */

export default {
    version: '${Date.now()}',
    description: 'Add field: ${name}',

    async up(app, qb) {
        // Update with your table ID
        const table = await app.getTable('TABLE_ID_HERE');

        await table.createField({
            label: '${name}',
            fieldType: 'text',
            required: false
        });
    },

    async down(app, qb) {
        const table = await app.getTable('TABLE_ID_HERE');
        const field = await table.findFieldByName('${name}');

        if (field) {
            await table.deleteField(field.id);
        }
    }
};
`
        };

        return templates[template] || templates.default;
    }

    /**
     * Compare app schemas (useful for generating migrations)
     */
    async compareSchemas(sourceAppId, targetAppId) {
        const sourceApp = this.qb.app(sourceAppId);
        const targetApp = this.qb.app(targetAppId);

        const sourceSchema = await sourceApp.exportSchema();
        const targetSchema = await targetApp.exportSchema();

        const differences = {
            tables: {
                added: [],
                removed: [],
                modified: []
            },
            fields: {
                added: [],
                removed: [],
                modified: []
            }
        };

        // Compare tables
        const sourceTables = new Map(sourceSchema.tables.map(t => [t.name, t]));
        const targetTables = new Map(targetSchema.tables.map(t => [t.name, t]));

        // Find added tables
        for (const [name, table] of sourceTables) {
            if (!targetTables.has(name)) {
                differences.tables.added.push(table);
            }
        }

        // Find removed tables
        for (const [name, table] of targetTables) {
            if (!sourceTables.has(name)) {
                differences.tables.removed.push(table);
            }
        }

        // Find modified tables (compare fields)
        for (const [name, sourceTable] of sourceTables) {
            if (targetTables.has(name)) {
                const targetTable = targetTables.get(name);
                const fieldDiffs = this.compareFields(sourceTable.fields, targetTable.fields);

                if (fieldDiffs.added.length > 0 || fieldDiffs.removed.length > 0 || fieldDiffs.modified.length > 0) {
                    differences.tables.modified.push({
                        name,
                        fields: fieldDiffs
                    });
                }
            }
        }

        return differences;
    }

    /**
     * Compare field lists
     */
    compareFields(sourceFields, targetFields) {
        const differences = {
            added: [],
            removed: [],
            modified: []
        };

        const sourceFieldMap = new Map(sourceFields.map(f => [f.label, f]));
        const targetFieldMap = new Map(targetFields.map(f => [f.label, f]));

        // Find added fields
        for (const [label, field] of sourceFieldMap) {
            if (!targetFieldMap.has(label)) {
                differences.added.push(field);
            }
        }

        // Find removed fields
        for (const [label, field] of targetFieldMap) {
            if (!sourceFieldMap.has(label)) {
                differences.removed.push(field);
            }
        }

        // Find modified fields
        for (const [label, sourceField] of sourceFieldMap) {
            if (targetFieldMap.has(label)) {
                const targetField = targetFieldMap.get(label);
                if (JSON.stringify(sourceField) !== JSON.stringify(targetField)) {
                    differences.modified.push({
                        from: targetField,
                        to: sourceField
                    });
                }
            }
        }

        return differences;
    }
}

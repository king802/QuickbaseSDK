import { TableWrapper } from './TableWrapper.js';

/**
 * AppWrapper - High-level wrapper for Quickbase Application operations
 */
export class AppWrapper {
    constructor(qbWrapper, appId, appData = null) {
        this.qb = qbWrapper;
        this.appId = appId;
        this.data = appData;
        this._tables = new Map();
    }

    /**
     * Get app details
     */
    async fetch() {
        this.data = await this.qb.client.getApp(this.appId);
        return this;
    }

    /**
     * Update app details
     */
    async update({ name, description }) {
        const updateData = {};
        if (name !== undefined) updateData.name = name;
        if (description !== undefined) updateData.description = description;

        this.data = await this.qb.client.updateApp(this.appId, updateData);
        return this;
    }

    /**
     * Delete the app
     */
    async delete() {
        await this.qb.client.deleteApp(this.appId);
        return true;
    }

    /**
     * Get all tables in the app
     */
    async getTables() {
        const tables = await this.qb.client.getTables(this.appId);
        return tables.map(table => {
            const wrapper = new TableWrapper(this.qb, table.id, table, this.appId);
            this._tables.set(table.id, wrapper);
            return wrapper;
        });
    }

    /**
     * Get a specific table by ID
     */
    async getTable(tableId) {
        if (this._tables.has(tableId)) {
            return this._tables.get(tableId);
        }

        const table = new TableWrapper(this.qb, tableId, null, this.appId);
        await table.fetch();
        this._tables.set(tableId, table);
        return table;
    }

    /**
     * Find a table by name
     */
    async findTableByName(name) {
        const tables = await this.getTables();
        return tables.find(table => table.data?.name === name);
    }

    /**
     * Create a new table
     */
    async createTable({ name, description, fields = [] }) {
        const tableData = await this.qb.client.createTable(this.appId, {
            name,
            description
        });

        const table = new TableWrapper(this.qb, tableData.id, tableData, this.appId);

        // Create fields if provided
        if (fields.length > 0) {
            for (const fieldConfig of fields) {
                await table.createField(fieldConfig);
            }
        }

        this._tables.set(tableData.id, table);
        return table;
    }

    /**
     * Get all webhooks for the app
     */
    async getWebhooks() {
        return await this.qb.client.getAppEvents(this.appId);
    }

    /**
     * Create a webhook
     */
    async createWebhook(webhookConfig) {
        return await this.qb.client.createAppEvent(this.appId, webhookConfig);
    }

    /**
     * Delete a webhook
     */
    async deleteWebhook(eventId) {
        return await this.qb.client.deleteAppEvent(this.appId, eventId);
    }

    /**
     * Export app structure as schema
     */
    async exportSchema() {
        const tables = await this.getTables();
        const schema = {
            app: {
                id: this.appId,
                name: this.data?.name,
                description: this.data?.description,
                created: this.data?.created,
                updated: this.data?.updated
            },
            tables: []
        };

        for (const table of tables) {
            const tableSchema = await table.exportSchema();
            schema.tables.push(tableSchema);
        }

        const webhooks = await this.getWebhooks();
        if (webhooks && webhooks.length > 0) {
            schema.webhooks = webhooks;
        }

        return schema;
    }

    /**
     * Clone the app (structure only, not data)
     */
    async clone(newName, cloneData = false) {
        // Create new app
        const newApp = await this.qb.createApp({
            name: newName,
            description: `Clone of ${this.data?.name || this.appId}`
        });

        // Get schema
        const schema = await this.exportSchema();

        // Create tables and fields
        for (const tableSchema of schema.tables) {
            const newTable = await newApp.createTable({
                name: tableSchema.name,
                description: tableSchema.description,
                fields: tableSchema.fields
            });

            // Clone relationships would go here
            // Clone reports would go here

            // Clone data if requested
            if (cloneData) {
                const sourceTable = await this.getTable(tableSchema.id);
                const records = await sourceTable.queryAll();
                if (records.data && records.data.length > 0) {
                    await newTable.createRecords(records.data);
                }
            }
        }

        return newApp;
    }

    /**
     * Get app statistics
     */
    async getStats() {
        const tables = await this.getTables();
        const stats = {
            tableCount: tables.length,
            fieldCount: 0,
            recordCount: 0,
            tables: []
        };

        for (const table of tables) {
            const fields = await table.getFields();
            const recordCount = await table.getRecordCount();

            stats.fieldCount += fields.length;
            stats.recordCount += recordCount;
            stats.tables.push({
                id: table.tableId,
                name: table.data?.name,
                fieldCount: fields.length,
                recordCount
            });
        }

        return stats;
    }

    /**
     * Search across all tables in the app
     */
    async search(searchTerm, options = {}) {
        const { tables: tablesToSearch, fieldTypes } = options;
        const tables = tablesToSearch || await this.getTables();
        const results = [];

        for (const table of tables) {
            const tableResults = await table.search(searchTerm, { fieldTypes });
            if (tableResults.data && tableResults.data.length > 0) {
                results.push({
                    tableId: table.tableId,
                    tableName: table.data?.name,
                    records: tableResults.data
                });
            }
        }

        return results;
    }

    /**
     * Validate app structure
     */
    async validate() {
        const tables = await this.getTables();
        const issues = [];

        for (const table of tables) {
            const tableIssues = await table.validate();
            if (tableIssues.length > 0) {
                issues.push({
                    tableId: table.tableId,
                    tableName: table.data?.name,
                    issues: tableIssues
                });
            }
        }

        return {
            valid: issues.length === 0,
            issues
        };
    }

    /**
     * Get app URL
     */
    getUrl() {
        return `https://${this.qb.realm}.quickbase.com/db/${this.appId}`;
    }

    /**
     * Chain helper - returns this for method chaining
     */
    get id() {
        return this.appId;
    }

    get name() {
        return this.data?.name;
    }

    get description() {
        return this.data?.description;
    }
}

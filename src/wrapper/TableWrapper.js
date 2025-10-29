import { QueryBuilder } from '../qbl/QueryBuilder.js';

/**
 * TableWrapper - High-level wrapper for Quickbase Table operations
 */
export class TableWrapper {
    constructor(qbWrapper, tableId, tableData = null, appId = null) {
        this.qb = qbWrapper;
        this.tableId = tableId;
        this.data = tableData;
        this.appId = appId;
        this._fields = null;
        this._fieldsByName = new Map();
    }

    /**
     * Get table details
     */
    async fetch() {
        this.data = await this.qb.client.getTable(this.tableId);
        if (this.data && this.data.appId) {
            this.appId = this.data.appId;
        }
        return this;
    }

    /**
     * Update table details
     */
    async update({ name, description }) {
        const updateData = {};
        if (name !== undefined) updateData.name = name;
        if (description !== undefined) updateData.description = description;

        this.data = await this.qb.client.updateTable(this.tableId, updateData);
        return this;
    }

    /**
     * Delete the table
     */
    async delete() {
        await this.qb.client.deleteTable(this.tableId);
        return true;
    }

    /**
     * Get all fields in the table
     */
    async getFields(refresh = false) {
        if (!this._fields || refresh) {
            this._fields = await this.qb.client.getFields(this.tableId);
            this._fieldsByName.clear();
            this._fields.forEach(field => {
                this._fieldsByName.set(field.label, field);
            });
        }
        return this._fields;
    }

    /**
     * Get a specific field by ID
     */
    async getField(fieldId) {
        return await this.qb.client.getField(fieldId, this.tableId);
    }

    /**
     * Find a field by name
     */
    async findFieldByName(name) {
        const fields = await this.getFields();
        return fields.find(field => field.label === name);
    }

    /**
     * Create a new field
     */
    async createField(fieldConfig) {
        const field = await this.qb.client.createField(this.tableId, fieldConfig);
        this._fields = null; // Invalidate cache
        return field;
    }

    /**
     * Update a field
     */
    async updateField(fieldId, fieldConfig) {
        const field = await this.qb.client.updateField(fieldId, this.tableId, fieldConfig);
        this._fields = null; // Invalidate cache
        return field;
    }

    /**
     * Delete a field
     */
    async deleteField(fieldId) {
        await this.qb.client.deleteField(fieldId, this.tableId);
        this._fields = null; // Invalidate cache
        return true;
    }

    /**
     * Create a query builder for this table
     */
    query() {
        return new QueryBuilder();
    }

    /**
     * Query records using a query builder or query object
     */
    async queryRecords(query) {
        const queryObj = query instanceof QueryBuilder ? query.build() : query;
        return await this.qb.client.query(this.tableId, queryObj);
    }

    /**
     * Get all records (handles pagination automatically)
     */
    async queryAll(query = {}) {
        return await this.qb.bulk.queryAll(this.tableId, query);
    }

    /**
     * Get a single record by ID
     */
    async getRecord(recordId) {
        return await this.qb.getRecord(this.tableId, recordId);
    }

    /**
     * Find records matching criteria
     */
    async find(criteria) {
        const query = new QueryBuilder();

        // Build query from criteria object
        Object.entries(criteria).forEach(([fieldId, value]) => {
            if (typeof value === 'object' && value.operator) {
                query.where(fieldId, value.operator, value.value);
            } else {
                query.equals(fieldId, value);
            }
        });

        return await this.queryRecords(query);
    }

    /**
     * Find first record matching criteria
     */
    async findOne(criteria) {
        const query = new QueryBuilder();

        Object.entries(criteria).forEach(([fieldId, value]) => {
            if (typeof value === 'object' && value.operator) {
                query.where(fieldId, value.operator, value.value);
            } else {
                query.equals(fieldId, value);
            }
        });

        query.limit(1);
        const result = await this.queryRecords(query);
        return result.data && result.data.length > 0 ? result.data[0] : null;
    }

    /**
     * Create a record
     */
    async createRecord(record) {
        const result = await this.qb.createRecords(this.tableId, record);
        return result.data && result.data.length > 0 ? result.data[0] : result;
    }

    /**
     * Create multiple records
     */
    async createRecords(records) {
        return await this.qb.createRecords(this.tableId, records);
    }

    /**
     * Update a record
     */
    async updateRecord(record) {
        const result = await this.qb.updateRecords(this.tableId, record);
        return result.data && result.data.length > 0 ? result.data[0] : result;
    }

    /**
     * Update multiple records
     */
    async updateRecords(records) {
        return await this.qb.updateRecords(this.tableId, records);
    }

    /**
     * Upsert records
     */
    async upsertRecords(records, keyFieldId) {
        return await this.qb.upsertRecords(this.tableId, records, keyFieldId);
    }

    /**
     * Delete records matching query
     */
    async deleteRecords(query) {
        return await this.qb.deleteRecords(this.tableId, query);
    }

    /**
     * Delete a specific record by ID
     */
    async deleteRecord(recordId) {
        const query = new QueryBuilder().where(3, 'EX', recordId);
        return await this.deleteRecords(query);
    }

    /**
     * Get record count
     */
    async getRecordCount(query = null) {
        const queryObj = query ? (query instanceof QueryBuilder ? query.build() : query) : {};
        const result = await this.qb.client.query(this.tableId, {
            ...queryObj,
            select: [3], // Just get record ID
            options: { skip: 0, top: 1 }
        });
        return result.metadata?.totalRecords || 0;
    }

    /**
     * Search for records containing a term
     */
    async search(searchTerm, options = {}) {
        const { fieldTypes = ['text', 'rich-text', 'email'] } = options;
        const fields = await this.getFields();

        // Build query to search text fields
        const query = new QueryBuilder();
        let firstField = true;

        fields.forEach(field => {
            if (fieldTypes.includes(field.fieldType)) {
                if (firstField) {
                    query.contains(field.id, searchTerm);
                    firstField = false;
                } else {
                    query.or(field.id, 'CT', searchTerm);
                }
            }
        });

        return await this.queryRecords(query);
    }

    /**
     * Get reports for this table
     */
    async getReports() {
        if (!this.appId) {
            await this.fetch(); // Get app ID
        }
        return await this.qb.client.getReports(this.tableId, this.appId);
    }

    /**
     * Create a report
     */
    async createReport(reportConfig) {
        if (!this.appId) {
            await this.fetch();
        }
        return await this.qb.client.createReport(this.tableId, this.appId, reportConfig);
    }

    /**
     * Export table schema
     */
    async exportSchema() {
        const fields = await this.getFields();
        const reports = await this.getReports();

        return {
            id: this.tableId,
            name: this.data?.name,
            description: this.data?.description,
            fields: fields.map(field => ({
                id: field.id,
                label: field.label,
                type: field.fieldType,
                required: field.required,
                unique: field.unique,
                properties: field.properties
            })),
            reports: reports || []
        };
    }

    /**
     * Clone the table (structure only, not data)
     */
    async clone(newName, targetAppId = null, cloneData = false) {
        const targetApp = targetAppId || this.appId;
        if (!targetApp) {
            throw new Error('Cannot clone table without app ID');
        }

        // Get current schema
        const schema = await this.exportSchema();

        // Create new table
        const newTable = await this.qb.client.createTable(targetApp, {
            name: newName,
            description: schema.description
        });

        const newTableWrapper = new TableWrapper(this.qb, newTable.id, newTable, targetApp);

        // Create fields
        for (const field of schema.fields) {
            // Skip system fields (1-5)
            if (field.id > 5) {
                await newTableWrapper.createField({
                    label: field.label,
                    fieldType: field.type,
                    required: field.required,
                    unique: field.unique,
                    properties: field.properties
                });
            }
        }

        // Clone data if requested
        if (cloneData) {
            const records = await this.queryAll();
            if (records.data && records.data.length > 0) {
                await newTableWrapper.createRecords(records.data);
            }
        }

        return newTableWrapper;
    }

    /**
     * Validate table structure
     */
    async validate() {
        const issues = [];
        const fields = await this.getFields();

        // Check for duplicate field names
        const fieldNames = new Map();
        fields.forEach(field => {
            if (fieldNames.has(field.label)) {
                issues.push({
                    type: 'duplicate_field_name',
                    field: field.label,
                    message: `Duplicate field name: ${field.label}`
                });
            }
            fieldNames.set(field.label, field.id);
        });

        // Check for required fields without default values
        fields.forEach(field => {
            if (field.required && !field.properties?.defaultValue) {
                issues.push({
                    type: 'required_without_default',
                    field: field.label,
                    message: `Required field "${field.label}" has no default value`
                });
            }
        });

        return issues;
    }

    /**
     * Batch operations for this table
     */
    batch = {
        createRecords: async (records, batchSize = 100) => {
            return await this.qb.bulk.createRecords(this.tableId, records, batchSize);
        },

        updateRecords: async (records, batchSize = 100) => {
            return await this.qb.bulk.updateRecords(this.tableId, records, batchSize);
        }
    };

    /**
     * Get table URL
     */
    getUrl() {
        return `https://${this.qb.realm}.quickbase.com/db/${this.tableId}`;
    }

    /**
     * Getters
     */
    get id() {
        return this.tableId;
    }

    get name() {
        return this.data?.name;
    }

    get description() {
        return this.data?.description;
    }
}

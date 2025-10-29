import { QuickbaseClient } from '../api/client.js';
import { QueryBuilder } from '../qbl/QueryBuilder.js';
import { AppWrapper } from './AppWrapper.js';
import { TableWrapper } from './TableWrapper.js';

/**
 * QuickbaseWrapper - High-level wrapper for Quickbase operations
 * Provides an easy-to-use interface for working with Quickbase apps, tables, fields, and records
 */
export class QuickbaseWrapper {
    constructor(realm, userToken) {
        this.client = new QuickbaseClient(realm, userToken);
        this.realm = realm;
        this.userToken = userToken;
    }

    /**
     * Create a new query builder instance
     */
    query() {
        return new QueryBuilder();
    }

    /**
     * Get an app wrapper for a specific app
     * @param {string} appId - The app ID
     */
    app(appId) {
        return new AppWrapper(this, appId);
    }

    /**
     * Create a new application
     * @param {Object} options - App configuration
     * @param {string} options.name - App name
     * @param {string} options.description - App description
     */
    async createApp({ name, description }) {
        const result = await this.client.createApp({ name, description });
        return new AppWrapper(this, result.id, result);
    }

    /**
     * Get application details
     * @param {string} appId - The app ID
     */
    async getApp(appId) {
        const appData = await this.client.getApp(appId);
        return new AppWrapper(this, appId, appData);
    }

    /**
     * Delete an application
     * @param {string} appId - The app ID
     */
    async deleteApp(appId) {
        return await this.client.deleteApp(appId);
    }

    /**
     * Get a table wrapper for a specific table
     * @param {string} tableId - The table ID
     */
    table(tableId) {
        return new TableWrapper(this, tableId);
    }

    /**
     * Get all tables for an app
     * @param {string} appId - The app ID
     */
    async getTables(appId) {
        const tables = await this.client.getTables(appId);
        return tables.map(table => new TableWrapper(this, table.id, table));
    }

    /**
     * Query records from a table
     * @param {string} tableId - The table ID
     * @param {QueryBuilder|Object} query - Query builder instance or query object
     */
    async queryRecords(tableId, query) {
        const queryObj = query instanceof QueryBuilder ? query.build() : query;
        return await this.client.query(tableId, queryObj);
    }

    /**
     * Get a single record by ID
     * @param {string} tableId - The table ID
     * @param {number} recordId - The record ID
     */
    async getRecord(tableId, recordId) {
        const query = new QueryBuilder()
            .where(3, 'EX', recordId)  // Field 3 is Record ID
            .limit(1)
            .build();

        const result = await this.client.query(tableId, query);
        return result.data && result.data.length > 0 ? result.data[0] : null;
    }

    /**
     * Create records in a table
     * @param {string} tableId - The table ID
     * @param {Array|Object} records - Single record or array of records
     */
    async createRecords(tableId, records) {
        const recordsArray = Array.isArray(records) ? records : [records];
        return await this.client.createRecords(tableId, recordsArray);
    }

    /**
     * Update records in a table
     * @param {string} tableId - The table ID
     * @param {Array|Object} records - Single record or array of records (must include record ID)
     */
    async updateRecords(tableId, records) {
        const recordsArray = Array.isArray(records) ? records : [records];
        return await this.client.updateRecords(tableId, recordsArray);
    }

    /**
     * Upsert records (create or update based on key field)
     * @param {string} tableId - The table ID
     * @param {Array|Object} records - Single record or array of records
     * @param {number|string} keyFieldId - The field to use as key for matching
     */
    async upsertRecords(tableId, records, keyFieldId) {
        const recordsArray = Array.isArray(records) ? records : [records];

        // For each record, check if it exists
        const upsertResults = [];
        for (const record of recordsArray) {
            const keyValue = record[keyFieldId];
            if (!keyValue) {
                // No key value, create new record
                const result = await this.createRecords(tableId, record);
                upsertResults.push(result);
                continue;
            }

            // Check if record exists
            const existing = await this.queryRecords(tableId,
                new QueryBuilder().where(keyFieldId, 'EX', keyValue).limit(1)
            );

            if (existing.data && existing.data.length > 0) {
                // Update existing record
                const recordId = existing.data[0][3]?.value; // Field 3 is Record ID
                const result = await this.updateRecords(tableId, {
                    ...record,
                    [3]: { value: recordId }
                });
                upsertResults.push(result);
            } else {
                // Create new record
                const result = await this.createRecords(tableId, record);
                upsertResults.push(result);
            }
        }

        return upsertResults;
    }

    /**
     * Delete records from a table
     * @param {string} tableId - The table ID
     * @param {QueryBuilder|string} query - Query builder or QBL where clause
     */
    async deleteRecords(tableId, query) {
        const whereClause = query instanceof QueryBuilder ? query.buildWhere() : query;
        return await this.client.deleteRecords(tableId, whereClause);
    }

    /**
     * Bulk operations helper
     */
    bulk = {
        /**
         * Create records in batches
         */
        createRecords: async (tableId, records, batchSize = 100) => {
            const results = [];
            for (let i = 0; i < records.length; i += batchSize) {
                const batch = records.slice(i, i + batchSize);
                const result = await this.createRecords(tableId, batch);
                results.push(result);
            }
            return results;
        },

        /**
         * Update records in batches
         */
        updateRecords: async (tableId, records, batchSize = 100) => {
            const results = [];
            for (let i = 0; i < records.length; i += batchSize) {
                const batch = records.slice(i, i + batchSize);
                const result = await this.updateRecords(tableId, batch);
                results.push(result);
            }
            return results;
        },

        /**
         * Query all records (handles pagination automatically)
         */
        queryAll: async (tableId, query) => {
            const queryObj = query instanceof QueryBuilder ? query.build() : query;
            const allRecords = [];
            let skip = 0;
            const pageSize = 1000;

            while (true) {
                const result = await this.client.query(tableId, {
                    ...queryObj,
                    options: {
                        ...(queryObj.options || {}),
                        skip,
                        top: pageSize
                    }
                });

                if (result.data && result.data.length > 0) {
                    allRecords.push(...result.data);
                    skip += result.data.length;

                    // If we got less than pageSize, we're done
                    if (result.data.length < pageSize) {
                        break;
                    }
                } else {
                    break;
                }
            }

            return { data: allRecords, fields: allRecords.length > 0 ? allRecords[0].fields : [] };
        }
    };

    /**
     * Field operations
     */
    fields = {
        /**
         * Get all fields for a table
         */
        getAll: async (tableId) => {
            return await this.client.getFields(tableId);
        },

        /**
         * Get a specific field
         */
        get: async (fieldId, tableId) => {
            return await this.client.getField(fieldId, tableId);
        },

        /**
         * Create a new field
         */
        create: async (tableId, fieldConfig) => {
            return await this.client.createField(tableId, fieldConfig);
        },

        /**
         * Update a field
         */
        update: async (fieldId, tableId, fieldConfig) => {
            return await this.client.updateField(fieldId, tableId, fieldConfig);
        },

        /**
         * Delete a field
         */
        delete: async (fieldId, tableId) => {
            return await this.client.deleteField(fieldId, tableId);
        }
    };

    /**
     * Relationship operations
     */
    relationships = {
        /**
         * Create a relationship between tables
         */
        create: async (parentTableId, childTableId, lookupFields = []) => {
            return await this.client.createRelationship(parentTableId, {
                childTableId,
                lookupFieldIds: lookupFields
            });
        },

        /**
         * Update a relationship
         */
        update: async (relationshipId, tableId, config) => {
            return await this.client.updateRelationship(relationshipId, tableId, config);
        },

        /**
         * Delete a relationship
         */
        delete: async (relationshipId, tableId) => {
            return await this.client.deleteRelationship(relationshipId, tableId);
        }
    };

    /**
     * Report operations
     */
    reports = {
        /**
         * Get all reports for a table
         */
        getAll: async (tableId, appId) => {
            return await this.client.getReports(tableId, appId);
        },

        /**
         * Get a specific report
         */
        get: async (reportId, tableId, appId) => {
            return await this.client.getReport(reportId, tableId, appId);
        },

        /**
         * Create a report
         */
        create: async (tableId, appId, reportConfig) => {
            return await this.client.createReport(tableId, appId, reportConfig);
        },

        /**
         * Update a report
         */
        update: async (reportId, tableId, appId, reportConfig) => {
            return await this.client.updateReport(reportId, tableId, appId, reportConfig);
        },

        /**
         * Delete a report
         */
        delete: async (reportId, tableId, appId) => {
            return await this.client.deleteReport(reportId, tableId, appId);
        }
    };

    /**
     * Webhook/Event operations
     */
    webhooks = {
        /**
         * Get all webhooks for an app
         */
        getAll: async (appId) => {
            return await this.client.getAppEvents(appId);
        },

        /**
         * Create a webhook
         */
        create: async (appId, webhookConfig) => {
            return await this.client.createAppEvent(appId, webhookConfig);
        },

        /**
         * Delete a webhook
         */
        delete: async (appId, eventId) => {
            return await this.client.deleteAppEvent(appId, eventId);
        }
    };

    /**
     * User operations
     */
    users = {
        /**
         * Get all users
         */
        getAll: async (accountId) => {
            return await this.client.getUsers(accountId);
        },

        /**
         * Get a specific user
         */
        get: async (userId) => {
            return await this.client.getUser(userId);
        }
    };

    /**
     * Utility functions
     */
    utils = {
        /**
         * Format a record for create/update (convert object to QB format)
         */
        formatRecord: (record) => {
            return Object.entries(record).reduce((acc, [fieldId, value]) => {
                acc[fieldId] = { value };
                return acc;
            }, {});
        },

        /**
         * Parse a record from QB format to simple object
         */
        parseRecord: (qbRecord) => {
            return Object.entries(qbRecord).reduce((acc, [fieldId, fieldData]) => {
                acc[fieldId] = fieldData.value;
                return acc;
            }, {});
        },

        /**
         * Format multiple records
         */
        formatRecords: (records) => {
            return records.map(record => this.utils.formatRecord(record));
        },

        /**
         * Parse multiple records
         */
        parseRecords: (qbRecords) => {
            return qbRecords.map(record => this.utils.parseRecord(record));
        }
    };
}

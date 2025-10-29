/**
 * Quickbase SDK - Main Entry Point
 *
 * Export all wrapper components for easy importing
 */

// Main wrapper classes
export { QuickbaseWrapper } from './wrapper/QuickbaseWrapper.js';
export { AppWrapper } from './wrapper/AppWrapper.js';
export { TableWrapper } from './wrapper/TableWrapper.js';

// QBL Query Builder
export { QueryBuilder, FieldReference, FormulaBuilder } from './qbl/QueryBuilder.js';

// API Client (low-level access)
export { QuickbaseClient } from './api/client.js';

// Migration Manager
export { MigrationManager } from './migrations/MigrationManager.js';

// Configuration
export { config } from './config/index.js';

/**
 * Quick start function
 * @param {string} realm - Quickbase realm
 * @param {string} userToken - User token
 * @returns {QuickbaseWrapper} Configured wrapper instance
 */
export function createQuickbaseClient(realm, userToken) {
    const { QuickbaseWrapper } = await import('./wrapper/QuickbaseWrapper.js');
    return new QuickbaseWrapper(realm, userToken);
}

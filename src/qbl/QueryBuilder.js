/**
 * QBL (Quickbase Query Language) Query Builder
 * Provides a fluent interface for building Quickbase queries
 */
export class QueryBuilder {
    constructor() {
        this.conditions = [];
        this.sortFields = [];
        this.selectFields = [];
        this.groupByFields = [];
        this._limit = null;
        this._skip = null;
    }

    /**
     * Add a where condition
     * @param {number|string} fieldId - Field ID or field name
     * @param {string} operator - Comparison operator (EX, CT, BF, AF, etc.)
     * @param {*} value - Value to compare
     */
    where(fieldId, operator, value) {
        this.conditions.push({ fieldId, operator, value });
        return this;
    }

    /**
     * Add an AND condition
     */
    and(fieldId, operator, value) {
        return this.where(fieldId, operator, value);
    }

    /**
     * Add an OR condition (requires manual QBL construction for complex OR)
     */
    or(fieldId, operator, value) {
        this.conditions.push({ fieldId, operator, value, logicalOperator: 'OR' });
        return this;
    }

    /**
     * Equals condition
     */
    equals(fieldId, value) {
        return this.where(fieldId, 'EX', value);
    }

    /**
     * Not equals condition
     */
    notEquals(fieldId, value) {
        return this.where(fieldId, 'XEX', value);
    }

    /**
     * Contains condition
     */
    contains(fieldId, value) {
        return this.where(fieldId, 'CT', value);
    }

    /**
     * Starts with condition
     */
    startsWith(fieldId, value) {
        return this.where(fieldId, 'SW', value);
    }

    /**
     * Before date condition
     */
    before(fieldId, date) {
        return this.where(fieldId, 'BF', date);
    }

    /**
     * After date condition
     */
    after(fieldId, date) {
        return this.where(fieldId, 'AF', date);
    }

    /**
     * On or before date condition
     */
    onOrBefore(fieldId, date) {
        return this.where(fieldId, 'OBF', date);
    }

    /**
     * On or after date condition
     */
    onOrAfter(fieldId, date) {
        return this.where(fieldId, 'OAF', date);
    }

    /**
     * Greater than condition
     */
    greaterThan(fieldId, value) {
        return this.where(fieldId, 'GT', value);
    }

    /**
     * Less than condition
     */
    lessThan(fieldId, value) {
        return this.where(fieldId, 'LT', value);
    }

    /**
     * Greater than or equal condition
     */
    greaterThanOrEqual(fieldId, value) {
        return this.where(fieldId, 'GTE', value);
    }

    /**
     * Less than or equal condition
     */
    lessThanOrEqual(fieldId, value) {
        return this.where(fieldId, 'LTE', value);
    }

    /**
     * Has value (is not empty)
     */
    hasValue(fieldId) {
        return this.where(fieldId, 'XEX', '');
    }

    /**
     * Is empty
     */
    isEmpty(fieldId) {
        return this.where(fieldId, 'EX', '');
    }

    /**
     * Is true (for checkbox fields)
     */
    isTrue(fieldId) {
        return this.where(fieldId, 'EX', true);
    }

    /**
     * Is false (for checkbox fields)
     */
    isFalse(fieldId) {
        return this.where(fieldId, 'EX', false);
    }

    /**
     * Add sort order
     * @param {number|string} fieldId - Field ID to sort by
     * @param {string} order - 'ASC' or 'DESC'
     */
    orderBy(fieldId, order = 'ASC') {
        this.sortFields.push({ fieldId, order: order.toUpperCase() });
        return this;
    }

    /**
     * Sort ascending
     */
    sortBy(fieldId) {
        return this.orderBy(fieldId, 'ASC');
    }

    /**
     * Sort descending
     */
    sortByDesc(fieldId) {
        return this.orderBy(fieldId, 'DESC');
    }

    /**
     * Select specific fields to return
     */
    select(...fieldIds) {
        this.selectFields = fieldIds;
        return this;
    }

    /**
     * Group by fields
     */
    groupBy(...fieldIds) {
        this.groupByFields = fieldIds;
        return this;
    }

    /**
     * Limit number of results
     */
    limit(count) {
        this._limit = count;
        return this;
    }

    /**
     * Skip number of results (pagination)
     */
    skip(count) {
        this._skip = count;
        return this;
    }

    /**
     * Pagination helper - get page N with size items per page
     */
    page(pageNumber, pageSize = 100) {
        this._skip = (pageNumber - 1) * pageSize;
        this._limit = pageSize;
        return this;
    }

    /**
     * Build the QBL where clause
     */
    buildWhere() {
        if (this.conditions.length === 0) return '';

        return this.conditions.map((condition, index) => {
            const prefix = index > 0 && condition.logicalOperator === 'OR' ? 'OR' : 'AND';
            const operator = condition.operator;
            const value = this.formatValue(condition.value);

            if (index === 0) {
                return `{${condition.fieldId}.${operator}.${value}}`;
            }

            return `${prefix}{${condition.fieldId}.${operator}.${value}}`;
        }).join('');
    }

    /**
     * Format value for QBL
     */
    formatValue(value) {
        if (value === null || value === undefined) return '';
        if (typeof value === 'boolean') return value ? '1' : '0';
        if (typeof value === 'number') return value.toString();
        if (typeof value === 'string') return `'${value.replace(/'/g, "\\'")}'`;
        if (value instanceof Date) return value.toISOString();
        return String(value);
    }

    /**
     * Build the complete query object for Quickbase API
     */
    build() {
        const query = {};

        // Add where clause
        const whereClause = this.buildWhere();
        if (whereClause) {
            query.where = whereClause;
        }

        // Add sort
        if (this.sortFields.length > 0) {
            query.sortBy = this.sortFields.map(sort => ({
                fieldId: sort.fieldId,
                order: sort.order
            }));
        }

        // Add select
        if (this.selectFields.length > 0) {
            query.select = this.selectFields;
        }

        // Add group by
        if (this.groupByFields.length > 0) {
            query.groupBy = this.groupByFields.map(fieldId => ({ fieldId }));
        }

        // Add options
        if (this._limit !== null || this._skip !== null) {
            query.options = {};
            if (this._skip !== null) query.options.skip = this._skip;
            if (this._limit !== null) query.options.top = this._limit;
        }

        return query;
    }

    /**
     * Reset the query builder
     */
    reset() {
        this.conditions = [];
        this.sortFields = [];
        this.selectFields = [];
        this.groupByFields = [];
        this._limit = null;
        this._skip = null;
        return this;
    }

    /**
     * Clone the query builder
     */
    clone() {
        const newBuilder = new QueryBuilder();
        newBuilder.conditions = [...this.conditions];
        newBuilder.sortFields = [...this.sortFields];
        newBuilder.selectFields = [...this.selectFields];
        newBuilder.groupByFields = [...this.groupByFields];
        newBuilder._limit = this._limit;
        newBuilder._skip = this._skip;
        return newBuilder;
    }

    /**
     * Create a raw QBL where clause (for complex queries)
     */
    static raw(whereClause) {
        const builder = new QueryBuilder();
        builder.conditions.push({ raw: whereClause });
        return builder;
    }

    /**
     * QBL operator constants
     */
    static OPERATORS = {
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
        LESS_THAN_OR_EQUAL: 'LTE',
        HAS_VALUE: 'XEX',  // Not equal to empty
        IS_EMPTY: 'EX',    // Equal to empty
    };
}

/**
 * QBL Field Reference Builder
 * Helps build field references with proper escaping
 */
export class FieldReference {
    constructor(fieldId) {
        this.fieldId = fieldId;
    }

    toString() {
        return `[${this.fieldId}]`;
    }
}

/**
 * QBL Formula Builder
 * Helps build formulas for formula fields
 */
export class FormulaBuilder {
    constructor() {
        this.expression = '';
    }

    /**
     * Add a field reference
     */
    field(fieldId) {
        this.expression += `[${fieldId}]`;
        return this;
    }

    /**
     * Add raw text
     */
    raw(text) {
        this.expression += text;
        return this;
    }

    /**
     * Add a string literal
     */
    string(value) {
        this.expression += `"${value.replace(/"/g, '\\"')}"`;
        return this;
    }

    /**
     * Add a number
     */
    number(value) {
        this.expression += value.toString();
        return this;
    }

    /**
     * Add a function call
     */
    fn(functionName, ...args) {
        this.expression += `${functionName}(${args.join(',')})`;
        return this;
    }

    /**
     * If/Then/Else
     */
    if(condition) {
        this.expression += `If(${condition},`;
        return this;
    }

    then(value) {
        this.expression += `${value},`;
        return this;
    }

    else(value) {
        this.expression += `${value})`;
        return this;
    }

    /**
     * Build the formula
     */
    build() {
        return this.expression;
    }

    /**
     * Common formula functions
     */
    static FUNCTIONS = {
        TODAY: 'Today()',
        NOW: 'Now()',
        USER: 'User()',
        USERID: 'UserID()',
        YEAR: (date) => `Year(${date})`,
        MONTH: (date) => `Month(${date})`,
        DAY: (date) => `Day(${date})`,
        DAYS: (startDate, endDate) => `Days(${startDate},${endDate})`,
        ROUND: (number, decimals) => `Round(${number},${decimals})`,
        ABS: (number) => `Abs(${number})`,
        UPPER: (text) => `Upper(${text})`,
        LOWER: (text) => `Lower(${text})`,
        TRIM: (text) => `Trim(${text})`,
        LEFT: (text, length) => `Left(${text},${length})`,
        RIGHT: (text, length) => `Right(${text},${length})`,
        MID: (text, start, length) => `Mid(${text},${start},${length})`,
        CONCATENATE: (...args) => `${args.join('&')}`,
    };
}

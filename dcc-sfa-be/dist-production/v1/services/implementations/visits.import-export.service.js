"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.VisitsImportExportService = void 0;
const import_export_service_1 = require("../base/import-export.service");
const client_1 = require("@prisma/client");
const prisma_client_1 = __importDefault(require("../../../configs/prisma.client"));
const dateFilters_1 = require("../../../utils/dateFilters");
const permissions_config_1 = require("../../../configs/permissions.config");
class VisitsImportExportService extends import_export_service_1.ImportExportService {
    modelName = 'visits';
    displayName = 'Visits';
    uniqueFields = [];
    searchFields = [
        'purpose',
        'status',
        'visit_notes',
        'customer_feedback',
    ];
    validationCache = new Map();
    masterTableConfigs = [
        {
            masterTable: 'customers',
            masterKey: 'id',
            masterDisplayFields: ['id', 'name', 'code', 'email', 'phone_number'],
            sheetName: 'Ref - Customers',
            description: 'Use the ID from this sheet in the Customer ID column',
        },
        {
            masterTable: 'users',
            masterKey: 'id',
            masterDisplayFields: ['id', 'name', 'email', 'employee_id'],
            sheetName: 'Ref - Salespersons',
            description: 'Use the ID from this sheet in the Salesperson ID column',
        },
    ];
    columns = [
        {
            key: 'customer_id',
            header: 'Customer ID',
            width: 15,
            required: true,
            type: 'number',
            validation: value => {
                if (!value)
                    return 'Customer ID is required';
                const id = parseInt(value);
                if (isNaN(id) || id <= 0)
                    return 'Customer ID must be a positive number';
                return true;
            },
            transform: value => parseInt(value),
            description: 'ID of the customer being visited (required)',
        },
        {
            key: 'sales_person_id',
            header: 'Sales Person ID',
            width: 15,
            required: true,
            type: 'number',
            validation: value => {
                if (!value)
                    return 'Sales Person ID is required';
                const id = parseInt(value);
                if (isNaN(id) || id <= 0)
                    return 'Sales Person ID must be a positive number';
                return true;
            },
            transform: value => parseInt(value),
            description: 'ID of the salesperson making the visit (required)',
        },
        {
            key: 'route_id',
            header: 'Route ID',
            width: 15,
            type: 'number',
            validation: value => {
                if (!value)
                    return true;
                const id = parseInt(value);
                if (isNaN(id) || id <= 0)
                    return 'Route ID must be a positive number';
                return true;
            },
            transform: value => (value ? parseInt(value) : null),
            description: 'ID of the route (optional)',
        },
        {
            key: 'zones_id',
            header: 'Zone ID',
            width: 15,
            type: 'number',
            validation: value => {
                if (!value)
                    return true;
                const id = parseInt(value);
                if (isNaN(id) || id <= 0)
                    return 'Zone ID must be a positive number';
                return true;
            },
            transform: value => (value ? parseInt(value) : null),
            description: 'ID of the zone (optional)',
        },
        {
            key: 'visit_date',
            header: 'Visit Date',
            width: 20,
            type: 'date',
            validation: value => {
                if (!value)
                    return true;
                if (isNaN(Date.parse(value)))
                    return 'Invalid date format (use YYYY-MM-DD)';
                return true;
            },
            transform: value => (value ? new Date(value) : new Date()),
            description: 'Date of visit (optional, defaults to current date)',
        },
        {
            key: 'visit_time',
            header: 'Visit Time',
            width: 15,
            type: 'string',
            validation: value => {
                if (!value)
                    return true;
                if (value.length > 10)
                    return 'Visit time must be less than 10 characters';
                // Validate time format HH:MM
                const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
                return timeRegex.test(value) || 'Invalid time format (use HH:MM)';
            },
            description: 'Time of visit in HH:MM format (optional)',
        },
        {
            key: 'purpose',
            header: 'Purpose',
            width: 20,
            type: 'string',
            defaultValue: 'sales',
            validation: value => {
                if (!value)
                    return true;
                const validPurposes = [
                    'sales',
                    'collection',
                    'delivery',
                    'survey',
                    'support',
                    'followup',
                ];
                return (validPurposes.includes(value.toLowerCase()) ||
                    `Purpose must be one of: ${validPurposes.join(', ')}`);
            },
            transform: value => (value ? value.toLowerCase() : 'sales'),
            description: 'Visit purpose: sales, collection, delivery, survey, support, followup (defaults to sales)',
        },
        {
            key: 'status',
            header: 'Status',
            width: 15,
            type: 'string',
            defaultValue: 'planned',
            validation: value => {
                if (!value)
                    return true;
                const validStatuses = [
                    'planned',
                    'in-progress',
                    'completed',
                    'cancelled',
                    'missed',
                ];
                return (validStatuses.includes(value.toLowerCase()) ||
                    `Status must be one of: ${validStatuses.join(', ')}`);
            },
            transform: value => (value ? value.toLowerCase() : 'planned'),
            description: 'Visit status: planned, in-progress, completed, cancelled, missed (defaults to planned)',
        },
        {
            key: 'start_time',
            header: 'Start Time',
            width: 20,
            type: 'date',
            validation: value => {
                if (!value)
                    return true;
                if (isNaN(Date.parse(value)))
                    return 'Invalid date format (use YYYY-MM-DD HH:MM:SS)';
                return true;
            },
            transform: value => (value ? new Date(value) : null),
            description: 'Visit start time (optional)',
        },
        {
            key: 'end_time',
            header: 'End Time',
            width: 20,
            type: 'date',
            validation: value => {
                if (!value)
                    return true;
                if (isNaN(Date.parse(value)))
                    return 'Invalid date format (use YYYY-MM-DD HH:MM:SS)';
                return true;
            },
            transform: value => (value ? new Date(value) : null),
            description: 'Visit end time (optional)',
        },
        {
            key: 'duration',
            header: 'Duration (minutes)',
            width: 18,
            type: 'number',
            validation: value => {
                if (!value)
                    return true;
                const duration = parseInt(value);
                if (isNaN(duration) || duration < 0)
                    return 'Duration must be a positive number';
                return true;
            },
            transform: value => (value ? parseInt(value) : null),
            description: 'Visit duration in minutes (optional)',
        },
        {
            key: 'start_latitude',
            header: 'Start Latitude',
            width: 18,
            type: 'number',
            validation: value => {
                if (!value)
                    return true;
                const lat = parseFloat(value);
                if (isNaN(lat))
                    return 'Start latitude must be a number';
                if (lat < -90 || lat > 90)
                    return 'Start latitude must be between -90 and 90';
                return true;
            },
            transform: value => (value ? parseFloat(value) : null),
            description: 'Start location latitude (optional, -90 to 90)',
        },
        {
            key: 'start_longitude',
            header: 'Start Longitude',
            width: 18,
            type: 'number',
            validation: value => {
                if (!value)
                    return true;
                const lng = parseFloat(value);
                if (isNaN(lng))
                    return 'Start longitude must be a number';
                if (lng < -180 || lng > 180)
                    return 'Start longitude must be between -180 and 180';
                return true;
            },
            transform: value => (value ? parseFloat(value) : null),
            description: 'Start location longitude (optional, -180 to 180)',
        },
        {
            key: 'end_latitude',
            header: 'End Latitude',
            width: 18,
            type: 'number',
            validation: value => {
                if (!value)
                    return true;
                const lat = parseFloat(value);
                if (isNaN(lat))
                    return 'End latitude must be a number';
                if (lat < -90 || lat > 90)
                    return 'End latitude must be between -90 and 90';
                return true;
            },
            transform: value => (value ? parseFloat(value) : null),
            description: 'End location latitude (optional, -90 to 90)',
        },
        {
            key: 'end_longitude',
            header: 'End Longitude',
            width: 18,
            type: 'number',
            validation: value => {
                if (!value)
                    return true;
                const lng = parseFloat(value);
                if (isNaN(lng))
                    return 'End longitude must be a number';
                if (lng < -180 || lng > 180)
                    return 'End longitude must be between -180 and 180';
                return true;
            },
            transform: value => (value ? parseFloat(value) : null),
            description: 'End location longitude (optional, -180 to 180)',
        },
        {
            key: 'check_in_time',
            header: 'Check-In Time',
            width: 20,
            type: 'date',
            validation: value => {
                if (!value)
                    return true;
                if (isNaN(Date.parse(value)))
                    return 'Invalid date format (use YYYY-MM-DD HH:MM:SS)';
                return true;
            },
            transform: value => (value ? new Date(value) : null),
            description: 'Check-in timestamp (optional)',
        },
        {
            key: 'check_out_time',
            header: 'Check-Out Time',
            width: 20,
            type: 'date',
            validation: value => {
                if (!value)
                    return true;
                if (isNaN(Date.parse(value)))
                    return 'Invalid date format (use YYYY-MM-DD HH:MM:SS)';
                return true;
            },
            transform: value => (value ? new Date(value) : null),
            description: 'Check-out timestamp (optional)',
        },
        {
            key: 'orders_created',
            header: 'Orders Created',
            width: 18,
            type: 'number',
            defaultValue: 0,
            validation: value => {
                if (!value && value !== 0)
                    return true;
                const count = parseInt(value);
                if (isNaN(count) || count < 0)
                    return 'Orders created must be a non-negative number';
                return true;
            },
            transform: value => value !== null && value !== undefined ? parseInt(value) : 0,
            description: 'Number of orders created during visit (optional, defaults to 0)',
        },
        {
            key: 'amount_collected',
            header: 'Amount Collected',
            width: 18,
            type: 'number',
            defaultValue: 0,
            validation: value => {
                if (!value && value !== 0)
                    return true;
                const amount = parseFloat(value);
                if (isNaN(amount))
                    return 'Amount collected must be a number';
                if (amount < 0)
                    return 'Amount collected cannot be negative';
                if (amount > 9999999999999999.99)
                    return 'Amount collected exceeds maximum allowed value';
                return true;
            },
            transform: value => value !== null && value !== undefined ? parseFloat(value) : 0,
            description: 'Amount collected during visit (optional, defaults to 0)',
        },
        {
            key: 'visit_notes',
            header: 'Visit Notes',
            width: 40,
            type: 'string',
            validation: value => !value ||
                value.length <= 1000 ||
                'Visit notes must be less than 1000 characters',
            description: 'Notes about the visit (optional, max 1000 chars)',
        },
        {
            key: 'customer_feedback',
            header: 'Customer Feedback',
            width: 40,
            type: 'string',
            validation: value => !value ||
                value.length <= 1000 ||
                'Customer feedback must be less than 1000 characters',
            description: 'Feedback from customer (optional, max 1000 chars)',
        },
        {
            key: 'next_visit_date',
            header: 'Next Visit Date',
            width: 20,
            type: 'date',
            validation: value => {
                if (!value)
                    return true;
                if (isNaN(Date.parse(value)))
                    return 'Invalid date format (use YYYY-MM-DD)';
                return true;
            },
            transform: value => (value ? new Date(value) : null),
            description: 'Date for next planned visit (optional)',
        },
        {
            key: 'is_active',
            header: 'Is Active',
            width: 12,
            type: 'string',
            defaultValue: 'Y',
            validation: value => {
                const upperValue = value ? value.toString().toUpperCase() : 'Y';
                return ['Y', 'N'].includes(upperValue) || 'Must be Y or N';
            },
            transform: value => (value ? value.toString().toUpperCase() : 'Y'),
            description: 'Active status - Y for Yes, N for No (defaults to Y)',
        },
    ];
    async getSampleData() {
        // Fetch actual IDs from database to ensure validity
        const customers = await prisma_client_1.default.customers.findMany({
            take: 3,
            select: { id: true, name: true },
            orderBy: { id: 'asc' },
        });
        const users = await prisma_client_1.default.users.findMany({
            take: 2,
            select: { id: true, name: true },
            orderBy: { id: 'asc' },
        });
        const routes = await prisma_client_1.default.routes.findMany({
            take: 2,
            select: { id: true, name: true },
            orderBy: { id: 'asc' },
        });
        const zones = await prisma_client_1.default.zones.findMany({
            take: 2,
            select: { id: true, name: true },
            orderBy: { id: 'asc' },
        });
        const customerIds = customers.map(c => c.id);
        const userIds = users.map(u => u.id);
        const routeIds = routes.map(r => r.id);
        const zoneIds = zones.map(z => z.id);
        const customerId1 = customerIds[0] || 999;
        const customerId2 = customerIds[1] || 999;
        const customerId3 = customerIds[2] || 999;
        const userId1 = userIds[0] || 999;
        const userId2 = userIds[1] || 999;
        const routeId1 = routeIds[0] || null;
        const routeId2 = routeIds[1] || null;
        const zoneId1 = zoneIds[0] || null;
        const zoneId2 = zoneIds[1] || null;
        return [
            {
                customer_id: customerId1,
                sales_person_id: userId1,
                route_id: routeId1,
                zones_id: zoneId1,
                visit_date: '2024-01-15',
                visit_time: '10:00',
                purpose: 'sales',
                status: 'completed',
                start_time: '2024-01-15 10:00:00',
                end_time: '2024-01-15 10:45:00',
                duration: 45,
                start_latitude: 40.7128,
                start_longitude: -74.006,
                end_latitude: 40.7138,
                end_longitude: -74.007,
                check_in_time: '2024-01-15 10:00:00',
                check_out_time: '2024-01-15 10:45:00',
                orders_created: 2,
                amount_collected: 500.0,
                visit_notes: 'Productive visit, customer placed new orders',
                customer_feedback: 'Very satisfied with service',
                next_visit_date: '2024-01-22',
                is_active: 'Y',
            },
            {
                customer_id: customerId2,
                sales_person_id: userId1,
                route_id: routeId1,
                zones_id: zoneId1,
                visit_date: '2024-01-16',
                visit_time: '14:00',
                purpose: 'collection',
                status: 'completed',
                start_time: '2024-01-16 14:00:00',
                end_time: '2024-01-16 14:30:00',
                duration: 30,
                start_latitude: 40.758,
                start_longitude: -73.9855,
                end_latitude: 40.7585,
                end_longitude: -73.986,
                check_in_time: '2024-01-16 14:00:00',
                check_out_time: '2024-01-16 14:30:00',
                orders_created: 0,
                amount_collected: 1200.0,
                visit_notes: 'Collected outstanding payment',
                customer_feedback: 'Payment received, thank you',
                next_visit_date: '2024-01-30',
                is_active: 'Y',
            },
            {
                customer_id: customerId3,
                sales_person_id: userId2,
                route_id: routeId2,
                zones_id: zoneId2,
                visit_date: '2024-01-17',
                visit_time: '09:30',
                purpose: 'survey',
                status: 'planned',
                orders_created: 0,
                amount_collected: 0.0,
                visit_notes: 'Customer survey scheduled',
                next_visit_date: '2024-01-24',
                is_active: 'Y',
            },
        ];
    }
    getColumnDescription(key) {
        const column = this.columns.find(col => col.key === key);
        return column?.description || '';
    }
    async transformDataForExport(data) {
        return data.map(visit => ({
            customer_id: visit.customer_id || '',
            customer_name: visit.visit_customers?.name || '',
            customer_code: visit.visit_customers?.code || '',
            sales_person_id: visit.sales_person_id || '',
            salesperson_name: visit.visits_salesperson?.name || '',
            route_id: visit.route_id || '',
            route_name: visit.visit_routes?.name || '',
            zones_id: visit.zones_id || '',
            zone_name: visit.visit_zones?.name || '',
            visit_date: visit.visit_date
                ? new Date(visit.visit_date).toISOString().split('T')[0]
                : '',
            visit_time: visit.visit_time || '',
            purpose: visit.purpose || '',
            status: visit.status || '',
            start_time: visit.start_time
                ? new Date(visit.start_time).toISOString()
                : '',
            end_time: visit.end_time ? new Date(visit.end_time).toISOString() : '',
            duration: visit.duration || '',
            start_latitude: visit.start_latitude
                ? visit.start_latitude.toString()
                : '',
            start_longitude: visit.start_longitude
                ? visit.start_longitude.toString()
                : '',
            end_latitude: visit.end_latitude ? visit.end_latitude.toString() : '',
            end_longitude: visit.end_longitude ? visit.end_longitude.toString() : '',
            check_in_time: visit.check_in_time
                ? new Date(visit.check_in_time).toISOString()
                : '',
            check_out_time: visit.check_out_time
                ? new Date(visit.check_out_time).toISOString()
                : '',
            orders_created: visit.orders_created || 0,
            amount_collected: visit.amount_collected
                ? visit.amount_collected.toString()
                : '0',
            visit_notes: visit.visit_notes || '',
            customer_feedback: visit.customer_feedback || '',
            next_visit_date: visit.next_visit_date
                ? new Date(visit.next_visit_date).toISOString().split('T')[0]
                : '',
            is_active: visit.is_active || 'Y',
            created_date: visit.createdate
                ? new Date(visit.createdate).toISOString().split('T')[0]
                : '',
            created_by: visit.createdby || '',
            updated_date: visit.updatedate
                ? new Date(visit.updatedate).toISOString().split('T')[0]
                : '',
            updated_by: visit.updatedby || '',
        }));
    }
    async checkDuplicate(data, tx) {
        const model = tx ? tx.visits : prisma_client_1.default.visits;
        // Check for duplicate visit (same customer, salesperson, and date)
        if (data.customer_id && data.sales_person_id && data.visit_date) {
            const visitDate = new Date(data.visit_date);
            const startOfDay = new Date(visitDate.setHours(0, 0, 0, 0));
            const endOfDay = new Date(visitDate.setHours(23, 59, 59, 999));
            const existingVisit = await model.findFirst({
                where: {
                    customer_id: data.customer_id,
                    sales_person_id: data.sales_person_id,
                    visit_date: {
                        gte: startOfDay,
                        lte: endOfDay,
                    },
                },
            });
            if (existingVisit) {
                return `Visit already exists for Customer ID ${data.customer_id} by Salesperson ID ${data.sales_person_id} on ${data.visit_date}`;
            }
        }
        return null;
    }
    async validateForeignKeys(data, tx) {
        const prismaClient = tx || prisma_client_1.default;
        const checkCache = async (type, id, validator) => {
            if (!id)
                return null;
            const cacheKey = `${type}_${id}`;
            if (this.validationCache.has(cacheKey)) {
                return this.validationCache.get(cacheKey);
            }
            const result = await validator();
            this.validationCache.set(cacheKey, result);
            return result;
        };
        if (data.customer_id) {
            const error = await checkCache('customer', data.customer_id, async () => {
                const customer = await prismaClient.customers.findUnique({
                    where: { id: data.customer_id },
                });
                if (!customer)
                    return `Customer with ID ${data.customer_id} does not exist`;
                return null;
            });
            if (error)
                return error;
        }
        if (data.sales_person_id) {
            const error = await checkCache('salesperson', data.sales_person_id, async () => {
                const salesperson = await prismaClient.users.findUnique({
                    where: { id: data.sales_person_id },
                });
                if (!salesperson)
                    return `Salesperson with ID ${data.sales_person_id} does not exist`;
                return null;
            });
            if (error)
                return error;
        }
        if (data.route_id) {
            const error = await checkCache('route', data.route_id, async () => {
                const route = await prismaClient.routes.findUnique({
                    where: { id: data.route_id },
                });
                if (!route)
                    return `Route with ID ${data.route_id} does not exist`;
                return null;
            });
            if (error)
                return error;
        }
        if (data.zones_id) {
            const error = await checkCache('zone', data.zones_id, async () => {
                const zone = await prismaClient.zones.findUnique({
                    where: { id: data.zones_id },
                });
                if (!zone)
                    return `Zone with ID ${data.zones_id} does not exist`;
                return null;
            });
            if (error)
                return error;
        }
        return null;
    }
    async prepareDataForImport(data, userId, tx) {
        const preparedData = {
            customer_id: data.customer_id,
            sales_person_id: data.sales_person_id,
            route_id: data.route_id || null,
            zones_id: data.zones_id || null,
            visit_date: data.visit_date || new Date(),
            visit_time: data.visit_time || null,
            purpose: data.purpose || 'sales',
            status: data.status || 'planned',
            start_time: data.start_time || null,
            end_time: data.end_time || null,
            duration: data.duration || null,
            check_in_time: data.check_in_time || null,
            check_out_time: data.check_out_time || null,
            orders_created: data.orders_created !== undefined ? data.orders_created : 0,
            visit_notes: data.visit_notes || null,
            customer_feedback: data.customer_feedback || null,
            next_visit_date: data.next_visit_date || null,
            is_active: data.is_active || 'Y',
            createdby: userId,
            createdate: new Date(),
            log_inst: 1,
        };
        // Handle decimal fields
        if (data.start_latitude !== null && data.start_latitude !== undefined) {
            preparedData.start_latitude = new client_1.Prisma.Decimal(data.start_latitude);
        }
        if (data.start_longitude !== null && data.start_longitude !== undefined) {
            preparedData.start_longitude = new client_1.Prisma.Decimal(data.start_longitude);
        }
        if (data.end_latitude !== null && data.end_latitude !== undefined) {
            preparedData.end_latitude = new client_1.Prisma.Decimal(data.end_latitude);
        }
        if (data.end_longitude !== null && data.end_longitude !== undefined) {
            preparedData.end_longitude = new client_1.Prisma.Decimal(data.end_longitude);
        }
        if (data.amount_collected !== null && data.amount_collected !== undefined) {
            preparedData.amount_collected = new client_1.Prisma.Decimal(data.amount_collected);
        }
        else {
            preparedData.amount_collected = new client_1.Prisma.Decimal(0);
        }
        return preparedData;
    }
    async updateExisting(data, userId, tx) {
        const model = tx ? tx.visits : prisma_client_1.default.visits;
        const visitDate = new Date(data.visit_date);
        const startOfDay = new Date(visitDate.setHours(0, 0, 0, 0));
        const endOfDay = new Date(visitDate.setHours(23, 59, 59, 999));
        const existing = await model.findFirst({
            where: {
                customer_id: data.customer_id,
                sales_person_id: data.sales_person_id,
                visit_date: {
                    gte: startOfDay,
                    lte: endOfDay,
                },
            },
        });
        if (!existing)
            return null;
        const updateData = {
            customer_id: data.customer_id,
            sales_person_id: data.sales_person_id,
            route_id: data.route_id !== undefined ? data.route_id : existing.route_id,
            zones_id: data.zones_id !== undefined ? data.zones_id : existing.zones_id,
            visit_date: data.visit_date || existing.visit_date,
            visit_time: data.visit_time !== undefined ? data.visit_time : existing.visit_time,
            purpose: data.purpose || existing.purpose,
            status: data.status || existing.status,
            start_time: data.start_time !== undefined ? data.start_time : existing.start_time,
            end_time: data.end_time !== undefined ? data.end_time : existing.end_time,
            duration: data.duration !== undefined ? data.duration : existing.duration,
            check_in_time: data.check_in_time !== undefined
                ? data.check_in_time
                : existing.check_in_time,
            check_out_time: data.check_out_time !== undefined
                ? data.check_out_time
                : existing.check_out_time,
            orders_created: data.orders_created !== undefined
                ? data.orders_created
                : existing.orders_created,
            visit_notes: data.visit_notes !== undefined
                ? data.visit_notes
                : existing.visit_notes,
            customer_feedback: data.customer_feedback !== undefined
                ? data.customer_feedback
                : existing.customer_feedback,
            next_visit_date: data.next_visit_date !== undefined
                ? data.next_visit_date
                : existing.next_visit_date,
            is_active: data.is_active || existing.is_active,
            updatedby: userId,
            updatedate: new Date(),
        };
        // Handle decimal updates
        if (data.start_latitude !== null && data.start_latitude !== undefined) {
            updateData.start_latitude = new client_1.Prisma.Decimal(data.start_latitude);
        }
        if (data.start_longitude !== null && data.start_longitude !== undefined) {
            updateData.start_longitude = new client_1.Prisma.Decimal(data.start_longitude);
        }
        if (data.end_latitude !== null && data.end_latitude !== undefined) {
            updateData.end_latitude = new client_1.Prisma.Decimal(data.end_latitude);
        }
        if (data.end_longitude !== null && data.end_longitude !== undefined) {
            updateData.end_longitude = new client_1.Prisma.Decimal(data.end_longitude);
        }
        if (data.amount_collected !== null && data.amount_collected !== undefined) {
            updateData.amount_collected = new client_1.Prisma.Decimal(data.amount_collected);
        }
        return await model.update({
            where: { id: existing.id },
            data: updateData,
        });
    }
    async updateExistingDirect(data, userId) {
        const visitDate = new Date(data.visit_date);
        const startOfDay = new Date(visitDate.setHours(0, 0, 0, 0));
        const endOfDay = new Date(visitDate.setHours(23, 59, 59, 999));
        const existing = await prisma_client_1.default.visits.findFirst({
            where: {
                customer_id: data.customer_id,
                sales_person_id: data.sales_person_id,
                visit_date: {
                    gte: startOfDay,
                    lte: endOfDay,
                },
            },
        });
        if (!existing)
            return null;
        const updateData = {
            customer_id: data.customer_id,
            sales_person_id: data.sales_person_id,
            route_id: data.route_id !== undefined ? data.route_id : existing.route_id,
            zones_id: data.zones_id !== undefined ? data.zones_id : existing.zones_id,
            visit_date: data.visit_date || existing.visit_date,
            visit_time: data.visit_time !== undefined ? data.visit_time : existing.visit_time,
            purpose: data.purpose || existing.purpose,
            status: data.status || existing.status,
            start_time: data.start_time !== undefined ? data.start_time : existing.start_time,
            end_time: data.end_time !== undefined ? data.end_time : existing.end_time,
            duration: data.duration !== undefined ? data.duration : existing.duration,
            check_in_time: data.check_in_time !== undefined
                ? data.check_in_time
                : existing.check_in_time,
            check_out_time: data.check_out_time !== undefined
                ? data.check_out_time
                : existing.check_out_time,
            orders_created: data.orders_created !== undefined
                ? data.orders_created
                : existing.orders_created,
            visit_notes: data.visit_notes !== undefined
                ? data.visit_notes
                : existing.visit_notes,
            customer_feedback: data.customer_feedback !== undefined
                ? data.customer_feedback
                : existing.customer_feedback,
            next_visit_date: data.next_visit_date !== undefined
                ? data.next_visit_date
                : existing.next_visit_date,
            is_active: data.is_active || existing.is_active,
            updatedby: userId,
            updatedate: new Date(),
        };
        // Handle decimal updates
        if (data.start_latitude !== null && data.start_latitude !== undefined) {
            updateData.start_latitude = new client_1.Prisma.Decimal(data.start_latitude);
        }
        if (data.start_longitude !== null && data.start_longitude !== undefined) {
            updateData.start_longitude = new client_1.Prisma.Decimal(data.start_longitude);
        }
        if (data.end_latitude !== null && data.end_latitude !== undefined) {
            updateData.end_latitude = new client_1.Prisma.Decimal(data.end_latitude);
        }
        if (data.end_longitude !== null && data.end_longitude !== undefined) {
            updateData.end_longitude = new client_1.Prisma.Decimal(data.end_longitude);
        }
        if (data.amount_collected !== null && data.amount_collected !== undefined) {
            updateData.amount_collected = new client_1.Prisma.Decimal(data.amount_collected);
        }
        return await prisma_client_1.default.visits.update({
            where: { id: existing.id },
            data: updateData,
        });
    }
    /**
     * @method exportToExcel
     * @description Export visits to Excel matching the Visit Report sample format with date range & filter support
     * @param {any} options - Export query and filter options
     * @returns {Promise<Buffer>} Excel file buffer
     */
    async exportToExcel(options = {}) {
        const rawFilters = {
            ...(options.rawFilters || {}),
            ...(options.filters && !options.filters.OR ? options.filters : {}),
        };
        const where = {};
        if (options.user && !(0, permissions_config_1.isAdminRole)(options.user.role)) {
            const userDepots = await prisma_client_1.default.user_depots.findMany({
                where: { user_id: options.user.id },
                select: { depot_id: true },
            });
            const depotIds = userDepots
                .map((ud) => ud.depot_id)
                .filter((id) => id !== null);
            if (depotIds.length > 0) {
                where.visits_salesperson = {
                    users_depots_users: {
                        some: {
                            depot_id: { in: depotIds },
                        },
                    },
                };
            }
            else {
                where.id = -1;
            }
        }
        if (rawFilters.isActive && ['Y', 'N'].includes(String(rawFilters.isActive))) {
            where.is_active = String(rawFilters.isActive);
        }
        else if (rawFilters.status &&
            ['active', 'inactive'].includes(String(rawFilters.status).toLowerCase())) {
            where.is_active =
                String(rawFilters.status).toLowerCase() === 'active' ? 'Y' : 'N';
        }
        else if (rawFilters.status && rawFilters.status !== 'all') {
            where.status = String(rawFilters.status);
        }
        const spId = rawFilters.sales_person_id ?? rawFilters.salesperson;
        if (spId !== undefined && spId !== '' && spId !== 'all') {
            const spIdNum = Number(spId);
            if (!isNaN(spIdNum)) {
                where.sales_person_id = spIdNum;
            }
        }
        const timeBasedDateFilter = (0, dateFilters_1.getTimeFilter)(rawFilters.time_filter ? String(rawFilters.time_filter) : undefined, rawFilters.start_date ? String(rawFilters.start_date) : undefined, rawFilters.end_date ? String(rawFilters.end_date) : undefined);
        if (timeBasedDateFilter) {
            if (!where.AND)
                where.AND = [];
            where.AND.push({
                OR: [
                    { visit_date: timeBasedDateFilter },
                    {
                        AND: [{ visit_date: null }, { createdate: timeBasedDateFilter }],
                    },
                ],
            });
        }
        const searchStr = rawFilters.search ? String(rawFilters.search).trim() : '';
        if (searchStr) {
            where.OR = [
                { purpose: { contains: searchStr } },
                { status: { contains: searchStr } },
                { visit_notes: { contains: searchStr } },
                {
                    visit_customers: {
                        OR: [
                            { name: { contains: searchStr } },
                            { code: { contains: searchStr } },
                            { phone_number: { contains: searchStr } },
                        ],
                    },
                },
                {
                    visits_salesperson: {
                        name: { contains: searchStr },
                    },
                },
            ];
        }
        else if (options.filters?.OR) {
            where.OR = options.filters.OR;
        }
        const query = {
            where,
            orderBy: options.orderBy || [{ visit_date: 'desc' }, { id: 'desc' }],
            include: {
                visit_customers: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                        route_id: true,
                        customer_routes: {
                            select: {
                                name: true,
                                code: true,
                            },
                        },
                    },
                },
                visits_salesperson: {
                    select: {
                        id: true,
                        name: true,
                        user_role: {
                            select: {
                                name: true,
                            },
                        },
                    },
                },
                visit_routes: {
                    select: {
                        name: true,
                        code: true,
                    },
                },
                route_exceptions: {
                    select: {
                        exception_type: true,
                        exception_reason: true,
                        remarks: true,
                    },
                },
            },
        };
        if (options.limit)
            query.take = options.limit;
        const data = await this.getModel().findMany(query);
        const customerIds = Array.from(new Set(data
            .map((visit) => visit.customer_id)
            .filter((id) => id !== null && id !== undefined)));
        const allInvoices = [];
        const CHUNK_SIZE = 500;
        for (let i = 0; i < customerIds.length; i += CHUNK_SIZE) {
            const chunk = customerIds.slice(i, i + CHUNK_SIZE);
            const chunkInvoices = await prisma_client_1.default.invoices.findMany({
                where: {
                    customer_id: { in: chunk },
                    is_active: 'Y',
                },
                select: {
                    id: true,
                    customer_id: true,
                    salesperson_id: true,
                    invoice_date: true,
                    createdate: true,
                    total_quantity: true,
                    item_count: true,
                    invoice_items: {
                        select: {
                            product_id: true,
                            product_name: true,
                            quantity: true,
                            base_quantity: true,
                            conversion_factor: true,
                        },
                    },
                },
            });
            allInvoices.push(...chunkInvoices);
        }
        const invoicesByCustomer = new Map();
        for (const inv of allInvoices) {
            if (!invoicesByCustomer.has(inv.customer_id)) {
                invoicesByCustomer.set(inv.customer_id, []);
            }
            invoicesByCustomer.get(inv.customer_id).push(inv);
        }
        const ExcelJS = await Promise.resolve().then(() => __importStar(require('exceljs')));
        const WorkbookClass = ExcelJS.Workbook ||
            ExcelJS.default?.Workbook ||
            ExcelJS;
        const workbook = new WorkbookClass();
        workbook.creator = 'DCC-SFA System';
        workbook.created = new Date();
        const worksheet = workbook.addWorksheet('Visit Report');
        const dateStyle = { numFmt: 'd-mmm-yy' };
        const dateTimeStyle = { numFmt: 'dd-mmm-yy hh:mm' };
        worksheet.columns = [
            { header: 'Visit ID', key: 'visit_id', width: 12 },
            { header: 'Visit Date', key: 'visit_date', width: 14, style: dateStyle },
            { header: 'Visited By', key: 'visited_by', width: 24 },
            { header: 'Role', key: 'role', width: 16 },
            { header: 'Outlet Code', key: 'outlet_code', width: 15 },
            { header: 'Outlet Name', key: 'outlet_name', width: 26 },
            { header: 'Route', key: 'route', width: 16 },
            {
                header: 'Sales Invoice Created',
                key: 'sales_invoice_created',
                width: 21,
            },
            { header: 'Qty Sold', key: 'qty_sold', width: 12 },
            { header: 'No. of SKUs Sold', key: 'skus_sold', width: 18 },
            { header: 'Sale /No Sale reason', key: 'sale_reason', width: 22 },
            {
                header: 'Check in Time',
                key: 'check_in_time',
                width: 18,
                style: dateTimeStyle,
            },
            {
                header: 'Check out Time',
                key: 'check_out_time',
                width: 18,
                style: dateTimeStyle,
            },
            { header: 'Latitude', key: 'latitude', width: 14 },
            { header: 'Longitude', key: 'longitude', width: 14 },
        ];
        const headerRow = worksheet.getRow(1);
        headerRow.font = { bold: true };
        headerRow.alignment = { vertical: 'middle' };
        for (const visit of data) {
            const visitCreatedMs = visit.createdate
                ? new Date(visit.createdate).getTime()
                : 0;
            const visitUpdatedMs = visit.updatedate
                ? new Date(visit.updatedate).getTime()
                : 0;
            const customerInvoices = (invoicesByCustomer.get(visit.customer_id) || []).filter((inv) => {
                if (inv.salesperson_id &&
                    inv.salesperson_id !== visit.sales_person_id) {
                    return false;
                }
                const invCreatedMs = inv.createdate
                    ? new Date(inv.createdate).getTime()
                    : 0;
                const invDateMs = inv.invoice_date
                    ? new Date(inv.invoice_date).getTime()
                    : 0;
                const matchCreated = invCreatedMs > 0 &&
                    ((visitCreatedMs > 0 &&
                        Math.abs(invCreatedMs - visitCreatedMs) <= 300000) ||
                        (visitUpdatedMs > 0 &&
                            Math.abs(invCreatedMs - visitUpdatedMs) <= 300000));
                const matchInvDate = invDateMs > 0 &&
                    ((visitCreatedMs > 0 &&
                        Math.abs(invDateMs - visitCreatedMs) <= 300000) ||
                        (visitUpdatedMs > 0 &&
                            Math.abs(invDateMs - visitUpdatedMs) <= 300000));
                return matchCreated || matchInvDate;
            });
            const salesInvoiceCreated = customerInvoices.length;
            let qtySold = 0;
            const skuSet = new Set();
            let fallbackItemCount = 0;
            for (const inv of customerInvoices) {
                const items = inv.invoice_items || [];
                if (items.length > 0) {
                    for (const item of items) {
                        const qty = Number(item.quantity) || 0;
                        const baseQty = Number(item.base_quantity) || 0;
                        const conv = Number(item.conversion_factor) || 1;
                        const itemQty = qty + (conv > 0 && baseQty > 0 ? baseQty / conv : 0);
                        qtySold += itemQty;
                        if (item.product_id) {
                            skuSet.add(item.product_id);
                        }
                        else if (item.product_name) {
                            skuSet.add(item.product_name);
                        }
                    }
                }
                else {
                    qtySold += Number(inv.total_quantity) || 0;
                    fallbackItemCount += Number(inv.item_count) || 0;
                }
            }
            const roundedQtySold = Math.round(qtySold * 100) / 100;
            const skusSold = skuSet.size > 0 ? skuSet.size : fallbackItemCount;
            const rawReason = visit.visit_notes?.trim() ||
                visit.customer_feedback?.trim() ||
                visit.route_exceptions?.[0]?.exception_reason?.trim() ||
                visit.route_exceptions?.[0]?.remarks?.trim() ||
                (visit.purpose && visit.purpose.toLowerCase() !== 'sales'
                    ? visit.purpose.trim()
                    : '');
            const saleReason = salesInvoiceCreated > 0 ? 'Effective Sales' : rawReason || 'No Sale';
            const routeName = visit.visit_customers?.customer_routes?.name ||
                visit.visit_routes?.name ||
                visit.visit_customers?.customer_routes?.code ||
                visit.visit_routes?.code ||
                '';
            const visitDateVal = visit.visit_date
                ? new Date(visit.visit_date)
                : visit.createdate
                    ? new Date(visit.createdate)
                    : '';
            const checkInVal = visit.check_in_time
                ? new Date(visit.check_in_time)
                : visit.start_time
                    ? new Date(visit.start_time)
                    : '';
            const checkOutVal = visit.check_out_time
                ? new Date(visit.check_out_time)
                : visit.end_time
                    ? new Date(visit.end_time)
                    : '';
            const latitudeVal = visit.start_latitude !== null && visit.start_latitude !== undefined
                ? Number(visit.start_latitude)
                : visit.end_latitude !== null && visit.end_latitude !== undefined
                    ? Number(visit.end_latitude)
                    : '';
            const longitudeVal = visit.start_longitude !== null && visit.start_longitude !== undefined
                ? Number(visit.start_longitude)
                : visit.end_longitude !== null && visit.end_longitude !== undefined
                    ? Number(visit.end_longitude)
                    : '';
            worksheet.addRow({
                visit_id: visit.id,
                visit_date: visitDateVal,
                visited_by: visit.visits_salesperson?.name || '',
                role: visit.visits_salesperson?.user_role?.name || '',
                outlet_code: visit.visit_customers?.code || '',
                outlet_name: visit.visit_customers?.name || '',
                route: routeName,
                sales_invoice_created: salesInvoiceCreated,
                qty_sold: roundedQtySold,
                skus_sold: skusSold,
                sale_reason: saleReason,
                check_in_time: checkInVal,
                check_out_time: checkOutVal,
                latitude: latitudeVal,
                longitude: longitudeVal,
            });
        }
        if (data.length > 0) {
            worksheet.autoFilter = {
                from: 'A1',
                to: `O${data.length + 1}`,
            };
        }
        worksheet.views = [{ state: 'frozen', ySplit: 1 }];
        const buffer = await workbook.xlsx.writeBuffer();
        return Buffer.from(buffer);
    }
}
exports.VisitsImportExportService = VisitsImportExportService;
//# sourceMappingURL=visits.import-export.service.js.map
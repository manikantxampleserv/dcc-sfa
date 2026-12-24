"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.stockMovementsController = void 0;
const paginate_1 = require("../../utils/paginate");
const prisma_client_1 = __importDefault(require("../../configs/prisma.client"));
const dateFilters_1 = require("../../utils/dateFilters");
const serializeStockMovement = (sm) => ({
    id: sm.id,
    product_id: sm.product_id,
    batch_id: sm.batch_id,
    serial_id: sm.serial_id,
    movement_type: sm.movement_type,
    reference_type: sm.reference_type,
    reference_id: sm.reference_id,
    from_location_id: sm.from_location_id,
    to_location_id: sm.to_location_id,
    quantity: sm.quantity,
    movement_date: sm.movement_date,
    remarks: sm.remarks,
    is_active: sm.is_active,
    createdate: sm.createdate,
    createdby: sm.createdby,
    updatedate: sm.updatedate,
    updatedby: sm.updatedby,
    log_inst: sm.log_inst,
    van_inventory_id: sm.van_inventory_id,
    product: sm.stock_movements_products
        ? {
            id: sm.stock_movements_products.id,
            name: sm.stock_movements_products.name,
            code: sm.stock_movements_products.code,
        }
        : null,
    from_location: sm.stock_movements_from_location
        ? {
            id: sm.stock_movements_from_location.id,
            name: sm.stock_movements_from_location.name,
        }
        : null,
    to_location: sm.stock_movements_to_location
        ? {
            id: sm.stock_movements_to_location.id,
            name: sm.stock_movements_to_location.name,
        }
        : null,
    van_inventory: sm.van_inventory_stock_movements
        ? {
            id: sm.van_inventory_stock_movements.id,
            user_id: sm.van_inventory_stock_movements.user_id,
            status: sm.van_inventory_stock_movements.status || 'A',
            loading_type: sm.van_inventory_stock_movements.loading_type || 'L',
            document_date: sm.van_inventory_stock_movements.document_date || null,
            items_count: sm.van_inventory_stock_movements._count
                ?.van_inventory_items_inventory ??
                sm.van_inventory_stock_movements.van_inventory_items_inventory
                    ?.length ??
                0,
        }
        : null,
});
exports.stockMovementsController = {
    async createStockMovement(req, res) {
        try {
            const data = req.body;
            if (data.from_location_id &&
                data.to_location_id &&
                data.from_location_id === data.to_location_id) {
                return res.status(400).json({
                    message: 'From location and To location cannot be the same',
                });
            }
            const newMovement = await prisma_client_1.default.stock_movements.create({
                data: {
                    product_id: data.product_id,
                    batch_id: data.batch_id,
                    serial_id: data.serial_id,
                    movement_type: data.movement_type,
                    reference_type: data.reference_type,
                    reference_id: data.reference_id,
                    from_location_id: data.from_location_id,
                    to_location_id: data.to_location_id,
                    quantity: data.quantity,
                    movement_date: data.movement_date
                        ? new Date(data.movement_date)
                        : new Date(),
                    remarks: data.remarks,
                    van_inventory_id: data.van_inventory_id,
                    createdby: req.user?.id || 1,
                    is_active: data.is_active || 'Y',
                    log_inst: data.log_inst || 1,
                },
                include: {
                    stock_movements_products: true,
                    stock_movements_from_location: true,
                    stock_movements_to_location: true,
                    van_inventory_stock_movements: {
                        select: {
                            id: true,
                            user_id: true,
                            status: true,
                            loading_type: true,
                            document_date: true,
                            van_inventory_depot: {
                                select: {
                                    name: true,
                                },
                            },
                            _count: {
                                select: {
                                    van_inventory_items_inventory: true,
                                },
                            },
                        },
                    },
                },
            });
            res.status(201).json({
                message: 'Stock Movement created successfully',
                data: serializeStockMovement(newMovement),
            });
        }
        catch (error) {
            console.error('Create Stock Movement Error:', error);
            res.status(500).json({ message: error.message });
        }
    },
    async getAllStockMovements(req, res) {
        try {
            const { page, limit, search, status, movement_type, time_filter, created_by, } = req.query;
            const pageNum = parseInt(page, 10) || 1;
            const limitNum = parseInt(limit, 10) || 10;
            const searchLower = search ? search.toLowerCase() : '';
            const movementDateFilter = (0, dateFilters_1.getTimeFilter)(time_filter);
            const filters = {
                ...(search && {
                    OR: [
                        { movement_type: { contains: searchLower } },
                        { reference_type: { contains: searchLower } },
                        { remarks: { contains: searchLower } },
                    ],
                }),
                ...(status && {
                    is_active: status.toLowerCase() === 'active' ? 'Y' : 'N',
                }),
                ...(movement_type && {
                    movement_type: movement_type,
                }),
                ...(created_by && {
                    createdby: Number(created_by),
                }),
                ...(movementDateFilter && { movement_date: movementDateFilter }),
            };
            const { data, pagination } = await (0, paginate_1.paginate)({
                model: prisma_client_1.default.stock_movements,
                filters,
                page: pageNum,
                limit: limitNum,
                orderBy: { createdate: 'desc' },
                include: {
                    stock_movements_products: true,
                    stock_movements_from_location: true,
                    stock_movements_to_location: true,
                    van_inventory_stock_movements: {
                        select: {
                            id: true,
                            user_id: true,
                            status: true,
                            loading_type: true,
                            document_date: true,
                            van_inventory_depot: {
                                select: {
                                    name: true,
                                },
                            },
                            _count: {
                                select: {
                                    van_inventory_items_inventory: true,
                                },
                            },
                        },
                    },
                },
            });
            const invoiceIds = data
                .filter((m) => m.reference_type === 'INVOICE' &&
                m.reference_id !== null &&
                m.reference_id !== undefined)
                .map((m) => m.reference_id);
            const invoices = invoiceIds.length
                ? await prisma_client_1.default.invoices.findMany({
                    where: {
                        id: {
                            in: invoiceIds,
                        },
                    },
                    include: {
                        invoices_customers: true,
                    },
                })
                : [];
            const invoiceMap = new Map(invoices.map((invoice) => [
                invoice.id,
                invoice.invoices_customers?.name || null,
            ]));
            const vanInventoryIds = [
                ...new Set(data
                    .filter((m) => m.reference_type === 'VAN_INVENTORY' &&
                    m.reference_id !== null &&
                    m.reference_id !== undefined)
                    .map((m) => Number(m.reference_id))),
            ];
            const vanInventories = vanInventoryIds.length
                ? await prisma_client_1.default.van_inventory.findMany({
                    where: {
                        id: {
                            in: vanInventoryIds,
                        },
                    },
                    include: {
                        van_inventory_depot: true,
                    },
                })
                : [];
            const vanInventoryMap = new Map(vanInventories.map((vanInventory) => [
                vanInventory.id,
                vanInventory.van_inventory_depot?.name ||
                    (vanInventory.location_id
                        ? `Location ${vanInventory.location_id}`
                        : null),
            ]));
            // Calculate statistics in a single conditional-aggregation scan
            const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
            const [statsRow] = await prisma_client_1.default.$queryRaw `
        SELECT
          COUNT(*) AS total_stock_movements,
          SUM(CASE WHEN is_active = 'Y' THEN 1 ELSE 0 END) AS active_stock_movements,
          SUM(CASE WHEN is_active = 'N' THEN 1 ELSE 0 END) AS inactive_stock_movements,
          SUM(CASE WHEN createdate >= ${startOfMonth} THEN 1 ELSE 0 END) AS stock_movements_this_month,
          SUM(CASE WHEN movement_type = 'IN' THEN 1 ELSE 0 END) AS total_in_movements,
          SUM(CASE WHEN movement_type = 'OUT' THEN 1 ELSE 0 END) AS total_out_movements,
          SUM(CASE WHEN movement_type = 'TRANSFER' THEN 1 ELSE 0 END) AS total_transfer_movements
        FROM stock_movements
      `;
            const stats = {
                total_stock_movements: Number(statsRow?.total_stock_movements ?? 0),
                active_stock_movements: Number(statsRow?.active_stock_movements ?? 0),
                inactive_stock_movements: Number(statsRow?.inactive_stock_movements ?? 0),
                stock_movements_this_month: Number(statsRow?.stock_movements_this_month ?? 0),
                total_in_movements: Number(statsRow?.total_in_movements ?? 0),
                total_out_movements: Number(statsRow?.total_out_movements ?? 0),
                total_transfer_movements: Number(statsRow?.total_transfer_movements ?? 0),
            };
            res.success('Stock Movements retrieved successfully', data.map((sm) => {
                let custom_location_key = null;
                if (sm.reference_type === 'INVOICE') {
                    custom_location_key = invoiceMap.get(sm.reference_id) || null;
                }
                else if (sm.reference_type === 'VAN_INVENTORY') {
                    custom_location_key =
                        sm.stock_movements_from_location?.name ||
                            sm.stock_movements_to_location?.name ||
                            sm.van_inventory_stock_movements?.van_inventory_depot?.name ||
                            vanInventoryMap.get(sm.reference_id) ||
                            null;
                }
                else {
                    custom_location_key =
                        sm.stock_movements_from_location?.name ||
                            sm.stock_movements_to_location?.name ||
                            null;
                }
                return {
                    ...serializeStockMovement(sm),
                    custom_location_key,
                };
            }), 200, pagination, stats);
        }
        catch (error) {
            console.error('Get All Stock Movements Error:', error);
            res.status(500).json({ message: error.message });
        }
    },
    async getStockMovementById(req, res) {
        try {
            const { id } = req.params;
            const movement = await prisma_client_1.default.stock_movements.findUnique({
                where: { id: Number(id) },
                include: {
                    stock_movements_products: true,
                    stock_movements_from_location: true,
                    stock_movements_to_location: true,
                    van_inventory_stock_movements: {
                        select: {
                            id: true,
                            user_id: true,
                            status: true,
                            loading_type: true,
                            document_date: true,
                            van_inventory_depot: {
                                select: {
                                    name: true,
                                },
                            },
                            _count: {
                                select: {
                                    van_inventory_items_inventory: true,
                                },
                            },
                        },
                    },
                },
            });
            if (!movement) {
                return res.status(404).json({
                    message: 'Stock Movement not found',
                });
            }
            let custom_location_key = null;
            res.json({
                message: 'Stock Movement fetched successfully',
                data: {
                    ...serializeStockMovement(movement),
                    custom_location_key,
                },
            });
        }
        catch (error) {
            console.error('Get Stock Movement Error:', error);
            res.status(500).json({ message: error.message });
        }
    },
    async updateStockMovement(req, res) {
        try {
            const { id } = req.params;
            const existing = await prisma_client_1.default.stock_movements.findUnique({
                where: { id: Number(id) },
            });
            if (!existing)
                return res.status(404).json({ message: 'Stock Movement not found' });
            const data = {
                ...req.body,
                updatedate: new Date(),
                updatedby: req.user?.id || 1,
                movement_date: req.body.movement_date
                    ? new Date(req.body.movement_date)
                    : undefined,
            };
            const updated = await prisma_client_1.default.stock_movements.update({
                where: { id: Number(id) },
                data,
                include: {
                    stock_movements_products: true,
                    stock_movements_from_location: true,
                    stock_movements_to_location: true,
                    van_inventory_stock_movements: {
                        include: {
                            van_inventory_depot: true,
                            van_inventory_items_inventory: {
                                include: {
                                    van_inventory_items_products: true,
                                },
                            },
                            van_inventory_users: true,
                        },
                    },
                },
            });
            res.json({
                message: 'Stock Movement updated successfully',
                data: serializeStockMovement(updated),
            });
        }
        catch (error) {
            console.error('Update Stock Movement Error:', error);
            res.status(500).json({ message: error.message });
        }
    },
    async deleteStockMovement(req, res) {
        try {
            const { id } = req.params;
            const existing = await prisma_client_1.default.stock_movements.findUnique({
                where: { id: Number(id) },
            });
            if (!existing)
                return res.status(404).json({ message: 'Stock Movement not found' });
            await prisma_client_1.default.stock_movements.delete({ where: { id: Number(id) } });
            res.json({ message: 'Stock Movement deleted successfully' });
        }
        catch (error) {
            console.error('Delete Stock Movement Error:', error);
            res.status(500).json({ message: error.message });
        }
    },
};
//# sourceMappingURL=stockMovements.controller.js.map
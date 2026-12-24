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
exports.requestsController = exports.createRequest = exports.extractRequestImages = void 0;
exports.resolveRequesterDepotId = resolveRequesterDepotId;
const client_1 = require("@prisma/client");
const emailTemplates_1 = require("../../utils/emailTemplates");
const templateKeyMap_1 = __importDefault(require("../../utils/templateKeyMap"));
const mailer_1 = require("../../utils/mailer");
const getDetails_1 = __importDefault(require("../../utils/getDetails"));
const paginate_1 = require("../../utils/paginate");
const requestTypes_1 = require("../../mock/requestTypes");
const prisma_client_1 = __importDefault(require("../../configs/prisma.client"));
const approvalWorkflow_helper_1 = require("../../helpers/approvalWorkflow.helper");
const maintenanceMovementSync_util_1 = require("../../utils/maintenanceMovementSync.util");
const blackbaze_1 = require("../../utils/blackbaze");
const extractRequestImages = (request) => {
    if (request.status !== 'P')
        return [];
    if (request.sfa_d_request_images_sfa_d_request &&
        request.sfa_d_request_images_sfa_d_request.length > 0) {
        return request.sfa_d_request_images_sfa_d_request.map((img) => ({
            id: img.id,
            image_url: img.image_url,
            caption: img.caption,
        }));
    }
    if (request.request_type === 'CUSTOMER_CREATION' && request.request_data) {
        try {
            const parsed = typeof request.request_data === 'string'
                ? JSON.parse(request.request_data)
                : request.request_data;
            const rawImgs = parsed?.customer_images || [];
            const imgList = (Array.isArray(rawImgs) ? rawImgs : [rawImgs])
                .map((img, idx) => ({
                id: idx + 1,
                image_url: typeof img === 'string' ? img : img?.image_url,
                caption: typeof img === 'object' && img?.caption
                    ? img.caption
                    : `Outlet Image ${idx + 1}`,
            }))
                .filter((item) => Boolean(item.image_url));
            if (imgList.length > 0)
                return imgList;
        }
        catch { }
    }
    return [];
};
exports.extractRequestImages = extractRequestImages;
const serializeRequest = (request) => ({
    id: request.id,
    requester_id: request.requester_id,
    request_type: request.request_type,
    request_data: request.request_data,
    status: request.status,
    reference_id: request.reference_id,
    overall_status: request.overall_status,
    createdate: request.createdate,
    createdby: request.createdby,
    updatedate: request.updatedate,
    updatedby: request.updatedby,
    log_inst: request.log_inst,
    reference_details: request.reference_details || null,
    request_images: (0, exports.extractRequestImages)(request),
    requester: request.sfa_d_requests_requester
        ? {
            id: request.sfa_d_requests_requester.id,
            name: request.sfa_d_requests_requester.name,
            email: request.sfa_d_requests_requester.email,
        }
        : null,
    approvals: request.sfa_d_requests_approvals_request?.map((approval) => ({
        id: approval.id,
        approver_id: approval.approver_id,
        sequence: approval.sequence,
        status: approval.status,
        remarks: approval.remarks,
        action_at: approval.action_at,
        approver: approval.sfa_d_requests_approvals_approver
            ? {
                id: approval.sfa_d_requests_approvals_approver.id,
                name: approval.sfa_d_requests_approvals_approver.name,
                email: approval.sfa_d_requests_approvals_approver.email,
                profile_image: approval.sfa_d_requests_approvals_approver.profile_image || null,
                employee_id: approval.sfa_d_requests_approvals_approver.employee_id || null,
            }
            : null,
        reference_details: request.reference_details || null,
    })) || [],
});
const isDisposalMovementOutletToDepot = (movement) => {
    return ((movement.movement_type?.toLowerCase() === 'return' ||
        movement.movement_type?.toLowerCase() === 'disposal') &&
        movement.from_direction?.toLowerCase() === 'outlet' &&
        movement.to_direction?.toLowerCase() === 'depot');
};
const formatRequestType = (type) => {
    return type
        .replace(/_/g, ' ')
        .replace(/\w\S*/g, txt => txt.charAt(0).toUpperCase() + txt.substr(1));
};
async function getWorkflowForRequest(request_type, requester_zone_id, requester_depot_id) {
    try {
        let workflowSteps;
        let workflowType = 'NONE';
        if (requester_zone_id && requester_depot_id) {
            workflowSteps = await prisma_client_1.default.approval_work_flow.findMany({
                where: {
                    request_type,
                    zone_id: requester_zone_id,
                    depot_id: requester_depot_id,
                    is_active: 'Y',
                },
                orderBy: { sequence: 'asc' },
                include: {
                    approval_work_flow_approver: {
                        select: { id: true, name: true, email: true, employee_id: true },
                    },
                },
            });
            if (workflowSteps && workflowSteps.length > 0) {
                workflowType = 'ZONE_DEPOT_SPECIFIC';
                return {
                    workflow: workflowSteps,
                    isGlobalWorkflow: false,
                    workflowType,
                };
            }
        }
        if (requester_zone_id) {
            workflowSteps = await prisma_client_1.default.approval_work_flow.findMany({
                where: {
                    request_type,
                    zone_id: requester_zone_id,
                    depot_id: null,
                    is_active: 'Y',
                },
                orderBy: { sequence: 'asc' },
                include: {
                    approval_work_flow_approver: {
                        select: { id: true, name: true, email: true, employee_id: true },
                    },
                },
            });
            if (workflowSteps && workflowSteps.length > 0) {
                workflowType = 'ZONE_SPECIFIC';
                return {
                    workflow: workflowSteps,
                    isGlobalWorkflow: false,
                    workflowType,
                };
            }
        }
        if (requester_depot_id) {
            workflowSteps = await prisma_client_1.default.approval_work_flow.findMany({
                where: {
                    request_type,
                    depot_id: requester_depot_id,
                    zone_id: null,
                    is_active: 'Y',
                },
                orderBy: { sequence: 'asc' },
                include: {
                    approval_work_flow_approver: {
                        select: { id: true, name: true, email: true, employee_id: true },
                    },
                },
            });
            if (workflowSteps && workflowSteps.length > 0) {
                workflowType = 'DEPOT_SPECIFIC';
                return {
                    workflow: workflowSteps,
                    isGlobalWorkflow: false,
                    workflowType,
                };
            }
        }
        workflowSteps = await prisma_client_1.default.approval_work_flow.findMany({
            where: {
                request_type,
                zone_id: null,
                depot_id: null,
                is_active: 'Y',
            },
            orderBy: { sequence: 'asc' },
            include: {
                approval_work_flow_approver: {
                    select: { id: true, name: true, email: true, employee_id: true },
                },
            },
        });
        workflowType = 'GLOBAL';
        return {
            workflow: workflowSteps,
            isGlobalWorkflow: workflowType === 'GLOBAL',
            workflowType,
        };
    }
    catch (error) {
        throw new Error(`Error resolving workflow: ${error.message}`);
    }
}
function replaceVariables(template, data) {
    if (!template) {
        console.log(' Empty template provided');
        return '';
    }
    let result = template;
    console.log(' Starting variable replacement...');
    console.log(' Template length:', template.length);
    console.log(' Variables to replace:', Object.keys(data).join(', '));
    Object.keys(data).forEach(key => {
        const value = data[key] !== undefined && data[key] !== null ? String(data[key]) : '';
        const pattern = `\${${key}}`;
        const count = (result.match(new RegExp(`\\$\\{${key}\\}`, 'g')) || [])
            .length;
        if (count > 0) {
            console.log(`   Replacing ${count} occurrence(s) of \${${key}} with: "${value}"`);
        }
        const regex = new RegExp(`\\$\\{${key}\\}`, 'g');
        result = result.replace(regex, value);
    });
    const unreplaced = result.match(/\$\{[^}]+\}/g);
    if (unreplaced) {
        console.log(' Unreplaced variables found:', unreplaced);
    }
    else {
        console.log('All variables replaced successfully');
    }
    return result;
}
function shouldRejectPendingVanInventories(requestData) {
    if (!requestData)
        return false;
    try {
        const parsed = JSON.parse(requestData);
        const items = parsed.items || parsed.van_inventory_items || [];
        return items.some((item) => String(item.source_system || '').toLowerCase() === 'sap_arinvoice');
    }
    catch (err) {
        console.error('Failed to parse request_data:', err);
        return false;
    }
}
async function resolveRequesterDepotId(tx, requesterId, requestType, requestDataStr) {
    // If request_data contains an explicit depot or location, check it first
    if (requestDataStr) {
        try {
            const parsedData = JSON.parse(requestDataStr);
            const potentialDepotId = parsedData.depot_id ||
                parsedData.location_id ||
                parsedData.from_depot_id ||
                parsedData.to_depot_id ||
                parsedData.customer_data?.depot_id ||
                parsedData.customer_data?.location_id;
            if (potentialDepotId) {
                const depotIdNum = Number(potentialDepotId);
                if (requestType === 'ASSET_MOVEMENT_APPROVAL') {
                    return depotIdNum;
                }
                const userDepots = await tx.user_depots.findMany({
                    where: { user_id: requesterId, is_active: 'Y' },
                    select: { depot_id: true },
                });
                if (userDepots.length === 0 ||
                    userDepots.some((ud) => ud.depot_id === depotIdNum)) {
                    return depotIdNum;
                }
            }
        }
        catch (e) {
            // ignore
        }
    }
    const userDepots = await tx.user_depots.findMany({
        where: { user_id: requesterId, is_active: 'Y' },
        select: { depot_id: true },
    });
    if (userDepots.length === 0) {
        const requester = await tx.users.findUnique({
            where: { id: requesterId },
            select: { depot_id: true },
        });
        return requester?.depot_id || null;
    }
    if (userDepots.length === 1) {
        return userDepots[0].depot_id;
    }
    return userDepots[0].depot_id;
}
async function processDefaultOutletInvoice(reconciliationIdForInvoice, userIdForInvoice) {
    try {
        const basicRecon = await prisma_client_1.default.reconciliation.findUnique({
            where: { id: reconciliationIdForInvoice },
            select: {
                salesman: {
                    select: {
                        depot_id: true,
                        users_depots_users: {
                            where: { is_active: 'Y' },
                            select: { depot_id: true },
                        },
                    },
                },
            },
        });
        const salesmanDepotId = basicRecon?.salesman?.depot_id ||
            basicRecon?.salesman?.users_depots_users?.[0]?.depot_id;
        let targetPricelistId = -1;
        if (salesmanDepotId) {
            const depotPricelist = await prisma_client_1.default.pricelists.findFirst({
                where: { depot_id: salesmanDepotId, is_active: 'Y' },
                select: { id: true },
            });
            if (depotPricelist)
                targetPricelistId = depotPricelist.id;
        }
        if (targetPricelistId === -1) {
            const defaultPricelist = await prisma_client_1.default.pricelists.findFirst({
                where: { is_default: 'Y', is_active: 'Y' },
                select: { id: true },
            });
            if (defaultPricelist)
                targetPricelistId = defaultPricelist.id;
        }
        const reconciliation = await prisma_client_1.default.reconciliation.findUnique({
            where: { id: reconciliationIdForInvoice },
            include: {
                salesman: {
                    select: { id: true, depot_id: true },
                },
                depot: {
                    select: {
                        id: true,
                        name: true,
                        default_outlet_id: true,
                    },
                },
                reconciliation_items: {
                    where: {
                        is_active: 'Y',
                        resolution_action: 'Post to Default Outlet',
                    },
                    include: {
                        product: {
                            select: {
                                id: true,
                                base_price: true,
                                pricelist_items_products: {
                                    where: { pricelist_id: targetPricelistId },
                                    select: { unit_price: true },
                                },
                                product_tax_master: {
                                    select: { tax_rate: true },
                                },
                                product_unit_of_measurement: {
                                    select: { conversion_rate: true },
                                },
                            },
                        },
                    },
                },
            },
        });
        if (!reconciliation)
            return;
        const shortageItems = reconciliation.reconciliation_items;
        if (!shortageItems || shortageItems.length === 0) {
            console.log(`[DefaultOutletInvoice] No shortage items for reconciliation ${reconciliationIdForInvoice}. Skipping.`);
            return;
        }
        const defaultOutletId = reconciliation.depot?.default_outlet_id;
        if (!defaultOutletId) {
            console.warn(`[DefaultOutletInvoice] Depot "${reconciliation.depot?.name}" has no Default Outlet configured. Cannot auto-create invoice for reconciliation ${reconciliationIdForInvoice}.`);
            return;
        }
        const existing = await prisma_client_1.default.invoices.findFirst({
            where: {
                notes: {
                    contains: `RECON-${reconciliationIdForInvoice}-DEFAULT-OUTLET`,
                },
            },
        });
        if (existing) {
            console.log(`[DefaultOutletInvoice] Invoice ${existing.invoice_number} already exists for reconciliation ${reconciliationIdForInvoice}. Skipping.`);
            return;
        }
        const salespersonId = reconciliation.salesman?.id || null;
        const invoiceItems = shortageItems.map((item) => {
            const conv = Number(item.product?.product_unit_of_measurement?.conversion_rate) || 1;
            /**
             * Catalog price from pricelist or product base_price.
             * This price is already tax-exclusive (consistent with how mobile app invoices store unit_price).
             * Do NOT divide by (1 + taxRate) — the old approach assumed the price was tax-inclusive,
             * which caused unit_price to be stored with tax baked in when taxRate was 0 or missing.
             */
            const catalogPrice = item.product?.pricelist_items_products?.[0]?.unit_price !== undefined
                ? Number(item.product?.pricelist_items_products[0].unit_price)
                : item.product?.base_price !== null
                    ? Number(item.product?.base_price)
                    : 0;
            /**
             * Derive effective tax rate from the reconciliation item's recorded tax_amount (sourced from
             * the mobile app's actual sale), rather than from product_tax_master.tax_rate which is often
             * not configured (0) and would result in no tax being calculated at all.
             */
            const productTaxRate = Number(item.product?.product_tax_master?.tax_rate) || 0;
            const saleQty = Number(item.sale_qty) || 0;
            const saleBaseQty = Number(item.sale_base_qty) || 0;
            const saleUnitPricePerPc = conv > 0 ? catalogPrice / conv : 0;
            const saleValue = saleQty * catalogPrice + saleBaseQty * saleUnitPricePerPc;
            const reconTaxAmount = Number(item.tax_amount) || 0;
            /**
             * effectiveTaxRate is a decimal fraction (e.g. 0.18 for 18%).
             * Prefer rate derived from actual sale tax; fall back to product master rate.
             */
            const effectiveTaxRate = saleValue > 0 ? reconTaxAmount / saleValue : productTaxRate / 100;
            const effectiveTaxRatePercent = effectiveTaxRate * 100;
            const price = catalogPrice;
            const isExcess = (Number(item.variance) || 0) > 0 ||
                (Number(item.variance_base_qty) || 0) > 0;
            const shortCases = isExcess
                ? -(Number(item.default_outlet_posting_qty) || 0)
                : Number(item.default_outlet_posting_qty) || 0;
            const shortPcs = isExcess
                ? -(Number(item.default_outlet_posting_base_qty) || 0)
                : Number(item.default_outlet_posting_base_qty) || 0;
            const unitPricePerPc = conv > 0 ? price / conv : 0;
            const lineTotal = shortCases * price + shortPcs * unitPricePerPc;
            const totalTaxForItem = lineTotal * effectiveTaxRate;
            const taxCode = item.product?.product_tax_master?.code || null;
            const productName = item.product?.name || null;
            const unit = item.product?.product_unit_of_measurement?.name || null;
            return {
                product_id: item.product_id,
                quantity: shortCases,
                base_quantity: shortPcs,
                unit_price: price,
                subtotal: lineTotal,
                /** Total tax for this item across all units (matches normal invoice format). */
                tax_amount: totalTaxForItem,
                discount_amount: 0,
                /**
                 * Tax-exclusive subtotal only (matches normal invoice format).
                 */
                total_amount: lineTotal,
                tax_code: taxCode,
                tax_rate: effectiveTaxRatePercent,
                conversion_factor: conv,
                product_name: productName,
                unit: unit,
                notes: item.batch_number
                    ? `Variance ${shortCases < 0 || shortPcs < 0 ? 'excess' : 'shortage'} - ${Math.abs(shortCases)} Cases ${Math.abs(shortPcs)} PCs (Batches: ${item.batch_number})`
                    : `Variance ${shortCases < 0 || shortPcs < 0 ? 'excess' : 'shortage'} - ${Math.abs(shortCases)} Cases ${Math.abs(shortPcs)} PCs`,
                batch_lot_id: item.batch_lot_id || null,
            };
        });
        const invoiceSubtotal = invoiceItems.reduce((s, i) => s + i.subtotal, 0);
        const invoiceTaxTotal = invoiceItems.reduce((s, i) => s + i.tax_amount, 0);
        /** Invoice grand total = tax-exclusive subtotal + total tax (tax-inclusive). */
        const invoiceTotalAmount = invoiceSubtotal + invoiceTaxTotal;
        await prisma_client_1.default.$transaction(async (txInner) => {
            const invoiceNumber = `DO-RECON-${reconciliationIdForInvoice}-${Date.now()}`;
            const newInvoice = await txInner.invoices.create({
                data: {
                    invoice_number: invoiceNumber,
                    customer_id: defaultOutletId,
                    salesperson_id: salespersonId,
                    currency_id: null,
                    invoice_date: reconciliation.reconciliation_date || new Date(),
                    due_date: null,
                    status: 'paid',
                    payment_method: 'cash',
                    subtotal: invoiceSubtotal,
                    discount_amount: 0,
                    tax_amount: invoiceTaxTotal,
                    shipping_amount: 0,
                    total_amount: invoiceTotalAmount,
                    amount_paid: invoiceTotalAmount,
                    balance_due: 0,
                    notes: `RECON-${reconciliationIdForInvoice}-DEFAULT-OUTLET | Auto-generated for shortage posting on approval`,
                    is_active: 'Y',
                    createdby: userIdForInvoice,
                    log_inst: 1,
                    createdate: new Date(),
                },
            });
            for (const item of invoiceItems) {
                await txInner.invoice_items.create({
                    data: {
                        parent_id: newInvoice.id,
                        product_id: item.product_id,
                        quantity: item.quantity,
                        base_quantity: item.base_quantity,
                        unit_price: item.unit_price,
                        tax_amount: item.tax_amount,
                        discount_amount: item.discount_amount,
                        total_amount: item.total_amount,
                        tax_code: item.tax_code,
                        tax_rate: item.tax_rate,
                        conversion_factor: item.conversion_factor,
                        product_name: item.product_name,
                        unit: item.unit,
                        notes: item.notes,
                    },
                });
            }
            await txInner.reconciliation_items.updateMany({
                where: {
                    reconciliation_id: reconciliationIdForInvoice,
                    resolution_action: 'Post to Default Outlet',
                },
                data: {
                    resolution_action: 'Posted to Default Outlet',
                    updatedate: new Date(),
                    updatedby: userIdForInvoice,
                },
            });
            console.log(`[DefaultOutletInvoice] Created invoice ${invoiceNumber} for reconciliation ${reconciliationIdForInvoice} — ${invoiceItems.length} item(s), total ${invoiceSubtotal}`);
        }, {
            maxWait: 60000,
            timeout: 120000,
        });
    }
    catch (err) {
        console.error('[DefaultOutletInvoice] Error creating default outlet invoice after reconciliation approval:', err);
    }
}
const createRequest = async (data) => {
    try {
        console.log(' Creating request:', data.request_type);
        if (data.request_data) {
            try {
                const parsed = JSON.parse(data.request_data);
                const consolidateBatches = (itemsArr) => {
                    if (!Array.isArray(itemsArr))
                        return itemsArr;
                    return itemsArr.map((item) => {
                        const bData = item.batches || item.product_batches;
                        if (Array.isArray(bData)) {
                            const map = new Map();
                            for (const b of bData) {
                                if (!b.batch_number)
                                    continue;
                                if (map.has(b.batch_number)) {
                                    const existing = map.get(b.batch_number);
                                    existing.quantity = (parseInt(existing.quantity || '0', 10) +
                                        parseInt(b.quantity || '0', 10)).toString();
                                }
                                else {
                                    map.set(b.batch_number, { ...b });
                                }
                            }
                            if (item.batches)
                                item.batches = Array.from(map.values());
                            if (item.product_batches)
                                item.product_batches = Array.from(map.values());
                        }
                        return item;
                    });
                };
                if (parsed.items)
                    parsed.items = consolidateBatches(parsed.items);
                if (parsed.van_inventory_items)
                    parsed.van_inventory_items = consolidateBatches(parsed.van_inventory_items);
                data.request_data = JSON.stringify(parsed);
            }
            catch (e) {
                console.error('Failed to parse and consolidate request_data', e);
            }
        }
        const requester = await prisma_client_1.default.users.findUnique({
            where: { id: data.requester_id },
            select: {
                id: true,
                name: true,
                email: true,
                zone_id: true,
                depot_id: true,
            },
        });
        if (!requester) {
            throw new Error('Requester not found');
        }
        const request = await prisma_client_1.default.sfa_d_requests.create({
            data: {
                requester_id: data.requester_id,
                request_type: data.request_type,
                reference_id: data.reference_id || null,
                request_data: data.request_data || null,
                status: 'P',
                createdby: data.createdby,
                createdate: new Date(),
                log_inst: data.log_inst,
            },
        });
        console.log('Request created:', request.id);
        let requesterDepotId = await resolveRequesterDepotId(prisma_client_1.default, data.requester_id, data.request_type, data.request_data);
        // For ASSET_MOVEMENT_APPROVAL, ensure the depot is derived from the movement record
        if (data.request_type === 'ASSET_MOVEMENT_APPROVAL') {
            let movementDepotId = null;
            if (data.request_data) {
                try {
                    const parsed = JSON.parse(data.request_data);
                    movementDepotId =
                        parsed.depot_id ||
                            parsed.from_depot_id ||
                            parsed.to_depot_id ||
                            null;
                }
                catch (e) { }
            }
            // Fallback: look up asset movement by reference_id directly
            if (!movementDepotId && data.reference_id) {
                try {
                    const movement = await prisma_client_1.default.asset_movements.findUnique({
                        where: { id: data.reference_id },
                        select: {
                            from_depot_id: true,
                            to_depot_id: true,
                            from_direction: true,
                            to_direction: true,
                            from_customer_id: true,
                            movement_type: true,
                        },
                    });
                    if (movement) {
                        if (movement.movement_type?.toLowerCase() === 'return' &&
                            movement.from_customer_id) {
                            const cust = await prisma_client_1.default.customers.findUnique({
                                where: { id: movement.from_customer_id },
                                select: { depot_id: true },
                            });
                            movementDepotId = cust?.depot_id || movement.to_depot_id || null;
                        }
                        else {
                            movementDepotId =
                                (movement.from_direction === 'depot'
                                    ? movement.from_depot_id
                                    : movement.to_depot_id) ||
                                    movement.from_depot_id ||
                                    movement.to_depot_id ||
                                    null;
                        }
                    }
                }
                catch (e) {
                    console.error('Error resolving asset movement depot:', e);
                }
            }
            if (movementDepotId) {
                requesterDepotId = movementDepotId;
            }
        }
        let requesterZoneId = requester.zone_id;
        if (requesterDepotId) {
            try {
                const depotRecord = await prisma_client_1.default.depots.findUnique({
                    where: { id: requesterDepotId },
                    select: { parent_id: true },
                });
                if (depotRecord?.parent_id) {
                    requesterZoneId = depotRecord.parent_id;
                }
            }
            catch (e) { }
        }
        let workflowSteps;
        let workflowType = 'NONE';
        if (requesterZoneId && requesterDepotId) {
            workflowSteps = await prisma_client_1.default.approval_work_flow.findMany({
                where: {
                    request_type: data.request_type,
                    zone_id: requesterZoneId,
                    depot_id: requesterDepotId,
                    is_active: 'Y',
                },
                orderBy: { sequence: 'asc' },
                include: {
                    approval_work_flow_approver: {
                        select: { id: true, name: true, email: true, employee_id: true },
                    },
                },
            });
            if (workflowSteps && workflowSteps.length > 0) {
                workflowType = 'ZONE_DEPOT_SPECIFIC';
            }
        }
        if ((!workflowSteps || workflowSteps.length === 0) && requesterZoneId) {
            workflowSteps = await prisma_client_1.default.approval_work_flow.findMany({
                where: {
                    request_type: data.request_type,
                    zone_id: requesterZoneId,
                    depot_id: null,
                    is_active: 'Y',
                },
                orderBy: { sequence: 'asc' },
                include: {
                    approval_work_flow_approver: {
                        select: { id: true, name: true, email: true, employee_id: true },
                    },
                },
            });
            if (workflowSteps && workflowSteps.length > 0) {
                workflowType = 'ZONE_SPECIFIC';
            }
        }
        if ((!workflowSteps || workflowSteps.length === 0) && requesterDepotId) {
            workflowSteps = await prisma_client_1.default.approval_work_flow.findMany({
                where: {
                    request_type: data.request_type,
                    depot_id: requesterDepotId,
                    zone_id: null,
                    is_active: 'Y',
                },
                orderBy: { sequence: 'asc' },
                include: {
                    approval_work_flow_approver: {
                        select: { id: true, name: true, email: true, employee_id: true },
                    },
                },
            });
            if (workflowSteps && workflowSteps.length > 0) {
                workflowType = 'DEPOT_SPECIFIC';
            }
        }
        if (!workflowSteps || workflowSteps.length === 0) {
            workflowSteps = await prisma_client_1.default.approval_work_flow.findMany({
                where: {
                    request_type: data.request_type,
                    zone_id: null,
                    depot_id: null,
                    is_active: 'Y',
                },
                orderBy: { sequence: 'asc' },
                include: {
                    approval_work_flow_approver: {
                        select: { id: true, name: true, email: true, employee_id: true },
                    },
                },
            });
            if (workflowSteps && workflowSteps.length > 0) {
                workflowType = 'GLOBAL';
            }
        }
        if (!workflowSteps || workflowSteps.length === 0) {
            console.log('No workflow found, auto-approving request:', request.id);
            const approvedRequest = await prisma_client_1.default.sfa_d_requests.update({
                where: { id: request.id },
                data: {
                    status: 'A',
                    overall_status: 'APPROVED',
                    updatedate: new Date(),
                    updatedby: data.createdby,
                },
            });
            if (data.request_type === 'RECONCILIATION_APPROVAL' &&
                data.reference_id) {
                await prisma_client_1.default.reconciliation.update({
                    where: { id: data.reference_id },
                    data: {
                        status: 'A',
                        updatedate: new Date(),
                        updatedby: data.createdby,
                    },
                });
                setImmediate(async () => {
                    try {
                        const { vanInventoryController } = await Promise.resolve().then(() => __importStar(require('./vanInventory.controller')));
                        let vanInventoryIdToProcess = null;
                        let reqData = null;
                        if (data.request_data) {
                            try {
                                reqData = JSON.parse(data.request_data);
                                if (reqData && reqData.van_inventory_id) {
                                    vanInventoryIdToProcess = Number(reqData.van_inventory_id);
                                    await prisma_client_1.default.van_inventory.update({
                                        where: { id: vanInventoryIdToProcess },
                                        data: {
                                            approval_status: 'A',
                                            updatedby: data.createdby,
                                            updatedate: new Date(),
                                        },
                                    });
                                    console.log(`Van Inventory ${vanInventoryIdToProcess} auto-approved via RECONCILIATION_APPROVAL (no workflow)`);
                                }
                            }
                            catch (parseErr) {
                                console.error('Error parsing request_data on RECONCILIATION_APPROVAL auto-approve:', parseErr);
                            }
                        }
                        if (!vanInventoryIdToProcess) {
                            vanInventoryIdToProcess =
                                await vanInventoryController.createVanInventoryFromReconciliation(data.reference_id, data.createdby);
                        }
                        if (vanInventoryIdToProcess) {
                            const newVan = await prisma_client_1.default.van_inventory.findUnique({
                                where: { id: vanInventoryIdToProcess },
                            });
                            if (newVan) {
                                const olderInventories = await prisma_client_1.default.van_inventory.findMany({
                                    where: {
                                        user_id: newVan.user_id,
                                        loading_type: newVan.loading_type,
                                        approval_status: 'P',
                                        id: { not: newVan.id },
                                    },
                                    select: { id: true },
                                });
                                if (olderInventories.length > 0) {
                                    const inventoryIds = olderInventories.map(x => x.id);
                                    await prisma_client_1.default.van_inventory.updateMany({
                                        where: { id: { in: inventoryIds } },
                                        data: {
                                            approval_status: 'R',
                                            is_cancelled: 'Y',
                                            updatedby: data.createdby,
                                            updatedate: new Date(),
                                        },
                                    });
                                    await prisma_client_1.default.sfa_d_requests.updateMany({
                                        where: {
                                            request_type: 'VAN_INVENTORY',
                                            reference_id: { in: inventoryIds },
                                            status: 'P',
                                        },
                                        data: {
                                            status: 'R',
                                            overall_status: 'REJECTED',
                                            updatedby: data.createdby,
                                            updatedate: new Date(),
                                        },
                                    });
                                    console.log(`Rejected ${inventoryIds.length} older pending VAN_INVENTORY request(s) for salesman ${newVan.user_id} on auto-approve`);
                                }
                            }
                            await vanInventoryController.processApprovedVanInventoryStock(vanInventoryIdToProcess, data.createdby, reqData || {
                                loading_type: 'U',
                                van_inventory_id: vanInventoryIdToProcess,
                            });
                            console.log(`Completed van inventory creation & stock processing for auto-approved reconciliation ${data.reference_id}, van inventory ${vanInventoryIdToProcess}`);
                        }
                        else {
                            console.log(`Reconciliation ${data.reference_id} auto-approved but had no items to unload`);
                        }
                        // Auto-create Default Outlet invoice for all 'Post to Default Outlet'
                        // shortage items when a RECONCILIATION_APPROVAL is fully approved.
                        await processDefaultOutletInvoice(data.reference_id, data.createdby);
                    }
                    catch (err) {
                        console.error('Error processing stock on RECONCILIATION_APPROVAL auto-approve:', err);
                    }
                });
            }
            if (data.request_type === 'ASSET_MOVEMENT_APPROVAL' &&
                data.reference_id) {
                const assetMovement = await prisma_client_1.default.asset_movements.findUnique({
                    where: { id: data.reference_id },
                    include: {
                        asset_movement_assets: {
                            select: { asset_id: true },
                        },
                    },
                });
                if (assetMovement) {
                    await prisma_client_1.default.asset_movements.update({
                        where: { id: data.reference_id },
                        data: {
                            approval_status: 'A',
                            approved_by: data.createdby,
                            approved_at: new Date(),
                            updatedby: data.createdby,
                            updatedate: new Date(),
                        },
                    });
                    const toDirection = assetMovement.to_direction || '';
                    const toDepotId = assetMovement.to_depot_id;
                    const toCustomerId = assetMovement.to_customer_id;
                    const isDisposal = isDisposalMovementOutletToDepot(assetMovement);
                    await prisma_client_1.default.asset_master.updateMany({
                        where: {
                            id: {
                                in: assetMovement.asset_movement_assets.map((aa) => aa.asset_id),
                            },
                        },
                        data: {
                            depot_id: toDepotId || null,
                            outlet_id: toCustomerId || null,
                            current_location: `${toDirection} (${toDepotId || toCustomerId})`,
                            current_status: assetMovement.movement_type?.toLowerCase() === 'disposal'
                                ? 'Retired'
                                : toCustomerId
                                    ? 'Installed'
                                    : 'Available',
                            updatedate: new Date(),
                            updatedby: data.createdby,
                        },
                    });
                    await prisma_client_1.default.coolers.updateMany({
                        where: {
                            asset_master_id: {
                                in: assetMovement.asset_movement_assets.map((aa) => aa.asset_id),
                            },
                        },
                        data: {
                            status: isDisposal || !toCustomerId ? 'Removed' : 'Installed',
                            approval_status: 'A',
                            ...(!isDisposal && toCustomerId && { install_date: new Date() }),
                            ...(toCustomerId ? { customer_id: toCustomerId } : {}),
                            asset_movement_id: data.reference_id,
                            updatedate: new Date(),
                            updatedby: data.createdby,
                        },
                    });
                    console.log(`Cooler installations updated for auto-approved movement ${data.reference_id}`);
                    if (assetMovement.movement_type?.toLowerCase() === 'maintenance' ||
                        assetMovement.movement_type?.toLowerCase() === 'repair') {
                        try {
                            await prisma_client_1.default.asset_maintenance.createMany({
                                data: assetMovement.asset_movement_assets.map((aa) => ({
                                    asset_id: aa.asset_id,
                                    maintenance_date: assetMovement.movement_date || new Date(),
                                    issue_reported: assetMovement.notes ||
                                        `${assetMovement.movement_type} movement`,
                                    action_taken: `Asset moved from ${assetMovement.from_direction} to ${toDirection}`,
                                    remarks: `Movement type: ${assetMovement.movement_type}`,
                                    createdby: data.createdby,
                                    createdate: new Date(),
                                    technician_id: assetMovement.performed_by,
                                    log_inst: 1,
                                })),
                            });
                            console.log(`Maintenance records created for auto-approved asset movement: ${data.reference_id}`);
                        }
                        catch (maintenanceError) {
                            console.error('Error creating maintenance records on auto-approval:', maintenanceError);
                        }
                    }
                    try {
                        await (0, approvalWorkflow_helper_1.generateContractOnApproval)(data.reference_id);
                    }
                    catch (contractError) {
                        console.error('Error generating contract after auto-approval:', contractError);
                    }
                    await (0, maintenanceMovementSync_util_1.syncApprovedMovementWithMaintenance)(prisma_client_1.default, assetMovement, data.createdby);
                }
            }
            // 2. ORDER_APPROVAL
            if (data.request_type === 'ORDER_APPROVAL' && data.reference_id) {
                await prisma_client_1.default.orders.update({
                    where: { id: data.reference_id },
                    data: {
                        approval_status: 'A',
                        status: 'confirmed',
                        approved_by: data.createdby,
                        approved_at: new Date(),
                        updatedby: data.createdby,
                        updatedate: new Date(),
                    },
                });
            }
            // 3. LOCATION_RESET
            if (data.request_type === 'LOCATION_RESET' && data.reference_id) {
                const requestData = JSON.parse(data.request_data || '{}');
                const updateData = { updatedate: new Date() };
                if (requestData.latitude !== undefined) {
                    updateData.latitude = requestData.latitude;
                }
                if (requestData.longitude !== undefined) {
                    updateData.longitude = requestData.longitude;
                }
                await prisma_client_1.default.customers.update({
                    where: { id: data.reference_id },
                    data: updateData,
                });
                const reqImages = await prisma_client_1.default.sfa_d_request_images.findMany({
                    where: { request_id: request.id },
                    select: { image_url: true },
                });
                if (reqImages.length > 0) {
                    await Promise.allSettled(reqImages.map(img => (0, blackbaze_1.deleteFile)(img.image_url)));
                    await prisma_client_1.default.sfa_d_request_images.deleteMany({
                        where: { request_id: request.id },
                    });
                }
                console.log(`Customer ${data.reference_id} location updated successfully`);
            }
            // 4. CUSTOMER_CREATION
            if (data.request_type === 'CUSTOMER_CREATION') {
                const requestData = JSON.parse(data.request_data || '{}');
                const customerData = requestData.customer_data;
                const customerImages = requestData.customer_images || [];
                const { platform_type, is_default_for_depot, ...customerDataWithoutPlatform } = customerData;
                const createdCustomer = await prisma_client_1.default.customers.create({
                    data: customerDataWithoutPlatform,
                });
                if (is_default_for_depot && createdCustomer.depot_id) {
                    await prisma_client_1.default.depots.update({
                        where: { id: createdCustomer.depot_id },
                        data: { default_outlet_id: createdCustomer.id },
                    });
                }
                await prisma_client_1.default.sfa_d_requests.update({
                    where: { id: request.id },
                    data: { reference_id: createdCustomer.id },
                });
                if (customerImages.length > 0) {
                    await prisma_client_1.default.customer_image.createMany({
                        data: customerImages.map((img) => ({
                            ...(typeof img === 'string'
                                ? {
                                    image_url: img,
                                    is_active: 'Y',
                                    createdby: data.createdby || 1,
                                    createdate: new Date(),
                                    log_inst: 1,
                                }
                                : {
                                    is_active: 'Y',
                                    createdby: data.createdby || 1,
                                    createdate: new Date(),
                                    log_inst: 1,
                                    ...img,
                                }),
                            customer_id: createdCustomer.id,
                        })),
                    });
                }
            }
            // 5. VAN_INVENTORY
            if (data.request_type === 'VAN_INVENTORY' && data.reference_id) {
                await prisma_client_1.default.van_inventory.update({
                    where: { id: data.reference_id },
                    data: {
                        approval_status: 'A',
                        updatedby: data.createdby,
                        updatedate: new Date(),
                    },
                });
                setImmediate(async () => {
                    try {
                        const { vanInventoryController } = await Promise.resolve().then(() => __importStar(require('./vanInventory.controller')));
                        const parsedRequestData = data.request_data
                            ? JSON.parse(data.request_data)
                            : null;
                        const processingResult = await vanInventoryController.processApprovedVanInventoryStockWithRetry(Number(data.reference_id), data.createdby, parsedRequestData, {
                            requestId: approvedRequest.id,
                            path: 'AUTO_APPROVE/VAN_INVENTORY',
                            method: 'POST',
                        });
                        if (processingResult.success) {
                            console.log(`Completed auto-approved stock processing for VAN_INVENTORY ${data.reference_id} in ${processingResult.attempts} attempt(s)`);
                        }
                        else {
                            console.error(`Auto-approved stock processing failed for VAN_INVENTORY ${data.reference_id} after ${processingResult.attempts} attempt(s): ${processingResult.error}`);
                        }
                    }
                    catch (err) {
                        console.error('Error processing auto-approved van inventory stock:', err);
                        try {
                            const msg = err instanceof Error ? err.message : String(err);
                            await prisma_client_1.default.error_logs.create({
                                data: {
                                    message: msg.length > 950 ? `${msg.substring(0, 947)}...` : msg,
                                    stack: err instanceof Error ? err.stack || null : null,
                                    path: 'AUTO_APPROVE/VAN_INVENTORY',
                                    method: 'POST',
                                    body: JSON.stringify({
                                        context: 'VAN_INVENTORY_STOCK_PROCESSING',
                                        van_inventory_id: Number(data.reference_id),
                                        request_id: approvedRequest.id,
                                    }),
                                    user_id: Number(data.createdby) || null,
                                },
                            });
                        }
                        catch (logErr) {
                            console.error('Failed to write error_logs entry:', logErr);
                        }
                    }
                });
            }
            if (data.request_type === 'PROMOTION_MATERIAL_ISSUE' &&
                data.reference_id) {
                try {
                    const updatedIssue = await prisma_client_1.default.promotion_materials_issue.update({
                        where: { id: data.reference_id },
                        data: {
                            approval_status: 'A',
                            updatedby: data.createdby,
                            updatedate: new Date(),
                        },
                    });
                    console.log(`promotional issud item auto aprove Updated issue #${updatedIssue.id} approval_status to 'A'`);
                    const autoApprovedIssue = await prisma_client_1.default.promotion_materials_issue.findUnique({
                        where: { id: data.reference_id },
                        include: {
                            items: {
                                where: { is_active: 'Y' },
                                include: {
                                    material: true,
                                },
                            },
                        },
                    });
                    if (autoApprovedIssue) {
                        console.log(`[PROMOTION_MATERIAL_ISSUE AUTO-APPROVE] Processing ${autoApprovedIssue.items.length} item(s) for GIN ${autoApprovedIssue.gin_number}, Outlet ID: ${autoApprovedIssue.outlet_id}`);
                        for (const item of autoApprovedIssue.items) {
                            if (item.material_id) {
                                await prisma_client_1.default.customers_promotional_materials.create({
                                    data: {
                                        customer_id: autoApprovedIssue.outlet_id,
                                        material_id: item.material_id,
                                        issue_id: autoApprovedIssue.id,
                                        gin_number: autoApprovedIssue.gin_number,
                                        quantity: item.quantity,
                                        unit_value: item.unit_value,
                                        total_value: item.total_value,
                                        issued_date: autoApprovedIssue.issue_date || new Date(),
                                        status: 'Active',
                                        remarks: autoApprovedIssue.campaign_reference ||
                                            `Auto-approved. Issued via GIN: ${autoApprovedIssue.gin_number}`,
                                        is_active: 'Y',
                                        createdby: data.createdby,
                                        createdate: new Date(),
                                    },
                                });
                            }
                        }
                        console.log(`[PROMOTION_MATERIAL_ISSUE AUTO-APPROVE] Auto-approval completed for issue #${data.reference_id} (${autoApprovedIssue.gin_number}) — ${autoApprovedIssue.items.length} promotional material records created in customers_promotional_materials.`);
                    }
                }
                catch (promoAutoApproveErr) {
                    console.error('[PROMOTION_MATERIAL_ISSUE AUTO-APPROVE] Error during auto-approve side-effects:', promoAutoApproveErr);
                }
            }
            if (data.request_type === 'SAP_CREDITMEMO_APPROVAL' &&
                data.reference_id) {
                setImmediate(async () => {
                    try {
                        const { sapService } = await Promise.resolve().then(() => __importStar(require('../services/sap.service')));
                        await sapService.commitCreditMemoToReconciliation(Number(data.reference_id), data.createdby);
                        console.log(`[SAP_CREDITMEMO_APPROVAL AUTO-APPROVE] Committed credit memo #${data.reference_id} to reconciliation.`);
                    }
                    catch (err) {
                        console.error('[SAP_CREDITMEMO_APPROVAL AUTO-APPROVE] Error committing credit memo:', err);
                    }
                });
            }
            return approvedRequest;
        }
        console.log(` Using ${workflowType} workflow with ${workflowSteps.length} steps`);
        const approvalsToInsert = workflowSteps.map((step, index) => ({
            request_id: Number(request.id),
            approver_id: Number(step.approver_id),
            sequence: Number(step.sequence) || index + 1,
            status: 'P',
            createdby: data.createdby,
            createdate: new Date(),
            log_inst: data.log_inst,
        }));
        await prisma_client_1.default.sfa_d_request_approvals.createMany({
            data: approvalsToInsert,
        });
        console.log(` Created ${approvalsToInsert.length} approvals`);
        const firstApprover = workflowSteps[0];
        if (firstApprover?.approval_work_flow_approver?.email) {
            try {
                let orderData = {};
                if (data.request_type === 'ORDER_APPROVAL' && data.reference_id) {
                    const order = await prisma_client_1.default.orders.findUnique({
                        where: { id: data.reference_id },
                        include: {
                            orders_customers: true,
                            orders_salesperson_users: true,
                        },
                    });
                    if (order) {
                        orderData = {
                            order_number: order.order_number || 'N/A',
                            customer_name: order.orders_customers?.name || 'N/A',
                            salesperson_name: order.orders_salesperson_users?.name || 'N/A',
                            total_amount: order.total_amount
                                ? `$${Number(order.total_amount).toFixed(2)}`
                                : '$0.00',
                            request_date: new Date().toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                            }),
                        };
                    }
                }
                if (data.request_type === 'LOCATION_RESET') {
                    const customer = await getCustomerDetails(data.reference_id);
                    const requestData = JSON.parse(data.request_data || '{}');
                    const variables = {
                        approver_name: firstApprover.approval_work_flow_approver.name,
                        requester_name: requester.name,
                        customer_name: customer?.name || 'N/A',
                        customer_code: customer?.code || 'N/A',
                        current_latitude: customer?.latitude,
                        current_longitude: customer?.longitude,
                        new_latitude: requestData.latitude,
                        new_longitude: requestData.longitude,
                        reset_reason: requestData.reason,
                        request_id: request.id,
                        request_date: new Date().toLocaleDateString(),
                        company_name: process.env.COMPANY_NAME || 'SFA System',
                    };
                    const template = await (0, emailTemplates_1.generateEmailContent)(templateKeyMap_1.default.locationResetNotifyApprover, variables);
                    await (0, mailer_1.sendEmail)({
                        to: firstApprover.approval_work_flow_approver.email,
                        subject: template.subject,
                        html: template.body,
                        createdby: data.createdby,
                        log_inst: data.log_inst,
                    });
                }
                if (data.request_type === 'CUSTOMER_CREATION') {
                    const requestData = JSON.parse(data.request_data || '{}');
                    const customerData = requestData.customer_data;
                    const variables = {
                        approver_name: firstApprover.approval_work_flow_approver.name,
                        requester_name: requester.name,
                        customer_name: customerData.name,
                        customer_code: customerData.code,
                        customer_email: customerData.email,
                        customer_phone: customerData.phone_number,
                        platform_type: requestData.platform_type,
                        requested_by: requestData.requested_by,
                        requested_date: requestData.requested_date,
                        request_id: request.id,
                        company_name: process.env.COMPANY_NAME || 'SFA System',
                    };
                    const template = await (0, emailTemplates_1.generateEmailContent)(templateKeyMap_1.default.customerCreationNotifyApprover, variables);
                    await (0, mailer_1.sendEmail)({
                        to: firstApprover.approval_work_flow_approver.email,
                        subject: template.subject,
                        html: template.body,
                        createdby: data.createdby,
                        log_inst: data.log_inst,
                    });
                }
                const emailTemplate = await (0, emailTemplates_1.generateEmailContent)('notify_approver', {
                    approver_name: firstApprover.approval_work_flow_approver.name,
                    requester_name: requester.name,
                    request_type: data.request_type,
                    request_detail: orderData,
                    company_name: process.env.COMPANY_NAME || 'SFA System',
                });
                if (emailTemplate && emailTemplate.subject !== '__SKIP_EMAIL__') {
                    await (0, mailer_1.sendEmail)({
                        to: firstApprover.approval_work_flow_approver.email,
                        subject: emailTemplate.subject,
                        html: emailTemplate.body,
                        createdby: data.createdby,
                        log_inst: data.log_inst,
                    });
                    console.log(`Email sent to ${firstApprover.approval_work_flow_approver.email}`);
                }
            }
            catch (emailError) {
                console.error(' Email error:', emailError);
            }
        }
        return request;
    }
    catch (error) {
        console.error(' Error:', error);
        throw error;
    }
};
exports.createRequest = createRequest;
async function getCustomerDetails(customerId) {
    return await prisma_client_1.default.customers.findUnique({
        where: { id: customerId },
        select: {
            code: true,
            name: true,
            latitude: true,
            longitude: true,
        },
    });
}
exports.requestsController = {
    async getRequestTypes(_req, res) {
        return res.json({
            message: 'Request types retrieved successfully',
            data: requestTypes_1.requestTypes,
        });
    },
    async createRequest(req, res) {
        const data = req.body;
        const userId = req.user?.id || 1;
        const { request_type, ...requestData } = data;
        try {
            if (!request_type) {
                return res.status(400).json({ message: 'request_type is required' });
            }
            console.log(' Processing request:', {
                request_type,
                requester_id: requestData.requester_id,
            });
            const result = await prisma_client_1.default.$transaction(async (tx) => {
                const requester = await tx.users.findUnique({
                    where: { id: requestData.requester_id },
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        zone_id: true,
                        depot_id: true,
                    },
                });
                if (!requester) {
                    throw new Error('Requester not found');
                }
                const request = await tx.sfa_d_requests.create({
                    data: {
                        requester_id: Number(requestData.requester_id),
                        request_type,
                        request_data: requestData.request_data || null,
                        status: requestData.status || 'P',
                        reference_id: requestData.reference_id
                            ? Number(requestData.reference_id)
                            : null,
                        createdby: userId,
                        createdate: new Date(),
                        log_inst: 1,
                    },
                });
                console.log(' Request created, ID:', request.id);
                let resolvedDepotId = await resolveRequesterDepotId(tx, Number(requestData.requester_id), request_type, requestData.request_data);
                if (request_type === 'ASSET_MOVEMENT_APPROVAL') {
                    let movementDepotId = null;
                    if (requestData.request_data) {
                        try {
                            const parsed = JSON.parse(requestData.request_data);
                            movementDepotId =
                                parsed.depot_id ||
                                    parsed.from_depot_id ||
                                    parsed.to_depot_id ||
                                    null;
                        }
                        catch (e) { }
                    }
                    if (!movementDepotId && requestData.reference_id) {
                        try {
                            const movement = await tx.asset_movements.findUnique({
                                where: { id: Number(requestData.reference_id) },
                                select: {
                                    from_depot_id: true,
                                    to_depot_id: true,
                                    from_direction: true,
                                    to_direction: true,
                                    from_customer_id: true,
                                    movement_type: true,
                                },
                            });
                            if (movement) {
                                if (movement.movement_type?.toLowerCase() === 'return' &&
                                    movement.from_customer_id) {
                                    const cust = await tx.customers.findUnique({
                                        where: { id: movement.from_customer_id },
                                        select: { depot_id: true },
                                    });
                                    movementDepotId =
                                        cust?.depot_id || movement.to_depot_id || null;
                                }
                                else {
                                    movementDepotId =
                                        (movement.from_direction === 'depot'
                                            ? movement.from_depot_id
                                            : movement.to_depot_id) ||
                                            movement.from_depot_id ||
                                            movement.to_depot_id ||
                                            null;
                                }
                            }
                        }
                        catch (e) { }
                    }
                    if (movementDepotId) {
                        resolvedDepotId = movementDepotId;
                    }
                }
                let requesterZoneId = requester.zone_id;
                if (resolvedDepotId) {
                    try {
                        const depotRecord = await tx.depots.findUnique({
                            where: { id: resolvedDepotId },
                            select: { parent_id: true },
                        });
                        if (depotRecord?.parent_id) {
                            requesterZoneId = depotRecord.parent_id;
                        }
                    }
                    catch (e) {
                        // ignore
                    }
                }
                const { workflow: workflowSteps, workflowType } = await getWorkflowForRequest(request_type, requesterZoneId, resolvedDepotId);
                if (!workflowSteps || workflowSteps.length === 0) {
                    throw new Error(`No approval workflow defined for '${request_type}'`);
                }
                console.log(` Using ${workflowType} workflow for ${request_type}`);
                const approvalsToInsert = workflowSteps.map((step, index) => ({
                    request_id: Number(request.id),
                    approver_id: Number(step.approver_id),
                    sequence: Number(step.sequence) || index + 1,
                    status: 'P',
                    createdby: userId,
                    createdate: new Date(),
                    log_inst: 1,
                }));
                await tx.sfa_d_request_approvals.createMany({
                    data: approvalsToInsert,
                });
                console.log(`Created ${approvalsToInsert.length} approval steps`);
                const finalRequest = await tx.sfa_d_requests.findUnique({
                    where: { id: request.id },
                    include: {
                        sfa_d_requests_requester: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                                employee_id: true,
                            },
                        },
                        sfa_d_requests_approvals_request: {
                            select: {
                                id: true,
                                request_id: true,
                                approver_id: true,
                                sequence: true,
                                status: true,
                                sfa_d_requests_approvals_approver: {
                                    select: {
                                        id: true,
                                        name: true,
                                        email: true,
                                        profile_image: true,
                                        employee_id: true,
                                    },
                                },
                            },
                            orderBy: { sequence: 'asc' },
                        },
                    },
                });
                return finalRequest;
            }, {
                maxWait: 60000,
                timeout: 120000,
            });
            if (result) {
                try {
                    const firstApproval = result.sfa_d_requests_approvals_request[0];
                    if (firstApproval) {
                        const firstApprover = await prisma_client_1.default.users.findUnique({
                            where: { id: firstApproval.approver_id },
                            select: { email: true, name: true },
                        });
                        if (firstApprover?.email) {
                            const request_detail = await (0, getDetails_1.default)(request_type, result.reference_id);
                            const template = await (0, emailTemplates_1.generateEmailContent)(templateKeyMap_1.default.notifyApprover, {
                                approver_name: firstApprover.name,
                                requester_name: result.sfa_d_requests_requester.name,
                                request_type: formatRequestType(request_type),
                                action: 'created',
                                company_name: 'SFA System',
                                ...request_detail,
                            });
                            await (0, mailer_1.sendEmail)({
                                to: firstApprover.email,
                                subject: template.subject,
                                html: template.body,
                                createdby: userId,
                                log_inst: 1,
                            });
                            console.log(`Email Sent ${firstApprover.email}`);
                        }
                    }
                }
                catch (emailError) {
                    console.error('Error sending email:', emailError);
                }
            }
            res.status(201).json({
                message: 'Request created successfully',
                data: serializeRequest(result),
            });
        }
        catch (error) {
            console.error(' Error creating request:', error);
            res.status(500).json({
                message: 'Failed to create request',
                error: error.message,
            });
        }
    },
    async getAllRequests(req, res) {
        try {
            const { page, limit, search, request_type, status, requester_id, startDate, endDate, } = req.query;
            const pageNum = parseInt(page, 10) || 1;
            const limitNum = parseInt(limit, 10) || 10;
            const searchLower = search ? search.toLowerCase() : '';
            const filters = {};
            if (search) {
                filters.OR = [
                    { request_type: { contains: searchLower } },
                    { status: { contains: searchLower } },
                    { overall_status: { contains: searchLower } },
                ];
            }
            if (request_type) {
                filters.request_type = request_type;
            }
            if (status) {
                filters.status = status;
            }
            if (requester_id) {
                filters.requester_id = parseInt(requester_id, 10);
            }
            if (startDate && endDate) {
                filters.createdate = {
                    gte: new Date(startDate),
                    lte: new Date(endDate),
                };
            }
            const { data, pagination } = await (0, paginate_1.paginate)({
                model: prisma_client_1.default.sfa_d_requests,
                filters,
                page: pageNum,
                limit: limitNum,
                orderBy: { createdate: 'desc' },
                include: {
                    sfa_d_requests_requester: {
                        select: { id: true, name: true, email: true, employee_id: true },
                    },
                    sfa_d_request_images_sfa_d_request: {
                        where: { is_active: 'Y' },
                        select: { id: true, image_url: true, caption: true },
                    },
                    sfa_d_requests_approvals_request: {
                        select: {
                            id: true,
                            approver_id: true,
                            sequence: true,
                            status: true,
                            remarks: true,
                            action_at: true,
                            sfa_d_requests_approvals_approver: {
                                select: {
                                    id: true,
                                    name: true,
                                    email: true,
                                    profile_image: true,
                                    employee_id: true,
                                },
                            },
                        },
                        orderBy: { sequence: 'asc' },
                    },
                },
            });
            const requestsWithDetails = await Promise.all(data.map(async (request) => {
                const referenceDetails = await (0, getDetails_1.default)(request.request_type, request.reference_id, request.request_data);
                return {
                    ...request,
                    reference_details: referenceDetails,
                };
            }));
            const totalRequests = await prisma_client_1.default.sfa_d_requests.count({
                where: filters,
            });
            const pendingRequests = await prisma_client_1.default.sfa_d_requests.count({
                where: { ...filters, status: 'P' },
            });
            const approvedRequests = await prisma_client_1.default.sfa_d_requests.count({
                where: { ...filters, status: 'A' },
            });
            const rejectedRequests = await prisma_client_1.default.sfa_d_requests.count({
                where: { ...filters, status: 'R' },
            });
            res.json({
                message: 'Requests retrieved successfully',
                data: requestsWithDetails.map((request) => serializeRequest(request)),
                pagination,
                stats: {
                    total_requests: totalRequests,
                    pending_requests: pendingRequests,
                    approved_requests: approvedRequests,
                    rejected_requests: rejectedRequests,
                },
            });
        }
        catch (error) {
            console.error('Get Requests Error:', error);
            res.status(500).json({
                message: 'Failed to retrieve requests',
                error: error.message,
            });
        }
    },
    async getRequestsById(req, res) {
        try {
            const { id } = req.params;
            const request = await prisma_client_1.default.sfa_d_requests.findUnique({
                where: { id: Number(id) },
                include: {
                    sfa_d_requests_requester: {
                        select: { id: true, name: true, email: true, employee_id: true },
                    },
                    sfa_d_request_images_sfa_d_request: {
                        where: { is_active: 'Y' },
                        select: { id: true, image_url: true, caption: true },
                    },
                    sfa_d_requests_approvals_request: {
                        select: {
                            id: true,
                            approver_id: true,
                            sequence: true,
                            status: true,
                            remarks: true,
                            action_at: true,
                            sfa_d_requests_approvals_approver: {
                                select: {
                                    id: true,
                                    name: true,
                                    email: true,
                                    profile_image: true,
                                    employee_id: true,
                                },
                            },
                        },
                        orderBy: { sequence: 'asc' },
                    },
                },
            });
            if (!request)
                return res.status(404).json({ message: 'Request not found' });
            res.json({
                message: 'Request fetched successfully',
                data: serializeRequest(request),
            });
        }
        catch (error) {
            console.error('Get Request Error:', error);
            res.status(500).json({ message: error.message });
        }
    },
    async updateRequests(req, res) {
        try {
            const { id } = req.params;
            const userId = req.user?.id || 1;
            const data = req.body;
            const existingRequest = await prisma_client_1.default.sfa_d_requests.findUnique({
                where: { id: Number(id) },
            });
            if (!existingRequest)
                return res.status(404).json({ message: 'Request not found' });
            const updated = await prisma_client_1.default.sfa_d_requests.update({
                where: { id: Number(id) },
                data: {
                    request_type: data.request_type,
                    request_data: data.request_data,
                    status: data.status,
                    reference_id: data.reference_id ? Number(data.reference_id) : null,
                    overall_status: data.overall_status,
                    updatedate: new Date(),
                    updatedby: userId,
                    log_inst: { increment: 1 },
                },
                include: {
                    sfa_d_requests_requester: {
                        select: { id: true, name: true, email: true, employee_id: true },
                    },
                    sfa_d_requests_approvals_request: true,
                },
            });
            if (existingRequest.request_type === 'LOCATION_RESET' &&
                (data.status === 'A' || data.status === 'R')) {
                const reqImages = await prisma_client_1.default.sfa_d_request_images.findMany({
                    where: { request_id: Number(id) },
                    select: { image_url: true },
                });
                if (reqImages.length > 0) {
                    await Promise.allSettled(reqImages.map(img => (0, blackbaze_1.deleteFile)(img.image_url)));
                    await prisma_client_1.default.sfa_d_request_images.deleteMany({
                        where: { request_id: Number(id) },
                    });
                }
            }
            res.json({
                message: 'Request updated successfully',
                data: serializeRequest(updated),
            });
        }
        catch (error) {
            console.error('Update Request Error:', error);
            res.status(500).json({ message: error.message });
        }
    },
    async deleteRequests(req, res) {
        try {
            const { id } = req.params;
            const existingRequest = await prisma_client_1.default.sfa_d_requests.findUnique({
                where: { id: Number(id) },
            });
            if (!existingRequest)
                return res.status(404).json({ message: 'Request not found' });
            await prisma_client_1.default.sfa_d_requests.delete({ where: { id: Number(id) } });
            res.json({ message: 'Request deleted successfully' });
        }
        catch (error) {
            console.error('Delete Request Error:', error);
            res.status(500).json({ message: error.message });
        }
    },
    async takeActionOnRequest(req, res) {
        const { request_id, approval_id, action, remarks, items, reconciliation_items, } = req.body;
        const userId = req.user?.id || 1;
        try {
            if (!['A', 'R'].includes(action)) {
                return res.status(400).json({
                    message: 'Invalid action. Must be A (Approve) or R (Reject)',
                });
            }
            const result = await prisma_client_1.default.$transaction(async (tx) => {
                const request = await tx.sfa_d_requests.findUnique({
                    where: { id: Number(request_id) },
                    include: {
                        sfa_d_requests_requester: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                                employee_id: true,
                            },
                        },
                    },
                });
                if (!request) {
                    throw new Error('Request not found');
                }
                if (request.status === 'R' ||
                    request.overall_status?.toUpperCase() === 'REJECTED') {
                    throw new Error('This request has already been rejected and cannot be processed further');
                }
                const currentApproval = await tx.sfa_d_request_approvals.findUnique({
                    where: { id: Number(approval_id) },
                    include: {
                        sfa_d_requests_approvals_approver: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                                employee_id: true,
                            },
                        },
                    },
                });
                if (!currentApproval) {
                    throw new Error('Approval not found');
                }
                if (currentApproval.status !== 'P') {
                    throw new Error('This approval has already been processed');
                }
                if (currentApproval.sequence > 1) {
                    const previousApprovals = await tx.sfa_d_request_approvals.findMany({
                        where: {
                            request_id: Number(request_id),
                            sequence: {
                                lt: currentApproval.sequence,
                            },
                        },
                        orderBy: { sequence: 'asc' },
                    });
                    const rejectedPrevious = previousApprovals.find(approval => approval.status === 'R');
                    if (rejectedPrevious) {
                        throw new Error(`Cannot process. Request was already rejected at sequence ${rejectedPrevious.sequence}`);
                    }
                    const notApproved = previousApprovals.find(approval => approval.status !== 'A');
                    if (notApproved) {
                        throw new Error(`Cannot ${action === 'A' ? 'approve' : 'reject'}. Sequence ${notApproved.sequence} must be approved first`);
                    }
                }
                await tx.sfa_d_request_approvals.update({
                    where: { id: Number(approval_id) },
                    data: {
                        status: action,
                        remarks,
                        action_at: new Date(),
                        updatedby: userId,
                        updatedate: new Date(),
                    },
                });
                if (action === 'R') {
                    await tx.sfa_d_requests.update({
                        where: { id: Number(request_id) },
                        data: {
                            status: 'R',
                            overall_status: 'REJECTED',
                            updatedby: userId,
                            updatedate: new Date(),
                        },
                    });
                    // Remove all subsequent pending approval steps so the request never goes to next approvers
                    await tx.sfa_d_request_approvals.deleteMany({
                        where: {
                            request_id: Number(request_id),
                            sequence: {
                                gt: currentApproval.sequence,
                            },
                            status: 'P',
                        },
                    });
                    if (request.request_type === 'LOCATION_RESET') {
                        const requestImages = await tx.sfa_d_request_images.findMany({
                            where: { request_id: Number(request_id) },
                            select: { image_url: true },
                        });
                        if (requestImages.length > 0) {
                            await Promise.allSettled(requestImages.map(img => (0, blackbaze_1.deleteFile)(img.image_url)));
                            await tx.sfa_d_request_images.deleteMany({
                                where: { request_id: Number(request_id) },
                            });
                        }
                    }
                    if (request.request_type === 'RECONCILIATION_APPROVAL' &&
                        request.reference_id) {
                        await tx.reconciliation.update({
                            where: { id: request.reference_id },
                            data: {
                                status: 'R',
                                updatedate: new Date(),
                                updatedby: userId,
                            },
                        });
                        if (request.request_data) {
                            try {
                                const reqData = JSON.parse(request.request_data);
                                if (reqData && reqData.van_inventory_id) {
                                    await tx.van_inventory.update({
                                        where: { id: Number(reqData.van_inventory_id) },
                                        data: {
                                            approval_status: 'R',
                                            updatedby: userId,
                                            updatedate: new Date(),
                                        },
                                    });
                                    console.log(`Van Inventory ${reqData.van_inventory_id} status updated to REJECTED via RECONCILIATION_APPROVAL rejection`);
                                }
                            }
                            catch (e) {
                                console.error('Error updating van_inventory status on reconciliation rejection:', e);
                            }
                        }
                        try {
                            const dupRequests = await tx.sfa_d_requests.findMany({
                                where: {
                                    id: { not: Number(request_id) },
                                    request_type: 'RECONCILIATION_APPROVAL',
                                    status: 'P',
                                    reference_id: request.reference_id,
                                },
                                select: { id: true },
                            });
                            if (dupRequests.length > 0) {
                                const dupIds = dupRequests.map(r => r.id);
                                await tx.sfa_d_request_approvals.deleteMany({
                                    where: { request_id: { in: dupIds } },
                                });
                                await tx.sfa_d_requests.deleteMany({
                                    where: { id: { in: dupIds } },
                                });
                                console.log(`Deleted ${dupIds.length} duplicate RECONCILIATION_APPROVAL request(s) after rejection: [${dupIds.join(', ')}]`);
                            }
                        }
                        catch (dupErr) {
                            console.error('Error deleting duplicate RECONCILIATION_APPROVAL requests on rejection:', dupErr);
                        }
                    }
                    if (request.request_type === 'ORDER_APPROVAL' &&
                        request.reference_id) {
                        await tx.orders.update({
                            where: { id: request.reference_id },
                            data: {
                                approval_status: 'rejected',
                                status: 'rejected',
                                updatedby: userId,
                                updatedate: new Date(),
                            },
                        });
                        console.log(`Order ${request.reference_id} status updated to REJECTED`);
                    }
                    if (request.request_type === 'ASSET_MOVEMENT_APPROVAL' &&
                        request.reference_id) {
                        await tx.asset_movements.update({
                            where: { id: request.reference_id },
                            data: {
                                approval_status: 'R',
                                updatedby: userId,
                                updatedate: new Date(),
                            },
                        });
                        console.log(`Asset Movement ${request.reference_id} status updated to REJECTED`);
                    }
                    if (request.request_type === 'PROMOTION_MATERIAL_ISSUE' &&
                        request.reference_id) {
                        const rejectedIssue = await tx.promotion_materials_issue.update({
                            where: { id: request.reference_id },
                            data: {
                                approval_status: 'R',
                                updatedby: userId,
                                updatedate: new Date(),
                            },
                        });
                        console.log(`promotonal material issued Updated issue #${rejectedIssue.id} (${rejectedIssue.gin_number}) approval_status to 'R' (REJECTED)`);
                    }
                    if (request.request_type === 'VAN_INVENTORY' &&
                        request.reference_id) {
                        await tx.van_inventory.update({
                            where: { id: request.reference_id },
                            data: {
                                approval_status: 'R',
                                updatedby: userId,
                                updatedate: new Date(),
                            },
                        });
                        console.log(`Van Inventory ${request.reference_id} status updated to REJECTED`);
                    }
                    if (request.request_type === 'SAP_CREDITMEMO_APPROVAL' &&
                        request.reference_id) {
                        await tx.sap_creditmemo_header.update({
                            where: { id: request.reference_id },
                            data: {
                                status: 'R',
                                updatedate: new Date(),
                                updatedby: userId,
                            },
                        });
                        await tx.sap_creditmemo_line.updateMany({
                            where: { header_id: request.reference_id },
                            data: {
                                status: 'R',
                                updatedate: new Date(),
                                updatedby: userId,
                            },
                        });
                        console.log(`SAP Credit Memo ${request.reference_id} status updated to REJECTED`);
                    }
                    if (request.request_type === 'LOCATION_RESET') {
                        const requestImages = await tx.sfa_d_request_images.findMany({
                            where: { request_id: Number(request_id) },
                            select: { image_url: true },
                        });
                        if (requestImages.length > 0) {
                            await Promise.allSettled(requestImages.map(img => (0, blackbaze_1.deleteFile)(img.image_url)));
                            await tx.sfa_d_request_images.deleteMany({
                                where: { request_id: Number(request_id) },
                            });
                        }
                    }
                    return { status: 'rejected', request };
                }
                const nextApprover = await tx.sfa_d_request_approvals.findFirst({
                    where: {
                        request_id: Number(request_id),
                        status: 'P',
                    },
                    orderBy: { sequence: 'asc' },
                    include: {
                        sfa_d_requests_approvals_approver: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                                employee_id: true,
                            },
                        },
                    },
                });
                if (!nextApprover) {
                    await tx.sfa_d_requests.update({
                        where: { id: Number(request_id) },
                        data: {
                            status: 'A',
                            overall_status: 'APPROVED',
                            updatedby: userId,
                            updatedate: new Date(),
                        },
                    });
                    if (request.request_type === 'LOCATION_RESET' &&
                        request.reference_id) {
                        const requestData = JSON.parse(request.request_data || '{}');
                        const updateData = { updatedate: new Date() };
                        if (requestData.latitude !== undefined) {
                            const parsedLat = parseFloat(requestData.latitude);
                            if (isNaN(parsedLat) || parsedLat < -90 || parsedLat > 90) {
                                throw new Error(`Cannot approve location reset: Latitude must be between -90 and 90 (received ${requestData.latitude})`);
                            }
                            updateData.latitude = parsedLat;
                        }
                        if (requestData.longitude !== undefined) {
                            const parsedLng = parseFloat(requestData.longitude);
                            if (isNaN(parsedLng) || parsedLng < -180 || parsedLng > 180) {
                                throw new Error(`Cannot approve location reset: Longitude must be between -180 and 180 (received ${requestData.longitude})`);
                            }
                            updateData.longitude = parsedLng;
                        }
                        await tx.customers.update({
                            where: { id: request.reference_id },
                            data: updateData,
                        });
                        console.log(`Customer ${request.reference_id} location updated successfully`);
                    }
                    if (request.request_type === 'LOCATION_RESET') {
                        const requestImages = await tx.sfa_d_request_images.findMany({
                            where: { request_id: Number(request_id) },
                            select: { image_url: true },
                        });
                        if (requestImages.length > 0) {
                            await Promise.allSettled(requestImages.map(img => (0, blackbaze_1.deleteFile)(img.image_url)));
                            await tx.sfa_d_request_images.deleteMany({
                                where: { request_id: Number(request_id) },
                            });
                        }
                    }
                    if (request.request_type === 'ORDER_APPROVAL' &&
                        request.reference_id) {
                        await tx.orders.update({
                            where: { id: request.reference_id },
                            data: {
                                approval_status: 'A',
                                status: 'confirmed',
                                approved_by: userId,
                                approved_at: new Date(),
                                updatedby: userId,
                                updatedate: new Date(),
                            },
                        });
                    }
                    if (request.request_type === 'RECONCILIATION_APPROVAL' &&
                        request.reference_id) {
                        await tx.reconciliation.update({
                            where: { id: request.reference_id },
                            data: {
                                status: 'A',
                                updatedate: new Date(),
                                updatedby: userId,
                            },
                        });
                        const incomingReconItems = reconciliation_items || items;
                        if (incomingReconItems &&
                            Array.isArray(incomingReconItems) &&
                            incomingReconItems.length > 0) {
                            for (const itemPayload of incomingReconItems) {
                                const itemId = Number(itemPayload.id);
                                if (!itemId)
                                    continue;
                                const parsedActual = itemPayload.actual_qty !== null &&
                                    itemPayload.actual_qty !== '' &&
                                    itemPayload.actual_qty !== undefined
                                    ? Number(itemPayload.actual_qty)
                                    : null;
                                const parsedActualBase = itemPayload.actual_base_qty !== null &&
                                    itemPayload.actual_base_qty !== '' &&
                                    itemPayload.actual_base_qty !== undefined
                                    ? Number(itemPayload.actual_base_qty)
                                    : null;
                                const parsedTax = itemPayload.tax_amount !== null &&
                                    itemPayload.tax_amount !== '' &&
                                    itemPayload.tax_amount !== undefined
                                    ? Number(itemPayload.tax_amount)
                                    : undefined;
                                const record = await tx.reconciliation_items.findUnique({
                                    where: { id: itemId },
                                    include: {
                                        product: {
                                            include: { product_unit_of_measurement: true },
                                        },
                                    },
                                });
                                if (!record)
                                    continue;
                                const conv = Number(record.product?.product_unit_of_measurement
                                    ?.conversion_rate) || 1;
                                const loadQty = Number(record.load_qty) || 0;
                                const loadBaseQty = Number(record.load_base_qty) || 0;
                                const saleQty = Number(record.sale_qty) || 0;
                                const saleBaseQty = Number(record.sale_base_qty) || 0;
                                const freshExpectedQty = loadQty - saleQty;
                                const freshExpectedBaseQty = loadBaseQty - saleBaseQty;
                                const expectedTotalPieces = freshExpectedQty * conv + freshExpectedBaseQty;
                                let variance = null;
                                let variance_base_qty = null;
                                let resAction = 'CLEAN';
                                if (parsedActual !== null || parsedActualBase !== null) {
                                    const actual = parsedActual || 0;
                                    const actualBase = parsedActualBase || 0;
                                    const actualTotalPieces = actual * conv + actualBase;
                                    const variancePieces = Math.round(actualTotalPieces - expectedTotalPieces);
                                    if (variancePieces === 0) {
                                        variance = 0;
                                        variance_base_qty = 0;
                                        resAction = 'CLEAN';
                                    }
                                    else {
                                        const absV = Math.abs(variancePieces);
                                        variance =
                                            Math.floor(absV / conv) * Math.sign(variancePieces);
                                        variance_base_qty =
                                            (absV % conv) * Math.sign(variancePieces);
                                        resAction = 'Post to Default Outlet';
                                    }
                                }
                                const defaultOutletPostingQty = resAction === 'Post to Default Outlet' && variance !== null
                                    ? Math.abs(variance)
                                    : 0;
                                const defaultOutletPostingBaseQty = resAction === 'Post to Default Outlet' &&
                                    variance_base_qty !== null
                                    ? Math.abs(variance_base_qty)
                                    : 0;
                                const unloadAdjustmentQty = resAction === 'Adjust Unload Upward' && variance !== null
                                    ? variance
                                    : 0;
                                const unloadAdjustmentBaseQty = resAction === 'Adjust Unload Upward' &&
                                    variance_base_qty !== null
                                    ? variance_base_qty
                                    : 0;
                                await tx.reconciliation_items.update({
                                    where: { id: itemId },
                                    data: {
                                        actual_qty: parsedActual,
                                        actual_base_qty: parsedActualBase,
                                        expected_qty: freshExpectedQty,
                                        expected_base_qty: freshExpectedBaseQty,
                                        variance,
                                        variance_base_qty,
                                        ...(parsedTax !== undefined && {
                                            tax_amount: parsedTax,
                                        }),
                                        resolution_action: resAction,
                                        default_outlet_posting_qty: defaultOutletPostingQty,
                                        default_outlet_posting_base_qty: defaultOutletPostingBaseQty,
                                        unload_adjustment_qty: unloadAdjustmentQty,
                                        unload_adjustment_base_qty: unloadAdjustmentBaseQty,
                                        updatedate: new Date(),
                                        updatedby: userId,
                                    },
                                });
                            }
                        }
                        // Zero out inventory_stock rows that were sealed during reconciliation (is_unloadAll='Y').
                        // We do this here (on settlement approval) so stock values remain visible until fully signed off.
                        try {
                            const reconForStock = await tx.reconciliation.findUnique({
                                where: { id: request.reference_id },
                                select: { salesman_id: true, depot_id: true },
                            });
                            if (reconForStock?.salesman_id) {
                                const vanLocations = await tx.van_inventory.findMany({
                                    where: {
                                        user_id: reconForStock.salesman_id,
                                        is_active: 'Y',
                                    },
                                    select: { location_id: true },
                                    distinct: ['location_id'],
                                });
                                const locationIds = vanLocations
                                    .map((v) => v.location_id)
                                    .filter(Boolean);
                                if (reconForStock.depot_id &&
                                    !locationIds.includes(reconForStock.depot_id)) {
                                    locationIds.push(reconForStock.depot_id);
                                }
                                if (locationIds.length > 0) {
                                    await tx.inventory_stock.updateMany({
                                        where: {
                                            salesperson_id: reconForStock.salesman_id,
                                            location_id: { in: locationIds },
                                            is_active: 'Y',
                                            is_unloadAll: 'Y',
                                        },
                                        data: {
                                            current_stock: 0,
                                            available_stock: 0,
                                            base_quantity: 0,
                                        },
                                    });
                                    console.log(`[RECONCILIATION_APPROVAL] Zeroed inventory_stock for salesman ${reconForStock.salesman_id} after settlement approval.`);
                                }
                            }
                        }
                        catch (stockZeroErr) {
                            console.error('[RECONCILIATION_APPROVAL] Error zeroing inventory_stock after approval:', stockZeroErr);
                        }
                        if (request.request_data) {
                            try {
                                const reqData = JSON.parse(request.request_data);
                                if (reqData && reqData.van_inventory_id) {
                                    const approvedInventory = await tx.van_inventory.update({
                                        where: {
                                            id: Number(reqData.van_inventory_id),
                                        },
                                        data: {
                                            approval_status: 'A',
                                            updatedby: userId,
                                            updatedate: new Date(),
                                        },
                                    });
                                    const shouldRejectPendingRequests = shouldRejectPendingVanInventories(request.request_data);
                                    if (shouldRejectPendingRequests) {
                                        const olderInventories = await tx.van_inventory.findMany({
                                            where: {
                                                user_id: approvedInventory.user_id,
                                                loading_type: approvedInventory.loading_type,
                                                approval_status: 'P',
                                                id: {
                                                    not: approvedInventory.id,
                                                },
                                            },
                                            select: {
                                                id: true,
                                            },
                                        });
                                        if (olderInventories.length > 0) {
                                            const inventoryIds = olderInventories.map(x => x.id);
                                            await tx.van_inventory.updateMany({
                                                where: {
                                                    id: {
                                                        in: inventoryIds,
                                                    },
                                                },
                                                data: {
                                                    approval_status: 'R',
                                                    is_cancelled: 'Y',
                                                    updatedby: userId,
                                                    updatedate: new Date(),
                                                },
                                            });
                                            const pendingRequests = await tx.sfa_d_requests.findMany({
                                                where: {
                                                    status: 'P',
                                                    OR: [
                                                        {
                                                            request_type: 'VAN_INVENTORY',
                                                            reference_id: { in: inventoryIds },
                                                        },
                                                        {
                                                            request_type: 'RECONCILIATION_APPROVAL',
                                                            request_data: {
                                                                contains: `"van_inventory_id":`,
                                                            },
                                                        },
                                                    ],
                                                },
                                            });
                                            const requestsToReject = pendingRequests.filter(r => {
                                                if (r.request_type === 'VAN_INVENTORY')
                                                    return true;
                                                try {
                                                    const data = JSON.parse(r.request_data || '{}');
                                                    return (data.van_inventory_id &&
                                                        inventoryIds.includes(Number(data.van_inventory_id)));
                                                }
                                                catch {
                                                    return false;
                                                }
                                            });
                                            if (requestsToReject.length > 0) {
                                                const requestIds = requestsToReject.map(r => r.id);
                                                await tx.sfa_d_requests.updateMany({
                                                    where: {
                                                        id: {
                                                            in: requestIds,
                                                        },
                                                    },
                                                    data: {
                                                        status: 'R',
                                                        overall_status: 'REJECTED',
                                                        updatedby: userId,
                                                        updatedate: new Date(),
                                                    },
                                                });
                                                await tx.sfa_d_request_approvals.updateMany({
                                                    where: {
                                                        request_id: {
                                                            in: requestIds,
                                                        },
                                                        status: 'P',
                                                    },
                                                    data: {
                                                        status: 'R',
                                                        remarks: 'Automatically rejected because a newer SAP AR Invoice request was approved.',
                                                        action_at: new Date(),
                                                        updatedby: userId,
                                                        updatedate: new Date(),
                                                    },
                                                });
                                            }
                                        }
                                    }
                                }
                            }
                            catch (e) {
                                console.error('Error in takeActionOnRequest for RECONCILIATION_APPROVAL approval side-effects:', e);
                            }
                        }
                        try {
                            const dupRequests = await tx.sfa_d_requests.findMany({
                                where: {
                                    id: { not: Number(request_id) },
                                    request_type: 'RECONCILIATION_APPROVAL',
                                    status: 'P',
                                    reference_id: request.reference_id,
                                },
                                select: { id: true },
                            });
                            if (dupRequests.length > 0) {
                                const dupIds = dupRequests.map(r => r.id);
                                await tx.sfa_d_request_approvals.deleteMany({
                                    where: { request_id: { in: dupIds } },
                                });
                                await tx.sfa_d_requests.deleteMany({
                                    where: { id: { in: dupIds } },
                                });
                                console.log(`Deleted ${dupIds.length} duplicate RECONCILIATION_APPROVAL request(s) after approval: [${dupIds.join(', ')}]`);
                            }
                        }
                        catch (dupErr) {
                            console.error('Error deleting duplicate RECONCILIATION_APPROVAL requests on approval:', dupErr);
                        }
                    }
                    if (request.request_type === 'RECONCILIATION_APPROVAL' &&
                        request.reference_id) {
                        const reconciliationIdForInvoice = request.reference_id;
                        const userIdForInvoice = userId;
                        setImmediate(async () => {
                            await processDefaultOutletInvoice(reconciliationIdForInvoice, userIdForInvoice);
                        });
                    }
                    if (request.request_type === 'ASSET_MOVEMENT_APPROVAL' &&
                        request.reference_id) {
                        const assetMovement = await tx.asset_movements.findUnique({
                            where: { id: request.reference_id },
                            include: {
                                asset_movement_assets: {
                                    select: { asset_id: true },
                                },
                            },
                        });
                        if (assetMovement) {
                            await tx.asset_movements.update({
                                where: { id: request.reference_id },
                                data: {
                                    approval_status: 'A',
                                    approved_by: userId,
                                    approved_at: new Date(),
                                    updatedby: userId,
                                    updatedate: new Date(),
                                },
                            });
                            const toDirection = assetMovement.to_direction || '';
                            const toDepotId = assetMovement.to_depot_id;
                            const toCustomerId = assetMovement.to_customer_id;
                            const isDisposal = isDisposalMovementOutletToDepot(assetMovement);
                            await tx.asset_master.updateMany({
                                where: {
                                    id: {
                                        in: assetMovement.asset_movement_assets.map((aa) => aa.asset_id),
                                    },
                                },
                                data: {
                                    depot_id: toDepotId || null,
                                    outlet_id: toCustomerId || null,
                                    current_location: `${toDirection} (${toDepotId || toCustomerId})`,
                                    current_status: assetMovement.movement_type?.toLowerCase() === 'disposal'
                                        ? 'Retired'
                                        : toCustomerId
                                            ? 'Installed'
                                            : 'Available',
                                    updatedate: new Date(),
                                    updatedby: userId,
                                },
                            });
                            await tx.coolers.updateMany({
                                where: {
                                    asset_master_id: {
                                        in: assetMovement.asset_movement_assets.map((aa) => aa.asset_id),
                                    },
                                },
                                data: {
                                    status: isDisposal ? 'Removed' : 'Installed',
                                    approval_status: 'A',
                                    ...(!isDisposal && { install_date: new Date() }),
                                    ...(toCustomerId ? { customer_id: toCustomerId } : {}),
                                    asset_movement_id: request.reference_id,
                                    updatedate: new Date(),
                                    updatedby: userId,
                                },
                            });
                            console.log(`Cooler installations updated for asset movement ${request.reference_id}`);
                            if (assetMovement.movement_type?.toLowerCase() ===
                                'maintenance' ||
                                assetMovement.movement_type?.toLowerCase() === 'repair') {
                                try {
                                    await tx.asset_maintenance.createMany({
                                        data: assetMovement.asset_movement_assets.map((aa) => ({
                                            asset_id: aa.asset_id,
                                            maintenance_date: assetMovement.movement_date || new Date(),
                                            issue_reported: assetMovement.notes ||
                                                `${assetMovement.movement_type} movement`,
                                            action_taken: `Asset moved from ${assetMovement.from_direction} to ${toDirection}`,
                                            remarks: `Movement type: ${assetMovement.movement_type}`,
                                            createdby: userId,
                                            createdate: new Date(),
                                            technician_id: assetMovement.performed_by,
                                            log_inst: 1,
                                        })),
                                    });
                                    console.log(`Maintenance records created for approved asset movement: ${request.reference_id}`);
                                }
                                catch (maintenanceError) {
                                    console.error('Error creating maintenance records on approval:', maintenanceError);
                                }
                            }
                            const movementRecordForSync = assetMovement;
                            const userIdForSync = userId;
                            setImmediate(async () => {
                                try {
                                    await (0, maintenanceMovementSync_util_1.syncApprovedMovementWithMaintenance)(prisma_client_1.default, movementRecordForSync, userIdForSync);
                                }
                                catch (syncErr) {
                                    console.error('Error syncing approved movement with maintenance in background:', syncErr);
                                }
                            });
                        }
                    }
                    if (request.request_type === 'VAN_INVENTORY' &&
                        request.reference_id) {
                        const approvedInventory = await tx.van_inventory.update({
                            where: {
                                id: request.reference_id,
                            },
                            data: {
                                approval_status: 'A',
                                updatedby: userId,
                                updatedate: new Date(),
                            },
                        });
                        let shouldRejectPendingRequests = false;
                        if (request.request_data) {
                            try {
                                const requestData = JSON.parse(request.request_data);
                                const items = requestData.items || requestData.van_inventory_items || [];
                                shouldRejectPendingRequests = items.some((item) => String(item.source_system || '').toLowerCase() ===
                                    'sap_arinvoice');
                            }
                            catch (err) {
                                console.error('Error parsing request_data:', err);
                            }
                        }
                        if (shouldRejectPendingRequests) {
                            const olderInventories = await tx.van_inventory.findMany({
                                where: {
                                    user_id: approvedInventory.user_id,
                                    loading_type: approvedInventory.loading_type,
                                    approval_status: 'P',
                                    id: {
                                        not: approvedInventory.id,
                                    },
                                },
                                select: {
                                    id: true,
                                },
                            });
                            if (olderInventories.length > 0) {
                                const inventoryIds = olderInventories.map(x => x.id);
                                // Reject pending inventories
                                await tx.van_inventory.updateMany({
                                    where: {
                                        id: {
                                            in: inventoryIds,
                                        },
                                    },
                                    data: {
                                        approval_status: 'R',
                                        is_cancelled: 'Y',
                                        updatedby: userId,
                                        updatedate: new Date(),
                                    },
                                });
                                await tx.sfa_d_requests.updateMany({
                                    where: {
                                        request_type: 'VAN_INVENTORY',
                                        reference_id: {
                                            in: inventoryIds,
                                        },
                                        status: 'P',
                                    },
                                    data: {
                                        status: 'R',
                                        overall_status: 'REJECTED',
                                        updatedby: userId,
                                        updatedate: new Date(),
                                    },
                                });
                                const requestIds = (await tx.sfa_d_requests.findMany({
                                    where: {
                                        request_type: 'VAN_INVENTORY',
                                        reference_id: {
                                            in: inventoryIds,
                                        },
                                    },
                                    select: {
                                        id: true,
                                    },
                                })).map(r => r.id);
                                if (requestIds.length > 0) {
                                    await tx.sfa_d_request_approvals.updateMany({
                                        where: {
                                            request_id: {
                                                in: requestIds,
                                            },
                                            status: 'P',
                                        },
                                        data: {
                                            status: 'R',
                                            remarks: 'Automatically rejected because a newer SAP AR Invoice request was approved.',
                                            action_at: new Date(),
                                            updatedby: userId,
                                            updatedate: new Date(),
                                        },
                                    });
                                }
                                console.log(`Rejected ${inventoryIds.length} pending VAN_INVENTORY request(s) for SAP AR Invoice`);
                            }
                        }
                    }
                    if (request.request_type === 'PROMOTION_MATERIAL_ISSUE' &&
                        request.reference_id) {
                        try {
                            const updatedIssue = await tx.promotion_materials_issue.update({
                                where: { id: request.reference_id },
                                data: {
                                    approval_status: 'A',
                                    updatedby: userId,
                                    updatedate: new Date(),
                                },
                            });
                            console.log(`promotonal material issued  Updated issue #${updatedIssue.id} approval_status to 'A'`);
                            const approvedIssue = await tx.promotion_materials_issue.findUnique({
                                where: { id: request.reference_id },
                                include: {
                                    items: {
                                        where: { is_active: 'Y' },
                                        include: {
                                            material: true,
                                        },
                                    },
                                },
                            });
                            if (approvedIssue) {
                                console.log(`[PROMOTION_MATERIAL_ISSUE] Processing ${approvedIssue.items.length} item(s) for GIN ${approvedIssue.gin_number}, Outlet ID: ${approvedIssue.outlet_id}`);
                                for (const item of approvedIssue.items) {
                                    if (item.material_id) {
                                        /**
                                         * Insert into dedicated customers_promotional_materials table
                                         */
                                        await tx.customers_promotional_materials.create({
                                            data: {
                                                customer_id: approvedIssue.outlet_id,
                                                material_id: Number(item.material_id),
                                                issue_id: approvedIssue.id,
                                                gin_number: approvedIssue.gin_number,
                                                quantity: item.quantity,
                                                unit_value: item.unit_value,
                                                total_value: item.total_value,
                                                issued_date: approvedIssue.issue_date || new Date(),
                                                status: 'Active',
                                                remarks: approvedIssue.notes ||
                                                    `Issued via GIN: ${approvedIssue.gin_number}`,
                                                is_active: 'Y',
                                                createdby: userId,
                                                createdate: new Date(),
                                            },
                                        });
                                        console.log(`promotonal material issued Created customers_promotional_materials entry for material #${item.material_id}`);
                                    }
                                }
                            }
                        }
                        catch (promoErr) {
                            console.error('promotonal material issued  Error processing approval side-effects:', promoErr);
                        }
                    }
                    if (request.request_type === 'CUSTOMER_CREATION' &&
                        action === 'A') {
                        const requestData = JSON.parse(request.request_data || '{}');
                        const customerData = requestData.customer_data;
                        const customerImages = requestData.customer_images || [];
                        const { platform_type, is_default_for_depot, ...customerDataWithoutPlatform } = customerData;
                        const createdCustomer = await tx.customers.create({
                            data: customerDataWithoutPlatform,
                        });
                        if (is_default_for_depot && createdCustomer.depot_id) {
                            await tx.depots.update({
                                where: { id: createdCustomer.depot_id },
                                data: { default_outlet_id: createdCustomer.id },
                            });
                        }
                        await tx.sfa_d_requests.update({
                            where: { id: request.id },
                            data: { reference_id: createdCustomer.id },
                        });
                        if (customerImages.length > 0) {
                            await tx.customer_image.createMany({
                                data: customerImages.map((img) => ({
                                    ...(typeof img === 'string'
                                        ? {
                                            image_url: img,
                                            is_active: 'Y',
                                            createdby: userId,
                                            createdate: new Date(),
                                            log_inst: 1,
                                        }
                                        : {
                                            is_active: 'Y',
                                            createdby: userId,
                                            createdate: new Date(),
                                            log_inst: 1,
                                            ...img,
                                        }),
                                    customer_id: createdCustomer.id,
                                })),
                            });
                        }
                        console.log(`Customer created successfully: ${createdCustomer.code} (ID: ${createdCustomer.id})`);
                    }
                    if (request.request_type === 'SAP_CREDITMEMO_APPROVAL' &&
                        request.reference_id) {
                        await tx.sap_creditmemo_header.update({
                            where: { id: request.reference_id },
                            data: {
                                status: 'A',
                                updatedate: new Date(),
                                updatedby: userId,
                            },
                        });
                        await tx.sap_creditmemo_line.updateMany({
                            where: { header_id: request.reference_id },
                            data: {
                                status: 'A',
                                updatedate: new Date(),
                                updatedby: userId,
                            },
                        });
                        console.log(`SAP Credit Memo ${request.reference_id} status updated to APPROVED`);
                    }
                    return { status: 'fully_approved', request };
                }
                return { status: 'next_level', request, nextApprover };
            }, {
                maxWait: 600000,
                timeout: 120000,
            });
            let stockProcessingResult = null;
            if (result.status === 'fully_approved' && 'request' in result) {
                if (result.request.request_type === 'VAN_INVENTORY' &&
                    result.request.reference_id) {
                    console.log(`Approved VAN_INVENTORY request detected: requestId=${result.request.id}, referenceId=${result.request.reference_id}`);
                    try {
                        const { vanInventoryController } = await Promise.resolve().then(() => __importStar(require('./vanInventory.controller')));
                        const parsedRequestData = result.request.request_data
                            ? JSON.parse(result.request.request_data)
                            : null;
                        stockProcessingResult =
                            await vanInventoryController.processApprovedVanInventoryStockWithRetry(result.request.reference_id, userId, parsedRequestData, {
                                requestId: result.request.id,
                                path: req.originalUrl || req.path,
                                method: req.method,
                            });
                        if (stockProcessingResult.success) {
                            console.log(`Completed stock processing for approved VAN_INVENTORY request ${result.request.reference_id} in ${stockProcessingResult.attempts} attempt(s)`);
                        }
                        else {
                            console.error(`Stock processing failed for approved VAN_INVENTORY request ${result.request.reference_id} after ${stockProcessingResult.attempts} attempt(s): ${stockProcessingResult.error}`);
                        }
                    }
                    catch (err) {
                        console.error('Unexpected error invoking stock processing for approved VAN_INVENTORY:', err);
                        const msg = err instanceof Error ? err.message : String(err);
                        stockProcessingResult = {
                            success: false,
                            attempts: 1,
                            error: msg,
                        };
                        try {
                            await prisma_client_1.default.error_logs.create({
                                data: {
                                    message: msg.length > 950 ? `${msg.substring(0, 947)}...` : msg,
                                    stack: err instanceof Error ? err.stack || null : null,
                                    path: (req.originalUrl || req.path || '').substring(0, 500),
                                    method: req.method,
                                    body: JSON.stringify({
                                        context: 'VAN_INVENTORY_STOCK_PROCESSING',
                                        van_inventory_id: result.request.reference_id,
                                        request_id: result.request.id,
                                    }),
                                    user_id: Number(userId) || null,
                                },
                            });
                        }
                        catch (logErr) {
                            console.error('Failed to write error_logs entry:', logErr);
                        }
                    }
                }
                if (result.request.request_type === 'RECONCILIATION_APPROVAL' &&
                    result.request.reference_id) {
                    try {
                        const { vanInventoryController } = await Promise.resolve().then(() => __importStar(require('../controllers/vanInventory.controller')));
                        const vanInventoryId = await vanInventoryController.createVanInventoryFromReconciliation(result.request.reference_id, userId);
                        if (vanInventoryId) {
                            const newVan = await prisma_client_1.default.van_inventory.findUnique({
                                where: { id: vanInventoryId },
                            });
                            if (newVan) {
                                const olderInventories = await prisma_client_1.default.van_inventory.findMany({
                                    where: {
                                        user_id: newVan.user_id,
                                        loading_type: newVan.loading_type,
                                        approval_status: 'P',
                                        id: { not: newVan.id },
                                    },
                                    select: { id: true },
                                });
                                if (olderInventories.length > 0) {
                                    const inventoryIds = olderInventories.map(x => x.id);
                                    await prisma_client_1.default.van_inventory.updateMany({
                                        where: { id: { in: inventoryIds } },
                                        data: {
                                            approval_status: 'R',
                                            is_cancelled: 'Y',
                                            updatedby: userId,
                                            updatedate: new Date(),
                                        },
                                    });
                                    await prisma_client_1.default.sfa_d_requests.updateMany({
                                        where: {
                                            request_type: 'VAN_INVENTORY',
                                            reference_id: { in: inventoryIds },
                                            status: 'P',
                                        },
                                        data: {
                                            status: 'R',
                                            overall_status: 'REJECTED',
                                            updatedby: userId,
                                            updatedate: new Date(),
                                        },
                                    });
                                    console.log(`Rejected ${inventoryIds.length} older pending VAN_INVENTORY request(s) for salesman ${newVan.user_id}`);
                                }
                            }
                            await vanInventoryController.processApprovedVanInventoryStock(vanInventoryId, userId, { loading_type: 'U', van_inventory_id: vanInventoryId });
                            console.log(`Completed van inventory creation & stock processing for approved reconciliation ${result.request.reference_id}, van inventory ${vanInventoryId}`);
                        }
                        else {
                            console.log(`Reconciliation ${result.request.reference_id} approved but had no items to unload`);
                        }
                    }
                    catch (err) {
                        console.error('Error creating/processing van inventory from approved reconciliation:', err);
                    }
                }
                if (result.request.request_type === 'SAP_CREDITMEMO_APPROVAL' &&
                    result.request.reference_id) {
                    try {
                        const { sapService } = await Promise.resolve().then(() => __importStar(require('../services/sap.service')));
                        await sapService.commitCreditMemoToReconciliation(Number(result.request.reference_id), userId);
                        console.log(`Completed committing approved SAP Credit Memo ${result.request.reference_id} to reconciliation`);
                    }
                    catch (err) {
                        console.error('Error committing approved SAP Credit Memo to reconciliation:', err);
                    }
                }
                if (result.request.request_type === 'LOCATION_RESET') {
                    try {
                        const requesterEmail = result.request.sfa_d_requests_requester?.email;
                        if (requesterEmail) {
                            const customer = await getCustomerDetails(result.request.reference_id);
                            const requestData = JSON.parse(result.request.request_data || '{}');
                            const template = await (0, emailTemplates_1.generateEmailContent)(templateKeyMap_1.default.locationResetApproved, {
                                requester_name: result.request.sfa_d_requests_requester?.name || 'Employee',
                                customer_name: customer?.name || 'N/A',
                                customer_code: customer?.code || 'N/A',
                                new_latitude: requestData.latitude,
                                new_longitude: requestData.longitude,
                                approver_name: req.user?.name || 'System',
                                approval_date: new Date().toLocaleDateString(),
                                company_name: process.env.COMPANY_NAME || 'SFA System',
                            });
                            await (0, mailer_1.sendEmail)({
                                to: requesterEmail,
                                subject: template.subject,
                                html: template.body,
                                createdby: userId,
                                log_inst: 1,
                            });
                        }
                        else {
                            console.warn('Requester email is missing, skipping location reset approval email');
                        }
                    }
                    catch (emailError) {
                        console.error('Error sending location reset approval email:', emailError);
                    }
                }
                if (result.request.request_type === 'ASSET_MOVEMENT_APPROVAL' &&
                    result.request.reference_id) {
                    try {
                        await (0, approvalWorkflow_helper_1.generateContractOnApproval)(result.request.reference_id);
                    }
                    catch (contractError) {
                        console.error('Error generating contract after approval:', contractError);
                    }
                }
                try {
                    const requesterEmail = result.request.sfa_d_requests_requester?.email;
                    if (requesterEmail) {
                        const template = await (0, emailTemplates_1.generateEmailContent)(templateKeyMap_1.default.requestAccepted, {
                            employee_name: result.request.sfa_d_requests_requester?.name || 'Employee',
                            request_type: formatRequestType(result.request.request_type),
                            company_name: 'SFA System',
                        });
                        console.log('Sending approval email to:', requesterEmail);
                        await (0, mailer_1.sendEmail)({
                            to: requesterEmail,
                            subject: template.subject,
                            html: template.body,
                            createdby: userId,
                            log_inst: 1,
                        });
                    }
                    else {
                        console.warn('Requester email is missing, skipping approval email');
                    }
                }
                catch (emailError) {
                    console.error('Error sending approval email:', emailError);
                }
                if (stockProcessingResult && !stockProcessingResult.success) {
                    return res.status(200).json({
                        message: 'Request approved, but van stock processing failed and requires retry.',
                        stock_processing_status: 'failed',
                        stock_processing_error: stockProcessingResult.error,
                        stock_processing_attempts: stockProcessingResult.attempts,
                        van_inventory_id: result.request.reference_id,
                    });
                }
                return res.status(200).json({
                    message: 'Request approved successfully.',
                    ...(stockProcessingResult
                        ? {
                            stock_processing_status: 'completed',
                            stock_processing_attempts: stockProcessingResult.attempts,
                        }
                        : {}),
                });
            }
            if (result.status === 'rejected' && 'request' in result) {
                if (result.request.request_type === 'LOCATION_RESET') {
                    const customer = await getCustomerDetails(result.request.reference_id);
                    const requestData = JSON.parse(result.request.request_data || '{}');
                    const template = await (0, emailTemplates_1.generateEmailContent)(templateKeyMap_1.default.locationResetRejected, {
                        requester_name: result.request.sfa_d_requests_requester.name,
                        customer_name: customer?.name || 'N/A',
                        customer_code: customer?.code || 'N/A',
                        new_latitude: requestData.latitude,
                        new_longitude: requestData.longitude,
                        approver_name: req.user?.name || 'System',
                        rejection_date: new Date().toLocaleDateString(),
                        rejection_reason: remarks || 'No reason provided',
                        company_name: process.env.COMPANY_NAME || 'SFA System',
                    });
                    await (0, mailer_1.sendEmail)({
                        to: result.request.sfa_d_requests_requester.email,
                        subject: template.subject,
                        html: template.body,
                        createdby: userId,
                        log_inst: 1,
                    });
                }
            }
            if (result.request.request_type === 'CUSTOMER_CREATION') {
                const requestData = JSON.parse(result.request.request_data || '{}');
                const customerData = requestData.customer_data;
                if (action === 'A') {
                    const createdCustomer = await prisma_client_1.default.customers.findFirst({
                        where: { code: customerData.code },
                        select: {
                            id: true,
                            name: true,
                            code: true,
                            email: true,
                            phone_number: true,
                        },
                    });
                    const template = await (0, emailTemplates_1.generateEmailContent)(templateKeyMap_1.default.customerCreationApproved, {
                        requester_name: result.request.sfa_d_requests_requester.name,
                        customer_name: createdCustomer?.name || customerData.name,
                        customer_code: createdCustomer?.code || customerData.code,
                        customer_email: createdCustomer?.email || customerData.email,
                        customer_phone: createdCustomer?.phone_number || customerData.phone_number,
                        platform_type: requestData.platform_type,
                        approver_name: req.user?.name || 'System',
                        approval_date: new Date().toLocaleDateString(),
                        company_name: process.env.COMPANY_NAME || 'SFA System',
                        request_id: result.request.id,
                    });
                    await (0, mailer_1.sendEmail)({
                        to: result.request.sfa_d_requests_requester.email,
                        subject: template.subject,
                        html: template.body,
                        createdby: userId,
                        log_inst: 1,
                    });
                }
                else if (action === 'R') {
                    const template = await (0, emailTemplates_1.generateEmailContent)(templateKeyMap_1.default.customerCreationRejected, {
                        requester_name: result.request.sfa_d_requests_requester.name,
                        customer_name: customerData.name,
                        customer_code: customerData.code,
                        customer_email: customerData.email,
                        customer_phone: customerData.phone_number,
                        platform_type: requestData.platform_type,
                        approver_name: req.user?.name || 'System',
                        rejection_date: new Date().toLocaleDateString(),
                        rejection_reason: remarks || 'Customer creation request rejected',
                        company_name: process.env.COMPANY_NAME || 'SFA System',
                        request_id: result.request.id,
                    });
                    await (0, mailer_1.sendEmail)({
                        to: result.request.sfa_d_requests_requester.email,
                        subject: template.subject,
                        html: template.body,
                        createdby: userId,
                        log_inst: 1,
                    });
                }
            }
            if (result.status === 'rejected' && 'request' in result) {
                const template = await (0, emailTemplates_1.generateEmailContent)(templateKeyMap_1.default.requestRejected, {
                    employee_name: result.request.sfa_d_requests_requester.name,
                    request_type: formatRequestType(result.request.request_type),
                    remarks: remarks || 'No reason provided',
                    company_name: 'SFA System',
                });
                await (0, mailer_1.sendEmail)({
                    to: result.request.sfa_d_requests_requester.email,
                    subject: template.subject,
                    html: template.body,
                    createdby: userId,
                    log_inst: 1,
                });
                return res.status(200).json({
                    message: 'Request rejected successfully',
                });
            }
            if (result.status === 'fully_approved' && 'request' in result) {
                const template = await (0, emailTemplates_1.generateEmailContent)(templateKeyMap_1.default.requestAccepted, {
                    employee_name: result.request.sfa_d_requests_requester.name,
                    request_type: formatRequestType(result.request.request_type),
                    company_name: 'SFA System',
                });
                await (0, mailer_1.sendEmail)({
                    to: result.request.sfa_d_requests_requester.email,
                    subject: template.subject,
                    html: template.body,
                    createdby: userId,
                    log_inst: 1,
                });
                return res.status(200).json({
                    message: 'Request approved successfully.',
                });
            }
            if (result.status === 'next_level' &&
                'request' in result &&
                result.nextApprover) {
                const template = await (0, emailTemplates_1.generateEmailContent)(templateKeyMap_1.default.notifyNextApprover, {
                    approver_name: result.nextApprover.sfa_d_requests_approvals_approver.name,
                    previous_approver: 'Previous Approver',
                    request_type: formatRequestType(result.request.request_type),
                    action: 'approved',
                    company_name: 'SFA System',
                });
                await (0, mailer_1.sendEmail)({
                    to: result.nextApprover.sfa_d_requests_approvals_approver.email,
                    subject: template.subject,
                    html: template.body,
                    createdby: userId,
                    log_inst: 1,
                });
                return res.status(200).json({
                    message: 'Request approved and escalated to next approver',
                });
            }
            res.status(200).json({
                message: 'Action processed successfully',
            });
        }
        catch (error) {
            console.error('Take Action Error:', error);
            if (error.message.includes('Cannot approve')) {
                return res.status(400).json({
                    message: error.message,
                });
            }
            res.status(500).json({
                message: 'Failed to process action',
                error: error.message,
            });
        }
    },
    async getRequestsByUsers(req, res) {
        try {
            const userId = req.user?.id;
            const { page = 1, limit = 10, status, search, request_type } = req.query;
            if (!userId) {
                return res.status(401).json({ message: 'User not authenticated' });
            }
            const pageNum = Math.max(1, parseInt(page, 10) || 1);
            const limitNum = Math.min(Math.max(1, parseInt(limit, 10) || 10), 200);
            const skip = (pageNum - 1) * limitNum;
            const statusParam = typeof status === 'string' && status !== 'all' ? status : undefined;
            const requestTypeParam = typeof request_type === 'string' && request_type !== 'all'
                ? request_type
                : undefined;
            const searchLower = typeof search === 'string' && search.trim()
                ? search.trim().toLowerCase()
                : '';
            const whereClauses = [
                client_1.Prisma.sql `a.approver_id = ${userId}`,
                client_1.Prisma.sql `NOT (a.status = 'P' AND (r.status = 'R' OR UPPER(ISNULL(r.overall_status, '')) = 'REJECTED'))`,
                client_1.Prisma.sql `NOT EXISTS (
          SELECT 1
          FROM sfa_d_request_approvals prev
          WHERE prev.request_id = a.request_id
            AND prev.status <> 'A'
            AND prev.sequence < a.sequence
        )`,
            ];
            if (statusParam) {
                whereClauses.push(client_1.Prisma.sql `a.status = ${statusParam}`);
            }
            if (requestTypeParam) {
                whereClauses.push(client_1.Prisma.sql `r.request_type = ${requestTypeParam}`);
            }
            const eligibleRows = await prisma_client_1.default.$queryRaw(client_1.Prisma.sql `
        SELECT
          a.id AS approval_id,
          a.request_id,
          a.status AS approval_status,
          r.status AS request_status,
          a.createdate
        FROM sfa_d_request_approvals a
        INNER JOIN sfa_d_requests r ON r.id = a.request_id
        WHERE ${client_1.Prisma.join(whereClauses, ' AND ')}
        ORDER BY a.createdate DESC
      `);
            const hydrateApprovals = async (approvalIds) => {
                if (approvalIds.length === 0)
                    return [];
                const rows = await prisma_client_1.default.sfa_d_request_approvals.findMany({
                    where: { id: { in: approvalIds } },
                    include: {
                        sfa_d_requests_approvals_request: {
                            include: {
                                sfa_d_requests_requester: {
                                    select: {
                                        id: true,
                                        name: true,
                                        email: true,
                                        employee_id: true,
                                    },
                                },
                                sfa_d_request_images_sfa_d_request: {
                                    where: { is_active: 'Y' },
                                    select: { id: true, image_url: true, caption: true },
                                },
                            },
                        },
                        sfa_d_requests_approvals_approver: {
                            select: { id: true, name: true, email: true, employee_id: true },
                        },
                    },
                });
                const orderMap = new Map(approvalIds.map((id, idx) => [id, idx]));
                rows.sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));
                const hydrated = [];
                for (const approval of rows) {
                    const request = approval.sfa_d_requests_approvals_request;
                    if (!request)
                        continue;
                    const referenceDetails = await (0, getDetails_1.default)(request.request_type, request.reference_id, request.request_data);
                    hydrated.push({
                        id: request.id,
                        requester_id: request.requester_id,
                        request_type: request.request_type,
                        request_data: request.request_data,
                        status: request.status,
                        reference_id: request.reference_id,
                        overall_status: request.overall_status,
                        createdate: request.createdate,
                        createdby: request.createdby,
                        updatedate: request.updatedate,
                        updatedby: request.updatedby,
                        log_inst: request.log_inst,
                        requester: request.sfa_d_requests_requester,
                        reference_details: referenceDetails,
                        request_images: (0, exports.extractRequestImages)(request),
                        approvals: [
                            {
                                id: approval.id,
                                sequence: approval.sequence,
                                status: approval.status,
                                remarks: approval.remarks,
                                approver: approval.sfa_d_requests_approvals_approver,
                            },
                        ],
                    });
                }
                return hydrated;
            };
            if (!searchLower) {
                let pendingCount = 0;
                let approvedCount = 0;
                let rejectedCount = 0;
                for (const row of eligibleRows) {
                    const effectiveStatus = (row.approval_status ||
                        row.request_status ||
                        '').toUpperCase();
                    if (effectiveStatus === 'P')
                        pendingCount++;
                    else if (effectiveStatus === 'A')
                        approvedCount++;
                    else if (effectiveStatus === 'R')
                        rejectedCount++;
                }
                const total = eligibleRows.length;
                const pageApprovalIds = eligibleRows
                    .slice(skip, skip + limitNum)
                    .map(r => r.approval_id);
                const paginatedData = await hydrateApprovals(pageApprovalIds);
                return res.json({
                    message: 'Requests found successfully',
                    data: paginatedData,
                    pagination: {
                        current_page: pageNum,
                        total_pages: Math.ceil(total / limitNum),
                        total_count: total,
                        has_next: skip + limitNum < total,
                        has_previous: pageNum > 1,
                    },
                    stats: {
                        total_requests: total,
                        pending_requests: pendingCount,
                        approved_requests: approvedCount,
                        rejected_requests: rejectedCount,
                    },
                });
            }
            const allApprovalIds = eligibleRows.map(r => r.approval_id);
            let requests = [];
            for (let i = 0; i < allApprovalIds.length; i += 500) {
                const chunk = allApprovalIds.slice(i, i + 500);
                const chunkHydrated = await hydrateApprovals(chunk);
                requests.push(...chunkHydrated);
            }
            requests = requests.filter(req => req.request_type?.toLowerCase().includes(searchLower) ||
                req.requester?.name?.toLowerCase().includes(searchLower) ||
                req.reference_details?.order_number
                    ?.toLowerCase()
                    .includes(searchLower) ||
                req.reference_details?.customer_name
                    ?.toLowerCase()
                    .includes(searchLower));
            const total = requests.length;
            const paginatedData = requests.slice(skip, skip + limitNum);
            const pendingCount = requests.filter(req => (req.approvals?.[0]?.status || req.status)?.toUpperCase() === 'P').length;
            const approvedCount = requests.filter(req => (req.approvals?.[0]?.status || req.status)?.toUpperCase() === 'A').length;
            const rejectedCount = requests.filter(req => (req.approvals?.[0]?.status || req.status)?.toUpperCase() === 'R').length;
            res.json({
                message: 'Requests found successfully',
                data: paginatedData,
                pagination: {
                    current_page: pageNum,
                    total_pages: Math.ceil(total / limitNum),
                    total_count: total,
                    has_next: skip + limitNum < total,
                    has_previous: pageNum > 1,
                },
                stats: {
                    total_requests: total,
                    pending_requests: pendingCount,
                    approved_requests: approvedCount,
                    rejected_requests: rejectedCount,
                },
            });
        }
        catch (error) {
            console.error('Get Requests By Users Error:', error);
            res.status(500).json({
                message: 'Failed to retrieve requests',
                error: error.message,
            });
        }
    },
    async getRequestByTypeAndReference(req, res) {
        try {
            const { request_type, reference_id } = req.query;
            const request = await prisma_client_1.default.sfa_d_requests.findFirst({
                where: {
                    request_type: request_type,
                    reference_id: Number(reference_id),
                },
                include: {
                    sfa_d_requests_requester: {
                        select: { id: true, name: true, email: true, employee_id: true },
                    },
                    sfa_d_requests_approvals_request: {
                        select: {
                            id: true,
                            sequence: true,
                            status: true,
                            remarks: true,
                            sfa_d_requests_approvals_approver: {
                                select: { id: true, name: true },
                            },
                        },
                        orderBy: { sequence: 'asc' },
                    },
                },
            });
            res.json({
                message: 'Request found successfully',
                data: request ? serializeRequest(request) : null,
            });
        }
        catch (error) {
            console.error('Get Request By Type Error:', error);
            res.status(500).json({
                message: 'Failed to retrieve request',
                error: error.message,
            });
        }
    },
};
//# sourceMappingURL=requests.controller.js.map
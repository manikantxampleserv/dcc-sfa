"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.assetMasterController = void 0;
const paginate_1 = require("../../utils/paginate");
const prisma_client_1 = __importDefault(require("../../configs/prisma.client"));
const blackbaze_1 = require("../../utils/blackbaze");
const permissions_config_1 = require("../../configs/permissions.config");
const assetActivity_util_1 = require("../../utils/assetActivity.util");
const logger_1 = __importDefault(require("../../configs/logger"));
const buildAssetCodePrefix = (name) => {
    const cleaned = name
        .trim()
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(0, 3)
        .toUpperCase();
    return cleaned || 'AST';
};
const generateAssetCode = async (name) => {
    const prefix = buildAssetCodePrefix(name);
    const existingCodes = await prisma_client_1.default.asset_master.findMany({
        where: {
            code: {
                startsWith: `${prefix}-`,
            },
        },
        select: { code: true },
    });
    const codePattern = new RegExp(`^${prefix}-(\\d+)$`, 'i');
    let maxNumber = 0;
    for (const row of existingCodes) {
        const match = row.code?.match(codePattern);
        if (match) {
            const num = parseInt(match[1], 10);
            if (num > maxNumber) {
                maxNumber = num;
            }
        }
    }
    logger_1.default.info(`Assetcode Generating automatic code for name="${name}" prefix="${prefix}" matchingCodes=${existingCodes.length} maxNumber=${maxNumber}`);
    let nextNumber = maxNumber + 1;
    for (let attempt = 0; attempt < 100; attempt++) {
        const candidate = `${prefix}-${nextNumber.toString().padStart(3, '0')}`;
        const existing = await prisma_client_1.default.asset_master.findFirst({
            where: { code: candidate },
            select: { id: true },
        });
        if (!existing) {
            logger_1.default.info(`Assetode Generated unique code "${candidate}" for name="${name}" (attempt ${attempt + 1})`);
            return candidate;
        }
        logger_1.default.warn(`Assetcod Candidate "${candidate}" already exists (id=${existing.id}), retrying (attempt ${attempt + 1}/100)`);
        nextNumber++;
    }
    logger_1.default.error(`AssetCode Exhausted 100 attempts generating unique code for name="${name}" prefix="${prefix}"`);
    throw new Error('Unable to generate unique asset code');
};
const serializeAssetMaster = (asset) => ({
    id: asset.id,
    name: asset.name,
    code: asset.code,
    outlet_id: asset.outlet_id,
    asset_type_id: asset.asset_type_id,
    asset_sub_type_id: asset.asset_sub_type_id,
    installation_date: asset.installation_date ?? null,
    last_scanned_date: asset.last_scanned_date ?? null,
    last_read_by: asset.last_read_by ?? null,
    asset_brand_id: asset.asset_brand_id,
    barcode: asset.barcode,
    nfc_tag: asset.nfc_tag,
    serial_number: asset.serial_number,
    purchase_date: asset.purchase_date ? new Date(asset.purchase_date) : null,
    warranty_expiry: asset.warranty_expiry
        ? new Date(asset.warranty_expiry)
        : null,
    current_location: asset.current_location,
    current_status: asset.current_status,
    assigned_to: asset.assigned_to,
    depot_id: asset.depot_id,
    is_active: asset.is_active,
    createdate: asset.createdate,
    createdby: asset.createdby,
    updatedate: asset.updatedate,
    updatedby: asset.updatedby,
    log_inst: asset.log_inst,
    asset_master_image: asset.asset_master_image || [],
    asset_maintenance_master: asset.asset_maintenance_master || [],
    asset_movement_assets_asset: asset.asset_movement_assets_asset?.map((m) => ({
        id: m.asset_movement_assets_movement?.id,
        movement_type: m.asset_movement_assets_movement?.movement_type,
        movement_date: m.asset_movement_assets_movement?.movement_date,
        from_direction: m.asset_movement_assets_movement?.from_direction,
        to_direction: m.asset_movement_assets_movement?.to_direction,
        notes: m.asset_movement_assets_movement?.notes,
    })) || [],
    asset_master_warranty_claims: asset.asset_master_warranty_claims || [],
    asset_master_asset_types: asset.asset_master_asset_types || null,
    asset_master_asset_sub_types: asset.asset_master_asset_sub_types || null,
    asset_brand: asset.asset_master_brands
        ? {
            id: asset.asset_master_brands.id,
            name: asset.asset_master_brands.name,
            code: asset.asset_master_brands.code,
        }
        : null,
    last_read_user: asset.asset_master_last_read
        ? {
            id: asset.asset_master_last_read.id,
            name: asset.asset_master_last_read.name,
            email: asset.asset_master_last_read.email,
        }
        : null,
    asset_master_depot: asset.asset_master_depot
        ? {
            id: asset.asset_master_depot.id,
            name: asset.asset_master_depot.name,
            code: asset.asset_master_depot.code,
        }
        : null,
    asset_master_outlet: asset.asset_master_outlet
        ? {
            id: asset.asset_master_outlet.id,
            name: asset.asset_master_outlet.name,
            code: asset.asset_master_outlet.code,
        }
        : null,
    inspections: asset.inspections?.map((ins) => ({
        inspected_by: ins.users
            ? { id: ins.users.id, name: ins.users.name, email: ins.users.email }
            : null,
        inspection_date: ins.inspection_date
            ? ins.inspection_date.toISOString()
            : null,
    })) || [],
});
exports.assetMasterController = {
    async createAssetMaster(req, res) {
        try {
            const { name, code, asset_type_id, asset_sub_type_id, barcode, nfc_tag, installation_date, last_scanned_date, last_read_by, serial_number, purchase_date, warranty_expiry, current_location, current_status, assigned_to, asset_brand_id, depot_id, is_active, } = req.body;
            let assetImages = [];
            if (req.body.assetImages) {
                try {
                    assetImages = JSON.parse(req.body.assetImages);
                }
                catch {
                    assetImages = [];
                }
            }
            if (!name || !asset_type_id || !serial_number) {
                return res.status(400).json({
                    message: 'name, asset_type_id and serial_number are required',
                });
            }
            if (barcode) {
                const existingBarcode = await prisma_client_1.default.asset_master.findFirst({
                    where: { barcode: barcode },
                });
                if (existingBarcode) {
                    return res.status(409).json({
                        message: 'Asset with this barcode already exists',
                    });
                }
            }
            if (nfc_tag) {
                const existingNfcTag = await prisma_client_1.default.asset_master.findFirst({
                    where: { nfc_tag: nfc_tag },
                });
                if (existingNfcTag) {
                    return res.status(409).json({
                        message: 'Asset with this NFC tag already exists',
                    });
                }
            }
            let assetCode;
            if (code && code.trim() !== '') {
                assetCode = code.trim();
                const existingAsset = await prisma_client_1.default.asset_master.findFirst({
                    where: { code: assetCode },
                });
                if (existingAsset) {
                    return res.status(400).json({ message: 'Asset code already exists' });
                }
            }
            else {
                try {
                    assetCode = await generateAssetCode(name);
                }
                catch (codeError) {
                    logger_1.default.error(`[AssetCode] Failed automatic code generation for name="${name}": ${codeError?.message || codeError}`);
                    return res
                        .status(500)
                        .json({ message: 'Unable to generate unique asset code' });
                }
            }
            const existingSerial = await prisma_client_1.default.asset_master.findFirst({
                where: {
                    serial_number: serial_number,
                },
            });
            if (existingSerial) {
                return res.status(409).json({
                    message: 'Asset with this serial number already exists',
                });
            }
            const assetData = {
                name,
                code: assetCode,
                installation_date: installation_date
                    ? new Date(installation_date)
                    : null,
                last_scanned_date: last_scanned_date
                    ? new Date(last_scanned_date)
                    : null,
                barcode: barcode || null,
                nfc_tag: nfc_tag || null,
                serial_number,
                purchase_date: purchase_date ? new Date(purchase_date) : null,
                warranty_expiry: warranty_expiry ? new Date(warranty_expiry) : null,
                current_location,
                current_status,
                assigned_to: assigned_to ? String(assigned_to) : null,
                createdate: new Date(),
                createdby: req.user?.id || 1,
                is_active: is_active || 'Y',
                log_inst: 1,
                asset_master_asset_types: {
                    connect: { id: Number(asset_type_id) },
                },
                asset_master_asset_sub_types: asset_sub_type_id
                    ? { connect: { id: Number(asset_sub_type_id) } }
                    : undefined,
                asset_master_brands: asset_brand_id
                    ? { connect: { id: Number(asset_brand_id) } }
                    : undefined,
                asset_master_depot: depot_id
                    ? { connect: { id: Number(depot_id) } }
                    : undefined,
                asset_master_last_read: last_read_by
                    ? { connect: { id: Number(last_read_by) } }
                    : undefined,
            };
            const newAsset = await prisma_client_1.default.asset_master.create({
                data: assetData,
            });
            if (req.files && req.files.length > 0) {
                for (let i = 0; i < req.files.length; i++) {
                    const file = req.files[i];
                    const caption = assetImages[i]?.caption || null;
                    const fileName = `asset-images/${Date.now()}-${file.originalname}`;
                    const imageUrl = await (0, blackbaze_1.uploadFile)(file.buffer, fileName, file.mimetype);
                    await prisma_client_1.default.asset_images.create({
                        data: {
                            asset_id: newAsset.id,
                            image_url: imageUrl,
                            caption,
                            uploaded_by: req.user?.name || 'System',
                            uploaded_at: new Date(),
                            is_active: 'Y',
                            createdate: new Date(),
                            createdby: req.user?.id || 1,
                            log_inst: 1,
                        },
                    });
                }
            }
            if (last_scanned_date) {
                await (0, assetActivity_util_1.logAssetActivity)({
                    assetId: newAsset.id,
                    eventType: 'verification',
                    title: 'Asset Verified / Scanned',
                    description: `Initial scan recorded (${newAsset.serial_number})`,
                    status: 'working',
                    locationName: newAsset.current_location || null,
                    depotId: newAsset.depot_id || null,
                    performedBy: Number(last_read_by) || req.user?.id || 1,
                    sourceTable: 'asset_master',
                    sourceId: newAsset.id,
                });
            }
            const createdAsset = await prisma_client_1.default.asset_master.findUnique({
                where: { id: newAsset.id },
                include: {
                    asset_master_image: true,
                    asset_maintenance_master: true,
                    asset_master_warranty_claims: true,
                    asset_master_asset_types: true,
                    asset_master_asset_sub_types: true,
                    asset_master_brand: true,
                    asset_master_brands: {
                        select: {
                            id: true,
                            name: true,
                            code: true,
                        },
                    },
                    asset_master_last_read: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                        },
                    },
                },
            });
            res.status(201).json({
                message: 'Asset created successfully with images',
                data: serializeAssetMaster(createdAsset),
            });
        }
        catch (error) {
            console.error('Create Asset Error:', error);
            res.status(500).json({ message: error.message });
        }
    },
    async getAllAssetMaster(req, res) {
        try {
            const { page, limit, search, status, current_status, depot_id, exact_depot, zone_id, zones_id, route_id, outlet_id, only_available, asset_type, asset_type_id, } = req.query;
            const pageNum = parseInt(page, 10) || 1;
            const limitNum = parseInt(limit, 10) || 10;
            const searchLower = search ? search.toLowerCase() : '';
            const statusLower = status ? status.toLowerCase() : '';
            const reqUser = req.user;
            let isScopeRestricted = false;
            let depotIds = [];
            if (reqUser && !(0, permissions_config_1.isAdminRole)(reqUser.role)) {
                isScopeRestricted = true;
                const userDepots = await prisma_client_1.default.user_depots.findMany({
                    where: { user_id: reqUser.id, is_active: 'Y' },
                    select: { depot_id: true },
                });
                depotIds = userDepots
                    .map((ud) => ud.depot_id)
                    .filter((id) => id !== null);
                if (reqUser.depot_id && !depotIds.includes(reqUser.depot_id)) {
                    depotIds.push(reqUser.depot_id);
                }
            }
            const andConditions = [];
            if (search) {
                andConditions.push({
                    OR: [
                        { name: { contains: searchLower } },
                        { code: { contains: searchLower } },
                        { serial_number: { contains: searchLower } },
                        { barcode: { contains: searchLower } },
                        { nfc_tag: { contains: searchLower } },
                        { current_location: { contains: searchLower } },
                        { current_status: { contains: searchLower } },
                        { assigned_to: { contains: searchLower } },
                    ],
                });
            }
            const isOnlyAvailable = only_available === 'true' || only_available === true;
            if (statusLower === 'active') {
                andConditions.push({ is_active: 'Y' });
            }
            else if (statusLower === 'inactive') {
                andConditions.push({ is_active: 'N' });
            }
            else if (statusLower === 'available') {
                andConditions.push({ is_active: 'Y', current_status: 'Available' });
            }
            else if (status && statusLower !== 'all') {
                andConditions.push({ current_status: status });
            }
            if (current_status && current_status !== 'all') {
                andConditions.push({ current_status: current_status });
            }
            if (outlet_id)
                andConditions.push({ outlet_id: parseInt(outlet_id, 10) });
            if (isOnlyAvailable)
                andConditions.push({ outlet_id: null });
            if (asset_type_id) {
                andConditions.push({
                    asset_type_id: parseInt(asset_type_id, 10),
                });
            }
            else if (asset_type) {
                const isNumeric = !isNaN(Number(asset_type));
                if (isNumeric) {
                    andConditions.push({
                        asset_type_id: parseInt(asset_type, 10),
                    });
                }
                else {
                    andConditions.push({
                        OR: [
                            { asset_master_asset_types: { name: asset_type } },
                            { asset_master_asset_types: { category: asset_type } },
                        ],
                    });
                }
            }
            if (isScopeRestricted) {
                if (depotIds.length > 0) {
                    if (depot_id) {
                        const parsedDepotId = parseInt(depot_id, 10);
                        if (depotIds.includes(parsedDepotId)) {
                            if (isOnlyAvailable || exact_depot === 'true') {
                                andConditions.push({
                                    depot_id: parsedDepotId,
                                    outlet_id: null,
                                });
                            }
                            else {
                                andConditions.push({
                                    OR: [
                                        { depot_id: parsedDepotId },
                                        { asset_master_outlet: { depot_id: parsedDepotId } },
                                    ],
                                });
                            }
                        }
                        else {
                            andConditions.push({ id: -1 });
                        }
                    }
                    else {
                        andConditions.push({
                            OR: [
                                { depot_id: { in: depotIds } },
                                { asset_master_outlet: { depot_id: { in: depotIds } } },
                            ],
                        });
                    }
                }
                else {
                    andConditions.push({ id: -1 });
                }
            }
            else if (depot_id) {
                const parsedDepotId = parseInt(depot_id, 10);
                if (isOnlyAvailable || exact_depot === 'true') {
                    andConditions.push({
                        depot_id: parsedDepotId,
                        outlet_id: null,
                    });
                }
                else {
                    andConditions.push({
                        OR: [
                            { depot_id: parsedDepotId },
                            { asset_master_outlet: { depot_id: parsedDepotId } },
                        ],
                    });
                }
            }
            const parsedZoneId = zone_id
                ? parseInt(zone_id, 10)
                : zones_id
                    ? parseInt(zones_id, 10)
                    : undefined;
            if (parsedZoneId) {
                andConditions.push({
                    asset_master_outlet: {
                        zones_id: parsedZoneId,
                    },
                });
            }
            if (route_id) {
                const parsedRouteId = parseInt(route_id, 10);
                andConditions.push({
                    asset_master_outlet: {
                        route_id: parsedRouteId,
                    },
                });
            }
            const filters = andConditions.length > 0 ? { AND: andConditions } : {};
            const { data, pagination } = await (0, paginate_1.paginate)({
                model: prisma_client_1.default.asset_master,
                filters,
                page: pageNum,
                limit: limitNum,
                orderBy: { createdate: 'desc' },
                include: {
                    asset_master_image: true,
                    asset_maintenance_master: true,
                    asset_movement_assets_asset: {
                        include: {
                            asset_movement_assets_movement: {
                                select: {
                                    id: true,
                                    movement_type: true,
                                    movement_date: true,
                                    from_direction: true,
                                    to_direction: true,
                                    notes: true,
                                },
                            },
                        },
                    },
                    asset_master_warranty_claims: true,
                    asset_master_asset_types: true,
                    asset_master_asset_sub_types: true,
                    asset_master_brand: true,
                    asset_master_depot: {
                        select: {
                            id: true,
                            name: true,
                            code: true,
                        },
                    },
                    asset_master_outlet: {
                        select: {
                            id: true,
                            name: true,
                            code: true,
                        },
                    },
                    asset_master_brands: {
                        select: {
                            id: true,
                            name: true,
                            code: true,
                        },
                    },
                    asset_master_last_read: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                        },
                    },
                },
            });
            let totalAssets = pagination?.total_count || 0;
            let activeAssets = 0;
            let inactiveAssets = 0;
            let assetsThisMonth = 0;
            try {
                const statsAndConditions = andConditions.filter((c) => !c.is_active);
                const statsFilter = statsAndConditions.length > 0 ? { AND: statsAndConditions } : {};
                totalAssets = await prisma_client_1.default.asset_master.count({
                    where: statsFilter,
                });
                activeAssets = await prisma_client_1.default.asset_master.count({
                    where: {
                        ...statsFilter,
                        is_active: 'Y',
                    },
                });
                inactiveAssets = await prisma_client_1.default.asset_master.count({
                    where: {
                        ...statsFilter,
                        is_active: 'N',
                    },
                });
                const now = new Date();
                const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
                const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                assetsThisMonth = await prisma_client_1.default.asset_master.count({
                    where: {
                        ...statsFilter,
                        createdate: {
                            gte: startOfMonth,
                            lte: endOfMonth,
                        },
                    },
                });
            }
            catch (statsError) {
                console.warn('Asset stats buffer pool warning:', statsError);
            }
            res.success('Assets retrieved successfully', data.map((asset) => serializeAssetMaster(asset)), 200, pagination, {
                total_assets: totalAssets,
                active_assets: activeAssets,
                inactive_assets: inactiveAssets,
                assets_this_month: assetsThisMonth,
            });
        }
        catch (error) {
            console.error('Get Assets Error:', error);
            res.status(500).json({ message: error.message });
        }
    },
    async getAssetMasterById(req, res) {
        try {
            const { id } = req.params;
            const reqUser = req.user;
            let isScopeRestricted = false;
            let depotIds = [];
            if (reqUser && !(0, permissions_config_1.isAdminRole)(reqUser.role)) {
                isScopeRestricted = true;
                const userDepots = await prisma_client_1.default.user_depots.findMany({
                    where: { user_id: reqUser.id },
                    select: { depot_id: true },
                });
                depotIds = userDepots
                    .map((ud) => ud.depot_id)
                    .filter((id) => id !== null);
            }
            const whereClause = { id: Number(id) };
            if (isScopeRestricted) {
                if (depotIds.length > 0) {
                    whereClause.depot_id = { in: depotIds };
                }
                else {
                    whereClause.id = -1;
                }
            }
            const asset = await prisma_client_1.default.asset_master.findFirst({
                where: whereClause,
                include: {
                    asset_master_image: true,
                    asset_maintenance_master: true,
                    asset_movement_assets_asset: {
                        include: {
                            asset_movement_assets_movement: {
                                select: {
                                    id: true,
                                    movement_type: true,
                                    movement_date: true,
                                    from_direction: true,
                                    to_direction: true,
                                    notes: true,
                                },
                            },
                        },
                    },
                    asset_master_warranty_claims: true,
                    asset_master_asset_types: true,
                    asset_master_asset_sub_types: true,
                    asset_master_brand: true,
                    asset_master_brands: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                    asset_master_outlet: {
                        select: {
                            id: true,
                            name: true,
                            code: true,
                        },
                    },
                    asset_master_depot: {
                        select: {
                            id: true,
                            name: true,
                            code: true,
                        },
                    },
                    asset_master_last_read: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                        },
                    },
                },
            });
            if (!asset)
                return res.status(404).json({ message: 'Asset not found' });
            const inspections = await prisma_client_1.default.cooler_inspections.findMany({
                where: { coolers: { asset_master_id: Number(id) } },
                include: {
                    users: { select: { id: true, name: true, email: true } },
                },
            });
            asset.inspections = inspections;
            res.json({
                message: 'Asset fetched successfully',
                data: serializeAssetMaster(asset),
            });
        }
        catch (error) {
            console.error('Get Asset Error:', error);
            res.status(500).json({ message: error.message });
        }
    },
    async updateAssetMaster(req, res) {
        try {
            const { id } = req.params;
            const existingAsset = await prisma_client_1.default.asset_master.findUnique({
                where: { id: Number(id) },
                include: {
                    asset_master_asset_types: true,
                    asset_master_asset_sub_types: true,
                    asset_master_brand: true,
                },
            });
            if (!existingAsset)
                return res.status(404).json({ message: 'Asset not found' });
            if (req.body.barcode &&
                req.body.barcode !== '' &&
                req.body.barcode !== existingAsset.barcode) {
                const existingBarcode = await prisma_client_1.default.asset_master.findFirst({
                    where: { barcode: req.body.barcode },
                });
                if (existingBarcode) {
                    return res
                        .status(409)
                        .json({ message: 'Asset with this barcode already exists' });
                }
            }
            if (req.body.nfc_tag &&
                req.body.nfc_tag !== '' &&
                req.body.nfc_tag !== existingAsset.nfc_tag) {
                const existingNfcTag = await prisma_client_1.default.asset_master.findFirst({
                    where: { nfc_tag: req.body.nfc_tag },
                });
                if (existingNfcTag) {
                    return res
                        .status(409)
                        .json({ message: 'Asset with this NFC tag already exists' });
                }
            }
            const data = {
                name: req.body.name,
                code: req.body.code,
                serial_number: req.body.serial_number,
                barcode: req.body.barcode !== undefined && req.body.barcode !== ''
                    ? req.body.barcode
                    : existingAsset.barcode,
                nfc_tag: req.body.nfc_tag !== undefined && req.body.nfc_tag !== ''
                    ? req.body.nfc_tag
                    : existingAsset.nfc_tag,
                assigned_to: req.body.assigned_to
                    ? String(req.body.assigned_to)
                    : existingAsset.assigned_to,
                purchase_date: req.body.purchase_date
                    ? new Date(req.body.purchase_date)
                    : existingAsset.purchase_date,
                warranty_expiry: req.body.warranty_expiry
                    ? new Date(req.body.warranty_expiry)
                    : existingAsset.warranty_expiry,
                current_location: req.body.current_location,
                current_status: req.body.current_status,
                is_active: req.body.is_active,
                updatedate: new Date(),
                updatedby: req.user?.id,
            };
            if (req.body.asset_type_id !== undefined) {
                data.asset_master_asset_types = {
                    connect: { id: Number(req.body.asset_type_id) },
                };
            }
            if (req.body.asset_sub_type_id !== undefined) {
                data.asset_master_asset_sub_types = req.body.asset_sub_type_id
                    ? { connect: { id: Number(req.body.asset_sub_type_id) } }
                    : { disconnect: true };
            }
            if (req.body.asset_brand_id !== undefined) {
                data.asset_master_brands = req.body.asset_brand_id
                    ? { connect: { id: Number(req.body.asset_brand_id) } }
                    : { disconnect: true };
            }
            if (req.body.depot_id !== undefined) {
                data.asset_master_depot = req.body.depot_id
                    ? { connect: { id: Number(req.body.depot_id) } }
                    : { disconnect: true };
                if (req.body.depot_id) {
                    data.asset_master_outlet = { disconnect: true };
                }
            }
            if (req.body.asset_brand_id) {
                const assetBrandExists = await prisma_client_1.default.asset_brands.findUnique({
                    where: { id: Number(req.body.asset_brand_id) },
                });
                if (!assetBrandExists) {
                    return res.status(400).json({ message: 'Asset brand not found' });
                }
            }
            const asset = await prisma_client_1.default.asset_master.update({
                where: { id: Number(id) },
                data,
                include: {
                    asset_master_image: true,
                    asset_maintenance_master: true,
                    asset_master_warranty_claims: true,
                    asset_master_asset_types: true,
                    asset_master_asset_sub_types: true,
                    asset_master_brand: true,
                    asset_master_brands: {
                        select: {
                            id: true,
                            name: true,
                            code: true,
                        },
                    },
                    asset_master_last_read: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                        },
                    },
                },
            });
            if (req.files && req.files.length > 0) {
                const files = req.files;
                let assetImages = [];
                if (req.body.assetImages) {
                    try {
                        assetImages = JSON.parse(req.body.assetImages);
                    }
                    catch {
                        assetImages = [];
                    }
                }
                const existingImages = await prisma_client_1.default.asset_images.findMany({
                    where: { asset_id: asset.id },
                });
                for (const img of existingImages) {
                    if (img.image_url) {
                        await (0, blackbaze_1.deleteFile)(img.image_url);
                    }
                }
                await prisma_client_1.default.asset_images.deleteMany({
                    where: { asset_id: asset.id },
                });
                for (let i = 0; i < files.length; i++) {
                    const file = files[i];
                    const caption = assetImages[i]?.caption || null;
                    const fileName = `asset-images/${Date.now()}-${file.originalname}`;
                    const imageUrl = await (0, blackbaze_1.uploadFile)(file.buffer, fileName, file.mimetype);
                    await prisma_client_1.default.asset_images.create({
                        data: {
                            asset_id: asset.id,
                            image_url: imageUrl,
                            caption,
                            uploaded_by: req.user?.name || 'Admin',
                            uploaded_at: new Date(),
                            is_active: 'Y',
                            createdate: new Date(),
                            createdby: req.user?.id || 1,
                            log_inst: 1,
                        },
                    });
                }
            }
            const updatedAsset = await prisma_client_1.default.asset_master.findUnique({
                where: { id: Number(id) },
                include: {
                    asset_master_image: true,
                    asset_maintenance_master: true,
                    asset_master_warranty_claims: true,
                    asset_master_asset_types: true,
                    asset_master_asset_sub_types: true,
                    asset_master_brand: true,
                    asset_master_brands: {
                        select: {
                            id: true,
                            name: true,
                            code: true,
                        },
                    },
                },
            });
            res.json({
                message: 'Asset updated successfully',
                data: serializeAssetMaster(updatedAsset),
            });
        }
        catch (error) {
            console.error('Update Asset Error:', error);
            res.status(500).json({ message: error.message });
        }
    },
    async deleteAssetMaster(req, res) {
        try {
            const { id } = req.params;
            const existingAsset = await prisma_client_1.default.asset_master.findUnique({
                where: { id: Number(id) },
            });
            if (!existingAsset)
                return res.status(404).json({ message: 'Asset not found' });
            await prisma_client_1.default.asset_master.delete({ where: { id: Number(id) } });
            res.json({ message: 'Asset deleted successfully' });
        }
        catch (error) {
            console.error('Delete Asset Error:', error);
            res.status(500).json({ message: error.message });
        }
    },
};
//# sourceMappingURL=assetMaster.controller.js.map
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.commissionController = void 0;
const prisma_client_1 = __importDefault(require("../../configs/prisma.client"));
const commissionEngine_service_1 = require("../services/commissionEngine.service");
const parseJson = (raw, fallback) => {
    if (!raw)
        return fallback;
    try {
        return JSON.parse(raw);
    }
    catch {
        return fallback;
    }
};
const serializeSetting = (s) => ({
    id: s.id,
    effective_month: s.effective_month,
    status: s.status,
    floor_pct: Number(s.floor_pct),
    cap_pct: Number(s.cap_pct),
    max_payout_pct: Number(s.max_payout_pct),
    def_outlet_cap_mode: s.def_outlet_cap_mode,
    def_outlet_cap_pct: Number(s.def_outlet_cap_pct),
    recon_excl_mode: s.recon_excl_mode,
    campaign_overlap_mode: s.campaign_overlap_mode,
    rates: parseJson(s.rates_json, {}),
    role_weights: parseJson(s.role_weights_json, {}),
    season: parseJson(s.season_json, {}),
    notes: s.notes,
    approved_by: s.approved_by,
    approved_at: s.approved_at,
    createdate: s.createdate,
});
const serializeCampaign = (c) => ({
    id: c.id,
    name: c.name,
    effective_month: c.effective_month,
    end_month: c.end_month,
    status: c.status,
    target_groups: c.target_groups,
    scope_where: c.scope_where,
    min_achievement: Number(c.min_achievement),
    multiplier: Number(c.multiplier),
    scope_type: c.scope_type,
    applies_to_supervisor: Boolean(c.applies_to_supervisor),
    notes: c.notes,
    createdate: c.createdate,
});
const getRunDataOrCalculate = async (month) => {
    const existingRun = await prisma_client_1.default.commission_runs.findUnique({
        where: { month },
    });
    if (existingRun) {
        return {
            run: {
                id: existingRun.id,
                month: existingRun.month,
                status: existingRun.status,
                calculated_at: existingRun.calculated_at,
                approved_at: existingRun.approved_at,
                approved_by: existingRun.approved_by,
            },
            config: parseJson(existingRun.config_json, {}),
            result: parseJson(existingRun.result_json, null),
        };
    }
    return null;
};
exports.commissionController = {
    async getSettings(_req, res) {
        try {
            const [settings, targetGroups, roles] = await Promise.all([
                prisma_client_1.default.commission_settings.findMany({
                    where: { is_active: 'Y' },
                    orderBy: [{ effective_month: 'desc' }, { id: 'desc' }],
                }),
                prisma_client_1.default.product_target_group.findMany({
                    where: { is_active: 'Y' },
                    select: { id: true, name: true, code: true },
                    orderBy: { name: 'asc' },
                }),
                prisma_client_1.default.roles.findMany({
                    where: { is_active: 'Y' },
                    select: { id: true, name: true },
                    orderBy: { name: 'asc' },
                }),
            ]);
            return res.json({
                success: true,
                data: {
                    settings: settings.map(serializeSetting),
                    targetGroups,
                    roles,
                },
            });
        }
        catch (error) {
            console.error('getSettings error:', error);
            return res.status(500).json({ success: false, message: error.message });
        }
    },
    async createSetting(req, res) {
        try {
            const b = req.body;
            const created = await prisma_client_1.default.commission_settings.create({
                data: {
                    effective_month: String(b.effective_month || new Date().toISOString().slice(0, 7)),
                    status: b.status === 'Approved' ? 'Approved' : 'Draft',
                    floor_pct: Number(b.floor_pct ?? 0.5),
                    cap_pct: Number(b.cap_pct ?? 1.2),
                    max_payout_pct: Number(b.max_payout_pct ?? 1.2),
                    def_outlet_cap_mode: b.def_outlet_cap_mode || 'Show only',
                    def_outlet_cap_pct: Number(b.def_outlet_cap_pct ?? 0.3),
                    recon_excl_mode: b.recon_excl_mode || 'On',
                    campaign_overlap_mode: b.campaign_overlap_mode || 'Multiply',
                    rates_json: JSON.stringify(b.rates || {}),
                    role_weights_json: JSON.stringify(b.role_weights || {}),
                    season_json: b.season ? JSON.stringify(b.season) : null,
                    notes: b.notes || null,
                    approved_by: b.status === 'Approved' ? req.user?.id || 1 : null,
                    approved_at: b.status === 'Approved' ? new Date() : null,
                    is_active: 'Y',
                    createdby: req.user?.id || 1,
                },
            });
            return res.status(201).json({
                success: true,
                message: 'Commission setting created successfully',
                data: serializeSetting(created),
            });
        }
        catch (error) {
            console.error('createSetting error:', error);
            return res.status(500).json({ success: false, message: error.message });
        }
    },
    async updateSetting(req, res) {
        try {
            const id = Number(req.params.id);
            const existing = await prisma_client_1.default.commission_settings.findUnique({
                where: { id },
            });
            if (!existing || existing.is_active !== 'Y') {
                return res
                    .status(404)
                    .json({ success: false, message: 'Setting not found' });
            }
            const b = req.body;
            const nextStatus = b.status === 'Approved' ? 'Approved' : b.status || existing.status;
            const updated = await prisma_client_1.default.commission_settings.update({
                where: { id },
                data: {
                    effective_month: b.effective_month ?? existing.effective_month,
                    status: nextStatus,
                    floor_pct: b.floor_pct !== undefined
                        ? Number(b.floor_pct)
                        : existing.floor_pct,
                    cap_pct: b.cap_pct !== undefined ? Number(b.cap_pct) : existing.cap_pct,
                    max_payout_pct: b.max_payout_pct !== undefined
                        ? Number(b.max_payout_pct)
                        : existing.max_payout_pct,
                    def_outlet_cap_mode: b.def_outlet_cap_mode ?? existing.def_outlet_cap_mode,
                    def_outlet_cap_pct: b.def_outlet_cap_pct !== undefined
                        ? Number(b.def_outlet_cap_pct)
                        : existing.def_outlet_cap_pct,
                    recon_excl_mode: b.recon_excl_mode ?? existing.recon_excl_mode,
                    campaign_overlap_mode: b.campaign_overlap_mode ?? existing.campaign_overlap_mode,
                    rates_json: b.rates !== undefined
                        ? JSON.stringify(b.rates)
                        : existing.rates_json,
                    role_weights_json: b.role_weights !== undefined
                        ? JSON.stringify(b.role_weights)
                        : existing.role_weights_json,
                    season_json: b.season !== undefined
                        ? JSON.stringify(b.season)
                        : existing.season_json,
                    notes: b.notes !== undefined ? b.notes : existing.notes,
                    approved_by: nextStatus === 'Approved' && existing.status !== 'Approved'
                        ? req.user?.id || 1
                        : existing.approved_by,
                    approved_at: nextStatus === 'Approved' && existing.status !== 'Approved'
                        ? new Date()
                        : existing.approved_at,
                    updatedate: new Date(),
                    updatedby: req.user?.id || 1,
                },
            });
            return res.json({
                success: true,
                message: 'Commission setting updated successfully',
                data: serializeSetting(updated),
            });
        }
        catch (error) {
            console.error('updateSetting error:', error);
            return res.status(500).json({ success: false, message: error.message });
        }
    },
    async deleteSetting(req, res) {
        try {
            const id = Number(req.params.id);
            const existing = await prisma_client_1.default.commission_settings.findUnique({
                where: { id },
            });
            if (!existing) {
                return res
                    .status(404)
                    .json({ success: false, message: 'Setting not found' });
            }
            if (existing.status === 'Approved') {
                return res.status(400).json({
                    success: false,
                    message: 'Approved settings cannot be deleted',
                });
            }
            await prisma_client_1.default.commission_settings.update({
                where: { id },
                data: {
                    is_active: 'N',
                    updatedate: new Date(),
                    updatedby: req.user?.id || 1,
                },
            });
            return res.json({
                success: true,
                message: 'Commission setting deleted successfully',
            });
        }
        catch (error) {
            console.error('deleteSetting error:', error);
            return res.status(500).json({ success: false, message: error.message });
        }
    },
    async getCampaigns(_req, res) {
        try {
            const [campaigns, targetGroups, zones, routes] = await Promise.all([
                prisma_client_1.default.commission_campaigns.findMany({
                    where: { is_active: 'Y' },
                    orderBy: [{ effective_month: 'desc' }, { id: 'desc' }],
                }),
                prisma_client_1.default.product_target_group.findMany({
                    where: { is_active: 'Y' },
                    select: { id: true, name: true, code: true },
                    orderBy: { name: 'asc' },
                }),
                prisma_client_1.default.zones.findMany({
                    where: { is_active: 'Y' },
                    select: { id: true, name: true, code: true },
                    orderBy: { name: 'asc' },
                }),
                prisma_client_1.default.routes.findMany({
                    where: { is_active: 'Y' },
                    select: { id: true, code: true, name: true },
                    orderBy: { code: 'asc' },
                }),
            ]);
            return res.json({
                success: true,
                data: {
                    campaigns: campaigns.map(serializeCampaign),
                    targetGroups,
                    zones,
                    routes,
                },
            });
        }
        catch (error) {
            console.error('getCampaigns error:', error);
            return res.status(500).json({ success: false, message: error.message });
        }
    },
    async createCampaign(req, res) {
        try {
            const b = req.body;
            const created = await prisma_client_1.default.commission_campaigns.create({
                data: {
                    name: b.name || 'Untitled Campaign',
                    effective_month: b.effective_month || new Date().toISOString().slice(0, 7),
                    end_month: b.end_month || null,
                    status: b.status === 'Approved' ? 'Approved' : 'Draft',
                    target_groups: b.target_groups || 'All',
                    scope_where: b.scope_where || 'All',
                    min_achievement: Number(b.min_achievement ?? 1),
                    multiplier: Number(b.multiplier ?? 1.25),
                    scope_type: b.scope_type === 'route' ? 'route' : 'line',
                    applies_to_supervisor: b.applies_to_supervisor !== undefined
                        ? Boolean(b.applies_to_supervisor)
                        : true,
                    notes: b.notes || null,
                    is_active: 'Y',
                    createdby: req.user?.id || 1,
                },
            });
            return res.status(201).json({
                success: true,
                message: 'Campaign created successfully',
                data: serializeCampaign(created),
            });
        }
        catch (error) {
            console.error('createCampaign error:', error);
            return res.status(500).json({ success: false, message: error.message });
        }
    },
    async updateCampaign(req, res) {
        try {
            const id = Number(req.params.id);
            const existing = await prisma_client_1.default.commission_campaigns.findUnique({
                where: { id },
            });
            if (!existing || existing.is_active !== 'Y') {
                return res
                    .status(404)
                    .json({ success: false, message: 'Campaign not found' });
            }
            const b = req.body;
            const updated = await prisma_client_1.default.commission_campaigns.update({
                where: { id },
                data: {
                    name: b.name ?? existing.name,
                    effective_month: b.effective_month ?? existing.effective_month,
                    end_month: b.end_month !== undefined ? b.end_month : existing.end_month,
                    status: b.status ?? existing.status,
                    target_groups: b.target_groups ?? existing.target_groups,
                    scope_where: b.scope_where ?? existing.scope_where,
                    min_achievement: b.min_achievement !== undefined
                        ? Number(b.min_achievement)
                        : existing.min_achievement,
                    multiplier: b.multiplier !== undefined
                        ? Number(b.multiplier)
                        : existing.multiplier,
                    scope_type: b.scope_type ?? existing.scope_type,
                    applies_to_supervisor: b.applies_to_supervisor !== undefined
                        ? Boolean(b.applies_to_supervisor)
                        : existing.applies_to_supervisor,
                    notes: b.notes !== undefined ? b.notes : existing.notes,
                    updatedate: new Date(),
                    updatedby: req.user?.id || 1,
                },
            });
            return res.json({
                success: true,
                message: 'Campaign updated successfully',
                data: serializeCampaign(updated),
            });
        }
        catch (error) {
            console.error('updateCampaign error:', error);
            return res.status(500).json({ success: false, message: error.message });
        }
    },
    async deleteCampaign(req, res) {
        try {
            const id = Number(req.params.id);
            await prisma_client_1.default.commission_campaigns.update({
                where: { id },
                data: {
                    is_active: 'N',
                    updatedate: new Date(),
                    updatedby: req.user?.id || 1,
                },
            });
            return res.json({
                success: true,
                message: 'Campaign deleted successfully',
            });
        }
        catch (error) {
            console.error('deleteCampaign error:', error);
            return res.status(500).json({ success: false, message: error.message });
        }
    },
    async getOrgOverview(_req, res) {
        try {
            const [zones, users, latestSetting] = await Promise.all([
                prisma_client_1.default.zones.findMany({
                    where: { is_active: 'Y' },
                    include: {
                        zone_supervisor: {
                            select: { id: true, name: true, employee_id: true, email: true },
                        },
                        zone_depots: { select: { id: true, name: true } },
                        route_zones: {
                            where: { is_active: 'Y' },
                            select: { id: true, code: true, name: true },
                        },
                    },
                    orderBy: { name: 'asc' },
                }),
                prisma_client_1.default.users.findMany({
                    where: {
                        is_active: 'Y',
                        user_role: {
                            name: { contains: 'salesman' },
                        },
                    },
                    select: {
                        id: true,
                        name: true,
                        employee_id: true,
                        email: true,
                        user_role: { select: { id: true, name: true } },
                        user_depot: { select: { id: true, name: true } },
                        users_depots_users: {
                            where: { is_active: 'Y' },
                            select: {
                                user_depots_depot_id: { select: { id: true, name: true } },
                            },
                        },
                    },
                    orderBy: { name: 'asc' },
                }),
                prisma_client_1.default.commission_settings.findFirst({
                    where: { is_active: 'Y', status: 'Approved' },
                    orderBy: [{ effective_month: 'desc' }, { id: 'desc' }],
                }),
            ]);
            const roleWeights = parseJson(latestSetting?.role_weights_json, {
                Salesman: 1,
                'Container Salesman': 1,
                'Salesman Cum Driver': 1.1,
                Supervisor: 0.25,
            });
            return res.json({
                success: true,
                data: {
                    zones: zones.map(z => ({
                        id: z.id,
                        name: z.name,
                        code: z.code,
                        depot: z.zone_depots?.name || 'Unassigned',
                        supervisor: z.zone_supervisor
                            ? {
                                id: z.zone_supervisor.id,
                                name: z.zone_supervisor.name,
                                code: z.zone_supervisor.employee_id ||
                                    `SUP-${z.zone_supervisor.id}`,
                            }
                            : null,
                        routesCount: z.route_zones.length,
                        routes: z.route_zones.map(r => r.code),
                    })),
                    users: users.map(u => {
                        const assignedDepotNames = Array.from(new Set([
                            u.user_depot?.name,
                            ...(u.users_depots_users || []).map((ud) => ud.user_depots_depot_id?.name),
                        ].filter(Boolean)));
                        return {
                            id: u.id,
                            name: u.name,
                            code: u.employee_id || `USR-${u.id}`,
                            role: u.user_role?.name || 'Salesman',
                            depot: assignedDepotNames.length > 0
                                ? assignedDepotNames.join(', ')
                                : 'Unassigned',
                            weight: roleWeights[u.user_role?.name || 'Salesman'] ?? 1,
                        };
                    }),
                    roleWeights,
                },
            });
        }
        catch (error) {
            console.error('getOrgOverview error:', error);
            return res.status(500).json({ success: false, message: error.message });
        }
    },
    async getRouteTargets(req, res) {
        try {
            const month = String(req.query.month || new Date().toISOString().slice(0, 7));
            const [routes, targetGroups, targets] = await Promise.all([
                prisma_client_1.default.routes.findMany({
                    where: { is_active: 'Y' },
                    include: {
                        route_zones: { select: { id: true, name: true } },
                        route_depots: { select: { id: true, name: true } },
                    },
                    orderBy: { code: 'asc' },
                }),
                prisma_client_1.default.product_target_group.findMany({
                    where: { is_active: 'Y' },
                    select: { id: true, name: true, code: true },
                    orderBy: { name: 'asc' },
                }),
                prisma_client_1.default.commission_route_targets.findMany({
                    where: { month, is_active: 'Y' },
                }),
            ]);
            return res.json({
                success: true,
                data: {
                    month,
                    routes: routes.map(r => ({
                        id: r.id,
                        code: r.code,
                        name: r.name,
                        zone: r.route_zones?.name || 'Unassigned',
                        depot: r.route_depots?.name || 'Unassigned',
                    })),
                    targetGroups,
                    targets: targets.map(t => ({
                        id: t.id,
                        route_id: t.route_id,
                        product_target_group_id: t.product_target_group_id,
                        target_qty: Number(t.target_qty),
                    })),
                },
            });
        }
        catch (error) {
            console.error('getRouteTargets error:', error);
            return res.status(500).json({ success: false, message: error.message });
        }
    },
    async upsertRouteTargets(req, res) {
        try {
            const month = String(req.body.month || new Date().toISOString().slice(0, 7));
            const entries = req.body.targets || [];
            if (!Array.isArray(entries) || entries.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'No target rows provided',
                });
            }
            const [routes, targetGroups] = await Promise.all([
                prisma_client_1.default.routes.findMany({
                    where: { is_active: 'Y' },
                    select: { id: true, code: true },
                }),
                prisma_client_1.default.product_target_group.findMany({
                    where: { is_active: 'Y' },
                    select: { id: true, name: true, code: true },
                }),
            ]);
            const routeByCode = new Map(routes.map(r => [r.code.trim().toLowerCase(), r.id]));
            const tgByName = new Map(targetGroups.map(tg => [tg.name.trim().toLowerCase(), tg.id]));
            const tgByCode = new Map(targetGroups.map(tg => [tg.code.trim().toLowerCase(), tg.id]));
            const userId = req.user?.id || 1;
            let savedCount = 0;
            await prisma_client_1.default.$transaction(async (tx) => {
                for (const item of entries) {
                    const routeId = item.route_id ||
                        (item.route_code
                            ? routeByCode.get(item.route_code.trim().toLowerCase())
                            : undefined);
                    const tgId = item.product_target_group_id ||
                        (item.target_group_name
                            ? tgByName.get(item.target_group_name.trim().toLowerCase()) ||
                                tgByCode.get(item.target_group_name.trim().toLowerCase())
                            : undefined);
                    if (!routeId || !tgId)
                        continue;
                    const qty = Math.max(0, Number(item.target_qty || 0));
                    await tx.commission_route_targets.upsert({
                        where: {
                            month_route_id_product_target_group_id: {
                                month,
                                route_id: routeId,
                                product_target_group_id: tgId,
                            },
                        },
                        update: {
                            target_qty: qty,
                            is_active: 'Y',
                            updatedate: new Date(),
                            updatedby: userId,
                        },
                        create: {
                            month,
                            route_id: routeId,
                            product_target_group_id: tgId,
                            target_qty: qty,
                            is_active: 'Y',
                            createdby: userId,
                        },
                    });
                    savedCount++;
                }
            });
            return res.json({
                success: true,
                message: `Saved ${savedCount} route target entries for ${month}`,
                savedCount,
            });
        }
        catch (error) {
            console.error('upsertRouteTargets error:', error);
            return res.status(500).json({ success: false, message: error.message });
        }
    },
    async getRuns(_req, res) {
        try {
            const runs = await prisma_client_1.default.commission_runs.findMany({
                where: { is_active: 'Y' },
                orderBy: { month: 'desc' },
            });
            return res.json({
                success: true,
                data: runs.map(r => {
                    const parsed = parseJson(r.result_json, {});
                    return {
                        id: r.id,
                        month: r.month,
                        status: r.status,
                        calculated_at: r.calculated_at,
                        approved_at: r.approved_at,
                        tot: parsed?.tot || null,
                    };
                }),
            });
        }
        catch (error) {
            console.error('getRuns error:', error);
            return res.status(500).json({ success: false, message: error.message });
        }
    },
    async getRunByMonth(req, res) {
        try {
            const month = String(req.query.month || new Date().toISOString().slice(0, 7));
            const data = await getRunDataOrCalculate(month);
            if (!data) {
                return res.json({
                    success: true,
                    data: null,
                });
            }
            const includeLines = req.query.includeLines === 'true';
            const result = { ...data.result };
            if (!includeLines) {
                delete result.invoiceLines;
            }
            return res.json({
                success: true,
                data: {
                    ...data,
                    result,
                },
            });
        }
        catch (error) {
            console.error('getRunByMonth error:', error);
            return res.status(500).json({ success: false, message: error.message });
        }
    },
    async calculateRun(req, res) {
        try {
            const month = String(req.body.month || new Date().toISOString().slice(0, 7));
            const existing = await prisma_client_1.default.commission_runs.findUnique({
                where: { month },
            });
            if (existing && existing.status === 'Approved') {
                return res.status(400).json({
                    success: false,
                    message: `Commission run for ${month} is already Approved and locked.`,
                });
            }
            const { cfg, result } = await (0, commissionEngine_service_1.calculateCommissionForMonth)(month);
            const userId = req.user?.id || 1;
            const saved = await prisma_client_1.default.commission_runs.upsert({
                where: { month },
                update: {
                    status: 'Draft',
                    config_json: JSON.stringify(cfg),
                    result_json: JSON.stringify(result),
                    calculated_by: userId,
                    calculated_at: new Date(),
                    updatedate: new Date(),
                    updatedby: userId,
                },
                create: {
                    month,
                    status: 'Draft',
                    config_json: JSON.stringify(cfg),
                    result_json: JSON.stringify(result),
                    calculated_by: userId,
                    calculated_at: new Date(),
                    is_active: 'Y',
                    createdby: userId,
                },
            });
            return res.json({
                success: true,
                message: `Commission run calculated for ${month}`,
                data: {
                    run: {
                        id: saved.id,
                        month: saved.month,
                        status: saved.status,
                        calculated_at: saved.calculated_at,
                        approved_at: saved.approved_at,
                    },
                    config: cfg,
                    result,
                },
            });
        }
        catch (error) {
            console.error('calculateRun error:', error);
            return res.status(500).json({ success: false, message: error.message });
        }
    },
    async approveRun(req, res) {
        try {
            const month = String(req.body.month || new Date().toISOString().slice(0, 7));
            const existing = await prisma_client_1.default.commission_runs.findUnique({
                where: { month },
            });
            if (!existing) {
                return res.status(404).json({
                    success: false,
                    message: `No calculated commission run found for ${month}`,
                });
            }
            const userId = req.user?.id || 1;
            const updated = await prisma_client_1.default.commission_runs.update({
                where: { month },
                data: {
                    status: 'Approved',
                    approved_by: userId,
                    approved_at: new Date(),
                    updatedate: new Date(),
                    updatedby: userId,
                },
            });
            return res.json({
                success: true,
                message: `Commission run for ${month} approved successfully`,
                data: {
                    id: updated.id,
                    month: updated.month,
                    status: updated.status,
                    approved_at: updated.approved_at,
                },
            });
        }
        catch (error) {
            console.error('approveRun error:', error);
            return res.status(500).json({ success: false, message: error.message });
        }
    },
    async getRoutePerformanceReport(req, res) {
        try {
            const month = String(req.query.month || new Date().toISOString().slice(0, 7));
            const data = await getRunDataOrCalculate(month);
            if (!data) {
                return res.json({ success: true, data: null });
            }
            const { zone, tg, q, search } = req.query;
            let rows = data.result?.rp || [];
            if (zone)
                rows = rows.filter(r => r.zone === zone);
            if (tg)
                rows = rows.filter(r => r.tg === tg);
            if (q)
                rows = rows.filter(r => r.q === q);
            if (search) {
                const s = search.toLowerCase();
                rows = rows.filter(r => r.route?.toLowerCase().includes(s) ||
                    r.zone?.toLowerCase().includes(s) ||
                    r.tg?.toLowerCase().includes(s));
            }
            return res.json({
                success: true,
                data: {
                    run: data.run,
                    rows,
                    tot: data.result?.tot,
                },
            });
        }
        catch (error) {
            console.error('getRoutePerformanceReport error:', error);
            return res.status(500).json({ success: false, message: error.message });
        }
    },
    async getSalesmanPayoutReport(req, res) {
        try {
            const month = String(req.query.month || new Date().toISOString().slice(0, 7));
            const data = await getRunDataOrCalculate(month);
            if (!data) {
                return res.json({ success: true, data: null });
            }
            const { role, search } = req.query;
            let rows = data.result?.sp || [];
            if (role)
                rows = rows.filter(r => r.role === role);
            if (search) {
                const s = search.toLowerCase();
                rows = rows.filter(r => r.name?.toLowerCase().includes(s) ||
                    r.code?.toLowerCase().includes(s));
            }
            return res.json({
                success: true,
                data: {
                    run: data.run,
                    rows,
                    ap: data.result?.ap || [],
                    tot: data.result?.tot,
                    controls: data.config?.controls,
                },
            });
        }
        catch (error) {
            console.error('getSalesmanPayoutReport error:', error);
            return res.status(500).json({ success: false, message: error.message });
        }
    },
    async getSupervisorCommissionReport(req, res) {
        try {
            const month = String(req.query.month || new Date().toISOString().slice(0, 7));
            const data = await getRunDataOrCalculate(month);
            if (!data) {
                return res.json({ success: true, data: null });
            }
            const { search } = req.query;
            let rows = data.result?.sups || [];
            if (search) {
                const s = search.toLowerCase();
                rows = rows.filter(r => r.name?.toLowerCase().includes(s) ||
                    r.code?.toLowerCase().includes(s) ||
                    (r.zones || []).some((z) => z.toLowerCase().includes(s)));
            }
            return res.json({
                success: true,
                data: {
                    run: data.run,
                    rows,
                    rp: data.result?.rp || [],
                    tot: data.result?.tot,
                },
            });
        }
        catch (error) {
            console.error('getSupervisorCommissionReport error:', error);
            return res.status(500).json({ success: false, message: error.message });
        }
    },
    async getCommissionSummaryReport(req, res) {
        try {
            const month = String(req.query.month || new Date().toISOString().slice(0, 7));
            const data = await getRunDataOrCalculate(month);
            if (!data) {
                return res.json({ success: true, data: null });
            }
            return res.json({
                success: true,
                data: {
                    run: data.run,
                    config: data.config,
                    tot: data.result?.tot,
                    checks: data.result?.checks || [],
                    rp: data.result?.rp || [],
                    sp: data.result?.sp || [],
                    sups: data.result?.sups || [],
                },
            });
        }
        catch (error) {
            console.error('getCommissionSummaryReport error:', error);
            return res.status(500).json({ success: false, message: error.message });
        }
    },
};
//# sourceMappingURL=commission.controller.js.map
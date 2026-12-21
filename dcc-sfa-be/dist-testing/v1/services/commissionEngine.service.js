"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveCommissionConfig = resolveCommissionConfig;
exports.calculateCommissionForMonth = calculateCommissionForMonth;
const prisma_client_1 = __importDefault(require("../../configs/prisma.client"));
const DEFAULT_ROLE_WEIGHTS = {
    Salesman: 1,
    'Container Salesman': 1,
    'Salesman Cum Driver': 1.1,
    Supervisor: 0.25,
};
function safeJsonParse(raw, fallback) {
    if (!raw)
        return fallback;
    try {
        return JSON.parse(raw);
    }
    catch {
        return fallback;
    }
}
function listMatch(list, ...vals) {
    if (!list || list.trim() === '' || list.trim().toLowerCase() === 'all') {
        return true;
    }
    const arr = list
        .split(',')
        .map(s => s.trim().toLowerCase())
        .filter(Boolean);
    return vals.some(v => v && arr.includes(v.trim().toLowerCase()));
}
/**
 * Resolves the effective commission settings and active campaigns for a given YYYY-MM month.
 */
async function resolveCommissionConfig(month) {
    const allSettings = await prisma_client_1.default.commission_settings.findMany({
        where: { is_active: 'Y' },
        orderBy: [{ effective_month: 'desc' }, { id: 'desc' }],
    });
    const approvedBest = allSettings.find(s => s.status === 'Approved' && s.effective_month <= month) || null;
    const fallbackBest = approvedBest ||
        allSettings.find(s => s.effective_month <= month) ||
        allSettings[0] ||
        null;
    const campaignsRaw = await prisma_client_1.default.commission_campaigns.findMany({
        where: {
            is_active: 'Y',
            status: 'Approved',
            effective_month: { lte: month },
        },
        orderBy: { id: 'asc' },
    });
    const activeCampaigns = campaignsRaw
        .filter(c => !c.end_month || c.end_month >= month)
        .map(c => ({
        id: c.id,
        name: c.name,
        eff: c.effective_month,
        end: c.end_month,
        tgs: c.target_groups || 'All',
        where: c.scope_where || 'All',
        min: Number(c.min_achievement ?? 1),
        m: Number(c.multiplier ?? 1),
        scope: (c.scope_type === 'route' ? 'route' : 'line'),
        sup: Boolean(c.applies_to_supervisor),
    }));
    const rates = safeJsonParse(fallbackBest?.rates_json, {});
    const roleWeights = {
        ...DEFAULT_ROLE_WEIGHTS,
        ...safeJsonParse(fallbackBest?.role_weights_json, {}),
    };
    return {
        settingId: fallbackBest?.id ?? null,
        effectiveMonth: fallbackBest?.effective_month ?? month,
        policy: {
            floor: Number(fallbackBest?.floor_pct ?? 0.5),
            cap: Number(fallbackBest?.cap_pct ?? 1.2),
            maxp: Number(fallbackBest?.max_payout_pct ?? 1.2),
        },
        controls: {
            cap: fallbackBest?.def_outlet_cap_mode || 'Show only',
            capPct: Number(fallbackBest?.def_outlet_cap_pct ?? 0.3),
            recon: fallbackBest?.recon_excl_mode || 'On',
            overlap: fallbackBest?.campaign_overlap_mode || 'Multiply',
        },
        rates,
        roleWeights,
        campaigns: activeCampaigns,
    };
}
/**
 * Calculates the full monthly Route Sales Commission run from live SFA data.
 */
async function calculateCommissionForMonth(month) {
    const [yearStr, monStr] = month.split('-');
    const year = Number(yearStr);
    const mon = Number(monStr);
    if (!year || !mon || mon < 1 || mon > 12) {
        throw new Error('Invalid month format. Expected YYYY-MM.');
    }
    const startDate = new Date(Date.UTC(year, mon - 1, 1, 0, 0, 0));
    const endDate = new Date(Date.UTC(year, mon, 1, 0, 0, 0));
    const cfg = await resolveCommissionConfig(month);
    const [targetGroups, routes, routeTargets, invoices, creditNotes] = await Promise.all([
        prisma_client_1.default.product_target_group.findMany({
            where: { is_active: 'Y' },
            orderBy: { name: 'asc' },
        }),
        prisma_client_1.default.routes.findMany({
            where: { is_active: 'Y' },
            include: {
                route_zones: {
                    include: {
                        zone_supervisor: {
                            select: { id: true, name: true, employee_id: true },
                        },
                    },
                },
                route_depots: { select: { id: true, name: true } },
            },
            orderBy: { code: 'asc' },
        }),
        prisma_client_1.default.commission_route_targets.findMany({
            where: { month, is_active: 'Y' },
        }),
        prisma_client_1.default.invoices.findMany({
            where: {
                is_active: 'Y',
                invoice_date: { gte: startDate, lt: endDate },
                status: { notIn: ['cancelled', 'void', 'Cancelled', 'Void'] },
            },
            include: {
                invoices_customers: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                        type: true,
                        route_id: true,
                        salesperson_id: true,
                    },
                },
                invoices_salesperson: {
                    select: {
                        id: true,
                        name: true,
                        employee_id: true,
                        user_role: { select: { name: true } },
                    },
                },
                invoice_items: {
                    include: {
                        invoice_items_products: {
                            select: {
                                id: true,
                                name: true,
                                code: true,
                                product_target_group_id: true,
                            },
                        },
                    },
                },
            },
        }),
        prisma_client_1.default.credit_notes.findMany({
            where: {
                is_active: 'Y',
                credit_note_date: { gte: startDate, lt: endDate },
                status: { notIn: ['cancelled', 'void', 'Cancelled', 'Void'] },
            },
            include: {
                credit_notes_customers: {
                    select: {
                        id: true,
                        name: true,
                        code: true,
                        route_id: true,
                        salesperson_id: true,
                    },
                },
                credit_notes_items: {
                    include: {
                        credit_notes_items_products: {
                            select: {
                                id: true,
                                name: true,
                                code: true,
                                product_target_group_id: true,
                            },
                        },
                    },
                },
            },
        }),
    ]);
    const tgMap = new Map(targetGroups.map(tg => [tg.id, tg]));
    const routeMap = new Map(routes.map(r => [r.id, r]));
    const targetMap = new Map();
    for (const rt of routeTargets) {
        targetMap.set(`${rt.route_id}:${rt.product_target_group_id}`, Number(rt.target_qty || 0));
    }
    const comboMap = new Map();
    const salesByRouteTg = new Map();
    const invoiceLines = [];
    let invQty = 0;
    const ensureCombo = (routeId, tgId, empId, empCode, empName, empRole) => {
        const key = `${routeId}:${tgId}:${empId}`;
        let entry = comboMap.get(key);
        if (!entry) {
            entry = {
                routeId,
                tgId,
                empId,
                empCode,
                empName,
                empRole,
                N: 0,
                D: 0,
                R: 0,
            };
            comboMap.set(key, entry);
        }
        return entry;
    };
    for (const inv of invoices) {
        const cust = inv.invoices_customers;
        const routeId = cust?.route_id ?? 0;
        const route = routeMap.get(routeId);
        if (!route)
            continue;
        const sp = inv.invoices_salesperson;
        const empId = sp?.id ?? cust?.salesperson_id ?? inv.createdby ?? 0;
        const empCode = sp?.employee_id || `USR-${empId}`;
        const empName = sp?.name || 'Unassigned';
        const empRole = sp?.user_role?.name || 'Salesman';
        const isDefaultOutlet = /default|walk.?in/i.test(cust?.name || '') ||
            /default/i.test(cust?.code || '') ||
            String(cust?.type || '').toLowerCase() === 'default';
        const isReturnSlip = String(inv.slip_type || '')
            .toLowerCase()
            .includes('return');
        for (const item of inv.invoice_items) {
            const tgId = item.invoice_items_products?.product_target_group_id;
            if (!tgId || !tgMap.has(tgId))
                continue;
            const qty = Number(item.quantity || 0);
            if (qty === 0)
                continue;
            const isRet = isReturnSlip || qty < 0;
            const absQty = Math.abs(qty);
            invQty += absQty;
            const combo = ensureCombo(routeId, tgId, empId, empCode, empName, empRole);
            if (isRet)
                combo.R += absQty;
            else if (isDefaultOutlet)
                combo.D += absQty;
            else
                combo.N += absQty;
            const rk = `${routeId}:${tgId}`;
            salesByRouteTg.set(rk, (salesByRouteTg.get(rk) ?? 0) + absQty);
            invoiceLines.push({
                date: inv.invoice_date
                    ? new Date(inv.invoice_date).toISOString().slice(0, 10)
                    : month,
                invoiceNumber: inv.invoice_number,
                routeId,
                route: route.code,
                zone: route.route_zones?.name || 'Unassigned',
                tgId,
                tg: tgMap.get(tgId).name,
                empId,
                empCode,
                empName,
                customer: cust?.name || 'Unknown',
                sku: item.invoice_items_products?.name || item.product_name || 'SKU',
                qty: absQty,
                kind: isRet
                    ? 'Return'
                    : isDefaultOutlet
                        ? 'Default Outlet'
                        : 'Normal',
            });
        }
    }
    for (const cn of creditNotes) {
        const cust = cn.credit_notes_customers;
        const routeId = cust?.route_id ?? 0;
        const route = routeMap.get(routeId);
        if (!route)
            continue;
        const empId = cust?.salesperson_id ?? cn.createdby ?? 0;
        const empCode = `USR-${empId}`;
        const empName = 'Salesperson';
        const empRole = 'Salesman';
        for (const item of cn.credit_notes_items) {
            const tgId = item.credit_notes_items_products?.product_target_group_id;
            if (!tgId || !tgMap.has(tgId))
                continue;
            const qty = Math.abs(Number(item.quantity || 0));
            if (qty === 0)
                continue;
            invQty += qty;
            const combo = ensureCombo(routeId, tgId, empId, empCode, empName, empRole);
            combo.R += qty;
            const rk = `${routeId}:${tgId}`;
            salesByRouteTg.set(rk, (salesByRouteTg.get(rk) ?? 0) + qty);
            invoiceLines.push({
                date: cn.credit_note_date
                    ? new Date(cn.credit_note_date).toISOString().slice(0, 10)
                    : month,
                invoiceNumber: cn.credit_note_number,
                routeId,
                route: route.code,
                zone: route.route_zones?.name || 'Unassigned',
                tgId,
                tg: tgMap.get(tgId).name,
                empId,
                empCode,
                empName,
                customer: cust?.name || 'Unknown',
                sku: item.credit_notes_items_products?.name || 'Return SKU',
                qty,
                kind: 'Return',
            });
        }
    }
    const ctl = cfg.controls;
    const pol = cfg.policy;
    const ap = Array.from(comboMap.values()).map(c => {
        const own = c.N + c.D;
        const allowed = Math.min(c.D, ctl.capPct * own);
        const over = c.D - allowed;
        const counted = c.N +
            (ctl.cap === 'On' ? allowed : c.D) +
            (ctl.recon === 'On' ? 0 : c.R);
        const excluded = c.N + c.D + c.R - counted;
        const would = (ctl.cap === 'Show only' ? over : 0) +
            (ctl.recon === 'Show only' ? c.R : 0);
        return {
            ...c,
            own,
            defPct: own ? c.D / own : 0,
            allowed,
            over,
            counted,
            excluded,
            would,
            share: 0,
            lineCounted: 0,
            pool: 0,
            cm: 1,
            boost: 0,
            w: 0,
            bshare: 0,
            net: 0,
            bonus: 0,
        };
    });
    const lineCounted = new Map();
    const linePosted = new Map();
    const lineExcluded = new Map();
    for (const a of ap) {
        const k = `${a.routeId}:${a.tgId}`;
        lineCounted.set(k, (lineCounted.get(k) ?? 0) + a.counted);
        linePosted.set(k, (linePosted.get(k) ?? 0) + a.N + a.D + a.R);
        lineExcluded.set(k, (lineExcluded.get(k) ?? 0) + a.excluded);
    }
    const rp = [];
    for (const route of routes) {
        const zoneName = route.route_zones?.name || 'Unassigned';
        const depotName = route.route_depots?.name || 'Unassigned';
        for (const tg of targetGroups) {
            const k = `${route.id}:${tg.id}`;
            const T = targetMap.get(k) ?? 0;
            const salesK = salesByRouteTg.get(k) ?? 0;
            if (!(T > 0 || salesK > 0))
                continue;
            const A = lineCounted.get(k) ?? 0;
            const posted = linePosted.get(k) ?? 0;
            const excl = lineExcluded.get(k) ?? 0;
            const ach = T > 0 ? A / T : null;
            const m = ach == null || ach < pol.floor
                ? 0
                : ach >= pol.cap
                    ? pol.maxp
                    : ach;
            const rate = cfg.rates[String(tg.id)] ??
                cfg.rates[tg.code] ??
                cfg.rates[tg.name] ??
                0;
            rp.push({
                routeId: route.id,
                route: route.code,
                routeName: route.name,
                zoneId: route.parent_id,
                zone: zoneName,
                depot: depotName,
                supId: route.route_zones?.zone_supervisor?.id ?? null,
                supCode: route.route_zones?.zone_supervisor?.employee_id ||
                    (route.route_zones?.zone_supervisor?.id
                        ? `SUP-${route.route_zones.zone_supervisor.id}`
                        : 'UNASSIGNED'),
                supName: route.route_zones?.zone_supervisor?.name || 'Unassigned',
                tgId: tg.id,
                tg: tg.name,
                tgCode: tg.code,
                T,
                posted,
                excl,
                A,
                ach,
                q: ach == null ? 'No target' : ach >= pol.floor ? 'Yes' : 'No',
                m,
                rate,
                pool: A * rate * m,
                cm: 1,
                scm: 1,
                boost: 0,
                supBase: 0,
                camps: [],
            });
        }
    }
    const flags = cfg.campaigns.map(c => {
        const match = rp.map(x => listMatch(c.tgs, x.tg, x.tgCode) && listMatch(c.where, x.route, x.zone));
        const d = rp.map((x, i) => (match[i] && x.ach != null && x.ach >= c.min ? 1 : 0));
        if (c.scope === 'route') {
            const hitRoutes = new Set(rp.filter((_, i) => d[i]).map(x => x.routeId));
            return rp.map((x, i) => (match[i] && hitRoutes.has(x.routeId) ? 1 : 0));
        }
        return d;
    });
    const combineCampaigns = (i, supOnly) => {
        const fs = cfg.campaigns.map((c, k) => flags[k][i] * (supOnly ? (c.sup ? 1 : 0) : 1));
        if (ctl.overlap === 'Multiply') {
            return cfg.campaigns.reduce((acc, c, k) => acc * (1 + fs[k] * (c.m - 1)), 1);
        }
        if (ctl.overlap === 'Add') {
            return 1 + cfg.campaigns.reduce((acc, c, k) => acc + fs[k] * (c.m - 1), 0);
        }
        return Math.max(1, ...cfg.campaigns.map((c, k) => fs[k] * c.m));
    };
    const rpIdx = new Map();
    rp.forEach((x, i) => {
        x.cm = combineCampaigns(i, false);
        x.scm = combineCampaigns(i, true);
        x.boost = x.pool * x.cm;
        x.supBase = x.pool * x.scm;
        x.camps = cfg.campaigns.filter((_, k) => flags[k][i]).map(c => c.name);
        rpIdx.set(`${x.routeId}:${x.tgId}`, x);
    });
    const resolveRoleWeight = (roleName) => {
        if (cfg.roleWeights[roleName] !== undefined) {
            return Number(cfg.roleWeights[roleName]);
        }
        const lower = roleName.toLowerCase();
        for (const [k, v] of Object.entries(cfg.roleWeights)) {
            if (k.toLowerCase() === lower)
                return Number(v);
        }
        return 1;
    };
    for (const a of ap) {
        const rk = `${a.routeId}:${a.tgId}`;
        const line = rpIdx.get(rk);
        const lc = lineCounted.get(rk) ?? 0;
        a.share = lc ? a.counted / lc : 0;
        a.lineCounted = lc;
        a.pool = line ? line.pool : 0;
        a.cm = line ? line.cm : 1;
        a.boost = line ? line.boost : 0;
        a.w = resolveRoleWeight(a.empRole);
        a.bshare = a.boost * a.share;
        a.net = a.bshare * a.w;
        a.bonus = a.net - a.pool * a.share * a.w;
    }
    const spMap = new Map();
    for (const a of ap) {
        let s = spMap.get(a.empId);
        if (!s) {
            s = {
                empId: a.empId,
                code: a.empCode,
                name: a.empName,
                role: a.empRole,
                w: a.w,
                routesSet: new Set(),
                lines: 0,
                N: 0,
                D: 0,
                R: 0,
                excl: 0,
                would: 0,
                counted: 0,
                bshare: 0,
                bonus: 0,
                netRaw: 0,
            };
            spMap.set(a.empId, s);
        }
        const routeObj = routeMap.get(a.routeId);
        if (routeObj)
            s.routesSet.add(routeObj.code);
        s.lines++;
        s.N += a.N;
        s.D += a.D;
        s.R += a.R;
        s.excl += a.excluded;
        s.would += a.would;
        s.counted += a.counted;
        s.bshare += a.bshare;
        s.bonus += a.bonus;
        s.netRaw += a.net;
    }
    const sp = Array.from(spMap.values())
        .map(s => {
        const { routesSet, ...rest } = s;
        return {
            ...rest,
            defPct: s.N + s.D ? s.D / (s.N + s.D) : 0,
            pay: Math.round(s.netRaw),
            routes: Array.from(routesSet).sort(),
        };
    })
        .sort((a, b) => b.pay - a.pay);
    const supWeight = resolveRoleWeight('Supervisor');
    const supGroupMap = new Map();
    for (const line of rp) {
        const sk = String(line.supCode);
        let grp = supGroupMap.get(sk);
        if (!grp) {
            grp = {
                supId: line.supId,
                code: line.supCode,
                name: line.supName,
                zones: new Set(),
                lines: [],
            };
            supGroupMap.set(sk, grp);
        }
        grp.zones.add(line.zone);
        grp.lines.push(line);
    }
    const sups = Array.from(supGroupMap.values()).map(grp => {
        const T = grp.lines.reduce((acc, x) => acc + x.T, 0);
        const A = grp.lines.reduce((acc, x) => acc + x.A, 0);
        const base = grp.lines.reduce((acc, x) => acc + x.pool, 0);
        const supBase = grp.lines.reduce((acc, x) => acc + x.supBase, 0);
        return {
            supId: grp.supId,
            code: grp.code,
            name: grp.name,
            zones: Array.from(grp.zones).sort(),
            routes: new Set(grp.lines.map(x => x.routeId)).size,
            T,
            A,
            ach: T ? A / T : null,
            qual: grp.lines.filter(x => x.q === 'Yes').length,
            nlines: grp.lines.filter(x => x.T > 0).length,
            base,
            supBase,
            w: supWeight,
            pay: Math.round(supBase * supWeight),
        };
    });
    const sum = (arr, f) => arr.reduce((acc, x) => acc + f(x), 0);
    const tot = {
        invQty,
        posted: sum(rp, x => x.posted),
        counted: sum(rp, x => x.A),
        excluded: sum(rp, x => x.excl),
        would: sum(ap, x => x.would),
        N: sum(ap, x => x.N),
        D: sum(ap, x => x.D),
        R: sum(ap, x => x.R),
        T: sum(rp, x => x.T),
        basePool: sum(rp, x => x.pool),
        boostPool: sum(rp, x => x.boost),
        shares: sum(ap, x => x.bshare),
        salesRaw: sum(ap, x => x.net),
        sales: sum(sp, x => x.pay),
        sup: sum(sups, x => x.pay),
        bonus: sum(ap, x => x.bonus),
        payable: 0,
        qual: rp.filter(x => x.q === 'Yes').length,
        nlines: rp.filter(x => x.T > 0).length,
        boosted: rp.filter(x => x.cm > 1).length,
        linesOverCap: ap.filter(a => a.defPct > ctl.capPct).length,
        peopleOverCap: sp.filter(s => s.defPct > ctl.capPct).length,
    };
    tot.payable = tot.sales + tot.sup;
    const checks = [
        ['Invoice lines in month = cases posted on route lines', tot.invQty, tot.posted, 0.01],
        ['Posted = counted + excluded', tot.posted, tot.counted + tot.excluded, 0.01],
        ['Boosted pool = sum of boosted shares', tot.boostPool, tot.shares, 0.01],
        ['Every active route line has a rate', rp.filter(x => !(x.rate > 0)).length, 0, 0],
        ['Every salesperson has a role weight', ap.filter(a => !(a.w > 0)).length, 0, 0],
        ['Salesmen payout rounded vs unrounded', tot.sales, tot.salesRaw, Math.max(1, sp.length)],
    ].map(([l, a, b, tol]) => ({
        l: String(l),
        a: Number(a),
        b: Number(b),
        ok: Math.abs(Number(a) - Number(b)) <= Number(tol),
    }));
    return {
        cfg,
        result: {
            month,
            rp,
            ap,
            sp,
            sups,
            tot,
            checks,
            invoiceLines,
        },
    };
}
//# sourceMappingURL=commissionEngine.service.js.map
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.userController = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const express_validator_1 = require("express-validator");
const prisma_client_1 = __importDefault(require("../../configs/prisma.client"));
const blackbaze_1 = require("../../utils/blackbaze");
const paginate_1 = require("../../utils/paginate");
const permissions_config_1 = require("../../configs/permissions.config");
const hiddenUsers_config_1 = require("../../configs/hiddenUsers.config");
const auth_middleware_1 = require("../../middlewares/auth.middleware");
const serializeUser = (user, includeCreatedAt = false, includeUpdatedAt = false) => ({
    id: user.id,
    email: user.email,
    name: user.name,
    role_id: Number(user.role_id),
    sap_code: user.sap_code,
    parent_id: user.parent_id,
    zone_id: user.zone_id,
    phone_number: user.phone_number,
    address: user.address,
    employee_id: user.employee_id,
    joining_date: user.joining_date,
    reporting_to: Number(user.reporting_to),
    profile_image: user.profile_image,
    last_login: user.last_login,
    platform: user.platform || null,
    version: user.version ?? null,
    is_active: user.is_active,
    log_inst: user.log_inst ?? null,
    sub_inventory_parent_id: user.sub_inventory_parent_id,
    sub_inventory_parent_name: user.sub_inventory_parent?.name || null,
    has_active_van_inventory: user.inventory_stock_users
        ? user.inventory_stock_users.length > 0
        : false,
    ...(includeCreatedAt && { created_at: user.createdate }),
    ...(includeUpdatedAt && { updated_at: user.updatedate }),
    sub_inventory_users: user.sub_inventory_users || [],
    route_assignment_count: user.route_assignment_count ?? null,
    role: user.user_role
        ? {
            id: user.user_role.id,
            name: user.user_role.name,
            description: user.user_role.description,
            is_assigned_route: user.user_role.is_assigned_route,
            unload_time: user.user_role.unload_time,
        }
        : null,
    depot: user.user_depot
        ? {
            id: user.user_depot.id,
            name: user.user_depot.name,
            code: user.user_depot.code,
        }
        : user.users_depots_users?.[0]?.user_depots_depot_id
            ? {
                id: user.users_depots_users[0].user_depots_depot_id.id,
                name: user.users_depots_users[0].user_depots_depot_id.name,
                code: user.users_depots_users[0].user_depots_depot_id.code,
            }
            : null,
    company: user.companies
        ? {
            id: user.companies.id,
            name: user.companies.name,
            code: user.companies.code,
        }
        : null,
    depots: user.users_depots_users
        ? user.users_depots_users
            .filter((ud) => ud && ud.user_depots_depot_id)
            .map((ud) => ({
            id: ud.user_depots_depot_id.id,
            name: ud.user_depots_depot_id.name,
            code: ud.user_depots_depot_id.code,
        }))
        : [],
    reporting_manager: user.users
        ? {
            id: user.users.id,
            name: user.users.name,
            email: user.users.email,
        }
        : null,
    permissions: user.user_role?.roles_permission
        ? user.user_role.roles_permission
            .filter((rp) => rp.is_active === 'Y' && rp.permission?.is_active === 'Y')
            .map((rp) => rp.permission.name)
        : [],
    currency: user.companies?.companies_currencies
        ? {
            id: user.companies.companies_currencies.id,
            code: user.companies.companies_currencies.code,
            name: user.companies.companies_currencies.name,
            symbol: user.companies.companies_currencies.symbol,
        }
        : null,
    routes: user.route_salespersons && user.route_salespersons.length > 0
        ? user.route_salespersons
            .filter((rs) => rs && rs.route)
            .map((rs) => ({
            id: rs.route.id,
            name: rs.route.name,
            code: rs.route.code,
            description: rs.route.description,
            start_location: rs.route.start_location,
            end_location: rs.route.end_location,
            estimated_distance: rs.route.estimated_distance,
            estimated_time: rs.route.estimated_time,
            role: rs.role,
            assigned_at: rs.assigned_at,
        }))
        : user.sub_inventory_parent?.route_salespersons
            ? user.sub_inventory_parent.route_salespersons
                .filter((rs) => rs && rs.route)
                .map((rs) => ({
                id: rs.route.id,
                name: rs.route.name,
                code: rs.route.code,
                description: rs.route.description,
                start_location: rs.route.start_location,
                end_location: rs.route.end_location,
                estimated_distance: rs.route.estimated_distance,
                estimated_time: rs.route.estimated_time,
                role: rs.role,
                assigned_at: rs.assigned_at,
            }))
            : [],
});
exports.userController = {
    async createUser(req, res) {
        try {
            const errors = (0, express_validator_1.validationResult)(req);
            if (!errors.isEmpty()) {
                res.validationError(errors.array(), 400);
                return;
            }
            const { email, password, name, role_id, parent_id, depot_ids, zone_id, phone_number, address, sap_code, employee_id, joining_date, reporting_to, is_active, platform, version, sub_inventory_user_ids, route_assignment_count, } = req.body;
            let parsedDepotIds = [];
            if (typeof depot_ids === 'string') {
                if (depot_ids.startsWith('[')) {
                    try {
                        parsedDepotIds = JSON.parse(depot_ids);
                    }
                    catch {
                        parsedDepotIds = [];
                    }
                }
                else {
                    parsedDepotIds = depot_ids
                        .split(',')
                        .map((id) => parseInt(id.trim()))
                        .filter((id) => !isNaN(id));
                }
            }
            else if (Array.isArray(depot_ids)) {
                parsedDepotIds = depot_ids.map(Number).filter(id => !isNaN(id));
            }
            let parsedSubInventoryUserIds = [];
            if (sub_inventory_user_ids !== undefined) {
                if (typeof sub_inventory_user_ids === 'string') {
                    if (sub_inventory_user_ids.startsWith('[')) {
                        try {
                            parsedSubInventoryUserIds = JSON.parse(sub_inventory_user_ids);
                        }
                        catch {
                            parsedSubInventoryUserIds = [];
                        }
                    }
                    else {
                        parsedSubInventoryUserIds = sub_inventory_user_ids
                            .split(',')
                            .map((id) => parseInt(id.trim()))
                            .filter((id) => !isNaN(id));
                    }
                }
                else if (Array.isArray(sub_inventory_user_ids)) {
                    parsedSubInventoryUserIds = sub_inventory_user_ids
                        .map(Number)
                        .filter((id) => !isNaN(id));
                }
            }
            if (email) {
                const existingUser = await prisma_client_1.default.users.findFirst({ where: { email } });
                if (existingUser) {
                    res.error(`Email '${email}' already exists (ID: ${existingUser.id})`, 400);
                    return;
                }
            }
            if (employee_id) {
                const existingEmployee = await prisma_client_1.default.users.findFirst({
                    where: { employee_id },
                });
                if (existingEmployee) {
                    res.error(`Employee ID '${employee_id}' already exists (ID: ${existingEmployee.id})`, 400);
                    return;
                }
            }
            const hashedPassword = await bcrypt_1.default.hash(password, 10);
            let profile_image_url = null;
            const file = req.file;
            if (file) {
                try {
                    const userFolder = req.user?.id ?? 'guest';
                    const fileExt = file.originalname.split('.').pop();
                    const fileName = `profiles/profile_${userFolder}_${Date.now()}.${fileExt}`;
                    profile_image_url = await (0, blackbaze_1.uploadFile)(file.buffer, fileName, file.mimetype);
                }
                catch (uploadError) {
                    console.error('File upload failed:', uploadError);
                    console.warn('Continuing without profile image');
                }
            }
            const newUser = await prisma_client_1.default.users.create({
                data: {
                    email,
                    password_hash: hashedPassword,
                    name,
                    role_id: Number(role_id),
                    parent_id,
                    zone_id,
                    phone_number,
                    sap_code,
                    platform: platform || null,
                    version: version || null,
                    address,
                    employee_id,
                    joining_date: joining_date ? new Date(joining_date) : null,
                    reporting_to: Number(reporting_to),
                    profile_image: profile_image_url,
                    is_active: is_active ?? 'Y',
                    route_assignment_count: route_assignment_count !== undefined &&
                        route_assignment_count !== '' &&
                        route_assignment_count !== null &&
                        !isNaN(Number(route_assignment_count))
                        ? Number(route_assignment_count)
                        : null,
                    createdby: req.user?.id ?? 0,
                    createdate: new Date(),
                    log_inst: 1,
                },
                include: {
                    user_role: true,
                    companies: true,
                    users: { select: { id: true, name: true, email: true } },
                },
            });
            if (parsedDepotIds.length > 0) {
                await prisma_client_1.default.user_depots.createMany({
                    data: parsedDepotIds.map((depotId) => ({
                        user_id: newUser.id,
                        depot_id: depotId,
                        createdby: req.user?.id ?? 0,
                        createdate: new Date(),
                    })),
                });
            }
            if (parsedSubInventoryUserIds.length > 0) {
                await prisma_client_1.default.users.updateMany({
                    where: { id: { in: parsedSubInventoryUserIds } },
                    data: { sub_inventory_parent_id: newUser.id },
                });
            }
            const userWithDepots = await prisma_client_1.default.users.findUnique({
                where: { id: newUser.id },
                include: {
                    user_role: true,
                    companies: true,
                    users_depots_users: {
                        include: {
                            user_depots_depot_id: true,
                        },
                    },
                    users: { select: { id: true, name: true, email: true } },
                },
            });
            res.success('User created successfully', serializeUser(userWithDepots), 201);
        }
        catch (error) {
            console.error('Error creating user:', error);
            res.error(error.message);
        }
    },
    async getUsers(req, res) {
        try {
            const { page = '1', limit = '10', search = '', isActive, role_id, depot_id, zone_id, reporting_to, version, } = req.query;
            const page_num = parseInt(page, 10);
            const limit_num = parseInt(limit, 10);
            const searchLower = search.toLowerCase();
            const user = req.user;
            let isScopeRestricted = false;
            let depotIds = [];
            if (user && !(0, permissions_config_1.isAdminRole)(user.role)) {
                isScopeRestricted = true;
                const userDepots = await prisma_client_1.default.user_depots.findMany({
                    where: { user_id: user.id },
                    select: { depot_id: true },
                });
                depotIds = userDepots
                    .map((ud) => ud.depot_id)
                    .filter((id) => id !== null);
            }
            const filters = {
                is_active: isActive,
                ...hiddenUsers_config_1.hiddenUsersPrismaFilter,
                ...(search && {
                    OR: [
                        {
                            name: {
                                contains: searchLower,
                            },
                        },
                        {
                            email: {
                                contains: searchLower,
                            },
                        },
                        {
                            employee_id: {
                                contains: searchLower,
                            },
                        },
                    ],
                }),
                ...(role_id && { role_id: Number(role_id) }),
                ...(depot_id && {
                    users_depots_users: {
                        some: {
                            depot_id: Number(depot_id),
                        },
                    },
                }),
                ...(zone_id && { zone_id: Number(zone_id) }),
                ...(reporting_to && { reporting_to: Number(reporting_to) }),
                ...(version &&
                    (version === 'none'
                        ? {
                            OR: [{ version: null }, { version: '' }],
                        }
                        : { version: version })),
            };
            if (isScopeRestricted) {
                if (depotIds.length > 0) {
                    filters.users_depots_users = {
                        ...(filters.users_depots_users || {}),
                        some: {
                            ...(filters.users_depots_users?.some || {}),
                            depot_id: { in: depotIds },
                        },
                    };
                }
                else {
                    filters.id = -1;
                }
            }
            const { data, pagination } = await (0, paginate_1.paginate)({
                model: prisma_client_1.default.users,
                filters,
                page: page_num,
                limit: limit_num,
                orderBy: { createdate: 'desc' },
                include: {
                    user_role: true,
                    companies: true,
                    users_depots_users: {
                        include: {
                            user_depots_depot_id: true,
                        },
                    },
                    users: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                        },
                    },
                    sub_inventory_parent: {
                        include: {
                            route_salespersons: {
                                where: { is_active: 'Y' },
                                include: { route: true },
                            },
                        },
                    },
                    inventory_stock_users: {
                        where: {
                            current_stock: { gt: 0 },
                            is_active: 'Y',
                            OR: [{ is_unloadAll: 'N' }, { is_unloadAll: null }],
                        },
                        select: {
                            id: true,
                        },
                        take: 1,
                    },
                    sub_inventory_users: {
                        where: { is_active: 'Y' },
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            employee_id: true,
                            profile_image: true,
                        },
                    },
                    route_salespersons: {
                        where: { is_active: 'Y' },
                        include: { route: true },
                    },
                },
            });
            const totalUsers = await prisma_client_1.default.users.count({
                where: {
                    ...hiddenUsers_config_1.hiddenUsersPrismaFilter,
                },
            });
            const activeUsers = await prisma_client_1.default.users.count({
                where: {
                    is_active: 'Y',
                    ...hiddenUsers_config_1.hiddenUsersPrismaFilter,
                },
            });
            const inactiveUsers = await prisma_client_1.default.users.count({
                where: {
                    is_active: 'N',
                    ...hiddenUsers_config_1.hiddenUsersPrismaFilter,
                },
            });
            const now = new Date();
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
            const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
            const newUsersThisMonth = await prisma_client_1.default.users.count({
                where: {
                    createdate: {
                        gte: startOfMonth,
                        lt: endOfMonth,
                    },
                    ...hiddenUsers_config_1.hiddenUsersPrismaFilter,
                },
            });
            const distinctVersions = await prisma_client_1.default.users.findMany({
                where: {
                    ...hiddenUsers_config_1.hiddenUsersPrismaFilter,
                    version: { not: null },
                },
                select: { version: true },
                distinct: ['version'],
                orderBy: { version: 'asc' },
            });
            const versions = distinctVersions
                .map((u) => u.version)
                .filter((v) => typeof v === 'string' && v.trim() !== '');
            res.success('Users retrieved successfully', data
                .filter((user) => !(0, hiddenUsers_config_1.isHiddenUser)(user))
                .map((user) => serializeUser(user, true, true)), 200, pagination, {
                total_users: totalUsers,
                active_users: activeUsers,
                inactive_users: inactiveUsers,
                new_users: newUsersThisMonth,
                versions,
            });
        }
        catch (error) {
            console.error('Error fetching users:', error);
            res.error(error.message);
        }
    },
    async getUserById(req, res) {
        try {
            const errors = (0, express_validator_1.validationResult)(req);
            if (!errors.isEmpty()) {
                res.validationError(errors.array(), 400);
                return;
            }
            const id = Number(req.params.id);
            const userReq = req.user;
            let isScopeRestricted = false;
            let depotIds = [];
            if (userReq && !(0, permissions_config_1.isAdminRole)(userReq.role)) {
                isScopeRestricted = true;
                const userDepots = await prisma_client_1.default.user_depots.findMany({
                    where: { user_id: userReq.id },
                    select: { depot_id: true },
                });
                depotIds = userDepots
                    .map((ud) => ud.depot_id)
                    .filter((id) => id !== null);
            }
            const whereClause = {
                id,
                ...hiddenUsers_config_1.hiddenUsersPrismaFilter,
            };
            if (isScopeRestricted) {
                if (depotIds.length > 0) {
                    whereClause.users_depots_users = {
                        some: {
                            depot_id: { in: depotIds },
                        },
                    };
                }
                else {
                    whereClause.id = -1;
                }
            }
            const user = await prisma_client_1.default.users.findFirst({
                where: whereClause,
                include: {
                    user_role: true,
                    companies: true,
                    users_depots_users: {
                        include: {
                            user_depots_depot_id: true,
                        },
                    },
                    users: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                        },
                    },
                    sub_inventory_parent: {
                        include: {
                            route_salespersons: {
                                where: { is_active: 'Y' },
                                include: { route: true },
                            },
                        },
                    },
                    other_users: {
                        where: { is_active: 'Y' },
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            employee_id: true,
                            profile_image: true,
                        },
                    },
                    sub_inventory_users: {
                        where: { is_active: 'Y' },
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            employee_id: true,
                            profile_image: true,
                        },
                    },
                    inventory_stock_users: {
                        where: {
                            current_stock: { gt: 0 },
                            is_active: 'Y',
                            OR: [{ is_unloadAll: 'N' }, { is_unloadAll: null }],
                        },
                        select: { id: true },
                        take: 1,
                    },
                },
            });
            if (!user || (0, hiddenUsers_config_1.isHiddenUser)(user)) {
                res.error('User not found', 404);
                return;
            }
            const recentAuditLogs = await prisma_client_1.default.audit_logs.findMany({
                where: {
                    changed_by: id,
                    is_active: 'Y',
                },
                orderBy: { changed_at: 'desc' },
                take: 10,
                select: {
                    id: true,
                    table_name: true,
                    record_id: true,
                    action: true,
                    changed_at: true,
                    ip_address: true,
                    device_info: true,
                },
            });
            const subordinateCount = await prisma_client_1.default.users.count({
                where: {
                    reporting_to: id,
                    ...hiddenUsers_config_1.hiddenUsersPrismaFilter,
                    is_active: 'Y',
                },
            });
            let managerTeamCount = 0;
            if (user.reporting_to) {
                managerTeamCount = await prisma_client_1.default.users.count({
                    where: {
                        reporting_to: Number(user.reporting_to),
                        ...hiddenUsers_config_1.hiddenUsersPrismaFilter,
                        is_active: 'Y',
                    },
                });
            }
            let managerTeamMembers = [];
            if (user.reporting_to) {
                managerTeamMembers = await prisma_client_1.default.users.findMany({
                    where: {
                        reporting_to: Number(user.reporting_to),
                        ...hiddenUsers_config_1.hiddenUsersPrismaFilter,
                        is_active: 'Y',
                    },
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        employee_id: true,
                        profile_image: true,
                    },
                });
            }
            const serializedUser = serializeUser(user, true, true);
            const responseData = {
                ...serializedUser,
                subordinates: user.other_users || [],
                manager_team_members: managerTeamMembers,
                subordinate_count: subordinateCount,
                manager_team_count: managerTeamCount,
                recent_activities: {
                    audit_logs: recentAuditLogs.map(log => ({
                        id: log.id,
                        table_name: log.table_name,
                        record_id: log.record_id,
                        action: log.action,
                        changed_at: log.changed_at,
                        ip_address: log.ip_address,
                        device_info: log.device_info,
                    })),
                },
            };
            res.success('User fetched successfully', responseData, 200);
        }
        catch (error) {
            console.error('Error fetching user:', error);
            res.error(error.message);
        }
    },
    async updateUser(req, res) {
        try {
            const errors = (0, express_validator_1.validationResult)(req);
            if (!errors.isEmpty()) {
                res.validationError(errors.array(), 400);
                return;
            }
            const targetUserId = Number(req.params.id);
            const currentUserId = req.user?.id;
            if (!currentUserId) {
                res.error('User not authenticated', 401);
                return;
            }
            const existingUser = await prisma_client_1.default.users.findFirst({
                where: { id: targetUserId },
            });
            if (!existingUser || (0, hiddenUsers_config_1.isHiddenUser)(existingUser)) {
                res.error('User not found', 404);
                return;
            }
            const { createdate, updatedate, password, id, is_active, depot_ids, sub_inventory_user_ids, ...userData } = req.body;
            let parsedDepotIds = [];
            if (depot_ids !== undefined) {
                if (typeof depot_ids === 'string') {
                    if (depot_ids.startsWith('[')) {
                        try {
                            parsedDepotIds = JSON.parse(depot_ids);
                        }
                        catch {
                            parsedDepotIds = [];
                        }
                    }
                    else {
                        parsedDepotIds = depot_ids
                            .split(',')
                            .map((id) => parseInt(id.trim()))
                            .filter((id) => !isNaN(id));
                    }
                }
                else if (Array.isArray(depot_ids)) {
                    parsedDepotIds = depot_ids.map(Number).filter(id => !isNaN(id));
                }
            }
            let parsedSubInventoryUserIds = [];
            if (sub_inventory_user_ids !== undefined) {
                if (typeof sub_inventory_user_ids === 'string') {
                    if (sub_inventory_user_ids.startsWith('[')) {
                        try {
                            parsedSubInventoryUserIds = JSON.parse(sub_inventory_user_ids);
                        }
                        catch {
                            parsedSubInventoryUserIds = [];
                        }
                    }
                    else {
                        parsedSubInventoryUserIds = sub_inventory_user_ids
                            .split(',')
                            .map((id) => parseInt(id.trim()))
                            .filter((id) => !isNaN(id));
                    }
                }
                else if (Array.isArray(sub_inventory_user_ids)) {
                    parsedSubInventoryUserIds = sub_inventory_user_ids
                        .map(Number)
                        .filter((id) => !isNaN(id));
                }
            }
            if (userData.email && userData.email !== existingUser.email) {
                const existingEmail = await prisma_client_1.default.users.findFirst({
                    where: {
                        email: userData.email,
                        id: { not: targetUserId },
                    },
                });
                if (existingEmail) {
                    res.error(`Email '${userData.email}' already exists (ID: ${existingEmail.id}, Target: ${targetUserId})`, 400);
                    return;
                }
            }
            if (userData.employee_id &&
                userData.employee_id !== existingUser.employee_id) {
                const existingEmployeeId = await prisma_client_1.default.users.findFirst({
                    where: {
                        employee_id: userData.employee_id,
                        id: { not: targetUserId },
                    },
                });
                if (existingEmployeeId) {
                    res.error(`Employee ID '${userData.employee_id}' already exists (ID: ${existingEmployeeId.id}, Target: ${targetUserId})`, 400);
                    return;
                }
            }
            let profile_image_url;
            const uploadedFile = req.file;
            if (uploadedFile) {
                if (existingUser.profile_image) {
                    try {
                        const oldFileUrl = new URL(existingUser.profile_image);
                        const pathParts = oldFileUrl.pathname.split('/');
                        const fileName = pathParts.slice(3).join('/');
                        await (0, blackbaze_1.deleteFile)(fileName);
                    }
                    catch (err) {
                        console.error('Error deleting old profile image:', err);
                    }
                }
                const fileExt = uploadedFile.originalname.split('.').pop();
                const fileName = `profiles/profile_${targetUserId}_${Date.now()}.${fileExt}`;
                try {
                    profile_image_url = await (0, blackbaze_1.uploadFile)(uploadedFile.buffer, fileName, uploadedFile.mimetype);
                }
                catch (err) {
                    console.error('Error uploading new profile image:', err);
                    res.error('Failed to upload profile image', 500);
                    return;
                }
            }
            const updateData = {
                ...userData,
                ...(profile_image_url && { profile_image: profile_image_url }),
                updatedby: currentUserId,
                updatedate: new Date(),
            };
            if (password) {
                updateData.password_hash = await bcrypt_1.default.hash(password, 10);
            }
            if (userData.joining_date) {
                updateData.joining_date = new Date(userData.joining_date);
            }
            if (userData.reporting_to !== undefined &&
                userData.reporting_to !== null) {
                updateData.reporting_to = Number(userData.reporting_to);
            }
            if (is_active !== undefined && is_active !== null) {
                updateData.is_active = is_active;
            }
            if (updateData.role_id) {
                updateData.role_id = Number(updateData.role_id);
            }
            if (userData.route_assignment_count !== undefined) {
                updateData.route_assignment_count =
                    userData.route_assignment_count !== '' &&
                        userData.route_assignment_count !== null &&
                        !isNaN(Number(userData.route_assignment_count))
                        ? Number(userData.route_assignment_count)
                        : null;
            }
            await prisma_client_1.default.users.update({
                where: { id: targetUserId },
                data: updateData,
                include: {
                    user_role: true,
                    companies: true,
                    users_depots_users: {
                        include: {
                            user_depots_depot_id: true,
                        },
                    },
                    users: { select: { id: true, name: true, email: true } },
                },
            });
            if (depot_ids !== undefined) {
                await prisma_client_1.default.user_depots.deleteMany({
                    where: { user_id: targetUserId },
                });
                if (parsedDepotIds.length > 0) {
                    await prisma_client_1.default.user_depots.createMany({
                        data: parsedDepotIds.map((depotId) => ({
                            user_id: targetUserId,
                            depot_id: Number(depotId),
                            createdby: currentUserId,
                            createdate: new Date(),
                        })),
                    });
                }
                const userRoutes = await prisma_client_1.default.route_salespersons.findMany({
                    where: { user_id: targetUserId },
                    include: {
                        route: true,
                    },
                });
                const routesToRemove = userRoutes.filter(rs => rs.route && !parsedDepotIds.includes(rs.route.depot_id));
                if (routesToRemove.length > 0) {
                    await prisma_client_1.default.route_salespersons.deleteMany({
                        where: {
                            user_id: targetUserId,
                            route_id: {
                                in: routesToRemove.map(rs => rs.route_id),
                            },
                        },
                    });
                }
            }
            if (sub_inventory_user_ids !== undefined) {
                await prisma_client_1.default.users.updateMany({
                    where: { sub_inventory_parent_id: targetUserId },
                    data: { sub_inventory_parent_id: null },
                });
                if (parsedSubInventoryUserIds.length > 0) {
                    await prisma_client_1.default.users.updateMany({
                        where: { id: { in: parsedSubInventoryUserIds } },
                        data: { sub_inventory_parent_id: targetUserId },
                    });
                }
                // Sync changes to active container van inventories
                const activeContainerVans = await prisma_client_1.default.van_inventory.findMany({
                    where: {
                        user_id: targetUserId,
                        sale_type: 'container',
                        is_active: 'Y',
                    },
                    select: { id: true },
                });
                if (activeContainerVans.length > 0) {
                    const activeVanIds = activeContainerVans.map((v) => v.id);
                    await prisma_client_1.default.van_inventory_sub_users.deleteMany({
                        where: { parent_id: { in: activeVanIds } },
                    });
                    if (parsedSubInventoryUserIds.length > 0) {
                        const newSubUserRecords = [];
                        for (const vanId of activeVanIds) {
                            for (const subUserId of parsedSubInventoryUserIds) {
                                newSubUserRecords.push({
                                    parent_id: vanId,
                                    user_id: subUserId,
                                    createdby: currentUserId,
                                    is_active: 'Y',
                                    createdate: new Date(),
                                });
                            }
                        }
                        await prisma_client_1.default.van_inventory_sub_users.createMany({
                            data: newSubUserRecords,
                        });
                    }
                }
            }
            const finalUser = await prisma_client_1.default.users.findUnique({
                where: { id: targetUserId },
                include: {
                    user_role: true,
                    companies: true,
                    users_depots_users: {
                        include: {
                            user_depots_depot_id: true,
                        },
                    },
                    users: { select: { id: true, name: true, email: true } },
                    sub_inventory_users: {
                        where: { is_active: 'Y' },
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            employee_id: true,
                            profile_image: true,
                        },
                    },
                },
            });
            const serializedUser = serializeUser(finalUser, true, true);
            res.success('Profile updated successfully', serializedUser, 200);
        }
        catch (error) {
            console.error('Error updating user:', error);
            res.error(error.message);
        }
    },
    async deleteUser(req, res) {
        try {
            const id = Number(req.params.id);
            const user = await prisma_client_1.default.users.findUnique({
                where: { id },
                include: {
                    _count: {
                        select: {
                            customer_users: true,
                            orders_salesperson_users: true,
                            orders_approved_by: true,
                            visits_salesperson: true,
                            cooler_inspections: true,
                            asset_movements_performed_by: true,
                            asset_maintenance_technician: true,
                            payments_payments_collected_byTousers: true,
                            return_requests_users: true,
                            delivery_schedules_users: true,
                        },
                    },
                },
            });
            if (!user || (0, hiddenUsers_config_1.isHiddenUser)(user)) {
                res.error('User not found', 404);
                return;
            }
            const constraints = [];
            if (user._count.customer_users > 0) {
                constraints.push(`${user._count.customer_users} customer(s)`);
            }
            if (user._count.orders_salesperson_users > 0) {
                constraints.push(`${user._count.orders_salesperson_users} order(s) as salesperson`);
            }
            if (user._count.orders_approved_by > 0) {
                constraints.push(`${user._count.orders_approved_by} order(s) as approver`);
            }
            if (user._count.visits_salesperson > 0) {
                constraints.push(`${user._count.visits_salesperson} visit(s)`);
            }
            if (user._count.cooler_inspections > 0) {
                constraints.push(`${user._count.cooler_inspections} cooler inspection(s)`);
            }
            if (user._count.asset_movements_performed_by > 0) {
                constraints.push(`${user._count.asset_movements_performed_by} asset movement(s)`);
            }
            if (user._count.asset_maintenance_technician > 0) {
                constraints.push(`${user._count.asset_maintenance_technician} maintenance record(s)`);
            }
            if (user._count.payments_payments_collected_byTousers > 0) {
                constraints.push(`${user._count.payments_payments_collected_byTousers} payment(s)`);
            }
            if (user._count.return_requests_users > 0) {
                constraints.push(`${user._count.return_requests_users} return request(s)`);
            }
            if (user._count.delivery_schedules_users > 0) {
                constraints.push(`${user._count.delivery_schedules_users} delivery schedule(s)`);
            }
            if (constraints.length > 0) {
                const message = `Cannot delete user "${user.name}" because it is linked to: ${constraints.join(', ')}. Please remove or reassign these records first.`;
                res.error(message, 400);
                return;
            }
            await prisma_client_1.default.$transaction(async (tx) => {
                await tx.login_history.deleteMany({
                    where: { user_id: id },
                });
                await tx.api_tokens.deleteMany({
                    where: { user_id: id },
                });
                await tx.users.delete({ where: { id: Number(id) } });
            });
            (0, auth_middleware_1.invalidateUserAuthCache)(Number(id));
            res.success('User deleted successfully', null, 200);
        }
        catch (error) {
            console.error('Error deleting user:', error);
            if (error.code === 'P2003') {
                res.error('Cannot delete user because it is referenced by other records. Please remove or reassign these records first.', 400);
            }
            else if (error.code === 'P2025') {
                res.error('User not found', 404);
            }
            else {
                res.error(error.message || 'Failed to delete user');
            }
        }
    },
    async getUserProfile(req, res) {
        try {
            const userId = req.user?.id;
            if (!userId) {
                res.error('User not authenticated', 401);
                return;
            }
            const user = await prisma_client_1.default.users.findFirst({
                where: {
                    id: userId,
                    is_active: 'Y',
                },
                include: {
                    user_role: {
                        include: {
                            roles_permission: {
                                include: {
                                    permission: true,
                                },
                            },
                        },
                    },
                    user_depot: true,
                    companies: {
                        include: {
                            companies_currencies: true,
                        },
                    },
                    users_depots_users: {
                        include: {
                            user_depots_depot_id: true,
                        },
                    },
                    users: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                        },
                    },
                    sub_inventory_parent: {
                        include: {
                            route_salespersons: {
                                where: { is_active: 'Y' },
                                include: { route: true },
                            },
                        },
                    },
                    route_salespersons: {
                        where: {
                            is_active: 'Y',
                        },
                        select: {
                            id: true,
                            route_id: true,
                            user_id: true,
                            role: true,
                            assigned_at: true,
                            is_active: true,
                            route: {
                                select: {
                                    id: true,
                                    name: true,
                                    code: true,
                                    description: true,
                                    start_location: true,
                                    end_location: true,
                                    estimated_distance: true,
                                    estimated_time: true,
                                },
                            },
                        },
                    },
                    sub_inventory_users: {
                        where: { is_active: 'Y' },
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            employee_id: true,
                            profile_image: true,
                        },
                    },
                },
            });
            if (!user || (0, hiddenUsers_config_1.isHiddenUser)(user)) {
                res.error('User not found', 404);
                return;
            }
            const serializedUser = serializeUser(user, true, true);
            const response = {
                ...serializedUser,
            };
            res.success('User profile fetched successfully', response, 200);
        }
        catch (error) {
            console.error('Error fetching user profile:', error);
            res.error(error.message);
        }
    },
    async updateUserProfile(req, res) {
        try {
            const errors = (0, express_validator_1.validationResult)(req);
            if (!errors.isEmpty()) {
                res.validationError(errors.array(), 400);
                return;
            }
            const userId = req.user?.id;
            if (!userId) {
                res.error('User not authenticated', 401);
                return;
            }
            const existingUser = await prisma_client_1.default.users.findFirst({
                where: { id: userId, is_active: 'Y' },
            });
            if (!existingUser || (0, hiddenUsers_config_1.isHiddenUser)(existingUser)) {
                res.error('User not found', 404);
                return;
            }
            const { createdate, updatedate, id, role_id, is_active, employee_id, email, password, depot_ids, ...userData } = req.body;
            console.log('Req.body', req.body);
            let profile_image_url;
            const uploadedFile = req.file;
            if (uploadedFile) {
                if (existingUser.profile_image) {
                    try {
                        const oldFileUrl = new URL(existingUser.profile_image);
                        const fileName = oldFileUrl.pathname.split('/').slice(3).join('/');
                        await (0, blackbaze_1.deleteFile)(fileName);
                    }
                    catch (err) {
                        console.error('Error deleting old profile image:', err);
                    }
                }
                const fileExt = uploadedFile.originalname.split('.').pop();
                const fileName = `profiles/profile_${userId}_${Date.now()}.${fileExt}`;
                try {
                    profile_image_url = await (0, blackbaze_1.uploadFile)(uploadedFile.buffer, fileName, uploadedFile.mimetype);
                }
                catch (err) {
                    console.error('Error uploading new profile image:', err);
                    res.error('Failed to upload profile image', 500);
                    return;
                }
            }
            const updateData = {
                ...userData,
                ...(profile_image_url && { profile_image: profile_image_url }),
                updatedby: userId,
                updatedate: new Date(),
            };
            if (password) {
                updateData.password_hash = await bcrypt_1.default.hash(password, 10);
            }
            if (userData.joining_date) {
                updateData.joining_date = new Date(userData.joining_date);
            }
            if (userData.reporting_to !== undefined &&
                userData.reporting_to !== null) {
                updateData.reporting_to = Number(userData.reporting_to);
            }
            // Parse depot_ids if it's a string
            let parsedDepotIds = [];
            if (depot_ids !== undefined) {
                if (typeof depot_ids === 'string') {
                    if (depot_ids.startsWith('[')) {
                        try {
                            parsedDepotIds = JSON.parse(depot_ids);
                        }
                        catch {
                            parsedDepotIds = [];
                        }
                    }
                    else {
                        parsedDepotIds = depot_ids
                            .split(',')
                            .map((id) => parseInt(id.trim()))
                            .filter((id) => !isNaN(id));
                    }
                }
                else if (Array.isArray(depot_ids)) {
                    parsedDepotIds = depot_ids.map(Number).filter(id => !isNaN(id));
                }
            }
            if (depot_ids !== undefined) {
                await prisma_client_1.default.user_depots.deleteMany({
                    where: { user_id: userId },
                });
                if (parsedDepotIds.length > 0) {
                    await prisma_client_1.default.user_depots.createMany({
                        data: parsedDepotIds.map((depotId) => ({
                            user_id: userId,
                            depot_id: Number(depotId),
                            createdby: userId,
                            createdate: new Date(),
                        })),
                    });
                }
            }
            const finalUser = await prisma_client_1.default.users.findUnique({
                where: { id: userId },
                include: {
                    user_role: true,
                    companies: true,
                    users_depots_users: {
                        include: {
                            user_depots_depot_id: true,
                        },
                    },
                    users: { select: { id: true, name: true, email: true } },
                },
            });
            res.success('Profile updated successfully', serializeUser(finalUser, true, true), 200);
        }
        catch (error) {
            console.error('Error updating user profile:', error);
            res.error(error.message);
        }
    },
    async getUsersDropdown(req, res) {
        try {
            const { search = '', user_id, depot_id, role_name, exclude_sub_users, include_all, } = req.query;
            const includeAll = include_all === 'true';
            const searchLower = search.toLowerCase().trim();
            const userId = user_id ? Number(user_id) : null;
            const depotId = depot_id ? Number(depot_id) : null;
            const userReq = req.user;
            let isScopeRestricted = false;
            let depotIds = [];
            if (!includeAll && userReq && !(0, permissions_config_1.isAdminRole)(userReq.role)) {
                isScopeRestricted = true;
                const userDepots = await prisma_client_1.default.user_depots.findMany({
                    where: { user_id: userReq.id },
                    select: { depot_id: true },
                });
                depotIds = userDepots
                    .map((ud) => ud.depot_id)
                    .filter((id) => id !== null);
            }
            const where = includeAll
                ? {
                    id: { not: 27 },
                }
                : {
                    is_active: 'Y',
                    id: { not: 27 },
                    ...hiddenUsers_config_1.hiddenUsersPrismaFilter,
                };
            if (isScopeRestricted) {
                if (depotIds.length > 0) {
                    where.users_depots_users = {
                        some: {
                            depot_id: { in: depotIds },
                        },
                    };
                }
                else {
                    where.id = -1;
                }
            }
            if (depotId) {
                where.users_depots_users = {
                    some: {
                        depot_id: depotId,
                        is_active: 'Y',
                    },
                };
            }
            if (userId) {
                where.id = userId;
            }
            else {
                if (searchLower) {
                    where.OR = [
                        { name: { contains: searchLower } },
                        { email: { contains: searchLower } },
                        { employee_id: { contains: searchLower } },
                    ];
                }
                if (exclude_sub_users === 'true' || exclude_sub_users === true) {
                    where.sub_inventory_parent_id = null;
                }
            }
            if (role_name) {
                const roles = role_name.split(',').map(r => r.trim());
                const hasContainer = roles.some(r => r.toLowerCase().includes('container') ||
                    r.toLowerCase().includes('group'));
                if (hasContainer) {
                    where.user_role = {
                        OR: [
                            ...(roles.length > 1
                                ? [{ name: { in: roles } }]
                                : [{ name: { contains: roles[0] } }]),
                            { type: 'container' },
                        ],
                    };
                }
                else if (roles.length > 1) {
                    where.user_role = {
                        name: {
                            in: roles,
                        },
                    };
                }
                else {
                    where.user_role = {
                        name: {
                            contains: role_name,
                        },
                    };
                }
            }
            const users = await prisma_client_1.default.users.findMany({
                where,
                select: {
                    id: true,
                    name: true,
                    email: true,
                    employee_id: true,
                    sap_code: true,
                    version: true,
                    user_role: {
                        select: {
                            name: true,
                        },
                    },
                },
                orderBy: {
                    name: 'asc',
                },
                take: 50,
            });
            res.success('Users dropdown fetched successfully', users
                ?.filter(u => !(0, hiddenUsers_config_1.isHiddenUser)(u))
                .map(u => ({
                id: u.id,
                name: u.name,
                code: u.employee_id,
                sap_code: u.sap_code,
                role: u.user_role?.name,
                email: u.email,
                version: u.version ?? null,
            })), 200);
        }
        catch (error) {
            console.error('Error fetching users dropdown:', error);
            res.error(error.message);
        }
    },
    async updateUserLogInst(req, res) {
        try {
            const { user_id, userId, id: bodyId, log_inst, log } = req.body;
            const rawId = req.params.id || user_id || userId || bodyId;
            const id = Number(rawId);
            if (!rawId || isNaN(id)) {
                res.error('User ID is required in params (or body)', 400);
                return;
            }
            const logInstVal = log_inst ?? log;
            if (logInstVal === undefined ||
                logInstVal === null ||
                isNaN(Number(logInstVal))) {
                res.error('log_inst is required in request body and must be a number', 400);
                return;
            }
            const currentUserId = req.user?.id;
            const existingUser = await prisma_client_1.default.users.findUnique({
                where: { id },
            });
            if (!existingUser || (0, hiddenUsers_config_1.isHiddenUser)(existingUser)) {
                res.error('User not found', 404);
                return;
            }
            const newLogInst = Number(logInstVal);
            const updatedUser = await prisma_client_1.default.users.update({
                where: { id },
                data: {
                    log_inst: newLogInst,
                    ...(currentUserId && { updatedby: currentUserId }),
                    updatedate: new Date(),
                },
                select: {
                    id: true,
                    email: true,
                    name: true,
                    employee_id: true,
                    log_inst: true,
                    updatedate: true,
                    updatedby: true,
                },
            });
            res.success('User log_inst updated successfully', updatedUser, 200);
        }
        catch (error) {
            console.error('Error updating user log_inst:', error);
            res.error(error.message);
        }
    },
};
//# sourceMappingURL=user.controller.js.map
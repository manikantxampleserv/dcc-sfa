"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAllPermission = exports.requirePermission = exports.authenticateApiToken = exports.authenticateToken = exports.clearAuthCache = exports.invalidateUserAuthCache = exports.invalidateTokenCache = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const jwt_config_1 = require("../configs/jwt.config");
const permissions_config_1 = require("../configs/permissions.config");
const prisma_client_1 = __importDefault(require("../configs/prisma.client"));
const userWithRoleAndPermissions = {
    user_role: {
        include: {
            roles_permission: {
                include: {
                    permission: true,
                },
            },
        },
    },
};
const INACTIVITY_TIMEOUT_MS = Number(process.env.SESSION_INACTIVITY_TIMEOUT_MS) || 2 * 60 * 60 * 1000;
const AUTH_CACHE_TTL_MS = Number(process.env.AUTH_CACHE_TTL_MS) || 30 * 1000;
const TOKEN_TOUCH_INTERVAL_MS = Number(process.env.TOKEN_ACTIVITY_UPDATE_INTERVAL_MS) || 2 * 60 * 1000;
const AUTH_TOKEN_CACHE_MAX = 5000;
const AUTH_USER_CACHE_MAX = 2000;
const tokenCache = new Map();
const userAuthCache = new Map();
const inFlightTokenLookups = new Map();
const inFlightUserLookups = new Map();
const touchInFlight = new Set();
const getLastActiveMs = (dbToken) => dbToken.updated_date
    ? new Date(dbToken.updated_date).getTime()
    : new Date(dbToken.issued_at || dbToken.created_date || Date.now()).getTime();
const getNormalizedIp = (req) => String(req.ip || req.socket?.remoteAddress || 'unknown').substring(0, 50);
const setBoundedMapEntry = (map, key, value, maxSize) => {
    if (map.has(key)) {
        map.delete(key);
    }
    else if (map.size >= maxSize) {
        const oldestKey = map.keys().next().value;
        if (oldestKey !== undefined) {
            map.delete(oldestKey);
        }
    }
    map.set(key, value);
};
const invalidateTokenCache = (token) => {
    if (!token)
        return;
    tokenCache.delete(token);
    for (const key of inFlightTokenLookups.keys()) {
        if (key.endsWith(`:${token}`)) {
            inFlightTokenLookups.delete(key);
        }
    }
};
exports.invalidateTokenCache = invalidateTokenCache;
const invalidateUserAuthCache = (userId) => {
    if (!userId && userId !== 0)
        return;
    userAuthCache.delete(userId);
    inFlightUserLookups.delete(userId);
    for (const [token, entry] of tokenCache.entries()) {
        if (entry.dbToken?.user_id === userId) {
            tokenCache.delete(token);
        }
    }
};
exports.invalidateUserAuthCache = invalidateUserAuthCache;
const clearAuthCache = () => {
    tokenCache.clear();
    userAuthCache.clear();
    inFlightTokenLookups.clear();
    inFlightUserLookups.clear();
};
exports.clearAuthCache = clearAuthCache;
const getCachedTokenEntry = async (token, userId) => {
    const now = Date.now();
    const cached = tokenCache.get(token);
    if (cached && now - cached.cachedAt < AUTH_CACHE_TTL_MS) {
        if (userId === undefined || cached.dbToken.user_id === userId) {
            tokenCache.delete(token);
            tokenCache.set(token, cached);
            return cached;
        }
    }
    const lookupKey = `${userId ?? 'any'}:${token}`;
    let lookupPromise = inFlightTokenLookups.get(lookupKey);
    if (!lookupPromise) {
        lookupPromise = prisma_client_1.default.api_tokens
            .findFirst({
            where: userId !== undefined ? { token, user_id: userId } : { token },
        })
            .finally(() => {
            inFlightTokenLookups.delete(lookupKey);
        });
        inFlightTokenLookups.set(lookupKey, lookupPromise);
    }
    const dbToken = await lookupPromise;
    if (!dbToken) {
        return null;
    }
    if (userId !== undefined && dbToken.user_id !== userId) {
        return null;
    }
    const entry = {
        dbToken,
        cachedAt: Date.now(),
        lastPersistedTouchAt: getLastActiveMs(dbToken),
        lastPersistedIp: String(dbToken.ip_address || ''),
    };
    setBoundedMapEntry(tokenCache, token, entry, AUTH_TOKEN_CACHE_MAX);
    return entry;
};
const getCachedUserWithPermissions = async (userId) => {
    const now = Date.now();
    const cached = userAuthCache.get(userId);
    if (cached && now - cached.cachedAt < AUTH_CACHE_TTL_MS) {
        userAuthCache.delete(userId);
        userAuthCache.set(userId, cached);
        return cached.user;
    }
    let lookupPromise = inFlightUserLookups.get(userId);
    if (!lookupPromise) {
        lookupPromise = prisma_client_1.default.users
            .findUnique({
            where: { id: userId },
            include: userWithRoleAndPermissions,
        })
            .finally(() => {
            inFlightUserLookups.delete(userId);
        });
        inFlightUserLookups.set(userId, lookupPromise);
    }
    const user = await lookupPromise;
    if (user) {
        setBoundedMapEntry(userAuthCache, userId, { user, cachedAt: Date.now() }, AUTH_USER_CACHE_MAX);
    }
    return user;
};
const touchTokenActivityIfNeeded = (entry, clientIp) => {
    const tokenId = entry.dbToken.id;
    const now = Date.now();
    const shouldUpdate = clientIp !== entry.lastPersistedIp ||
        now - entry.lastPersistedTouchAt >= TOKEN_TOUCH_INTERVAL_MS;
    if (!shouldUpdate || touchInFlight.has(tokenId)) {
        return;
    }
    touchInFlight.add(tokenId);
    const updatedDate = new Date(now);
    void prisma_client_1.default.api_tokens
        .update({
        where: { id: tokenId },
        data: {
            ip_address: clientIp,
            updated_date: updatedDate,
        },
    })
        .then(() => {
        const current = tokenCache.get(entry.dbToken.token);
        if (current && current.dbToken.id === tokenId) {
            current.lastPersistedTouchAt = now;
            current.lastPersistedIp = clientIp;
            current.dbToken = {
                ...current.dbToken,
                ip_address: clientIp,
                updated_date: updatedDate,
            };
        }
    })
        .catch(err => {
        console.error('Error updating token usage:', err);
    })
        .finally(() => {
        touchInFlight.delete(tokenId);
    });
};
const authenticateToken = async (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) {
        return res.status(401).json({ error: 'access_token_missing' });
    }
    try {
        const decoded = jsonwebtoken_1.default.verify(token, jwt_config_1.jwtConfig.secret);
        const tokenEntry = await getCachedTokenEntry(token, decoded.id);
        const dbToken = tokenEntry?.dbToken ?? null;
        if (dbToken && tokenEntry) {
            if (dbToken.is_revoked === true) {
                return res.status(401).json({
                    error: 'token_revoked',
                    message: 'This token has been revoked. Please login again.',
                });
            }
            if (dbToken.is_active !== 'Y') {
                return res.status(401).json({
                    error: 'token_inactive',
                    message: 'This token is not active. Please login again.',
                });
            }
            if (dbToken.expires_at && new Date(dbToken.expires_at) < new Date()) {
                return res.status(401).json({
                    error: 'token_expired',
                    message: 'This token has expired. Please login again.',
                });
            }
            const lastActive = getLastActiveMs(dbToken);
            const isPermanentToken = dbToken.token_type === 'Permanent' ||
                dbToken.token_type === 'Service' ||
                dbToken.token_type === 'API_KEY';
            if (!isPermanentToken &&
                Date.now() - lastActive > INACTIVITY_TIMEOUT_MS) {
                try {
                    await prisma_client_1.default.api_tokens.update({
                        where: { id: dbToken.id },
                        data: {
                            is_active: 'N',
                            is_revoked: true,
                            updated_date: new Date(),
                        },
                    });
                }
                catch (updateErr) {
                    console.error('Error revoking inactive token:', updateErr);
                }
                finally {
                    (0, exports.invalidateTokenCache)(token);
                }
                return res.status(401).json({
                    error: 'session_inactive_timeout',
                    message: 'Session expired due to 2 hours of inactivity. Please login again.',
                });
            }
            touchTokenActivityIfNeeded(tokenEntry, getNormalizedIp(req));
        }
        const user = await getCachedUserWithPermissions(decoded.id);
        if (!user || !user.user_role || user.is_active !== 'Y') {
            return res.status(401).json({ error: 'user_not_found_or_inactive' });
        }
        req.user = {
            id: user.id,
            email: user.email,
            employee_id: user.employee_id,
            name: user.name,
            role: user.user_role.name,
            version: user.version ?? null,
            permissions: user.user_role.roles_permission
                .filter((rp) => rp.is_active === 'Y' && rp.permission?.is_active === 'Y')
                .map((rp) => rp.permission.name),
            parent_id: user.parent_id,
            depot_id: user.depot_id,
            zone_id: user.zone_id,
        };
        req.token = token;
        req.dbToken = dbToken;
        next();
    }
    catch (err) {
        console.error('JWT error:', err);
        return res.status(401).json({ error: 'invalid_or_expired_token' });
    }
};
exports.authenticateToken = authenticateToken;
const authenticateApiToken = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];
        if (!token) {
            return res.status(401).json({
                success: false,
                error: 'api_token_missing',
                message: 'API token is required',
            });
        }
        const tokenEntry = await getCachedTokenEntry(token);
        const apiToken = tokenEntry?.dbToken ?? null;
        if (!apiToken || !tokenEntry) {
            return res.status(401).json({
                success: false,
                error: 'invalid_token',
                message: 'API token not found',
            });
        }
        if (apiToken.is_revoked === true) {
            return res.status(401).json({
                success: false,
                error: 'token_revoked',
                message: 'This API token has been revoked',
            });
        }
        if (apiToken.is_active !== 'Y') {
            return res.status(401).json({
                success: false,
                error: 'token_inactive',
                message: 'This API token is not active',
            });
        }
        if (apiToken.expires_at && new Date(apiToken.expires_at) < new Date()) {
            return res.status(401).json({
                success: false,
                error: 'token_expired',
                message: 'This API token has expired',
            });
        }
        const lastActiveApiToken = getLastActiveMs(apiToken);
        if (Date.now() - lastActiveApiToken > INACTIVITY_TIMEOUT_MS) {
            try {
                await prisma_client_1.default.api_tokens.update({
                    where: { id: apiToken.id },
                    data: {
                        is_active: 'N',
                        is_revoked: true,
                        updated_date: new Date(),
                    },
                });
            }
            catch (updateErr) {
                console.error('Error revoking inactive API token:', updateErr);
            }
            finally {
                (0, exports.invalidateTokenCache)(token);
            }
            return res.status(401).json({
                success: false,
                error: 'session_inactive_timeout',
                message: 'Session expired due to 2 hours of inactivity. Please login again.',
            });
        }
        const user = await getCachedUserWithPermissions(apiToken.user_id);
        if (!user || user.is_active !== 'Y') {
            return res.status(401).json({
                success: false,
                error: 'user_inactive',
                message: 'User account is not active',
            });
        }
        if (!user.user_role) {
            return res.status(401).json({
                success: false,
                error: 'no_role_assigned',
                message: 'User has no role assigned',
            });
        }
        touchTokenActivityIfNeeded(tokenEntry, getNormalizedIp(req));
        req.user = {
            id: user.id,
            email: user.email,
            employee_id: user.employee_id,
            name: user.name,
            role: user.user_role.name,
            version: user.version ?? null,
            permissions: user.user_role.roles_permission
                .filter((rp) => rp.is_active === 'Y' && rp.permission?.is_active === 'Y')
                .map((rp) => rp.permission.name),
            parent_id: user.parent_id,
            depot_id: user.depot_id,
            zone_id: user.zone_id,
        };
        req.token = token;
        req.apiToken = {
            ...apiToken,
            users_api_tokens_user_idTousers: user,
        };
        next();
    }
    catch (error) {
        console.error('API Token Authentication Error:', error);
        return res.status(500).json({
            success: false,
            error: 'authentication_failed',
            message: 'Failed to authenticate API token',
        });
    }
};
exports.authenticateApiToken = authenticateApiToken;
/**
 * @function requirePermission
 * @description Middleware to require any of the specified module/action permissions
 * @description Dynamically builds permission names from module and action
 * @param {PermissionItem[]} permissions - Array of {module, action} objects
 * @returns {Function} Express middleware function
 */
const requirePermission = (permissions) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'authentication_required' });
        }
        if (req.query.limit &&
            (Number(req.query.limit) > 100 ||
                Number(req.query.limit) === 5 ||
                Number(req.query.limit) === 50 ||
                Number(req.query.limit) === 100)) {
            return next();
        }
        if ((0, permissions_config_1.isAdminRole)(req.user.role)) {
            return next();
        }
        if (req.user.permissions.includes('*')) {
            return next();
        }
        const hasRequiredPermission = (0, permissions_config_1.hasAnyModulePermissions)(req.user.permissions, permissions);
        if (!hasRequiredPermission) {
            const requiredPermissions = permissions.map(p => (0, permissions_config_1.buildPermissionName)(p.module, p.action));
            const userFriendlyMessage = (0, permissions_config_1.formatPermissionErrorMessage)(permissions);
            return res.status(403).json({
                success: false,
                message: userFriendlyMessage,
                // error: 'access_denied',
                error: userFriendlyMessage,
                required_permissions: requiredPermissions,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        }
        next();
    };
};
exports.requirePermission = requirePermission;
/**
 * @function requireAllPermission
 * @description Middleware to require all of the specified module/action permissions
 * @description Dynamically builds permission names from module and action
 * @param {PermissionItem[]} permissions - Array of {module, action} objects
 * @returns {Function} Express middleware function
 */
const requireAllPermission = (permissions) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'authentication_required' });
        }
        if ((0, permissions_config_1.isAdminRole)(req.user.role)) {
            return next();
        }
        if (req.user.permissions.includes('*')) {
            return next();
        }
        const hasAllRequired = (0, permissions_config_1.hasAllModulePermissions)(req.user.permissions, permissions);
        if (!hasAllRequired) {
            const requiredPermissions = permissions.map(p => (0, permissions_config_1.buildPermissionName)(p.module, p.action));
            const userFriendlyMessage = (0, permissions_config_1.formatPermissionErrorMessage)(permissions);
            return res.status(403).json({
                success: false,
                message: userFriendlyMessage,
                error: 'access_denied',
                required_permissions: requiredPermissions,
                meta: {
                    timestamp: new Date().toISOString(),
                },
            });
        }
        next();
    };
};
exports.requireAllPermission = requireAllPermission;
//# sourceMappingURL=auth.middleware.js.map
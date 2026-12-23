"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createApp = void 0;
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const express_1 = __importDefault(require("express"));
const path_1 = require("path");
const customerCategoryAssignment_job_1 = require("./jobs/customerCategoryAssignment.job");
const monthlyActiveUsersReport_job_1 = require("./jobs/monthlyActiveUsersReport.job");
const revokedTokensCleanup_job_1 = require("./jobs/revokedTokensCleanup.job");
const response_middleware_1 = require("./middlewares/response.middleware");
const errorLogger_middleware_1 = require("./middlewares/errorLogger.middleware");
const routes_1 = __importDefault(require("./routes"));
const possiblePaths = [
    (0, path_1.resolve)(process.cwd(), '.env'),
    (0, path_1.resolve)(__dirname, '../.env'),
    (0, path_1.resolve)(__dirname, '../../../.env'),
    '.env',
];
for (const path of possiblePaths) {
    try {
        const result = dotenv_1.default.config({ path, quiet: true });
        if (result.error) {
            continue;
        }
        if (process.env.DATABASE_URL) {
            break;
        }
    }
    catch (error) {
        continue;
    }
}
/**
 * Creates and configures the Express application
 * @returns {Promise<Application>} Configured Express application
 */
const createApp = async () => {
    const app = (0, express_1.default)();
    app.set('trust proxy', true);
    app.use(express_1.default.json({ limit: '10mb' }));
    app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
    app.use((0, cookie_parser_1.default)());
    // app.use(cors({ origin: '*', credentials: true }));
    app.use((0, cors_1.default)({
        origin: (_origin, callback) => callback(null, true),
        credentials: true,
        maxAge: 86400,
    }));
    app.use(response_middleware_1.responseHandler);
    app.use(errorLogger_middleware_1.errorLogger);
    app.use('/api', routes_1.default);
    (0, customerCategoryAssignment_job_1.scheduleCustomerCategoryAssignment)();
    (0, monthlyActiveUsersReport_job_1.scheduleMonthlyActiveUsersReport)();
    (0, revokedTokensCleanup_job_1.scheduleRevokedTokensCleanup)();
    return app;
};
exports.createApp = createApp;
//# sourceMappingURL=app.js.map
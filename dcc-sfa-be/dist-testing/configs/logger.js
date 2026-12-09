"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const winston_1 = require("winston");
const logsDir = path_1.default.resolve(process.cwd(), 'logs');
if (!fs_1.default.existsSync(logsDir)) {
    fs_1.default.mkdirSync(logsDir, { recursive: true });
}
const COLORS = {
    info: '\x1b[34m',
    warn: '\x1b[33m',
    error: '\x1b[31m',
    success: '\x1b[32m',
    debug: '\x1b[36m',
    default: '\x1b[37m',
};
const RESET = '\x1b[0m';
const { combine, timestamp, printf, errors } = winston_1.format;
const consoleFormat = printf(({ level, message, stack }) => {
    const color = COLORS[level] || COLORS.default;
    const coloredLevel = `${color}[${level}] ${stack || message}${RESET}`;
    return `${coloredLevel}`;
});
const fileFormat = printf(({ level, message, timestamp: ts, stack }) => {
    return `${ts} [${level}] ${stack || message}`;
});
const customLevels = {
    levels: {
        error: 0,
        warn: 1,
        success: 2,
        info: 3,
        debug: 4,
    },
    colors: {
        error: 'red',
        warn: 'yellow',
        success: 'green',
        info: 'blue',
        debug: 'cyan',
    },
};
const logger = (0, winston_1.createLogger)({
    levels: customLevels.levels,
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    format: combine(timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), errors({ stack: true })),
    transports: [
        new winston_1.transports.Console({
            format: consoleFormat,
        }),
        new winston_1.transports.File({
            filename: path_1.default.join(logsDir, 'combined.log'),
            format: fileFormat,
            maxsize: 10 * 1024 * 1024,
            maxFiles: 5,
        }),
        new winston_1.transports.File({
            filename: path_1.default.join(logsDir, 'error.log'),
            level: 'error',
            format: fileFormat,
            maxsize: 10 * 1024 * 1024,
            maxFiles: 5,
        }),
    ],
    exitOnError: false,
});
logger.success = function (message) {
    this.log({ level: 'success', message });
};
exports.default = logger;
//# sourceMappingURL=logger.js.map
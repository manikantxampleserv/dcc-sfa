import fs from 'fs';
import path from 'path';
import {
  createLogger,
  format,
  transports,
  Logger as WinstonLogger,
} from 'winston';

const logsDir = path.resolve(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

export interface CustomLogger extends WinstonLogger {
  success: (message: string) => void;
}

const COLORS: Record<string, string> = {
  info: '\x1b[34m',
  warn: '\x1b[33m',
  error: '\x1b[31m',
  success: '\x1b[32m',
  debug: '\x1b[36m',
  default: '\x1b[37m',
};
const RESET = '\x1b[0m';

const { combine, timestamp, printf, errors } = format;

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

const logger: CustomLogger = createLogger({
  levels: customLevels.levels,
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: combine(
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    errors({ stack: true })
  ),
  transports: [
    new transports.Console({
      format: consoleFormat,
    }),
    new transports.File({
      filename: path.join(logsDir, 'combined.log'),
      format: fileFormat,
      maxsize: 10 * 1024 * 1024,
      maxFiles: 5,
    }),
    new transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      format: fileFormat,
      maxsize: 10 * 1024 * 1024,
      maxFiles: 5,
    }),
  ],
  exitOnError: false,
}) as CustomLogger;

logger.success = function (message: string) {
  this.log({ level: 'success', message });
};

export default logger;

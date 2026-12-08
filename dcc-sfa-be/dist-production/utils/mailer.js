"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendBulkEmails = exports.sendEmail = exports.sendEmailWithResult = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
const logger_1 = __importDefault(require("../configs/logger"));
const prisma_client_1 = __importDefault(require("../configs/prisma.client"));
const getSMTPConfig = async (log_inst) => {
    try {
        let company = null;
        if (log_inst) {
            company = await prisma_client_1.default.companies.findFirst({
                where: {
                    log_inst: log_inst,
                    is_active: 'Y',
                },
                select: {
                    smtp_host: true,
                    smtp_port: true,
                    smtp_username: true,
                    smtp_password: true,
                    smtp_mail_from_address: true,
                    smtp_mail_from_name: true,
                },
            });
        }
        if (!company) {
            company = await prisma_client_1.default.companies.findFirst({
                where: { is_active: 'Y' },
                select: {
                    smtp_host: true,
                    smtp_port: true,
                    smtp_username: true,
                    smtp_password: true,
                    smtp_mail_from_address: true,
                    smtp_mail_from_name: true,
                },
                orderBy: { id: 'asc' },
            });
        }
        if (company?.smtp_host &&
            company?.smtp_port &&
            company?.smtp_username &&
            company?.smtp_password) {
            console.log('Using SMTP configuration from company table');
            return {
                host: company.smtp_host,
                port: Number(company.smtp_port),
                username: company.smtp_username,
                password: company.smtp_password,
                fromAddress: company.smtp_mail_from_address || company.smtp_username,
                fromName: company.smtp_mail_from_name || 'DCC SFA System',
            };
        }
        const envHost = process.env.MAIL_HOST || process.env.SMTP_HOST;
        const envPort = process.env.MAIL_PORT || process.env.SMTP_PORT;
        const envUser = process.env.MAIL_USERNAME || process.env.SMTP_USERNAME;
        const envPass = process.env.MAIL_PASSWORD || process.env.SMTP_PASSWORD;
        const envFrom = process.env.MAIL_FROM_ADDRESS || envUser;
        const envFromName = process.env.MAIL_FROM_NAME || 'DCC SFA System';
        if (envHost && envPort && envUser && envPass) {
            console.log('Using SMTP configuration from environment variables (.env)');
            return {
                host: envHost,
                port: Number(envPort),
                username: envUser,
                password: envPass,
                fromAddress: envFrom || envUser,
                fromName: envFromName,
            };
        }
        console.warn('SMTP configuration missing or incomplete in companies table and environment variables. Email will not be sent.');
        return null;
    }
    catch (error) {
        console.error('Error fetching SMTP config from database:', error);
        return null;
    }
};
const createTransporter = (config) => {
    return nodemailer_1.default.createTransport({
        host: config.host,
        port: config.port,
        secure: config.port === 465,
        auth: {
            user: config.username,
            pass: config.password,
        },
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 20000,
        tls: {
            rejectUnauthorized: false,
        },
    });
};
const saveEmailRequestLog = async (params) => {
    try {
        await prisma_client_1.default.request_logs.create({
            data: {
                service: 'mailer',
                endpoint: 'mailer/sendEmail',
                method: 'EMAIL',
                payload: JSON.stringify({
                    to: params.to,
                    cc: params.cc,
                    subject: params.subject,
                    smtp_host: params.host,
                }),
                response: params.response,
                status_code: params.statusCode,
                user_id: params.userId || null,
            },
        });
    }
    catch (logErr) {
        logger_1.default.error(`Failed to persist email request log: ${logErr.message}`);
    }
};
const sendEmailWithResult = async (emailData) => {
    const { to, subject, html, cc, bcc, attachments, createdby, log_inst } = emailData;
    if (subject === '__SKIP_EMAIL__' || html === '__SKIP_EMAIL__') {
        const reason = 'Template not found';
        logger_1.default.warn('Skipping email send as template was not found.');
        await saveEmailRequestLog({
            to,
            cc,
            subject,
            statusCode: 204,
            response: JSON.stringify({ status: 'skipped', reason }),
            userId: createdby,
        });
        return { success: false, reason };
    }
    let smtpHost;
    try {
        const config = await getSMTPConfig(log_inst);
        if (!config) {
            const reason = 'SMTP configuration missing in companies table and .env';
            logger_1.default.warn('Skipping email send: SMTP details are missing in companies table and .env. Workflow will continue.');
            await saveEmailRequestLog({
                to,
                cc,
                subject,
                statusCode: 500,
                response: JSON.stringify({
                    status: 'failed',
                    reason,
                }),
                userId: createdby,
            });
            return { success: false, reason };
        }
        smtpHost = config.host;
        const transporter = createTransporter(config);
        logger_1.default.info(`SMTP Configuration: host=${config.host}, port=${config.port}, user=${config.username}, from=${config.fromAddress}`);
        await transporter.verify();
        logger_1.default.info('SMTP connection verified');
        const info = await transporter.sendMail({
            from: `"${config.fromName}" <${config.fromAddress}>`,
            to: Array.isArray(to) ? to.join(', ') : to,
            cc: cc ? (Array.isArray(cc) ? cc.join(', ') : cc) : undefined,
            bcc: bcc ? (Array.isArray(bcc) ? bcc.join(', ') : bcc) : undefined,
            subject,
            html,
            attachments,
        });
        logger_1.default.info(`Email sent successfully (Message ID: ${info.messageId}, To: ${Array.isArray(to) ? to.join(', ') : to}, Subject: ${subject})`);
        await saveEmailRequestLog({
            to,
            cc,
            subject,
            statusCode: 200,
            response: JSON.stringify({ status: 'sent', messageId: info.messageId }),
            host: smtpHost,
            userId: createdby,
        });
        return { success: true, messageId: info.messageId };
    }
    catch (error) {
        const reason = error?.message || 'Unknown email error';
        logger_1.default.error(`Email sending failed: ${reason}`, error);
        await saveEmailRequestLog({
            to,
            cc,
            subject,
            statusCode: 500,
            response: JSON.stringify({ status: 'failed', reason }),
            host: smtpHost,
            userId: createdby,
        });
        try {
            await prisma_client_1.default.error_logs.create({
                data: {
                    message: `Email sending failed: ${reason}`,
                    stack: error.stack || null,
                    path: 'mailer/sendEmail',
                    method: 'EMAIL',
                    body: JSON.stringify({ to, cc, subject }),
                    user_id: createdby || null,
                },
            });
        }
        catch (logErr) {
            logger_1.default.error(`Failed to persist email error log: ${logErr.message}`);
        }
        return { success: false, reason };
    }
};
exports.sendEmailWithResult = sendEmailWithResult;
const sendEmail = async (emailData) => {
    const result = await (0, exports.sendEmailWithResult)(emailData);
    return result.success;
};
exports.sendEmail = sendEmail;
const sendBulkEmails = async (emails) => {
    let success = 0;
    let failed = 0;
    for (const email of emails) {
        const result = await (0, exports.sendEmail)(email);
        if (result) {
            success++;
        }
        else {
            failed++;
        }
        await new Promise(resolve => setTimeout(resolve, 2000));
    }
    console.log(` Bulk email sending complete: ${success} sent, ${failed} failed`);
    return { success, failed };
};
exports.sendBulkEmails = sendBulkEmails;
exports.default = exports.sendEmail;
//# sourceMappingURL=mailer.js.map
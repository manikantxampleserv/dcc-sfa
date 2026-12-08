import nodemailer from 'nodemailer';
import logger from '../configs/logger';
import prisma from '../configs/prisma.client';

interface EmailData {
  to: string | string[];
  subject: string;
  html: string;
  cc?: string | string[];
  bcc?: string | string[];
  attachments?: Array<{
    filename: string;
    path?: string;
    content?: Buffer | string;
  }>;
  createdby?: number;
  log_inst?: number;
}

interface SMTPConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  fromAddress: string;
  fromName: string;
}

const getSMTPConfig = async (log_inst?: number): Promise<SMTPConfig | null> => {
  try {
    let company: any = null;

    if (log_inst) {
      company = await prisma.companies.findFirst({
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
      company = await prisma.companies.findFirst({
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

    if (
      company?.smtp_host &&
      company?.smtp_port &&
      company?.smtp_username &&
      company?.smtp_password
    ) {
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

    console.warn(
      'SMTP configuration missing or incomplete in companies table and environment variables. Email will not be sent.'
    );
    return null;
  } catch (error) {
    console.error('Error fetching SMTP config from database:', error);
    return null;
  }
};

const createTransporter = (config: SMTPConfig) => {
  return nodemailer.createTransport({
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

const saveEmailRequestLog = async (params: {
  to: string | string[];
  cc?: string | string[];
  subject: string;
  statusCode: number;
  response: string;
  host?: string;
  userId?: number;
}) => {
  try {
    await prisma.request_logs.create({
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
  } catch (logErr: any) {
    logger.error(`Failed to persist email request log: ${logErr.message}`);
  }
};

export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  reason?: string;
}

export const sendEmailWithResult = async (
  emailData: EmailData
): Promise<SendEmailResult> => {
  const { to, subject, html, cc, bcc, attachments, createdby, log_inst } =
    emailData;

  if (subject === '__SKIP_EMAIL__' || html === '__SKIP_EMAIL__') {
    const reason = 'Template not found';
    logger.warn('Skipping email send as template was not found.');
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

  let smtpHost: string | undefined;

  try {
    const config = await getSMTPConfig(log_inst);
    if (!config) {
      const reason = 'SMTP configuration missing in companies table and .env';
      logger.warn(
        'Skipping email send: SMTP details are missing in companies table and .env. Workflow will continue.'
      );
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

    logger.info(
      `SMTP Configuration: host=${config.host}, port=${config.port}, user=${config.username}, from=${config.fromAddress}`
    );

    await transporter.verify();
    logger.info('SMTP connection verified');

    const info = await transporter.sendMail({
      from: `"${config.fromName}" <${config.fromAddress}>`,
      to: Array.isArray(to) ? to.join(', ') : to,
      cc: cc ? (Array.isArray(cc) ? cc.join(', ') : cc) : undefined,
      bcc: bcc ? (Array.isArray(bcc) ? bcc.join(', ') : bcc) : undefined,
      subject,
      html,
      attachments,
    });

    logger.info(
      `Email sent successfully (Message ID: ${info.messageId}, To: ${Array.isArray(to) ? to.join(', ') : to}, Subject: ${subject})`
    );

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
  } catch (error: any) {
    const reason = error?.message || 'Unknown email error';
    logger.error(`Email sending failed: ${reason}`, error);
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
      await prisma.error_logs.create({
        data: {
          message: `Email sending failed: ${reason}`,
          stack: error.stack || null,
          path: 'mailer/sendEmail',
          method: 'EMAIL',
          body: JSON.stringify({ to, cc, subject }),
          user_id: createdby || null,
        },
      });
    } catch (logErr: any) {
      logger.error(`Failed to persist email error log: ${logErr.message}`);
    }
    return { success: false, reason };
  }
};

export const sendEmail = async (emailData: EmailData): Promise<boolean> => {
  const result = await sendEmailWithResult(emailData);
  return result.success;
};

export const sendBulkEmails = async (
  emails: EmailData[]
): Promise<{ success: number; failed: number }> => {
  let success = 0;
  let failed = 0;

  for (const email of emails) {
    const result = await sendEmail(email);
    if (result) {
      success++;
    } else {
      failed++;
    }

    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  console.log(
    ` Bulk email sending complete: ${success} sent, ${failed} failed`
  );

  return { success, failed };
};

export default sendEmail;

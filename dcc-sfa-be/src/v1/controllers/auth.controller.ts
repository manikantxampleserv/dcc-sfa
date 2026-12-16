import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { jwtConfig } from '../../configs/jwt.config';
import prisma from '../../configs/prisma.client';
import { getClientIP } from '../../utils/ipUtils';
import { sendEmail } from '../../utils/mailer';
import {
  generateOTP,
  isValidEmail,
  storeOTP,
  verifyOTP,
} from '../../utils/otp.util';

const truncateString = (str: string | undefined, maxLength: number): string => {
  if (!str) return 'Unknown';
  return str.length > maxLength ? str.substring(0, maxLength) : str;
};

const generateTokens = (user: any) => {
  const payload = {
    id: user.id,
    email: user.email,
    employee_id: user.employee_id,
    role: user.user_role?.name || user.role,
    parent_id: user.parent_id,
    depot_id: user.depot_id,
    zone_id: user.zone_id,
  };

  const { expiresAt, expiresInSeconds } = jwtConfig.getNext1130PM();

  const accessToken = jwt.sign(payload, jwtConfig.secret, {
    expiresIn: expiresInSeconds,
  });

  // const refreshToken = jwt.sign({ id: user.id }, jwtConfig.secret, {
  //   expiresIn: jwtConfig.refreshExpiresIn,
  // });

  const refreshToken = jwt.sign(
    {
      id: user.id,
      sessionExpiresAt: expiresAt.getTime(),
    },
    jwtConfig.secret,
    {
      expiresIn: jwtConfig.refreshExpiresIn,
    }
  );

  return { accessToken, refreshToken, expiresAt, expiresInSeconds };
};

export const register = async (req: any, res: any) => {
  try {
    const { email, password, name, role_id, parent_id, employee_id } = req.body;

    const existing = await prisma.users.findFirst({ where: { email } });
    if (existing) {
      return res.error('Email already exists', 400);
    }

    if (employee_id) {
      const existingEmployeeId = await prisma.users.findFirst({
        where: { employee_id },
      });
      if (existingEmployeeId) {
        return res.error('Employee ID already exists', 400);
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.users.create({
      data: {
        email,
        password_hash: hashedPassword,
        name,
        role_id: role_id || 1,
        parent_id: parent_id ?? null,
        employee_id: employee_id || null,
        createdby: 0,
        createdate: new Date(),
        is_active: 'Y',
      },
      include: {
        user_role: true,
      },
    });

    return res.success(
      'User registered successfully',
      {
        id: user.id,
        email: user.email,
        role: user.user_role?.name,
        name: user.name,
      },
      201
    );
  } catch (error) {
    console.error(error);
    return res.error('Registration failed', 500);
  }
};

const TURNSTILE_VERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const TURNSTILE_TIMEOUT_MS = 10_000;

interface TurnstileVerifyResponse {
  success?: boolean;
  'error-codes'?: string[];
}

/**
 * Verifies a Cloudflare Turnstile response token against Cloudflare's siteverify endpoint.
 */
const verifyTurnstileToken = async (
  token: string,
  remoteIp?: string
): Promise<boolean> => {
  const secretKey = process.env.TURNSTILE_SECRET_KEY;
  if (!secretKey) {
    console.error('TURNSTILE_SECRET_KEY is not configured');
    return false;
  }

  try {
    const formData = new URLSearchParams();
    formData.append('secret', secretKey);
    formData.append('response', token);
    if (remoteIp && remoteIp !== 'Unknown') {
      formData.append('remoteip', remoteIp);
    }

    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData.toString(),
      signal: AbortSignal.timeout(TURNSTILE_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.warn(
        `Turnstile siteverify HTTP error: ${response.status} ${response.statusText}`
      );
      return false;
    }

    const data = (await response.json()) as TurnstileVerifyResponse;
    if (!data.success) {
      console.warn('Turnstile verification failed:', data['error-codes'] ?? []);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Turnstile verification error:', error);
    return false;
  }
};

export const login = async (req: any, res: any) => {
  try {
    const {
      email,
      username,
      password,
      platform,
      version,
      app_version,
      captchaToken,
    } = req.body;

    if (platform === 'web') {
      if (!captchaToken || typeof captchaToken !== 'string') {
        return res.error('CAPTCHA verification is required', 400);
      }
      const isCaptchaValid = await verifyTurnstileToken(
        captchaToken,
        getClientIP(req)
      );
      if (!isCaptchaValid) {
        return res.error('CAPTCHA verification failed. Please try again.', 400);
      }
    }

    if (!password) {
      return res.error('Password is required', 400);
    }

    const identifier = email || username;

    if (!identifier) {
      return res.error('Email or username is required', 400);
    }

    if (typeof identifier !== 'string') {
      return res.error('Email/username must be a string', 400);
    }

    if (typeof password !== 'string') {
      return res.error('Password must be a string', 400);
    }

    if (platform && !['mobile', 'web'].includes(platform)) {
      return res.error('Invalid platform. Must be "mobile" or "web"', 400);
    }

    const user = await prisma.users.findFirst({
      where: {
        OR: [{ email: identifier }, { employee_id: identifier }],
      },
      include: {
        user_role: true,
      },
    });

    if (!user) {
      console.log(
        `Failed login attempt for unknown user: ${identifier} from IP: ${getClientIP(req)}`
      );
      return res.error('User not found', 404);
    }

    const incomingVersion = version || app_version || req.get('X-App-Version');
    const appVersionStr = incomingVersion
      ? truncateString(incomingVersion, 50)
      : '1.0.0';
    const userVersionStr = incomingVersion
      ? truncateString(incomingVersion, 100)
      : user.version;

    if (user.platform) {
      if (!platform) {
        return res.error(
          'Platform is required for this account. This account is restricted to specific platform access.',
          400
        );
      }

      if (user.platform !== platform) {
        return res.error(
          `Access denied: This account is restricted to ${user.platform} only. Cannot login from ${platform}.`,
          400
        );
      }
    }

    if (user.is_active !== 'Y') {
      try {
        const userAgent = req.get('User-Agent') || 'Unknown';
        await prisma.login_history.create({
          data: {
            user_id: user.id,
            login_time: new Date(),
            ip_address: truncateString(getClientIP(req), 50),
            device_info: truncateString(userAgent, 255),
            os_info: truncateString(userAgent, 100),
            app_version: appVersionStr,
            login_status: 'failed',
            failure_reason: 'Account inactive',
            is_active: 'Y',
            createdate: new Date(),
            createdby: user.id,
          },
        });
      } catch (error) {
        console.error('Error creating failed login history:', error);
      }

      return res.error(
        'Your account is inactive. Please contact administrator to activate your account.',
        400
      );
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      try {
        const userAgent = req.get('User-Agent') || 'Unknown';
        await prisma.login_history.create({
          data: {
            user_id: user.id,
            login_time: new Date(),
            ip_address: truncateString(getClientIP(req), 50),
            device_info: truncateString(userAgent, 255),
            os_info: truncateString(userAgent, 100),
            app_version: appVersionStr,
            login_status: 'failed',
            failure_reason: 'Invalid credentials',
            is_active: 'Y',
            createdate: new Date(),
            createdby: user.id,
          },
        });
      } catch (error) {
        console.error('Error creating failed login history:', error);
      }
      return res.error('Invalid credentials', 400);
    }

    if (platform === 'mobile') {
      const existingSession = await prisma.api_tokens.findFirst({
        where: {
          user_id: user.id,
          is_active: 'Y',
          is_revoked: false,
          expires_at: {
            gt: new Date(),
          },
        },
      });

      const confirmLogin =
        req.body.confirmLogin === true || req.body.confirmLogin === 'true';

      if (existingSession) {
        if (!confirmLogin) {
          return res.status(409).json({
            success: false,
            code: 'ACTIVE_SESSION_EXISTS',
            message: 'You are already logged in on another device.',
            data: {
              device_id: existingSession.device_id,
              issued_at: existingSession.issued_at,
            },
          });
        }

        await prisma.api_tokens.updateMany({
          where: {
            user_id: user.id,
            is_active: 'Y',
            is_revoked: false,
          },
          data: {
            is_revoked: true,
            is_active: 'N',
            updated_date: new Date(),
            updated_by: user.id,
          },
        });

        await prisma.login_history.updateMany({
          where: {
            user_id: user.id,
            logout_time: null,
            login_status: 'success',
          },
          data: {
            logout_time: new Date(),
            updatedate: new Date(),
            updatedby: user.id,
          },
        });
      }
    }
    const { accessToken, refreshToken, expiresAt, expiresInSeconds } =
      generateTokens(user);

    const userAgent = req.get('User-Agent') || 'Unknown';
    const clientIP = getClientIP(req);

    await prisma.api_tokens.create({
      data: {
        user_id: user.id,
        token: accessToken,
        token_type: 'Bearer',
        issued_at: new Date(),
        expires_at: expiresAt,
        device_id: truncateString(userAgent, 100),
        ip_address: truncateString(clientIP, 50),
        is_active: 'Y',
        created_by: user.id,
        created_date: new Date(),
      },
    });

    try {
      await prisma.users.update({
        where: { id: user.id },
        data: {
          last_login: new Date(),
          ...(incomingVersion ? { version: userVersionStr } : {}),
        },
      });

      await prisma.login_history.create({
        data: {
          user_id: user.id,
          login_time: new Date(),
          ip_address: truncateString(clientIP, 50),
          device_info: truncateString(userAgent, 255),
          os_info: truncateString(userAgent, 100),
          app_version: appVersionStr,
          login_status: 'success',
          is_active: 'Y',
          createdate: new Date(),
          createdby: user.id,
        },
      });
    } catch (error) {
      console.error('Error updating login info:', error);
    }

    return res.success('Login successful', {
      user: {
        id: user.id,
        email: user.email,
        role: user.user_role.name,
        name: user.name,
        version: userVersionStr,
      },
      version: userVersionStr,
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: expiresInSeconds,
    });
  } catch (error: any) {
    console.error('Login error:', error);

    if (
      error?.message?.includes('connection pool') ||
      error?.message?.includes('timeout')
    ) {
      return res.error(
        'Request Time Out. Please check your VPN connection.',
        503
      );
    }

    if (error?.code === 'P2002') {
      return res.error('Database constraint violation. Please try again.', 500);
    }

    if (error?.code === 'P2025') {
      return res.error('Database record not found. Please try again.', 404);
    }

    if (!req.body?.password) {
      return res.error('Password is required', 400);
    }

    const errorMessage =
      error?.message || 'An unexpected error occurred during login';
    return res.error(`Login failed: ${errorMessage}`, 500);
  }
};
export const logout = async (req: any, res: any) => {
  try {
    if (!req.token || !req.user) {
      return res.error('No active session', 400);
    }

    await prisma.api_tokens.updateMany({
      where: {
        token: req.token,
        user_id: req.user.id,
      },
      data: {
        is_revoked: true,
        updated_date: new Date(),
        updated_by: req.user.id,
      },
    });

    await prisma.login_history.updateMany({
      where: {
        user_id: req.user.id,
        logout_time: null,
        login_status: 'success',
      },
      data: {
        logout_time: new Date(),
        updatedate: new Date(),
        updatedby: req.user.id,
      },
    });

    return res.success('Logged out successfully');
  } catch (error) {
    console.error(error);
    return res.error('Logout failed', 500);
  }
};

export const refresh = async (req: any, res: any) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.error('Refresh token required', 400);

    const decoded = jwt.verify(refreshToken, jwtConfig.secret) as {
      id: number;
      sessionExpiresAt: number;
    };

    if (Date.now() >= decoded.sessionExpiresAt) {
      return res.status(401).json({
        success: false,
        error: 'session_expired',
        message: 'Your session expired at 11:30 PM. Please login again.',
      });
    }

    const user = await prisma.users.findUnique({
      where: { id: decoded.id, is_active: 'Y' },
      include: {
        user_role: true,
      },
    });
    if (!user) return res.error('User not found', 404);

    const { accessToken, expiresAt, expiresInSeconds } = generateTokens(user);

    await prisma.api_tokens.create({
      data: {
        user_id: user.id,
        token: accessToken,
        token_type: 'Bearer',
        issued_at: new Date(),
        expires_at: expiresAt,
        is_active: 'Y',
        created_by: user.id,
        created_date: new Date(),
      },
    });

    return res.success('Token refreshed', {
      accessToken,
      expiresIn: expiresInSeconds,
    });
  } catch (error) {
    console.error(error);
    return res.error('Invalid refresh token', 401);
  }
};

export const forgotPassword = async (req: any, res: any) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.error('Email is required', 400);
    }

    if (!isValidEmail(email)) {
      return res.error('Invalid email format', 400);
    }

    const user = await prisma.users.findFirst({
      where: {
        email,
        is_active: 'Y',
      },
    });

    if (!user) {
      return res.error('No user associated with this email', 400);
    }

    const otpCode = generateOTP(6);
    const ipAddress = getClientIP(req);
    const userAgent = req.get('User-Agent') || 'Unknown';

    const otpStored = await storeOTP(
      email,
      otpCode,
      ipAddress,
      userAgent,
      user.parent_id || undefined
    );
    if (!otpStored) {
      return res.error('Failed to generate OTP. Please try again.', 500);
    }

    try {
      const emailHtml = `<!DOCTYPE html>
<html>
<body style="font-family:Arial, sans-serif;background:#f5f7fb;padding:40px">

<table align="center" width="500" style="background:#ffffff;border-radius:8px;padding:30px">
<tr>
<td align="center">

<h2 style="color:#333;">Reset Your Password</h2>

<p style="color:#666;">
Hi <b>${user.name}</b>, <br>
We received a request to reset your password.
</p>

<div style="
font-size:34px;
letter-spacing:8px;
background:#f2f4f8;
padding:15px;
margin:25px 0;
border-radius:6px;
font-weight:bold;
color:#111;
">
${otpCode}
</div>

<p style="color:#777;font-size:14px">
This OTP will expire in <b>15 minutes</b>.
</p>

<p style="color:#999;font-size:13px">
If you didn't request this, please ignore this email.
</p>

<hr style="margin:30px 0">

<p style="font-size:12px;color:#aaa">
© 2026 DCC-SFA
</p>

</td>
</tr>
</table>

</body>
</html>`;

      const emailSent = await sendEmail({
        to: email,
        subject: 'Password Reset OTP',
        html: emailHtml,
        log_inst: user.parent_id || undefined,
      });

      if (!emailSent) {
        console.error('Failed to send OTP email to:', email);
        return res.error('Failed to send OTP email. Please try again.', 500);
      }

      console.log(`Password reset OTP sent to ${email}: ${otpCode}`);
      return res.success('Password reset OTP has been sent to your email.');
    } catch (emailError) {
      console.error('Error generating/sending OTP email:', emailError);
      return res.error('Failed to send OTP email. Please try again.', 500);
    }
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.error('Failed to process forgot password request', 500);
  }
};

export const verifyResetOtp = async (req: any, res: any) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.error('Email and OTP are required', 400);
    }

    if (!isValidEmail(email)) {
      return res.error('Invalid email format', 400);
    }

    const otpValid = await verifyOTP(email, otp);
    if (!otpValid) {
      return res.error('Invalid or expired OTP', 400);
    }

    const user = await prisma.users.findFirst({
      where: { email, is_active: 'Y' },
    });

    if (!user) {
      return res.error('User not found', 404);
    }

    const resetToken = jwt.sign(
      { id: user.id, email: user.email, purpose: 'password_reset' },
      jwtConfig.secret,
      { expiresIn: '5m' }
    );

    console.log(`OTP verified — reset token issued for: ${email}`);
    return res.success(
      'OTP verified successfully. You may now set a new password.',
      {
        resetToken,
      }
    );
  } catch (error) {
    console.error('Verify OTP error:', error);
    return res.error('Failed to verify OTP', 500);
  }
};

export const resetPassword = async (req: any, res: any) => {
  try {
    const { resetToken, newPassword } = req.body;

    if (!resetToken || !newPassword) {
      return res.error('Reset token and new password are required', 400);
    }

    if (newPassword.length < 6) {
      return res.error('Password must be at least 6 characters long', 400);
    }

    let decoded: { id: number; email: string; purpose: string };
    try {
      decoded = jwt.verify(resetToken, jwtConfig.secret) as {
        id: number;
        email: string;
        purpose: string;
      };
    } catch (err) {
      return res.error(
        'Reset token is invalid or has expired. Please request a new OTP.',
        400
      );
    }

    if (decoded.purpose !== 'password_reset') {
      return res.error('Invalid reset token', 400);
    }

    const user = await prisma.users.findFirst({
      where: { id: decoded.id, email: decoded.email, is_active: 'Y' },
    });

    if (!user) {
      return res.error('User not found', 404);
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.users.update({
      where: { id: user.id },
      data: {
        password_hash: hashedPassword,
        updatedate: new Date(),
        updatedby: user.id,
      },
    });

    await prisma.api_tokens.updateMany({
      where: { user_id: user.id, is_revoked: false },
      data: {
        is_revoked: true,
        updated_date: new Date(),
        updated_by: user.id,
      },
    });

    console.log(`Password reset successfully for user: ${decoded.email}`);
    return res.success(
      'Password has been reset successfully. Please login with your new password.'
    );
  } catch (error) {
    console.error('Reset password error:', error);
    return res.error('Failed to reset password', 500);
  }
};

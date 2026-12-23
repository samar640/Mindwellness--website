import nodemailer from "nodemailer";
/**
 * Professional Email Service
 * Handles SMTP transport and professional HTML templating.
 */
class EmailService {
    transporter;
    constructor() {
        const port = Number(process.env.SMTP_PORT) || 587;
        const user = process.env.SMTP_USER?.trim();
        const pass = process.env.SMTP_PASS?.trim();
        this.transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST?.trim() || "smtp.gmail.com",
            port,
            secure: port === 465,
            ...(user && pass ? { auth: { user, pass } } : {}),
        });
    }
    get isConfigured() {
        return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());
    }
    get developmentOtpPreviewEnabled() {
        return process.env.NODE_ENV === "development" && process.env.DEV_RESET_OTP !== "false";
    }
    /**
     * Sends a professional Welcome Email with HTML branding
     */
    async sendWelcomeEmail(to, userEmail) {
        const name = userEmail.split("@")[0];
        const htmlContent = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e0e0e0; border-radius: 10px; padding: 20px;">
        <h2 style="color: #4a90e2; text-align: center;">Welcome to Mindwellness</h2>
        <p>Hello <strong>${name}</strong>,</p>
        <p>Thank you for joining our community. We are incredibly excited to have you as part of a space built for calmness, generosity, and love.</p>
        <div style="background-color: #f9f9f9; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 0; color: #555;">"Our mission is to provide you with a supportive environment for your mental well-being and personal growth."</p>
        </div>
        <p>Feel free to explore your dashboard and start your first wellness session today.</p>
        <div style="text-align: center; margin-top: 30px;">
          <a href="${process.env.APP_URL || '#'}" style="background-color: #4a90e2; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold;">Get Started</a>
        </div>
        <hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
        <p style="font-size: 12px; color: #888; text-align: center;">You received this email because you signed up for Mindwellness.</p>
      </div>
    `;
        return this.dispatch(to, "Welcome to Mindwellness - Your Journey Begins!", htmlContent);
    }
    /**
     * Sends a Welcome email with an OTP for initial verification
     */
    async sendWelcomeOTPEmail(to, otp) {
        const name = to.split("@")[0];
        const htmlContent = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e0e0e0; border-radius: 10px; padding: 20px;">
        <h2 style="color: #4a90e2; text-align: center;">Welcome to Mindwellness!</h2>
        <p>Hello <strong>${name}</strong>,</p>
        <p>We're thrilled to have you join our community. To get started and secure your account, please use the <strong>4-digit verification code</strong> below:</p>
        <div style="text-align: center; margin: 30px 0;">
          <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #4a90e2; padding: 10px 20px; border: 2px solid #4a90e2; border-radius: 5px; background: #f0f7ff;">
            ${otp}
          </span>
        </div>
        <p>If you didn't create an account with us, please disregard this email.</p>
        <div style="text-align: center; margin-top: 30px;">
          <a href="${process.env.APP_URL || '#'}" style="background-color: #4a90e2; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold;">Go to Dashboard</a>
        </div>
        <hr style="margin-top: 30px; border: 0; border-top: 1px solid #eee;" />
        <p style="font-size: 12px; color: #888; text-align: center;">Mindwellness Team</p>
      </div>
    `;
        return this.dispatch(to, "Welcome to Mindwellness - Your Verification Code", htmlContent);
    }
    /**
     * Sends a high-security OTP email
     */
    async sendOTPEmail(to, otp) {
        if (this.developmentOtpPreviewEnabled) {
            return { sent: false, developmentCode: otp };
        }
        const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; border: 1px solid #ffdada; border-radius: 8px; padding: 20px; background-color: #fffafb;">
        <h3 style="color: #d9534f; margin-top: 0;">Security Alert: Password Reset</h3>
        <p>A password reset attempt was detected for your account.</p>
        <p>Please enter the following 4-digit security code to proceed:</p>
        <div style="text-align: center; margin: 20px 0;">
          <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #333; padding: 10px 20px; border: 2px dashed #d9534f; border-radius: 5px; background: #fff;">
            ${otp}
          </span>
        </div>
        <p style="color: #666; font-size: 14px;">This code is valid for <strong>15 minutes</strong>. If you did not initiate this request, please ignore this email and secure your account immediately.</p>
        <p style="font-size: 12px; color: #999; border-top: 1px solid #eee; padding-top: 15px;">Mindwellness Security Team</p>
      </div>
    `;
        if (!this.isConfigured) {
            return this.developmentOtpPreviewEnabled
                ? { sent: false, developmentCode: otp }
                : { sent: false };
        }
        const sent = await this.dispatch(to, "Security Alert: Verification Code", htmlContent);
        if (!sent && this.developmentOtpPreviewEnabled) {
            return { sent: false, developmentCode: otp };
        }
        return { sent };
    }
    /**
     * Core dispatch logic with error handling
     */
    async dispatch(to, subject, html) {
        try {
            if (!this.isConfigured) {
                console.error("[EMAIL SERVICE] SMTP credentials are not configured.");
                return false;
            }
            const info = await this.transporter.sendMail({
                from: `"Mindwellness Support" <${process.env.SMTP_USER?.trim()}>`,
                to,
                subject,
                html,
            });
            console.log(`[EMAIL SERVICE] Sent: ${info.messageId}`);
            return true;
        }
        catch (error) {
            console.error("[EMAIL SERVICE] Email delivery failed:", error instanceof Error ? error.message : "Unknown email transport error.");
            return false;
        }
    }
}
export const emailService = new EmailService();

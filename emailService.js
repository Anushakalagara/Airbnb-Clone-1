const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = null;
    this.isConfigured = false;

    this.setupTransporter();
  }

  setupTransporter() {
    try {
      if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
        this.transporter = nodemailer.createTransporter({
          host: process.env.SMTP_HOST,
          port: parseInt(process.env.SMTP_PORT) || 587,
          secure: false, // true for 465, false for other ports
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
          }
        });

        this.isConfigured = true;
        console.log('✅ Email service configured');
      } else {
        console.log('⚠️ Email service not configured - verification emails will be skipped');
      }
    } catch (error) {
      console.error('Email service setup error:', error);
    }
  }

  async sendVerificationEmail(email, token) {
    if (!this.isConfigured) {
      console.log('Email service not configured, skipping verification email');
      return;
    }

    try {
      const verificationUrl = `${process.env.BASE_URL || 'http://localhost:3000'}/api/auth/verify-email/${token}`;

      const mailOptions = {
        from: process.env.SMTP_USER,
        to: email,
        subject: 'Verify Your LLMGPT Account',
        html: `
          <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
            <h2 style="color: #2563eb;">Welcome to LLMGPT Interview Assistant!</h2>
            <p>Thank you for registering with LLMGPT. Please verify your email address to get started.</p>
            <a href="${verificationUrl}" 
               style="display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0;">
              Verify Email Address
            </a>
            <p>If the button doesn't work, copy and paste this link into your browser:</p>
            <p><a href="${verificationUrl}">${verificationUrl}</a></p>
            <p>This link will expire in 24 hours.</p>
            <hr>
            <p style="font-size: 12px; color: #666;">
              This email was sent by LLMGPT Interview Assistant. If you didn't create an account, please ignore this email.
            </p>
          </div>
        `
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Verification email sent to ${email}`);

    } catch (error) {
      console.error('Send verification email error:', error);
      throw error;
    }
  }

  async sendPasswordResetEmail(email, token) {
    if (!this.isConfigured) {
      console.log('Email service not configured, skipping password reset email');
      return;
    }

    try {
      const resetUrl = `${process.env.BASE_URL || 'http://localhost:3000'}/reset-password?token=${token}`;

      const mailOptions = {
        from: process.env.SMTP_USER,
        to: email,
        subject: 'Reset Your LLMGPT Password',
        html: `
          <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
            <h2 style="color: #dc2626;">Password Reset Request</h2>
            <p>You requested to reset your password for your LLMGPT account.</p>
            <a href="${resetUrl}" 
               style="display: inline-block; padding: 12px 24px; background: #dc2626; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0;">
              Reset Password
            </a>
            <p>If the button doesn't work, copy and paste this link into your browser:</p>
            <p><a href="${resetUrl}">${resetUrl}</a></p>
            <p><strong>This link will expire in 1 hour.</strong></p>
            <p>If you didn't request a password reset, please ignore this email.</p>
            <hr>
            <p style="font-size: 12px; color: #666;">
              This email was sent by LLMGPT Interview Assistant.
            </p>
          </div>
        `
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Password reset email sent to ${email}`);

    } catch (error) {
      console.error('Send password reset email error:', error);
      throw error;
    }
  }

  async sendWelcomeEmail(user) {
    if (!this.isConfigured) return;

    try {
      const mailOptions = {
        from: process.env.SMTP_USER,
        to: user.email,
        subject: 'Welcome to LLMGPT Interview Assistant!',
        html: `
          <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
            <h2 style="color: #2563eb;">Welcome to LLMGPT, ${user.name}! 🎉</h2>
            <p>You're now part of the LLMGPT community! Here's what you can do:</p>
            <ul>
              <li>🤖 Practice with AI-powered mock interviews</li>
              <li>📊 Get real-time coaching and feedback</li>
              <li>📈 Track your progress with detailed analytics</li>
              <li>🎯 Prepare for your dream job interviews</li>
            </ul>
            <a href="${process.env.BASE_URL || 'http://localhost:3000'}" 
               style="display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0;">
              Start Your First Interview
            </a>
            <p>Need help? Reply to this email or check our documentation.</p>
            <p>Happy interviewing!</p>
            <p>The LLMGPT Team</p>
          </div>
        `
      };

      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Welcome email sent to ${user.email}`);

    } catch (error) {
      console.error('Send welcome email error:', error);
    }
  }
}

module.exports = new EmailService();
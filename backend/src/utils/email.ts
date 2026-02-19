import "dotenv/config";
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || "587"),
  secure: process.env.SMTP_SECURE === "true", // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const sendVerificationEmail = async (email: string, token: string) => {
  const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");
  const verifyUrl = `${frontendUrl}/verify-email?token=${token}`;
  console.log(`[EMAIL] Generated Verification URL: ${verifyUrl}`);

  try {
    console.log(`[EMAIL] Attempting to send verification email to ${email}...`);
    
    const mailOptions = {
      from: process.env.SMTP_FROM || '"Trackademic" <no-reply@trackademic.com>', // sender address
      to: email, // list of receivers
      subject: "Verify your email address", // Subject line
      html: `
        <h2>Verify your email</h2>
        <p>Click button below to verify your email address.</p>
        <a href="${verifyUrl}" style="padding:10px 16px;background:#000;color:#fff;text-decoration:none;border-radius:6px;">
          Verify Email
        </a>
        <p>This link expires in 24 hours.</p>
      `,
    };

    const info = await transporter.sendMail(mailOptions);

    console.log(`[EMAIL] Email sent successfully. MessageId: ${info.messageId}`);
  } catch (error) {
    console.error(`[EMAIL ERROR] Failed to send email to ${email}:`, error);
    throw error;
  }
};
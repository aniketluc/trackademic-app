import "dotenv/config";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY!);

export const sendVerificationEmail = async (email: string, token: string) => {
  const verifyUrl = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;

  await resend.emails.send({
    from: "Trackademic <onboarding@resend.dev>",
    to: email,
    subject: "Verify your email address",
    html: `
      <h2>Verify your email</h2>
      <p>Click the button below to verify your email address.</p>
      <a href="${verifyUrl}" style="padding:10px 16px;background:#000;color:#fff;text-decoration:none;border-radius:6px;">
        Verify Email
      </a>
      <p>This link expires in 24 hours.</p>
    `,
  });
};

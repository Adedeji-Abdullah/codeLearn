/**
 * Sends emails (verify your email, reset your password).
 *
 * If SMTP settings are present in the environment we send real emails using
 * nodemailer. If not (typical on a developer laptop), we just print the email to
 * the console so you can click the link while testing.
 */
import nodemailer, { type Transporter } from "nodemailer";
import { env, isProduction } from "../config/env.js";
import { logger } from "./logger.js";

interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!env.SMTP_HOST) return null;
  transporter ??= nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT ?? 587,
    // Port 465 uses TLS from the start; other ports upgrade with STARTTLS.
    secure: (env.SMTP_PORT ?? 587) === 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined,
  });
  return transporter;
}

export async function sendMail(message: MailMessage): Promise<void> {
  const smtp = getTransporter();

  if (!smtp) {
    if (isProduction) {
      // In production a missing mailer is a configuration bug - fail instead of
      // falsely treating the email as sent.
      logger.error({ to: message.to, subject: message.subject }, "SMTP is not configured; email NOT sent");
      throw new Error("SMTP is not configured");
    }
    // Development: print the email so you can copy the link.
    logger.info(`\n📧 Email to ${message.to}\nSubject: ${message.subject}\n\n${message.text}\n`);
    return;
  }

  await smtp.sendMail({ from: env.EMAIL_FROM, ...message });
}

/** Escapes text before putting it inside HTML, so a user's name can't inject markup. */
export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Builds a simple "click this button" email. */
export function actionEmail(options: { name: string; intro: string; buttonLabel: string; url: string }) {
  const name = escapeHtml(options.name || "there");
  const url = escapeHtml(options.url);
  return {
    text: `Hi ${options.name || "there"},\n\n${options.intro}\n\n${options.url}\n\nIf you did not request this, you can ignore this email.`,
    html: `<p>Hi ${name},</p><p>${escapeHtml(options.intro)}</p>
<p><a href="${url}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:#7259df;color:#fff;text-decoration:none">${escapeHtml(options.buttonLabel)}</a></p>
<p style="color:#8d90a5">If you did not request this, you can ignore this email.</p>`,
  };
}

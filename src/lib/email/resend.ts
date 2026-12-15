import 'server-only';
import { Resend } from 'resend';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'PathFinder <onboarding@resend.dev>';

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey === 're_your_resend_api_key_here') {
    return null;
  }
  return new Resend(apiKey);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function wrapEmailLayout(title: string, bodyHtml: string): string {
  return `
    <div style="font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #0b0f14; color: #f9fafb; padding: 32px 16px;">
      <div style="max-width: 560px; margin: 0 auto; background: #111827; border: 1px solid #1f2937; border-radius: 12px; padding: 32px;">
        <div style="font-size: 20px; font-weight: 700; color: #facc15; margin-bottom: 20px;">
          PathFinder
        </div>
        <h1 style="font-size: 22px; margin: 0 0 16px 0; color: #ffffff;">${escapeHtml(title)}</h1>
        <div style="font-size: 15px; line-height: 1.6; color: #d1d5db;">
          ${bodyHtml}
        </div>
        <div style="margin-top: 28px; padding-top: 16px; border-top: 1px solid #1f2937; font-size: 12px; color: #6b7280;">
          Sent by PathFinder &middot; You can manage your applications and messages on the platform.
        </div>
      </div>
    </div>
  `;
}

async function sendEmail(to: string, subject: string, html: string) {
  const resend = getResendClient();
  if (!resend) {
    // Graceful local-dev fallback when RESEND_API_KEY is not configured yet
    console.info('[Resend Dev Mode — Email Skipped]', { to, subject });
    return { skipped: true };
  }

  try {
    const { data, error } = await resend.emails.send({
      from: FROM_EMAIL,
      to,
      subject,
      html,
    });
    if (error) {
      console.error('[Resend Error]', error);
      return { error };
    }
    return { data };
  } catch (err) {
    console.error('[Resend Exception]', err);
    return { error: err };
  }
}

export async function sendNewApplicationEmail(params: {
  parentEmail: string;
  parentName: string;
  studentName: string;
  studentGrade: string | null;
  opportunityTitle: string;
}) {
  const { parentEmail, parentName, studentName, studentGrade, opportunityTitle } = params;
  const subject = `New application for ${opportunityTitle}`;
  const html = wrapEmailLayout(
    'You have a new applicant',
    `
      <p>Hi ${escapeHtml(parentName)},</p>
      <p><strong>${escapeHtml(studentName)}</strong>${studentGrade ? ` (${escapeHtml(studentGrade)})` : ''} has applied for your opportunity <strong>${escapeHtml(opportunityTitle)}</strong>.</p>
      <p style="margin-top: 24px;">
        <a href="${APP_URL}/parent/applicants" style="display: inline-block; background: #facc15; color: #111827; font-weight: 700; text-decoration: none; padding: 12px 20px; border-radius: 8px;">
          Review Application
        </a>
      </p>
    `
  );
  return sendEmail(parentEmail, subject, html);
}

export async function sendApplicationDecisionEmail(params: {
  studentEmail: string;
  studentName: string;
  opportunityTitle: string;
  parentName: string;
  status: 'Accepted' | 'Declined';
}) {
  const { studentEmail, studentName, opportunityTitle, parentName, status } = params;
  const isAccepted = status === 'Accepted';
  const subject = isAccepted
    ? `Congratulations! You were accepted for ${opportunityTitle}`
    : `Update on your application for ${opportunityTitle}`;

  const bodyHtml = isAccepted
    ? `
      <p>Hi ${escapeHtml(studentName)},</p>
      <p>Great news — <strong>${escapeHtml(parentName)}</strong> has <strong style="color: #34d399;">accepted</strong> your application for <strong>${escapeHtml(opportunityTitle)}</strong>.</p>
      <p>Head over to PathFinder Messages to coordinate next steps directly with the host.</p>
      <p style="margin-top: 24px;">
        <a href="${APP_URL}/student/messages" style="display: inline-block; background: #10b981; color: #ffffff; font-weight: 700; text-decoration: none; padding: 12px 20px; border-radius: 8px;">
          Open Messages
        </a>
      </p>
    `
    : `
      <p>Hi ${escapeHtml(studentName)},</p>
      <p>Thank you for applying to <strong>${escapeHtml(opportunityTitle)}</strong>. Unfortunately, your application was not selected this time.</p>
      <p>Keep exploring — new internships and job shadowing opportunities are added regularly.</p>
      <p style="margin-top: 24px;">
        <a href="${APP_URL}/student" style="display: inline-block; background: #facc15; color: #111827; font-weight: 700; text-decoration: none; padding: 12px 20px; border-radius: 8px;">
          Browse Opportunities
        </a>
      </p>
    `;

  return sendEmail(
    studentEmail,
    subject,
    wrapEmailLayout(isAccepted ? 'Application Accepted' : 'Application Update', bodyHtml)
  );
}

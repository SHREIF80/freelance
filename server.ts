import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import nodemailer from 'nodemailer';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const ADMIN_EMAIL = 'shreif.said2016@gmail.com';

// Read Firebase Web API key from firebase-applet-config.json for server-side ID token verification
function getFirebaseWebApiKey(): string {
  try {
    const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
    const raw = fs.readFileSync(cfgPath, 'utf-8');
    const parsed = JSON.parse(raw) as { apiKey?: string };
    return parsed.apiKey || '';
  } catch {
    return '';
  }
}

const FIREBASE_WEB_API_KEY = getFirebaseWebApiKey();

// Runtime notification email override (configurable from Admin Settings without editing code)
let runtimeNotificationEmailOverride = '';

interface ApplicationNotificationPayload {
  applicationId: string;
  serviceType: 'consultation' | 'essentials' | 'professional';
  serviceTitleAr: string;
  listedPriceUsd: number;
  upgradeClaim: 'none' | 'from_consultation' | 'from_essentials';
  upgradePreviousRef: string;
  fullName: string;
  email: string;
  whatsapp: string;
  country: string;
  occupation: string;
  experienceLevel: string;
  consultationTopic: string;
  consultationQuestion: string;
  courseReason: string;
  skillsToOffer: string;
  workedOnPlatformsBefore: string;
  expectations: string;
  preferredDays: string[];
  preferredTimeOfDay: string;
  preferredTimezone: string;
  scheduleNotes: string;
  surveyMotivation: string;
  surveyKnowledgeLevel: string;
  surveyHasSkill: string;
  surveyTargetPlatform: string;
  surveyBiggestChallenge: string;
  surveyPostCourseGoal: string;
  paymentMethod: 'instapay' | 'vodafone_cash' | 'bank_transfer';
  paymentReference: string;
  submittedAtIso?: string;
}

const VALID_SERVICES = new Set(['consultation', 'essentials', 'professional']);
const VALID_UPGRADES = new Set(['none', 'from_consultation', 'from_essentials']);
const VALID_PAYMENTS = new Set(['instapay', 'vodafone_cash', 'bank_transfer']);

// Simple in-memory rate limiting & duplicate submission guard
const ipRequests = new Map<string, number[]>();
const recentSubmissions = new Map<string, number>();

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function asBoundedString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function getEffectiveRecipientEmail(): string {
  return (
    runtimeNotificationEmailOverride ||
    process.env.NOTIFICATION_EMAIL ||
    ADMIN_EMAIL
  ).trim();
}

function getEmailProviderConfig() {
  const recipient = getEffectiveRecipientEmail();
  const resendApiKey = (process.env.RESEND_API_KEY || '').trim();
  const smtpHost = (process.env.SMTP_HOST || '').trim();
  const smtpPort = Number(process.env.SMTP_PORT || '465');
  const smtpSecure = process.env.SMTP_SECURE !== 'false';
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim();
  const smtpFrom = (process.env.SMTP_FROM || smtpUser || 'no-reply@shreifelsaid.com').trim();

  if (resendApiKey) {
    return { configured: true, provider: 'resend' as const, recipient, resendApiKey, smtpFrom };
  }
  if (smtpHost && smtpUser && smtpPass) {
    return {
      configured: true,
      provider: 'smtp' as const,
      recipient,
      smtpHost,
      smtpPort,
      smtpSecure,
      smtpUser,
      smtpPass,
      smtpFrom,
    };
  }
  return { configured: false, provider: null, recipient };
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '***';
  const visible = local.slice(0, 2);
  return `${visible}***@${domain}`;
}

async function verifyAdminBearerToken(req: Request): Promise<{ ok: true; email: string } | { ok: false; status: number; error: string }> {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Missing Bearer authentication token.' };
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || !FIREBASE_WEB_API_KEY) {
    return { ok: false, status: 401, error: 'Invalid authentication configuration.' };
  }

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) {
      return { ok: false, status: 401, error: 'Invalid or expired authentication token.' };
    }
    const data = (await resp.json()) as {
      users?: Array<{ email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user || !user.emailVerified || user.email !== ADMIN_EMAIL) {
      return { ok: false, status: 403, error: 'Forbidden: verified instructor account required.' };
    }
    return { ok: true, email: user.email };
  } catch {
    return { ok: false, status: 401, error: 'Failed to verify authentication token.' };
  }
}

async function dispatchEmail(params: {
  to: string[];
  replyTo?: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ ok: true; provider: 'resend' | 'smtp' } | { ok: false; configured: boolean; error: string }> {
  const cfg = getEmailProviderConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      configured: false,
      error: 'Email notification service is not configured yet on the server.',
    };
  }

  try {
    if (cfg.provider === 'resend') {
      const resendResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: cfg.smtpFrom,
          to: params.to,
          ...(params.replyTo ? { reply_to: params.replyTo } : {}),
          subject: params.subject,
          html: params.html,
          text: params.text,
        }),
      });
      if (!resendResponse.ok) {
        const errText = await resendResponse.text();
        console.error('Resend API error:', errText);
        return { ok: false, configured: true, error: 'Email delivery failed via Resend.' };
      }
      return { ok: true, provider: 'resend' };
    }

    const transporter = nodemailer.createTransport({
      host: cfg.smtpHost,
      port: cfg.smtpPort,
      secure: cfg.smtpSecure,
      auth: {
        user: cfg.smtpUser,
        pass: cfg.smtpPass,
      },
    });

    await transporter.sendMail({
      from: cfg.smtpFrom,
      to: params.to.join(', '),
      ...(params.replyTo ? { replyTo: params.replyTo } : {}),
      subject: params.subject,
      html: params.html,
      text: params.text,
    });

    return { ok: true, provider: 'smtp' };
  } catch (err) {
    console.error('Email dispatch error:', err);
    return { ok: false, configured: true, error: 'Failed to dispatch email via SMTP.' };
  }
}

const OCCUPATION_LABELS: Record<string, string> = {
  student: 'Student (طالب)',
  employee: 'Employee (موظف)',
  freelancer: 'Freelancer (مستقل)',
  business_owner: 'Business Owner (صاحب عمل)',
  other: 'Other (أخرى)',
  not_specified: 'Not specified',
};

const EXPERIENCE_LABELS: Record<string, string> = {
  beginner: 'Beginner (مبتدئ)',
  some_experience: 'Some Experience (لدي خبرة بسيطة)',
  experienced: 'Experienced (لدي خبرة)',
  not_specified: 'Not specified',
};

const DAY_LABELS: Record<string, string> = {
  sat: 'Saturday (السبت)',
  sun: 'Sunday (الأحد)',
  mon: 'Monday (الاثنين)',
  tue: 'Tuesday (الثلاثاء)',
  wed: 'Wednesday (الأربعاء)',
  thu: 'Thursday (الخميس)',
  fri: 'Friday (الجمعة)',
};

const TIME_LABELS: Record<string, string> = {
  morning: 'Morning (صباحاً)',
  afternoon: 'Afternoon (ظهراً / عصراً)',
  evening: 'Evening (مساءً)',
  flexible: 'Flexible (مرن)',
};

const PAYMENT_LABELS: Record<string, string> = {
  instapay: 'InstaPay (إنستاباي)',
  vodafone_cash: 'Vodafone Cash (فودافون كاش)',
  bank_transfer: 'Bank Transfer (تحويل بنكي)',
};

const UPGRADE_LABELS: Record<string, string> = {
  none: 'None (تسجيل عادي)',
  from_consultation: 'Upgrade from Consultation (-$10 subject to verification)',
  from_essentials: 'Upgrade from Essentials Course (-$20 subject to verification)',
};

function formatApplicationEmail(payload: ApplicationNotificationPayload) {
  const subject = `تسجيل جديد في التدريب: ${payload.fullName} — ${payload.serviceTitleAr}`;
  const submittedAt = payload.submittedAtIso ? new Date(payload.submittedAtIso) : new Date();
  const formattedTime = submittedAt.toLocaleString('en-GB', {
    timeZone: 'Africa/Cairo',
    dateStyle: 'full',
    timeStyle: 'short',
  });

  const daysText = payload.preferredDays
    .map((d) => DAY_LABELS[d] || d)
    .join(', ');

  const rows: Array<[string, string]> = [
    ['Application ID', payload.applicationId],
    ['Submitted At (Cairo)', formattedTime],
    ['Service Selected', `${payload.serviceTitleAr} (${payload.serviceType}) — $${payload.listedPriceUsd}`],
    ['Upgrade Request', UPGRADE_LABELS[payload.upgradeClaim] || payload.upgradeClaim],
    ...(payload.upgradePreviousRef ? [['Previous Payment/Email Ref', payload.upgradePreviousRef] as [string, string]] : []),
    ['Full Name', payload.fullName],
    ['Email', payload.email],
    ['WhatsApp / Mobile', payload.whatsapp],
    ['Country', payload.country],
    ['Occupation', OCCUPATION_LABELS[payload.occupation] || payload.occupation],
    ['Experience Level', EXPERIENCE_LABELS[payload.experienceLevel] || payload.experienceLevel],
    ...(payload.serviceType === 'consultation'
      ? [
          ['Consultation Topic', payload.consultationTopic] as [string, string],
          ['Question / Challenge', payload.consultationQuestion] as [string, string],
        ]
      : [
          ['Reason for Joining', payload.courseReason] as [string, string],
          ['Skills / Services to Offer', payload.skillsToOffer] as [string, string],
          ['Worked on Platforms Before', payload.workedOnPlatformsBefore] as [string, string],
          ['Course Expectations', payload.expectations] as [string, string],
        ]),
    ['Preferred Days', daysText],
    ['Preferred Time of Day', TIME_LABELS[payload.preferredTimeOfDay] || payload.preferredTimeOfDay],
    ['Preferred Timezone / Country', payload.preferredTimezone],
    ['Scheduling Notes', payload.scheduleNotes || '—'],
    ...(payload.serviceType !== 'consultation'
      ? [
          ['Survey — Main Motivation', payload.surveyMotivation] as [string, string],
          ['Survey — Current Knowledge', payload.surveyKnowledgeLevel] as [string, string],
          ['Survey — Has Offer-Ready Skill', payload.surveyHasSkill] as [string, string],
          ['Survey — Target Platform', payload.surveyTargetPlatform] as [string, string],
          ['Survey — Biggest Challenge', payload.surveyBiggestChallenge] as [string, string],
          ['Survey — Post-Course Goal', payload.surveyPostCourseGoal] as [string, string],
        ]
      : []),
    ['Payment Method', PAYMENT_LABELS[payload.paymentMethod] || payload.paymentMethod],
    ['Payment Reference / Tx ID', payload.paymentReference || 'Not provided yet'],
  ];

  const htmlRows = rows
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;width:230px;vertical-align:top;background:#f8fafc;">${escapeHtml(label)}</td>
          <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#334155;vertical-align:top;white-space:pre-wrap;">${escapeHtml(val)}</td>
        </tr>
      `
    )
    .join('');

  const appUrl = (process.env.APP_URL || '').trim().replace(/\/$/, '');
  const adminLinkHtml = appUrl
    ? `<p style="margin-top:16px;"><a href="${escapeHtml(appUrl)}/admin" style="display:inline-block;padding:10px 18px;background:#0f172a;color:#ffffff;text-decoration:none;border-radius:8px;font-size:13px;font-weight:600;">فتح لوحة التحكم لمراجعة الطلب</a></p>`
    : '';

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;max-width:720px;margin:0 auto;padding:24px;background:#ffffff;color:#0f172a;">
      <div style="border-bottom:2px solid #0f172a;padding-bottom:16px;margin-bottom:20px;">
        <h1 style="margin:0 0 6px;font-size:20px;color:#0f172a;">تسجيل جديد — New Freelancing Application</h1>
        <p style="margin:0;font-size:14px;color:#475569;">تقدم <strong>${escapeHtml(payload.fullName)}</strong> بطلب لخدمة <strong>${escapeHtml(payload.serviceTitleAr)} ($${payload.listedPriceUsd})</strong></p>
      </div>
      <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;font-size:14px;">
        ${htmlRows}
      </table>
      ${adminLinkHtml}
      <p style="margin-top:18px;font-size:12px;color:#64748b;">
        ملاحظة: لم يتم تأكيد الحجز أو إرسال بيانات الدفع تلقائياً. يرجى مراجعة الطلب من لوحة التحكم وتأكيده قبل إرسال تعليمات الدفع.
      </p>
    </div>
  `;

  const text = [
    `تسجيل جديد في التدريب — ${payload.fullName}`,
    ...rows.map(([label, val]) => `${label}: ${val}`),
    ...(appUrl ? [`لوحة التحكم: ${appUrl}/admin`] : []),
  ].join('\n');

  return { subject, html, text };
}

function formatStudentAcknowledgmentEmail(payload: ApplicationNotificationPayload) {
  const subject = `تم استلام طلبك بنجاح – ${payload.serviceTitleAr} | م. شريف السعيد`;

  const html = `
    <div dir="rtl" style="font-family:Arial,Helvetica,sans-serif;max-width:640px;margin:0 auto;padding:24px;background:#ffffff;color:#0f172a;text-align:right;line-height:1.75;">
      <div style="border-bottom:2px solid #0f172a;padding-bottom:14px;margin-bottom:18px;">
        <h1 style="margin:0 0 6px;font-size:20px;color:#0f172a;">وصلتنا رسالتك وطلبك بنجاح</h1>
        <p style="margin:0;font-size:14px;color:#475569;">أهلاً ${escapeHtml(payload.fullName)}، شكراً لتواصلك وتقديم طلبك عبر الموقع.</p>
      </div>

      <p style="margin:0 0 14px;font-size:15px;color:#1e293b;">
        نؤكد لك استلام رسالتك وطلبك الخاص بخدمة <strong>${escapeHtml(payload.serviceTitleAr)}</strong> بنجاح، وسيقوم المهندس <strong>شريف السعيد</strong> بمراجعة بياناتك والرد عليك في أقرب وقت ممكن عبر الواتساب أو البريد الإلكتروني لتأكيد الموعد المناسب والخطوات التالية.
      </p>

      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px 16px;margin:16px 0;font-size:14px;">
        <p style="margin:4px 0;"><strong>رقم مرجع الطلب:</strong> <span dir="ltr">${escapeHtml(payload.applicationId)}</span></p>
        <p style="margin:4px 0;"><strong>الخدمة المختارة:</strong> ${escapeHtml(payload.serviceTitleAr)}</p>
        <p style="margin:4px 0;"><strong>وسيلة التواصل المسجلة:</strong> <span dir="ltr">${escapeHtml(payload.whatsapp)}</span></p>
      </div>

      <p style="margin:0 0 14px;font-size:13px;color:#475569;">
        ملاحظة: لا يتم تأكيد الحجز أو تحصيل أي رسوم قبل مراجعة الطلب والتواصل المباشر معك لتثبيت الموعد وإرسال تعليمات الدفع المعتمدة.
      </p>

      <p style="margin-top:20px;font-size:13px;color:#475569;">
        مع أطيب التحيات،<br/>
        <strong>م. شريف السعيد</strong><br/>
        مدرب العمل الحر وتطوير المسار المهني
      </p>
    </div>
  `;

  const text = [
    `أهلاً ${payload.fullName}،`,
    `وصلتنا رسالتك وطلبك الخاص بخدمة (${payload.serviceTitleAr}) بنجاح.`,
    `رقم مرجع الطلب: ${payload.applicationId}`,
    `سيقوم المهندس شريف السعيد بمراجعة طلبك والرد عليك في أقرب وقت ممكن عبر الواتساب أو البريد الإلكتروني لتحديد الموعد والخطوات التالية.`,
    `مع تحياتي، م. شريف السعيد`,
  ].join('\n\n');

  return { subject, html, text };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));

  // Ensure extensionless portrait JPEG is served with proper image/jpeg MIME type
  app.get('/assets/aistudio/Photo_from____________d3c841eb', (_req: Request, res: Response) => {
    const filePath = path.resolve(__dirname, 'public/assets/aistudio/Photo_from____________d3c841eb');
    if (fs.existsSync(filePath)) {
      res.type('image/jpeg').sendFile(filePath);
    } else {
      res.status(404).end();
    }
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/email-status', (_req: Request, res: Response) => {
    const cfg = getEmailProviderConfig();
    res.json({
      configured: cfg.configured,
      provider: cfg.provider,
      recipientMasked: maskEmail(cfg.recipient),
    });
  });

  // Protected admin route: update runtime instructor notification email target
  app.post('/api/admin/notification-target', async (req: Request, res: Response) => {
    const authCheck = await verifyAdminBearerToken(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ ok: false, error: authCheck.error });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const nextEmail = asBoundedString(body?.notificationEmail, 150);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(nextEmail)) {
      res.status(400).json({ ok: false, error: 'Valid notification email is required.' });
      return;
    }

    runtimeNotificationEmailOverride = nextEmail;
    res.json({ ok: true, recipientMasked: maskEmail(nextEmail) });
  });

  // Protected admin route: send a test notification email to verify SMTP / Resend configuration
  app.post('/api/admin/test-email', async (req: Request, res: Response) => {
    const authCheck = await verifyAdminBearerToken(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ ok: false, emailSent: false, error: authCheck.error });
      return;
    }

    const cfg = getEmailProviderConfig();
    if (!cfg.configured) {
      res.json({
        ok: false,
        emailSent: false,
        configured: false,
        provider: null,
        error: 'خدمة البريد غير مهيأة بعد. أضف RESEND_API_KEY أو بيانات SMTP في Secrets أولاً.',
      });
      return;
    }

    const result = await dispatchEmail({
      to: [cfg.recipient],
      subject: 'رسالة اختبار إشعارات البريد — منصة تدريب م. شريف السعيد',
      html: `
        <div dir="rtl" style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#ffffff;color:#0f172a;text-align:right;line-height:1.7;">
          <h2 style="margin:0 0 10px;color:#0f172a;">تم تفعيل إشعارات البريد بنجاح</h2>
          <p style="margin:0 0 10px;font-size:14px;color:#334155;">هذه رسالة اختبار تلقائية من لوحة تحكم المدرب للتأكد من جاهزية إرسال:</p>
          <ul style="font-size:14px;color:#334155;padding-right:18px;">
            <li>إشعارات التسجيل الجديد إلى بريدك (<span dir="ltr">${escapeHtml(cfg.recipient)}</span>).</li>
            <li>رسائل استلام الطلب التلقائية للطلاب عند التسجيل.</li>
            <li>رسائل تأكيد الحجز وتعليمات الدفع بعد مراجعتك.</li>
          </ul>
        </div>
      `,
      text: `تم تفعيل إشعارات البريد بنجاح لبريد المدرب (${cfg.recipient}).`,
    });

    if (!result.ok) {
      res.status(502).json({
        ok: false,
        emailSent: false,
        configured: true,
        error: result.error,
      });
      return;
    }

    res.json({
      ok: true,
      emailSent: true,
      configured: true,
      provider: result.provider,
      recipientMasked: maskEmail(cfg.recipient),
    });
  });

  // Public application alert notification to instructor
  app.post('/api/notify-application', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    const now = Date.now();
    const windowMs = 10 * 60 * 1000;
    const recentForIp = (ipRequests.get(ip) || []).filter((t) => now - t < windowMs);
    if (recentForIp.length >= 8) {
      res.status(429).json({
        ok: false,
        emailSent: false,
        error: 'Too many requests. Please wait a few minutes before submitting again.',
      });
      return;
    }
    recentForIp.push(now);
    ipRequests.set(ip, recentForIp);

    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ ok: false, emailSent: false, error: 'Invalid request body.' });
      return;
    }

    const applicationId = asBoundedString(body.applicationId, 128);
    const serviceType = asBoundedString(body.serviceType, 32) as ApplicationNotificationPayload['serviceType'];
    const serviceTitleAr = asBoundedString(body.serviceTitleAr, 120);
    const listedPriceUsd = typeof body.listedPriceUsd === 'number' ? body.listedPriceUsd : Number(body.listedPriceUsd);
    const upgradeClaim = (asBoundedString(body.upgradeClaim, 32) || 'none') as ApplicationNotificationPayload['upgradeClaim'];
    const upgradePreviousRef = asBoundedString(body.upgradePreviousRef, 150);
    const fullName = asBoundedString(body.fullName, 120);
    const email = asBoundedString(body.email, 150);
    const whatsapp = asBoundedString(body.whatsapp, 30);
    const country = asBoundedString(body.country, 80);
    const paymentMethod = asBoundedString(body.paymentMethod, 32) as ApplicationNotificationPayload['paymentMethod'];

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (
      !applicationId ||
      !VALID_SERVICES.has(serviceType) ||
      !VALID_UPGRADES.has(upgradeClaim) ||
      !VALID_PAYMENTS.has(paymentMethod) ||
      fullName.length < 2 ||
      !emailRegex.test(email) ||
      whatsapp.length < 6 ||
      country.length < 2 ||
      !Number.isFinite(listedPriceUsd)
    ) {
      res.status(400).json({ ok: false, emailSent: false, error: 'Missing or invalid required application fields.' });
      return;
    }

    const dedupeKey = `${email.toLowerCase()}::${serviceType}`;
    const lastSentAt = recentSubmissions.get(dedupeKey);
    if (lastSentAt && now - lastSentAt < 60 * 1000) {
      res.status(409).json({ ok: false, emailSent: false, error: 'Duplicate notification suppressed.' });
      return;
    }

    const preferredDays = Array.isArray(body.preferredDays)
      ? body.preferredDays.filter((d): d is string => typeof d === 'string').slice(0, 7)
      : [];

    if (preferredDays.length === 0) {
      res.status(400).json({ ok: false, emailSent: false, error: 'Preferred days are required.' });
      return;
    }

    const payload: ApplicationNotificationPayload = {
      applicationId,
      serviceType,
      serviceTitleAr: serviceTitleAr || serviceType,
      listedPriceUsd,
      upgradeClaim,
      upgradePreviousRef,
      fullName,
      email,
      whatsapp,
      country,
      occupation: asBoundedString(body.occupation, 40) || 'not_specified',
      experienceLevel: asBoundedString(body.experienceLevel, 40) || 'not_specified',
      consultationTopic: asBoundedString(body.consultationTopic, 200),
      consultationQuestion: asBoundedString(body.consultationQuestion, 1500),
      courseReason: asBoundedString(body.courseReason, 1000),
      skillsToOffer: asBoundedString(body.skillsToOffer, 1000),
      workedOnPlatformsBefore: asBoundedString(body.workedOnPlatformsBefore, 40) || 'not_specified',
      expectations: asBoundedString(body.expectations, 1000),
      preferredDays,
      preferredTimeOfDay: asBoundedString(body.preferredTimeOfDay, 40) || 'flexible',
      preferredTimezone: asBoundedString(body.preferredTimezone, 100),
      scheduleNotes: asBoundedString(body.scheduleNotes, 1000),
      surveyMotivation: asBoundedString(body.surveyMotivation, 300),
      surveyKnowledgeLevel: asBoundedString(body.surveyKnowledgeLevel, 200),
      surveyHasSkill: asBoundedString(body.surveyHasSkill, 200),
      surveyTargetPlatform: asBoundedString(body.surveyTargetPlatform, 200),
      surveyBiggestChallenge: asBoundedString(body.surveyBiggestChallenge, 300),
      surveyPostCourseGoal: asBoundedString(body.surveyPostCourseGoal, 500),
      paymentMethod,
      paymentReference: asBoundedString(body.paymentReference, 120),
      submittedAtIso: asBoundedString(body.submittedAtIso, 40) || new Date().toISOString(),
    };

    const cfg = getEmailProviderConfig();
    if (!cfg.configured) {
      res.json({
        ok: true,
        emailSent: false,
        instructorEmailSent: false,
        studentEmailSent: false,
        configured: false,
        provider: null,
        message: 'Application saved in database. Email notification service is not configured yet.',
      });
      return;
    }

    const instructorEmail = formatApplicationEmail(payload);
    const studentEmail = formatStudentAcknowledgmentEmail(payload);

    const [instructorResult, studentResult] = await Promise.all([
      dispatchEmail({
        to: [cfg.recipient],
        replyTo: payload.email,
        subject: instructorEmail.subject,
        html: instructorEmail.html,
        text: instructorEmail.text,
      }),
      dispatchEmail({
        to: [payload.email],
        replyTo: cfg.recipient,
        subject: studentEmail.subject,
        html: studentEmail.html,
        text: studentEmail.text,
      }),
    ]);

    const instructorEmailSent = instructorResult.ok;
    const studentEmailSent = studentResult.ok;

    if (!instructorEmailSent && !studentEmailSent) {
      res.status(502).json({
        ok: false,
        emailSent: false,
        instructorEmailSent: false,
        studentEmailSent: false,
        configured: true,
        error: !instructorResult.ok ? instructorResult.error : 'Failed to send notification emails.',
      });
      return;
    }

    recentSubmissions.set(dedupeKey, now);
    res.json({
      ok: true,
      emailSent: instructorEmailSent,
      instructorEmailSent,
      studentEmailSent,
      configured: true,
      provider: cfg.provider,
      ...(!instructorResult.ok ? { instructorEmailError: instructorResult.error } : {}),
      ...(!studentResult.ok ? { studentEmailError: studentResult.error } : {}),
    });
  });

  // Protected admin route: send Booking Confirmation & Payment Instructions email to applicant
  app.post('/api/send-confirmation', async (req: Request, res: Response) => {
    const authCheck = await verifyAdminBearerToken(req);
    if (!authCheck.ok) {
      res.status(authCheck.status).json({ ok: false, emailSent: false, error: authCheck.error });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ ok: false, emailSent: false, error: 'Invalid request body.' });
      return;
    }

    const applicantName = asBoundedString(body.applicantName, 120);
    const applicantEmail = asBoundedString(body.applicantEmail, 150);
    const serviceTitleAr = asBoundedString(body.serviceTitleAr, 120);
    const serviceNameEn = asBoundedString(body.serviceNameEn, 120);
    const durationAr = asBoundedString(body.durationAr, 80);
    const agreedDateTime = asBoundedString(body.agreedDateTime, 200);
    const listedPriceUsd = Number(body.listedPriceUsd);
    const discountUsd = Number(body.discountUsd || 0);
    const finalPriceUsd = Number(body.finalPriceUsd);
    const paymentMethod = asBoundedString(body.paymentMethod, 32) as 'instapay' | 'vodafone_cash' | 'bank_transfer';
    const paymentMobileNumber = asBoundedString(body.paymentMobileNumber, 30);
    const bankName = asBoundedString(body.bankName, 120);
    const bankAccountHolder = asBoundedString(body.bankAccountHolder, 120);
    const bankAccountNumberOrIban = asBoundedString(body.bankAccountNumberOrIban, 120);
    const instructorReplyTo = asBoundedString(body.instructorEmail, 150) || getEffectiveRecipientEmail();
    const extraNotes = asBoundedString(body.extraNotes, 600);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (
      !applicantName ||
      !emailRegex.test(applicantEmail) ||
      !serviceTitleAr ||
      !durationAr ||
      agreedDateTime.length < 3 ||
      !VALID_PAYMENTS.has(paymentMethod) ||
      !Number.isFinite(listedPriceUsd) ||
      !Number.isFinite(finalPriceUsd)
    ) {
      res.status(400).json({
        ok: false,
        emailSent: false,
        error: 'يرجى استكمال الموعد المتفق عليه وبيانات الحجز قبل إرسال التأكيد.',
      });
      return;
    }

    // Verify required payment details are configured for the selected method
    if (paymentMethod === 'instapay' || paymentMethod === 'vodafone_cash') {
      if (paymentMobileNumber.length < 6) {
        res.status(400).json({
          ok: false,
          emailSent: false,
          error: 'يرجى إدخال رقم الهاتف المشترك (PAYMENT_MOBILE_NUMBER) في إعدادات الدفع أولاً.',
        });
        return;
      }
    } else if (paymentMethod === 'bank_transfer') {
      if (!bankName || !bankAccountHolder || !bankAccountNumberOrIban) {
        res.status(400).json({
          ok: false,
          emailSent: false,
          error: 'يرجى استكمال بيانات الحساب البنكي في إعدادات الدفع الخاصة بالمدرب أولاً.',
        });
        return;
      }
    }

    const paymentDetailsHtml =
      paymentMethod === 'bank_transfer'
        ? `
          <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:16px;margin-top:16px;">
            <p style="margin:0 0 8px;font-weight:700;color:#0f172a;">تعليمات التحويل البنكي (Bank Transfer):</p>
            <p style="margin:4px 0;color:#334155;"><strong>اسم البنك:</strong> ${escapeHtml(bankName)}</p>
            <p style="margin:4px 0;color:#334155;"><strong>اسم صاحب الحساب:</strong> ${escapeHtml(bankAccountHolder)}</p>
            <p style="margin:4px 0;color:#334155;"><strong>رقم الحساب / IBAN:</strong> <span dir="ltr">${escapeHtml(bankAccountNumberOrIban)}</span></p>
          </div>
        `
        : `
          <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:16px;margin-top:16px;">
            <p style="margin:0 0 8px;font-weight:700;color:#0f172a;">تعليمات الدفع عبر ${escapeHtml(PAYMENT_LABELS[paymentMethod])}:</p>
            <p style="margin:4px 0;color:#334155;"><strong>رقم الهاتف المعتمد للتحويل:</strong> <span dir="ltr">${escapeHtml(paymentMobileNumber)}</span></p>
            <p style="margin:6px 0 0;font-size:13px;color:#475569;">برجاء إرسال صورة أو رقم مرجع التحويل عبر الواتساب أو الرد على هذا البريد لتأكيد استلام الدفعة.</p>
          </div>
        `;

    const discountRowHtml =
      discountUsd > 0
        ? `
          <tr>
            <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-weight:600;background:#f8fafc;">الخصم المطبق (ترقية)</td>
            <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;color:#0f766e;font-weight:600;">-$${escapeHtml(String(discountUsd))}</td>
          </tr>
        `
        : '';

    const subject = `تأكيد حجز التدريب الفردي وتعليمات الدفع – ${serviceTitleAr}`;

    const html = `
      <div dir="rtl" style="font-family:Arial,Helvetica,sans-serif;max-width:680px;margin:0 auto;padding:24px;background:#ffffff;color:#0f172a;text-align:right;">
        <div style="border-bottom:2px solid #0f172a;padding-bottom:14px;margin-bottom:18px;">
          <h1 style="margin:0 0 6px;font-size:20px;color:#0f172a;">تأكيد حجزك في التدريب الفردي</h1>
          <p style="margin:0;font-size:14px;color:#475569;">أهلاً ${escapeHtml(applicantName)}، تم مراجعة طلبك وتأكيد الحجز مبدئياً بانتظار إتمام الدفع.</p>
        </div>

        <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;font-size:14px;">
          <tr>
            <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-weight:600;background:#f8fafc;width:200px;">الخدمة المختارة</td>
            <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;">${escapeHtml(serviceTitleAr)} (${escapeHtml(serviceNameEn)})</td>
          </tr>
          <tr>
            <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-weight:600;background:#f8fafc;">المدة</td>
            <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;">${escapeHtml(durationAr)}</td>
          </tr>
          <tr>
            <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-weight:600;background:#f8fafc;">الموعد المتفق عليه</td>
            <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-weight:600;">${escapeHtml(agreedDateTime)}</td>
          </tr>
          <tr>
            <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-weight:600;background:#f8fafc;">السعر الأساسي</td>
            <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;">$${escapeHtml(String(listedPriceUsd))}</td>
          </tr>
          ${discountRowHtml}
          <tr>
            <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-weight:600;background:#f8fafc;">المبلغ المطلوب دفعه</td>
            <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-weight:700;font-size:16px;color:#0f172a;">$${escapeHtml(String(finalPriceUsd))}</td>
          </tr>
        </table>

        ${paymentDetailsHtml}

        ${
          extraNotes
            ? `<p style="margin-top:16px;padding:12px;background:#f8fafc;border-radius:8px;font-size:13px;color:#334155;"><strong>ملاحظات إضافية:</strong> ${escapeHtml(extraNotes)}</p>`
            : ''
        }

        <p style="margin-top:20px;font-size:13px;color:#475569;">مع تحياتي،<br/>م. شريف السعيد — مدرب العمل الحر وتطوير المسار المهني</p>
      </div>
    `;

    const textLines = [
      `أهلاً ${applicantName}، تم تأكيد حجزك بانتظار إتمام الدفع.`,
      `الخدمة: ${serviceTitleAr} (${serviceNameEn})`,
      `المدة: ${durationAr}`,
      `الموعد المتفق عليه: ${agreedDateTime}`,
      `السعر الأساسي: $${listedPriceUsd}`,
      ...(discountUsd > 0 ? [`الخصم المطبق: -$${discountUsd}`] : []),
      `المبلغ المطلوب دفعه: $${finalPriceUsd}`,
      paymentMethod === 'bank_transfer'
        ? `التحويل البنكي — البنك: ${bankName} | صاحب الحساب: ${bankAccountHolder} | الحساب/IBAN: ${bankAccountNumberOrIban}`
        : `${PAYMENT_LABELS[paymentMethod]} — رقم التحويل: ${paymentMobileNumber}`,
      ...(extraNotes ? [`ملاحظات: ${extraNotes}`] : []),
    ];

    const result = await dispatchEmail({
      to: [applicantEmail],
      replyTo: instructorReplyTo,
      subject,
      html,
      text: textLines.join('\n'),
    });

    if (!result.ok) {
      res.status(result.configured ? 502 : 200).json({
        ok: false,
        emailSent: false,
        configured: result.configured,
        error: result.error,
      });
      return;
    }

    res.json({
      ok: true,
      emailSent: true,
      configured: true,
      provider: result.provider,
    });
  });

  app.use('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ ok: false, error: 'API endpoint not found.' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use('/assets', express.static(path.resolve(__dirname, 'public/assets')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});

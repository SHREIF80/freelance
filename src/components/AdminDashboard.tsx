import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  Lock,
  Loader2,
  LogOut,
  Mail,
  MessageCircle,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { DEFAULT_ADMIN_PAYMENT_SETTINGS } from '../data/defaultSiteContent';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { parseJsonSafe } from '../lib/safeJson';
import type {
  AdminPaymentSettings,
  ApplicationStatus,
  CourseApplicationRecord,
  ExperienceLevel,
  ServiceType,
  SiteContent,
} from '../types/course';

interface AdminDashboardProps {
  user: User | null;
  authReady: boolean;
  siteContent: SiteContent;
  onSiteContentUpdated: (next: SiteContent) => void;
  onBackToSite: () => void;
}

const ADMIN_EMAIL = 'shreif.said2016@gmail.com';

const STATUS_LABELS: Record<ApplicationStatus, string> = {
  new_application: 'طلب جديد (New Application)',
  under_review: 'قيد المراجعة (Under Review)',
  confirmed_awaiting_payment: 'تم تأكيد الحجز – بانتظار الدفع',
  payment_received: 'تم استلام الدفع (Payment Received)',
  training_scheduled: 'تم جدولة التدريب (Training Scheduled)',
  completed: 'مكتمل (Completed)',
  cancelled: 'ملغي (Cancelled)',
};

const EXPERIENCE_LABELS: Record<ExperienceLevel, string> = {
  beginner: 'مبتدئ',
  some_experience: 'خبرة بسيطة',
  experienced: 'لديه خبرة',
  not_specified: 'غير محدد',
};

const OCCUPATION_LABELS: Record<string, string> = {
  student: 'طالب',
  employee: 'موظف',
  freelancer: 'مستقل',
  business_owner: 'صاحب عمل',
  other: 'أخرى',
  not_specified: 'غير محدد',
};

const DAY_AR: Record<string, string> = {
  sat: 'السبت',
  sun: 'الأحد',
  mon: 'الاثنين',
  tue: 'الثلاثاء',
  wed: 'الأربعاء',
  thu: 'الخميس',
  fri: 'الجمعة',
};

const TIME_AR: Record<string, string> = {
  morning: 'صباحاً',
  afternoon: 'ظهراً/عصراً',
  evening: 'مساءً',
  flexible: 'مرن',
};

const PAYMENT_AR: Record<string, string> = {
  instapay: 'إنستاباي',
  vodafone_cash: 'فودافون كاش',
  bank_transfer: 'تحويل بنكي',
};

function getStatusLabel(status: string): string {
  if (status === 'new') return STATUS_LABELS.new_application;
  return STATUS_LABELS[status as ApplicationStatus] || status;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  authReady,
  siteContent,
  onSiteContentUpdated,
  onBackToSite,
}) => {
  const [isAdminVerified, setIsAdminVerified] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<
    'applications' | 'payment_settings' | 'content' | 'email'
  >('applications');

  // Applications state
  const [applications, setApplications] = useState<CourseApplicationRecord[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);
  const [appsError, setAppsError] = useState('');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [expFilter, setExpFilter] = useState<string>('all');
  const [serviceFilter, setServiceFilter] = useState<string>('all');

  // Detail modal
  const [selectedApp, setSelectedApp] = useState<CourseApplicationRecord | null>(null);
  const [editStatus, setEditStatus] = useState<ApplicationStatus>('new_application');
  const [editAgreedDateTime, setEditAgreedDateTime] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editUpgradeApproved, setEditUpgradeApproved] = useState(false);
  const [savingDetail, setSavingDetail] = useState(false);
  const [sendingConfirmation, setSendingConfirmation] = useState(false);
  const [confirmationFeedback, setConfirmationFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Admin-only payment & bank settings
  const [paymentSettings, setPaymentSettings] = useState<AdminPaymentSettings>(
    DEFAULT_ADMIN_PAYMENT_SETTINGS
  );
  const [savingPaymentSettings, setSavingPaymentSettings] = useState(false);
  const [paymentSettingsFeedback, setPaymentSettingsFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Content editor state
  const [draftContent, setDraftContent] = useState<SiteContent>(siteContent);
  const [savingContent, setSavingContent] = useState(false);
  const [contentFeedback, setContentFeedback] = useState('');

  // Email status & test trigger
  const [emailStatus, setEmailStatus] = useState<{
    configured: boolean;
    provider: string | null;
    recipientMasked: string;
  } | null>(null);
  const [apiDiagnostic, setApiDiagnostic] = useState<{
    checked: boolean;
    reachable: boolean;
    status: number;
    origin: string;
  } | null>(null);
  const [testingEmail, setTestingEmail] = useState(false);
  const [testEmailFeedback, setTestEmailFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setDraftContent(siteContent);
  }, [siteContent]);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setIsAdminVerified(false);
      return;
    }
    let cancelled = false;
    const verifyAdmin = async () => {
      setCheckingAdmin(true);
      try {
        if (user.emailVerified && user.email === ADMIN_EMAIL) {
          if (!cancelled) setIsAdminVerified(true);
          return;
        }
        const adminDoc = await getDoc(doc(db, 'admins', user.uid));
        if (!cancelled) {
          setIsAdminVerified(user.emailVerified && adminDoc.exists());
        }
      } catch {
        if (!cancelled) setIsAdminVerified(false);
      } finally {
        if (!cancelled) setCheckingAdmin(false);
      }
    };
    verifyAdmin();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const loadApplications = async () => {
    if (!isAdminVerified) return;
    setLoadingApps(true);
    setAppsError('');
    try {
      const q = query(
        collection(db, 'applications'),
        orderBy('createdAt', 'desc'),
        limit(100)
      );
      const snap = await getDocs(q);
      const list: CourseApplicationRecord[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CourseApplicationRecord, 'id'>),
      }));
      setApplications(list);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, 'applications');
      } catch {
        setAppsError('تعذر تحميل قائمة الطلبات. تأكد من صلاحيات المشرف واتصال الإنترنت.');
      }
    } finally {
      setLoadingApps(false);
    }
  };

  const loadAdminPaymentSettings = async () => {
    if (!isAdminVerified) return;
    try {
      const snap = await getDoc(doc(db, 'admin_settings', 'payment'));
      if (snap.exists()) {
        const data = snap.data() as Partial<AdminPaymentSettings>;
        setPaymentSettings({
          ...DEFAULT_ADMIN_PAYMENT_SETTINGS,
          ...data,
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, 'admin_settings/payment');
    }
  };

  const refreshEmailStatus = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    fetch('/api/health')
      .then((r) => parseJsonSafe<{ status?: string }>(r))
      .then((parsed) => {
        setApiDiagnostic({
          checked: true,
          reachable: Boolean(parsed.ok && parsed.data?.status === 'ok'),
          status: parsed.status,
          origin,
        });
      })
      .catch(() => {
        setApiDiagnostic({
          checked: true,
          reachable: false,
          status: 0,
          origin,
        });
      });

    fetch('/api/email-status')
      .then((r) =>
        parseJsonSafe<{
          configured: boolean;
          provider: string | null;
          recipientMasked: string;
        }>(r)
      )
      .then((parsed) => {
        if (parsed.ok && parsed.data) setEmailStatus(parsed.data);
      })
      .catch(() => {});
  };

  const handleSendTestEmail = async () => {
    if (!user) return;
    setTestingEmail(true);
    setTestEmailFeedback(null);
    try {
      const idToken = await user.getIdToken();
      const resp = await fetch('/api/admin/test-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
      });
      const parsed = await parseJsonSafe<{
        ok?: boolean;
        emailSent?: boolean;
        provider?: string;
        recipientMasked?: string;
        error?: string;
      }>(resp);

      if (!parsed.data) {
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        setTestEmailFeedback({
          type: 'error',
          text: `تعذر الوصول إلى خادم البريد (الحالة: ${parsed.status} على النطاق: ${origin}). تأكد من فتح التطبيق من رابط التطوير النشط (ais-dev) وليس من معاينة ثابتة أو رابط قديم.`,
        });
        return;
      }

      const data = parsed.data;
      if (data.emailSent) {
        setTestEmailFeedback({
          type: 'success',
          text: `تم إرسال رسالة الاختبار بنجاح عبر (${data.provider}) إلى (${data.recipientMasked || emailStatus?.recipientMasked}). تحقق من صندوق الوارد أو الرسائل غير المرغوب فيها.`,
        });
      } else {
        setTestEmailFeedback({
          type: 'error',
          text: data.error || 'تعذر إرسال رسالة الاختبار. تحقق من إعدادات البريد في Secrets.',
        });
      }
    } catch {
      setTestEmailFeedback({
        type: 'error',
        text: 'حدث خطأ أثناء الاتصال بالخادم لإرسال رسالة الاختبار.',
      });
    } finally {
      setTestingEmail(false);
    }
  };

  useEffect(() => {
    if (isAdminVerified) {
      loadApplications();
      loadAdminPaymentSettings();
      refreshEmailStatus();
    }
  }, [isAdminVerified]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      const msg = err instanceof Error ? err.message : String(err);
      if (code === 'auth/unauthorized-domain' || msg.includes('auth/unauthorized-domain')) {
        const currentHost =
          typeof window !== 'undefined' ? window.location.hostname : '';
        setAuthError(
          `النطاق الحالي (${currentHost}) غير مضاف في قائمة النطاقات المصرح بها (Authorized domains) داخل مشروع Firebase (${import.meta.env.VITE_FIREBASE_PROJECT_ID || 'gen-lang-client-0031463282'}). يرجى إضافته من Firebase Console -> Authentication -> Settings -> Authorized domains ثم إعادة المحاولة.`
        );
      } else if (code === 'auth/popup-blocked' || msg.includes('auth/popup-blocked')) {
        setAuthError(
          'قام المتصفح بحظر نافذة تسجيل الدخول المنبثقة. يرجى السماح بالنوافذ المنبثقة لهذا الموقع والمحاولة مرة أخرى.'
        );
      } else {
        setAuthError(msg || 'تعذر تسجيل الدخول. يرجى المحاولة مرة أخرى.');
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setApplications([]);
  };

  const openDetailModal = (app: CourseApplicationRecord) => {
    setSelectedApp(app);
    setEditStatus(
      (app.status as string) === 'new' ? 'new_application' : app.status
    );
    setEditAgreedDateTime(app.agreedDateTime || '');
    setEditNotes(app.adminNotes || '');
    setEditUpgradeApproved(Boolean(app.upgradeApproved));
    setConfirmationFeedback(null);
    setConfirmDeleteId(null);
  };

  const computeNetPrice = (app: CourseApplicationRecord, approved: boolean): number => {
    if (!approved) return app.listedPriceUsd;
    if (app.serviceType === 'essentials' && app.upgradeClaim === 'from_consultation') {
      return Math.max(0, app.listedPriceUsd - 10);
    }
    if (app.serviceType === 'professional' && app.upgradeClaim === 'from_consultation') {
      return Math.max(0, app.listedPriceUsd - 10);
    }
    if (app.serviceType === 'professional' && app.upgradeClaim === 'from_essentials') {
      return Math.max(0, app.listedPriceUsd - 20);
    }
    return app.listedPriceUsd;
  };

  const handleQuickStatusChange = async (
    app: CourseApplicationRecord,
    nextStatus: ApplicationStatus
  ) => {
    try {
      await updateDoc(doc(db, 'applications', app.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setApplications((prev) =>
        prev.map((item) => (item.id === app.id ? { ...item, status: nextStatus } : item))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `applications/${app.id}`);
    }
  };

  const handleSaveDetail = async () => {
    if (!selectedApp) return;
    setSavingDetail(true);
    const nextFinalPrice = computeNetPrice(selectedApp, editUpgradeApproved);
    try {
      await updateDoc(doc(db, 'applications', selectedApp.id), {
        status: editStatus,
        agreedDateTime: editAgreedDateTime.trim().slice(0, 200),
        adminNotes: editNotes.slice(0, 2000),
        upgradeApproved: editUpgradeApproved,
        finalPriceUsd: nextFinalPrice,
        updatedAt: serverTimestamp(),
      });
      setApplications((prev) =>
        prev.map((item) =>
          item.id === selectedApp.id
            ? {
                ...item,
                status: editStatus,
                agreedDateTime: editAgreedDateTime.trim().slice(0, 200),
                adminNotes: editNotes.slice(0, 2000),
                upgradeApproved: editUpgradeApproved,
                finalPriceUsd: nextFinalPrice,
              }
            : item
        )
      );
      setSelectedApp(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `applications/${selectedApp.id}`);
    } finally {
      setSavingDetail(false);
    }
  };

  const handleSendConfirmation = async () => {
    if (!selectedApp || !user) return;
    if (editAgreedDateTime.trim().length < 3) {
      setConfirmationFeedback({
        type: 'error',
        text: 'يرجى كتابة الموعد المتفق عليه (اليوم والتاريخ والساعة) قبل إرسال إشعار التأكيد.',
      });
      return;
    }

    setSendingConfirmation(true);
    setConfirmationFeedback(null);

    const netPrice = computeNetPrice(selectedApp, editUpgradeApproved);
    const discountUsd = Math.max(0, selectedApp.listedPriceUsd - netPrice);
    const serviceObj = siteContent.services[selectedApp.serviceType];

    try {
      const idToken = await user.getIdToken();
      const resp = await fetch('/api/send-confirmation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          applicantName: selectedApp.fullName,
          applicantEmail: selectedApp.email,
          serviceTitleAr: selectedApp.serviceTitleAr,
          serviceNameEn: serviceObj?.nameEn || selectedApp.serviceType,
          durationAr: serviceObj?.durationAr || '',
          agreedDateTime: editAgreedDateTime.trim(),
          listedPriceUsd: selectedApp.listedPriceUsd,
          discountUsd,
          finalPriceUsd: netPrice,
          paymentMethod: selectedApp.paymentMethod,
          paymentMobileNumber: paymentSettings.paymentMobileNumber.trim(),
          bankName: paymentSettings.bankName.trim(),
          bankAccountHolder: paymentSettings.bankAccountHolder.trim(),
          bankAccountNumberOrIban: paymentSettings.bankAccountNumberOrIban.trim(),
          instructorEmail: paymentSettings.notificationEmail.trim(),
          extraNotes: editNotes.trim(),
        }),
      });

      const parsed = await parseJsonSafe<{
        ok?: boolean;
        emailSent?: boolean;
        error?: string;
      }>(resp);

      if (!parsed.data) {
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        setConfirmationFeedback({
          type: 'error',
          text: `تعذر الوصول إلى خادم إرسال البريد (الحالة: ${parsed.status} على النطاق: ${origin}). تأكد من فتح لوحة التحكم عبر رابط التطوير النشط (ais-dev) ثم أعد المحاولة.`,
        });
        setSendingConfirmation(false);
        return;
      }

      const data = parsed.data;

      if (!resp.ok || !data.emailSent) {
        setConfirmationFeedback({
          type: 'error',
          text:
            data.error ||
            'تعذر إرسال رسالة التأكيد. تأكد من إعداد خادم البريد الإلكتروني ومن إدخال بيانات الدفع في إعدادات المدرب.',
        });
        setSendingConfirmation(false);
        return;
      }

      const nowIso = new Date().toISOString();
      const nextStatus: ApplicationStatus = 'confirmed_awaiting_payment';

      await updateDoc(doc(db, 'applications', selectedApp.id), {
        status: nextStatus,
        agreedDateTime: editAgreedDateTime.trim().slice(0, 200),
        confirmationSentAt: nowIso,
        adminNotes: editNotes.slice(0, 2000),
        upgradeApproved: editUpgradeApproved,
        finalPriceUsd: netPrice,
        updatedAt: serverTimestamp(),
      });

      setEditStatus(nextStatus);
      setSelectedApp((prev) =>
        prev
          ? {
              ...prev,
              status: nextStatus,
              agreedDateTime: editAgreedDateTime.trim(),
              confirmationSentAt: nowIso,
              upgradeApproved: editUpgradeApproved,
              finalPriceUsd: netPrice,
            }
          : null
      );
      setApplications((prev) =>
        prev.map((item) =>
          item.id === selectedApp.id
            ? {
                ...item,
                status: nextStatus,
                agreedDateTime: editAgreedDateTime.trim(),
                confirmationSentAt: nowIso,
                adminNotes: editNotes.slice(0, 2000),
                upgradeApproved: editUpgradeApproved,
                finalPriceUsd: netPrice,
              }
            : item
        )
      );
      setConfirmationFeedback({
        type: 'success',
        text: 'تم إرسال رسالة تأكيد الحجز وتعليمات الدفع إلى بريد المتقدم وتحديث الحالة إلى (تم تأكيد الحجز – بانتظار الدفع).',
      });
    } catch (err) {
      setConfirmationFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'حدث خطأ أثناء إرسال تأكيد الحجز.',
      });
    } finally {
      setSendingConfirmation(false);
    }
  };

  const handleDeleteApp = async (appId: string) => {
    try {
      await deleteDoc(doc(db, 'applications', appId));
      setApplications((prev) => prev.filter((item) => item.id !== appId));
      setSelectedApp(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `applications/${appId}`);
    }
  };

  const handleSaveAdminPaymentSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingPaymentSettings(true);
    setPaymentSettingsFeedback(null);

    const trimmedMobile = paymentSettings.paymentMobileNumber.trim().slice(0, 30);
    const showPublic =
      Boolean(paymentSettings.showSharedMobileOnPublicSite) && trimmedMobile.length >= 6;
    const trimmedNotifEmail = paymentSettings.notificationEmail.trim().slice(0, 150);
    const trimmedWhatsapp = paymentSettings.whatsappNumber.trim().slice(0, 30);

    try {
      // 1. Save full sensitive settings (including bank details) in admin-only collection
      await setDoc(doc(db, 'admin_settings', 'payment'), {
        paymentMobileNumber: trimmedMobile,
        showSharedMobileOnPublicSite: showPublic,
        bankName: paymentSettings.bankName.trim().slice(0, 120),
        bankAccountHolder: paymentSettings.bankAccountHolder.trim().slice(0, 120),
        bankAccountNumberOrIban: paymentSettings.bankAccountNumberOrIban.trim().slice(0, 120),
        notificationEmail: trimmedNotifEmail,
        whatsappNumber: trimmedWhatsapp,
        updatedAt: serverTimestamp(),
      });

      // 2. Sync ONLY public-safe fields to site_content/main (never bank details!)
      const nextSiteContent: SiteContent = {
        ...siteContent,
        payments: {
          ...siteContent.payments,
          paymentMobileNumber: showPublic ? trimmedMobile : '',
          showSharedMobileOnPublicSite: showPublic,
        },
        contact: {
          ...siteContent.contact,
          whatsappNumber: trimmedWhatsapp || siteContent.contact.whatsappNumber,
          phoneDisplay: trimmedWhatsapp || siteContent.contact.phoneDisplay,
        },
      };

      await setDoc(doc(db, 'site_content', 'main'), {
        instructor: nextSiteContent.instructor,
        services: nextSiteContent.services,
        payments: nextSiteContent.payments,
        contact: nextSiteContent.contact,
        updatedAt: serverTimestamp(),
      });

      onSiteContentUpdated(nextSiteContent);

      // 3. Sync runtime notification email target on backend
      if (trimmedNotifEmail) {
        const idToken = await user.getIdToken();
        await fetch('/api/admin/notification-target', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ notificationEmail: trimmedNotifEmail }),
        });
        refreshEmailStatus();
      }

      setPaymentSettingsFeedback({
        type: 'success',
        text: 'تم حفظ إعدادات الدفع والحساب البنكي بأمان. بيانات البنك محفوظة للمدرب فقط ولا تظهر للعامة.',
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'admin_settings/payment');
      } catch {
        setPaymentSettingsFeedback({
          type: 'error',
          text: 'تعذر حفظ إعدادات الدفع. تحقق من صلاحيات الحساب واتصال الإنترنت.',
        });
      }
    } finally {
      setSavingPaymentSettings(false);
    }
  };

  const handleSaveSiteContent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingContent(true);
    setContentFeedback('');
    try {
      await setDoc(doc(db, 'site_content', 'main'), {
        instructor: draftContent.instructor,
        services: draftContent.services,
        payments: draftContent.payments,
        contact: draftContent.contact,
        updatedAt: serverTimestamp(),
      });
      onSiteContentUpdated(draftContent);
      setContentFeedback('تم حفظ تعديلات الموقع ونشرها بنجاح.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'site_content/main');
      } catch {
        setContentFeedback('تعذر حفظ التعديلات. تحقق من صلاحيات الحساب.');
      }
    } finally {
      setSavingContent(false);
    }
  };

  // Detect matching earlier application for upgrade verification helper
  const hasPreviousBookingMatch = (app: CourseApplicationRecord): boolean => {
    if (app.upgradeClaim === 'none') return false;
    const normalizedEmail = app.email.toLowerCase();
    const refLower = (app.upgradePreviousRef || '').toLowerCase();
    return applications.some(
      (other) =>
        other.id !== app.id &&
        (other.email.toLowerCase() === normalizedEmail ||
          (refLower && other.email.toLowerCase() === refLower) ||
          (refLower && other.id.toLowerCase() === refLower))
    );
  };

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      const normalizedStatus =
        (app.status as string) === 'new' ? 'new_application' : app.status;
      if (statusFilter !== 'all' && normalizedStatus !== statusFilter) return false;
      if (expFilter !== 'all' && app.experienceLevel !== expFilter) return false;
      if (serviceFilter !== 'all' && app.serviceType !== serviceFilter) return false;
      if (q) {
        const hay = `${app.fullName} ${app.email} ${app.whatsapp} ${app.country}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [applications, searchQuery, statusFilter, expFilter, serviceFilter]);

  const kpiStats = useMemo(() => {
    return {
      total: applications.length,
      newCount: applications.filter(
        (a) => a.status === 'new_application' || (a.status as string) === 'new'
      ).length,
      awaitingPayment: applications.filter(
        (a) => a.status === 'confirmed_awaiting_payment'
      ).length,
      scheduledOrPaid: applications.filter(
        (a) => a.status === 'payment_received' || a.status === 'training_scheduled'
      ).length,
    };
  }, [applications]);

  const formatDate = (ts: CourseApplicationRecord['createdAt']): string => {
    if (!ts) return '—';
    const d =
      ts instanceof Date
        ? ts
        : typeof (ts as { toDate?: () => Date }).toDate === 'function'
        ? (ts as { toDate: () => Date }).toDate()
        : null;
    if (!d) return '—';
    return d.toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (!authReady || checkingAdmin) {
    return (
      <div dir="rtl" className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-slate-700 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-teal-700" />
          <span>جارٍ التحقق من الجلسة...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div dir="rtl" className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8">
          <button
            type="button"
            onClick={onBackToSite}
            className="text-xs text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5 mb-6"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>العودة للموقع العام</span>
          </button>

          <h1 className="font-display text-2xl font-bold text-slate-900 mb-2">
            بوابة المدرب — تسجيل الدخول
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-5">
            هذه اللوحة محمية ومخصصة للمهندس شريف السعيد لمراجعة طلبات الحجز، إرسال تأكيدات الدفع، وإدارة إعدادات الدفع والحساب البنكي.
          </p>

          {typeof window !== 'undefined' && (
            <div className="mb-5 p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 space-y-1.5">
              <p>النطاق الحالي للمتصفح:</p>
              <div className="flex items-center justify-between gap-2">
                <code
                  dir="ltr"
                  className="font-mono-num bg-white border border-slate-200 rounded px-2 py-1 text-slate-900 select-all truncate"
                >
                  {window.location.hostname}
                </code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(window.location.hostname).catch(() => {});
                  }}
                  className="px-2.5 py-1 bg-white border border-slate-300 rounded text-slate-700 hover:bg-slate-100 shrink-0"
                >
                  نسخ
                </button>
              </div>
            </div>
          )}

          {authError && (
            <div className="mb-4 p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-900 space-y-2 leading-relaxed">
              <p>{authError}</p>
              {authError.includes('Authorized domains') && typeof window !== 'undefined' && (
                <div className="pt-1 space-y-2">
                  <a
                    href="https://console.firebase.google.com/project/gen-lang-client-0031463282/authentication/settings"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block font-semibold text-teal-800 underline hover:text-teal-900"
                  >
                    إضافة النطاق الحالي في Firebase Console → Authorized domains
                  </a>
                </div>
              )}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="w-full py-3 px-4 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-teal-700 transition-colors"
            >
              تسجيل الدخول بحساب Google المعتمد
            </button>

            <a
              href="/admin"
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full py-2.5 px-4 text-center bg-white border border-slate-300 text-slate-800 text-xs font-medium rounded-lg hover:bg-slate-50 transition-colors"
            >
              فتح لوحة التحكم في تبويب مستقل
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdminVerified) {
    return (
      <div dir="rtl" className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center">
          <ShieldAlert className="w-10 h-10 text-red-600 mx-auto mb-3" />
          <h1 className="font-display text-xl font-bold text-slate-900 mb-2">
            غير مصرح بالدخول
          </h1>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            الحساب المسجل (<span dir="ltr">{user.email}</span>) غير مخوّل للوصول إلى لوحة إدارة الطلبات.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleSignOut}
              className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800"
            >
              تسجيل الخروج
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="px-4 py-2 bg-white border border-slate-300 text-slate-800 text-sm font-medium rounded-lg hover:bg-slate-50"
            >
              العودة للموقع
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 text-slate-900">
      {/* Admin Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onBackToSite}
              className="text-sm font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <ArrowRight className="w-4 h-4" />
              <span>الموقع العام</span>
            </button>
            <span aria-hidden="true" className="text-slate-300">
              /
            </span>
            <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 truncate">
              لوحة إدارة الحجوزات وإعدادات الدفع
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline text-xs text-slate-500" dir="ltr">
              {user.email}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {apiDiagnostic && !apiDiagnostic.reachable && (
          <div
            role="alert"
            className="mb-6 p-4 bg-amber-50 border border-amber-300 rounded-xl text-xs sm:text-sm text-amber-950 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">
                تنبيه: خادم البريد الخلفي (/api/*) غير مستجيب على النطاق الحالي
              </p>
              <p className="leading-relaxed">
                النطاق المفتوح حالياً هو{' '}
                <code dir="ltr" className="font-mono-num bg-white px-1.5 py-0.5 rounded border border-amber-200">
                  {apiDiagnostic.origin}
                </code>{' '}
                (استجابة <span className="font-mono-num">{apiDiagnostic.status}</span>). لإرسال الإشعارات وتأكيدات البريد، تأكد من فتح اللوحة عبر رابط التطوير المباشر النشط وإعادة النشر إذا كنت تستخدم رابط المشاركة.
              </p>
            </div>
          </div>
        )}

        {/* Dashboard Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="inline-flex flex-wrap gap-1.5 p-1 bg-white border border-slate-200 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('applications')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                activeTab === 'applications'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              طلبات الالتحاق (<span className="font-mono-num">{applications.length}</span>)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('payment_settings')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                activeTab === 'payment_settings'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              إعدادات الدفع والبنك
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('content')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                activeTab === 'content'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              تعديل المحتوى والمناهج
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('email')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                activeTab === 'email'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              إشعارات البريد
            </button>
          </div>

          {activeTab === 'applications' && (
            <button
              type="button"
              onClick={loadApplications}
              disabled={loadingApps}
              className="px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingApps ? 'animate-spin' : ''}`} />
              <span>تحديث القائمة</span>
            </button>
          )}
        </div>

        {/* TAB 1: APPLICATIONS */}
        {activeTab === 'applications' && (
          <div className="space-y-6">
            {/* KPI Summary */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs text-slate-500">إجمالي الطلبات</p>
                <p className="font-display text-2xl font-bold text-slate-900 font-mono-num mt-1">
                  {kpiStats.total}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs text-slate-500">طلبات جديدة</p>
                <p className="font-display text-2xl font-bold text-teal-700 font-mono-num mt-1">
                  {kpiStats.newCount}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs text-slate-500">مؤكد – بانتظار الدفع</p>
                <p className="font-display text-2xl font-bold text-amber-700 font-mono-num mt-1">
                  {kpiStats.awaitingPayment}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs text-slate-500">مدفوع / مجدول للتدريب</p>
                <p className="font-display text-2xl font-bold text-slate-900 font-mono-num mt-1">
                  {kpiStats.scheduledOrPaid}
                </p>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث بالاسم، البريد، الواتساب..."
                  className="w-full pr-9 pl-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-teal-600"
                />
              </div>

              <select
                aria-label="تصفية حسب الخدمة"
                value={serviceFilter}
                onChange={(e) => setServiceFilter(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-teal-600"
              >
                <option value="all">جميع الخدمات</option>
                <option value="consultation">استشارة فردية ($10)</option>
                <option value="essentials">الكورس السريع ($20)</option>
                <option value="professional">البرنامج الاحترافي ($100)</option>
              </select>

              <select
                aria-label="تصفية حسب الحالة"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-teal-600"
              >
                <option value="all">جميع الحالات</option>
                {Object.entries(STATUS_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>

              <select
                aria-label="تصفية حسب مستوى الخبرة"
                value={expFilter}
                onChange={(e) => setExpFilter(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:border-teal-600"
              >
                <option value="all">جميع مستويات الخبرة</option>
                <option value="beginner">مبتدئ</option>
                <option value="some_experience">خبرة بسيطة</option>
                <option value="experienced">لديه خبرة</option>
              </select>
            </div>

            {appsError && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-900">
                {appsError}
              </div>
            )}

            {/* Structured Table */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {loadingApps ? (
                <div className="p-12 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-teal-700" />
                  <span>جارٍ تحميل الطلبات...</span>
                </div>
              ) : filteredApplications.length === 0 ? (
                <div className="p-12 text-center text-sm text-slate-500">
                  لا توجد طلبات مطابقة للتصفية الحالية.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                        <th className="py-3.5 px-4">المتقدم</th>
                        <th className="py-3.5 px-4">الخدمة والسعر</th>
                        <th className="py-3.5 px-4">الخبرة</th>
                        <th className="py-3.5 px-4">أهلية الترقية</th>
                        <th className="py-3.5 px-4">التاريخ</th>
                        <th className="py-3.5 px-4">الحالة</th>
                        <th className="py-3.5 px-4">إجراء</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredApplications.map((app) => {
                        const matchedPrev = hasPreviousBookingMatch(app);
                        const rowStatus: ApplicationStatus =
                          (app.status as string) === 'new'
                            ? 'new_application'
                            : app.status;
                        return (
                          <tr key={app.id} className="hover:bg-slate-50/70">
                            <td className="py-3.5 px-4 align-top">
                              <p className="font-semibold text-slate-900">{app.fullName}</p>
                              <p className="text-xs text-slate-500 mt-0.5" dir="ltr">
                                {app.email}
                              </p>
                              <p className="text-xs text-slate-600 font-mono-num" dir="ltr">
                                {app.whatsapp}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 align-top">
                              <p className="font-medium text-slate-900">{app.serviceTitleAr}</p>
                              <p className="text-xs text-slate-600 font-mono-num mt-0.5">
                                {app.upgradeApproved && app.finalPriceUsd !== app.listedPriceUsd ? (
                                  <>
                                    <span className="line-through text-slate-400 ml-1.5">
                                      ${app.listedPriceUsd}
                                    </span>
                                    <strong className="text-teal-700">${app.finalPriceUsd}</strong>
                                  </>
                                ) : (
                                  <span>${app.listedPriceUsd}</span>
                                )}
                                <span className="text-slate-400 mx-1">·</span>
                                <span>{PAYMENT_AR[app.paymentMethod] || app.paymentMethod}</span>
                              </p>
                            </td>
                            <td className="py-3.5 px-4 align-top text-xs text-slate-700">
                              <p>{EXPERIENCE_LABELS[app.experienceLevel] || app.experienceLevel}</p>
                              <p className="text-slate-500 mt-0.5">
                                {OCCUPATION_LABELS[app.occupation] || app.occupation}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 align-top text-xs">
                              {app.upgradeClaim === 'none' ? (
                                <span className="text-slate-400">تسجيل مباشر</span>
                              ) : app.upgradeApproved ? (
                                <span className="text-teal-700 font-semibold">
                                  معتمد (${app.finalPriceUsd})
                                </span>
                              ) : (
                                <div className="space-y-0.5">
                                  <span className="text-amber-700 font-semibold">
                                    {app.upgradeClaim === 'from_consultation'
                                      ? 'طلب ترقية استشارة (-$10)'
                                      : 'طلب ترقية سريع (-$20)'}
                                  </span>
                                  <p className="text-slate-500">
                                    {matchedPrev
                                      ? 'يوجد سجل سابق مطابق'
                                      : 'يرجى التحقق يدوياً'}
                                  </p>
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-4 align-top text-xs text-slate-600 font-mono-num whitespace-nowrap">
                              {formatDate(app.createdAt)}
                            </td>
                            <td className="py-3.5 px-4 align-top">
                              <select
                                aria-label={`تغيير حالة ${app.fullName}`}
                                value={rowStatus}
                                onChange={(e) =>
                                  handleQuickStatusChange(
                                    app,
                                    e.target.value as ApplicationStatus
                                  )
                                }
                                className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-none focus:border-teal-600 max-w-[200px]"
                              >
                                {Object.entries(STATUS_LABELS).map(([k, label]) => (
                                  <option key={k} value={k}>
                                    {label}
                                  </option>
                                ))}
                              </select>
                              {app.confirmationSentAt && (
                                <p className="text-[11px] text-teal-700 mt-1">
                                  تم إرسال التأكيد
                                </p>
                              )}
                            </td>
                            <td className="py-3.5 px-4 align-top">
                              <button
                                type="button"
                                onClick={() => openDetailModal(app)}
                                className="px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-lg hover:bg-teal-700 inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>المراجعة والتأكيد</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: ADMIN-ONLY PAYMENT & BANK SETTINGS */}
        {activeTab === 'payment_settings' && (
          <form onSubmit={handleSaveAdminPaymentSettings} className="max-w-3xl space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex items-start gap-3 pb-4 border-b border-slate-200">
                <Lock className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    إعدادات الدفع الموحد (InstaPay و Vodafone Cash)
                  </h2>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    يُستخدم رقم هاتف واحد مشترك (<span dir="ltr">PAYMENT_MOBILE_NUMBER</span>) لكلٍ من إنستاباي وفودافون كاش. لا يظهر أي رقم في الموقع العام إلا بعد إدخاله وتفعيل خيار العرض أدناه.
                  </p>
                </div>
              </div>

              <div>
                <label
                  htmlFor="paymentMobileNumber"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  رقم الهاتف المشترك للدفع (PAYMENT_MOBILE_NUMBER)
                </label>
                <input
                  id="paymentMobileNumber"
                  type="tel"
                  dir="ltr"
                  maxLength={30}
                  value={paymentSettings.paymentMobileNumber}
                  onChange={(e) =>
                    setPaymentSettings({
                      ...paymentSettings,
                      paymentMobileNumber: e.target.value,
                    })
                  }
                  placeholder="أدخل رقم الموبايل المعتمد لإنستاباي وفودافون كاش"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-left font-mono-num"
                />
              </div>

              <label className="flex items-start gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={paymentSettings.showSharedMobileOnPublicSite}
                  onChange={(e) =>
                    setPaymentSettings({
                      ...paymentSettings,
                      showSharedMobileOnPublicSite: e.target.checked,
                    })
                  }
                  className="mt-1 w-4 h-4 accent-teal-700"
                />
                <span className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  عرض رقم الدفع المشترك (إنستاباي / فودافون كاش) كوجهة تحويل في الموقع العام ونموذج الحجز. (عند الإلغاء، يُرسل الرقم فقط في رسالة تأكيد الحجز بعد مراجعة الطلب).
                </span>
              </label>
            </div>

            {/* Strictly Private Bank Account Details */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="pb-4 border-b border-slate-200">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  بيانات الحساب البنكي (سرية — للمدرب فقط)
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  هذه البيانات محمية داخل قاعدة بيانات الإدارة ولا تظهر مطلقاً على الموقع العام أو في واجهات برمجة التطبيقات غير المصرح بها؛ تُرسل فقط في رسالة التأكيد بعد مراجعتك وموافقتك على الحجز.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="bankName"
                    className="block text-sm font-medium text-slate-800 mb-1.5"
                  >
                    اسم البنك (Bank Name)
                  </label>
                  <input
                    id="bankName"
                    type="text"
                    maxLength={120}
                    value={paymentSettings.bankName}
                    onChange={(e) =>
                      setPaymentSettings({ ...paymentSettings, bankName: e.target.value })
                    }
                    placeholder="أدخل اسم البنك"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bankAccountHolder"
                    className="block text-sm font-medium text-slate-800 mb-1.5"
                  >
                    اسم صاحب الحساب (Account Holder Name)
                  </label>
                  <input
                    id="bankAccountHolder"
                    type="text"
                    maxLength={120}
                    value={paymentSettings.bankAccountHolder}
                    onChange={(e) =>
                      setPaymentSettings({
                        ...paymentSettings,
                        bankAccountHolder: e.target.value,
                      })
                    }
                    placeholder="الاسم كما هو مسجل في البنك"
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="bankAccountNumberOrIban"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  رقم الحساب البنكي أو IBAN
                </label>
                <input
                  id="bankAccountNumberOrIban"
                  type="text"
                  dir="ltr"
                  maxLength={120}
                  value={paymentSettings.bankAccountNumberOrIban}
                  onChange={(e) =>
                    setPaymentSettings({
                      ...paymentSettings,
                      bankAccountNumberOrIban: e.target.value,
                    })
                  }
                  placeholder="Account Number / IBAN"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-left font-mono-num"
                />
              </div>
            </div>

            {/* Notification Email & WhatsApp Contact */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">
                بريد الإشعارات ورقم الواتساب للتواصل
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="notificationEmail"
                    className="block text-sm font-medium text-slate-800 mb-1.5"
                  >
                    بريد استقبال إشعارات الطلبات الجديدة
                  </label>
                  <input
                    id="notificationEmail"
                    type="email"
                    dir="ltr"
                    maxLength={150}
                    value={paymentSettings.notificationEmail}
                    onChange={(e) =>
                      setPaymentSettings({
                        ...paymentSettings,
                        notificationEmail: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-left"
                  />
                </div>

                <div>
                  <label
                    htmlFor="adminWhatsappNumber"
                    className="block text-sm font-medium text-slate-800 mb-1.5"
                  >
                    رقم الواتساب الظاهر للتواصل في الموقع
                  </label>
                  <input
                    id="adminWhatsappNumber"
                    type="tel"
                    dir="ltr"
                    maxLength={30}
                    value={paymentSettings.whatsappNumber}
                    onChange={(e) =>
                      setPaymentSettings({
                        ...paymentSettings,
                        whatsappNumber: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-left font-mono-num"
                  />
                </div>
              </div>
            </div>

            {paymentSettingsFeedback && (
              <div
                className={`p-4 rounded-xl border text-sm flex items-start gap-2.5 ${
                  paymentSettingsFeedback.type === 'success'
                    ? 'bg-teal-50 border-teal-200 text-teal-950'
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                {paymentSettingsFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                )}
                <span>{paymentSettingsFeedback.text}</span>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingPaymentSettings}
                className="px-6 py-3 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-teal-700 disabled:opacity-60 inline-flex items-center gap-2"
              >
                {savingPaymentSettings ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>حفظ إعدادات الدفع والحساب البنكي</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 3: EDIT SITE CONTENT */}
        {activeTab === 'content' && (
          <form onSubmit={handleSaveSiteContent} className="space-y-6">
            {/* Contact & Links */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">
                روابط التواصل والشبكات الاجتماعية
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    البريد الإلكتروني للعرض العام
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    value={draftContent.contact.email}
                    onChange={(e) =>
                      setDraftContent({
                        ...draftContent,
                        contact: { ...draftContent.contact, email: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-left"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    رابط LinkedIn
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    value={draftContent.contact.linkedinUrl}
                    onChange={(e) =>
                      setDraftContent({
                        ...draftContent,
                        contact: { ...draftContent.contact, linkedinUrl: e.target.value },
                      })
                    }
                    placeholder="https://linkedin.com/in/..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-left"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    رابط Facebook
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    value={draftContent.contact.facebookUrl}
                    onChange={(e) =>
                      setDraftContent({
                        ...draftContent,
                        contact: { ...draftContent.contact, facebookUrl: e.target.value },
                      })
                    }
                    placeholder="https://facebook.com/..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-left"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    رابط YouTube
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    value={draftContent.contact.youtubeUrl}
                    onChange={(e) =>
                      setDraftContent({
                        ...draftContent,
                        contact: { ...draftContent.contact, youtubeUrl: e.target.value },
                      })
                    }
                    placeholder="https://youtube.com/..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-left"
                  />
                </div>
              </div>
            </div>

            {/* Public Payment Note & Method Toggles (no sensitive numbers here) */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">
                تفعيل وسائل الدفع والملاحظة العامة
              </h2>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  ملاحظة الدفع العامة في الموقع
                </label>
                <textarea
                  rows={2}
                  value={draftContent.payments.noteAr}
                  onChange={(e) =>
                    setDraftContent({
                      ...draftContent,
                      payments: { ...draftContent.payments, noteAr: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {draftContent.payments.methods.map((method, idx) => (
                  <div
                    key={method.id}
                    className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-bold text-slate-900">
                        {method.nameAr}
                      </span>
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={method.enabled}
                          onChange={(e) => {
                            const next = [...draftContent.payments.methods];
                            next[idx] = { ...method, enabled: e.target.checked };
                            setDraftContent({
                              ...draftContent,
                              payments: { ...draftContent.payments, methods: next },
                            });
                          }}
                        />
                        <span>مفعّلة</span>
                      </label>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">
                        الوصف العام للوسيلة
                      </label>
                      <textarea
                        rows={2}
                        value={method.instructionsAr}
                        onChange={(e) => {
                          const next = [...draftContent.payments.methods];
                          next[idx] = { ...method, instructionsAr: e.target.value };
                          setDraftContent({
                            ...draftContent,
                            payments: { ...draftContent.payments, methods: next },
                          });
                        }}
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Services & Modules Editor */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <h2 className="font-display text-lg font-bold text-slate-900">
                تعديل الخدمات والمناهج التدريبية
              </h2>

              {(['consultation', 'essentials', 'professional'] as ServiceType[]).map((sKey) => {
                const service = draftContent.services[sKey];
                return (
                  <div
                    key={sKey}
                    className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          اسم الخدمة (عربي)
                        </label>
                        <input
                          type="text"
                          value={service.nameAr}
                          onChange={(e) =>
                            setDraftContent({
                              ...draftContent,
                              services: {
                                ...draftContent.services,
                                [sKey]: { ...service, nameAr: e.target.value },
                              },
                            })
                          }
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          السعر (USD)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={service.priceUsd}
                          onChange={(e) =>
                            setDraftContent({
                              ...draftContent,
                              services: {
                                ...draftContent.services,
                                [sKey]: { ...service, priceUsd: Number(e.target.value) || 0 },
                              },
                            })
                          }
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          المدة
                        </label>
                        <input
                          type="text"
                          value={service.durationAr}
                          onChange={(e) =>
                            setDraftContent({
                              ...draftContent,
                              services: {
                                ...draftContent.services,
                                [sKey]: { ...service, durationAr: e.target.value },
                              },
                            })
                          }
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                        />
                      </div>
                    </div>

                    {/* Editable Modules */}
                    <div className="space-y-3">
                      <p className="text-xs font-semibold text-slate-700">
                        المحاور / الجلسات (كل سطر يمثل نقطة داخل المحور)
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {service.modules.map((mod, mIdx) => (
                          <div
                            key={mod.id}
                            className="p-3 bg-white border border-slate-200 rounded-lg space-y-2"
                          >
                            <input
                              type="text"
                              value={mod.titleAr}
                              onChange={(e) => {
                                const nextMods = [...service.modules];
                                nextMods[mIdx] = { ...mod, titleAr: e.target.value };
                                setDraftContent({
                                  ...draftContent,
                                  services: {
                                    ...draftContent.services,
                                    [sKey]: { ...service, modules: nextMods },
                                  },
                                });
                              }}
                              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs font-semibold"
                            />
                            <textarea
                              rows={4}
                              value={mod.topics.join('\n')}
                              onChange={(e) => {
                                const nextMods = [...service.modules];
                                nextMods[mIdx] = {
                                  ...mod,
                                  topics: e.target.value.split('\n').filter((l) => l.trim() !== ''),
                                };
                                setDraftContent({
                                  ...draftContent,
                                  services: {
                                    ...draftContent.services,
                                    [sKey]: { ...service, modules: nextMods },
                                  },
                                });
                              }}
                              className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs"
                            />
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const nextNum = String(service.modules.length + 1).padStart(2, '0');
                          const nextMods = [
                            ...service.modules,
                            {
                              id: `${sKey}-m${Date.now()}`,
                              number: nextNum,
                              titleAr: `محور جديد ${nextNum}`,
                              titleEn: `Module ${nextNum}`,
                              topics: ['موضوع تدريبي جديد'],
                            },
                          ];
                          setDraftContent({
                            ...draftContent,
                            services: {
                              ...draftContent.services,
                              [sKey]: { ...service, modules: nextMods },
                            },
                          });
                        }}
                        className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>إضافة محور جديد</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {contentFeedback && (
              <div className="p-4 bg-teal-50 border border-teal-200 rounded-xl text-sm text-teal-900">
                {contentFeedback}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingContent}
                className="px-6 py-3 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-teal-700 disabled:opacity-60 inline-flex items-center gap-2"
              >
                {savingContent ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>حفظ وتحديث الموقع</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 4: EMAIL NOTIFICATIONS STATUS */}
        {activeTab === 'email' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 max-w-2xl space-y-5">
            <div className="flex items-start gap-3">
              <Mail className="w-6 h-6 text-teal-700 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  حالة إشعارات البريد الإلكتروني (للمدرب والطالب)
                </h2>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  عند إتمام ضبط مزود البريد على الخادم، يرسل الموقع تلقائياً عند كل تسجيل جديد:
                </p>
                <ul className="list-disc pr-5 mt-2 text-xs text-slate-700 space-y-1">
                  <li>
                    <strong>إشعاراً فورياً لبريدك</strong> يخبرك بوجود تسجيل جديد مع كامل بيانات الطالب وتفاصيل الخدمة.
                  </li>
                  <li>
                    <strong>رسالة استلام تلقائية لبريد الطالب</strong> تخبره بوصول رسالته وطلبه وأنه سيتم الرد عليه في أقرب وقت.
                  </li>
                  <li>
                    <strong>رسالة تأكيد الحجز وتعليمات الدفع</strong> للطالب عند ضغطك على زر التأكيد داخل تفاصيل الطلب.
                  </li>
                </ul>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-sm space-y-2">
              <p>
                الحالة الحالية:{' '}
                <strong className={emailStatus?.configured ? 'text-teal-700' : 'text-amber-700'}>
                  {emailStatus?.configured
                    ? `مفعّل (${emailStatus.provider})`
                    : 'غير مفعّل بعد — يرجى ضبط متغيرات البيئة'}
                </strong>
              </p>
              <p>
                البريد المستلم لإشعارات التسجيل الجديد:{' '}
                <span dir="ltr" className="font-mono-num text-slate-800">
                  {emailStatus?.recipientMasked || 'sh***@gmail.com'}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={testingEmail}
                onClick={handleSendTestEmail}
                className="px-4 py-2.5 bg-slate-900 text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-teal-700 disabled:opacity-60 inline-flex items-center gap-2"
              >
                {testingEmail ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>إرسال بريد تجريبي لبريد المدرب</span>
              </button>
              <button
                type="button"
                onClick={refreshEmailStatus}
                className="px-3.5 py-2.5 bg-white border border-slate-300 text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>تحديث الحالة</span>
              </button>
            </div>

            {testEmailFeedback && (
              <div
                role="alert"
                className={`p-3.5 rounded-lg border text-xs flex items-start gap-2 leading-relaxed ${
                  testEmailFeedback.type === 'success'
                    ? 'bg-teal-50 border-teal-200 text-teal-950'
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                {testEmailFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                )}
                <span>{testEmailFeedback.text}</span>
              </div>
            )}

            <div className="text-xs text-slate-600 space-y-2 leading-relaxed pt-2 border-t border-slate-200">
              <p className="font-semibold text-slate-800">
                لتفعيل الإرسال الفعلي من لوحة Secrets / متغيرات البيئة:
              </p>
              <ul className="list-disc pr-5 space-y-1">
                <li>
                  <strong>الخيار 1 (Gmail عبر SMTP — الأسهل بدون نطاق خاص):</strong> أضف{' '}
                  <code dir="ltr">SMTP_HOST=smtp.gmail.com</code>, <code dir="ltr">SMTP_PORT=465</code>,{' '}
                  <code dir="ltr">SMTP_SECURE=true</code>, <code dir="ltr">SMTP_USER</code> (بريد Gmail),{' '}
                  <code dir="ltr">SMTP_PASS</code> (كلمة مرور التطبيقات App Password),{' '}
                  <code dir="ltr">NOTIFICATION_EMAIL</code>.
                </li>
                <li>
                  <strong>الخيار 2 (Resend):</strong> أضف <code dir="ltr">RESEND_API_KEY</code> و{' '}
                  <code dir="ltr">NOTIFICATION_EMAIL</code> و <code dir="ltr">SMTP_FROM</code> (بنطاق موثق لإرسال الرسائل للطلاب أيضاً).
                </li>
              </ul>
            </div>
          </div>
        )}
      </main>

      {/* Application Detail & Confirmation Modal */}
      {selectedApp && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-slate-200">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {selectedApp.fullName}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {selectedApp.serviceTitleAr} ·{' '}
                  <span className="font-mono-num">${selectedApp.listedPriceUsd}</span> · مرجع:{' '}
                  <span className="font-mono-num">{selectedApp.id}</span>
                </p>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setSelectedApp(null)}
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-5 text-sm">
              {/* Contact & Background */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <div>
                  <span className="text-xs text-slate-500">البريد الإلكتروني:</span>
                  <p dir="ltr" className="font-medium text-right">
                    {selectedApp.email}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">الواتساب:</span>
                  <p dir="ltr" className="font-mono-num font-medium text-right">
                    {selectedApp.whatsapp}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">الدولة والوضع الوظيفي:</span>
                  <p className="font-medium">
                    {selectedApp.country} ·{' '}
                    {OCCUPATION_LABELS[selectedApp.occupation] || selectedApp.occupation}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">الخبرة:</span>
                  <p className="font-medium">
                    {EXPERIENCE_LABELS[selectedApp.experienceLevel] || selectedApp.experienceLevel}
                  </p>
                </div>
              </div>

              {/* Consultation OR Course Details */}
              {selectedApp.serviceType === 'consultation' ? (
                <div className="space-y-3 p-4 border border-slate-200 rounded-xl">
                  <p className="font-display font-bold text-slate-900">تفاصيل الاستشارة</p>
                  <p>
                    <strong className="text-slate-700">الموضوع:</strong>{' '}
                    {selectedApp.consultationTopic}
                  </p>
                  <p>
                    <strong className="text-slate-700">السؤال / التحدي:</strong>{' '}
                    {selectedApp.consultationQuestion}
                  </p>
                </div>
              ) : (
                <div className="space-y-3 p-4 border border-slate-200 rounded-xl">
                  <p className="font-display font-bold text-slate-900">
                    إجابات الكورس والاستبيان التمهيدي
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs leading-relaxed">
                    <p>
                      <strong>سبب الالتحاق:</strong> {selectedApp.courseReason}
                    </p>
                    <p>
                      <strong>المهارات:</strong> {selectedApp.skillsToOffer}
                    </p>
                    <p>
                      <strong>خبرة المنصات:</strong> {selectedApp.workedOnPlatformsBefore}
                    </p>
                    <p>
                      <strong>التوقعات:</strong> {selectedApp.expectations}
                    </p>
                    <p>
                      <strong>الدافع الأساسي:</strong> {selectedApp.surveyMotivation}
                    </p>
                    <p>
                      <strong>المعرفة الحالية:</strong> {selectedApp.surveyKnowledgeLevel}
                    </p>
                    <p>
                      <strong>جاهزية المهارة:</strong> {selectedApp.surveyHasSkill}
                    </p>
                    <p>
                      <strong>المنصة المستهدفة:</strong> {selectedApp.surveyTargetPlatform}
                    </p>
                    <p>
                      <strong>أكبر تحدٍ:</strong> {selectedApp.surveyBiggestChallenge}
                    </p>
                    <p>
                      <strong>الهدف بعد الكورس:</strong> {selectedApp.surveyPostCourseGoal}
                    </p>
                  </div>
                </div>
              )}

              {/* Schedule & Payment */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 border border-slate-200 rounded-xl text-xs">
                <div className="space-y-1">
                  <p className="font-display text-sm font-bold text-slate-900 mb-1">
                    المواعيد المفضلة
                  </p>
                  <p>
                    <strong>الأيام:</strong>{' '}
                    {selectedApp.preferredDays.map((d) => DAY_AR[d] || d).join('، ')}
                  </p>
                  <p>
                    <strong>الفترة:</strong>{' '}
                    {TIME_AR[selectedApp.preferredTimeOfDay] || selectedApp.preferredTimeOfDay}
                  </p>
                  <p>
                    <strong>المنطقة الزمنية:</strong> {selectedApp.preferredTimezone}
                  </p>
                  <p>
                    <strong>ملاحظات:</strong> {selectedApp.scheduleNotes || '—'}
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="font-display text-sm font-bold text-slate-900 mb-1">
                    الدفع والترقية
                  </p>
                  <p>
                    <strong>وسيلة الدفع:</strong>{' '}
                    {PAYMENT_AR[selectedApp.paymentMethod] || selectedApp.paymentMethod}
                  </p>
                  <p>
                    <strong>مرجع الدفع:</strong>{' '}
                    <span className="font-mono-num">
                      {selectedApp.paymentReference || 'لم يُدخل بعد'}
                    </span>
                  </p>
                  <p>
                    <strong>طلب ترقية:</strong>{' '}
                    {selectedApp.upgradeClaim === 'none'
                      ? 'لا يوجد'
                      : selectedApp.upgradeClaim === 'from_consultation'
                      ? 'من الاستشارة الفردية (-$10)'
                      : 'من الكورس السريع (-$20)'}
                  </p>
                  {selectedApp.upgradePreviousRef && (
                    <p>
                      <strong>المرجع السابق للتحقق:</strong> {selectedApp.upgradePreviousRef}
                    </p>
                  )}
                </div>
              </div>

              {/* Instructor Actions + Booking Confirmation & Payment Dispatch */}
              <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                <h3 className="font-display text-base font-bold text-slate-900">
                  إدارة الحالة وتأكيد الحجز وإرسال تعليمات الدفع
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      حالة الطلب
                    </label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as ApplicationStatus)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                    >
                      {Object.entries(STATUS_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      الموعد المتفق عليه (يُرسل في إشعار التأكيد)
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      value={editAgreedDateTime}
                      onChange={(e) => setEditAgreedDateTime(e.target.value)}
                      placeholder="مثال: السبت 20 ديسمبر — 8:00 مساءً بتوقيت القاهرة"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                </div>

                {selectedApp.upgradeClaim !== 'none' && (
                  <label className="w-full p-3 bg-white border border-slate-300 rounded-lg flex items-center justify-between gap-2 cursor-pointer text-xs font-medium">
                    <span>
                      اعتماد خصم الترقية (السعر النهائي:{' '}
                      <strong className="font-mono-num text-teal-700">
                        ${computeNetPrice(selectedApp, true)}
                      </strong>{' '}
                      بدلاً من{' '}
                      <span className="font-mono-num">${selectedApp.listedPriceUsd}</span>)
                    </span>
                    <input
                      type="checkbox"
                      checked={editUpgradeApproved}
                      onChange={(e) => setEditUpgradeApproved(e.target.checked)}
                      className="w-4 h-4 accent-teal-700"
                    />
                  </label>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ملاحظات المدرب الخاصة / تعليمات إضافية
                  </label>
                  <textarea
                    rows={2}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="سجل هنا المواعيد المتفق عليها أو أي ملاحظة..."
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                  />
                </div>

                {/* Payment instructions readiness preview */}
                <div className="p-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-700">
                  {selectedApp.paymentMethod === 'bank_transfer' ? (
                    paymentSettings.bankName &&
                    paymentSettings.bankAccountHolder &&
                    paymentSettings.bankAccountNumberOrIban ? (
                      <p>
                        سيتم إرسال بيانات التحويل البنكي المسجلة في إعدادات المدرب ({paymentSettings.bankName}) عند الضغط على تأكيد الحجز.
                      </p>
                    ) : (
                      <p className="text-amber-800">
                        تنبيه: بيانات الحساب البنكي غير مكتملة في تبويب «إعدادات الدفع والبنك». يرجى إدخالها أولاً قبل إرسال تأكيد التحويل البنكي.
                      </p>
                    )
                  ) : paymentSettings.paymentMobileNumber.trim().length >= 6 ? (
                    <p>
                      سيتم إرسال رقم الدفع المشترك ({PAYMENT_AR[selectedApp.paymentMethod]}):{' '}
                      <strong dir="ltr" className="font-mono-num text-slate-900">
                        {paymentSettings.paymentMobileNumber}
                      </strong>
                    </p>
                  ) : (
                    <p className="text-amber-800">
                      تنبيه: رقم الدفع المشترك (PAYMENT_MOBILE_NUMBER) غير مضبوط بعد في تبويب «إعدادات الدفع والبنك».
                    </p>
                  )}
                </div>

                {confirmationFeedback && (
                  <div
                    role="alert"
                    className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                      confirmationFeedback.type === 'success'
                        ? 'bg-teal-50 border-teal-200 text-teal-950'
                        : 'bg-red-50 border-red-200 text-red-900'
                    }`}
                  >
                    {confirmationFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    )}
                    <span>{confirmationFeedback.text}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-2">
                    <a
                      href={`https://wa.me/${selectedApp.whatsapp.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
                        `السلام عليكم ${selectedApp.fullName}، معك م. شريف السعيد بخصوص طلبك في (${selectedApp.serviceTitleAr}).`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 bg-white border border-slate-300 text-slate-800 text-xs font-medium rounded-lg hover:bg-slate-100 inline-flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-teal-700" />
                      <span>واتساب</span>
                    </a>

                    {confirmDeleteId === selectedApp.id ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteApp(selectedApp.id)}
                        className="px-3.5 py-2 bg-red-600 text-white text-xs font-medium rounded-lg hover:bg-red-700 inline-flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>تأكيد الحذف</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(selectedApp.id)}
                        className="px-3.5 py-2 bg-white border border-red-300 text-red-700 text-xs font-medium rounded-lg hover:bg-red-50 inline-flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={savingDetail}
                      onClick={handleSaveDetail}
                      className="px-4 py-2 bg-white border border-slate-300 text-slate-900 text-xs sm:text-sm font-semibold rounded-lg hover:bg-slate-100 disabled:opacity-60 inline-flex items-center gap-1.5"
                    >
                      {savingDetail ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      <span>حفظ الحالة فقط</span>
                    </button>

                    <button
                      type="button"
                      disabled={sendingConfirmation}
                      onClick={handleSendConfirmation}
                      className="px-4 py-2 bg-teal-700 text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-teal-800 disabled:opacity-60 inline-flex items-center gap-1.5"
                    >
                      {sendingConfirmation ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      <span>تأكيد الحجز وإرسال تعليمات الدفع</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

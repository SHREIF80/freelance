import React, { useMemo, useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  AlertCircle,
  ArrowUpLeft,
  CheckCircle2,
  CreditCard,
  Info,
  Linkedin,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { parseJsonSafe } from '../lib/safeJson';
import type {
  DayCode,
  ExperienceLevel,
  OccupationType,
  PaymentMethodId,
  PlatformExperience,
  ServiceDefinition,
  ServiceType,
  SiteContent,
  TimeOfDay,
  UpgradeClaim,
} from '../types/course';

interface BookingSectionProps {
  siteContent: SiteContent;
  selectedService: ServiceType;
  onSelectService: (service: ServiceType) => void;
}

const DAYS_OPTIONS: Array<{ code: DayCode; label: string }> = [
  { code: 'sat', label: 'السبت' },
  { code: 'sun', label: 'الأحد' },
  { code: 'mon', label: 'الاثنين' },
  { code: 'tue', label: 'الثلاثاء' },
  { code: 'wed', label: 'الأربعاء' },
  { code: 'thu', label: 'الخميس' },
  { code: 'fri', label: 'الجمعة' },
];

const TIME_OPTIONS: Array<{ code: TimeOfDay; label: string }> = [
  { code: 'morning', label: 'صباحاً (Morning)' },
  { code: 'afternoon', label: 'ظهراً / عصراً (Afternoon)' },
  { code: 'evening', label: 'مساءً (Evening)' },
  { code: 'flexible', label: 'مرن حسب المتاح' },
];

function generateApplicationId(): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `app_${Date.now()}_${randomPart}`;
}

function buildWhatsAppUrl(rawPhone: string): string {
  const digits = rawPhone.replace(/[^\d]/g, '');
  const text = encodeURIComponent(
    'السلام عليكم م. شريف السعيد، أرغب في الاستفسار عن التدريب الفردي في العمل الحر.'
  );
  return `https://wa.me/${digits}?text=${text}`;
}

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 bg-white border border-[#D8C9B2] rounded-lg text-sm text-[#22262C] focus:outline-none focus:border-[#C27A1A] focus:ring-1 focus:ring-[#C27A1A]';

export const BookingSection: React.FC<BookingSectionProps> = ({
  siteContent,
  selectedService,
  onSelectService,
}) => {
  const activeService: ServiceDefinition = siteContent.services[selectedService];
  const isConsultation = selectedService === 'consultation';
  const validLinkedin =
    siteContent.contact.linkedinUrl && /^https?:\/\//i.test(siteContent.contact.linkedinUrl)
      ? siteContent.contact.linkedinUrl
      : '';
  const whatsappUrl = buildWhatsAppUrl(siteContent.contact.whatsappNumber);

  // Form states
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [country, setCountry] = useState('مصر');
  const [occupation, setOccupation] = useState<OccupationType>('student');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('beginner');

  // Upgrade claim
  const [upgradeClaim, setUpgradeClaim] = useState<UpgradeClaim>('none');
  const [upgradePreviousRef, setUpgradePreviousRef] = useState('');

  // Consultation fields
  const [consultationTopic, setConsultationTopic] = useState(
    siteContent.services.consultation.consultationTopics?.[0] || ''
  );
  const [consultationQuestion, setConsultationQuestion] = useState('');

  // Course-specific fields
  const [courseReason, setCourseReason] = useState('');
  const [skillsToOffer, setSkillsToOffer] = useState('');
  const [workedOnPlatformsBefore, setWorkedOnPlatformsBefore] =
    useState<PlatformExperience>('no');
  const [expectations, setExpectations] = useState('');

  // Preferred schedule
  const [preferredDays, setPreferredDays] = useState<DayCode[]>(['sat', 'tue']);
  const [preferredTimeOfDay, setPreferredTimeOfDay] = useState<TimeOfDay>('evening');
  const [preferredTimezone, setPreferredTimezone] = useState('مصر (توقيت القاهرة UTC+2)');
  const [scheduleNotes, setScheduleNotes] = useState('');

  // Pre-course survey (6 questions)
  const [surveyMotivation, setSurveyMotivation] = useState('بناء مصدر دخل إضافي أو رئيسي');
  const [surveyKnowledgeLevel, setSurveyKnowledgeLevel] = useState('معرفة عامة بدون تطبيق عملي');
  const [surveyHasSkill, setSurveyHasSkill] = useState('نعم، لدي مهارة أحتاج لتوجيهها');
  const [surveyTargetPlatform, setSurveyTargetPlatform] = useState('Upwork');
  const [surveyBiggestChallenge, setSurveyBiggestChallenge] = useState('الحصول على أول عميل ومشروع');
  const [surveyPostCourseGoal, setSurveyPostCourseGoal] = useState('');

  // Payment
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('instapay');
  const [paymentReference, setPaymentReference] = useState('');

  // Submission & Feedback state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [submittedResult, setSubmittedResult] = useState<{
    applicationId: string;
    serviceName: string;
    studentEmail: string;
    instructorEmailSent: boolean;
    studentEmailSent: boolean;
    emailConfigured: boolean;
  } | null>(null);

  const estimatedUpgradePrice = useMemo(() => {
    if (selectedService === 'essentials' && upgradeClaim === 'from_consultation') {
      return 10;
    }
    if (selectedService === 'professional' && upgradeClaim === 'from_consultation') {
      return 90;
    }
    if (selectedService === 'professional' && upgradeClaim === 'from_essentials') {
      return 80;
    }
    return activeService.priceUsd;
  }, [selectedService, upgradeClaim, activeService.priceUsd]);

  const handleServiceChange = (nextService: ServiceType) => {
    onSelectService(nextService);
    setErrorMessage('');
    if (nextService === 'consultation') {
      setUpgradeClaim('none');
      setUpgradePreviousRef('');
    } else if (nextService === 'essentials' && upgradeClaim === 'from_essentials') {
      setUpgradeClaim('none');
    }
  };

  const toggleDay = (day: DayCode) => {
    setPreferredDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const validateForm = (): string | null => {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (fullName.trim().length < 2) return 'يرجى إدخال الاسم الكامل بشكل صحيح.';
    if (!emailPattern.test(email.trim())) return 'يرجى إدخال بريد إلكتروني صحيح.';
    if (whatsapp.trim().length < 6) return 'يرجى إدخال رقم الواتساب أو الهاتف بشكل صحيح.';
    if (country.trim().length < 2) return 'يرجى إدخال الدولة.';
    if (preferredDays.length === 0) return 'يرجى اختيار يوم واحد على الأقل من الأيام المناسبة للتدريب.';
    if (preferredTimezone.trim().length < 2) return 'يرجى تحديد المنطقة الزمنية أو الدولة.';

    if (isConsultation) {
      if (!consultationTopic.trim()) return 'يرجى اختيار موضوع الاستشارة الرئيسي.';
      if (consultationQuestion.trim().length < 5) {
        return 'يرجى كتابة وصف مختصر لسؤالك أو التحدي الذي تواجهه.';
      }
    } else {
      if (courseReason.trim().length < 2) return 'يرجى كتابة السبب الرئيسي للالتحاق بالكورس.';
      if (skillsToOffer.trim().length < 2) return 'يرجى توضيح المهارات أو الخدمات التي ترغب في تقديمها.';
      if (expectations.trim().length < 2) return 'يرجى توضيح توقعاتك من الكورس.';
      if (surveyPostCourseGoal.trim().length < 2) {
        return 'يرجى الإجابة على السؤال السادس في الاستبيان (ما الذي تطمح لتحقيقه بعد الكورس).';
      }
      if (upgradeClaim !== 'none' && upgradePreviousRef.trim().length < 3) {
        return 'يرجى كتابة البريد الإلكتروني أو رقم المرجع المستخدم في حجزك السابق للتحقق من أهلية الترقية.';
      }
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validationError = validateForm();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    const applicationId = generateApplicationId();
    const effectiveUpgradeClaim: UpgradeClaim =
      selectedService === 'consultation'
        ? 'none'
        : selectedService === 'essentials' && upgradeClaim === 'from_essentials'
        ? 'none'
        : upgradeClaim;

    const payload = {
      serviceType: selectedService,
      serviceTitleAr: activeService.nameAr.slice(0, 120),
      listedPriceUsd: activeService.priceUsd,
      upgradeClaim: effectiveUpgradeClaim,
      upgradePreviousRef: effectiveUpgradeClaim === 'none' ? '' : upgradePreviousRef.trim().slice(0, 150),
      upgradeApproved: false,
      finalPriceUsd: activeService.priceUsd,
      fullName: fullName.trim().slice(0, 120),
      email: email.trim().slice(0, 150),
      whatsapp: whatsapp.trim().slice(0, 30),
      country: country.trim().slice(0, 80),
      occupation,
      experienceLevel,
      consultationTopic: isConsultation ? consultationTopic.trim().slice(0, 200) : '',
      consultationQuestion: isConsultation ? consultationQuestion.trim().slice(0, 1500) : '',
      courseReason: isConsultation ? '' : courseReason.trim().slice(0, 1000),
      skillsToOffer: isConsultation ? '' : skillsToOffer.trim().slice(0, 1000),
      workedOnPlatformsBefore: isConsultation ? ('not_specified' as const) : workedOnPlatformsBefore,
      expectations: isConsultation ? '' : expectations.trim().slice(0, 1000),
      preferredDays,
      preferredTimeOfDay,
      preferredTimezone: preferredTimezone.trim().slice(0, 100),
      scheduleNotes: scheduleNotes.trim().slice(0, 1000),
      surveyMotivation: isConsultation ? '' : surveyMotivation.trim().slice(0, 300),
      surveyKnowledgeLevel: isConsultation ? '' : surveyKnowledgeLevel.trim().slice(0, 200),
      surveyHasSkill: isConsultation ? '' : surveyHasSkill.trim().slice(0, 200),
      surveyTargetPlatform: isConsultation ? '' : surveyTargetPlatform.trim().slice(0, 200),
      surveyBiggestChallenge: isConsultation ? '' : surveyBiggestChallenge.trim().slice(0, 300),
      surveyPostCourseGoal: isConsultation ? '' : surveyPostCourseGoal.trim().slice(0, 500),
      paymentMethod,
      paymentReference: paymentReference.trim().slice(0, 120),
      status: 'new_application' as const,
      agreedDateTime: '',
      confirmationSentAt: '',
      adminNotes: '',
    };

    try {
      await setDoc(doc(db, 'applications', applicationId), {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      setIsSubmitting(false);
      try {
        handleFirestoreError(err, OperationType.CREATE, `applications/${applicationId}`);
      } catch {
        setErrorMessage(
          'تعذر حفظ الطلب في قاعدة البيانات. يرجى التحقق من اتصالك بالإنترنت والمحاولة مرة أخرى.'
        );
      }
      return;
    }

    // Trigger real backend email notifications (instructor alert + student acknowledgment)
    let instructorEmailSent = false;
    let studentEmailSent = false;
    let emailConfigured = false;
    try {
      const resp = await fetch('/api/notify-application', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationId,
          ...payload,
          submittedAtIso: new Date().toISOString(),
        }),
      });
      const parsed = await parseJsonSafe<{
        emailSent?: boolean;
        instructorEmailSent?: boolean;
        studentEmailSent?: boolean;
        configured?: boolean;
      }>(resp);
      if (parsed.ok && parsed.data) {
        instructorEmailSent = Boolean(parsed.data.instructorEmailSent ?? parsed.data.emailSent);
        studentEmailSent = Boolean(parsed.data.studentEmailSent);
        emailConfigured = Boolean(parsed.data.configured);
      }
    } catch {
      // Application is already safely persisted in Firestore even if email endpoint fails
    }

    setIsSubmitting(false);
    setSubmittedResult({
      applicationId,
      serviceName: activeService.nameAr,
      studentEmail: payload.email,
      instructorEmailSent,
      studentEmailSent,
      emailConfigured,
    });
  };

  const resetForNewBooking = () => {
    setSubmittedResult(null);
    setErrorMessage('');
    setConsultationQuestion('');
    setCourseReason('');
    setSkillsToOffer('');
    setExpectations('');
    setScheduleNotes('');
    setSurveyPostCourseGoal('');
    setPaymentReference('');
    setUpgradeClaim('none');
    setUpgradePreviousRef('');
  };

  const sharedMobileConfigured =
    siteContent.payments.showSharedMobileOnPublicSite &&
    siteContent.payments.paymentMobileNumber.trim().length >= 6;

  return (
    <>
      {/* How Booking Works + Payment Methods Overview on #EEE9DF */}
      <section id="how-it-works" className="py-16 lg:py-20 bg-[#EEE9DF] border-b border-[#E6D9C4]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs sm:text-sm font-bold tracking-[0.08em] text-[#9A5B13] mb-2">
              طريقة الحجز والدفع
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#22262C] mb-3">
              خطوات واضحة من إرسال الطلب وحتى بدء التدريب الفردي
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
            {[
              {
                num: '01',
                title: 'اختيار الخدمة المناسبة',
                desc: 'اختر بين الاستشارة الفردية ($10) أو الكورس السريع ($20) أو البرنامج الاحترافي ($100).',
              },
              {
                num: '02',
                title: 'تعبئة بياناتك ومواعيدك',
                desc: 'أجب عن الأسئلة التمهيدية واختر الأيام والأوقات المفضلة لديك لحضور الجلسات.',
              },
              {
                num: '03',
                title: 'مراجعة الطلب وتأكيد الحجز',
                desc: 'يراجع م. شريف السعيد طلبك ويتواصل معك لتحديد الموعد النهائي وإرسال تأكيد الحجز.',
              },
              {
                num: '04',
                title: 'إرسال تعليمات الدفع والبدء',
                desc: 'بعد تأكيد الحجز تصلك تعليمات الدفع للوسيلة التي اخترتها وتبدأ جلساتك الفردية أونلاين.',
              },
            ].map((step) => (
              <div
                key={step.num}
                className="p-6 bg-[#FFFAF3] border border-[#E6D9C4] rounded-[18px]"
              >
                <p className="font-mono-num text-sm font-bold text-[#9A5B13] mb-2">{step.num}</p>
                <h3 className="font-display text-lg font-bold text-[#22262C] mb-1.5">
                  {step.title}
                </h3>
                <p className="text-sm text-[#504D47] leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>

          {/* Payment Methods Preview */}
          <div className="bg-white border border-[#E6D9C4] rounded-[20px] p-6 sm:p-8">
            <div className="flex items-start gap-3 mb-5">
              <CreditCard className="w-5 h-5 text-[#9A5B13] shrink-0 mt-1" />
              <div>
                <h3 className="font-display text-lg font-extrabold text-[#22262C]">
                  طرق الدفع المتاحة
                </h3>
                <p className="text-sm text-[#504D47] mt-1 leading-relaxed">
                  {siteContent.payments.noteAr}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {siteContent.payments.methods
                .filter((m) => m.enabled)
                .map((method) => {
                  const isMobileWallet =
                    method.id === 'instapay' || method.id === 'vodafone_cash';
                  return (
                    <div
                      key={method.id}
                      className="bg-[#FFFAF3] border border-[#E6D9C4] rounded-xl p-4"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <p className="font-display text-base font-bold text-[#22262C]">
                          {method.nameAr}
                        </p>
                        <span className="text-xs font-semibold text-[#9A5B13]">{method.nameEn}</span>
                      </div>
                      <p className="text-xs text-[#504D47] leading-relaxed mb-2.5">
                        {method.instructionsAr}
                      </p>
                      <div className="text-xs text-[#22262C] bg-white border border-[#ECDCC4] rounded-lg p-2.5 leading-relaxed">
                        {isMobileWallet ? (
                          sharedMobileConfigured ? (
                            <p>
                              رقم التحويل المعتمد:{' '}
                              <strong dir="ltr" className="font-mono-num text-[#22262C]">
                                {siteContent.payments.paymentMobileNumber}
                              </strong>
                            </p>
                          ) : (
                            <p>
                              يُرسل رقم التحويل المعتمد بعد مراجعة طلبك وتأكيد الحجز من قِبل المدرب.
                            </p>
                          )
                        ) : (
                          <p>
                            تُرسل بيانات الحساب البنكي فقط بعد مراجعة الطلب وتأكيد الحجز.
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </section>

      {/* Signature 3Mobiya Framed Contact & Booking CTA Container */}
      <section id="booking" className="py-12 lg:py-16 bg-[#F6F4EF]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8">
          <div className="bg-white text-[#22262C] border-2 border-[#C27A1A] rounded-[28px] p-6 sm:p-10 lg:p-12 shadow-[0_30px_60px_-40px_rgba(194,122,26,0.55)]">
            <div className="text-center max-w-3xl mx-auto mb-10">
              <p className="text-xs sm:text-sm font-bold tracking-[0.08em] text-[#9A5B13] mb-2">
                نموذج الحجز الفردي والتواصل المباشر
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#22262C] mb-3">
                قدّم طلب الالتحاق أو احجز جلستك الفردية الآن
              </h2>
              <p className="text-sm sm:text-base text-[#504D47]">
                تُراجع جميع الطلبات بشكل فردي، ولن يتم تثبيت أي موعد أو تحصيل رسوم قبل التواصل المباشر معك وتأكيد التفاصيل.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Side Info Column with #C27A1A Direct Contact Pills matching 3Mobiya #contact */}
              <div className="lg:col-span-4 space-y-6">
                <div>
                  <h3 className="font-display text-xl font-extrabold text-[#22262C] mb-2">
                    تواصل مباشر مع م. شريف السعيد
                  </h3>
                  <p className="text-sm text-[#504D47] leading-relaxed">
                    أخبرني بمهاراتك الحالية والهدف الذي تسعى إليه في العمل الحر (Freelance)، أو اختر مباشرة إحدى القنوات التالية للاستفسار السريع:
                  </p>
                </div>

                <div className="flex flex-col gap-3">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-3 px-4 py-3 rounded-[14px] bg-[#C27A1A] hover:bg-[#9A5B13] text-white font-bold text-sm sm:text-base transition-transform hover:-translate-x-1"
                  >
                    <MessageCircle className="w-5 h-5 shrink-0" />
                    <span>تواصل عبر واتساب</span>
                    <ArrowUpLeft className="w-4 h-4 mr-auto" />
                  </a>

                  <a
                    href={`tel:${siteContent.contact.whatsappNumber}`}
                    className="inline-flex items-center gap-3 px-4 py-3 rounded-[14px] bg-[#C27A1A] hover:bg-[#9A5B13] text-white font-bold text-sm sm:text-base transition-transform hover:-translate-x-1"
                  >
                    <Phone className="w-5 h-5 shrink-0" />
                    <span dir="ltr" className="font-mono-num">
                      {siteContent.contact.phoneDisplay}
                    </span>
                  </a>

                  <a
                    href={`mailto:${siteContent.contact.email}`}
                    className="inline-flex items-center gap-3 px-4 py-3 rounded-[14px] bg-[#C27A1A] hover:bg-[#9A5B13] text-white font-bold text-sm sm:text-base transition-transform hover:-translate-x-1"
                  >
                    <Mail className="w-5 h-5 shrink-0" />
                    <span dir="ltr" className="truncate">
                      {siteContent.contact.email}
                    </span>
                  </a>

                  {validLinkedin && (
                    <a
                      href={validLinkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-3 px-4 py-3 rounded-[14px] bg-[#22262C] hover:bg-[#1B1E24] text-white font-bold text-sm sm:text-base transition-transform hover:-translate-x-1"
                    >
                      <Linkedin className="w-5 h-5 text-[#E6A23C] shrink-0" />
                      <span>LinkedIn Profile</span>
                      <ArrowUpLeft className="w-4 h-4 text-[#E6A23C] mr-auto" />
                    </a>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-[#FFFAF3] border border-[#ECDCC4] text-xs text-[#504D47] leading-relaxed">
                  <strong className="block text-[#22262C] mb-1">تنبيه هام قبل التسجيل:</strong>
                  يصل تنبيه فوري للمدرب برسالة طلبك، وتصلك رسالة استلام عبر البريد الإلكتروني عند تفعيل خدمة البريد، دون تأكيد تلقائي للموعد قبل المراجعة الشخصية.
                </div>
              </div>

              {/* Main Warm Cream Form (.cf-wide) */}
              <div className="lg:col-span-8">
                {submittedResult ? (
                  <div className="bg-[#FFFAF3] border border-[#ECDCC4] rounded-[20px] p-7 sm:p-10">
                    <div className="flex items-start gap-4 mb-6">
                      <CheckCircle2 className="w-8 h-8 text-[#9A5B13] shrink-0 mt-0.5" />
                      <div>
                        <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#22262C] mb-2">
                          وصلتنا رسالتك وطلبك بنجاح
                        </h3>
                        <p className="text-base text-[#504D47] leading-relaxed">
                          شكراً لتواصلك مع المهندس شريف السعيد. تم تسجيل طلبك الخاص بخدمة{' '}
                          <strong className="text-[#22262C]">{submittedResult.serviceName}</strong>، وسنرد عليك في أقرب وقت ممكن عبر الواتساب أو البريد الإلكتروني لمراجعة التفاصيل وتأكيد المواعيد النهائية.
                        </p>
                      </div>
                    </div>

                    <div className="bg-white border border-[#ECDCC4] rounded-xl p-4 mb-6 text-sm text-[#504D47] space-y-2">
                      <p>
                        رقم مرجع الطلب:{' '}
                        <span className="font-mono-num font-bold text-[#22262C]">
                          {submittedResult.applicationId}
                        </span>
                      </p>
                      {submittedResult.emailConfigured ? (
                        <div className="text-xs text-[#64615B] space-y-1">
                          <p>
                            • إشعار المدرب:{' '}
                            {submittedResult.instructorEmailSent
                              ? 'تم إرسال إشعار فوري للمدرب بوجود تسجيل جديد.'
                              : 'تعذر إرسال البريد التنبيهي للمدرب لحظياً، لكن طلبك محفوظ ويظهر مباشرة في لوحة التحكم.'}
                          </p>
                          <p>
                            • رسالة تأكيد للطالب ({submittedResult.studentEmail}):{' '}
                            {submittedResult.studentEmailSent
                              ? 'تم إرسال رسالة إلى بريدك الإلكتروني تؤكد استلام طلبك.'
                              : 'تعذر إرسال رسالة التأكيد التلقائية إلى بريدك لحظياً، لكن طلبك مسجل وسنتواصل معك قريباً.'}
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs text-[#64615B]">
                          تم حفظ الطلب بنجاح في قاعدة البيانات وسيظهر للمدرب مباشرة في لوحة التحكم للرد عليك في أقرب وقت.
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={resetForNewBooking}
                      className="px-6 py-3 bg-[#22262C] text-white text-sm font-bold rounded-full hover:bg-[#9A5B13] transition-colors"
                    >
                      تقديم طلب جديد
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="bg-[#FFFAF3] border border-[#ECDCC4] rounded-[20px] p-6 sm:p-8 space-y-8"
                  >
                    {/* Service Selector Strip */}
                    <div className="pb-6 border-b border-[#E6D9C4]">
                      <label className="block font-display text-sm font-bold text-[#22262C] mb-3">
                        الخدمة المختارة
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {(['consultation', 'essentials', 'professional'] as ServiceType[]).map(
                          (sId) => {
                            const s = siteContent.services[sId];
                            const active = selectedService === sId;
                            return (
                              <button
                                key={sId}
                                type="button"
                                onClick={() => handleServiceChange(sId)}
                                className={`text-right p-3.5 rounded-xl border transition-colors ${
                                  active
                                    ? 'bg-[#22262C] text-white border-[#22262C]'
                                    : 'bg-white text-[#22262C] border-[#D8C9B2] hover:border-[#C27A1A]'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 mb-1">
                                  <span className="font-display text-sm font-bold">{s.nameAr}</span>
                                  <span
                                    className={`font-mono-num text-sm font-bold ${
                                      active ? 'text-[#E6A23C]' : 'text-[#9A5B13]'
                                    }`}
                                  >
                                    ${s.priceUsd}
                                  </span>
                                </div>
                                <p
                                  className={`text-xs ${
                                    active ? 'text-[#C8BBA6]' : 'text-[#64615B]'
                                  }`}
                                >
                                  {s.durationAr} · {s.structureAr}
                                </p>
                              </button>
                            );
                          }
                        )}
                      </div>

                      {isConsultation && (
                        <div className="mt-4 p-3.5 bg-[#F3DFBA] border border-[#D8C9B2] rounded-xl flex items-start gap-2.5 text-sm text-[#78430D]">
                          <Info className="w-4 h-4 text-[#9A5B13] shrink-0 mt-0.5" />
                          <span>
                            تنبيه: هذه استشارة مركزة مدتها 30 دقيقة، وليست دورة تدريبية كاملة. (This is a focused 30-minute consultation, not a full training course.)
                          </span>
                        </div>
                      )}
                    </div>

                    {/* 1. Personal & Background Info */}
                    <div className="space-y-4">
                      <h3 className="font-display text-lg font-extrabold text-[#22262C]">
                        1. البيانات الأساسية
                      </h3>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="fullName"
                            className="block text-sm font-semibold text-[#22262C] mb-1.5"
                          >
                            الاسم الكامل <span className="text-red-600">*</span>
                          </label>
                          <input
                            id="fullName"
                            type="text"
                            required
                            maxLength={120}
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="مثال: أحمد محمد علي"
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="email"
                            className="block text-sm font-semibold text-[#22262C] mb-1.5"
                          >
                            البريد الإلكتروني <span className="text-red-600">*</span>
                          </label>
                          <input
                            id="email"
                            type="email"
                            required
                            maxLength={150}
                            dir="ltr"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="name@example.com"
                            className={`${INPUT_CLASS} text-left`}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="whatsapp"
                            className="block text-sm font-semibold text-[#22262C] mb-1.5"
                          >
                            رقم الواتساب / الهاتف <span className="text-red-600">*</span>
                          </label>
                          <input
                            id="whatsapp"
                            type="tel"
                            required
                            maxLength={30}
                            dir="ltr"
                            value={whatsapp}
                            onChange={(e) => setWhatsapp(e.target.value)}
                            placeholder="+20 100 000 0000"
                            className={`${INPUT_CLASS} text-left`}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="country"
                            className="block text-sm font-semibold text-[#22262C] mb-1.5"
                          >
                            الدولة <span className="text-red-600">*</span>
                          </label>
                          <input
                            id="country"
                            type="text"
                            required
                            maxLength={80}
                            value={country}
                            onChange={(e) => setCountry(e.target.value)}
                            placeholder="مصر / السعودية / الإمارات..."
                            className={INPUT_CLASS}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="occupation"
                            className="block text-sm font-semibold text-[#22262C] mb-1.5"
                          >
                            الوضع الوظيفي الحالي <span className="text-red-600">*</span>
                          </label>
                          <select
                            id="occupation"
                            value={occupation}
                            onChange={(e) => setOccupation(e.target.value as OccupationType)}
                            className={INPUT_CLASS}
                          >
                            <option value="student">طالب (Student)</option>
                            <option value="employee">موظف (Employee)</option>
                            <option value="freelancer">مستقل (Freelancer)</option>
                            <option value="business_owner">صاحب عمل (Business Owner)</option>
                            <option value="other">أخرى (Other)</option>
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="experienceLevel"
                            className="block text-sm font-semibold text-[#22262C] mb-1.5"
                          >
                            مستوى الخبرة الحالي في العمل الحر <span className="text-red-600">*</span>
                          </label>
                          <select
                            id="experienceLevel"
                            value={experienceLevel}
                            onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                            className={INPUT_CLASS}
                          >
                            <option value="beginner">مبتدئ (Beginner)</option>
                            <option value="some_experience">لدي خبرة بسيطة (Some Experience)</option>
                            <option value="experienced">لدي خبرة (Experienced)</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* 2. Consultation OR Course Questions */}
                    {isConsultation ? (
                      <div className="space-y-4 pt-6 border-t border-[#E6D9C4]">
                        <h3 className="font-display text-lg font-extrabold text-[#22262C]">
                          2. تفاصيل الاستشارة المطلوبة
                        </h3>

                        <div>
                          <label
                            htmlFor="consultationTopic"
                            className="block text-sm font-semibold text-[#22262C] mb-1.5"
                          >
                            موضوع الاستشارة الرئيسي <span className="text-red-600">*</span>
                          </label>
                          <select
                            id="consultationTopic"
                            value={consultationTopic}
                            onChange={(e) => setConsultationTopic(e.target.value)}
                            className={INPUT_CLASS}
                          >
                            {(siteContent.services.consultation.consultationTopics || []).map(
                              (topic) => (
                                <option key={topic} value={topic}>
                                  {topic}
                                </option>
                              )
                            )}
                            <option value="موضوع آخر في العمل الحر">موضوع آخر في العمل الحر</option>
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="consultationQuestion"
                            className="block text-sm font-semibold text-[#22262C] mb-1.5"
                          >
                            وصف مختصر لسؤالك أو التحدي الذي تواجهه <span className="text-red-600">*</span>
                          </label>
                          <textarea
                            id="consultationQuestion"
                            rows={3}
                            maxLength={1500}
                            value={consultationQuestion}
                            onChange={(e) => setConsultationQuestion(e.target.value)}
                            placeholder="اكتب باختصار ما ترغب في مناقشته خلال الـ 30 دقيقة لنستثمر وقت الجلسة بأفضل شكل..."
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>
                    ) : (
                      <>
                        {/* Course-related questions */}
                        <div className="space-y-4 pt-6 border-t border-[#E6D9C4]">
                          <h3 className="font-display text-lg font-extrabold text-[#22262C]">
                            2. أسئلة حول الكورس والمهارات
                          </h3>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label
                                htmlFor="courseReason"
                                className="block text-sm font-semibold text-[#22262C] mb-1.5"
                              >
                                ما السبب الرئيسي لرغبتك في الالتحاق بهذا الكورس؟{' '}
                                <span className="text-red-600">*</span>
                              </label>
                              <textarea
                                id="courseReason"
                                rows={3}
                                maxLength={1000}
                                value={courseReason}
                                onChange={(e) => setCourseReason(e.target.value)}
                                placeholder="مثال: أريد دخول مجال العمل الحر بشكل منظم وبناء مصدر دخل مستقر..."
                                className={INPUT_CLASS}
                              />
                            </div>

                            <div>
                              <label
                                htmlFor="skillsToOffer"
                                className="block text-sm font-semibold text-[#22262C] mb-1.5"
                              >
                                ما المهارات أو الخدمات التي ترغب في تقديمها كمستقل؟{' '}
                                <span className="text-red-600">*</span>
                              </label>
                              <textarea
                                id="skillsToOffer"
                                rows={3}
                                maxLength={1000}
                                value={skillsToOffer}
                                onChange={(e) => setSkillsToOffer(e.target.value)}
                                placeholder="مثال: البرمجة، التصميم، التسويق الرقمي، الترجمة، إدارة الشبكات..."
                                className={INPUT_CLASS}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label
                                htmlFor="workedOnPlatformsBefore"
                                className="block text-sm font-semibold text-[#22262C] mb-1.5"
                              >
                                هل سبق لك العمل على أي من منصات العمل الحر من قبل؟
                              </label>
                              <select
                                id="workedOnPlatformsBefore"
                                value={workedOnPlatformsBefore}
                                onChange={(e) =>
                                  setWorkedOnPlatformsBefore(e.target.value as PlatformExperience)
                                }
                                className={INPUT_CLASS}
                              >
                                <option value="no">لا، لم أعمل عليها من قبل</option>
                                <option value="exploring">أنشأت حساباً لكن لم أحصل على مشاريع بعد</option>
                                <option value="yes">نعم، سبق لي تنفيذ مشاريع على المنصات</option>
                              </select>
                            </div>

                            <div>
                              <label
                                htmlFor="expectations"
                                className="block text-sm font-semibold text-[#22262C] mb-1.5"
                              >
                                ما هي توقعاتك من هذا الكورس؟ <span className="text-red-600">*</span>
                              </label>
                              <input
                                id="expectations"
                                type="text"
                                maxLength={1000}
                                value={expectations}
                                onChange={(e) => setExpectations(e.target.value)}
                                placeholder="مثال: امتلاك ملف احترافي وخطة عملية للتقديم على المشاريع"
                                className={INPUT_CLASS}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Pre-Course Survey */}
                        <div className="space-y-4 pt-6 border-t border-[#E6D9C4]">
                          <div>
                            <h3 className="font-display text-lg font-extrabold text-[#22262C]">
                              3. استبيان تمهيدي سريع قبل التدريب
                            </h3>
                            <p className="text-xs text-[#64615B] mt-1">
                              تساعدني هذه الإجابات المختصرة على تجهيز محتوى الجلسات الفردية بما يناسب احتياجك الفعلي.
                            </p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label
                                htmlFor="surveyMotivation"
                                className="block text-sm font-semibold text-[#22262C] mb-1.5"
                              >
                                1. ما دافعك الأساسي لتعلم العمل الحر؟
                              </label>
                              <select
                                id="surveyMotivation"
                                value={surveyMotivation}
                                onChange={(e) => setSurveyMotivation(e.target.value)}
                                className={INPUT_CLASS}
                              >
                                <option value="بناء مصدر دخل إضافي أو رئيسي">
                                  بناء مصدر دخل إضافي أو رئيسي
                                </option>
                                <option value="الاستقلال المهني والمرونة في الوقت">
                                  الاستقلال المهني والمرونة في الوقت
                                </option>
                                <option value="تطوير مساري المهني بجانب الدراسة أو الوظيفة">
                                  تطوير مساري المهني بجانب الدراسة أو الوظيفة
                                </option>
                                <option value="العمل مع عملاء دوليين">العمل مع عملاء دوليين</option>
                              </select>
                            </div>

                            <div>
                              <label
                                htmlFor="surveyKnowledgeLevel"
                                className="block text-sm font-semibold text-[#22262C] mb-1.5"
                              >
                                2. ما مستوى معرفتك الحالي بالعمل الحر؟
                              </label>
                              <select
                                id="surveyKnowledgeLevel"
                                value={surveyKnowledgeLevel}
                                onChange={(e) => setSurveyKnowledgeLevel(e.target.value)}
                                className={INPUT_CLASS}
                              >
                                <option value="مبتدئ تماماً (من الصفر)">مبتدئ تماماً (من الصفر)</option>
                                <option value="معرفة عامة بدون تطبيق عملي">
                                  معرفة عامة بدون تطبيق عملي
                                </option>
                                <option value="لدي حساب وأحتاج لتطوير نتائجي">
                                  لدي حساب وأحتاج لتطوير نتائجي
                                </option>
                              </select>
                            </div>

                            <div>
                              <label
                                htmlFor="surveyHasSkill"
                                className="block text-sm font-semibold text-[#22262C] mb-1.5"
                              >
                                3. هل تمتلك حالياً مهارة يمكنك تقديمها أونلاين؟
                              </label>
                              <select
                                id="surveyHasSkill"
                                value={surveyHasSkill}
                                onChange={(e) => setSurveyHasSkill(e.target.value)}
                                className={INPUT_CLASS}
                              >
                                <option value="نعم، لدي مهارة جاهزة للعمل">
                                  نعم، لدي مهارة جاهزة للعمل
                                </option>
                                <option value="نعم، لدي مهارة أحتاج لتوجيهها">
                                  نعم، لدي مهارة أحتاج لتوجيهها
                                </option>
                                <option value="ما زلت في مرحلة اكتشاف المهارة الأنسب">
                                  ما زلت في مرحلة اكتشاف المهارة الأنسب
                                </option>
                              </select>
                            </div>

                            <div>
                              <label
                                htmlFor="surveyTargetPlatform"
                                className="block text-sm font-semibold text-[#22262C] mb-1.5"
                              >
                                4. ما منصة العمل الحر التي تهمك أكثر؟
                              </label>
                              <select
                                id="surveyTargetPlatform"
                                value={surveyTargetPlatform}
                                onChange={(e) => setSurveyTargetPlatform(e.target.value)}
                                className={INPUT_CLASS}
                              >
                                <option value="Upwork">Upwork</option>
                                <option value="Fiverr">Fiverr</option>
                                <option value="خمسات ومستقل">خمسات ومستقل</option>
                                <option value="جميع المنصات / أحتاج نصيحة للاختيار">
                                  جميع المنصات / أحتاج نصيحة للاختيار
                                </option>
                              </select>
                            </div>

                            <div>
                              <label
                                htmlFor="surveyBiggestChallenge"
                                className="block text-sm font-semibold text-[#22262C] mb-1.5"
                              >
                                5. ما أكبر تحدٍ يواجهك في بدء العمل الحر؟
                              </label>
                              <select
                                id="surveyBiggestChallenge"
                                value={surveyBiggestChallenge}
                                onChange={(e) => setSurveyBiggestChallenge(e.target.value)}
                                className={INPUT_CLASS}
                              >
                                <option value="الحصول على أول عميل ومشروع">
                                  الحصول على أول عميل ومشروع
                                </option>
                                <option value="اختيار التخصص والمنصة المناسبة">
                                  اختيار التخصص والمنصة المناسبة
                                </option>
                                <option value="كتابة العروض والتسعير والتفاوض">
                                  كتابة العروض والتسعير والتفاوض
                                </option>
                                <option value="بناء معرض الأعمال والمصداقية">
                                  بناء معرض الأعمال والمصداقية
                                </option>
                              </select>
                            </div>

                            <div>
                              <label
                                htmlFor="surveyPostCourseGoal"
                                className="block text-sm font-semibold text-[#22262C] mb-1.5"
                              >
                                6. ما الذي تطمح لتحقيقه بعد إتمام الكورس؟{' '}
                                <span className="text-red-600">*</span>
                              </label>
                              <input
                                id="surveyPostCourseGoal"
                                type="text"
                                maxLength={500}
                                value={surveyPostCourseGoal}
                                onChange={(e) => setSurveyPostCourseGoal(e.target.value)}
                                placeholder="مثال: تجهيز حسابي والبدء في التقديم على مشاريع حقيقية"
                                className={INPUT_CLASS}
                              />
                            </div>
                          </div>
                        </div>
                      </>
                    )}

                    {/* Preferred Training Schedule */}
                    <div className="space-y-4 pt-6 border-t border-[#E6D9C4]">
                      <div>
                        <h3 className="font-display text-lg font-extrabold text-[#22262C]">
                          {isConsultation ? '3' : '4'}. المواعيد المفضلة للتدريب
                        </h3>
                        <p className="text-sm text-[#504D47] font-medium mt-1">
                          ما أفضل المواعيد المناسبة لك بشكل عام لحضور جلسات التدريب؟
                        </p>
                        <p className="text-xs text-[#64615B] mt-1">
                          هذه مواعيد مفضلة وليست حجوزات مؤكدة تلقائياً؛ سأراجع طلبك وأتواصل معك لتأكيد الجدول النهائي.
                        </p>
                      </div>

                      <div>
                        <span className="block text-sm font-semibold text-[#22262C] mb-2">
                          الأيام المفضلة في الأسبوع (يمكن اختيار أكثر من يوم){' '}
                          <span className="text-red-600">*</span>
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {DAYS_OPTIONS.map((day) => {
                            const checked = preferredDays.includes(day.code);
                            return (
                              <button
                                key={day.code}
                                type="button"
                                onClick={() => toggleDay(day.code)}
                                aria-pressed={checked}
                                className={`px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold border transition-colors ${
                                  checked
                                    ? 'bg-[#22262C] text-[#E6A23C] border-[#22262C]'
                                    : 'bg-white text-[#504D47] border-[#D8C9B2] hover:border-[#C27A1A]'
                                }`}
                              >
                                {day.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="preferredTimeOfDay"
                            className="block text-sm font-semibold text-[#22262C] mb-1.5"
                          >
                            الفترة المفضلة خلال اليوم
                          </label>
                          <select
                            id="preferredTimeOfDay"
                            value={preferredTimeOfDay}
                            onChange={(e) => setPreferredTimeOfDay(e.target.value as TimeOfDay)}
                            className={INPUT_CLASS}
                          >
                            {TIME_OPTIONS.map((t) => (
                              <option key={t.code} value={t.code}>
                                {t.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="preferredTimezone"
                            className="block text-sm font-semibold text-[#22262C] mb-1.5"
                          >
                            المنطقة الزمنية / الدولة <span className="text-red-600">*</span>
                          </label>
                          <input
                            id="preferredTimezone"
                            type="text"
                            maxLength={100}
                            value={preferredTimezone}
                            onChange={(e) => setPreferredTimezone(e.target.value)}
                            placeholder="مصر (توقيت القاهرة) / السعودية..."
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="scheduleNotes"
                          className="block text-sm font-semibold text-[#22262C] mb-1.5"
                        >
                          ملاحظات إضافية حول المواعيد (اختياري)
                        </label>
                        <input
                          id="scheduleNotes"
                          type="text"
                          maxLength={1000}
                          value={scheduleNotes}
                          onChange={(e) => setScheduleNotes(e.target.value)}
                          placeholder="مثال: متاح بعد الساعة 7 مساءً بتوقيت القاهرة"
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>

                    {/* Upgrade Eligibility */}
                    {!isConsultation && (
                      <div className="space-y-3 pt-6 border-t border-[#E6D9C4]">
                        <h3 className="font-display text-lg font-extrabold text-[#22262C]">
                          5. طلب خصم الترقية (اختياري)
                        </h3>
                        <p className="text-xs text-[#64615B]">
                          إذا كنت قد حجزت الاستشارة الفردية خلال آخر 7 أيام أو أتممت الكورس السريع مسبقاً، اختر خيار الترقية ليتم مراجعته واعتماد الخصم من قبل المدرب.
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label
                              htmlFor="upgradeClaim"
                              className="block text-sm font-semibold text-[#22262C] mb-1.5"
                            >
                              حالة الترقية
                            </label>
                            <select
                              id="upgradeClaim"
                              value={upgradeClaim}
                              onChange={(e) => setUpgradeClaim(e.target.value as UpgradeClaim)}
                              className={INPUT_CLASS}
                            >
                              <option value="none">تسجيل عادي (${activeService.priceUsd})</option>
                              <option value="from_consultation">
                                ترقية من الاستشارة الفردية خلال 7 أيام (خصم $10)
                              </option>
                              {selectedService === 'professional' && (
                                <option value="from_essentials">
                                  ترقية من الكورس السريع (خصم $20)
                                </option>
                              )}
                            </select>
                          </div>

                          {upgradeClaim !== 'none' && (
                            <div>
                              <label
                                htmlFor="upgradePreviousRef"
                                className="block text-sm font-semibold text-[#22262C] mb-1.5"
                              >
                                البريد الإلكتروني أو مرجع الدفع السابق <span className="text-red-600">*</span>
                              </label>
                              <input
                                id="upgradePreviousRef"
                                type="text"
                                maxLength={150}
                                value={upgradePreviousRef}
                                onChange={(e) => setUpgradePreviousRef(e.target.value)}
                                placeholder="أدخل الإيميل أو رقم العملية السابقة للتحقق"
                                className={INPUT_CLASS}
                              />
                            </div>
                          )}
                        </div>

                        {upgradeClaim !== 'none' && (
                          <p className="text-xs text-[#78430D] bg-[#F3DFBA] border border-[#D8C9B2] rounded-xl p-3">
                            السعر التقديري بعد خصم الترقية:{' '}
                            <strong className="font-mono-num">${estimatedUpgradePrice}</strong> (السعر المدرج{' '}
                            <span className="font-mono-num">${activeService.priceUsd}</span> — يخضع الخصم لمراجعة المدرب والتحقق من الدفع السابق).
                          </p>
                        )}
                      </div>
                    )}

                    {/* Payment Method */}
                    <div className="space-y-4 pt-6 border-t border-[#E6D9C4]">
                      <div>
                        <h3 className="font-display text-lg font-extrabold text-[#22262C]">
                          {isConsultation ? '4' : '6'}. وسيلة الدفع المفضلة
                        </h3>
                        <p className="text-xs text-[#64615B] mt-1">
                          سيتم إرسال بيانات التحويل وتأكيد الدفع بعد مراجعة الطلب والتواصل معك.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {siteContent.payments.methods
                          .filter((m) => m.enabled)
                          .map((method) => {
                            const active = paymentMethod === method.id;
                            return (
                              <button
                                key={method.id}
                                type="button"
                                onClick={() => setPaymentMethod(method.id)}
                                aria-pressed={active}
                                className={`text-right p-3.5 rounded-xl border transition-colors ${
                                  active
                                    ? 'bg-[#22262C] text-white border-[#22262C]'
                                    : 'bg-white text-[#22262C] border-[#D8C9B2] hover:border-[#C27A1A]'
                                }`}
                              >
                                <p className="font-display text-sm font-bold">{method.nameAr}</p>
                                <p
                                  className={`text-xs mt-0.5 ${
                                    active ? 'text-[#E6A23C]' : 'text-[#64615B]'
                                  }`}
                                >
                                  {method.nameEn}
                                </p>
                              </button>
                            );
                          })}
                      </div>

                      <div className="p-3.5 bg-white border border-[#ECDCC4] rounded-xl text-xs text-[#504D47] leading-relaxed">
                        {paymentMethod === 'bank_transfer' ? (
                          <p>
                            لا تُعرض بيانات الحساب البنكي في نموذج الحجز. سيتم تزويدك بتفاصيل الحساب البنكي فقط بعد مراجعة طلبك وتأكيد الحجز من قِبل المدرب.
                          </p>
                        ) : sharedMobileConfigured ? (
                          <p>
                            رقم التحويل الموحد لخدمتي إنستاباي وفودافون كاش:{' '}
                            <strong dir="ltr" className="font-mono-num text-[#22262C]">
                              {siteContent.payments.paymentMobileNumber}
                            </strong>{' '}
                            (يُرجى انتظار تأكيد الموعد من المدرب قبل التحويل).
                          </p>
                        ) : (
                          <p>
                            سيتم إرسال رقم الدفع الموحد لإنستاباي / فودافون كاش إليك مع رسالة تأكيد الحجز والموعد النهائي.
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="paymentReference"
                          className="block text-sm font-semibold text-[#22262C] mb-1.5"
                        >
                          رقم مرجع الدفع / التحويل (اختياري — إن وُجد)
                        </label>
                        <input
                          id="paymentReference"
                          type="text"
                          maxLength={120}
                          value={paymentReference}
                          onChange={(e) => setPaymentReference(e.target.value)}
                          placeholder="اتركه فارغاً إذا لم تقم بالتحويل بعد"
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>

                    {errorMessage && (
                      <div
                        role="alert"
                        className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-sm text-red-900"
                      >
                        <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <span>{errorMessage}</span>
                      </div>
                    )}

                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <p className="text-xs text-[#64615B]">
                        الخدمة المختارة: <strong className="text-[#22262C]">{activeService.nameAr}</strong> ·{' '}
                        <span className="font-mono-num font-bold text-[#9A5B13]">
                          ${estimatedUpgradePrice}
                        </span>
                      </p>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="px-7 py-3.5 bg-[#22262C] hover:bg-[#9A5B13] text-white text-sm sm:text-base font-bold rounded-full disabled:opacity-60 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C27A1A] focus-visible:ring-offset-2"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>جارٍ إرسال الطلب...</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-4 h-4" />
                            <span>إرسال طلب الالتحاق بالكورس</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

import React, { useState } from 'react';
import { CheckCircle2, ExternalLink, Linkedin, Play, Sparkles, X } from 'lucide-react';
import type { InstructorProfile } from '../types/course';

interface AboutSectionProps {
  instructor: InstructorProfile;
  linkedinUrl?: string;
}

const INPUT_NODES = [
  { num: '01', label: 'نقطة الانطلاق', title: 'مهاراتك وخبراتك الحالية' },
  { num: '02', label: 'توجيه السوق', title: 'اختيار التخصص والمنصة' },
  { num: '03', label: 'بناء الهوية', title: 'ملف احترافي ومعرض أعمال' },
];

const OUTCOME_NODES = [
  { num: '01', label: 'صياغة مقنعة', title: 'عروض احترافية للعملاء' },
  { num: '02', label: 'إدارة الأعمال', title: 'تسعير ذكي وتواصل مهني' },
  { num: '03', label: 'جاهزية السوق', title: 'أول عميل ونمو مستمر' },
];

export const AboutSection: React.FC<AboutSectionProps> = ({ instructor, linkedinUrl }) => {
  const [showVideo, setShowVideo] = useState(false);
  const validLinkedin = linkedinUrl && /^https?:\/\//i.test(linkedinUrl) ? linkedinUrl : '';

  return (
    <section id="about" className="py-16 lg:py-24 bg-[#FFFFFF] border-b border-[#E6D9C4]">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        {/* Section Heading matching 3Mobiya #approach */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <p className="text-xs sm:text-sm font-bold tracking-[0.08em] text-[#9A5B13] mb-2">
            منهجية التدريب وعن المدرب · Freelance Mentorship
          </p>
          <h2 className="font-display text-2xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-[#22262C] mb-4">
            كيف نبني مسارك في العمل الحر؟
          </h2>
          <p className="text-base sm:text-lg text-[#504D47] leading-relaxed">
            {instructor.aboutSummaryAr}
          </p>
        </div>

        {/* 3Mobiya Iconic Approach Flow Diagram (#22262C with #E6A23C Gold Hub & #5BD6A0 Outcomes) */}
        <figure className="mb-14">
          <div
            className="relative rounded-[28px] bg-[#22262C] border border-[#3A404A] p-6 sm:p-10 shadow-[0_30px_70px_-35px_rgba(20,22,27,0.65)] overflow-hidden"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)',
              backgroundSize: '32px 32px',
            }}
          >
            {/* Desktop SVG Connecting Lines (behind grid nodes) */}
            <svg
              viewBox="0 0 1200 440"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none"
            >
              {/* Right -> Center (in RTL layout) */}
              <path
                className="ap-flow"
                d="M840 105 C765 105 755 220 710 220"
                stroke="#E6A23C"
                strokeWidth="2.5"
                fill="none"
              />
              <path
                className="ap-flow"
                d="M840 220 C765 220 755 220 710 220"
                stroke="#E6A23C"
                strokeWidth="2.5"
                fill="none"
              />
              <path
                className="ap-flow"
                d="M840 335 C765 335 755 220 710 220"
                stroke="#E6A23C"
                strokeWidth="2.5"
                fill="none"
              />
              {/* Center -> Left Outcomes */}
              <path
                className="ap-flow"
                d="M490 220 C445 220 435 105 360 105"
                stroke="#E6A23C"
                strokeWidth="2.5"
                fill="none"
              />
              <path
                className="ap-flow"
                d="M490 220 C445 220 435 220 360 220"
                stroke="#E6A23C"
                strokeWidth="2.5"
                fill="none"
              />
              <path
                className="ap-flow"
                d="M490 220 C445 220 435 335 360 335"
                stroke="#E6A23C"
                strokeWidth="2.5"
                fill="none"
              />
            </svg>

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Column 01: Inputs (RTL Right) */}
              <div className="lg:col-span-4 space-y-3.5">
                <p className="font-mono-num text-xs font-bold tracking-[0.16em] text-[#E6A23C] mb-2">
                  01 / المدخلات والمهارات
                </p>
                {INPUT_NODES.map((node) => (
                  <div
                    key={node.num}
                    className="flex items-center justify-between gap-3 rounded-[18px] bg-[#2B3038] border border-[#3A404A] px-4 py-4"
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="w-11 h-11 rounded-full bg-[#E6A23C]/15 text-[#E6A23C] flex items-center justify-center shrink-0">
                        <Sparkles className="w-5 h-5" />
                      </span>
                      <div>
                        <p className="text-xs text-[#AEB4BE]">{node.label}</p>
                        <p className="font-display text-base font-bold text-white">{node.title}</p>
                      </div>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-[#E6A23C]">
                      {node.num}
                    </span>
                  </div>
                ))}
              </div>

              {/* Column 02: Central Transformation Hub */}
              <div className="lg:col-span-4 flex flex-col items-center justify-center py-4">
                <p className="font-mono-num text-xs font-bold tracking-[0.16em] text-[#E6A23C] mb-5">
                  02 / التدريب والتطبيق الفردي
                </p>
                <div className="relative w-56 h-56 sm:w-60 sm:h-60 flex items-center justify-center">
                  {/* Glow Ring */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(230,162,60,0.34) 45%, rgba(230,162,60,0) 72%)',
                    }}
                  />
                  {/* Rotating Dashed Outer Ring */}
                  <svg
                    viewBox="0 0 240 240"
                    aria-hidden="true"
                    className="ap-ring absolute inset-0 w-full h-full"
                  >
                    <circle
                      cx="120"
                      cy="120"
                      r="110"
                      fill="none"
                      stroke="#E6A23C"
                      strokeOpacity="0.65"
                      strokeWidth="2"
                      strokeDasharray="5 10"
                    />
                  </svg>

                  {/* Gold Gradient Center Core */}
                  <div
                    className="relative w-44 h-44 sm:w-48 sm:h-48 rounded-full flex flex-col items-center justify-center text-center px-4 shadow-xl"
                    style={{
                      background: 'radial-gradient(circle at 35% 30%, #F7C977 0%, #E6A23C 100%)',
                    }}
                  >
                    <span
                      dir="ltr"
                      className="text-[10px] font-extrabold tracking-[0.2em] text-[#22262C]/75 uppercase mb-1"
                    >
                      FREELANCE 1-TO-1
                    </span>
                    <strong className="font-display text-xl font-extrabold text-[#22262C] leading-tight">
                      منهجية
                      <br />
                      {instructor.nameAr}
                    </strong>
                    <span className="text-[11px] font-bold text-[#22262C]/80 mt-1.5">
                      مهام تطبيقية وتقييم مستمر
                    </span>
                  </div>
                </div>
              </div>

              {/* Column 03: Outcomes (RTL Left) */}
              <div className="lg:col-span-4 space-y-3.5">
                <p className="font-mono-num text-xs font-bold tracking-[0.16em] text-[#5BD6A0] mb-2">
                  03 / النتائج العملية
                </p>
                {OUTCOME_NODES.map((node) => (
                  <div
                    key={node.num}
                    className="flex items-center justify-between gap-3 rounded-[18px] bg-[#2B3038] border border-[#3A404A] px-4 py-4"
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="w-11 h-11 rounded-full bg-[#5BD6A0]/15 text-[#5BD6A0] flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-5 h-5" />
                      </span>
                      <div>
                        <p className="text-xs text-[#AEB4BE]">{node.label}</p>
                        <p className="font-display text-base font-bold text-white">{node.title}</p>
                      </div>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-[#5BD6A0]">
                      {node.num}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <figcaption className="mt-6 flex items-center justify-center gap-4 text-center text-[#9A5B13] font-display font-bold text-base sm:text-xl">
            <span className="hidden sm:block flex-1 h-[2px] max-w-[120px] bg-gradient-to-l from-[#9A5B13]/40 to-transparent" />
            <span>من الفكرة والمهارة ← إلى الجاهزية الكاملة لسوق العمل الحر</span>
            <span className="hidden sm:block flex-1 h-[2px] max-w-[120px] bg-gradient-to-r from-[#9A5B13]/40 to-transparent" />
          </figcaption>
        </figure>

        {/* Instructor Credentials + Authentic Media */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Background & Credentials */}
          <div className="lg:col-span-7 bg-[#F6F4EF] border border-[#E6D9C4] rounded-[20px] p-6 sm:p-8">
            <h3 className="font-display text-xl font-extrabold text-[#22262C] mb-4">
              الخلفية الأكاديمية والعملية للمدرب
            </h3>

            <p className="text-sm sm:text-base font-semibold text-[#22262C] pb-4 mb-5 border-b border-[#E6D9C4]">
              {instructor.educationAr}
            </p>

            <ul className="space-y-3.5 text-sm sm:text-base text-[#504D47] leading-relaxed">
              {instructor.highlights.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="font-mono-num text-xs font-bold text-[#9A5B13] pt-1 shrink-0">
                    0{idx + 1}.
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-7 pt-6 border-t border-[#E6D9C4] space-y-5">
              <div>
                <p className="text-xs font-bold text-[#9A5B13] mb-2.5">
                  مبادرات وجهات تدريبية وتعاون مهني
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-medium text-[#22262C]">
                  {instructor.organizations.map((org, idx) => (
                    <React.Fragment key={org}>
                      <span>{org}</span>
                      {idx < instructor.organizations.length - 1 && (
                        <span aria-hidden="true" className="text-[#C27A1A]">
                          ·
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-[#E6D9C4] flex flex-wrap items-center justify-between gap-3">
                <p dir="ltr" className="text-xs font-semibold text-[#64615B]">
                  {instructor.titleEn}
                </p>
                {validLinkedin && (
                  <a
                    href={validLinkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#22262C] text-white hover:bg-[#C27A1A] text-xs font-bold transition-colors"
                  >
                    <Linkedin className="w-4 h-4 text-[#E6A23C]" />
                    <span>الملف المهني على LinkedIn</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Authentic Training Media & Intro Video */}
          <div className="lg:col-span-5 space-y-5">
            {instructor.videoUrl && (
              <div className="bg-[#22262C] text-white border border-[#3A404A] rounded-[20px] overflow-hidden shadow-lg">
                {showVideo ? (
                  <div className="relative bg-[#0D1016]">
                    <div className="flex items-center justify-between px-4 py-2.5 bg-[#1B1E24] border-b border-white/10 text-xs">
                      <span className="font-semibold text-[#E6A23C]">
                        كلمة تعريفية بالصوت — م. شريف السعيد
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowVideo(false)}
                        className="inline-flex items-center gap-1 text-[#C8BBA6] hover:text-white"
                      >
                        <X className="w-4 h-4" />
                        <span>إغلاق</span>
                      </button>
                    </div>
                    <video
                      src={instructor.videoUrl}
                      controls
                      autoPlay
                      playsInline
                      className="w-full aspect-video object-cover"
                    />
                  </div>
                ) : (
                  <div className="p-6 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold text-[#E6A23C] mb-1">فيديو تعريفي</p>
                      <p className="font-display text-base font-bold text-white">
                        شاهد كلمة م. شريف السعيد بالصوت
                      </p>
                      <p className="text-xs text-[#C7CBD3] mt-1">
                        يشرح أسلوب التدريب التطبيقي في العمل الحر (Freelance)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowVideo(true)}
                      className="px-4 py-2.5 bg-[#E6A23C] hover:bg-[#F0B85C] text-[#22262C] text-xs font-bold rounded-full transition-colors inline-flex items-center gap-2 shrink-0 whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>تشغيل بالصوت</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Real Training Hall Photos */}
            {instructor.workshopImages && instructor.workshopImages.length > 0 && (
              <div className="grid grid-cols-2 gap-4">
                {instructor.workshopImages.slice(0, 2).map((imgUrl, idx) => (
                  <figure
                    key={imgUrl}
                    className="bg-[#FFFAF3] border border-[#E6D9C4] rounded-[16px] overflow-hidden"
                  >
                    <div className="aspect-[4/3] bg-[#1B1E24] overflow-hidden">
                      <img
                        src={imgUrl}
                        alt={`محاضرة وورشة عمل تدريبية بقيادة م. شريف السعيد (${idx + 1})`}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <figcaption className="px-3 py-2.5 text-xs font-medium text-[#504D47]">
                      {idx === 0
                        ? 'من ورش العمل التدريبية الميدانية'
                        : 'تأهيل الشباب لسوق العمل الحر'}
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

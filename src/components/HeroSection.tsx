import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpLeft, BookOpen, Linkedin, Pause, Play, UserCheck } from 'lucide-react';
import type { InstructorProfile } from '../types/course';

interface HeroSectionProps {
  instructor: InstructorProfile;
  linkedinUrl?: string;
  onBookNow: () => void;
  onExploreCourse: () => void;
}

const LIFECYCLE_STEPS = [
  { num: '01', title: 'تقييم المهارات', sub: 'تحديد التخصص والخدمة' },
  { num: '02', title: 'بناء الملف', sub: 'حساب احترافي ومعرض أعمال' },
  { num: '03', title: 'العروض والتسعير', sub: 'صياغة عروض تقنع العميل' },
  { num: '04', title: 'أول عميل ونمو', sub: 'خطة عملية للاستمرار' },
];

export const HeroSection: React.FC<HeroSectionProps> = ({
  instructor,
  linkedinUrl,
  onBookNow,
  onExploreCourse,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [motionPaused, setMotionPaused] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const validLinkedin = linkedinUrl && /^https?:\/\//i.test(linkedinUrl) ? linkedinUrl : '';

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setMotionPaused(true);
      videoRef.current?.pause();
    }
  }, []);

  const toggleMotion = () => {
    const nextPaused = !motionPaused;
    setMotionPaused(nextPaused);
    const vid = videoRef.current;
    if (!vid) return;
    if (nextPaused) {
      vid.pause();
    } else {
      vid.play().catch(() => {});
    }
  };

  return (
    <>
      <section
        id="hero"
        className="relative overflow-hidden bg-[#0D1016] text-white min-h-[78svh] flex items-center"
      >
        {/* Full-bleed Dark Background Video Layer matching 3Mobiya .hero-scene */}
        <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
          {instructor.videoUrl && (
            <video
              ref={videoRef}
              src={instructor.videoUrl}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              className="w-full h-full object-cover opacity-40 scale-[1.02]"
            />
          )}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(13,16,22,0.55) 0%, rgba(13,16,22,0.75) 55%, rgba(13,16,22,0.92) 100%), linear-gradient(180deg, rgba(13,16,22,0.45) 0%, rgba(13,16,22,0.2) 35%, rgba(13,16,22,0.72) 100%)',
            }}
          />
        </div>

        {/* Hero Foreground Content */}
        <div className="relative z-10 max-w-[1280px] mx-auto w-full px-5 sm:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Primary Column (RTL Right): 3Mobiya Typography + Gold CTA */}
            <div className="lg:col-span-7">
              <p className="text-xs sm:text-sm font-bold tracking-[0.08em] text-[#E6A23C] mb-4 drop-shadow">
                {instructor.nameAr} · {instructor.titleAr} · <span dir="ltr">Freelance Training</span>
              </p>

              <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.4rem] font-extrabold text-white leading-[1.14] mb-5 drop-shadow-[0_2px_14px_rgba(0,0,0,0.65)]">
                {instructor.heroHeadlineAr}
              </h1>

              <p className="font-display text-lg sm:text-2xl font-semibold text-[#E6A23C] leading-snug mb-5 drop-shadow">
                {instructor.heroSubtitleAr}
              </p>

              <p className="text-base sm:text-lg text-[#F6F4EF]/90 leading-relaxed mb-8 max-w-2xl">
                {instructor.heroIntroAr}
              </p>

              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={onBookNow}
                  className="px-7 py-3.5 bg-[#E6A23C] hover:bg-[#F0B85C] text-[#22262C] text-sm sm:text-base font-bold rounded-full transition-all hover:-translate-y-0.5 inline-flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6A23C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D1016]"
                >
                  <span>احجز تدريبك الآن</span>
                  <ArrowUpLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onExploreCourse}
                  className="px-6 py-3.5 bg-white/10 hover:bg-white/15 text-[#F6F4EF] border border-white/25 hover:border-[#E6A23C] text-sm sm:text-base font-semibold rounded-full backdrop-blur-sm transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6A23C]"
                >
                  <BookOpen className="w-4 h-4 text-[#E6A23C]" />
                  <span>اكتشف المنهج</span>
                </button>

                {validLinkedin && (
                  <a
                    href={validLinkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-3.5 bg-[#22262C]/85 hover:bg-[#2B3038] text-[#F6F4EF] border border-white/20 hover:border-[#E6A23C] text-sm sm:text-base font-semibold rounded-full transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6A23C]"
                  >
                    <Linkedin className="w-4 h-4 text-[#E6A23C]" />
                    <span>LinkedIn</span>
                  </a>
                )}
              </div>
            </div>

            {/* Secondary Column (RTL Left): Framed Dark Portrait Card */}
            <div className="lg:col-span-5">
              <div className="relative rounded-[22px] overflow-hidden bg-[#1B1E24] border border-[#E6A23C]/40 shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
                <div className="flex items-center justify-between px-4 py-2.5 bg-[#22262C] border-b border-white/10 text-[11px] font-bold tracking-[0.12em]">
                  <span className="text-[#C8BBA6]">1-TO-1 MENTORSHIP</span>
                  <span className="text-[#E6A23C] font-mono-num">{instructor.experienceYears}</span>
                </div>

                <div className="relative h-[320px] sm:h-[370px] bg-[#14171D]">
                  {!imgFailed && instructor.photoUrl ? (
                    <img
                      src={instructor.photoUrl}
                      alt={`المهندس ${instructor.nameAr} — مدرب العمل الحر Freelance وتطوير المسار المهني`}
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-white">
                      <UserCheck className="w-12 h-12 text-[#E6A23C] mb-3" />
                      <p className="font-display text-xl font-bold">{instructor.nameAr}</p>
                      <p className="text-sm text-[#C8BBA6] mt-1">{instructor.titleEn}</p>
                    </div>
                  )}

                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0D1016] via-[#0D1016]/75 to-transparent p-5">
                    <p className="font-display text-base font-bold text-white">
                      {instructor.nameAr} ·{' '}
                      <span dir="ltr" className="text-[#E6A23C] font-semibold text-sm">
                        Freelance Mentor
                      </span>
                    </p>
                    <p className="text-xs text-[#F6F4EF]/85 mt-1">{instructor.educationAr}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3Mobiya-style Background Motion Toggle Button */}
        {instructor.videoUrl && (
          <button
            type="button"
            onClick={toggleMotion}
            aria-label={motionPaused ? 'تشغيل فيديو الخلفية' : 'إيقاف حركة الخلفية'}
            className="absolute bottom-4 left-5 z-20 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/50 hover:bg-black/75 border border-white/25 text-[11px] font-semibold text-white backdrop-blur-sm transition-colors"
          >
            {motionPaused ? (
              <>
                <Play className="w-3 h-3 text-[#E6A23C]" />
                <span>تشغيل الحركة</span>
              </>
            ) : (
              <>
                <Pause className="w-3 h-3 text-[#E6A23C]" />
                <span>إيقاف الحركة</span>
              </>
            )}
          </button>
        )}
      </section>

      {/* 4-Step Lifecycle Bar matching 3Mobiya .lifecycle directly below Hero */}
      <div className="bg-[#F6F4EF] border-b border-[#E6D9C4]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 pb-9 pt-2 grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
          {LIFECYCLE_STEPS.map((step) => (
            <div
              key={step.num}
              className="border-t border-[#E6D9C4] pt-4 flex items-baseline gap-3"
            >
              <span className="font-mono-num text-xs font-bold text-[#9A5B13] shrink-0">
                {step.num}
              </span>
              <div>
                <strong className="font-display block text-lg sm:text-[21px] font-bold text-[#22262C] leading-tight">
                  {step.title}
                </strong>
                <span className="text-xs text-[#64615B] mt-0.5 block">{step.sub}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
};

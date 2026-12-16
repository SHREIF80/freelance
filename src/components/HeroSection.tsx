import React, { useState } from 'react';
import { ArrowLeft, BookOpen, Linkedin, UserCheck } from 'lucide-react';
import type { InstructorProfile } from '../types/course';

interface HeroSectionProps {
  instructor: InstructorProfile;
  linkedinUrl?: string;
  onBookNow: () => void;
  onExploreCourse: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  instructor,
  linkedinUrl,
  onBookNow,
  onExploreCourse,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const validLinkedin = linkedinUrl && /^https?:\/\//i.test(linkedinUrl) ? linkedinUrl : '';

  return (
    <section id="hero" className="bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-12 lg:pt-16 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Right Column (RTL Primary): Proposition & CTAs */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-sm font-medium text-teal-700 mb-3">
              {instructor.nameAr} · {instructor.titleAr} · <span dir="ltr">Freelance Trainer</span>
            </p>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.85rem] font-extrabold text-slate-900 leading-[1.22] mb-5">
              {instructor.heroHeadlineAr}
            </h1>

            <p className="text-base sm:text-lg text-slate-700 leading-relaxed mb-4 max-w-2xl">
              {instructor.heroSubtitleAr}
            </p>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-8 max-w-2xl">
              {instructor.heroIntroAr}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onBookNow}
                className="px-6 py-3.5 bg-slate-900 text-white text-sm sm:text-base font-semibold rounded-lg hover:bg-teal-700 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
              >
                <span>احجز الكورس الآن</span>
                <ArrowLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onExploreCourse}
                className="px-5 py-3.5 bg-white text-slate-800 text-sm sm:text-base font-medium rounded-lg border border-slate-300 hover:border-slate-900 hover:bg-slate-50 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
              >
                <BookOpen className="w-4 h-4 text-teal-700" />
                <span>اكتشف محتوى الكورس</span>
              </button>

              {validLinkedin && (
                <a
                  href={validLinkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-3.5 bg-white text-slate-800 text-sm sm:text-base font-medium rounded-lg border border-slate-300 hover:border-teal-700 hover:text-teal-700 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
                >
                  <Linkedin className="w-4 h-4 text-teal-700" />
                  <span>LinkedIn</span>
                </a>
              )}
            </div>
          </div>

          {/* Left Column (RTL Secondary): Instructor Studio Portrait */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="relative flex-1 min-h-[340px] lg:min-h-[420px] rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
              {!imgFailed && instructor.photoUrl ? (
                <img
                  src={instructor.photoUrl}
                  alt={`المهندس ${instructor.nameAr} — مدرب العمل الحر Freelance وتطوير المسار المهني`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-slate-900 to-slate-800 text-white">
                  <UserCheck className="w-12 h-12 text-teal-400 mb-3" />
                  <p className="font-display text-xl font-bold">{instructor.nameAr}</p>
                  <p className="text-sm text-slate-300 mt-1">{instructor.titleEn}</p>
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-transparent p-5 text-white">
                <p className="font-display text-base font-bold">
                  {instructor.nameAr} · <span dir="ltr" className="text-teal-300 font-medium text-sm">Freelance Mentor</span>
                </p>
                <p className="text-xs text-slate-200 mt-0.5">
                  {instructor.educationAr}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Proof Strip */}
        <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="font-display text-xl sm:text-2xl font-bold text-slate-900 font-mono-num">
              {instructor.experienceYears}
            </p>
            <p className="text-sm text-slate-600 mt-1">خبرة في التدريب وبناء المهارات</p>
          </div>
          <div>
            <p className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              تدريب فردي 1-to-1
            </p>
            <p className="text-sm text-slate-600 mt-1">جلسات أونلاين مخصصة لوضعك الفعلي</p>
          </div>
          <div>
            <p className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              MCIT · DECI · Creativa
            </p>
            <p className="text-sm text-slate-600 mt-1">تدريب ضمن كبرى المبادرات والجهات</p>
          </div>
          <div>
            <p className="font-display text-xl sm:text-2xl font-bold text-slate-900 font-mono-num">
              3 مسارات مرنة
            </p>
            <p className="text-sm text-slate-600 mt-1">استشارة فردية أو كورس سريع أو برنامج احترافي</p>
          </div>
        </div>
      </div>
    </section>
  );
};

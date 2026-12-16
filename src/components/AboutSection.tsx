import React, { useState } from 'react';
import { ExternalLink, Linkedin, Play, X } from 'lucide-react';
import type { InstructorProfile } from '../types/course';

interface AboutSectionProps {
  instructor: InstructorProfile;
  linkedinUrl?: string;
}

export const AboutSection: React.FC<AboutSectionProps> = ({ instructor, linkedinUrl }) => {
  const [showVideo, setShowVideo] = useState(false);
  const validLinkedin = linkedinUrl && /^https?:\/\//i.test(linkedinUrl) ? linkedinUrl : '';

  return (
    <section id="about" className="py-16 lg:py-20 bg-slate-50 border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="max-w-3xl mb-10">
          <p className="text-sm font-medium text-teal-700 mb-2">عن المدرب</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mb-4">
            خبرة هندسية وتدريبية عملية تربط بين المهارة وسوق العمل الحر
          </h2>
          <p className="text-base text-slate-700 leading-relaxed">
            {instructor.aboutSummaryAr}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Background & Credentials */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <h3 className="font-display text-lg font-bold text-slate-900 mb-4">
              الخلفية الأكاديمية والعملية
            </h3>

            <p className="text-sm font-medium text-slate-800 pb-4 mb-5 border-b border-slate-200">
              {instructor.educationAr}
            </p>

            <ul className="space-y-3.5 text-sm sm:text-base text-slate-700 leading-relaxed">
              {instructor.highlights.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="font-mono-num text-xs font-semibold text-teal-700 pt-1 shrink-0">
                    0{idx + 1}.
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-7 pt-6 border-t border-slate-200 space-y-5">
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-3">
                  مبادرات وجهات تدريبية وتعاون مهني
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-slate-800">
                  {instructor.organizations.map((org, idx) => (
                    <React.Fragment key={org}>
                      <span>{org}</span>
                      {idx < instructor.organizations.length - 1 && (
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <p dir="ltr" className="text-xs font-medium text-slate-600">
                  {instructor.titleEn}
                </p>
                {validLinkedin && (
                  <a
                    href={validLinkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:border-teal-700 hover:text-teal-700 transition-colors"
                  >
                    <Linkedin className="w-4 h-4 text-teal-700" />
                    <span>الملف المهني على LinkedIn</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Authentic Training Media & Intro Video */}
          <div className="lg:col-span-5 space-y-5">
            {/* Video Intro Card */}
            {instructor.videoUrl && (
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                {showVideo ? (
                  <div className="relative bg-slate-950">
                    <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 text-white text-xs">
                      <span>مقدمة مرئية من م. شريف السعيد</span>
                      <button
                        type="button"
                        onClick={() => setShowVideo(false)}
                        className="inline-flex items-center gap-1 text-slate-300 hover:text-white"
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
                  <div className="p-5 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-display text-base font-bold text-slate-900">
                        شاهد كلمة تعريفية عن منهجية التدريب
                      </p>
                      <p className="text-xs text-slate-600 mt-1">
                        فيديو تعريفي قصير يشرح أسلوب التطبيق العملي في العمل الحر
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowVideo(true)}
                      className="px-4 py-2.5 bg-slate-900 text-white text-xs font-medium rounded-lg hover:bg-teal-700 transition-colors inline-flex items-center gap-2 shrink-0 whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>تشغيل الفيديو</span>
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
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                  >
                    <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                      <img
                        src={imgUrl}
                        alt={`محاضرة وورشة عمل تدريبية بقيادة م. شريف السعيد (${idx + 1})`}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <figcaption className="px-3 py-2 text-xs text-slate-600">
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

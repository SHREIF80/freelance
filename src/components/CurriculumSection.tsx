import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Info } from 'lucide-react';
import type { ServiceDefinition, ServiceType } from '../types/course';

interface CurriculumSectionProps {
  services: {
    consultation: ServiceDefinition;
    essentials: ServiceDefinition;
    professional: ServiceDefinition;
  };
  onBookService: (serviceId: ServiceType) => void;
}

export const CurriculumSection: React.FC<CurriculumSectionProps> = ({
  services,
  onBookService,
}) => {
  const [activeTab, setActiveTab] = useState<ServiceType>('professional');
  const current = services[activeTab];

  const tabs: Array<{ id: ServiceType; label: string; price: number; duration: string }> = [
    {
      id: 'consultation',
      label: services.consultation.nameAr,
      price: services.consultation.priceUsd,
      duration: services.consultation.durationAr,
    },
    {
      id: 'essentials',
      label: services.essentials.nameAr,
      price: services.essentials.priceUsd,
      duration: services.essentials.durationAr,
    },
    {
      id: 'professional',
      label: services.professional.nameAr,
      price: services.professional.priceUsd,
      duration: services.professional.durationAr,
    },
  ];

  return (
    <section id="curriculum" className="py-16 lg:py-20 bg-slate-50 border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-teal-700 mb-2">
              محتوى البرامج التدريبية
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mb-3">
              دورة العمل الحر — تفاصيل المناهج والمحاور العملية
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              تصفح المحاور والجلسات والنتائج المتوقعة لكل خدمة قبل اختيار البرنامج المناسب لمستواك.
            </p>
          </div>

          {/* Interactive Service Tabs */}
          <div
            role="tablist"
            aria-label="اختيار البرنامج لاستعراض المنهج"
            className="inline-flex flex-wrap gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl shrink-0"
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {tab.label} (<span className="font-mono-num">${tab.price}</span>)
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Program Details */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-200">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
                <span className="text-teal-700 font-semibold">{current.nameEn}</span>
                <span aria-hidden="true">·</span>
                <span>{current.formatAr}</span>
                <span aria-hidden="true">·</span>
                <span>{current.structureAr}</span>
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                {current.nameAr} — <span className="font-mono-num">${current.priceUsd}</span> ({current.durationAr})
              </h3>
            </div>

            <button
              type="button"
              onClick={() => onBookService(current.id)}
              className="px-5 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-teal-700 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              <span>{current.ctaLabelAr}</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>

          <p className="text-base text-slate-700 leading-relaxed mb-6 max-w-4xl">
            {current.fullDescriptionAr}
          </p>

          {/* Notice or Positioning Box */}
          {(current.noticeAr || current.positioningAr) && (
            <div className="mb-7 p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-start gap-3 text-sm text-slate-700 leading-relaxed">
              <Info className="w-4 h-4 text-teal-700 shrink-0 mt-1" />
              <span>{current.noticeAr || current.positioningAr}</span>
            </div>
          )}

          {/* Consultation Topics OR Modules Grid */}
          {current.id === 'consultation' && current.consultationTopics ? (
            <div className="mb-8">
              <h4 className="font-display text-base font-bold text-slate-900 mb-4">
                الموضوعات الممكن مناقشتها في الاستشارة الفردية
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {current.consultationTopics.map((topic, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800"
                  >
                    <span className="font-mono-num text-xs font-semibold text-teal-700 pt-0.5">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>{topic}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
              {current.modules.map((mod) => (
                <div
                  key={mod.id}
                  className="p-5 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <div className="flex items-baseline justify-between gap-2 mb-3">
                    <h4 className="font-display text-base font-bold text-slate-900">
                      <span className="font-mono-num text-teal-700 ml-2">{mod.number}.</span>
                      {mod.titleAr}
                    </h4>
                  </div>
                  <p className="text-xs text-slate-500 mb-3">{mod.titleEn}</p>
                  <ul className="space-y-2 text-sm text-slate-700">
                    {mod.topics.map((topic, tIdx) => (
                      <li key={tIdx} className="flex items-start gap-2 leading-relaxed">
                        <span aria-hidden="true" className="text-teal-700 mt-0.5">
                          •
                        </span>
                        <span>{topic}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {/* Practical Learning & Feedback (for Professional) + Expected Outcomes */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-6 border-t border-slate-200">
            {current.practicalFeedbackItems && current.practicalFeedbackItems.length > 0 && (
              <div>
                <h4 className="font-display text-base font-bold text-slate-900 mb-3">
                  التطبيق العملي والمتابعة بين الجلسات
                </h4>
                <ul className="space-y-2.5 text-sm text-slate-700">
                  {current.practicalFeedbackItems.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-1" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className={current.practicalFeedbackItems ? '' : 'lg:col-span-2'}>
              <h4 className="font-display text-base font-bold text-slate-900 mb-3">
                النتائج المتوقعة بنهاية البرنامج
              </h4>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-slate-700">
                {current.expectedOutcomesAr.map((outcome, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-1" />
                    <span>{outcome}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

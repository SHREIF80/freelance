import React, { useState } from 'react';
import { ArrowUpLeft, CheckCircle2, Info, Minus, Plus } from 'lucide-react';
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
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({});
  const current = services[activeTab];

  const toggleModule = (modId: string) => {
    setCollapsedModules((prev) => ({ ...prev, [modId]: !prev[modId] }));
  };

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
    <section id="curriculum" className="py-16 lg:py-24 bg-[#F6F4EF] border-b border-[#E6D9C4]">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-bold tracking-[0.08em] text-[#9A5B13] mb-2">
              محتوى البرامج التدريبية
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#22262C] mb-3">
              دورة العمل الحر — تفاصيل المناهج والمحاور العملية
            </h2>
            <p className="text-base text-[#5D5C59] leading-relaxed">
              تصفح المحاور والجلسات والنتائج المتوقعة لكل برنامج قبل اختيار المسار الأنسب لمستواك.
            </p>
          </div>

          {/* 3Mobiya-style Pillar Switch Tabs */}
          <div
            role="tablist"
            aria-label="اختيار البرنامج لاستعراض المنهج"
            className="inline-flex flex-wrap gap-2 p-1.5 bg-[#EEE9DF] border border-[#D8C9B2] rounded-2xl shrink-0"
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
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-[#22262C] text-[#E6A23C] shadow-sm'
                      : 'text-[#504D47] hover:text-[#22262C] hover:bg-white/70'
                  }`}
                >
                  {tab.label} (<span className="font-mono-num">${tab.price}</span>)
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Program Details Card */}
        <div className="bg-white border border-[#E6D9C4] rounded-[24px] p-6 sm:p-9 shadow-[0_18px_48px_rgba(34,38,44,0.05)]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 mb-6 border-b border-[#E6D9C4]">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64615B] mb-1.5">
                <span className="text-[#9A5B13] font-bold">{current.nameEn}</span>
                <span aria-hidden="true">·</span>
                <span>{current.formatAr}</span>
                <span aria-hidden="true">·</span>
                <span>{current.structureAr}</span>
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#22262C]">
                {current.nameAr} —{' '}
                <span className="font-mono-num text-[#9A5B13]">${current.priceUsd}</span> (
                {current.durationAr})
              </h3>
            </div>

            <button
              type="button"
              onClick={() => onBookService(current.id)}
              className="px-6 py-3 bg-[#E6A23C] hover:bg-[#F0B85C] text-[#22262C] text-sm font-bold rounded-full transition-all hover:-translate-y-0.5 inline-flex items-center gap-2 whitespace-nowrap shrink-0 self-start md:self-auto"
            >
              <span>{current.ctaLabelAr}</span>
              <ArrowUpLeft className="w-4 h-4" />
            </button>
          </div>

          <p className="text-base text-[#504D47] leading-relaxed mb-6 max-w-4xl">
            {current.fullDescriptionAr}
          </p>

          {(current.noticeAr || current.positioningAr) && (
            <div className="mb-8 p-4 bg-[#FFFAF3] border border-[#ECDCC4] rounded-xl flex items-start gap-3 text-sm text-[#5D4422] leading-relaxed">
              <Info className="w-4 h-4 text-[#9A5B13] shrink-0 mt-1" />
              <span>{current.noticeAr || current.positioningAr}</span>
            </div>
          )}

          {/* Consultation Topics OR Expandable Optimization-List Module Cards */}
          {current.id === 'consultation' && current.consultationTopics ? (
            <div className="mb-8">
              <h4 className="font-display text-base font-bold text-[#22262C] mb-4">
                الموضوعات الممكن مناقشتها في الاستشارة الفردية
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {current.consultationTopics.map((topic, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 p-4 bg-[#FFFAF3] border border-[#E6D9C4] rounded-xl text-sm text-[#22262C]"
                  >
                    <span className="font-mono-num text-xs font-bold text-[#9A5B13] pt-0.5">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span>{topic}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-8 items-start">
              {current.modules.map((mod) => {
                const isCollapsed = Boolean(collapsedModules[mod.id]);
                return (
                  <div
                    key={mod.id}
                    className="bg-[#FFFAF3] border border-[#E6D9C4] rounded-[16px] overflow-hidden transition-colors hover:border-[#C27A1A]"
                  >
                    <button
                      type="button"
                      onClick={() => toggleModule(mod.id)}
                      aria-expanded={!isCollapsed}
                      className="w-full text-right p-5 flex flex-col justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="font-mono-num text-xs font-bold tracking-[0.14em] text-[#9A5B13]">
                          {mod.number}
                        </span>
                        <span className="w-7 h-7 rounded-full border border-[#D8C9B2] bg-white flex items-center justify-center text-[#9A5B13]">
                          {isCollapsed ? <Plus className="w-4 h-4" /> : <Minus className="w-4 h-4" />}
                        </span>
                      </div>
                      <div>
                        <h4 className="font-display text-base sm:text-lg font-extrabold text-[#22262C] mb-1">
                          {mod.titleAr}
                        </h4>
                        <p className="text-xs text-[#64615B]">{mod.titleEn}</p>
                      </div>
                    </button>

                    {!isCollapsed && (
                      <ul className="mx-5 mb-5 pt-4 border-t border-[#E6D9C4] space-y-2 text-sm text-[#504D47]">
                        {mod.topics.map((topic, tIdx) => (
                          <li key={tIdx} className="flex items-start gap-2 leading-relaxed">
                            <span aria-hidden="true" className="text-[#9A5B13] font-bold mt-0.5">
                              •
                            </span>
                            <span>{topic}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Practical Learning & Feedback + Expected Outcomes */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-6 border-t border-[#E6D9C4]">
            {current.practicalFeedbackItems && current.practicalFeedbackItems.length > 0 && (
              <div className="p-5 bg-[#F6F4EF] border border-[#E6D9C4] rounded-2xl">
                <h4 className="font-display text-base font-bold text-[#22262C] mb-3">
                  التطبيق العملي والمتابعة بين الجلسات
                </h4>
                <ul className="space-y-2.5 text-sm text-[#504D47]">
                  {current.practicalFeedbackItems.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#9A5B13] shrink-0 mt-1" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div
              className={`p-5 bg-[#F6F4EF] border border-[#E6D9C4] rounded-2xl ${
                current.practicalFeedbackItems ? '' : 'lg:col-span-2'
              }`}
            >
              <h4 className="font-display text-base font-bold text-[#22262C] mb-3">
                النتائج المتوقعة بنهاية البرنامج
              </h4>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-[#504D47]">
                {current.expectedOutcomesAr.map((outcome, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#9A5B13] shrink-0 mt-1" />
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

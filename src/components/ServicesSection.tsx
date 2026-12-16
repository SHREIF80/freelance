import React from 'react';
import { ArrowUpLeft, Check, Clock, Info } from 'lucide-react';
import type { ServiceDefinition, ServiceType } from '../types/course';

interface ServicesSectionProps {
  services: {
    consultation: ServiceDefinition;
    essentials: ServiceDefinition;
    professional: ServiceDefinition;
  };
  selectedService: ServiceType;
  onSelectService: (serviceId: ServiceType) => void;
}

const SERVICE_ACCENTS: Record<
  ServiceType,
  { num: string; c1: string; c2: string; tag: string }
> = {
  consultation: {
    num: '01',
    c1: '#00B8D9',
    c2: '#6EE7F9',
    tag: 'استشارة سريعة 1-to-1',
  },
  essentials: {
    num: '02',
    c1: '#84CC16',
    c2: '#C7F36B',
    tag: 'كورس مكثف 1-to-1',
  },
  professional: {
    num: '03',
    c1: '#F97316',
    c2: '#FDBA74',
    tag: 'البرنامج التطبيقي الشامل',
  },
};

function renderServiceArt(serviceId: ServiceType) {
  if (serviceId === 'consultation') {
    return (
      <svg
        viewBox="0 0 320 200"
        className="w-[88%] max-h-[190px] drop-shadow-[0_18px_26px_rgba(0,0,0,0.45)]"
        aria-hidden="true"
      >
        <circle cx="160" cy="100" r="68" fill="none" stroke="#00B8D9" strokeOpacity="0.28" strokeWidth="1.5" strokeDasharray="5 6" className="sc-gear" />
        <circle cx="160" cy="100" r="46" fill="#00B8D9" fillOpacity="0.1" stroke="#6EE7F9" strokeWidth="2" />
        <path d="M160 54V42M160 158v-12M114 100h-12M218 100h-12" stroke="#6EE7F9" strokeWidth="2" strokeLinecap="round" />
        <g className="sc-float">
          <rect x="64" y="64" width="76" height="44" rx="10" fill="#232832" stroke="#00B8D9" strokeWidth="1.5" />
          <path d="M78 82h46M78 94h30" stroke="#6EE7F9" strokeWidth="3" strokeLinecap="round" />
        </g>
        <g className="sc-pop">
          <rect x="184" y="96" width="78" height="44" rx="10" fill="#232832" stroke="#6EE7F9" strokeWidth="1.5" />
          <path d="M198 114h48M198 126h32" stroke="#00B8D9" strokeWidth="3" strokeLinecap="round" />
        </g>
        <circle cx="160" cy="100" r="10" fill="#6EE7F9" />
      </svg>
    );
  }

  if (serviceId === 'essentials') {
    return (
      <svg
        viewBox="0 0 320 200"
        className="w-[88%] max-h-[190px] drop-shadow-[0_18px_26px_rgba(0,0,0,0.45)]"
        aria-hidden="true"
      >
        <g className="sc-float">
          <rect x="52" y="42" width="216" height="36" rx="10" fill="#232832" stroke="#84CC16" strokeWidth="1.5" />
          <circle cx="76" cy="60" r="7" fill="#C7F36B" />
          <path d="M96 60h118" stroke="#C7F36B" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.85" />
        </g>
        <g className="sc-pop">
          <rect x="68" y="88" width="184" height="36" rx="10" fill="#232832" stroke="#C7F36B" strokeWidth="1.5" />
          <circle cx="92" cy="106" r="7" fill="#84CC16" />
          <path d="M112 106h96" stroke="#84CC16" strokeWidth="3" strokeLinecap="round" />
        </g>
        <g className="sc-float">
          <rect x="84" y="134" width="152" height="36" rx="10" fill="#232832" stroke="#84CC16" strokeWidth="1.5" />
          <path d="M106 152h64M188 152l10-8 10 8" stroke="#C7F36B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 320 200"
      className="w-[88%] max-h-[190px] drop-shadow-[0_18px_26px_rgba(0,0,0,0.45)]"
      aria-hidden="true"
    >
      <g className="sc-gear">
        <circle cx="118" cy="102" r="42" fill="#F97316" fillOpacity="0.12" stroke="#F97316" strokeWidth="2.5" strokeDasharray="10 6" />
        <circle cx="118" cy="102" r="18" fill="none" stroke="#FDBA74" strokeWidth="2.5" />
      </g>
      <g className="sc-gear-rev">
        <circle cx="196" cy="76" r="28" fill="#FDBA74" fillOpacity="0.12" stroke="#FDBA74" strokeWidth="2" strokeDasharray="8 5" />
        <circle cx="196" cy="76" r="10" fill="#F97316" />
      </g>
      <path
        d="M52 152 L114 128 L168 134 L252 68"
        fill="none"
        stroke="#FDBA74"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M236 68h18v18" fill="none" stroke="#FDBA74" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="252" cy="68" r="5" fill="#F97316" />
    </svg>
  );
}

export const ServicesSection: React.FC<ServicesSectionProps> = ({
  services,
  selectedService,
  onSelectService,
}) => {
  const orderedServices: ServiceDefinition[] = [
    services.consultation,
    services.essentials,
    services.professional,
  ];

  return (
    <section id="services" className="py-16 lg:py-24 bg-[#EEE9DF] border-b border-[#E6D9C4]">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <p className="text-xs sm:text-sm font-bold tracking-[0.08em] text-[#9A5B13] mb-2">
            تدريب فردي مباشر أونلاين (1-to-1 Freelance Training)
          </p>
          <h2 className="font-display text-2xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-[#22262C] mb-3">
            اختر الخدمة المناسبة لك
          </h2>
          <p className="text-base sm:text-lg text-[#5D5C59] leading-relaxed">
            جميع البرامج والاستشارات تُقدَّم بشكل فردي مخصص لك وحدك وليس في مجموعات، لتتناسب تماماً مع مهاراتك ومستواك وأهدافك.
          </p>
        </div>

        {/* 3 Dark Bento Sector Cards matching 3Mobiya .sector-cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {orderedServices.map((service) => {
            const accent = SERVICE_ACCENTS[service.id];
            const isSelected = selectedService === service.id;

            return (
              <article
                key={service.id}
                style={{
                  borderColor: isSelected ? accent.c1 : `${accent.c1}99`,
                  boxShadow: isSelected
                    ? `0 26px 50px -28px ${accent.c1}`
                    : '0 22px 44px -30px rgba(20,22,27,0.6)',
                }}
                className="sector-card-3m relative flex flex-col rounded-[24px] overflow-hidden bg-[#1B1E24] text-white border-[1.5px]"
              >
                {/* Top Dark Visual Stage (.sc-art) */}
                <div
                  className="sc-art-grid relative h-[220px] grid place-items-center border-b border-white/10 overflow-hidden"
                  style={{
                    background: `radial-gradient(85% 75% at 80% 0%, ${accent.c1}38 0%, transparent 70%), #1B1E24`,
                  }}
                >
                  {renderServiceArt(service.id)}
                </div>

                {/* Card Body (.sc-body) */}
                <div className="flex flex-col flex-1 p-7 gap-3">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold">
                    <span
                      className="font-mono-num tracking-[0.16em]"
                      style={{ color: accent.c2 }}
                    >
                      {accent.num} · {accent.tag}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#C7CBD3]">
                      <Clock className="w-3.5 h-3.5" style={{ color: accent.c2 }} />
                      <span>{service.durationAr}</span>
                    </span>
                  </div>

                  <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white leading-snug">
                    {service.nameAr}
                  </h3>

                  <div className="flex items-baseline gap-2.5 pb-4 mb-1 border-b border-white/10">
                    <span
                      className="font-display text-3xl sm:text-4xl font-extrabold font-mono-num"
                      style={{ color: accent.c2 }}
                    >
                      ${service.priceUsd}
                    </span>
                    <span className="text-xs text-[#C7CBD3]">/ {service.structureAr}</span>
                  </div>

                  <p className="text-sm text-[#C7CBD3] leading-relaxed">
                    {service.shortDescriptionAr}
                  </p>

                  <ul className="space-y-2.5 mt-1 mb-4">
                    {service.benefitsAr.map((benefit, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm text-[#F6F4EF]/90 leading-relaxed"
                      >
                        <Check
                          className="w-4 h-4 mt-1 shrink-0"
                          style={{ color: accent.c2 }}
                        />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    onClick={() => onSelectService(service.id)}
                    style={{
                      backgroundColor: isSelected ? accent.c1 : 'rgba(255,255,255,0.06)',
                      color: isSelected ? '#14171D' : accent.c2,
                      borderColor: `${accent.c1}66`,
                    }}
                    className="mt-auto w-full py-3 px-4 rounded-full border text-sm font-bold inline-flex items-center justify-center gap-2 transition-all hover:brightness-110 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6A23C]"
                  >
                    <span>{service.ctaLabelAr}</span>
                    <ArrowUpLeft className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Upgrade & Discount Policy styled like 3Mobiya .band */}
        <div className="mt-10 bg-[#F3DFBA] border border-[#D8C9B2] text-[#78430D] rounded-[16px] p-6 sm:p-7">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
            <div className="lg:max-w-sm">
              <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#22262C] mb-2">
                <span className="text-[#9A5B13] ml-1.5" aria-hidden="true">
                  ✳
                </span>
                سياسة الترقية والخصم المرن
              </h3>
              <p className="text-sm text-[#5D4422] leading-relaxed">
                يمكنك البدء بالاستشارة أو الكورس السريع، ثم الترقية للبرنامج الأشمل مع خصم كامل ما دفعته مسبقاً وفق الشروط التالية:
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
              <div className="bg-[#FFFAF3] border border-[#E6D9C4] rounded-xl p-4">
                <p className="font-display text-sm font-bold text-[#22262C] mb-1.5">
                  ترقية الاستشارة الفردية (<span className="font-mono-num">$10</span>) خلال 7 أيام
                </p>
                <p className="text-sm text-[#504D47] leading-relaxed">
                  عند الالتحاق بأي من الكورسين خلال 7 أيام تقويمية من تاريخ الاستشارة، يُخصم مبلغ الـ{' '}
                  <span className="font-mono-num font-semibold">$10</span> بالكامل: تدفع{' '}
                  <span className="font-bold text-[#9A5B13] font-mono-num">$10</span> إضافية فقط للكورس السريع أو{' '}
                  <span className="font-bold text-[#9A5B13] font-mono-num">$90</span> للبرنامج الاحترافي.
                </p>
              </div>

              <div className="bg-[#FFFAF3] border border-[#E6D9C4] rounded-xl p-4">
                <p className="font-display text-sm font-bold text-[#22262C] mb-1.5">
                  ترقية الكورس السريع (<span className="font-mono-num">$20</span>) إلى الاحترافي
                </p>
                <p className="text-sm text-[#504D47] leading-relaxed">
                  إذا أتممت الكورس السريع وقررت استكمال رحلتك في البرنامج الاحترافي (
                  <span className="font-mono-num">$100</span>)، يُخصم مبلغ الـ{' '}
                  <span className="font-mono-num font-semibold">$20</span> المدفوع مسبقاً لتدفع{' '}
                  <span className="font-bold text-[#9A5B13] font-mono-num">$80</span> فقط.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-[#D8C9B2] flex items-start gap-2 text-xs text-[#5D4422]">
            <Info className="w-4 h-4 text-[#9A5B13] shrink-0 mt-0.5" />
            <span>
              شروط الترقية: تخضع الخصومات لموافقة المدرب والتحقق من الدفع السابق، ولا يمكن الجمع بين أكثر من خصم أو تطبيقه أكثر من مرة.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};

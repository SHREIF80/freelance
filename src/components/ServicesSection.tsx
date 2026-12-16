import React from 'react';
import { ArrowLeft, Check, Clock, Info } from 'lucide-react';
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
    <section id="services" className="py-16 lg:py-20 bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="max-w-3xl mb-10">
          <p className="text-sm font-medium text-teal-700 mb-2">
            تدريب فردي مباشر أونلاين (One-to-One)
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mb-3">
            اختر الخدمة المناسبة لك
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            جميع الخدمات تُقدَّم بشكل فردي مخصص لك وحدك وليس في مجموعات، لتتناسب تماماً مع مهاراتك ومستواك الحالي وأهدافك المهنية.
          </p>
        </div>

        {/* 3 Individual Service Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {orderedServices.map((service) => {
            const isFeatured = service.id === 'professional';
            const isSelected = selectedService === service.id;

            return (
              <article
                key={service.id}
                className={`flex flex-col justify-between rounded-xl p-6 sm:p-7 border transition-colors ${
                  isFeatured
                    ? 'bg-slate-900 text-white border-slate-900'
                    : isSelected
                    ? 'bg-slate-50 text-slate-900 border-teal-700'
                    : 'bg-white text-slate-900 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs mb-3">
                    <span className={isFeatured ? 'text-teal-300 font-medium' : 'text-teal-700 font-medium'}>
                      {service.nameEn}
                    </span>
                    <span className={`inline-flex items-center gap-1 ${isFeatured ? 'text-slate-300' : 'text-slate-500'}`}>
                      <Clock className="w-3.5 h-3.5" />
                      <span>{service.durationAr}</span>
                    </span>
                  </div>

                  <h3 className={`font-display text-xl font-bold mb-2 ${isFeatured ? 'text-white' : 'text-slate-900'}`}>
                    {service.nameAr}
                  </h3>

                  <div className="flex items-baseline gap-2 mb-4 pb-4 border-b border-current/15">
                    <span className="font-display text-3xl font-extrabold font-mono-num">
                      ${service.priceUsd}
                    </span>
                    <span className={`text-xs ${isFeatured ? 'text-slate-300' : 'text-slate-500'}`}>
                      / {service.structureAr}
                    </span>
                  </div>

                  <p className={`text-sm leading-relaxed mb-5 ${isFeatured ? 'text-slate-200' : 'text-slate-600'}`}>
                    {service.shortDescriptionAr}
                  </p>

                  <ul className="space-y-2.5 mb-6">
                    {service.benefitsAr.map((benefit, idx) => (
                      <li
                        key={idx}
                        className={`flex items-start gap-2.5 text-sm leading-relaxed ${
                          isFeatured ? 'text-slate-100' : 'text-slate-700'
                        }`}
                      >
                        <Check
                          className={`w-4 h-4 mt-1 shrink-0 ${
                            isFeatured ? 'text-teal-400' : 'text-teal-700'
                          }`}
                        />
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectService(service.id)}
                  className={`w-full py-3 px-4 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                    isFeatured
                      ? 'bg-teal-600 text-white hover:bg-teal-500 focus-visible:ring-teal-400'
                      : 'bg-slate-900 text-white hover:bg-teal-700 focus-visible:ring-slate-900'
                  }`}
                >
                  <span>{service.ctaLabelAr}</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </article>
            );
          })}
        </div>

        {/* Upgrade & Discount Policy */}
        <div className="mt-10 bg-slate-50 border border-slate-200 rounded-xl p-6 sm:p-7">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
            <div className="lg:max-w-sm">
              <h3 className="font-display text-lg font-bold text-slate-900 mb-2">
                سياسة الترقية والخصم المرن
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                يمكنك البدء بالاستشارة أو الكورس السريع، ثم الترقية للبرنامج الأشمل مع خصم كامل ما دفعته مسبقاً وفق الشروط التالية:
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 flex-1">
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <p className="font-display text-sm font-bold text-slate-900 mb-1.5">
                  ترقية الاستشارة الفردية (<span className="font-mono-num">$10</span>) خلال 7 أيام
                </p>
                <p className="text-sm text-slate-600 leading-relaxed">
                  عند الالتحاق بأي من الكورسين خلال 7 أيام تقويمية من تاريخ الاستشارة، يُخصم مبلغ الـ <span className="font-mono-num">$10</span> بالكامل: تدفع <span className="font-semibold text-slate-900 font-mono-num">$10</span> إضافية فقط للكورس السريع أو <span className="font-semibold text-slate-900 font-mono-num">$90</span> للبرنامج الاحترافي.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <p className="font-display text-sm font-bold text-slate-900 mb-1.5">
                  ترقية الكورس السريع (<span className="font-mono-num">$20</span>) إلى الاحترافي
                </p>
                <p className="text-sm text-slate-600 leading-relaxed">
                  إذا أتممت الكورس السريع وقررت استكمال رحلتك في البرنامج الاحترافي (<span className="font-mono-num">$100</span>)، يُخصم مبلغ الـ <span className="font-mono-num">$20</span> المدفوع مسبقاً لتدفع <span className="font-semibold text-slate-900 font-mono-num">$80</span> فقط.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-200 flex items-start gap-2 text-xs text-slate-600">
            <Info className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
            <span>
              شروط الترقية: تخضع الخصومات لموافقة المدرب والتحقق من الدفع السابق، ولا يمكن الجمع بين أكثر من خصم أو تطبيقه أكثر من مرة.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};

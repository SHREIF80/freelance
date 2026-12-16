import React from 'react';
import { Linkedin, Lock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { ContactConfig, InstructorProfile, ServiceDefinition } from '../types/course';

interface ContactFooterProps {
  instructor: InstructorProfile;
  contact: ContactConfig;
  services: {
    consultation: ServiceDefinition;
    essentials: ServiceDefinition;
    professional: ServiceDefinition;
  };
  onOpenAdmin: () => void;
}

function buildWhatsAppUrl(rawPhone: string): string {
  const digits = rawPhone.replace(/[^\d]/g, '');
  const text = encodeURIComponent(
    'السلام عليكم م. شريف السعيد، أرغب في الاستفسار عن التدريب الفردي في العمل الحر.'
  );
  return `https://wa.me/${digits}?text=${text}`;
}

export const ContactFooter: React.FC<ContactFooterProps> = ({
  instructor,
  contact,
  services,
  onOpenAdmin,
}) => {
  const whatsappUrl = buildWhatsAppUrl(contact.whatsappNumber);
  const validLinkedin =
    contact.linkedinUrl && /^https?:\/\//i.test(contact.linkedinUrl) ? contact.linkedinUrl : '';
  const extraSocials = [
    { label: 'Facebook', url: contact.facebookUrl },
    { label: 'YouTube', url: contact.youtubeUrl },
  ].filter((item) => item.url && /^https?:\/\//i.test(item.url));

  return (
    <>
      {/* 3Mobiya-style Dark Charcoal 3-Column Footer */}
      <footer id="contact" className="bg-[#22262C] text-[#D4C9B7] border-t border-white/10 py-14">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 grid grid-cols-1 md:grid-cols-3 gap-10">
          {/* Column 1: Brand + Direct Contact */}
          <div>
            <strong className="font-display block text-lg font-extrabold text-white mb-2">
              {instructor.nameAr} ·{' '}
              <span dir="ltr" className="text-[#E6A23C]">
                Freelance
              </span>
            </strong>
            <p className="text-sm text-[#C8BBA6] leading-relaxed mb-4">
              {instructor.titleAr} — تدريب وتوجيه فردي مباشر أونلاين لبناء مسارك المهني في العمل الحر.
            </p>
            <div className="space-y-2 text-sm">
              <a
                href={`tel:${contact.whatsappNumber}`}
                className="flex items-center gap-2 text-[#F6F4EF] hover:text-[#E6A23C] transition-colors"
              >
                <Phone className="w-4 h-4 text-[#E6A23C] shrink-0" />
                <span dir="ltr" className="font-mono-num">
                  {contact.phoneDisplay}
                </span>
              </a>
              <a
                href={`mailto:${contact.email}`}
                className="flex items-center gap-2 text-[#F6F4EF] hover:text-[#E6A23C] transition-colors"
              >
                <Mail className="w-4 h-4 text-[#E6A23C] shrink-0" />
                <span dir="ltr">{contact.email}</span>
              </a>
              <p className="flex items-center gap-2 text-xs text-[#C8BBA6] pt-1">
                <MapPin className="w-4 h-4 text-[#E6A23C] shrink-0" />
                <span>{contact.locationAr}</span>
              </p>
            </div>
          </div>

          {/* Column 2: Training Services */}
          <div>
            <strong className="font-display block text-sm font-bold text-[#E6A23C] tracking-wide mb-3">
              الخدمات التدريبية
            </strong>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href="#services" className="hover:text-white transition-colors">
                  {services.consultation.nameAr} (${services.consultation.priceUsd})
                </a>
              </li>
              <li>
                <a href="#services" className="hover:text-white transition-colors">
                  {services.essentials.nameAr} (${services.essentials.priceUsd})
                </a>
              </li>
              <li>
                <a href="#services" className="hover:text-white transition-colors">
                  {services.professional.nameAr} (${services.professional.priceUsd})
                </a>
              </li>
              <li>
                <a href="#curriculum" className="hover:text-white transition-colors">
                  تفاصيل المناهج والمحاور العملية
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Navigation, LinkedIn & Admin */}
          <div>
            <strong className="font-display block text-sm font-bold text-[#E6A23C] tracking-wide mb-3">
              روابط وتواصل
            </strong>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href="#about" className="hover:text-white transition-colors">
                  منهجية التدريب وعن المدرب
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-white transition-colors">
                  طريقة الحجز وطرق الدفع
                </a>
              </li>
              <li>
                <a href="#booking" className="hover:text-white transition-colors">
                  تقديم طلب الالتحاق
                </a>
              </li>
              {validLinkedin && (
                <li>
                  <a
                    href={validLinkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-[#E6A23C] hover:text-white transition-colors font-semibold"
                  >
                    <Linkedin className="w-4 h-4" />
                    <span>الملف الشخصي على LinkedIn</span>
                  </a>
                </li>
              )}
              {extraSocials.map((social) => (
                <li key={social.label}>
                  <a
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    {social.label}
                  </a>
                </li>
              ))}
              <li className="pt-2">
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="inline-flex items-center gap-1.5 text-xs text-[#C8BBA6] hover:text-[#E6A23C] transition-colors"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>لوحة تحكم المدرب</span>
                </button>
              </li>
            </ul>
          </div>
        </div>
      </footer>

      {/* Compact Floating WhatsApp Button (<= 15% mobile viewport height) */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="تواصل عبر واتساب"
        className="fixed bottom-5 left-5 z-30 h-12 px-4 bg-[#22262C] hover:bg-[#C27A1A] text-white border border-[#E6A23C]/70 rounded-full shadow-lg transition-colors inline-flex items-center gap-2 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6A23C]"
      >
        <MessageCircle className="w-5 h-5 text-[#E6A23C]" />
        <span className="hidden sm:inline">واتساب</span>
      </a>
    </>
  );
};

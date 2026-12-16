import React from 'react';
import { Linkedin, Lock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { ContactConfig, InstructorProfile } from '../types/course';

interface ContactFooterProps {
  instructor: InstructorProfile;
  contact: ContactConfig;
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
  onOpenAdmin,
}) => {
  const whatsappUrl = buildWhatsAppUrl(contact.whatsappNumber);
  const socialLinks = [
    { label: 'LinkedIn', url: contact.linkedinUrl },
    { label: 'Facebook', url: contact.facebookUrl },
    { label: 'YouTube', url: contact.youtubeUrl },
  ].filter((item) => item.url && /^https?:\/\//i.test(item.url));

  return (
    <>
      <section id="contact" className="py-16 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="bg-slate-900 text-white rounded-2xl p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-xl">
              <p className="text-sm font-medium text-teal-300 mb-2">تواصل معي</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold mb-3">
                هل لديك استفسار قبل اختيار الخدمة المناسبة؟
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                يمكنك التواصل مباشرة عبر الواتساب أو البريد الإلكتروني للاستفسار عن محتوى الجلسات الفردية أو آلية الترقية بين الخدمات.
              </p>

              <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-200">
                <a
                  href={`mailto:${contact.email}`}
                  className="inline-flex items-center gap-2 hover:text-teal-300 transition-colors"
                >
                  <Mail className="w-4 h-4 text-teal-400" />
                  <span dir="ltr">{contact.email}</span>
                </a>
                <span className="inline-flex items-center gap-2">
                  <Phone className="w-4 h-4 text-teal-400" />
                  <span dir="ltr" className="font-mono-num">
                    {contact.phoneDisplay}
                  </span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-teal-400" />
                  <span>{contact.locationAr}</span>
                </span>
                {contact.linkedinUrl && /^https?:\/\//i.test(contact.linkedinUrl) && (
                  <a
                    href={contact.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 hover:text-teal-300 transition-colors"
                  >
                    <Linkedin className="w-4 h-4 text-teal-400" />
                    <span>LinkedIn</span>
                  </a>
                )}
              </div>
            </div>

            <div className="shrink-0 flex flex-wrap items-center gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3.5 bg-teal-600 text-white text-sm sm:text-base font-semibold rounded-lg hover:bg-teal-500 transition-colors inline-flex items-center gap-2.5 whitespace-nowrap"
              >
                <MessageCircle className="w-5 h-5" />
                <span>تواصل عبر واتساب</span>
              </a>
              {contact.linkedinUrl && /^https?:\/\//i.test(contact.linkedinUrl) && (
                <a
                  href={contact.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-3.5 bg-slate-800 text-white border border-slate-700 text-sm sm:text-base font-semibold rounded-lg hover:border-teal-400 hover:text-teal-300 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <Linkedin className="w-5 h-5 text-teal-400" />
                  <span>LinkedIn</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-slate-950 text-slate-300 py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="font-display text-base font-bold text-white">
              {instructor.nameAr} · {instructor.nameEn}
            </p>
            <p className="text-xs text-slate-400 mt-1">{instructor.titleAr}</p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs">
            {socialLinks.map((social) => (
              <a
                key={social.label}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-300 hover:text-white transition-colors"
              >
                {social.label}
              </a>
            ))}
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>لوحة تحكم المدرب</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Button (compact, <= 15% mobile height) */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="تواصل عبر واتساب"
        className="fixed bottom-5 left-5 z-30 h-12 px-4 bg-teal-700 text-white rounded-full shadow-lg hover:bg-teal-800 transition-colors inline-flex items-center gap-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
      >
        <MessageCircle className="w-5 h-5" />
        <span className="hidden sm:inline">واتساب</span>
      </a>
    </>
  );
};

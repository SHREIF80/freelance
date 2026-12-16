import React, { useState } from 'react';
import { ArrowUpLeft, Menu, X } from 'lucide-react';

interface HeaderProps {
  brandName: string;
  photoUrl?: string;
  onBookClick: () => void;
}

const NAV_LINKS = [
  { href: '#services', label: 'الخدمات' },
  { href: '#about', label: 'منهجية التدريب' },
  { href: '#curriculum', label: 'محتوى الكورس' },
  { href: '#how-it-works', label: 'طريقة الحجز' },
  { href: '#booking', label: 'تواصل معي' },
];

export const Header: React.FC<HeaderProps> = ({ brandName, photoUrl, onBookClick }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#22262C] border-b border-white/15">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-[76px] flex items-center justify-between gap-6">
        {/* Zone 1: 3Mobiya-style Circular Brand Avatar + Stacked Freelance Tag */}
        <a
          href="#hero"
          aria-label={`${brandName} — Freelance Training`}
          className="inline-flex items-center gap-3 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6A23C] rounded-lg"
        >
          {photoUrl && !imgFailed ? (
            <img
              src={photoUrl}
              alt={brandName}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-12 h-12 rounded-full object-cover object-top bg-white p-[2px] shadow-[0_0_0_2px_rgba(230,162,60,0.55)] shrink-0"
            />
          ) : (
            <span className="w-12 h-12 rounded-full bg-[#1B1E24] text-[#E6A23C] font-display font-extrabold text-lg flex items-center justify-center shadow-[0_0_0_2px_rgba(230,162,60,0.55)] shrink-0">
              ش
            </span>
          )}
          <span className="flex flex-col leading-none">
            <span className="font-display text-lg sm:text-[21px] font-extrabold text-white tracking-tight whitespace-nowrap">
              {brandName}
            </span>
            <span
              dir="ltr"
              className="mt-1 text-[10px] font-bold tracking-[0.2em] text-[#E6A23C] uppercase whitespace-nowrap"
            >
              FREELANCE · 1-TO-1
            </span>
          </span>
        </a>

        {/* Zone 2: Single-Line Navigation Links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden lg:flex items-center gap-7 text-[15px] font-semibold text-[#F6F4EF]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="py-1 text-[#F6F4EF] hover:text-[#E6A23C] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6A23C] rounded-sm"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single Rounded-Full Gold CTA + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onBookClick}
            className="px-5 py-2.5 sm:px-6 sm:py-3 bg-[#E6A23C] hover:bg-[#F0B85C] text-[#22262C] text-xs sm:text-sm font-bold rounded-full transition-all hover:-translate-y-0.5 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6A23C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#22262C]"
          >
            <span>احجز الكورس الآن</span>
            <ArrowUpLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 text-[#F6F4EF] hover:text-[#E6A23C] hover:bg-white/10 rounded-lg transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-white/15 bg-[#1B1E24] px-5 py-3">
          <nav aria-label="قائمة الجوال" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 text-sm font-semibold text-[#F6F4EF] hover:text-[#E6A23C] hover:bg-white/5 rounded-lg transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
};

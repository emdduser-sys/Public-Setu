import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Globe, Menu, Shield, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { SERVICE_META } from '../i18n/translations.ts';
import { PublicSetuLogo } from './PublicSetuLogo.tsx';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { lang, setLang, t, settings, teamUser } = useApp();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);

  const navItems = [
    { to: '/', label: t.nav.home },
    { to: '/about', label: t.nav.about },
    { to: '/how-it-works', label: t.nav.howItWorks },
    { to: '/awareness', label: t.nav.awareness },
    { to: '/updates', label: t.nav.updates },
    { to: '/map', label: t.nav.map },
    { to: '/contact', label: t.nav.contact },
    { to: '/faqs', label: t.nav.faqs },
  ];

  const serviceLinks = [
    { to: SERVICE_META.waterwatch.slug, label: lang === 'en' ? SERVICE_META.waterwatch.titleEn : SERVICE_META.waterwatch.titleHi, color: SERVICE_META.waterwatch.color },
    { to: SERVICE_META.wastewatch.slug, label: lang === 'en' ? SERVICE_META.wastewatch.titleEn : SERVICE_META.wastewatch.titleHi, color: SERVICE_META.wastewatch.color },
    { to: SERVICE_META.organic_connect.slug, label: lang === 'en' ? SERVICE_META.organic_connect.titleEn : SERVICE_META.organic_connect.titleHi, color: SERVICE_META.organic_connect.color },
    { to: SERVICE_META.animal_waste_connect.slug, label: lang === 'en' ? SERVICE_META.animal_waste_connect.titleEn : SERVICE_META.animal_waste_connect.titleHi, color: SERVICE_META.animal_waste_connect.color },
    { to: SERVICE_META.draincare.slug, label: lang === 'en' ? SERVICE_META.draincare.titleEn : SERVICE_META.draincare.titleHi, color: SERVICE_META.draincare.color },
  ];

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Maroon Utility Bar */}
      <div className="bg-[#710044] text-white text-xs no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3">
          <span className="font-medium tracking-wide text-white/95">
            {t.tagline} &mdash; {t.networkSubtitle}
          </span>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5" role="group" aria-label="Language switcher">
              <Globe className="w-3.5 h-3.5 text-white/80" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-0.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  lang === 'en' ? 'bg-white text-[#710044]' : 'text-white/90 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('hi')}
                className={`px-2 py-0.5 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  lang === 'hi' ? 'bg-white text-[#710044]' : 'text-white/90 hover:text-white'
                }`}
              >
                हिन्दी
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* White Institutional Masthead */}
      <header className="bg-white border-b border-slate-200 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-6">
          <Link to="/" className="flex items-center gap-3 shrink-0 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#710044] rounded-md">
            <PublicSetuLogo className="w-10 h-10 shrink-0" />
            <div>
              <div className="font-display font-extrabold text-xl tracking-tight text-[#172C62] leading-none">
                PUBLIC SETU
              </div>
              <div className="text-xs text-slate-600 mt-1 hidden sm:block">
                {t.tagline}
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/services"
              className="hidden sm:inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#172C62] hover:bg-[#10204A] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {t.hero.ctaComplaint}
            </Link>
            <Link
              to="/team"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-[#710044] border border-[#710044]/30 hover:bg-[#710044]/5 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{teamUser ? `${t.nav.teamArea} (${teamUser.fullName.split(' ')[0]})` : t.nav.teamArea}</span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="lg:hidden p-2 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Dark Maroon Main Navigation Menu */}
        <nav className="bg-[#50002F] text-white hidden lg:block" aria-label="Main navigation">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1">
            <Link
              to="/"
              className={`px-3.5 py-3 text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                location.pathname === '/'
                  ? 'border-amber-300 text-white bg-black/15'
                  : 'border-transparent text-white/90 hover:text-white hover:bg-white/10'
              }`}
            >
              {t.nav.home}
            </Link>
            <Link
              to="/about"
              className={`px-3.5 py-3 text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                isActive('/about')
                  ? 'border-amber-300 text-white bg-black/15'
                  : 'border-transparent text-white/90 hover:text-white hover:bg-white/10'
              }`}
            >
              {t.nav.about}
            </Link>

            {/* Our Services Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setServicesOpen(true)}
              onMouseLeave={() => setServicesOpen(false)}
            >
              <button
                type="button"
                onClick={() => setServicesOpen((v) => !v)}
                className={`px-3.5 py-3 text-sm font-medium whitespace-nowrap shrink-0 flex items-center gap-1 transition-colors border-b-2 cursor-pointer ${
                  isActive('/services')
                    ? 'border-amber-300 text-white bg-black/15'
                    : 'border-transparent text-white/90 hover:text-white hover:bg-white/10'
                }`}
                aria-expanded={servicesOpen}
              >
                <span>{t.nav.services}</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {servicesOpen && (
                <div className="absolute left-0 top-full w-72 bg-white text-slate-900 border border-slate-200 shadow-lg rounded-b-md py-1.5 z-50">
                  <Link
                    to="/services"
                    onClick={() => setServicesOpen(false)}
                    className="block px-4 py-2 text-xs font-semibold uppercase tracking-wider text-slate-500 hover:bg-slate-50 border-b border-slate-100"
                  >
                    {lang === 'en' ? 'View All 5 Services' : 'सभी 5 सेवाएँ देखें'}
                  </Link>
                  {serviceLinks.map((svc) => (
                    <Link
                      key={svc.to}
                      to={svc.to}
                      onClick={() => setServicesOpen(false)}
                      className="flex items-center justify-between px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
                    >
                      <span>{svc.label}</span>
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: svc.color }}
                        aria-hidden="true"
                      />
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {navItems.slice(2).map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`px-3.5 py-3 text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                  isActive(item.to)
                    ? 'border-amber-300 text-white bg-black/15'
                    : 'border-transparent text-white/90 hover:text-white hover:bg-white/10'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-[#50002F] text-white px-4 py-3 space-y-1 border-t border-white/10">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2.5 rounded text-sm font-medium text-white/95 hover:bg-white/10"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 mt-2 border-t border-white/15">
              <div className="px-3 py-1 text-xs font-semibold text-amber-200 uppercase tracking-wider">
                {t.nav.services}
              </div>
              {serviceLinks.map((svc) => (
                <Link
                  key={svc.to}
                  to={svc.to}
                  onClick={() => setMobileOpen(false)}
                  className="block px-3 py-2 text-sm text-white/90 hover:bg-white/10 rounded"
                >
                  {svc.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Institutional Footer */}
      <footer className="bg-[#172C62] text-slate-200 border-t border-slate-800 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <PublicSetuLogo className="w-8 h-8" />
              <span className="font-display font-bold text-lg text-white">PUBLIC SETU</span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {lang === 'en'
                ? settings?.descriptionEn ||
                  'A digital platform connecting citizens, civic services, authorised organisations and waste-processing facilities.'
                : settings?.descriptionHi ||
                  'नागरिकों, नागरिक सेवाओं, अधिकृत संगठनों और अपशिष्ट-प्रसंस्करण सुविधाओं को जोड़ने वाला एक डिजिटल मंच।'}
            </p>
            <p className="text-xs text-amber-200/90 mt-4 leading-relaxed">
              {lang === 'en'
                ? settings?.footerTextEn ||
                  'PUBLIC SETU is an independent digital coordination platform and is not an official government portal unless formally authorised.'
                : settings?.footerTextHi ||
                  'PUBLIC SETU एक स्वतंत्र डिजिटल समन्वय मंच है और औपचारिक रूप से अधिकृत होने तक कोई आधिकारिक सरकारी पोर्टल नहीं है।'}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">{t.footer.quickLinks}</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/about" className="hover:text-white transition-colors">{t.nav.about}</Link></li>
              <li><Link to="/services" className="hover:text-white transition-colors">{t.nav.services}</Link></li>
              <li><Link to="/how-it-works" className="hover:text-white transition-colors">{t.nav.howItWorks}</Link></li>
              <li><Link to="/awareness" className="hover:text-white transition-colors">{t.nav.awareness}</Link></li>
              <li><Link to="/updates" className="hover:text-white transition-colors">{t.nav.updates}</Link></li>
              <li><Link to="/map" className="hover:text-white transition-colors">{t.nav.map}</Link></li>
              <li><Link to="/partner-with-us" className="hover:text-white transition-colors">{lang === 'en' ? 'Partner With Us' : 'भागीदारी करें'}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">{t.footer.servicesLinks}</h3>
            <ul className="space-y-2 text-sm">
              {serviceLinks.map((svc) => (
                <li key={svc.to}>
                  <Link to={svc.to} className="hover:text-white transition-colors">
                    {svc.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">{t.footer.governanceLinks}</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/contact" className="hover:text-white transition-colors">{t.nav.contact}</Link></li>
              <li><Link to="/faqs" className="hover:text-white transition-colors">{t.nav.faqs}</Link></li>
              <li><Link to="/feedback" className="hover:text-white transition-colors">{lang === 'en' ? 'Suggestions & Feedback' : 'सुझाव व प्रतिक्रिया'}</Link></li>
              <li><Link to="/technical-support" className="hover:text-white transition-colors">{lang === 'en' ? 'Technical Support' : 'तकनीकी सहायता'}</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-white transition-colors">{lang === 'en' ? 'Privacy Policy' : 'गोपनीयता नीति'}</Link></li>
              <li><Link to="/terms" className="hover:text-white transition-colors">{lang === 'en' ? 'Terms & Conditions' : 'नियम एवं शर्तें'}</Link></li>
              <li><Link to="/accessibility" className="hover:text-white transition-colors">{lang === 'en' ? 'Accessibility' : 'सुगम्यता'}</Link></li>
              <li><Link to="/sitemap" className="hover:text-white transition-colors">{lang === 'en' ? 'Sitemap' : 'साइटमैप'}</Link></li>
              <li><Link to="/team" className="text-amber-300 hover:text-amber-200 font-medium transition-colors">{t.nav.teamArea}</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 bg-[#10204A]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-300">
            <span>&copy; {new Date().getFullYear()} {t.footer.copyright}</span>
            <span>{lang === 'en' ? 'Citizen Submissions: No Login Required' : 'नागरिक सबमिशन: कोई लॉगिन आवश्यक नहीं'}</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

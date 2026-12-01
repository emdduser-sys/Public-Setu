import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Droplets,
  FileCheck2,
  Leaf,
  Mail,
  MapPin,
  Megaphone,
  Phone,
  ShieldCheck,
  Sparkles,
  Trash2,
  Waves,
  Clock,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { SERVICE_META } from '../i18n/translations.ts';

export const HomePage: React.FC = () => {
  const { lang, t, settings, announcements, awarenessArticles } = useApp();

  const serviceCards = [
    {
      ...SERVICE_META.waterwatch,
      icon: Droplets,
      descEn: 'Report public pipeline leakages, broken public taps, overflowing tanks, and water wastage.',
      descHi: 'सार्वजनिक पाइपलाइन रिसाव, टूटे सार्वजनिक नल, ओवरफ्लो टंकियाँ और पानी की बर्बादी की रिपोर्ट करें।',
    },
    {
      ...SERVICE_META.wastewatch,
      icon: Trash2,
      descEn: 'Report garbage dumping, overflowing dustbins, plastic waste, and public-area littering.',
      descHi: 'खुले में कचरा डंपिंग, ओवरफ्लो कूड़ेदान, प्लास्टिक कचरा और सार्वजनिक गंदगी की रिपोर्ट करें।',
    },
    {
      ...SERVICE_META.organic_connect,
      icon: Leaf,
      descEn: 'Register suitable vegetable, fruit, food, and garden waste for verified composting or biogas.',
      descHi: 'सत्यापित खाद या बायोगैस प्रसंस्करण के लिए उपयुक्त सब्जी, फल, खाद्य व उद्यान कचरा पंजीकृत करें।',
    },
    {
      ...SERVICE_META.animal_waste_connect,
      icon: Sparkles,
      descEn: 'Register suitable cow dung and animal organic waste for approved bio-energy facilities.',
      descHi: 'अनुमोदित बायो-ऊर्जा व खाद इकाइयों के लिए उपयुक्त गोबर और पशु जैविक अपशिष्ट पंजीकृत करें।',
    },
    {
      ...SERVICE_META.draincare,
      icon: Waves,
      descEn: 'Report blocked drains, sewage overflow, waterlogging, and damaged drainage infrastructure.',
      descHi: 'बंद नालियाँ, सीवेज ओवरफ्लो, जलभराव और क्षतिग्रस्त जल निकासी बुनियादी ढाँचे की रिपोर्ट करें।',
    },
  ];

  const steps =
    lang === 'en'
      ? [
          { num: '01', title: 'Identify Problem or Waste', desc: 'Observe a civic issue or separate suitable organic material.' },
          { num: '02', title: 'Select Dedicated Service', desc: 'Choose from WaterWatch, WasteWatch, OrganicConnect, AnimalWaste Connect, or DrainCare.' },
          { num: '03', title: 'Submit Details & Files', desc: 'Enter location, description, and optional JPG/PNG/PDF proof without logging in.' },
          { num: '04', title: 'Receive Acknowledgement', desc: 'Get a non-predictable reference number and downloadable PDF receipt.' },
          { num: '05', title: 'Authorised Team Review', desc: 'Our team verifies, routes, or assigns approved partners and records genuine resolution.' },
        ]
      : [
          { num: '01', title: 'समस्या या अपशिष्ट पहचानें', desc: 'नागरिक समस्या देखें या उपयुक्त जैविक अपशिष्ट को अलग करें।' },
          { num: '02', title: 'समर्पित सेवा चुनें', desc: 'WaterWatch, WasteWatch, OrganicConnect, AnimalWaste Connect या DrainCare चुनें।' },
          { num: '03', title: 'विवरण व दस्तावेज़ दर्ज करें', desc: 'बिना लॉगिन के स्थान, विवरण और फोटो या PDF अपलोड करें।' },
          { num: '04', title: 'पावती प्राप्त करें', desc: 'विशिष्ट संदर्भ संख्या और डाउनलोड करने योग्य PDF रसीद प्राप्त करें।' },
          { num: '05', title: 'अधिकृत टीम समीक्षा', desc: 'टीम सत्यापन कर संबंधित इकाई या प्रसंस्करण भागीदार से समन्वय करती है।' },
        ];

  const whyItems =
    lang === 'en'
      ? [
          'Easy complaint submission with guided problem categories',
          'No citizen login or account registration required',
          'Strict citizen privacy — private records never exposed publicly',
          'Five independent service desks with clear routing',
          'Verified photograph and PDF document upload support',
          'Responsible organic & animal waste-to-resource connections',
          'Role-based team administration with full audit history',
        ]
      : [
          'सरल श्रेणियों के साथ आसान शिकायत दर्ज करने की प्रक्रिया',
          'नागरिकों के लिए कोई लॉगिन या पंजीकरण अनिवार्य नहीं',
          'कठोर नागरिक गोपनीयता — निजी रिकॉर्ड सार्वजनिक नहीं किए जाते',
          'स्पष्ट कार्यप्रणाली के साथ पाँच स्वतंत्र सेवा डेस्क',
          'फोटो (JPG/PNG) और PDF दस्तावेज़ अपलोड की सुविधा',
          'जैविक व पशु अपशिष्ट से संसाधन निर्माण के लिए भागीदार जुड़ाव',
          'संपूर्ण ऑडिट लॉग के साथ भूमिका-आधारित टीम प्रबंधन',
        ];

  return (
    <div>
      {/* 5.1 Hero Banner */}
      <section className="bg-gradient-to-br from-[#172C62] via-[#274396] to-[#3454BD] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-300 mb-3">
              PUBLIC SETU &mdash; {t.tagline}
            </p>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl leading-tight text-balance">
              {t.hero.headline}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-blue-100 leading-relaxed max-w-2xl">
              {t.hero.subhead}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/services"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors whitespace-nowrap shrink-0"
              >
                <span>{t.hero.ctaComplaint}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/services"
                className="inline-flex items-center px-5 py-3 rounded-md bg-white/15 hover:bg-white/25 text-white font-semibold text-sm border border-white/25 transition-colors whitespace-nowrap shrink-0"
              >
                {t.hero.ctaServices}
              </Link>
              <Link
                to="/how-it-works"
                className="inline-flex items-center px-5 py-3 rounded-md bg-transparent hover:bg-white/10 text-white font-semibold text-sm border border-white/30 transition-colors whitespace-nowrap shrink-0"
              >
                {t.hero.ctaHowItWorks}
              </Link>
            </div>

            <div className="mt-6 flex items-center gap-2 text-xs text-blue-100/95">
              <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
              <span>{t.hero.noLoginNotice}</span>
            </div>
          </div>

          <div className="lg:col-span-5 flex">
            <div className="w-full rounded-xl overflow-hidden border border-white/20 bg-slate-900/30 shadow-lg flex flex-col">
              <img
                src="/src/assets/images/hero_civic_bridge_1796136223696.jpg"
                alt="PUBLIC SETU civic bridge connecting sustainable communities"
                referrerPolicy="no-referrer"
                className="w-full h-64 lg:h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 5.2 About PUBLIC SETU preview */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8">
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#172C62]">
              {t.home.aboutTitle}
            </h2>
            <p className="mt-3 text-slate-700 leading-relaxed max-w-3xl">
              {t.home.aboutIntro}
            </p>
          </div>
          <div className="lg:col-span-4 flex lg:justify-end">
            <Link
              to="/about"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md border border-[#710044] text-[#710044] hover:bg-[#710044] hover:text-white font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
            >
              <span>{t.home.readMore}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5.3 Our Five Services */}
      <section className="py-14 bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-8">
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#172C62]">
              {t.home.servicesTitle}
            </h2>
            <p className="mt-2 text-slate-600">{t.home.servicesSub}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {serviceCards.map((svc) => {
              const Icon = svc.icon;
              return (
                <div
                  key={svc.key}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-slate-300 transition-colors"
                >
                  <div>
                    <div
                      className="w-11 h-11 rounded-lg flex items-center justify-center text-white mb-4"
                      style={{ backgroundColor: svc.color }}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-display font-bold text-xl text-slate-900">
                      {lang === 'en' ? svc.titleEn : svc.titleHi}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {lang === 'en' ? svc.descEn : svc.descHi}
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-slate-100">
                    <Link
                      to={svc.slug}
                      className="inline-flex items-center gap-2 text-sm font-semibold hover:underline"
                      style={{ color: svc.color }}
                    >
                      <span>{t.home.exploreService}</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              );
            })}

            {/* Visual Showcase Tile */}
            <div className="bg-[#172C62] text-white rounded-xl overflow-hidden flex flex-col justify-between border border-slate-800">
              <img
                src="/src/assets/images/service_organic_circular_1796136224705.jpg"
                alt="Circular organic waste composting and biogas facility"
                referrerPolicy="no-referrer"
                className="w-full h-40 object-cover"
              />
              <div className="p-6">
                <h3 className="font-display font-bold text-lg">
                  {lang === 'en' ? 'Verified Partner Network' : 'सत्यापित भागीदार नेटवर्क'}
                </h3>
                <p className="mt-1.5 text-sm text-blue-100 leading-relaxed">
                  {lang === 'en'
                    ? 'Explore approved processing facilities and submit partnership enquiries.'
                    : 'अधिकृत प्रसंस्करण इकाइयों का मानचित्र देखें या साझेदारी आवेदन भेजें।'}
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link
                    to="/map"
                    className="text-xs font-semibold px-3 py-1.5 rounded bg-white text-[#172C62] hover:bg-blue-50"
                  >
                    {t.nav.map}
                  </Link>
                  <Link
                    to="/partner-with-us"
                    className="text-xs font-semibold px-3 py-1.5 rounded border border-white/40 text-white hover:bg-white/10"
                  >
                    {lang === 'en' ? 'Partner With Us' : 'भागीदारी करें'}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5.4 How It Works Preview */}
      <section className="py-14 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#172C62]">
                {t.home.howTitle}
              </h2>
              <p className="mt-1.5 text-slate-600">{t.home.howSub}</p>
            </div>
            <Link
              to="/how-it-works"
              className="text-sm font-semibold text-[#710044] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>{lang === 'en' ? 'Detailed Workflow' : 'विस्तृत प्रक्रिया'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {steps.map((step) => (
              <div key={step.num} className="p-5 rounded-lg border border-slate-200 bg-slate-50/70">
                <div className="font-mono-tabular text-xs font-bold text-[#710044] mb-2">{step.num}</div>
                <h3 className="font-display font-bold text-base text-slate-900">{step.title}</h3>
                <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5.5 Why Choose PUBLIC SETU + 5.6 Latest Announcements */}
      <section className="py-14 bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Why Choose */}
          <div className="lg:col-span-6">
            <h2 className="font-display font-bold text-2xl text-[#172C62] mb-5">
              {t.home.whyTitle}
            </h2>
            <ul className="space-y-3 bg-white border border-slate-200 rounded-xl p-6">
              {whyItems.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm text-slate-700">
                  <CheckCircle2 className="w-4 h-4 text-[#0F766E] mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Latest Announcements */}
          <div className="lg:col-span-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display font-bold text-2xl text-[#172C62] flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-[#710044]" aria-hidden="true" />
                <span>{t.home.updatesTitle}</span>
              </h2>
              <Link to="/updates" className="text-sm font-semibold text-[#710044] hover:underline">
                {t.home.viewAllUpdates}
              </Link>
            </div>

            <div className="space-y-4">
              {announcements.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
                  {lang === 'en'
                    ? 'No public announcements published at this time.'
                    : 'वर्तमान में कोई सार्वजनिक घोषणा प्रकाशित नहीं है।'}
                </div>
              ) : (
                announcements.slice(0, 3).map((ann) => (
                  <article key={ann.id} className="bg-white border border-slate-200 rounded-xl p-5">
                    <div className="text-xs text-slate-500 mb-1.5">
                      <span>{ann.category.replace('_', ' ')}</span>
                      {ann.publishedAt && (
                        <>
                          <span aria-hidden="true"> &middot; </span>
                          <span className="tabular-nums">
                            {new Date(ann.publishedAt).toLocaleDateString()}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display font-bold text-base text-slate-900">
                      {lang === 'en' ? ann.titleEn : ann.titleHi}
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                      {lang === 'en' ? ann.summaryEn : ann.summaryHi}
                    </p>
                  </article>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 5.7 Environmental Awareness Preview */}
      <section className="py-14 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch mb-8">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#16A34A] mb-2">
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>{t.nav.awareness}</span>
              </div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#172C62]">
                {t.home.awarenessTitle}
              </h2>
              <p className="mt-2 text-slate-600 leading-relaxed">
                {lang === 'en'
                  ? 'Practical guides on water conservation, source waste segregation, composting, biogas recovery, plastic reduction, and community drainage care.'
                  : 'जल संरक्षण, कचरा पृथक्करण, कम्पोस्टिंग, बायोगैस, प्लास्टिक न्यूनीकरण और सामुदायिक स्वच्छता पर व्यावहारिक मार्गदर्शन।'}
              </p>
              <div className="mt-5">
                <Link
                  to="/awareness"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold transition-colors"
                >
                  <span>{t.home.viewAwareness}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5">
              <img
                src="/src/assets/images/awareness_clean_community_1796136225599.jpg"
                alt="Clean community park with segregated waste stations"
                referrerPolicy="no-referrer"
                className="w-full h-56 lg:h-full object-cover rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {awarenessArticles.slice(0, 4).map((art) => (
              <Link
                key={art.id}
                to={`/awareness#${art.slug}`}
                className="p-4 rounded-lg border border-slate-200 hover:border-slate-300 bg-slate-50/70 transition-colors"
              >
                <div className="text-xs font-semibold text-[#0F766E] mb-1">{art.topic}</div>
                <h3 className="font-display font-semibold text-sm text-slate-900">
                  {lang === 'en' ? art.titleEn : art.titleHi}
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">
                  {lang === 'en' ? art.summaryEn : art.summaryHi}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5.8 Project Contact Section */}
      <section className="py-12 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div>
            <h2 className="font-display font-bold text-2xl text-[#172C62]">{t.home.contactTitle}</h2>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-sm text-slate-700">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#710044] shrink-0" aria-hidden="true" />
                <span>{settings?.projectEmail || 'contact@publicsetu.org.example'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#710044] shrink-0" aria-hidden="true" />
                <span>{settings?.projectPhone || '+91-11-2300-0000 (Configuration Pending)'}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#710044] shrink-0" aria-hidden="true" />
                <span>{settings?.officeAddress || 'PUBLIC SETU Civic Coordination Desk'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#710044] shrink-0" aria-hidden="true" />
                <span>
                  {lang === 'en'
                    ? settings?.workingHoursEn || 'Monday – Saturday, 09:30 AM – 06:00 PM IST'
                    : settings?.workingHoursHi || 'सोमवार – शनिवार, सुबह 09:30 – शाम 06:00 बजे'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/contact"
              className="px-4 py-2.5 rounded-md bg-[#710044] hover:bg-[#50002F] text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              {t.nav.contact}
            </Link>
            <Link
              to="/feedback"
              className="px-4 py-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-sm font-semibold transition-colors whitespace-nowrap"
            >
              {lang === 'en' ? 'Suggestions & Feedback' : 'सुझाव व प्रतिक्रिया'}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

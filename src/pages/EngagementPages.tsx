import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ChevronDown, Clock, Loader2, Mail, MapPin, Phone, Star } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

// ---------------------------------------------------------------------------
// 1. CONTACT US PAGE
// ---------------------------------------------------------------------------

export const ContactPage: React.FC = () => {
  const { lang, settings } = useApp();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [hp, setHp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneAt, setDoneAt] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      const resp = await fetch('/api/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, subject, message, _website_hp: hp }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error || 'Failed to send message.');
      } else {
        setDoneAt(data.submittedAt);
        setFullName('');
        setEmail('');
        setSubject('');
        setMessage('');
      }
    } catch {
      setError('Network error while sending your message.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
      <div className="lg:col-span-5 space-y-6">
        <h1 className="font-display font-extrabold text-3xl text-[#172C62]">
          {lang === 'en' ? 'Contact PUBLIC SETU' : 'PUBLIC SETU से संपर्क करें'}
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          {lang === 'en'
            ? 'Reach out to our coordination team for platform enquiries, institutional collaboration, or non-complaint queries.'
            : 'मंच से जुड़े प्रश्नों, संस्थागत सहयोग या सामान्य पूछताछ के लिए हमारी समन्वय टीम से संपर्क करें।'}
        </p>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-sm">
          <div className="flex items-start gap-3">
            <Mail className="w-4 h-4 text-[#710044] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold text-slate-900">{lang === 'en' ? 'Project Email' : 'परियोजना ईमेल'}</div>
              <div className="text-slate-600">{settings?.projectEmail || 'contact@publicsetu.org.example'}</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone className="w-4 h-4 text-[#710044] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold text-slate-900">{lang === 'en' ? 'Phone Desk' : 'फोन डेस्क'}</div>
              <div className="text-slate-600">{settings?.projectPhone || '+91-11-2300-0000 (Configuration Pending)'}</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="w-4 h-4 text-[#710044] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold text-slate-900">{lang === 'en' ? 'Office Address' : 'कार्यालय पता'}</div>
              <div className="text-slate-600">{settings?.officeAddress || 'PUBLIC SETU Civic Coordination Desk'}</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Clock className="w-4 h-4 text-[#710044] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold text-slate-900">{lang === 'en' ? 'Working Hours' : 'कार्य समय'}</div>
              <div className="text-slate-600">
                {lang === 'en'
                  ? settings?.workingHoursEn || 'Monday – Saturday, 09:30 AM – 06:00 PM IST'
                  : settings?.workingHoursHi || 'सोमवार – शनिवार, सुबह 09:30 – शाम 06:00 बजे'}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <h2 className="font-display font-bold text-xl text-[#172C62] mb-5">
            {lang === 'en' ? 'Send a Direct Message' : 'संदेश भेजें'}
          </h2>
          {doneAt && (
            <div className="mb-5 p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'en'
                  ? `Your message has been saved securely (${new Date(doneAt).toLocaleString()}). Only authorised team members can view it.`
                  : `आपका संदेश सुरक्षित रूप से सहेजा गया (${new Date(doneAt).toLocaleString()})।`}
              </span>
            </div>
          )}
          {error && (
            <div className="mb-5 p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-sm" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <input type="text" className="hidden" value={hp} onChange={(e) => setHp(e.target.value)} tabIndex={-1} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  {lang === 'en' ? 'Full Name' : 'पूरा नाम'} *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                  {lang === 'en' ? 'Email Address' : 'ईमेल पता'} *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                {lang === 'en' ? 'Subject' : 'विषय'} *
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">
                {lang === 'en' ? 'Message' : 'संदेश'} *
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#710044] hover:bg-[#50002F] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{lang === 'en' ? 'Send Message' : 'संदेश भेजें'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 2. FAQS PAGE
// ---------------------------------------------------------------------------

export const FaqsPage: React.FC = () => {
  const { lang } = useApp();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const faqs =
    lang === 'en'
      ? [
          {
            q: 'Do citizens need to register or log in to submit a complaint?',
            a: 'No. Ordinary citizens never need an account, username, password, or social login. Open any of the five service pages and submit directly.',
          },
          {
            q: 'How do I submit a complaint or register organic waste?',
            a: 'Select the relevant service (WaterWatch, WasteWatch, OrganicConnect, AnimalWaste Connect, or DrainCare), choose the classification, enter location details, attach optional JPG/PNG/PDF proof, and click Submit.',
          },
          {
            q: 'What file types and sizes are supported?',
            a: 'Genuine JPG, JPEG, PNG photographs and PDF documents are supported. The server verifies actual file signatures (magic bytes) and enforces configurable size limits set by administrators.',
          },
          {
            q: 'Can other visitors see my complaint, photos, or phone number?',
            a: 'Never. PUBLIC SETU enforces strict citizen privacy. There is no public complaint list or public complaint tracking lookup. Only authenticated team members can view private submissions and signed attachments.',
          },
          {
            q: 'How does the authorised team review submissions?',
            a: 'Team members review incoming submissions in the private Team Area, verify details, assign the appropriate desk or department, record internal notes, and update status history honestly.',
          },
          {
            q: 'How does waste registration work on OrganicConnect & AnimalWaste Connect?',
            a: 'After you submit approximate quantity, waste type, and location, waste managers verify suitability before assigning an authorised composting or biogas processing partner and scheduling collection.',
          },
          {
            q: 'When is a complaint marked as Solved?',
            a: 'Complaints are never automatically closed. A complaint is marked Solved only after an authorised team member records verified resolution details, resolution date, and confirms closure.',
          },
          {
            q: 'Is PUBLIC SETU connected directly to official municipal government APIs?',
            a: 'PUBLIC SETU is an independent civic coordination platform. External government department integrations remain clearly labelled as pending until formally authorised by the respective department.',
          },
        ]
      : [
          {
            q: 'क्या शिकायत दर्ज करने के लिए नागरिकों को लॉगिन या पंजीकरण करना होगा?',
            a: 'नहीं। नागरिकों को किसी खाते, पासवर्ड या लॉगिन की आवश्यकता नहीं है। आप सीधे पांच में से किसी भी सेवा पृष्ठ पर जाकर रिपोर्ट दर्ज कर सकते हैं।',
          },
          {
            q: 'मैं शिकायत या जैविक अपशिष्ट कैसे दर्ज करूँ?',
            a: 'उपयुक्त सेवा चुनें, श्रेणी और विवरण भरें, स्थान और वैकल्पिक फोटो/PDF संलग्न करें और सबमिट करें।',
          },
          {
            q: 'कौन-कौन सी फाइलें और आकार समर्थित हैं?',
            a: 'सत्यापित JPG, JPEG, PNG फोटो और PDF दस्तावेज़ समर्थित हैं। सर्वर वास्तविक फाइल सिग्नेचर की जांच करता है।',
          },
          {
            q: 'क्या अन्य लोग मेरी शिकायत, फोटो या संपर्क नंबर देख सकते हैं?',
            a: 'बिल्कुल नहीं। कोई सार्वजनिक शिकायत सूची नहीं है। केवल अधिकृत टीम सदस्य ही निजी सबमिशन और दस्तावेज़ देख सकते हैं।',
          },
          {
            q: 'अधिकृत टीम सबमिशन की समीक्षा कैसे करती है?',
            a: 'टीम सदस्य निजी डैशबोर्ड में विवरण की जांच करते हैं, विभाग या प्रसंस्करण भागीदार नियुक्त करते हैं और वास्तविक प्रगति दर्ज करते हैं।',
          },
          {
            q: 'OrganicConnect और AnimalWaste Connect पर अपशिष्ट पंजीकरण कैसे काम करता है?',
            a: 'सबमिशन के बाद अपशिष्ट प्रबंधक सामग्री की उपयुक्तता सत्यापित करते हैं, अधिकृत कम्पोस्टिंग या बायोगैस भागीदार नियुक्त करते हैं और संग्रह का समय तय करते हैं।',
          },
          {
            q: 'शिकायत को कब समाधान पूर्ण (Solved) माना जाता है?',
            a: 'कोई भी शिकायत स्वतः बंद नहीं होती। सत्यापित समाधान विवरण और तिथि दर्ज करने के बाद ही इसे समाधान पूर्ण चिह्नित किया जाता है।',
          },
          {
            q: 'क्या PUBLIC SETU सरकारी विभाग के API से सीधे जुड़ा है?',
            a: 'PUBLIC SETU एक स्वतंत्र मंच है। जब तक औपचारिक अनुमति नहीं मिलती, बाहरी विभागीय एकीकरण को लंबित के रूप में चिह्नित किया जाता है।',
          },
        ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-display font-extrabold text-3xl text-[#172C62]">
        {lang === 'en' ? 'Frequently Asked Questions' : 'सामान्यतः पूछे जाने वाले प्रश्न (FAQs)'}
      </h1>
      <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
        {faqs.map((item, idx) => (
          <div key={idx}>
            <button
              type="button"
              onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
              className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 cursor-pointer"
              aria-expanded={openIdx === idx}
            >
              <span className="font-display font-semibold text-base text-slate-900">{item.q}</span>
              <ChevronDown
                className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${openIdx === idx ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            {openIdx === idx && (
              <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed">{item.a}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. SUGGESTIONS & FEEDBACK PAGE
// ---------------------------------------------------------------------------

export const FeedbackPage: React.FC = () => {
  const { lang } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('Portal Usability');
  const [message, setMessage] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [hp, setHp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      const resp = await fetch('/api/public/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, category, message, rating, _website_hp: hp }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error || 'Unable to submit feedback.');
      } else {
        setSubmitted(true);
        setMessage('');
      }
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-3xl text-[#172C62]">
          {lang === 'en' ? 'Suggestions & Feedback' : 'सुझाव एवं प्रतिक्रिया'}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {lang === 'en'
            ? 'Share suggestions to improve PUBLIC SETU. Feedback is stored separately from civic complaints.'
            : 'PUBLIC SETU को बेहतर बनाने के लिए अपने सुझाव साझा करें। प्रतिक्रिया शिकायतों से अलग सहेजी जाती है।'}
        </p>
      </div>

      {submitted && (
        <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
          <span>
            {lang === 'en'
              ? 'Thank you! Your feedback has been recorded for team review.'
              : 'धन्यवाद! आपकी प्रतिक्रिया टीम समीक्षा के लिए दर्ज कर ली गई है।'}
          </span>
        </div>
      )}
      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-sm">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
        <input type="text" className="hidden" value={hp} onChange={(e) => setHp(e.target.value)} tabIndex={-1} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              {lang === 'en' ? 'Name (Optional)' : 'नाम (वैकल्पिक)'}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              {lang === 'en' ? 'Email (Optional)' : 'ईमेल (वैकल्पिक)'}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              {lang === 'en' ? 'Feedback Category' : 'श्रेणी'} *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
            >
              <option value="Portal Usability">Portal Usability</option>
              <option value="Service Improvements">Service Improvements</option>
              <option value="Awareness Content">Awareness Content</option>
              <option value="Language & Accessibility">Language & Accessibility</option>
              <option value="General Suggestion">General Suggestion</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              {lang === 'en' ? 'Experience Rating (Optional)' : 'अनुभव रेटिंग (वैकल्पिक)'}
            </label>
            <div className="flex items-center gap-2 py-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className={`p-1.5 rounded cursor-pointer ${rating >= n ? 'text-amber-500' : 'text-slate-300'}`}
                  aria-label={`Rate ${n} out of 5`}
                >
                  <Star className="w-5 h-5 fill-current" />
                </button>
              ))}
            </div>
          </div>
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">
            {lang === 'en' ? 'Your Suggestion / Feedback' : 'आपका सुझाव / प्रतिक्रिया'} *
          </label>
          <textarea
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-md bg-[#172C62] hover:bg-[#10204A] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
        >
          {loading ? '...' : lang === 'en' ? 'Submit Feedback' : 'प्रतिक्रिया भेजें'}
        </button>
      </form>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 4. PARTNER WITH US PAGE
// ---------------------------------------------------------------------------

export const PartnerWithUsPage: React.FC = () => {
  const { lang } = useApp();
  const [organisationName, setOrganisationName] = useState('');
  const [organisationType, setOrganisationType] = useState('composting_unit');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [servicesOffered, setServicesOffered] = useState('');
  const [message, setMessage] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [hp, setHp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('organisationName', organisationName);
      fd.append('organisationType', organisationType);
      fd.append('contactPerson', contactPerson);
      fd.append('email', email);
      fd.append('phone', phone);
      fd.append('address', address);
      fd.append('servicesOffered', servicesOffered);
      fd.append('message', message);
      fd.append('_website_hp', hp);
      if (docFile) fd.append('document', docFile);

      const resp = await fetch('/api/public/partner-applications', { method: 'POST', body: fd });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error || 'Failed to submit partner enquiry.');
      } else {
        setSubmitted(true);
        setOrganisationName('');
        setContactPerson('');
        setEmail('');
        setPhone('');
        setAddress('');
        setServicesOffered('');
        setMessage('');
        setDocFile(null);
      }
    } catch {
      setError('Network error submitting application.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-3xl text-[#172C62]">
          {lang === 'en' ? 'Partner With PUBLIC SETU' : 'PUBLIC SETU के साथ भागीदारी करें'}
        </h1>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          {lang === 'en'
            ? 'Composting units, biogas plants, gaushalas, NGOs, and civic recycling organisations can submit a partnership enquiry. All applications undergo manual verification by the PUBLIC SETU team before approval.'
            : 'कम्पोस्टिंग इकाइयाँ, बायोगैस संयंत्र, गौशालाएं, एनजीओ और रीसाइक्लिंग संगठन साझेदारी आवेदन भेज सकते हैं। अनुमोदन से पहले टीम द्वारा सत्यापन अनिवार्य है।'}
        </p>
      </div>

      {submitted && (
        <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
          {lang === 'en'
            ? 'Partnership enquiry received. Our team will review your credentials before listing or assigning your organisation.'
            : 'साझेदारी आवेदन प्राप्त हो गया है। अनुमोदन से पहले हमारी टीम आपके विवरण का सत्यापन करेगी।'}
        </div>
      )}
      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-sm">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
        <input type="text" className="hidden" value={hp} onChange={(e) => setHp(e.target.value)} tabIndex={-1} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              {lang === 'en' ? 'Organisation Name' : 'संगठन का नाम'} *
            </label>
            <input
              type="text"
              required
              value={organisationName}
              onChange={(e) => setOrganisationName(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              {lang === 'en' ? 'Organisation Type' : 'संगठन का प्रकार'} *
            </label>
            <select
              value={organisationType}
              onChange={(e) => setOrganisationType(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
            >
              <option value="composting_unit">Composting Unit</option>
              <option value="biogas_plant">Biogas Plant</option>
              <option value="goshala">Goshala / Dairy Cooperative</option>
              <option value="ngo">Civic / Environmental NGO</option>
              <option value="civic_recycler">Authorised Recycler</option>
              <option value="other">Other Authorised Facility</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              {lang === 'en' ? 'Contact Person' : 'संपर्क व्यक्ति'} *
            </label>
            <input
              type="text"
              required
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              {lang === 'en' ? 'Official Email' : 'आधिकारिक ईमेल'} *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              {lang === 'en' ? 'Phone Number' : 'फोन नंबर'} *
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">
              {lang === 'en' ? 'Services Offered' : 'प्रदान की जाने वाली सेवाएँ'} *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Organic composting, Biogas intake"
              value={servicesOffered}
              onChange={(e) => setServicesOffered(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">
            {lang === 'en' ? 'Facility Address & City' : 'सुविधा का पता एवं शहर'} *
          </label>
          <input
            type="text"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">
            {lang === 'en' ? 'Capacity & Partnership Proposal' : 'क्षमता और साझेदारी प्रस्ताव'} *
          </label>
          <textarea
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">
            {lang === 'en' ? 'Supporting Registration / Accreditation Document (Optional PDF/JPG/PNG)' : 'सहायक पंजीकरण दस्तावेज़ (वैकल्पिक PDF/JPG/PNG)'}
          </label>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => setDocFile(e.target.files?.[0] || null)}
            className="text-sm text-slate-700"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-md bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
        >
          {loading ? '...' : lang === 'en' ? 'Submit Partnership Enquiry' : 'आवेदन भेजें'}
        </button>
      </form>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 5. TECHNICAL SUPPORT PAGE
// ---------------------------------------------------------------------------

export const TechnicalSupportPage: React.FC = () => {
  const { lang } = useApp();
  const [reporterName, setReporterName] = useState('');
  const [reporterEmail, setReporterEmail] = useState('');
  const [pageUrl, setPageUrl] = useState(window.location.href);
  const [issueCategory, setIssueCategory] = useState('Form / Upload Issue');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [ticketNo, setTicketNo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const resp = await fetch('/api/public/technical-support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reporterName,
          reporterEmail,
          pageUrl,
          issueCategory,
          description,
          browserInfo: navigator.userAgent,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) setError(data.error || 'Failed to submit technical report.');
      else {
        setTicketNo(data.ticketNumber);
        setDescription('');
      }
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-display font-extrabold text-3xl text-[#172C62]">
        {lang === 'en' ? 'Technical Support' : 'तकनीकी सहायता'}
      </h1>
      <p className="text-sm text-slate-600">
        {lang === 'en'
          ? 'Report website errors, accessibility difficulties, or broken functionality directly to our engineering team.'
          : 'वेबसाइट त्रुटियों, सुगम्यता समस्याओं या तकनीकी खराबी की सूचना सीधे हमारी टीम को दें।'}
      </p>

      {ticketNo && (
        <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
          Technical ticket logged: <strong className="font-mono-tabular">{ticketNo}</strong>
        </div>
      )}
      {error && <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-sm">{error}</div>}

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">Name (Optional)</label>
            <input type="text" value={reporterName} onChange={(e) => setReporterName(e.target.value)} className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">Email (Optional)</label>
            <input type="email" value={reporterEmail} onChange={(e) => setReporterEmail(e.target.value)} className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">Issue Category *</label>
            <select value={issueCategory} onChange={(e) => setIssueCategory(e.target.value)} className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm bg-white">
              <option value="Form / Upload Issue">Form / Upload Issue</option>
              <option value="Display / Layout Bug">Display / Layout Bug</option>
              <option value="Language / Translation">Language / Translation</option>
              <option value="Accessibility Barrier">Accessibility Barrier</option>
              <option value="Other Technical Error">Other Technical Error</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">Page URL</label>
            <input type="text" value={pageUrl} onChange={(e) => setPageUrl(e.target.value)} className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">Error Description *</label>
          <textarea rows={4} required value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm" />
        </div>
        <button type="submit" disabled={loading} className="px-5 py-2.5 rounded-md bg-[#710044] hover:bg-[#50002F] text-white text-sm font-semibold cursor-pointer">
          {loading ? '...' : 'Report Technical Issue'}
        </button>
      </form>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 6. PRIVACY, TERMS, ACCESSIBILITY & SITEMAP PAGES
// ---------------------------------------------------------------------------

export const PrivacyPolicyPage: React.FC = () => {
  const { lang } = useApp();
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6 bg-white my-8 border border-slate-200 rounded-xl p-6 sm:p-10">
      <h1 className="font-display font-extrabold text-3xl text-[#172C62]">
        {lang === 'en' ? 'Privacy Policy & Data Protection' : 'गोपनीयता नीति एवं डेटा सुरक्षा'}
      </h1>
      <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
        <p><strong>1. Information Collected:</strong> PUBLIC SETU collects civic problem descriptions, waste registration details, address/locality data, optional GPS coordinates, supporting JPG/JPEG/PNG/PDF attachments, and optional citizen contact details (name, phone, email) solely when volunteered.</p>
        <p><strong>2. Purpose of Collection:</strong> Submitted data is used strictly for reviewing civic issues, coordinating with internal desks or authorised external departments, and connecting suitable biodegradable waste with verified processing partners.</p>
        <p><strong>3. Protection of Attachments:</strong> Uploaded photographs and PDFs are validated by binary file signature on the server, stored in a private server directory outside public web roots, and accessible only via short-lived signed download URLs issued to authenticated team members.</p>
        <p><strong>4. Access Control:</strong> Public visitors cannot browse submitted complaints, waste requests, attachments, or citizen contact fields. Access is restricted by server-side role-based access control.</p>
        <p><strong>5. Retention & Deletion Policy:</strong> Citizen contact details and attachments are retained only as long as operationally required for verification and audit integrity. Citizens may request review or deletion of optional personal information via the Contact Us page citing their acknowledgement number.</p>
      </div>
    </div>
  );
};

export const TermsPage: React.FC = () => {
  const { lang } = useApp();
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6 bg-white my-8 border border-slate-200 rounded-xl p-6 sm:p-10">
      <h1 className="font-display font-extrabold text-3xl text-[#172C62]">
        {lang === 'en' ? 'Terms and Conditions' : 'नियम एवं शर्तें'}
      </h1>
      <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
        <p><strong>1. Acceptable Use:</strong> Citizens and organisations must submit truthful, relevant civic observations and suitable organic waste registrations.</p>
        <p><strong>2. False or Abusive Submissions:</strong> Deliberately fabricated, defamatory, malicious, or hazardous file submissions are prohibited and may be rejected or blocked via rate-limiting controls.</p>
        <p><strong>3. Service & Emergency Limitations:</strong> PUBLIC SETU is not an emergency-response hotline. Urgent life-safety, electrical, fire, or public-health emergencies must be reported directly to statutory emergency authorities.</p>
        <p><strong>4. External Department Limitations:</strong> PUBLIC SETU is an independent coordination network and is not an official government portal unless formally authorised. Official action by external municipal departments depends on their independent jurisdiction and cooperation.</p>
        <p><strong>5. Waste-Processing Limitations:</strong> Waste collection and processing occur only after manual team suitability verification and acceptance by an authorised processing partner.</p>
      </div>
    </div>
  );
};

export const AccessibilityPage: React.FC = () => {
  const { lang } = useApp();
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6 bg-white my-8 border border-slate-200 rounded-xl p-6 sm:p-10">
      <h1 className="font-display font-extrabold text-3xl text-[#172C62]">
        {lang === 'en' ? 'Accessibility Statement' : 'सुगम्यता वक्तव्य'}
      </h1>
      <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
        <p>PUBLIC SETU is designed to be accessible across desktop, tablet, and mobile viewports with WCAG AA colour contrast, clear typography in English and Hindi (Devanagari), semantic landmarks, labelled form controls, and full keyboard focus visibility.</p>
        <p>If you encounter any accessibility barrier, please submit details on our <Link to="/technical-support" className="text-[#710044] font-semibold underline">Technical Support</Link> page.</p>
      </div>
    </div>
  );
};

export const SitemapPage: React.FC = () => {
  const { lang } = useApp();
  const sections = [
    {
      title: lang === 'en' ? 'Public Information' : 'सार्वजनिक जानकारी',
      links: [
        { to: '/', label: 'Home' },
        { to: '/about', label: 'About Us' },
        { to: '/how-it-works', label: 'How It Works' },
        { to: '/awareness', label: 'Environmental Awareness Centre' },
        { to: '/updates', label: 'Latest Updates & Announcements' },
        { to: '/map', label: 'Verified Facility Map' },
        { to: '/faqs', label: 'FAQs' },
      ],
    },
    {
      title: lang === 'en' ? 'Five Citizen Services' : 'पाँच नागरिक सेवाएँ',
      links: [
        { to: '/services', label: 'All Services Directory' },
        { to: '/services/waterwatch', label: 'WaterWatch' },
        { to: '/services/wastewatch', label: 'WasteWatch' },
        { to: '/services/organic-connect', label: 'OrganicConnect' },
        { to: '/services/animal-waste-connect', label: 'AnimalWaste Connect' },
        { to: '/services/draincare', label: 'DrainCare' },
      ],
    },
    {
      title: lang === 'en' ? 'Engagement, Legal & Team' : 'संपर्क, नीतियाँ एवं टीम',
      links: [
        { to: '/contact', label: 'Contact Us' },
        { to: '/feedback', label: 'Suggestions & Feedback' },
        { to: '/partner-with-us', label: 'Partner With Us' },
        { to: '/technical-support', label: 'Technical Support' },
        { to: '/privacy-policy', label: 'Privacy Policy' },
        { to: '/terms', label: 'Terms and Conditions' },
        { to: '/accessibility', label: 'Accessibility' },
        { to: '/team', label: 'Private Team Area (Login Required)' },
      ],
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <h1 className="font-display font-extrabold text-3xl text-[#172C62]">
        {lang === 'en' ? 'PUBLIC SETU Sitemap' : 'PUBLIC SETU साइटमैप'}
      </h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {sections.map((sec) => (
          <div key={sec.title} className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display font-bold text-lg text-[#710044] mb-4">{sec.title}</h2>
            <ul className="space-y-2.5 text-sm">
              {sec.links.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="text-[#172C62] hover:underline font-medium">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};

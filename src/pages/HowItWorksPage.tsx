import React from 'react';
import { Link } from 'react-router-dom';
import { Info } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

export const HowItWorksPage: React.FC = () => {
  const { lang } = useApp();

  const civicSteps =
    lang === 'en'
      ? [
          'Identify a civic problem (water leakage, solid waste accumulation, or drainage block).',
          'Select the correct dedicated service desk (WaterWatch, WasteWatch, or DrainCare).',
          'Submit location details and a clear problem description without logging in.',
          'Upload supporting JPG, PNG, or PDF documents to assist verification.',
          'Receive a unique, non-predictable submission acknowledgement and PDF receipt.',
          'The authorised PUBLIC SETU team reviews the private submission.',
          'The team verifies details and identifies the relevant internal desk or external organisation.',
          'The team records genuine progress updates in the private status log.',
          'The team records verified resolution details, date, and optional proof.',
          'The complaint is marked Solved only after explicit verification and confirmation.',
        ]
      : [
          'नागरिक समस्या की पहचान करें (जल रिसाव, ठोस कचरा या नाली अवरोध)।',
          'सही सेवा डेस्क चुनें (WaterWatch, WasteWatch, या DrainCare)।',
          'बिना लॉगिन के स्थान और समस्या का स्पष्ट विवरण दर्ज करें।',
          'सत्यापन में सहायता के लिए JPG, PNG या PDF दस्तावेज़ अपलोड करें।',
          'विशिष्ट पावती संख्या और डाउनलोड करने योग्य PDF रसीद प्राप्त करें।',
          'अधिकृत PUBLIC SETU टीम निजी रूप से सबमिशन की समीक्षा करती है।',
          'टीम विवरण सत्यापित करती है और संबंधित विभाग या संगठन की पहचान करती है।',
          'टीम निजी स्थिति इतिहास में वास्तविक प्रगति दर्ज करती है।',
          'टीम सत्यापित समाधान विवरण, तिथि और वैकल्पिक प्रमाण दर्ज करती है।',
          'स्पष्ट सत्यापन व पुष्टि के बाद ही शिकायत को समाधान पूर्ण (Solved) चिह्नित किया जाता है।',
        ];

  const wasteSteps =
    lang === 'en'
      ? [
          'Register suitable biodegradable or animal organic waste via OrganicConnect or AnimalWaste Connect.',
          'Authorised waste managers review quantity, location, and attachments.',
          'Verify waste suitability (free from hazardous contamination).',
          'Identify and assign a verified composting, biogas, or approved processing partner.',
          'Coordinate and schedule collection with the partner.',
          'Record verified collection, processing method, and completion timestamps.',
        ]
      : [
          'OrganicConnect या AnimalWaste Connect के माध्यम से उपयुक्त जैविक या पशु अपशिष्ट पंजीकृत करें।',
          'अधिकृत अपशिष्ट प्रबंधक मात्रा, स्थान और संलग्न फाइलों की समीक्षा करते हैं।',
          'अपशिष्ट की उपयुक्तता (संदूषण से मुक्त) सत्यापित की जाती है।',
          'सत्यापित कम्पोस्टिंग या बायोगैस प्रसंस्करण भागीदार की पहचान व नियुक्ति की जाती है।',
          'भागीदार के साथ संग्रह की तिथि समन्वित की जाती है।',
          'वास्तविक संग्रह, प्रसंस्करण विधि और पूर्ण होने का समय दर्ज किया जाता है।',
        ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#172C62]">
          {lang === 'en' ? 'How PUBLIC SETU Works' : 'PUBLIC SETU कैसे काम करता है'}
        </h1>
        <p className="mt-3 text-slate-600 max-w-3xl leading-relaxed">
          {lang === 'en'
            ? 'Clear, transparent workflows separating civic grievance coordination from organic waste recovery.'
            : 'नागरिक शिकायत समन्वय और जैविक अपशिष्ट पुनर्प्राप्ति के लिए स्पष्ट और पारदर्शी कार्यप्रवाह।'}
        </p>
      </div>

      {/* Civic Complaint Process */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <h2 className="font-display font-bold text-2xl text-[#172C62] mb-6">
          {lang === 'en' ? 'A. Civic Complaint Resolution Workflow (10 Steps)' : 'क. नागरिक शिकायत समाधान प्रक्रिया (10 चरण)'}
        </h2>
        <ol className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {civicSteps.map((step, i) => (
            <li key={i} className="flex items-start gap-3 p-4 rounded-lg bg-slate-50 border border-slate-200">
              <span className="font-mono-tabular text-xs font-bold px-2 py-1 rounded bg-[#172C62] text-white shrink-0">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="text-sm text-slate-700 leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Waste Process */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <h2 className="font-display font-bold text-2xl text-[#16A34A] mb-6">
          {lang === 'en' ? 'B. Organic & Animal Waste Recovery Workflow (6 Steps)' : 'ख. जैविक व पशु अपशिष्ट प्रसंस्करण प्रक्रिया (6 चरण)'}
        </h2>
        <ol className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {wasteSteps.map((step, i) => (
            <li key={i} className="flex items-start gap-3 p-4 rounded-lg bg-emerald-50/40 border border-emerald-200">
              <span className="font-mono-tabular text-xs font-bold px-2 py-1 rounded bg-[#16A34A] text-white shrink-0">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="text-sm text-slate-700 leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* Distinction Notice */}
      <div className="p-6 rounded-xl bg-blue-50 border border-blue-200 text-slate-800 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#172C62] mt-0.5 shrink-0" aria-hidden="true" />
        <div className="text-sm leading-relaxed">
          <strong className="block font-semibold text-[#172C62] mb-1">
            {lang === 'en'
              ? 'Internal Recording vs. Official External Forwarding'
              : 'आंतरिक पंजीकरण बनाम आधिकारिक बाहरी अग्रेषण'}
          </strong>
          {lang === 'en'
            ? 'Recording a complaint inside PUBLIC SETU creates a structured, timestamped civic record and acknowledgement receipt. Forwarding to an external municipal or government department is tracked separately and depends on active department cooperation or authorised API integration.'
            : 'PUBLIC SETU में शिकायत दर्ज करने से एक व्यवस्थित और समयबद्ध रिकॉर्ड बनता है। किसी बाहरी सरकारी या नगर निगम विभाग को आधिकारिक रूप से अग्रेषित करना अलग से चिह्नित किया जाता है और संबंधित विभाग के सहयोग पर निर्भर करता है।'}
        </div>
      </div>

      <div className="flex gap-3">
        <Link to="/services" className="px-5 py-2.5 rounded-md bg-[#710044] hover:bg-[#50002F] text-white text-sm font-semibold">
          {lang === 'en' ? 'Submit a Report Now' : 'अभी रिपोर्ट दर्ज करें'}
        </Link>
      </div>
    </div>
  );
};

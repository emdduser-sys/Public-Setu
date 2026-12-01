import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Compass, Eye, Target } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

export const AboutPage: React.FC = () => {
  const { lang } = useApp();

  const objectives =
    lang === 'en'
      ? [
          'Make civic problem reporting effortless without requiring citizen accounts.',
          'Organise public grievances systematically by service category and locality.',
          'Support thorough team review of citizen observations and supporting evidence.',
          'Help identify responsible municipal or civic organisations for coordination.',
          'Encourage suitable organic and animal waste utilisation over landfill dumping.',
          'Promote practical environmental and sanitation awareness across communities.',
        ]
      : [
          'नागरिक खातों की आवश्यकता के बिना नागरिक समस्या रिपोर्टिंग को सरल बनाना।',
          'सेवा श्रेणी और क्षेत्र के अनुसार जन-शिकायतों को व्यवस्थित करना।',
          'नागरिक रिपोर्टों और सहायक साक्ष्यों की व्यवस्थित टीम समीक्षा का समर्थन करना।',
          'समन्वय के लिए जिम्मेदार विभागों व संगठनों की पहचान करने में मदद करना।',
          'लैन्डफिल डंपिंग के बजाय उपयुक्त जैविक व पशु अपशिष्ट उपयोग को बढ़ावा देना।',
          'समुदायों में व्यावहारिक पर्यावरण और स्वच्छता जागरूकता का प्रसार करना।',
        ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div>
        <div className="text-xs font-semibold uppercase tracking-widest text-[#710044] mb-2">
          PUBLIC SETU
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#172C62]">
          {lang === 'en' ? 'ABOUT PUBLIC SETU' : 'PUBLIC SETU के बारे में'}
        </h1>
        <p className="mt-4 text-lg text-slate-700 leading-relaxed max-w-3xl">
          {lang === 'en'
            ? 'PUBLIC SETU is an independent digital platform designed to make civic problem reporting easier and help connect suitable waste with authorised processing organisations.'
            : 'PUBLIC SETU एक स्वतंत्र डिजिटल मंच है जिसे नागरिक समस्याओं की रिपोर्टिंग को सरल बनाने और उपयुक्त कचरे को अधिकृत प्रसंस्करण संगठनों से जोड़ने के लिए तैयार किया गया है।'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2 text-[#172C62] font-display font-bold text-xl mb-3">
            <Target className="w-5 h-5 text-[#710044]" aria-hidden="true" />
            <span>{lang === 'en' ? 'Our Mission' : 'हमारा मिशन'}</span>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {lang === 'en'
              ? 'Make civic reporting accessible and improve the organisation of information about public problems.'
              : 'नागरिक रिपोर्टिंग को सभी के लिए सुलभ बनाना और सार्वजनिक समस्याओं की जानकारी के प्रबंधन में सुधार करना।'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2 text-[#172C62] font-display font-bold text-xl mb-3">
            <Eye className="w-5 h-5 text-[#0F766E]" aria-hidden="true" />
            <span>{lang === 'en' ? 'Our Vision' : 'हमारी दृष्टि'}</span>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {lang === 'en'
              ? 'Encourage cleaner surroundings, better civic coordination and responsible waste management.'
              : 'स्वच्छ परिवेश, बेहतर नागरिक समन्वय और जिम्मेदार अपशिष्ट प्रबंधन को प्रोत्साहित करना।'}
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <h2 className="font-display font-bold text-2xl text-[#172C62] mb-4">
          {lang === 'en' ? 'Our Objectives' : 'हमारे उद्देश्य'}
        </h2>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {objectives.map((obj, idx) => (
            <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
              <CheckCircle2 className="w-4 h-4 text-[#0F766E] mt-0.5 shrink-0" aria-hidden="true" />
              <span>{obj}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex items-center gap-2 text-[#172C62] font-display font-bold text-xl mb-3">
          <Compass className="w-5 h-5 text-[#3454BD]" aria-hidden="true" />
          <span>{lang === 'en' ? 'Our Main Focus & Why PUBLIC SETU?' : 'हमारा मुख्य केंद्र और PUBLIC SETU क्यों?'}</span>
        </div>
        <p className="text-sm text-slate-700 leading-relaxed">
          {lang === 'en'
            ? 'PUBLIC SETU bridges the gap between everyday civic observations and structured action records. By separating water supply, solid waste, drainage sanitation, organic waste, and animal waste into dedicated workflows—while protecting citizen privacy with zero mandatory logins and private storage—communities gain an honest, accountable coordination hub.'
            : 'PUBLIC SETU दैनिक नागरिक अवलोकनों और व्यवस्थित कार्रवाई रिकॉर्ड के बीच की दूरी को पाटता है। जल आपूर्ति, ठोस कचरा, जल निकासी, जैविक अपशिष्ट और पशु अपशिष्ट को अलग-अलग कार्यप्रवाहों में विभाजित करके यह एक विश्वसनीय समन्वय मंच प्रदान करता है।'}
        </p>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-amber-800 mt-0.5 shrink-0" aria-hidden="true" />
        <div className="text-sm text-amber-950 leading-relaxed">
          <strong className="block font-semibold mb-1">
            {lang === 'en' ? 'Project Disclaimer' : 'परियोजना अस्वीकरण'}
          </strong>
          {lang === 'en'
            ? 'PUBLIC SETU is an independent digital coordination platform. It is NOT an official government portal unless formally authorised by a competent authority. External department APIs or municipal integrations are clearly labelled as pending where formal cooperation has not yet been established.'
            : 'PUBLIC SETU एक स्वतंत्र डिजिटल समन्वय मंच है। जब तक किसी सक्षम प्राधिकारी द्वारा औपचारिक रूप से अधिकृत न किया जाए, यह कोई आधिकारिक सरकारी पोर्टल नहीं है।'}
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/services"
          className="px-5 py-2.5 rounded-md bg-[#172C62] hover:bg-[#10204A] text-white text-sm font-semibold"
        >
          {lang === 'en' ? 'Explore Our Five Services' : 'पाँचों सेवाएँ देखें'}
        </Link>
        <Link
          to="/how-it-works"
          className="px-5 py-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold"
        >
          {lang === 'en' ? 'How It Works' : 'यह कैसे काम करता है'}
        </Link>
      </div>
    </div>
  );
};

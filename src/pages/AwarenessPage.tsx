import React, { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

export const AwarenessPage: React.FC = () => {
  const { lang, awarenessArticles } = useApp();
  const [selectedTopic, setSelectedTopic] = useState<string>('all');

  const topics = ['all', ...Array.from(new Set(awarenessArticles.map((a) => a.topic)))];
  const visible =
    selectedTopic === 'all'
      ? awarenessArticles
      : awarenessArticles.filter((a) => a.topic === selectedTopic);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#16A34A] mb-2">
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>{lang === 'en' ? 'Educational Resource Hub' : 'शैक्षिक संसाधन केंद्र'}</span>
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#172C62]">
            {lang === 'en' ? 'Environmental Awareness Centre' : 'पर्यावरण जागरूकता केंद्र'}
          </h1>
          <p className="mt-3 text-slate-600 leading-relaxed">
            {lang === 'en'
              ? 'Evidence-based community guides on water conservation, waste segregation, recycling, composting, biogas, plastic reduction, drainage care, and neighbourhood cleanliness.'
              : 'जल संरक्षण, कचरा पृथक्करण, रीसाइक्लिंग, कम्पोस्टिंग, बायोगैस, प्लास्टिक न्यूनीकरण, जल निकासी व स्वच्छता पर सामुदायिक मार्गदर्शिकाएँ।'}
          </p>
        </div>
        <div className="lg:col-span-5">
          <img
            src="/src/assets/images/awareness_clean_community_1796136225599.jpg"
            alt="Community environmental awareness"
            referrerPolicy="no-referrer"
            className="w-full h-52 object-cover rounded-xl border border-slate-200"
          />
        </div>
      </div>

      {/* Topic Filter */}
      <div className="flex flex-wrap gap-2">
        {topics.map((topic) => (
          <button
            key={topic}
            type="button"
            onClick={() => setSelectedTopic(topic)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              selectedTopic === topic
                ? 'bg-[#172C62] text-white border-[#172C62]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {topic === 'all' ? (lang === 'en' ? 'All Topics' : 'सभी विषय') : topic}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visible.map((art) => (
          <article
            key={art.id}
            id={art.slug}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
          >
            <div className="text-xs font-semibold text-[#0F766E] uppercase tracking-wider">
              {art.topic}
            </div>
            <h2 className="font-display font-bold text-xl text-slate-900">
              {lang === 'en' ? art.titleEn : art.titleHi}
            </h2>
            <p className="text-sm font-medium text-slate-700">
              {lang === 'en' ? art.summaryEn : art.summaryHi}
            </p>
            <div className="pt-2 border-t border-slate-100 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {lang === 'en' ? art.bodyEn : art.bodyHi}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};

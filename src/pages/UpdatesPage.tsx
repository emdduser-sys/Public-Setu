import React, { useState } from 'react';
import { Megaphone } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

export const UpdatesPage: React.FC = () => {
  const { lang, announcements } = useApp();
  const [catFilter, setCatFilter] = useState('all');

  const categories = ['all', 'general', 'service_update', 'awareness', 'maintenance'];
  const visible =
    catFilter === 'all' ? announcements : announcements.filter((a) => a.category === catFilter);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#710044] mb-2">
          <Megaphone className="w-4 h-4" aria-hidden="true" />
          <span>{lang === 'en' ? 'Official Portal Notices' : 'आधिकारिक पोर्टल सूचनाएँ'}</span>
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#172C62]">
          {lang === 'en' ? 'Latest Updates & Announcements' : 'नवीनतम अपडेट व घोषणाएँ'}
        </h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCatFilter(cat)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
              catFilter === cat
                ? 'bg-[#710044] text-white border-[#710044]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {cat === 'all' ? (lang === 'en' ? 'All Notices' : 'सभी सूचनाएँ') : cat.replace('_', ' ')}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-600 text-sm">
          {lang === 'en'
            ? 'No published announcements match this category.'
            : 'इस श्रेणी में कोई प्रकाशित घोषणा उपलब्ध नहीं है।'}
        </div>
      ) : (
        <div className="space-y-5">
          {visible.map((ann) => (
            <article key={ann.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
              <div className="text-xs text-slate-500">
                <span className="uppercase tracking-wider font-semibold text-[#710044]">
                  {ann.category.replace('_', ' ')}
                </span>
                {ann.publishedAt && (
                  <>
                    <span aria-hidden="true"> &middot; </span>
                    <span className="tabular-nums">{new Date(ann.publishedAt).toLocaleString()}</span>
                  </>
                )}
              </div>
              <h2 className="font-display font-bold text-xl text-slate-900">
                {lang === 'en' ? ann.titleEn : ann.titleHi}
              </h2>
              <p className="text-sm font-medium text-slate-700">
                {lang === 'en' ? ann.summaryEn : ann.summaryHi}
              </p>
              <div className="pt-2 border-t border-slate-100 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {lang === 'en' ? ann.bodyEn : ann.bodyHi}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

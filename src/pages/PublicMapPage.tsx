import React, { useMemo, useState } from 'react';
import { Shield } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { LeafletMap } from '../components/LeafletMap.tsx';

export const PublicMapPage: React.FC = () => {
  const { lang, verifiedFacilities } = useApp();
  const [filter, setFilter] = useState<'all' | 'organic_connect' | 'animal_waste_connect'>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return verifiedFacilities;
    return verifiedFacilities.filter(
      (f) => f.servicesSupported === filter || f.servicesSupported === 'both',
    );
  }, [verifiedFacilities, filter]);

  const markers = useMemo(
    () =>
      filtered.map((f) => ({
        id: f.id,
        latitude: f.latitude,
        longitude: f.longitude,
        title: f.name,
        subtitle: `${f.organisationType.replace('_', ' ')} · ${f.address}, ${f.city}`,
        color: f.servicesSupported === 'animal_waste_connect' ? '#9333EA' : '#16A34A',
      })),
    [filtered],
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-extrabold text-3xl text-[#172C62]">
            {lang === 'en' ? 'Verified Civic Facility & Environmental Map' : 'सत्यापित सुविधा एवं पर्यावरण मानचित्र'}
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            {lang === 'en'
              ? 'View verified organic composting units, biogas plants, and approved processing facilities on OpenStreetMap.'
              : 'OpenStreetMap पर सत्यापित जैविक कम्पोस्टिंग इकाइयाँ, बायोगैस संयंत्र और अनुमोदित प्रसंस्करण केंद्र देखें।'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 self-start">
          {[
            { id: 'all', en: 'All Facilities', hi: 'सभी सुविधाएँ' },
            { id: 'organic_connect', en: 'OrganicConnect', hi: 'ऑर्गेनिककनेक्ट' },
            { id: 'animal_waste_connect', en: 'AnimalWaste', hi: 'एनिमलवेस्ट' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as any)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lang === 'en' ? tab.en : tab.hi}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 rounded-lg bg-slate-100 border border-slate-300 text-xs text-slate-700 flex items-start gap-2.5">
        <Shield className="w-4 h-4 text-[#0F766E] mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          {lang === 'en'
            ? 'Citizen Privacy Protection: Individual citizen complaint locations, descriptions, and uploaded attachments are strictly private and accessible only on the authenticated Team Area geo-map.'
            : 'नागरिक गोपनीयता सुरक्षा: व्यक्तिगत शिकायतों के स्थान, विवरण और संलग्न फाइलें पूरी तरह से निजी हैं और केवल अधिकृत टीम क्षेत्र मानचित्र पर ही उपलब्ध हैं।'}
        </span>
      </div>

      <LeafletMap mode="markers" markers={markers} heightClass="h-[460px]" />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((f) => (
          <div key={f.id} className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs font-semibold text-[#0F766E] uppercase tracking-wider">
              {f.organisationType.replace('_', ' ')}
            </div>
            <h2 className="font-display font-bold text-base text-slate-900 mt-1">{f.name}</h2>
            <p className="text-xs text-slate-600 mt-1.5">
              {f.address}, {f.city}
            </p>
            <p className="text-xs font-mono-tabular text-slate-500 mt-2">
              {f.latitude.toFixed(4)}, {f.longitude.toFixed(4)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

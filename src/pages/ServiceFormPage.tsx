import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  Droplets,
  FileText,
  Home,
  Leaf,
  Loader2,
  MapPin,
  Printer,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  Waves,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { SERVICE_META } from '../i18n/translations.ts';
import { LeafletMap } from '../components/LeafletMap.tsx';
import { downloadAcknowledgementPdf } from '../lib/pdfExport.ts';

export type ServiceKind =
  | 'waterwatch'
  | 'wastewatch'
  | 'organic_connect'
  | 'animal_waste_connect'
  | 'draincare';

interface SubmissionConfirmation {
  acknowledgementNumber: string;
  submittedAt: string;
  category: string;
  problemType: string;
}

export const ServicesDirectoryPage: React.FC = () => {
  const { lang, t } = useApp();
  const list = [
    { ...SERVICE_META.waterwatch, icon: Droplets },
    { ...SERVICE_META.wastewatch, icon: Trash2 },
    { ...SERVICE_META.organic_connect, icon: Leaf },
    { ...SERVICE_META.animal_waste_connect, icon: Sparkles },
    { ...SERVICE_META.draincare, icon: Waves },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <div className="max-w-3xl mb-10">
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#172C62]">
          {t.home.servicesTitle}
        </h1>
        <p className="mt-2 text-slate-600 leading-relaxed">
          {t.home.servicesSub} {t.hero.noLoginNotice}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {list.map((svc) => {
          const Icon = svc.icon;
          return (
            <Link
              key={svc.key}
              to={svc.slug}
              className="group bg-white border border-slate-200 rounded-xl p-6 hover:border-slate-400 transition-colors flex flex-col justify-between"
            >
              <div>
                <div
                  className="w-12 h-12 rounded-lg flex items-center justify-center text-white mb-4"
                  style={{ backgroundColor: svc.color }}
                >
                  <Icon className="w-6 h-6" aria-hidden="true" />
                </div>
                <h2 className="font-display font-bold text-xl text-slate-900">
                  {lang === 'en' ? svc.titleEn : svc.titleHi}
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {lang === 'en' ? svc.subtitleEn : svc.subtitleHi}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-sm font-semibold" style={{ color: svc.color }}>
                <span>{lang === 'en' ? 'Open Service Form' : 'सेवा फॉर्म खोलें'}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export const ServiceFormPage: React.FC<{ service: ServiceKind }> = ({ service }) => {
  const { lang, t, settings } = useApp();
  const isWasteService = service === 'organic_connect' || service === 'animal_waste_connect';
  const meta = SERVICE_META[service];

  const [classification, setClassification] = useState('');
  const [approximateQuantity, setApproximateQuantity] = useState('');
  const [unit, setUnit] = useState('kg');
  const [availableCollectionDate, setAvailableCollectionDate] = useState('');
  const [collectionFrequency, setCollectionFrequency] = useState('one_time');

  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [locality, setLocality] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  const [citizenName, setCitizenName] = useState('');
  const [citizenPhone, setCitizenPhone] = useState('');
  const [citizenEmail, setCitizenEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [files, setFiles] = useState<File[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<SubmissionConfirmation | null>(null);

  const maxFiles = settings?.maxFilesPerSubmission ?? 5;
  const maxMb = settings?.maxFileSizeMb ?? 5;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    setErrorMsg(null);
    if (selected.length + files.length > maxFiles) {
      setErrorMsg(
        lang === 'en'
          ? `Maximum ${maxFiles} files can be attached per submission.`
          : `प्रति सबमिशन अधिकतम ${maxFiles} फाइलें संलग्न की जा सकती हैं।`,
      );
      return;
    }
    const valid: File[] = [];
    for (const f of selected) {
      const extOk = /\.(jpg|jpeg|png|pdf)$/i.test(f.name);
      if (!extOk) {
        setErrorMsg(`"${f.name}" is not a supported JPG, JPEG, PNG, or PDF file.`);
        return;
      }
      if (f.size > maxMb * 1024 * 1024) {
        setErrorMsg(`"${f.name}" exceeds the ${maxMb} MB per-file limit.`);
        return;
      }
      valid.push(f);
    }
    setFiles((prev) => [...prev, ...valid]);
  };

  const detectGps = () => {
    if (!navigator.geolocation) {
      setErrorMsg('Geolocation is not supported by your browser. Please enter your address manually.');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
        setGpsLoading(false);
      },
      () => {
        setErrorMsg('Unable to retrieve GPS coordinates. Please enter your street address manually.');
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const resetForm = () => {
    setClassification('');
    setApproximateQuantity('');
    setDescription('');
    setAddress('');
    setLocality('');
    setCity('');
    setStateName('');
    setPinCode('');
    setLatitude(null);
    setLongitude(null);
    setCitizenName('');
    setCitizenPhone('');
    setCitizenEmail('');
    setFiles([]);
    setConfirmation(null);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    if (!classification) {
      setErrorMsg(lang === 'en' ? 'Please select a category type.' : 'कृपया श्रेणी चुनें।');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('category', service);
      formData.append('_website_hp', honeypot);
      formData.append('description', description);
      formData.append('address', address);
      formData.append('locality', locality);
      formData.append('city', city);
      formData.append('state', stateName);
      formData.append('pinCode', pinCode);
      if (latitude !== null && longitude !== null) {
        formData.append('latitude', String(latitude));
        formData.append('longitude', String(longitude));
      }
      if (citizenName) formData.append('citizenName', citizenName);
      if (citizenPhone) formData.append('citizenPhone', citizenPhone);
      if (citizenEmail) formData.append('citizenEmail', citizenEmail);

      if (isWasteService) {
        formData.append('wasteType', classification);
        formData.append('approximateQuantity', approximateQuantity);
        formData.append('unit', unit);
        if (availableCollectionDate) formData.append('availableCollectionDate', availableCollectionDate);
        if (collectionFrequency) formData.append('collectionFrequency', collectionFrequency);
      } else {
        formData.append('problemType', classification);
      }

      for (const file of files) {
        formData.append('attachments', file);
      }

      const endpoint = isWasteService ? '/api/public/waste-requests' : '/api/public/complaints';
      const resp = await fetch(endpoint, {
        method: 'POST',
        body: formData,
      });

      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || 'Submission failed. Your form inputs have been preserved.');
        setSubmitting(false);
        return;
      }

      setConfirmation(data);
    } catch {
      setErrorMsg('Network error while submitting. Your entered data is preserved — please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const serviceTitle = lang === 'en' ? meta.titleEn : meta.titleHi;
  const serviceSubtitle = lang === 'en' ? meta.subtitleEn : meta.subtitleHi;

  // 7.3 Submission Success View
  if (confirmation) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="bg-[#0F766E] text-white px-6 py-8 text-center">
            <CheckCircle2 className="w-12 h-12 mx-auto mb-3 text-emerald-200" aria-hidden="true" />
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight">
              {isWasteService ? t.success.wasteHeading : t.success.heading}
            </h1>
            <p className="mt-2 text-sm text-emerald-50 max-w-xl mx-auto">
              {isWasteService ? t.success.wasteMessage : t.success.message}
            </p>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <dl className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
              <div className="px-4 py-3.5 sm:grid sm:grid-cols-3 sm:gap-4">
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {t.success.ackLabel}
                </dt>
                <dd className="mt-1 sm:mt-0 sm:col-span-2 font-mono-tabular font-bold text-lg text-[#172C62]">
                  {confirmation.acknowledgementNumber}
                </dd>
              </div>
              <div className="px-4 py-3.5 sm:grid sm:grid-cols-3 sm:gap-4">
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {t.success.timeLabel}
                </dt>
                <dd className="mt-1 sm:mt-0 sm:col-span-2 text-sm text-slate-800 tabular-nums">
                  {new Date(confirmation.submittedAt).toLocaleString()}
                </dd>
              </div>
              <div className="px-4 py-3.5 sm:grid sm:grid-cols-3 sm:gap-4">
                <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {t.success.catLabel}
                </dt>
                <dd className="mt-1 sm:mt-0 sm:col-span-2 text-sm font-semibold text-slate-900">
                  {serviceTitle} &middot; {confirmation.problemType}
                </dd>
              </div>
            </dl>

            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed flex items-start gap-2.5">
              <Shield className="w-4 h-4 text-[#0F766E] mt-0.5 shrink-0" aria-hidden="true" />
              <span>{t.success.privacyNote}</span>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 no-print">
              <button
                type="button"
                onClick={() =>
                  downloadAcknowledgementPdf({
                    acknowledgementNumber: confirmation.acknowledgementNumber,
                    submittedAt: confirmation.submittedAt,
                    serviceLabel: meta.titleEn,
                    categoryTypeLabel: confirmation.problemType,
                  })
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#710044] hover:bg-[#50002F] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>{t.success.downloadPdf}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>{t.success.printAck}</span>
              </button>
              <Link
                to="/"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold transition-colors"
              >
                <Home className="w-4 h-4" aria-hidden="true" />
                <span>{t.success.returnHome}</span>
              </Link>
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-semibold text-[#172C62] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>{t.success.submitAnother}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const optionsList = isWasteService
    ? (SERVICE_META[service] as typeof SERVICE_META.organic_connect | typeof SERVICE_META.animal_waste_connect).wasteTypes
    : (SERVICE_META[service] as typeof SERVICE_META.waterwatch | typeof SERVICE_META.wastewatch | typeof SERVICE_META.draincare).problemTypes;

  const serviceBannerImage =
    service === 'waterwatch' || service === 'draincare'
      ? '/src/assets/images/service_water_care_1796136223926.jpg'
      : '/src/assets/images/service_organic_circular_1796136224705.jpg';

  return (
    <div>
      {/* Service Header */}
      <section className="text-white" style={{ backgroundColor: meta.color }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8">
            <div className="text-xs font-semibold uppercase tracking-widest text-white/85 mb-2">
              PUBLIC SETU &middot; {lang === 'en' ? 'Citizen Service Desk' : 'नागरिक सेवा डेस्क'}
            </div>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl">{serviceTitle}</h1>
            <p className="mt-2.5 text-base text-white/95 max-w-2xl leading-relaxed">{serviceSubtitle}</p>
          </div>
          <div className="lg:col-span-4 hidden lg:block">
            <img
              src={serviceBannerImage}
              alt={serviceTitle}
              referrerPolicy="no-referrer"
              className="w-full h-40 object-cover rounded-lg border border-white/25"
            />
          </div>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        {service === 'draincare' && (
          <div className="mb-8 p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-950 text-sm flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-700 mt-0.5 shrink-0" aria-hidden="true" />
            <p className="leading-relaxed font-medium">{t.form.drainEmergencyWarning}</p>
          </div>
        )}

        {errorMsg && (
          <div className="mb-6 p-4 rounded-lg bg-rose-50 border border-rose-300 text-rose-900 text-sm font-medium" role="alert">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-8">
          {/* Honeypot field hidden from human users */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="website_hp">Website</label>
            <input
              id="website_hp"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          {/* Step 1: Classification & Details */}
          <div className="space-y-5">
            <h2 className="font-display font-bold text-lg text-[#172C62] border-b border-slate-200 pb-2">
              {isWasteService
                ? lang === 'en'
                  ? '1. Waste Material Details'
                  : '1. अपशिष्ट सामग्री का विवरण'
                : lang === 'en'
                  ? '1. Problem Classification & Description'
                  : '1. समस्या श्रेणी एवं विवरण'}
            </h2>

            <div>
              <label htmlFor="classification" className="block text-sm font-semibold text-slate-800 mb-1.5">
                {isWasteService ? t.form.wasteType : t.form.problemType} <span className="text-rose-600">*</span>
              </label>
              <select
                id="classification"
                required
                value={classification}
                onChange={(e) => setClassification(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#172C62]"
              >
                <option value="">{t.form.selectPlaceholder}</option>
                {optionsList.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {lang === 'en' ? opt.en : opt.hi}
                  </option>
                ))}
              </select>
            </div>

            {isWasteService && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label htmlFor="qty" className="block text-sm font-semibold text-slate-800 mb-1.5">
                    {t.form.approxQuantity} <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="qty"
                    type="text"
                    required
                    placeholder="e.g. 25"
                    value={approximateQuantity}
                    onChange={(e) => setApproximateQuantity(e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#172C62]"
                  />
                </div>
                <div>
                  <label htmlFor="unit" className="block text-sm font-semibold text-slate-800 mb-1.5">
                    {t.form.unit} <span className="text-rose-600">*</span>
                  </label>
                  <select
                    id="unit"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#172C62]"
                  >
                    <option value="kg">Kilograms (kg)</option>
                    <option value="quintals">Quintals</option>
                    <option value="tonnes">Tonnes</option>
                    <option value="bags">Sacks / Bags</option>
                    <option value="litres">Litres (Slurry)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="availDate" className="block text-sm font-semibold text-slate-800 mb-1.5">
                    {t.form.availDate}
                  </label>
                  <input
                    id="availDate"
                    type="date"
                    value={availableCollectionDate}
                    onChange={(e) => setAvailableCollectionDate(e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#172C62]"
                  />
                </div>
                <div>
                  <label htmlFor="freq" className="block text-sm font-semibold text-slate-800 mb-1.5">
                    {t.form.freq}
                  </label>
                  <select
                    id="freq"
                    value={collectionFrequency}
                    onChange={(e) => setCollectionFrequency(e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#172C62]"
                  >
                    <option value="one_time">{lang === 'en' ? 'One-time' : 'एक बार'}</option>
                    <option value="daily">{lang === 'en' ? 'Daily' : 'दैनिक'}</option>
                    <option value="weekly">{lang === 'en' ? 'Weekly' : 'साप्ताहिक'}</option>
                    <option value="monthly">{lang === 'en' ? 'Monthly' : 'मासिक'}</option>
                  </select>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="description" className="block text-sm font-semibold text-slate-800 mb-1.5">
                {t.form.description} <span className="text-rose-600">*</span>
              </label>
              <textarea
                id="description"
                required
                minLength={10}
                rows={4}
                placeholder={t.form.descriptionHint}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#172C62]"
              />
            </div>
          </div>

          {/* Step 2: Location & Optional OpenStreetMap Pin */}
          <div className="space-y-5">
            <h2 className="font-display font-bold text-lg text-[#172C62] border-b border-slate-200 pb-2">
              {lang === 'en' ? '2. Location Details' : '2. स्थान का विवरण'}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="address" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  {t.form.address} <span className="text-rose-600">*</span>
                </label>
                <input
                  id="address"
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#172C62]"
                />
              </div>
              <div>
                <label htmlFor="locality" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  {t.form.locality} <span className="text-rose-600">*</span>
                </label>
                <input
                  id="locality"
                  type="text"
                  required
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#172C62]"
                />
              </div>
              <div>
                <label htmlFor="city" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  {t.form.city} <span className="text-rose-600">*</span>
                </label>
                <input
                  id="city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#172C62]"
                />
              </div>
              <div>
                <label htmlFor="stateName" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  {t.form.state} <span className="text-rose-600">*</span>
                </label>
                <input
                  id="stateName"
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#172C62]"
                />
              </div>
              <div>
                <label htmlFor="pinCode" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  {t.form.pinCode} <span className="text-rose-600">*</span>
                </label>
                <input
                  id="pinCode"
                  type="text"
                  required
                  pattern="[0-9]{4,10}"
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#172C62]"
                />
              </div>
            </div>

            <div className="pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div>
                  <div className="text-sm font-semibold text-slate-800">{t.form.mapPickerTitle}</div>
                  <div className="text-xs text-slate-500">{t.form.mapPickerHint}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={detectGps}
                    disabled={gpsLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#710044]" aria-hidden="true" />
                    <span>{gpsLoading ? '...' : t.form.useGps}</span>
                  </button>
                  {latitude !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        setLatitude(null);
                        setLongitude(null);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold rounded border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      {t.form.clearPin}
                    </button>
                  )}
                </div>
              </div>
              <LeafletMap
                mode="picker"
                latitude={latitude}
                longitude={longitude}
                onPickLocation={(lat, lng) => {
                  setLatitude(lat);
                  setLongitude(lng);
                }}
                heightClass="h-60"
              />
              {latitude !== null && longitude !== null && (
                <p className="mt-1.5 text-xs font-mono-tabular text-slate-600">
                  GPS Pin: {latitude.toFixed(6)}, {longitude.toFixed(6)}
                </p>
              )}
            </div>
          </div>

          {/* Step 3: Supporting Files */}
          <div className="space-y-4">
            <h2 className="font-display font-bold text-lg text-[#172C62] border-b border-slate-200 pb-2">
              {lang === 'en' ? '3. Supporting Photographs & PDFs' : '3. सहायक फोटो व PDF दस्तावेज़'}
            </h2>
            <p className="text-xs text-slate-600">
              {t.form.attachmentsHint} (Max {maxFiles} files, up to {maxMb} MB each)
            </p>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-lg p-6 hover:border-[#172C62] cursor-pointer bg-slate-50/60 transition-colors">
              <Upload className="w-6 h-6 text-[#172C62] mb-2" aria-hidden="true" />
              <span className="text-sm font-semibold text-slate-800">
                {lang === 'en' ? 'Select JPG, PNG, or PDF files' : 'JPG, PNG या PDF फाइलें चुनें'}
              </span>
              <input
                type="file"
                multiple
                accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {files.length > 0 && (
              <ul className="divide-y divide-slate-200 border border-slate-200 rounded-md">
                {files.map((f, idx) => (
                  <li key={`${f.name}-${idx}`} className="px-4 py-2.5 flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                      <span className="truncate font-medium text-slate-800">{f.name}</span>
                      <span className="text-xs text-slate-500 tabular-nums shrink-0">
                        ({(f.size / 1024).toFixed(1)} KB)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-xs font-semibold text-rose-600 hover:underline ml-3 shrink-0 cursor-pointer"
                    >
                      {lang === 'en' ? 'Remove' : 'हटाएँ'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Step 4: Optional Contact Details */}
          <div className="space-y-4">
            <h2 className="font-display font-bold text-lg text-[#172C62] border-b border-slate-200 pb-2">
              {t.form.contactOptionalTitle}
            </h2>
            <p className="text-xs text-slate-600">{t.form.contactOptionalNote}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="citizenName" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  {t.form.citizenName}
                </label>
                <input
                  id="citizenName"
                  type="text"
                  value={citizenName}
                  onChange={(e) => setCitizenName(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#172C62]"
                />
              </div>
              <div>
                <label htmlFor="citizenPhone" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  {t.form.citizenPhone}
                </label>
                <input
                  id="citizenPhone"
                  type="tel"
                  value={citizenPhone}
                  onChange={(e) => setCitizenPhone(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#172C62]"
                />
              </div>
              <div>
                <label htmlFor="citizenEmail" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  {t.form.citizenEmail}
                </label>
                <input
                  id="citizenEmail"
                  type="email"
                  value={citizenEmail}
                  onChange={(e) => setCitizenEmail(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#172C62]"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs text-slate-500">
              {lang === 'en'
                ? 'Private submission — never visible to other public visitors.'
                : 'निजी सबमिशन — अन्य सार्वजनिक आगंतुकों को कभी दिखाई नहीं देता।'}
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-md text-white font-bold text-sm transition-opacity disabled:opacity-60 cursor-pointer"
              style={{ backgroundColor: meta.color }}
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>
                {submitting
                  ? t.form.submitting
                  : isWasteService
                    ? t.form.submitWaste
                    : t.form.submitComplaint}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

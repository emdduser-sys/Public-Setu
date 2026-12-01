import React, { useEffect, useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { exportRowsToPdf } from '../../lib/pdfExport.ts';

interface PanelProps {
  authToken: string;
  userRole: string;
  onRefreshBootstrap?: () => void;
}

// ---------------------------------------------------------------------------
// 1. CONTACT MESSAGES, FEEDBACK, PARTNER APPLICATIONS
// ---------------------------------------------------------------------------

export const ContactMessagesPanel: React.FC<PanelProps> = ({ authToken, userRole }) => {
  const [items, setItems] = useState<any[]>([]);
  const canMutate = ['super_admin', 'admin', 'complaint_manager'].includes(userRole);

  const load = async () => {
    const r = await fetch('/api/team/contact-messages', { headers: { Authorization: `Bearer ${authToken}` } });
    if (r.ok) setItems((await r.json()).items || []);
  };
  useEffect(() => {
    load();
  }, [authToken]);

  const updateStatus = async (id: number, status: string) => {
    await fetch(`/api/team/contact-messages/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ status }),
    });
    load();
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
      <h2 className="font-display font-bold text-xl text-[#172C62]">Contact Messages ({items.length})</h2>
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">No contact messages received yet.</p>
      ) : (
        <div className="space-y-3">
          {items.map((m) => (
            <div key={m.id} className="p-4 rounded-lg border border-slate-200 bg-slate-50/70 space-y-1.5 text-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="font-bold text-slate-900">
                  {m.subject} &mdash; <span className="font-normal text-slate-600">{m.fullName} ({m.email})</span>
                </span>
                <span className="text-xs text-slate-500 tabular-nums">{new Date(m.createdAt).toLocaleString()}</span>
              </div>
              <p className="text-slate-700">{m.message}</p>
              {canMutate && (
                <div className="pt-2 flex items-center gap-2 text-xs">
                  <span>Status:</span>
                  {['new', 'reviewed', 'replied', 'archived'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => updateStatus(m.id, s)}
                      className={`px-2.5 py-1 rounded border cursor-pointer ${
                        m.status === s ? 'bg-[#172C62] text-white border-[#172C62]' : 'bg-white text-slate-700'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const FeedbackPanel: React.FC<PanelProps> = ({ authToken, userRole }) => {
  const [items, setItems] = useState<any[]>([]);
  const canMutate = ['super_admin', 'admin', 'complaint_manager'].includes(userRole);

  const load = async () => {
    const r = await fetch('/api/team/feedback', { headers: { Authorization: `Bearer ${authToken}` } });
    if (r.ok) setItems((await r.json()).items || []);
  };
  useEffect(() => {
    load();
  }, [authToken]);

  const markReviewed = async (id: number) => {
    await fetch(`/api/team/feedback/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ status: 'reviewed' }),
    });
    load();
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
      <h2 className="font-display font-bold text-xl text-[#172C62]">Suggestions &amp; Feedback ({items.length})</h2>
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">No feedback entries recorded yet.</p>
      ) : (
        <div className="space-y-3">
          {items.map((f) => (
            <div key={f.id} className="p-4 rounded-lg border border-slate-200 text-sm space-y-1">
              <div className="flex justify-between text-xs text-slate-500">
                <span>
                  {f.category} &middot; {f.name || 'Anonymous'} {f.rating ? `· Rating ${f.rating}/5` : ''}
                </span>
                <span className="tabular-nums">{new Date(f.createdAt).toLocaleString()}</span>
              </div>
              <p className="text-slate-800">{f.message}</p>
              {canMutate && f.status === 'new' && (
                <button
                  type="button"
                  onClick={() => markReviewed(f.id)}
                  className="mt-2 px-3 py-1 rounded bg-[#0F766E] text-white text-xs font-semibold cursor-pointer"
                >
                  Mark Reviewed
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const PartnerApplicationsPanel: React.FC<PanelProps> = ({ authToken, userRole, onRefreshBootstrap }) => {
  const [items, setItems] = useState<any[]>([]);
  const canMutate = ['super_admin', 'admin', 'waste_manager'].includes(userRole);

  const load = async () => {
    const r = await fetch('/api/team/partner-applications', { headers: { Authorization: `Bearer ${authToken}` } });
    if (r.ok) setItems((await r.json()).items || []);
  };
  useEffect(() => {
    load();
  }, [authToken]);

  const review = async (id: number, status: 'approved' | 'rejected', promoteToPartner: boolean) => {
    await fetch(`/api/team/partner-applications/${id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ status, promoteToPartner, reviewNotes: `Decision: ${status}` }),
    });
    load();
    onRefreshBootstrap?.();
  };

  const downloadDoc = async (id: number, name: string) => {
    const r = await fetch(`/api/team/attachments/partner/${id}/signed-url?disposition=attachment`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (r.ok) {
      const { url } = await r.json();
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
      <h2 className="font-display font-bold text-xl text-[#172C62]">Partner Applications ({items.length})</h2>
      {items.length === 0 ? (
        <p className="text-sm text-slate-500">No partnership applications submitted yet.</p>
      ) : (
        <div className="space-y-4">
          {items.map((p) => (
            <div key={p.id} className="p-4 rounded-lg border border-slate-200 space-y-2 text-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900">{p.organisationName}</span>{' '}
                  <span className="text-xs text-slate-500">({p.organisationType})</span>
                </div>
                <span className="text-xs font-semibold uppercase px-2 py-0.5 rounded bg-slate-100">{p.status}</span>
              </div>
              <div className="text-xs text-slate-600">
                Contact: {p.contactPerson} &middot; {p.email} &middot; {p.phone} &middot; {p.address}
              </div>
              <div className="text-xs text-slate-700">
                <strong>Services:</strong> {p.servicesOffered} &mdash; {p.message}
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                {p.documentOriginalName && (
                  <button
                    type="button"
                    onClick={() => downloadDoc(p.id, p.documentOriginalName)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-slate-300 text-xs font-semibold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> {p.documentOriginalName}
                  </button>
                )}
                {canMutate && p.status === 'pending_review' && (
                  <>
                    <button
                      type="button"
                      onClick={() => review(p.id, 'approved', true)}
                      className="px-3 py-1.5 rounded bg-[#16A34A] text-white text-xs font-semibold cursor-pointer"
                    >
                      Approve &amp; Add to Verified Partners
                    </button>
                    <button
                      type="button"
                      onClick={() => review(p.id, 'rejected', false)}
                      className="px-3 py-1.5 rounded bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 2. ANNOUNCEMENTS MANAGEMENT
// ---------------------------------------------------------------------------

export const AnnouncementsPanel: React.FC<PanelProps> = ({ authToken, userRole, onRefreshBootstrap }) => {
  const [items, setItems] = useState<any[]>([]);
  const [titleEn, setTitleEn] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [summaryEn, setSummaryEn] = useState('');
  const [summaryHi, setSummaryHi] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [bodyHi, setBodyHi] = useState('');
  const [category, setCategory] = useState('general');
  const [isPublished, setIsPublished] = useState(true);

  const canMutate = ['super_admin', 'admin', 'complaint_manager'].includes(userRole);
  const canDelete = ['super_admin', 'admin'].includes(userRole);

  const load = async () => {
    const r = await fetch('/api/team/announcements', { headers: { Authorization: `Bearer ${authToken}` } });
    if (r.ok) setItems((await r.json()).items || []);
  };
  useEffect(() => {
    load();
  }, [authToken]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await fetch('/api/team/announcements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ titleEn, titleHi, summaryEn, summaryHi, bodyEn, bodyHi, category, isPublished }),
    });
    if (r.ok) {
      setTitleEn('');
      setTitleHi('');
      setSummaryEn('');
      setSummaryHi('');
      setBodyEn('');
      setBodyHi('');
      load();
      onRefreshBootstrap?.();
    }
  };

  const togglePublish = async (id: number, current: boolean) => {
    await fetch(`/api/team/announcements/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ isPublished: !current }),
    });
    load();
    onRefreshBootstrap?.();
  };

  const remove = async (id: number) => {
    await fetch(`/api/team/announcements/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    load();
    onRefreshBootstrap?.();
  };

  return (
    <div className="space-y-6">
      {canMutate && (
        <form onSubmit={handleCreate} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-[#172C62]">Create Announcement</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input type="text" required placeholder="English Title *" value={titleEn} onChange={(e) => setTitleEn(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-sm" />
            <input type="text" placeholder="Hindi Title (Optional)" value={titleHi} onChange={(e) => setTitleHi(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-sm" />
            <input type="text" required placeholder="English Summary *" value={summaryEn} onChange={(e) => setSummaryEn(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-sm" />
            <input type="text" placeholder="Hindi Summary (Optional)" value={summaryHi} onChange={(e) => setSummaryHi(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-sm" />
            <textarea rows={3} required placeholder="Full English Body *" value={bodyEn} onChange={(e) => setBodyEn(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-sm" />
            <textarea rows={3} placeholder="Full Hindi Body (Optional)" value={bodyHi} onChange={(e) => setBodyHi(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-xs bg-white">
              <option value="general">General</option>
              <option value="service_update">Service Update</option>
              <option value="awareness">Awareness</option>
              <option value="maintenance">Maintenance</option>
            </select>
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
              <span>Publish immediately to public website</span>
            </label>
            <button type="submit" className="px-4 py-2 rounded bg-[#710044] text-white text-xs font-semibold cursor-pointer">
              Save Announcement
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h3 className="font-display font-bold text-lg text-[#172C62]">All Announcements</h3>
        {items.map((a) => (
          <div key={a.id} className="p-4 rounded-lg border border-slate-200 flex flex-wrap justify-between gap-3 items-start">
            <div className="max-w-2xl">
              <div className="text-xs font-semibold text-slate-500">
                {a.category} &middot; {a.isPublished ? 'Published' : 'Draft / Unpublished'}
              </div>
              <div className="font-bold text-slate-900 text-sm mt-0.5">{a.titleEn}</div>
              <div className="text-xs text-slate-600 mt-1">{a.summaryEn}</div>
            </div>
            <div className="flex gap-2">
              {canMutate && (
                <button
                  type="button"
                  onClick={() => togglePublish(a.id, a.isPublished)}
                  className="px-3 py-1.5 rounded border border-slate-300 text-xs font-semibold cursor-pointer"
                >
                  {a.isPublished ? 'Unpublish' : 'Publish'}
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => remove(a.id)}
                  className="p-1.5 rounded border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                  aria-label="Delete announcement"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. DEPARTMENTS & PROCESSING PARTNERS
// ---------------------------------------------------------------------------

export const DepartmentsPanel: React.FC<PanelProps> = ({ authToken, userRole, onRefreshBootstrap }) => {
  const [items, setItems] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [scope, setScope] = useState('general');
  const [email, setEmail] = useState('');
  const canMutate = ['super_admin', 'admin'].includes(userRole);

  const load = async () => {
    const r = await fetch('/api/team/departments', { headers: { Authorization: `Bearer ${authToken}` } });
    if (r.ok) setItems((await r.json()).items || []);
  };
  useEffect(() => {
    load();
  }, [authToken]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await fetch('/api/team/departments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ name, code, categoryScope: scope, contactEmail: email, isExternalPending: true }),
    });
    if (r.ok) {
      setName('');
      setCode('');
      setEmail('');
      load();
      onRefreshBootstrap?.();
    }
  };

  return (
    <div className="space-y-6">
      {canMutate && (
        <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display font-bold text-lg text-[#172C62]">Add Department / Coordination Desk</h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input type="text" required placeholder="Department Name *" value={name} onChange={(e) => setName(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-xs sm:col-span-2" />
            <input type="text" required placeholder="Code (e.g. DEPT-MUN) *" value={code} onChange={(e) => setCode(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-xs" />
            <select value={scope} onChange={(e) => setScope(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-xs bg-white">
              <option value="waterwatch">WaterWatch</option>
              <option value="wastewatch">WasteWatch</option>
              <option value="draincare">DrainCare</option>
              <option value="general">General</option>
            </select>
          </div>
          <div className="flex gap-3">
            <input type="email" placeholder="Desk Contact Email" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-xs flex-1" />
            <button type="submit" className="px-4 py-2 rounded bg-[#172C62] text-white text-xs font-semibold cursor-pointer">
              Add Department
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h3 className="font-display font-bold text-lg text-[#172C62]">Departments Directory</h3>
        {items.map((d) => (
          <div key={d.id} className="p-3.5 rounded-lg border border-slate-200 flex flex-wrap justify-between items-center text-xs">
            <div>
              <strong className="text-sm text-slate-900">{d.name}</strong> ({d.code}) &middot; Scope: {d.categoryScope}
              <div className="text-slate-500 mt-0.5">{d.contactEmail || 'No email'} &middot; {d.isExternalPending ? 'External Govt API Pending' : 'External Link Active'}</div>
            </div>
            <span className="font-semibold text-slate-700">{d.isActive ? 'Active' : 'Inactive'}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ProcessingPartnersPanel: React.FC<PanelProps> = ({ authToken, userRole, onRefreshBootstrap }) => {
  const [items, setItems] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [orgType, setOrgType] = useState('composting_unit');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [servicesSupported, setServicesSupported] = useState('both');
  const canMutate = ['super_admin', 'admin', 'waste_manager'].includes(userRole);

  const load = async () => {
    const r = await fetch('/api/team/processing-partners', { headers: { Authorization: `Bearer ${authToken}` } });
    if (r.ok) setItems((await r.json()).items || []);
  };
  useEffect(() => {
    load();
  }, [authToken]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await fetch('/api/team/processing-partners', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({
        name,
        organisationType: orgType,
        contactPerson,
        email,
        phone,
        address,
        city,
        servicesSupported,
        isVerified: true,
      }),
    });
    if (r.ok) {
      setName('');
      setContactPerson('');
      setEmail('');
      setPhone('');
      setAddress('');
      setCity('');
      load();
      onRefreshBootstrap?.();
    }
  };

  return (
    <div className="space-y-6">
      {canMutate && (
        <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display font-bold text-lg text-[#172C62]">Add Verified Processing Partner</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input type="text" required placeholder="Partner Name *" value={name} onChange={(e) => setName(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-xs" />
            <select value={orgType} onChange={(e) => setOrgType(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-xs bg-white">
              <option value="composting_unit">Composting Unit</option>
              <option value="biogas_plant">Biogas Plant</option>
              <option value="goshala">Goshala</option>
              <option value="ngo">NGO</option>
            </select>
            <select value={servicesSupported} onChange={(e) => setServicesSupported(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-xs bg-white">
              <option value="both">Both Organic &amp; Animal Waste</option>
              <option value="organic_connect">OrganicConnect Only</option>
              <option value="animal_waste_connect">AnimalWaste Only</option>
            </select>
            <input type="text" required placeholder="Contact Person *" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-xs" />
            <input type="email" required placeholder="Email *" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-xs" />
            <input type="text" required placeholder="Phone *" value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-xs" />
            <input type="text" required placeholder="Address *" value={address} onChange={(e) => setAddress(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-xs sm:col-span-2" />
            <input type="text" required placeholder="City *" value={city} onChange={(e) => setCity(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-xs" />
          </div>
          <button type="submit" className="px-4 py-2 rounded bg-[#16A34A] text-white text-xs font-semibold cursor-pointer">
            Add Verified Partner
          </button>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h3 className="font-display font-bold text-lg text-[#172C62]">Processing Partners ({items.length})</h3>
        {items.map((p) => (
          <div key={p.id} className="p-3.5 rounded-lg border border-slate-200 flex flex-wrap justify-between items-center text-xs">
            <div>
              <strong className="text-sm text-slate-900">{p.name}</strong> ({p.organisationType}) &middot; {p.city}
              <div className="text-slate-500">{p.contactPerson} &middot; {p.email} &middot; {p.phone}</div>
            </div>
            <span className="font-semibold text-emerald-700">{p.isVerified ? 'Verified' : 'Unverified'}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 4. REPORTS & EXPORTS (PDF, XLSX, CSV)
// ---------------------------------------------------------------------------

export const ReportsPanel: React.FC<PanelProps> = ({ authToken, userRole }) => {
  const [type, setType] = useState<'complaints' | 'waste'>('complaints');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [exporting, setExporting] = useState(false);

  const handleExport = async (format: 'csv' | 'xlsx' | 'pdf') => {
    setExporting(true);
    try {
      const params = new URLSearchParams({ type, format: format === 'pdf' ? 'json' : format });
      if (status) params.set('status', status);
      if (category) params.set('category', category);

      const resp = await fetch(`/api/team/reports/export?${params.toString()}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!resp.ok) return;

      if (format === 'pdf') {
        const json = await resp.json();
        exportRowsToPdf(`${type.toUpperCase()} Report`, json.rows || [], `public-setu-${type}-report.pdf`);
      } else {
        const blob = await resp.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `public-setu-${type}-report.${format}`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div>
        <h2 className="font-display font-bold text-xl text-[#172C62]">Reports &amp; Downloads</h2>
        <p className="text-xs text-slate-600 mt-1">
          Export real PostgreSQL records as PDF, Excel (.xlsx), or CSV.{' '}
          {userRole === 'read_only_staff'
            ? 'Read-only staff exports automatically omit citizen contact PII.'
            : 'Exports are logged in the audit trail.'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1">Dataset</label>
          <select value={type} onChange={(e) => setType(e.target.value as any)} className="w-full rounded border border-slate-300 px-3 py-2 text-sm bg-white">
            <option value="complaints">Civic Complaints</option>
            <option value="waste">Waste Registrations</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Category Filter</label>
          <input type="text" placeholder="Optional category..." value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Status Filter</label>
          <input type="text" placeholder="Optional status..." value={status} onChange={(e) => setStatus(e.target.value)} className="w-full rounded border border-slate-300 px-3 py-2 text-sm" />
        </div>
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <button type="button" disabled={exporting} onClick={() => handleExport('pdf')} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#710044] text-white text-xs font-semibold cursor-pointer">
          <Download className="w-4 h-4" /> Export PDF
        </button>
        <button type="button" disabled={exporting} onClick={() => handleExport('xlsx')} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#16A34A] text-white text-xs font-semibold cursor-pointer">
          <Download className="w-4 h-4" /> Export Excel (XLSX)
        </button>
        <button type="button" disabled={exporting} onClick={() => handleExport('csv')} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#172C62] text-white text-xs font-semibold cursor-pointer">
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 5. TEAM MANAGEMENT + PASSWORD CHANGE + AUDIT LOGS + SETTINGS
// ---------------------------------------------------------------------------

export const TeamManagementPanel: React.FC<PanelProps> = ({ authToken, userRole }) => {
  const [members, setMembers] = useState<any[]>([]);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('complaint_manager');
  const [password, setPassword] = useState('');

  // Own password change
  const [currPwd, setCurrPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const canManageTeam = ['super_admin', 'admin'].includes(userRole);

  const load = async () => {
    if (!canManageTeam) return;
    const r = await fetch('/api/team/members', { headers: { Authorization: `Bearer ${authToken}` } });
    if (r.ok) setMembers((await r.json()).items || []);
  };
  useEffect(() => {
    load();
  }, [authToken]);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const r = await fetch('/api/team/members', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ email, fullName, role, password }),
    });
    const d = await r.json();
    if (r.ok) {
      setEmail('');
      setFullName('');
      setPassword('');
      setMsg('Team member added.');
      load();
    } else setMsg(d.error || 'Failed to add member.');
  };

  const toggleActive = async (id: number, current: boolean) => {
    const r = await fetch(`/api/team/members/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ isActive: !current }),
    });
    const d = await r.json();
    if (!r.ok) setMsg(d.error);
    load();
  };

  const changeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const r = await fetch('/api/team/auth/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ currentPassword: currPwd, newPassword: newPwd }),
    });
    const d = await r.json();
    if (r.ok) {
      setCurrPwd('');
      setNewPwd('');
      setMsg('Your team password has been updated.');
    } else setMsg(d.error || 'Password update failed.');
  };

  return (
    <div className="space-y-6">
      {msg && <div className="p-3 rounded bg-slate-100 border border-slate-300 text-xs font-medium">{msg}</div>}

      {canManageTeam && (
        <>
          <form onSubmit={handleAddMember} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="font-display font-bold text-lg text-[#172C62]">Authorise New Team Member</h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input type="text" required placeholder="Full Name *" value={fullName} onChange={(e) => setFullName(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-xs" />
              <input type="email" required placeholder="Email (Google or Login) *" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-xs" />
              <select value={role} onChange={(e) => setRole(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-xs bg-white">
                <option value="admin">Administrator</option>
                <option value="complaint_manager">Complaint Manager</option>
                <option value="waste_manager">Waste Manager</option>
                <option value="read_only_staff">Read-only Staff</option>
                {userRole === 'super_admin' && <option value="super_admin">Super Administrator</option>}
              </select>
              <input type="password" placeholder="Optional Password (8+ chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="rounded border border-slate-300 px-3 py-2 text-xs" />
            </div>
            <button type="submit" className="px-4 py-2 rounded bg-[#710044] text-white text-xs font-semibold cursor-pointer">
              Add Team Account
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h3 className="font-display font-bold text-lg text-[#172C62]">Team Directory ({members.length})</h3>
            {members.map((m) => (
              <div key={m.id} className="p-3 rounded-lg border border-slate-200 flex flex-wrap justify-between items-center text-xs">
                <div>
                  <strong className="text-sm text-slate-900">{m.fullName}</strong> ({m.email}) &middot;{' '}
                  <span className="font-semibold text-[#172C62]">{m.role}</span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleActive(m.id, m.isActive)}
                  className={`px-3 py-1 rounded border font-semibold cursor-pointer ${
                    m.isActive ? 'border-rose-300 text-rose-700' : 'border-emerald-300 text-emerald-700'
                  }`}
                >
                  {m.isActive ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      <form onSubmit={changeOwnPassword} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 max-w-lg">
        <h3 className="font-display font-bold text-base text-[#172C62]">Set / Change Your Team Password</h3>
        <input type="password" placeholder="Current Password (leave blank if first time)" value={currPwd} onChange={(e) => setCurrPwd(e.target.value)} className="w-full rounded border border-slate-300 px-3 py-2 text-xs" />
        <input type="password" required minLength={8} placeholder="New Password (minimum 8 characters) *" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} className="w-full rounded border border-slate-300 px-3 py-2 text-xs" />
        <button type="submit" className="px-4 py-2 rounded bg-[#172C62] text-white text-xs font-semibold cursor-pointer">
          Update Password
        </button>
      </form>
    </div>
  );
};

export const ActivityLogsPanel: React.FC<PanelProps> = ({ authToken }) => {
  const [logs, setLogs] = useState<any[]>([]);
  const [notifs, setNotifs] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/team/audit-logs', { headers: { Authorization: `Bearer ${authToken}` } })
      .then((r) => r.json())
      .then((d) => setLogs(d.items || []));
    fetch('/api/team/notifications', { headers: { Authorization: `Bearer ${authToken}` } })
      .then((r) => r.json())
      .then((d) => setNotifs(d.items || []));
  }, [authToken]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h2 className="font-display font-bold text-xl text-[#172C62]">Audit &amp; Activity Logs</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b text-slate-600 uppercase">
              <tr>
                <th className="px-3 py-2">Timestamp</th>
                <th className="px-3 py-2">Actor</th>
                <th className="px-3 py-2">Action</th>
                <th className="px-3 py-2">Entity</th>
                <th className="px-3 py-2">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="px-3 py-2 tabular-nums whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
                  <td className="px-3 py-2">{l.actorEmail || 'System'}</td>
                  <td className="px-3 py-2 font-semibold">{l.action}</td>
                  <td className="px-3 py-2">{l.entityType} {l.entityId || ''}</td>
                  <td className="px-3 py-2 font-mono-tabular text-[11px]">{l.detailsJson || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h3 className="font-display font-bold text-lg text-[#172C62]">Notification Delivery Log</h3>
        {notifs.length === 0 ? (
          <p className="text-xs text-slate-500">No citizen notification attempts logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b text-slate-600 uppercase">
                <tr>
                  <th className="px-3 py-2">Time</th>
                  <th className="px-3 py-2">Event</th>
                  <th className="px-3 py-2">Channel / Provider</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {notifs.map((n) => (
                  <tr key={n.id}>
                    <td className="px-3 py-2 tabular-nums">{new Date(n.createdAt).toLocaleString()}</td>
                    <td className="px-3 py-2">{n.notificationType}</td>
                    <td className="px-3 py-2">{n.channel} / {n.provider}</td>
                    <td className="px-3 py-2 font-semibold">{n.deliveryStatus}</td>
                    <td className="px-3 py-2 text-slate-500">{n.failureReason || 'OK'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export const WebsiteSettingsPanel: React.FC<PanelProps> = ({ authToken, userRole, onRefreshBootstrap }) => {
  const [form, setForm] = useState<any>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const canEdit = ['super_admin', 'admin'].includes(userRole);

  useEffect(() => {
    fetch('/api/team/settings', { headers: { Authorization: `Bearer ${authToken}` } })
      .then((r) => r.json())
      .then((d) => setForm(d.settings));
  }, [authToken]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(null);
    const r = await fetch('/api/team/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify(form),
    });
    if (r.ok) {
      setSavedMsg('Website settings saved.');
      onRefreshBootstrap?.();
    }
  };

  if (!form) return null;

  return (
    <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
      <h2 className="font-display font-bold text-xl text-[#172C62]">Website Settings</h2>
      {savedMsg && <div className="p-3 rounded bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs">{savedMsg}</div>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div>
          <label className="block font-semibold mb-1">Project Email</label>
          <input type="text" disabled={!canEdit} value={form.projectEmail} onChange={(e) => setForm({ ...form, projectEmail: e.target.value })} className="w-full rounded border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label className="block font-semibold mb-1">Project Phone</label>
          <input type="text" disabled={!canEdit} value={form.projectPhone} onChange={(e) => setForm({ ...form, projectPhone: e.target.value })} className="w-full rounded border border-slate-300 px-3 py-2" />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-semibold mb-1">Office Address</label>
          <input type="text" disabled={!canEdit} value={form.officeAddress} onChange={(e) => setForm({ ...form, officeAddress: e.target.value })} className="w-full rounded border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label className="block font-semibold mb-1">Working Hours (English)</label>
          <input type="text" disabled={!canEdit} value={form.workingHoursEn} onChange={(e) => setForm({ ...form, workingHoursEn: e.target.value })} className="w-full rounded border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label className="block font-semibold mb-1">Working Hours (Hindi)</label>
          <input type="text" disabled={!canEdit} value={form.workingHoursHi} onChange={(e) => setForm({ ...form, workingHoursHi: e.target.value })} className="w-full rounded border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label className="block font-semibold mb-1">Max Upload Size (MB)</label>
          <input type="number" min={1} max={20} disabled={!canEdit} value={form.maxFileSizeMb} onChange={(e) => setForm({ ...form, maxFileSizeMb: Number(e.target.value) })} className="w-full rounded border border-slate-300 px-3 py-2" />
        </div>
        <div>
          <label className="block font-semibold mb-1">Max Files Per Submission</label>
          <input type="number" min={1} max={10} disabled={!canEdit} value={form.maxFilesPerSubmission} onChange={(e) => setForm({ ...form, maxFilesPerSubmission: Number(e.target.value) })} className="w-full rounded border border-slate-300 px-3 py-2" />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-semibold mb-1">Footer Disclaimer (English)</label>
          <textarea rows={2} disabled={!canEdit} value={form.footerTextEn} onChange={(e) => setForm({ ...form, footerTextEn: e.target.value })} className="w-full rounded border border-slate-300 px-3 py-2" />
        </div>
      </div>
      {canEdit && (
        <button type="submit" className="px-5 py-2 rounded bg-[#710044] text-white text-xs font-semibold cursor-pointer">
          Save Settings
        </button>
      )}
    </form>
  );
};

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileSpreadsheet,
  Inbox,
  LayoutDashboard,
  Loader2,
  LogOut,
  Megaphone,
  MessageSquare,
  Paperclip,
  Recycle,
  Search,
  Settings,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { STATUS_LABELS } from '../../i18n/translations.ts';
import { LeafletMap } from '../../components/LeafletMap.tsx';
import { TeamLoginGate } from './TeamLoginGate.tsx';
import { ComplaintDetailView } from './ComplaintDetailView.tsx';
import { WasteManagementPanel } from './WasteManagementPanel.tsx';
import {
  ActivityLogsPanel,
  AnnouncementsPanel,
  ContactMessagesPanel,
  DepartmentsPanel,
  FeedbackPanel,
  PartnerApplicationsPanel,
  ProcessingPartnersPanel,
  ReportsPanel,
  TeamManagementPanel,
  WebsiteSettingsPanel,
} from './AdminOperationsPanels.tsx';

type SectionId =
  | 'overview'
  | 'all_complaints'
  | 'pending_complaints'
  | 'verified_complaints'
  | 'in_progress_complaints'
  | 'solved_complaints'
  | 'rejected_complaints'
  | 'waste_requests'
  | 'contact_messages'
  | 'feedback'
  | 'partner_applications'
  | 'announcements'
  | 'departments'
  | 'processing_partners'
  | 'reports'
  | 'team_management'
  | 'activity_logs'
  | 'website_settings';

export const TeamDashboardPage: React.FC = () => {
  const { teamUser, authToken, authLoading, signOutTeam, refreshPublicBootstrap } = useApp();

  const [section, setSection] = useState<SectionId>('overview');
  const [selectedComplaintId, setSelectedComplaintId] = useState<number | null>(null);

  const [overview, setOverview] = useState<any>(null);
  const [departments, setDepartments] = useState<any[]>([]);
  const [partners, setPartners] = useState<any[]>([]);

  // Complaints table state
  const [complaintsData, setComplaintsData] = useState<{ items: any[]; total: number; totalPages: number }>({
    items: [],
    total: 0,
    totalPages: 1,
  });
  const [cLoading, setCLoading] = useState(false);
  const [cPage, setCPage] = useState(1);
  const [cSearch, setCSearch] = useState('');
  const [cCategory, setCCategory] = useState('');
  const [cStatus, setCStatus] = useState('');
  const [cLocality, setCLocality] = useState('');
  const [cDeptId, setCDeptId] = useState('');
  const [cHasAtt, setCHasAtt] = useState('');
  const [cDateFrom, setCDateFrom] = useState('');
  const [cDateTo, setCDateTo] = useState('');

  const loadReferenceLookups = useCallback(async () => {
    if (!authToken) return;
    const [ovRes, deptRes, partRes] = await Promise.all([
      fetch('/api/team/overview', { headers: { Authorization: `Bearer ${authToken}` } }),
      fetch('/api/team/departments', { headers: { Authorization: `Bearer ${authToken}` } }),
      fetch('/api/team/processing-partners', { headers: { Authorization: `Bearer ${authToken}` } }),
    ]);
    if (ovRes.ok) setOverview(await ovRes.json());
    if (deptRes.ok) setDepartments((await deptRes.json()).items || []);
    if (partRes.ok) setPartners((await partRes.json()).items || []);
  }, [authToken]);

  useEffect(() => {
    if (teamUser && authToken) {
      loadReferenceLookups();
    }
  }, [teamUser, authToken, loadReferenceLookups]);

  const effectiveStatusFilter = (): string => {
    if (section === 'pending_complaints') return 'received';
    if (section === 'verified_complaints') return 'verified';
    if (section === 'in_progress_complaints') return 'action_in_progress';
    if (section === 'solved_complaints') return 'solved';
    if (section === 'rejected_complaints') return 'rejected';
    return cStatus;
  };

  const loadComplaints = useCallback(async () => {
    if (!authToken) return;
    setCLoading(true);
    try {
      const params = new URLSearchParams({ page: String(cPage), pageSize: '12' });
      const st = effectiveStatusFilter();
      if (st) params.set('status', st);
      if (cSearch) params.set('q', cSearch);
      if (cCategory) params.set('category', cCategory);
      if (cLocality) params.set('locality', cLocality);
      if (cDeptId) params.set('departmentId', cDeptId);
      if (cHasAtt) params.set('hasAttachments', cHasAtt);
      if (cDateFrom) params.set('dateFrom', cDateFrom);
      if (cDateTo) params.set('dateTo', cDateTo);

      const resp = await fetch(`/api/team/complaints?${params.toString()}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (resp.ok) {
        setComplaintsData(await resp.json());
      }
    } finally {
      setCLoading(false);
    }
  }, [authToken, section, cPage, cSearch, cCategory, cStatus, cLocality, cDeptId, cHasAtt, cDateFrom, cDateTo]);

  useEffect(() => {
    const isComplaintTab = [
      'all_complaints',
      'pending_complaints',
      'verified_complaints',
      'in_progress_complaints',
      'solved_complaints',
      'rejected_complaints',
    ].includes(section);
    if (teamUser && authToken && isComplaintTab && !selectedComplaintId) {
      loadComplaints();
    }
  }, [teamUser, authToken, section, selectedComplaintId, loadComplaints]);

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#172C62]" />
      </div>
    );
  }

  if (!teamUser || !authToken) {
    return <TeamLoginGate />;
  }

  const navItems: Array<{ id: SectionId; label: string; icon: React.ComponentType<any> }> = [
    { id: 'overview', label: '1. Overview', icon: LayoutDashboard },
    { id: 'all_complaints', label: '2. All Complaints', icon: ClipboardList },
    { id: 'pending_complaints', label: '3. Pending Complaints', icon: Clock },
    { id: 'verified_complaints', label: '4. Verified Complaints', icon: ShieldCheck },
    { id: 'in_progress_complaints', label: '5. In-Progress', icon: Activity },
    { id: 'solved_complaints', label: '6. Solved Complaints', icon: CheckCircle2 },
    { id: 'rejected_complaints', label: '7. Rejected', icon: XCircle },
    { id: 'waste_requests', label: '8. Waste Requests', icon: Recycle },
    { id: 'contact_messages', label: '9. Contact Messages', icon: Inbox },
    { id: 'feedback', label: '10. Feedback', icon: MessageSquare },
    { id: 'partner_applications', label: '11. Partner Enquiries', icon: Building2 },
    { id: 'announcements', label: '12. Announcements', icon: Megaphone },
    { id: 'departments', label: '13. Departments', icon: Building2 },
    { id: 'processing_partners', label: '14. Processing Partners', icon: Recycle },
    { id: 'reports', label: '15. Reports & Exports', icon: FileSpreadsheet },
    { id: 'team_management', label: '16. Team & Password', icon: Users },
    { id: 'activity_logs', label: '17. Activity Logs', icon: Activity },
    { id: 'website_settings', label: '18. Website Settings', icon: Settings },
  ];

  const isComplaintListSection = [
    'all_complaints',
    'pending_complaints',
    'verified_complaints',
    'in_progress_complaints',
    'solved_complaints',
    'rejected_complaints',
  ].includes(section);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Private Team Header Bar */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[#710044]">
            Private Team Workspace &middot; {teamUser.role.replace(/_/g, ' ')}
          </div>
          <h1 className="font-display font-bold text-xl text-[#172C62]">
            Welcome, {teamUser.fullName}
          </h1>
        </div>
        <button
          type="button"
          onClick={signOutTeam}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Navigation (18 sections) */}
        <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setSelectedComplaintId(null);
                  setCPage(1);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-semibold text-left transition-colors cursor-pointer ${
                  active ? 'bg-[#172C62] text-white' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Workspace Content */}
        <div className="lg:col-span-9 min-w-0 space-y-6">
          {selectedComplaintId !== null ? (
            <ComplaintDetailView
              complaintId={selectedComplaintId}
              authToken={authToken}
              userRole={teamUser.role}
              userFullName={teamUser.fullName}
              departments={departments}
              onBack={() => setSelectedComplaintId(null)}
              onUpdated={() => {
                loadReferenceLookups();
                loadComplaints();
              }}
            />
          ) : section === 'overview' && overview ? (
            <div className="space-y-6">
              {/* Real DB Statistics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  { label: 'Total Complaints', val: overview.complaintCounts.total, accent: 'text-[#172C62]' },
                  { label: 'Newly Received', val: overview.complaintCounts.received, accent: 'text-amber-700' },
                  { label: 'Under Verification', val: overview.complaintCounts.under_verification, accent: 'text-amber-600' },
                  { label: 'Verified', val: overview.complaintCounts.verified, accent: 'text-sky-700' },
                  { label: 'Forwarded', val: overview.complaintCounts.forwarded, accent: 'text-indigo-700' },
                  { label: 'In Progress', val: overview.complaintCounts.action_in_progress, accent: 'text-blue-700' },
                  { label: 'Solved', val: overview.complaintCounts.solved, accent: 'text-[#0F766E]' },
                  { label: 'Rejected', val: overview.complaintCounts.rejected, accent: 'text-rose-700' },
                  { label: 'Total Waste Req.', val: overview.wasteCounts.total, accent: 'text-[#16A34A]' },
                  { label: 'Pending Waste', val: overview.wasteCounts.pending, accent: 'text-[#9333EA]' },
                ].map((stat) => (
                  <div key={stat.label} className="bg-white border border-slate-200 rounded-xl p-4">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      {stat.label}
                    </div>
                    <div className={`font-mono-tabular font-bold text-2xl mt-1 ${stat.accent}`}>
                      {stat.val}
                    </div>
                  </div>
                ))}
              </div>

              {/* Private Team Geo-Map */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <h2 className="font-display font-bold text-base text-[#172C62]">
                      Private Team Incident &amp; Waste Geo-Map
                    </h2>
                    <p className="text-xs text-slate-500">
                      Only authorised team members can view individual GPS-tagged submission pins ({overview.mapMarkers.length} pinned records).
                    </p>
                  </div>
                </div>
                <LeafletMap
                  mode="markers"
                  markers={overview.mapMarkers.map((m: any) => ({
                    id: `${m.kind}-${m.id}`,
                    latitude: m.latitude,
                    longitude: m.longitude,
                    title: `${m.ref} (${m.category})`,
                    subtitle: `${m.title} · ${m.locality} · Status: ${m.status}`,
                    color: m.kind === 'waste' ? '#16A34A' : '#710044',
                  }))}
                  heightClass="h-80"
                />
              </div>

              {/* Recent Audit Activity */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h2 className="font-display font-bold text-base text-[#172C62]">Recent Team Activity</h2>
                {overview.recentLogs.length === 0 ? (
                  <p className="text-xs text-slate-500">No administrative actions recorded yet.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-xs">
                    {overview.recentLogs.map((log: any) => (
                      <li key={log.id} className="py-2 flex justify-between gap-3">
                        <span>
                          <strong>{log.action}</strong> &mdash; {log.entityType} {log.entityId || ''} by{' '}
                          {log.actorEmail || 'System'}
                        </span>
                        <span className="text-slate-400 tabular-nums shrink-0">
                          {new Date(log.createdAt).toLocaleString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : isComplaintListSection ? (
            <div className="space-y-4">
              {/* Search & Filter Toolbar */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" aria-hidden="true" />
                    <input
                      type="text"
                      placeholder="Complaint ID, keyword..."
                      value={cSearch}
                      onChange={(e) => {
                        setCPage(1);
                        setCSearch(e.target.value);
                      }}
                      className="w-full rounded-md border border-slate-300 pl-8 pr-3 py-1.5 text-xs"
                    />
                  </div>
                  <select
                    value={cCategory}
                    onChange={(e) => {
                      setCPage(1);
                      setCCategory(e.target.value);
                    }}
                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs bg-white"
                  >
                    <option value="">All Categories</option>
                    <option value="waterwatch">WaterWatch</option>
                    <option value="wastewatch">WasteWatch</option>
                    <option value="draincare">DrainCare</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Filter Locality..."
                    value={cLocality}
                    onChange={(e) => {
                      setCPage(1);
                      setCLocality(e.target.value);
                    }}
                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <select
                    value={cDeptId}
                    onChange={(e) => {
                      setCPage(1);
                      setCDeptId(e.target.value);
                    }}
                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs bg-white"
                  >
                    <option value="">All Departments</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  {section === 'all_complaints' && (
                    <select
                      value={cStatus}
                      onChange={(e) => {
                        setCPage(1);
                        setCStatus(e.target.value);
                      }}
                      className="rounded-md border border-slate-300 px-3 py-1.5 text-xs bg-white"
                    >
                      <option value="">All Statuses</option>
                      <option value="received">Received</option>
                      <option value="under_verification">Under Verification</option>
                      <option value="verified">Verified</option>
                      <option value="forwarded">Forwarded</option>
                      <option value="action_in_progress">Action in Progress</option>
                      <option value="solved">Solved</option>
                      <option value="rejected">Rejected</option>
                      <option value="reopened">Reopened</option>
                    </select>
                  )}
                  <select
                    value={cHasAtt}
                    onChange={(e) => {
                      setCPage(1);
                      setCHasAtt(e.target.value);
                    }}
                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs bg-white"
                  >
                    <option value="">Attachments: Any</option>
                    <option value="yes">With Attachments</option>
                    <option value="no">No Attachments</option>
                  </select>
                  <input
                    type="date"
                    value={cDateFrom}
                    onChange={(e) => {
                      setCPage(1);
                      setCDateFrom(e.target.value);
                    }}
                    aria-label="Date from"
                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <input
                    type="date"
                    value={cDateTo}
                    onChange={(e) => {
                      setCPage(1);
                      setCDateTo(e.target.value);
                    }}
                    aria-label="Date to"
                    className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
              </div>

              {/* Complaints Table */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                {cLoading ? (
                  <div className="p-10 flex justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#172C62]" />
                  </div>
                ) : complaintsData.items.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-500">
                    No complaints match your current filter selection.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                        <tr>
                          <th className="px-4 py-3">Complaint ID</th>
                          <th className="px-4 py-3">Category</th>
                          <th className="px-4 py-3">Problem Type</th>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Location</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Files</th>
                          <th className="px-4 py-3">Department</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {complaintsData.items.map((c) => {
                          const st = STATUS_LABELS[c.status] || { en: c.status, colorClass: 'bg-slate-100 text-slate-700' };
                          return (
                            <tr key={c.id} className="hover:bg-slate-50">
                              <td className="px-4 py-3 font-mono-tabular font-semibold text-[#172C62] whitespace-nowrap">
                                {c.complaintNumber}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">{c.category}</td>
                              <td className="px-4 py-3 max-w-[160px] truncate">{c.problemType}</td>
                              <td className="px-4 py-3 tabular-nums whitespace-nowrap">
                                {new Date(c.createdAt).toLocaleDateString()}
                              </td>
                              <td className="px-4 py-3">
                                {c.locality}, {c.city}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={`px-2 py-0.5 rounded font-semibold ${st.colorClass}`}>{st.en}</span>
                              </td>
                              <td className="px-4 py-3 tabular-nums">
                                <span className="inline-flex items-center gap-1 text-slate-600">
                                  <Paperclip className="w-3 h-3" aria-hidden="true" />
                                  {c.attachmentCount}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-slate-600">{c.departmentName || 'Unassigned'}</td>
                              <td className="px-4 py-3 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setSelectedComplaintId(c.id)}
                                  className="px-3 py-1 rounded bg-[#172C62] text-white font-semibold hover:bg-[#10204A] cursor-pointer"
                                >
                                  View / Manage
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {complaintsData.totalPages > 1 && (
                  <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs">
                    <span>
                      Page {cPage} of {complaintsData.totalPages} ({complaintsData.total} records)
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={cPage <= 1}
                        onClick={() => setCPage((p) => p - 1)}
                        className="px-3 py-1 border rounded disabled:opacity-40 cursor-pointer"
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        disabled={cPage >= complaintsData.totalPages}
                        onClick={() => setCPage((p) => p + 1)}
                        className="px-3 py-1 border rounded disabled:opacity-40 cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : section === 'waste_requests' ? (
            <WasteManagementPanel
              authToken={authToken}
              userRole={teamUser.role}
              partners={partners}
              onUpdated={loadReferenceLookups}
            />
          ) : section === 'contact_messages' ? (
            <ContactMessagesPanel authToken={authToken} userRole={teamUser.role} />
          ) : section === 'feedback' ? (
            <FeedbackPanel authToken={authToken} userRole={teamUser.role} />
          ) : section === 'partner_applications' ? (
            <PartnerApplicationsPanel
              authToken={authToken}
              userRole={teamUser.role}
              onRefreshBootstrap={() => {
                loadReferenceLookups();
                refreshPublicBootstrap();
              }}
            />
          ) : section === 'announcements' ? (
            <AnnouncementsPanel
              authToken={authToken}
              userRole={teamUser.role}
              onRefreshBootstrap={refreshPublicBootstrap}
            />
          ) : section === 'departments' ? (
            <DepartmentsPanel
              authToken={authToken}
              userRole={teamUser.role}
              onRefreshBootstrap={loadReferenceLookups}
            />
          ) : section === 'processing_partners' ? (
            <ProcessingPartnersPanel
              authToken={authToken}
              userRole={teamUser.role}
              onRefreshBootstrap={() => {
                loadReferenceLookups();
                refreshPublicBootstrap();
              }}
            />
          ) : section === 'reports' ? (
            <ReportsPanel authToken={authToken} userRole={teamUser.role} />
          ) : section === 'team_management' ? (
            <TeamManagementPanel authToken={authToken} userRole={teamUser.role} />
          ) : section === 'activity_logs' ? (
            <ActivityLogsPanel authToken={authToken} userRole={teamUser.role} />
          ) : section === 'website_settings' ? (
            <WebsiteSettingsPanel
              authToken={authToken}
              userRole={teamUser.role}
              onRefreshBootstrap={refreshPublicBootstrap}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
};

import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  Loader2,
  Send,
  X,
} from 'lucide-react';
import { STATUS_LABELS } from '../../i18n/translations.ts';
import { LeafletMap } from '../../components/LeafletMap.tsx';

interface AttachmentItem {
  id: number;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  fileRole: string;
  createdAt: string;
}

interface ComplaintDetailProps {
  complaintId: number;
  authToken: string;
  userRole: string;
  userFullName: string;
  departments: Array<{ id: number; name: string; code: string; isExternalPending: boolean }>;
  onBack: () => void;
  onUpdated: () => void;
}

export const ComplaintDetailView: React.FC<ComplaintDetailProps> = ({
  complaintId,
  authToken,
  userRole,
  userFullName,
  departments,
  onBack,
  onUpdated,
}) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedDept, setSelectedDept] = useState<string>('');
  const [nextStatus, setNextStatus] = useState<string>('under_verification');
  const [statusNote, setStatusNote] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [saving, setSaving] = useState(false);

  // Preview modal for signed private attachments
  const [previewItem, setPreviewItem] = useState<{
    url: string;
    mimeType: string;
    filename: string;
  } | null>(null);

  // Mark as Solved modal
  const [solveOpen, setSolveOpen] = useState(false);
  const [resDesc, setResDesc] = useState('');
  const [resDate, setResDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [resConfirmed, setResConfirmed] = useState(false);
  const [resFiles, setResFiles] = useState<File[]>([]);

  const canMutate = ['super_admin', 'admin', 'complaint_manager'].includes(userRole);
  const canAddNote = ['super_admin', 'admin', 'complaint_manager', 'waste_manager'].includes(userRole);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch(`/api/team/complaints/${complaintId}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const json = await resp.json();
      if (!resp.ok) setError(json.error || 'Failed to load complaint details.');
      else {
        setData(json);
        setSelectedDept(json.complaint.assignedDepartmentId ? String(json.complaint.assignedDepartmentId) : '');
      }
    } catch {
      setError('Network error loading complaint details.');
    } finally {
      setLoading(false);
    }
  }, [complaintId, authToken]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const fetchSignedUrl = async (attId: number, disposition: 'inline' | 'attachment'): Promise<string | null> => {
    const resp = await fetch(`/api/team/attachments/complaint/${attId}/signed-url?disposition=${disposition}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (!resp.ok) return null;
    const json = await resp.json();
    return json.url;
  };

  const handlePreview = async (att: AttachmentItem) => {
    const url = await fetchSignedUrl(att.id, 'inline');
    if (url) {
      setPreviewItem({ url, mimeType: att.mimeType, filename: att.originalFilename });
    }
  };

  const handleDownload = async (att: AttachmentItem) => {
    const url = await fetchSignedUrl(att.id, 'attachment');
    if (url) {
      const a = document.createElement('a');
      a.href = url;
      a.download = att.originalFilename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  };

  const handleDownloadAll = async (attachments: AttachmentItem[]) => {
    for (const att of attachments) {
      await handleDownload(att);
    }
  };

  const handleAssignDept = async () => {
    if (!selectedDept || saving) return;
    setSaving(true);
    setError(null);
    try {
      const resp = await fetch(`/api/team/complaints/${complaintId}/assign`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ departmentId: Number(selectedDept) }),
      });
      const json = await resp.json();
      if (!resp.ok) setError(json.error || 'Failed to assign department.');
      else {
        await loadDetail();
        onUpdated();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const resp = await fetch(`/api/team/complaints/${complaintId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({
          status: nextStatus,
          internalNote: statusNote,
          rejectionReason,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) setError(json.error || 'Failed to update status.');
      else {
        setStatusNote('');
        setRejectionReason('');
        await loadDetail();
        onUpdated();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim() || saving) return;
    setSaving(true);
    try {
      const resp = await fetch(`/api/team/complaints/${complaintId}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ note: noteInput }),
      });
      if (resp.ok) {
        setNoteInput('');
        await loadDetail();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resConfirmed || saving) return;
    setSaving(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('resolutionDescription', resDesc);
      fd.append('resolutionDate', resDate);
      fd.append('confirmed', 'true');
      for (const f of resFiles) fd.append('resolutionFiles', f);

      const resp = await fetch(`/api/team/complaints/${complaintId}/solve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
        body: fd,
      });
      const json = await resp.json();
      if (!resp.ok) setError(json.error || 'Unable to mark complaint as solved.');
      else {
        setSolveOpen(false);
        setResDesc('');
        setResConfirmed(false);
        setResFiles([]);
        await loadDetail();
        onUpdated();
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 flex justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#172C62]" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-6 bg-white border border-slate-200 rounded-xl">
        <p className="text-sm text-rose-700">{error || 'Complaint not found.'}</p>
        <button type="button" onClick={onBack} className="mt-4 text-sm font-semibold text-[#172C62] underline">
          Back to list
        </button>
      </div>
    );
  }

  const { complaint, department, resolvedBy, attachments, statusHistory, internalNotes } = data;
  const stInfo = STATUS_LABELS[complaint.status] || { en: complaint.status, colorClass: 'bg-slate-100 text-slate-700' };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>
          <div>
            <div className="font-mono-tabular font-bold text-lg text-[#172C62]">
              {complaint.complaintNumber}
            </div>
            <div className="text-xs text-slate-500">
              {complaint.category} &middot; {complaint.problemType} &middot; Submitted{' '}
              {new Date(complaint.createdAt).toLocaleString()}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className={`px-3 py-1 rounded text-xs font-bold ${stInfo.colorClass}`}>{stInfo.en}</span>
          {canMutate && complaint.status !== 'solved' && (
            <button
              type="button"
              onClick={() => setSolveOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-bold cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>MARK AS SOLVED</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-sm">{error}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 8 cols: Original Submission + Attachments + Resolution + Notes */}
        <div className="lg:col-span-8 space-y-6">
          {/* Original Citizen Submission */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display font-bold text-base text-[#172C62] border-b border-slate-200 pb-2">
              Original Citizen Description (Preserved Verbatim)
            </h2>
            <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed bg-slate-50 p-4 rounded-lg border border-slate-200">
              {complaint.description}
            </p>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm pt-2">
              <div>
                <dt className="text-xs font-semibold text-slate-500 uppercase">Street Address</dt>
                <dd className="mt-0.5 text-slate-900">{complaint.address}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-slate-500 uppercase">Locality / Ward</dt>
                <dd className="mt-0.5 text-slate-900">{complaint.locality}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-slate-500 uppercase">City &amp; State</dt>
                <dd className="mt-0.5 text-slate-900">
                  {complaint.city}, {complaint.state}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-slate-500 uppercase">PIN Code</dt>
                <dd className="mt-0.5 font-mono-tabular text-slate-900">{complaint.pinCode}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-slate-500 uppercase">Citizen Name (Optional)</dt>
                <dd className="mt-0.5 text-slate-900">{complaint.citizenName || 'Not provided'}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-slate-500 uppercase">Phone / Email (Optional)</dt>
                <dd className="mt-0.5 text-slate-900">
                  {complaint.citizenPhone || 'No phone'} &middot; {complaint.citizenEmail || 'No email'}
                </dd>
              </div>
            </dl>

            {complaint.latitude !== null && complaint.longitude !== null && (
              <div className="pt-2">
                <div className="text-xs font-semibold text-slate-500 uppercase mb-2">
                  GPS Coordinates ({complaint.latitude.toFixed(5)}, {complaint.longitude.toFixed(5)})
                </div>
                <LeafletMap
                  mode="markers"
                  markers={[
                    {
                      id: complaint.id,
                      latitude: complaint.latitude,
                      longitude: complaint.longitude,
                      title: complaint.complaintNumber,
                      subtitle: complaint.locality,
                      color: '#710044',
                    },
                  ]}
                  heightClass="h-48"
                />
              </div>
            )}
          </div>

          {/* Attachments Viewer */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h2 className="font-display font-bold text-base text-[#172C62]">
                Private Attachments ({attachments.length})
              </h2>
              {attachments.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDownloadAll(attachments)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#710044] hover:underline cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download All</span>
                </button>
              )}
            </div>

            {attachments.length === 0 ? (
              <p className="text-sm text-slate-500">No photographs or PDFs were attached to this complaint.</p>
            ) : (
              <ul className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                {attachments.map((att: AttachmentItem) => (
                  <li key={att.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                    <div className="flex items-center gap-3 min-w-0">
                      {att.mimeType === 'application/pdf' ? (
                        <FileText className="w-5 h-5 text-rose-600 shrink-0" aria-hidden="true" />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-sky-600 shrink-0" aria-hidden="true" />
                      )}
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 truncate">{att.originalFilename}</div>
                        <div className="text-xs text-slate-500 tabular-nums">
                          {att.mimeType} &middot; {(att.fileSize / 1024).toFixed(1)} KB &middot;{' '}
                          {att.fileRole === 'resolution' ? 'Resolution Proof' : 'Citizen Evidence'} &middot;{' '}
                          {new Date(att.createdAt).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handlePreview(att)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Preview</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownload(att)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#172C62] text-white text-xs font-semibold hover:bg-[#10204A] cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Download</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Verified Resolution Details */}
          {complaint.status === 'solved' && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 space-y-2">
              <h2 className="font-display font-bold text-base text-emerald-950">
                Verified Resolution Record
              </h2>
              <p className="text-sm text-emerald-900 whitespace-pre-wrap">{complaint.resolutionDescription}</p>
              <div className="text-xs text-emerald-800 pt-1 tabular-nums">
                Resolved on {complaint.resolutionDate ? new Date(complaint.resolutionDate).toLocaleDateString() : 'N/A'} by{' '}
                {resolvedBy?.fullName || 'Authorised Team Member'}
              </div>
            </div>
          )}

          {/* Private Internal Notes */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display font-bold text-base text-[#172C62] border-b border-slate-200 pb-2">
              Private Internal Team Notes
            </h2>
            {canAddNote && (
              <form onSubmit={handleAddNote} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add a private team observation (never visible to citizens)..."
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  className="flex-1 rounded-md border border-slate-300 px-3.5 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={saving || !noteInput.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#710044] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Save Note</span>
                </button>
              </form>
            )}
            <div className="space-y-2.5">
              {internalNotes.length === 0 ? (
                <p className="text-xs text-slate-500">No internal notes recorded yet.</p>
              ) : (
                internalNotes.map((n: any) => (
                  <div key={n.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-sm">
                    <div className="text-xs text-slate-500 mb-1">
                      <strong className="text-slate-800">{n.authorName}</strong> ({n.authorRole}) &middot;{' '}
                      {new Date(n.createdAt).toLocaleString()}
                    </div>
                    <p className="text-slate-800">{n.note}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right 4 cols: Department Assignment + Status Actions + Status History */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="font-display font-bold text-sm text-[#172C62] uppercase tracking-wider">
              Department Assignment
            </h3>
            <div className="text-xs text-slate-600">
              Current Desk: <strong>{department ? `${department.name} (${department.code})` : 'Unassigned'}</strong>
            </div>
            {department?.isExternalPending && (
              <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded p-2.5">
                External municipal API cooperation is currently pending for this desk.
              </div>
            )}
            {canMutate && (
              <div className="space-y-2">
                <select
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">Select department...</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAssignDept}
                  disabled={!selectedDept || saving}
                  className="w-full py-2 rounded-md bg-[#172C62] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  Assign Department
                </button>
              </div>
            )}
          </div>

          {canMutate && (
            <form onSubmit={handleStatusUpdate} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="font-display font-bold text-sm text-[#172C62] uppercase tracking-wider">
                Update Status
              </h3>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="under_verification">Under Verification</option>
                <option value="verified">Verified</option>
                <option value="forwarded">Forwarded</option>
                <option value="action_in_progress">Action in Progress</option>
                <option value="rejected">Rejected (Reason Required)</option>
                <option value="reopened">Reopened</option>
              </select>
              {nextStatus === 'rejected' && (
                <textarea
                  rows={2}
                  required
                  placeholder="Required rejection reason..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs"
                />
              )}
              <textarea
                rows={2}
                placeholder="Optional internal status remark..."
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2 rounded-md bg-[#710044] hover:bg-[#50002F] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                Record Status Update
              </button>
            </form>
          )}

          {/* Status History */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="font-display font-bold text-sm text-[#172C62] uppercase tracking-wider">
              Status History
            </h3>
            <ul className="space-y-3">
              {statusHistory.map((h: any) => (
                <li key={h.id} className="text-xs border-b border-slate-100 pb-2.5 last:border-0">
                  <div className="font-semibold text-slate-900">
                    {h.previousStatus ? `${h.previousStatus} → ${h.newStatus}` : h.newStatus}
                  </div>
                  <div className="text-slate-600 mt-0.5">{h.publicSafeMessage}</div>
                  {h.internalNote && <div className="text-slate-500 italic mt-0.5">Note: {h.internalNote}</div>}
                  <div className="text-slate-400 mt-1 tabular-nums">
                    {h.actingUserName} &middot; {new Date(h.createdAt).toLocaleString()}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Signed Private Preview Modal */}
      {previewItem && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
              <span className="font-semibold text-sm text-slate-900 truncate">{previewItem.filename}</span>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="p-1.5 rounded hover:bg-slate-100 cursor-pointer"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-4 bg-slate-100 flex items-center justify-center">
              {previewItem.mimeType === 'application/pdf' ? (
                <iframe src={previewItem.url} title={previewItem.filename} className="w-full h-[70vh] bg-white rounded border" />
              ) : (
                <img src={previewItem.url} alt={previewItem.filename} className="max-h-[75vh] object-contain rounded" />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mark as Solved Modal */}
      {solveOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleSolveSubmit}
            className="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 border border-slate-200 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display font-bold text-lg text-[#0F766E]">
                Confirm Verified Complaint Resolution
              </h3>
              <button type="button" onClick={() => setSolveOpen(false)} className="p-1 text-slate-500 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Responsible Team Member: <strong>{userFullName}</strong>
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">Resolution Date *</label>
              <input
                type="date"
                required
                value={resDate}
                onChange={(e) => setResDate(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">
                Verified Resolution Description *
              </label>
              <textarea
                rows={4}
                required
                minLength={10}
                placeholder="Describe verified actions taken and confirmation evidence..."
                value={resDesc}
                onChange={(e) => setResDesc(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">
                Optional Resolution Proof (JPG/PNG/PDF)
              </label>
              <input
                type="file"
                multiple
                accept=".jpg,.jpeg,.png,.pdf"
                onChange={(e) => setResFiles(Array.from(e.target.files || []))}
                className="text-xs text-slate-700"
              />
            </div>
            <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={resConfirmed}
                onChange={(e) => setResConfirmed(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I confirm this complaint has verified resolution evidence and should be marked Solved.
              </span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSolveOpen(false)}
                className="px-4 py-2 rounded-md border border-slate-300 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!resConfirmed || saving}
                className="px-4 py-2 rounded-md bg-[#0F766E] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Confirm & Mark Solved'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

import React, { useCallback, useEffect, useState } from 'react';
import { Download, Eye, Loader2, X } from 'lucide-react';
import { STATUS_LABELS } from '../../i18n/translations.ts';

interface WasteManagementProps {
  authToken: string;
  userRole: string;
  partners: Array<{ id: number; name: string; isVerified: boolean; servicesSupported: string }>;
  onUpdated: () => void;
}

export const WasteManagementPanel: React.FC<WasteManagementProps> = ({
  authToken,
  userRole,
  partners,
  onUpdated,
}) => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQ, setSearchQ] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [selectedDetail, setSelectedDetail] = useState<any>(null);
  const [actionStatus, setActionStatus] = useState('under_review');
  const [partnerId, setPartnerId] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [processingMethod, setProcessingMethod] = useState('composting');
  const [rejectionReason, setRejectionReason] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{ url: string; mimeType: string; name: string } | null>(null);

  const canMutate = ['super_admin', 'admin', 'waste_manager'].includes(userRole);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: '12' });
      if (categoryFilter) params.set('category', categoryFilter);
      if (statusFilter) params.set('status', statusFilter);
      if (searchQ) params.set('q', searchQ);

      const resp = await fetch(`/api/team/waste-requests?${params.toString()}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const json = await resp.json();
      if (resp.ok) {
        setItems(json.items || []);
        setTotalPages(json.totalPages || 1);
      }
    } finally {
      setLoading(false);
    }
  }, [authToken, page, categoryFilter, statusFilter, searchQ]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const openDetail = async (id: number) => {
    setError(null);
    const resp = await fetch(`/api/team/waste-requests/${id}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (resp.ok) {
      const json = await resp.json();
      setSelectedDetail(json);
      setActionStatus(json.request.status);
      setPartnerId(json.request.assignedPartnerId ? String(json.request.assignedPartnerId) : '');
      setScheduledDate(json.request.scheduledCollectionDate || '');
      setProcessingMethod(json.request.processingMethod || 'composting');
    }
  };

  const getSignedUrl = async (attId: number, disposition: 'inline' | 'attachment') => {
    const resp = await fetch(`/api/team/attachments/waste/${attId}/signed-url?disposition=${disposition}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (!resp.ok) return null;
    const json = await resp.json();
    return json.url as string;
  };

  const handleActionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDetail || saving) return;
    setSaving(true);
    setError(null);
    try {
      const resp = await fetch(`/api/team/waste-requests/${selectedDetail.request.id}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({
          status: actionStatus,
          assignedPartnerId: partnerId ? Number(partnerId) : null,
          scheduledCollectionDate: scheduledDate || null,
          processingMethod: processingMethod || null,
          rejectionReason: rejectionReason || null,
          notes: notes || null,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) setError(json.error || 'Failed to update waste request.');
      else {
        setNotes('');
        await openDetail(selectedDetail.request.id);
        await loadList();
        onUpdated();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap gap-3 items-center justify-between">
        <div>
          <h2 className="font-display font-bold text-xl text-[#172C62]">Waste Request Management</h2>
          <p className="text-xs text-slate-500">
            Verify OrganicConnect &amp; AnimalWaste Connect suitability, assign verified partners, and log collection/processing.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            placeholder="Search Ref, Type, Locality..."
            value={searchQ}
            onChange={(e) => {
              setPage(1);
              setSearchQ(e.target.value);
            }}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-xs"
          />
          <select
            value={categoryFilter}
            onChange={(e) => {
              setPage(1);
              setCategoryFilter(e.target.value);
            }}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-xs bg-white"
          >
            <option value="">All Waste Streams</option>
            <option value="organic_connect">OrganicConnect</option>
            <option value="animal_waste_connect">AnimalWaste Connect</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-xs bg-white"
          >
            <option value="">All Statuses</option>
            <option value="received">Received</option>
            <option value="under_review">Under Review</option>
            <option value="verified">Verified</option>
            <option value="partner_assigned">Partner Assigned</option>
            <option value="collection_scheduled">Collection Scheduled</option>
            <option value="collected">Collected</option>
            <option value="processing">Processing</option>
            <option value="completed">Completed</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#172C62]" />
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No waste requests match the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3">Request ID</th>
                  <th className="px-4 py-3">Stream</th>
                  <th className="px-4 py-3">Waste Type</th>
                  <th className="px-4 py-3">Quantity</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Partner</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((w) => {
                  const st = STATUS_LABELS[w.status] || { en: w.status, colorClass: 'bg-slate-100 text-slate-700' };
                  return (
                    <tr key={w.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono-tabular font-semibold text-[#172C62]">{w.requestNumber}</td>
                      <td className="px-4 py-3">{w.category === 'organic_connect' ? 'OrganicConnect' : 'AnimalWaste'}</td>
                      <td className="px-4 py-3">{w.wasteType}</td>
                      <td className="px-4 py-3 tabular-nums">
                        {w.approximateQuantity} {w.unit}
                      </td>
                      <td className="px-4 py-3">
                        {w.locality}, {w.city}
                      </td>
                      <td className="px-4 py-3">{w.partnerName || 'Unassigned'}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded font-semibold ${st.colorClass}`}>{st.en}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openDetail(w.id)}
                          className="px-2.5 py-1 rounded border border-slate-300 font-semibold text-[#172C62] hover:bg-slate-100 cursor-pointer"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 border rounded disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 border rounded disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Waste Detail & Action Drawer/Modal */}
      {selectedDetail && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="font-mono-tabular font-bold text-lg text-[#172C62]">
                  {selectedDetail.request.requestNumber}
                </div>
                <div className="text-xs text-slate-500">
                  {selectedDetail.request.wasteType} &middot; {selectedDetail.request.approximateQuantity}{' '}
                  {selectedDetail.request.unit}
                </div>
              </div>
              <button type="button" onClick={() => setSelectedDetail(null)} className="p-1.5 rounded hover:bg-slate-100 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && <div className="p-3 rounded bg-rose-50 border border-rose-200 text-rose-900 text-xs">{error}</div>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-lg border border-slate-200">
              <div>
                <strong>Address:</strong> {selectedDetail.request.address}, {selectedDetail.request.locality},{' '}
                {selectedDetail.request.city} - {selectedDetail.request.pinCode}
              </div>
              <div>
                <strong>Frequency / Available:</strong> {selectedDetail.request.collectionFrequency || 'N/A'} &middot;{' '}
                {selectedDetail.request.availableCollectionDate || 'Flexible'}
              </div>
              <div className="sm:col-span-2">
                <strong>Citizen Description:</strong> {selectedDetail.request.description}
              </div>
              <div>
                <strong>Contact:</strong> {selectedDetail.request.citizenName || 'N/A'} &middot;{' '}
                {selectedDetail.request.citizenPhone || 'N/A'} &middot; {selectedDetail.request.citizenEmail || 'N/A'}
              </div>
            </div>

            {/* Attachments */}
            <div>
              <h4 className="text-xs font-bold uppercase text-slate-600 mb-2">
                Attachments ({selectedDetail.attachments.length})
              </h4>
              {selectedDetail.attachments.length === 0 ? (
                <p className="text-xs text-slate-500">None attached.</p>
              ) : (
                <div className="space-y-2">
                  {selectedDetail.attachments.map((att: any) => (
                    <div key={att.id} className="flex items-center justify-between text-xs border border-slate-200 rounded p-2.5">
                      <span>
                        {att.originalFilename} ({(att.fileSize / 1024).toFixed(1)} KB)
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const url = await getSignedUrl(att.id, 'inline');
                            if (url) setPreviewDoc({ url, mimeType: att.mimeType, name: att.originalFilename });
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 border rounded cursor-pointer"
                        >
                          <Eye className="w-3 h-3" /> Preview
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const url = await getSignedUrl(att.id, 'attachment');
                            if (url) {
                              const a = document.createElement('a');
                              a.href = url;
                              a.download = att.originalFilename;
                              a.click();
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-[#172C62] text-white rounded cursor-pointer"
                        >
                          <Download className="w-3 h-3" /> Download
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {canMutate && (
              <form onSubmit={handleActionSubmit} className="border-t border-slate-200 pt-4 space-y-3">
                <h4 className="text-xs font-bold uppercase text-[#172C62]">Update Verification &amp; Processing Stage</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Stage / Status</label>
                    <select
                      value={actionStatus}
                      onChange={(e) => setActionStatus(e.target.value)}
                      className="w-full rounded border border-slate-300 px-3 py-2 text-xs bg-white"
                    >
                      <option value="under_review">Under Review</option>
                      <option value="verified">Verified (Suitable)</option>
                      <option value="partner_assigned">Partner Assigned</option>
                      <option value="collection_scheduled">Collection Scheduled</option>
                      <option value="collected">Collected</option>
                      <option value="processing">Processing</option>
                      <option value="completed">Completed</option>
                      <option value="rejected">Rejected (Unsuitable)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Verified Processing Partner</label>
                    <select
                      value={partnerId}
                      onChange={(e) => setPartnerId(e.target.value)}
                      className="w-full rounded border border-slate-300 px-3 py-2 text-xs bg-white"
                    >
                      <option value="">Select partner...</option>
                      {partners.filter((p) => p.isVerified).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Scheduled Collection Date</label>
                    <input
                      type="date"
                      value={scheduledDate}
                      onChange={(e) => setScheduledDate(e.target.value)}
                      className="w-full rounded border border-slate-300 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Processing Method</label>
                    <select
                      value={processingMethod}
                      onChange={(e) => setProcessingMethod(e.target.value)}
                      className="w-full rounded border border-slate-300 px-3 py-2 text-xs bg-white"
                    >
                      <option value="composting">Composting</option>
                      <option value="biogas">Biogas Production</option>
                      <option value="vermicompost">Vermicomposting</option>
                      <option value="other_approved">Other Approved Method</option>
                    </select>
                  </div>
                </div>
                {actionStatus === 'rejected' && (
                  <input
                    type="text"
                    required
                    placeholder="Required rejection reason (e.g. contaminated with plastics)..."
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="w-full rounded border border-slate-300 px-3 py-2 text-xs"
                  />
                )}
                <input
                  type="text"
                  placeholder="Collection/processing notes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded bg-[#16A34A] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Waste Action'}
                </button>
              </form>
            )}

            {/* Collection History */}
            <div className="border-t border-slate-200 pt-3">
              <h4 className="text-xs font-bold uppercase text-slate-600 mb-2">Collection &amp; Processing History</h4>
              <ul className="space-y-1.5 text-xs text-slate-700">
                {selectedDetail.history.map((h: any) => (
                  <li key={h.id}>
                    <strong>{h.newStatus}</strong> &mdash; {h.notes} ({new Date(h.createdAt).toLocaleString()})
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {previewDoc && (
        <div className="fixed inset-0 z-[60] bg-black/75 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-3xl w-full p-4 space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm font-semibold">{previewDoc.name}</span>
              <button type="button" onClick={() => setPreviewDoc(null)} className="p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            {previewDoc.mimeType === 'application/pdf' ? (
              <iframe src={previewDoc.url} title={previewDoc.name} className="w-full h-[65vh]" />
            ) : (
              <img src={previewDoc.url} alt={previewDoc.name} className="max-h-[70vh] mx-auto object-contain" />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

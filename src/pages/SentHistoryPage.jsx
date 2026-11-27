import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';
import { useToast } from '../components/layout/Toast';
import {
  getCampaignHistory,
  deleteCampaign,
  retryFailedMessages,
  launchCampaign,
  deleteAllCampaigns,
  renameCampaign,
} from '../services/campaignService';

// ─── Improved Stat Card with icon ────────────────────────────────
function StatsCard({ label, value, icon }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow group">
      <div className="w-12 h-12 rounded-full bg-gray-50 border border-gray-100 flex items-center justify-center group-hover:bg-gray-100 transition-colors">
        <i className={`fas ${icon} text-gray-900 text-lg`}></i>
      </div>
      <div>
        <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-0.5">{value}</p>
      </div>
    </div>
  );
}

// ─── Status badge component ──────────────────────────────────────
function StatusBadge({ status }) {
  const statusMap = {
    completed: 'bg-[#111111] text-white border-transparent',
    delivered: 'bg-[#111111] text-white border-transparent',
    scheduled: 'bg-gray-100 text-gray-800 border-gray-200',
    failed: 'bg-red-50 text-red-600 border-red-200',
    cancelled: 'bg-gray-50 text-gray-500 border-gray-200',
    sending: 'bg-gray-200 text-gray-800 border-gray-300',
    draft: 'bg-gray-50 text-gray-600 border-gray-200',
  };
  const label = status === 'completed' ? 'Delivered' : status.charAt(0).toUpperCase() + status.slice(1);
  return (
    <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold border ${statusMap[status] || 'bg-gray-100 text-gray-600'}`}>
      {label}
    </span>
  );
}

export default function SentHistoryPage() {
  const navigate = useNavigate();
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 30;

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteAllModalOpen, setDeleteAllModalOpen] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState(null);

  // Rename modal state
  const [renameModalOpen, setRenameModalOpen] = useState(false);
  const [renameCampaignId, setRenameCampaignId] = useState(null);
  const [newCampaignName, setNewCampaignName] = useState('');

  const showToast = useToast();

  const handleView = (campaignId) => {
    navigate(`/campaigns/${campaignId}`);
  };

  // ─── Fetch campaigns ──────────────────────────────────────────
  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: itemsPerPage };
      if (statusFilter !== 'all') params.status = statusFilter;
      if (search.trim()) params.search = search;

      const res = await getCampaignHistory(params);
      const data = res.data || res;
      setCampaigns(data.campaigns || []);
      setTotalCount(data.total || 0);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      showToast('error', 'Failed to load history', err.response?.data?.message || err.message);
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, showToast]);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  // ─── Delete single campaign ──────────────────────────────────
  const confirmDelete = async () => {
    if (!selectedCampaign) return;
    try {
      await deleteCampaign(selectedCampaign._id);
      showToast('success', 'Deleted', `"${selectedCampaign.name}" removed.`);
      await fetchCampaigns();
    } catch (err) {
      showToast('error', 'Delete failed', err.response?.data?.message || err.message);
    }
    setDeleteModalOpen(false);
    setSelectedCampaign(null);
  };

  // ─── Delete ALL campaigns ────────────────────────────────────
  const confirmDeleteAll = async () => {
    try {
      await deleteAllCampaigns();
      showToast('success', 'All Deleted', 'All campaigns and QR images have been removed.');
      setPage(1);
      setTimeout(() => { fetchCampaigns(); }, 100);
    } catch (err) {
      showToast('error', 'Delete all failed', err.response?.data?.message || err.message);
    }
    setDeleteAllModalOpen(false);
  };

  // ─── Open campaign in builder for editing ──────────────────────
  const openInCampaignBuilder = (campaign) => {
    navigate('/', { state: { campaignToLoad: campaign } });
  };

  // ─── Rename functions ─────────────────────────────────────────
  const openRenameModal = (campaign) => {
    setRenameCampaignId(campaign._id);
    setNewCampaignName(campaign.name);
    setRenameModalOpen(true);
  };

  const confirmRename = async () => {
    if (!newCampaignName.trim()) {
      showToast('warning', 'Name required', 'Please enter a campaign name.');
      return;
    }
    try {
      await renameCampaign(renameCampaignId, newCampaignName);
      showToast('success', 'Renamed', 'Campaign name updated.');
      fetchCampaigns();
    } catch (err) {
      showToast('error', 'Rename failed', err.response?.data?.message || err.message);
    }
    setRenameModalOpen(false);
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <i className="fas fa-circle-notch fa-spin text-3xl text-gray-400"></i>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-5 bg-gray-50/50">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header & Filters */}
        <div className="flex flex-wrap justify-between items-end gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-3 tracking-tight">
              <span className="bg-gray-100 text-gray-900 p-2.5 rounded-xl border border-gray-200">
                <i className="fas fa-history"></i>
              </span>
              Sent History
            </h1>
            <p className="text-sm text-gray-500 mt-2">
              View, edit, retry failures, and resend campaigns.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              placeholder="Search campaigns..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm w-64 focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all bg-white"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all bg-white"
            >
              <option value="all">All Status</option>
              <option value="completed">Delivered</option>
              <option value="scheduled">Scheduled</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            {totalCount > 0 && (
              <button
                onClick={() => setDeleteAllModalOpen(true)}
                className="bg-white border border-gray-200 text-red-600 hover:bg-red-50 hover:border-red-200 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-sm flex items-center gap-2"
              >
                <i className="fas fa-trash-alt"></i> Delete All
              </button>
            )}
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard label="Total Campaigns" value={totalCount} icon="fa-inbox" />
          <StatsCard label="Delivered" value={campaigns.filter(c => c.status === 'completed').length} icon="fa-check-circle" />
          <StatsCard label="Failed" value={campaigns.filter(c => c.status === 'failed').length} icon="fa-exclamation-circle" />
          <StatsCard label="Scheduled" value={campaigns.filter(c => c.status === 'scheduled').length} icon="fa-clock" />
        </div>

        {/* Campaign Table */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm text-left whitespace-nowrap">
              <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-200">
                <tr>
                  <th className="px-5 py-4">Campaign</th>
                  <th className="px-5 py-4">Template</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Recipients</th>
                  <th className="px-5 py-4">Delivered</th>
                  <th className="px-5 py-4">Failed</th>
                  <th className="px-5 py-4">Success Rate</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {campaigns.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="px-5 py-12 text-center text-gray-400">
                      <i className="fas fa-inbox text-4xl mb-3 block text-gray-300"></i>
                      <p className="font-medium">No campaigns found.</p>
                    </td>
                  </tr>
                ) : (
                  campaigns.map((c) => {
                    const recipCount = Array.isArray(c.recipients) ? c.recipients.length : c.recipients || 0;
                    const delivered = c.delivered || 0;
                    const failed = c.failed || 0;
                    const successRate = recipCount > 0 ? Math.round((delivered / recipCount) * 100) : 0;

                    return (
                      <tr key={c._id} className="hover:bg-gray-50/80 transition-colors group">
                        <td className="px-5 py-4 font-semibold text-gray-900">{c.name}</td>
                        <td className="px-5 py-4 text-gray-600">{c.templateName || c.template || '—'}</td>
                        <td className="px-5 py-4 text-gray-500 text-xs">{new Date(c.createdAt).toLocaleDateString()}</td>
                        <td className="px-5 py-4 text-gray-800 font-medium">{recipCount}</td>
                        <td className="px-5 py-4 text-gray-900 font-medium">{delivered}</td>
                        <td className="px-5 py-4 text-red-500 font-medium">{failed}</td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${successRate >= 80 ? 'bg-black' : successRate >= 50 ? 'bg-gray-500' : 'bg-red-400'}`}
                                style={{ width: `${successRate}%` }}
                              ></div>
                            </div>
                            <span className="text-xs text-gray-500 font-medium">{successRate}%</span>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="flex items-center justify-end gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => openRenameModal(c)}
                              className="text-gray-400 hover:text-gray-900 p-2 rounded-lg hover:bg-gray-200 transition-colors"
                              title="Rename campaign"
                            >
                              <i className="fas fa-pen"></i>
                            </button>
                            <button
                              onClick={() => openInCampaignBuilder(c)}
                              className="text-gray-400 hover:text-gray-900 p-2 rounded-lg hover:bg-gray-200 transition-colors"
                              title="Edit & Resend"
                            >
                              <i className="fas fa-edit"></i>
                            </button>
                            <button
                              onClick={() => handleView(c._id)}
                              className="text-gray-400 hover:text-gray-900 p-2 rounded-lg hover:bg-gray-200 transition-colors"
                              title="View details"
                            >
                              <i className="fas fa-eye"></i>
                            </button>
                            <button
                              onClick={() => {
                                setSelectedCampaign(c);
                                setDeleteModalOpen(true);
                              }}
                              className="text-gray-400 hover:text-red-500 p-2 rounded-lg hover:bg-red-50 transition-colors"
                              title="Delete"
                            >
                              <i className="fas fa-trash-alt"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-5 py-3 bg-white border border-gray-200 rounded-xl text-xs text-gray-500 shadow-sm">
          <span>Page {page} of {totalPages} (total {totalCount} campaigns)</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="px-3 py-1.5 border border-gray-200 rounded-lg bg-white hover:bg-gray-50 disabled:opacity-40 transition-colors font-medium"
            >
              <i className="fas fa-chevron-left"></i>
            </button>
            <span className="font-medium text-gray-900">{page}</span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="px-3 py-1.5 border border-gray-200 rounded-lg bg-white hover:bg-gray-50 disabled:opacity-40 transition-colors font-medium"
            >
              <i className="fas fa-chevron-right"></i>
            </button>
          </div>
        </div>
      </div>

      {/* ========== Rename Modal ========== */}
      <Modal isOpen={renameModalOpen} onClose={() => setRenameModalOpen(false)} title="Rename Campaign">
        <div className="space-y-4">
          <input
            type="text"
            value={newCampaignName}
            onChange={(e) => setNewCampaignName(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all"
            placeholder="Enter new campaign name"
            autoFocus
            onKeyDown={(e) => e.key === 'Enter' && confirmRename()}
          />
          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <Button variant="outline" onClick={() => setRenameModalOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={confirmRename}>Save</Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation (single) */}
      <Modal isOpen={deleteModalOpen} onClose={() => setDeleteModalOpen(false)} title="Delete Campaign?">
        <p className="text-sm text-gray-500 mt-2">This will permanently delete the campaign and all associated QR images from MinIO. This action cannot be undone.</p>
        <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-gray-100">
          <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>Cancel</Button>
          <Button variant="danger" onClick={confirmDelete}>Delete</Button>
        </div>
      </Modal>

      {/* Delete ALL Confirmation */}
      <Modal isOpen={deleteAllModalOpen} onClose={() => setDeleteAllModalOpen(false)} title="Delete ALL Campaigns?">
        <p className="text-sm text-gray-500 mt-2">
          This will permanently delete <strong className="text-gray-900">all campaigns</strong> and all associated QR images from MinIO.
          This action is <span className="text-red-600 font-bold">irreversible</span> and cannot be undone.
        </p>
        <p className="text-xs text-gray-400 mt-2">{totalCount} campaign(s) will be deleted.</p>
        <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-gray-100">
          <Button variant="outline" onClick={() => setDeleteAllModalOpen(false)}>Cancel</Button>
          <Button variant="danger" onClick={confirmDeleteAll}>Delete All</Button>
        </div>
      </Modal>
    </div>
  );
}
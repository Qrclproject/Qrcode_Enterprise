import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getCampaignById, getCampaignMessages } from '../services/campaignService';
import { useToast } from '../components/layout/Toast';
import Modal from '../components/common/Modal';
import MessageThread from '../components/campaign/MessageThread';

// ─── Helpers ──────────────────────────────────────────────────
const normalizePhone = (p) => (p || '').replace(/\D/g, '');

const getRecipientName = (r) => {
  if (!r) return 'Unknown';
  return (
    r.name ||
    r['Attendee Names'] ||
    r['Attendee Name'] ||
    r['Name'] ||
    r['attendeeName'] ||
    r.phone ||
    '—'
  );
};

const getRecipientPhone = (r) => {
  if (!r) return '';
  return r.phone || r['Phone Number'] || r['phoneNumber'] || '';
};

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

export default function MessageLogsPage() {
  const { campaignId } = useParams();
  const navigate = useNavigate();
  const showToast = useToast();

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [directionFilter, setDirectionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  // phone (normalized digits) ➔ recipient name
  const [recipientMap, setRecipientMap] = useState({});

  // ─── Pagination state ────────────────────────────────────
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Reply modal state
  const [replyPhone, setReplyPhone] = useState(null);
  const [showReplyModal, setShowReplyModal] = useState(false);

  // ─── Load campaign once to build the phone ➔ name map ──────
  useEffect(() => {
    const fetchCampaignData = async () => {
      try {
        const res = await getCampaignById(campaignId);
        const campaignData = res.data || res;
        const map = {};
        (campaignData.recipients || []).forEach((r) => {
          const key = normalizePhone(getRecipientPhone(r));
          if (key) map[key] = getRecipientName(r);
        });
        setRecipientMap(map);
      } catch (err) {
        console.error('Failed to load campaign for names:', err);
      }
    };
    if (campaignId) fetchCampaignData();
  }, [campaignId]);

  // ─── Fetch message logs (server-side direction/status filters) ──
  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const filters = {};
      if (directionFilter !== 'all') filters.direction = directionFilter;
      if (statusFilter !== 'all') filters.status = statusFilter;
      
      // 👈 Add a cache-busting timestamp to force fresh data
      filters._t = Date.now(); 

      const res = await getCampaignMessages(campaignId, filters);
      setLogs(res.data || res);
    } catch (err) {
      showToast('error', 'Failed to load logs', err.message);
    } finally {
      setLoading(false);
    }
  }, [campaignId, directionFilter, statusFilter, showToast]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // ─── Client-side search across name + phone digits ─────────
  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;

    const qDigits = q.replace(/\D/g, '');

    return logs.filter((log) => {
      const name = (recipientMap[normalizePhone(log.phone)] || '').toLowerCase();
      if (name && name.includes(q)) return true;

      const phoneDigits = normalizePhone(log.phone);
      if (qDigits && phoneDigits.includes(qDigits)) return true;

      return false;
    });
  }, [logs, search, recipientMap]);

  // ─── Reset to page 1 whenever filters/search/pageSize change ──
  useEffect(() => {
    setCurrentPage(1);
  }, [search, directionFilter, statusFilter, pageSize]);

  // ─── Pagination slice ────────────────────────────────────
  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const paginatedLogs = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredLogs.slice(start, start + pageSize);
  }, [filteredLogs, safePage, pageSize]);

  const rangeStart = filteredLogs.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const rangeEnd = Math.min(safePage * pageSize, filteredLogs.length);

  // ─── Page-number buttons (windowed when many pages) ──────
  const pageNumbers = useMemo(() => {
    const total = totalPages;
    const current = safePage;
    const windowSize = 5;

    if (total <= windowSize + 2) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    const pages = new Set([1, total, current]);
    for (let i = 1; i <= 2; i++) {
      if (current - i > 1) pages.add(current - i);
      if (current + i < total) pages.add(current + i);
    }

    const sorted = [...pages].sort((a, b) => a - b);
    const withEllipsis = [];
    for (let i = 0; i < sorted.length; i++) {
      if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
        withEllipsis.push('…');
      }
      withEllipsis.push(sorted[i]);
    }
    return withEllipsis;
  }, [safePage, totalPages]);

  // ─── UI helpers ─────────────────────────────────────────────
  const statusBadge = (status) => {
    const colors = {
      sent: 'bg-emerald-50 text-emerald-600 border-emerald-200',
      delivered: 'bg-emerald-50 text-emerald-600 border-emerald-200',
      read: 'bg-emerald-50 text-emerald-600 border-emerald-200',
      failed: 'bg-red-50 text-red-600 border-red-200',
      pending: 'bg-gray-100 text-gray-700 border-gray-200',
    };
    return (
      <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold border ${colors[status] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
        {(status || 'unknown').toUpperCase()}
      </span>
    );
  };

  const directionBadge = (direction) => {
    return (
      <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold border ${
        direction === 'incoming' 
          ? 'bg-gray-900 text-white border-transparent' 
          : 'bg-gray-100 text-gray-700 border-gray-200'
      }`}>
        {(direction || 'outgoing').toUpperCase()}
      </span>
    );
  };

  const formatTime = (dateStr) => new Date(dateStr).toLocaleString();

  const openReplyModal = (phone) => {
    setReplyPhone(phone);
    setShowReplyModal(true);
  };

  const closeReplyModal = () => {
    setShowReplyModal(false);
    setReplyPhone(null);
  };

  const goToPage = (p) => {
    if (typeof p !== 'number') return;
    if (p < 1 || p > totalPages) return;
    setCurrentPage(p);
  };

  return (
    <div className="flex-1 overflow-y-auto p-5 bg-gray-50/50">
      <div className="max-w-[1400px] mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="p-2.5 rounded-xl bg-white border border-gray-200 text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-colors shadow-sm"
              title="Go back"
            >
              <i className="fas fa-arrow-left"></i>
            </button>
            <div>
              <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
                <i className="fas fa-list-alt text-gray-900"></i> Message Logs
              </h1>
              <p className="text-sm text-gray-500 mt-0.5">Detailed delivery status for every recipient.</p>
            </div>
          </div>
          
          {/* 👈 Updated Refresh Button with Loading State */}
          <button
            onClick={fetchLogs}
            disabled={loading}
            className="px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-all shadow-sm flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? (
              <><i className="fas fa-circle-notch fa-spin text-gray-400"></i> Refreshing...</>
            ) : (
              <><i className="fas fa-sync-alt"></i> Refresh</>
            )}
          </button>
        </div>

        {/* Filters Toolbar */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-3 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-xs"></i>
            <input
              type="text"
              placeholder="Search by name or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all bg-gray-50 focus:bg-white"
            />
          </div>
          
          <select
            value={directionFilter}
            onChange={(e) => setDirectionFilter(e.target.value)}
            className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all bg-white font-medium"
          >
            <option value="all">All Directions</option>
            <option value="outgoing">Outgoing</option>
            <option value="incoming">Incoming</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all bg-white font-medium"
          >
            <option value="all">All Status</option>
            <option value="sent">Sent</option>
            <option value="failed">Failed</option>
            <option value="pending">Pending</option>
          </select>

          <select
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
            className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all bg-white font-medium ml-auto"
            title="Rows per page"
          >
            {PAGE_SIZE_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n} / page
              </option>
            ))}
          </select>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm text-left whitespace-nowrap">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-medium">
                <tr>
                  <th className="px-5 py-4">Recipient</th>
                  <th className="px-5 py-4">Direction</th>
                  <th className="px-5 py-4">Body</th>
                  <th className="px-5 py-4">Media</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Sent At</th>
                  <th className="px-5 py-4">Updated At</th>
                  <th className="px-5 py-4">Failure Reasons</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading && logs.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="px-5 py-16 text-center">
                      <i className="fas fa-circle-notch fa-spin text-3xl text-gray-400"></i>
                    </td>
                  </tr>
                ) : paginatedLogs.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="px-5 py-16 text-center text-gray-400">
                      <i className="fas fa-inbox text-4xl mb-3 block text-gray-300"></i>
                      <p className="font-medium">
                        {logs.length === 0 ? 'No logs found' : 'No logs match your search'}
                      </p>
                    </td>
                  </tr>
                ) : (
                  paginatedLogs.map((log) => (
                    <tr key={log._id} className="hover:bg-gray-50/80 transition-colors">
                      <td className="px-5 py-4">
                        <div className="font-semibold text-gray-900">
                          {recipientMap[normalizePhone(log.phone)] || 'Unknown Recipient'}
                        </div>
                        <div className="text-xs text-gray-500 font-mono mt-0.5">
                          {log.phone}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        {directionBadge(log.direction)}
                      </td>
                      <td className="px-5 py-4 text-gray-700 max-w-[200px] truncate" title={log.body}>
                        {log.body || '—'}
                      </td>
                      <td className="px-5 py-4">
                        {log.mediaUrl ? (
                          <img
                            src={log.mediaUrl}
                            alt="media"
                            className="w-10 h-10 object-cover rounded-lg border border-gray-200"
                          />
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4">{statusBadge(log.status)}</td>
                      <td className="px-5 py-4 text-xs text-gray-500 font-medium">
                        {formatTime(log.timestamp)}
                      </td>
                      <td className="px-5 py-4 text-xs text-gray-500">
                        {log.updatedAt ? formatTime(log.updatedAt) : '—'}
                        {log.status === 'failed' && log.createdAt !== log.updatedAt && (
                          <span className="ml-1.5 text-red-500" title="Originally accepted, later failed">
                            <i className="fas fa-exclamation-circle"></i>
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-xs text-red-500 font-medium max-w-[150px] truncate" title={log.failureReason}>
                        {log.failureReason || '—'}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {log.direction === 'incoming' && (
                          <button
                            onClick={() => openReplyModal(log.phone)}
                            className="text-gray-900 font-bold hover:underline text-xs bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg transition-colors"
                          >
                            Reply
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* ─── Pagination controls ─────────────────────────── */}
          {filteredLogs.length > 0 && (
            <div className="px-5 py-4 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3 bg-gray-50/50">
              <div className="text-xs text-gray-500 font-medium">
                Showing <span className="font-bold text-gray-900">{rangeStart}</span>–
                <span className="font-bold text-gray-900">{rangeEnd}</span> of{' '}
                <span className="font-bold text-gray-900">{filteredLogs.length}</span>
                {filteredLogs.length !== logs.length && (
                  <span className="text-gray-400"> (filtered from {logs.length})</span>
                )}
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => goToPage(1)}
                  disabled={safePage === 1}
                  className="px-2.5 py-1.5 text-xs border border-gray-200 bg-white rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-gray-700"
                  title="First page"
                >
                  <i className="fas fa-angle-double-left"></i>
                </button>
                <button
                  onClick={() => goToPage(safePage - 1)}
                  disabled={safePage === 1}
                  className="px-2.5 py-1.5 text-xs border border-gray-200 bg-white rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-gray-700"
                  title="Previous page"
                >
                  <i className="fas fa-angle-left"></i>
                </button>

                {pageNumbers.map((p, i) =>
                  p === '…' ? (
                    <span key={`e-${i}`} className="px-2 text-xs text-gray-400 font-bold">
                      …
                    </span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => goToPage(p)}
                      className={`px-3 py-1.5 text-xs font-semibold border rounded-lg transition-colors ${
                        p === safePage
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      {p}
                    </button>
                  )
                )}

                <button
                  onClick={() => goToPage(safePage + 1)}
                  disabled={safePage === totalPages}
                  className="px-2.5 py-1.5 text-xs border border-gray-200 bg-white rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-gray-700"
                  title="Next page"
                >
                  <i className="fas fa-angle-right"></i>
                </button>
                <button
                  onClick={() => goToPage(totalPages)}
                  disabled={safePage === totalPages}
                  className="px-2.5 py-1.5 text-xs border border-gray-200 bg-white rounded-lg hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-gray-700"
                  title="Last page"
                >
                  <i className="fas fa-angle-double-right"></i>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reply Modal */}
      <Modal
        isOpen={showReplyModal}
        onClose={closeReplyModal}
        title={`Reply to ${replyPhone || ''}`}
        size="max-w-2xl"
      >
        {replyPhone && (
          <MessageThread
            campaignId={campaignId}
            phone={replyPhone}
            showHeader={false}
          />
        )}
      </Modal>
    </div>
  );
}
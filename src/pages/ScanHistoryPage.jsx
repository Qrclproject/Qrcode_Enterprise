import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';
import { useToast } from '../components/layout/Toast';
import api from '../services/api';
import * as XLSX from 'xlsx';

export default function ScanHistoryPage() {
  const { campaignId } = useParams();
  const navigate = useNavigate();
  const showToast = useToast();

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedScan, setSelectedScan] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  // ✅ Delete states
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [scanToDelete, setScanToDelete] = useState(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [deleting, setDeleting] = useState(false);

  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const params = { search: debouncedSearch, page, limit: 20 };
      const res = await api.get(`/campaigns/${campaignId}/scan-history`, { params });

      if (res.success) {
        setHistory(res.data.history || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalCount(res.data.total || 0);
      } else {
        throw new Error(res.message || 'Failed to load history');
      }
    } catch (err) {
      showToast('error', 'Failed to load history', err.message);
    } finally {
      setLoading(false);
    }
  }, [campaignId, page, debouncedSearch, showToast]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const openDetails = (scan) => { setSelectedScan(scan); setModalOpen(true); };

  const openDeleteModal = (scan) => { setScanToDelete(scan); setDeleteModalOpen(true); setPasscodeInput(''); };
  const closeDeleteModal = () => { setDeleteModalOpen(false); setScanToDelete(null); setPasscodeInput(''); };

  const confirmDeleteScan = async () => {
    if (!passcodeInput.trim()) {
      showToast('warning', 'Passcode required', 'Enter the settings passcode to delete.');
      return;
    }
    setDeleting(true);
    try {
      await api.delete(`/campaigns/${campaignId}/scan-history/${scanToDelete._id}`, { data: { passcode: passcodeInput } });
      showToast('success', 'Deleted', 'Scan history entry removed.');
      closeDeleteModal();
      fetchHistory();
    } catch (err) {
      showToast('error', 'Delete failed', err.response?.data?.message || err.message);
    } finally {
      setDeleting(false);
    }
  };

  const statusBadge = (status) =>
    status === 'success'
      ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
      : 'bg-red-50 text-red-600 border-red-200';

  const getAttendeeDisplay = (scan) => {
    if (scan.qrDataFields && scan.qrDataFields.length > 0) {
      const nameField = scan.qrDataFields.find(f => f.label.toLowerCase().includes('name')) || scan.qrDataFields[0];
      return nameField.value || 'Attendee';
    }
    return 'Attendee';
  };

  const filteredHistory = statusFilter === 'all' ? history : history.filter(scan => scan.status === statusFilter);

  // ─── Export helpers ─────────────────────────────────────────────
  
  // 1. Fetch ALL records for export (bypassing pagination)
  const fetchAllForExport = async () => {
    try {
      const params = { search: debouncedSearch, page: 1, limit: 100000 }; // High limit
      const res = await api.get(`/campaigns/${campaignId}/scan-history`, { params });
      
      if (res.success) {
        let allData = res.data.history || [];
        if (statusFilter !== 'all') {
          allData = allData.filter(scan => scan.status === statusFilter);
        }
        return allData;
      }
      return [];
    } catch (err) {
      showToast('error', 'Export failed', 'Could not fetch all data from server.');
      return [];
    }
  };

  // 2. Format the raw array into rows
  const processExportData = (dataArray) => {
    return dataArray.map(scan => {
      const row = {
        Attendee: getAttendeeDisplay(scan),
        Status: scan.status,
        Time: new Date(scan.timestamp).toLocaleString(),
      };
      if (scan.qrDataFields && scan.qrDataFields.length > 0) {
        scan.qrDataFields.forEach(field => {
          row[field.label] = field.value || '';
        });
      }
      return row;
    });
  };

  const getHeaders = (processedData) => {
    return Array.from(new Set(processedData.flatMap(obj => Object.keys(obj))));
  };

  const escapeCsv = (value) => {
    if (value == null) return '';
    return `"${String(value).replace(/"/g, '""')}"`;
  };

  // 3. Export Functions
  const exportCSV = async () => {
    setIsExporting(true);
    showToast('info', 'Preparing export...', 'Fetching all records...');
    const rawData = await fetchAllForExport();
    if (rawData.length === 0) {
      setIsExporting(false);
      return showToast('warning', 'No data', 'Nothing to export.');
    }
    
    const data = processExportData(rawData);
    const headers = getHeaders(data);
    const csvContent = [
      headers.map(escapeCsv).join(','),
      ...data.map(row => headers.map(h => escapeCsv(row[h] ?? '')).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `scan_history_${campaignId}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    showToast('success', 'CSV exported', 'Download started.');
    setIsExporting(false);
  };

  const exportExcel = async () => {
    setIsExporting(true);
    showToast('info', 'Preparing export...', 'Fetching all records...');
    const rawData = await fetchAllForExport();
    if (rawData.length === 0) {
      setIsExporting(false);
      return showToast('warning', 'No data', 'Nothing to export.');
    }

    const data = processExportData(rawData);
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'ScanHistory');
    XLSX.writeFile(workbook, `scan_history_${campaignId}.xlsx`);
    showToast('success', 'Excel exported', 'Download started.');
    setIsExporting(false);
  };

  const exportPDF = async () => {
    setIsExporting(true);
    showToast('info', 'Preparing export...', 'Fetching all records...');
    const rawData = await fetchAllForExport();
    if (rawData.length === 0) {
      setIsExporting(false);
      return showToast('warning', 'No data', 'Nothing to export.');
    }

    const data = processExportData(rawData);
    const headers = getHeaders(data);
    let html = `
      <html>
        <head>
          <title>Scan History</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            h1 { font-size: 20px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; font-size: 12px; }
            th { background-color: #f2f2f2; }
          </style>
        </head>
        <body>
          <h1>Scan History - ${campaignId}</h1>
          <table>
            <thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
            <tbody>
              ${data.map(row => `<tr>${headers.map(h => `<td>${row[h] ?? ''}</td>`).join('')}</tr>`).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `;

    const printWindow = window.open('', '_blank', 'width=800,height=600');
    if (!printWindow) {
      showToast('error', 'Popup blocked', 'Allow popups to export PDF.');
      setIsExporting(false);
      return;
    }
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    setIsExporting(false);
  };

  const exportDOC = async () => {
    setIsExporting(true);
    showToast('info', 'Preparing export...', 'Fetching all records...');
    const rawData = await fetchAllForExport();
    if (rawData.length === 0) {
      setIsExporting(false);
      return showToast('warning', 'No data', 'Nothing to export.');
    }

    const data = processExportData(rawData);
    const headers = getHeaders(data);
    let html = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset="utf-8">
        <title>Scan History</title>
        <style>
          table { border-collapse: collapse; width: 100%; }
          th, td { border: 1px solid #000; padding: 8px; }
        </style>
      </head>
      <body>
        <h1>Scan History - ${campaignId}</h1>
        <table>
          <tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>
          ${data.map(row => `<tr>${headers.map(h => `<td>${row[h] ?? ''}</td>`).join('')}</tr>`).join('')}
        </table>
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff' + html], { type: 'application/msword' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `scan_history_${campaignId}.doc`;
    link.click();
    URL.revokeObjectURL(link.href);
    showToast('success', 'DOC exported', 'Download started.');
    setIsExporting(false);
  };

  if (loading) return <div className="flex-1 flex items-center justify-center"><i className="fas fa-circle-notch fa-spin text-3xl text-gray-400"></i></div>;

  return (
    <div className="flex-1 overflow-y-auto p-5 bg-gray-50/50">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap justify-between items-end gap-4">
          <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2 tracking-tight">
            <i className="fas fa-history text-gray-900"></i> Scan History
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={exportCSV} disabled={isExporting} className="text-xs bg-white border border-gray-200 text-gray-700 px-3 py-2 rounded-xl font-semibold hover:bg-gray-50 transition-colors shadow-sm disabled:opacity-50">
              {isExporting ? <i className="fas fa-circle-notch fa-spin mr-1"></i> : <i className="fas fa-file-csv mr-1"></i>} CSV
            </button>
            <button onClick={exportExcel} disabled={isExporting} className="text-xs bg-white border border-gray-200 text-gray-700 px-3 py-2 rounded-xl font-semibold hover:bg-gray-50 transition-colors shadow-sm disabled:opacity-50">
              {isExporting ? <i className="fas fa-circle-notch fa-spin mr-1"></i> : <i className="fas fa-file-excel mr-1"></i>} Excel
            </button>
            <button onClick={exportPDF} disabled={isExporting} className="text-xs bg-white border border-gray-200 text-gray-700 px-3 py-2 rounded-xl font-semibold hover:bg-gray-50 transition-colors shadow-sm disabled:opacity-50">
              {isExporting ? <i className="fas fa-circle-notch fa-spin mr-1"></i> : <i className="fas fa-file-pdf mr-1"></i>} PDF
            </button>
            <button onClick={exportDOC} disabled={isExporting} className="text-xs bg-white border border-gray-200 text-gray-700 px-3 py-2 rounded-xl font-semibold hover:bg-gray-50 transition-colors shadow-sm disabled:opacity-50">
              {isExporting ? <i className="fas fa-circle-notch fa-spin mr-1"></i> : <i className="fas fa-file-word mr-1"></i>} DOC
            </button>
            <button onClick={() => navigate(-1)} className="text-sm font-semibold text-gray-500 hover:text-gray-900 px-2 transition-colors">← Back</button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded-2xl border border-gray-200 shadow-sm">
          <div className="relative flex-1 min-w-[200px]">
            <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-xs"></i>
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search attendee..." className="w-full pl-9 pr-10 py-2.5 border border-gray-200 rounded-xl text-sm focus:border-black focus:ring-2 focus:ring-black/5 outline-none bg-gray-50 focus:bg-white transition-all" />
            {search && <button type="button" onClick={() => setSearch('')} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-900"><i className="fas fa-times-circle"></i></button>}
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:border-black focus:ring-2 focus:ring-black/5 outline-none bg-white font-medium">
            <option value="all">All Status</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
          </select>
          <span className="text-xs text-gray-500 font-medium px-2">{totalCount} result(s)</span>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="text-center py-16 text-gray-400 bg-white rounded-2xl border border-gray-200">
            <i className="fas fa-search text-4xl mb-3 block text-gray-300"></i>
            <p className="font-medium">{search || statusFilter !== 'all' ? 'No matching scans found.' : 'No scans yet.'}</p>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <table className="min-w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-medium">
                  <tr>
                    <th className="px-5 py-4 text-left">Attendee</th>
                    <th className="px-5 py-4 text-left">Status</th>
                    <th className="px-5 py-4 text-left">Time</th>
                    <th className="px-5 py-4 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredHistory.map((scan, idx) => (
                    <tr key={idx} className="hover:bg-gray-50/80 transition-colors group">
                      <td className="px-5 py-4 font-semibold text-gray-900">{getAttendeeDisplay(scan)}</td>
                      <td className="px-5 py-4">
                        <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold border ${statusBadge(scan.status)}`}>{scan.status}</span>
                      </td>
                      <td className="px-5 py-4 text-xs text-gray-500 font-medium">{new Date(scan.timestamp).toLocaleString()}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3 opacity-60 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => openDetails(scan)} className="text-gray-900 font-semibold hover:underline text-xs">View</button>
                          <button onClick={() => openDeleteModal(scan)} className="text-red-500 font-semibold hover:underline text-xs">Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-between items-center px-5 py-3 bg-white border border-gray-200 rounded-xl text-xs text-gray-500 shadow-sm">
              <span>Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1} className="px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40 transition-colors font-medium">Previous</button>
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40 transition-colors font-medium">Next</button>
              </div>
            </div>
          </>
        )}
      </div>

      {selectedScan && (
        <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Scan Details">
          <div className="space-y-3 text-sm">
            <p><strong className="text-gray-900">Status:</strong> <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${statusBadge(selectedScan.status)}`}>{selectedScan.status}</span></p>
            <p><strong className="text-gray-900">Time:</strong> <span className="text-gray-600">{new Date(selectedScan.timestamp).toLocaleString()}</span></p>
            {selectedScan.message && <p><strong className="text-gray-900">Message:</strong> <span className="text-gray-600">{selectedScan.message}</span></p>}
            {selectedScan.qrDataFields && selectedScan.qrDataFields.length > 0 ? (
              <div className="border-t border-gray-100 pt-3 mt-3">
                <p className="font-bold text-gray-900 mb-2">Attendee Details</p>
                {selectedScan.qrDataFields.map((field, idx) => (
                  <p key={idx} className="py-1"><strong className="text-gray-700">{field.label}:</strong> <span className="text-gray-600">{field.value || '—'}</span></p>
                ))}
              </div>
            ) : <p className="text-gray-500 italic">No additional attendee details available.</p>}
          </div>
          <div className="flex justify-end mt-6 pt-4 border-t border-gray-100">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Close</Button>
          </div>
        </Modal>
      )}

      {deleteModalOpen && (
        <Modal isOpen={deleteModalOpen} onClose={closeDeleteModal} title="Delete Scan Entry">
          <div className="space-y-4">
            <p className="text-sm text-gray-500">This will permanently delete this scan record. Enter the settings passcode to confirm.</p>
            <input type="password" value={passcodeInput} onChange={(e) => setPasscodeInput(e.target.value)} className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all" placeholder="Passcode" autoFocus onKeyDown={(e) => e.key === 'Enter' && confirmDeleteScan()} />
            <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
              <Button variant="outline" onClick={closeDeleteModal} disabled={deleting}>Cancel</Button>
              <Button variant="danger" onClick={confirmDeleteScan} disabled={deleting}>{deleting ? 'Deleting...' : 'Delete'}</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
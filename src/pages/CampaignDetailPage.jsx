import { useState, useEffect, useCallback, useRef, memo, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import JSZip from 'jszip';
import { useToast } from '../components/layout/Toast';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import MessageThread from '../components/campaign/MessageThread';
import PreviewPanel from '../components/campaign/PreviewPanel';
import {
  getCampaignById,
  retryFailedMessages,
  resetRecipientCheckIn,
  getCampaignMessages,
} from '../services/campaignService';
import { getTemplateById } from '../services/templateService';
import {
  getRecipientValue,
  resolveMappingColumn,
  getRecipientDisplayName,
  getRecipientDisplayPhone,
} from '../utils/formatters';

// ────────────────────────────────────────────────────────────────
//  Helpers — Highly robust to catch all CSV column variations
// ────────────────────────────────────────────────────────────────
const getRecipientPhone = (r, mapping) => getRecipientDisplayPhone(r, mapping);
const normalizePhone = (p) => (p || '').replace(/\D/g, '');

const getRecipientName = (r, mapping) => {
  if (!r) return 'Unknown';
  
  // 1. Check raw column names directly (handles "Attendee Names", "Full Name", etc.)
  const rawName = 
    r.name || 
    r['Attendee Names'] || 
    r['Attendee Name'] || 
    r['Full Name'] || 
    r['Name'] || 
    r['attendeeName'];
  if (rawName && rawName !== '—') return rawName;

  // 2. Fallback to the formatter utility
  const mappedName = getRecipientDisplayName(r, mapping);
  if (mappedName && mappedName !== getRecipientPhone(r, mapping)) return mappedName;

  // 3. Final fallback: show the phone number
  return getRecipientPhone(r, mapping) || 'Unknown';
};

const StatBadge = memo(({ label, value, icon, subtitle }) => {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow group">
      <div className="w-12 h-12 rounded-full bg-gray-50 border border-gray-100 flex items-center justify-center text-gray-900 group-hover:bg-gray-100 transition-colors">
        <i className={`fas ${icon} text-lg`}></i>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-0.5">{value}</p>
        {subtitle && <p className="text-[10px] text-gray-400 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
});

const RecipientDetailModal = memo(({ recipient, onClose }) => {
  if (!recipient) return null;
  const fields = Object.entries(recipient).filter(
    ([key]) => !['_id', 'qrUrl', 'deliveryStatus', 'sentAt', 'logDetails'].includes(key)
  );
  return (
    <Modal isOpen={!!recipient} onClose={onClose} title="Recipient Details" size="max-w-md">
      <div className="space-y-4">
        {recipient.qrUrl && (
          <div className="flex justify-center">
            <img src={recipient.qrUrl} alt="QR Code" className="w-32 h-32 object-contain border border-gray-200 rounded-xl p-1 bg-white shadow-sm" />
          </div>
        )}
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {fields.map(([key, value]) => (
            <div key={key} className="flex justify-between gap-4 py-1.5 border-b border-gray-100 last:border-0">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wide">{key}</span>
              <span className="text-sm text-gray-900 font-medium text-right break-all">{String(value ?? '—')}</span>
            </div>
          ))}
        </div>
        <div className="flex justify-end pt-2 border-t border-gray-100">
          <Button variant="outline" onClick={onClose}>Close</Button>
        </div>
      </div>
    </Modal>
  );
});

export default function CampaignDetailPage() {
  const { campaignId } = useParams();
  const navigate = useNavigate();
  const showToast = useToast();

  const [campaign, setCampaign] = useState(null);
  const [template, setTemplate] = useState(null);
  const [liveLogs, setLiveLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [retrying, setRetrying] = useState(false);
  const [resettingId, setResettingId] = useState(null);
  const [hideNameless, setHideNameless] = useState(false);

  const [downloading, setDownloading] = useState(false);

  const [selectedRecipientId, setSelectedRecipientId] = useState('');
  const [detailRecipient, setDetailRecipient] = useState(null);
  const [messageRecipient, setMessageRecipient] = useState(null);

  // ─── Preview state ────────────────────────────────────────
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [previewVariantPos, setPreviewVariantPos] = useState(0);
  const [previewIncludeHeader, setPreviewIncludeHeader] = useState(true);

  const baselineMessageIdsRef = useRef(new Set());
  const openedThreadPhonesRef = useRef(new Set());
  const [newMessagePhones, setNewMessagePhones] = useState(new Set());

  const isModalOpen = !!messageRecipient || !!detailRecipient || showPreviewModal;

  const fetchCampaign = useCallback(async () => {
    try {
      setLoading(true);
      
      const [campRes, logsRes] = await Promise.all([
        getCampaignById(campaignId),
        getCampaignMessages(campaignId).catch(() => ({ data: [] }))
      ]);
      
      const campaignData = campRes.data || campRes;
      setCampaign(campaignData);
      
      const logData = logsRes.data || logsRes || [];
      setLiveLogs(Array.isArray(logData) ? logData : []);

      if (campaignData.templateId) {
        const tplRes = await getTemplateById(campaignData.templateId);
        setTemplate(tplRes.data?.data || tplRes.data || tplRes);
      }
    } catch (err) {
      showToast('error', 'Failed to load campaign', err.message);
      navigate(-1);
    } finally {
      setLoading(false);
    }
  }, [campaignId, navigate, showToast]);

  useEffect(() => { fetchCampaign(); }, [fetchCampaign]);

  const fetchNewMessages = useCallback(async () => {
    if (document.visibilityState === 'hidden' || isModalOpen) return;
    try {
      const data = await getCampaignMessages(campaignId);
      const messages = data.data || data;
      
      setLiveLogs(Array.isArray(messages) ? messages : []);

      const currentIds = new Set(messages.map(m => m._id || m.whatsappMessageId));

      if (baselineMessageIdsRef.current.size === 0) {
        baselineMessageIdsRef.current = currentIds;
        return;
      }

      const newIncomingPhones = new Set();
      for (const msg of messages) {
        const msgId = msg._id || msg.whatsappMessageId;
        if (!baselineMessageIdsRef.current.has(msgId) && msg.direction === 'incoming') {
          const phone = msg.phone;
          if (!openedThreadPhonesRef.current.has(phone)) newIncomingPhones.add(phone);
        }
      }
      if (newIncomingPhones.size > 0) {
        setNewMessagePhones(prev => new Set([...prev, ...newIncomingPhones]));
      }
      baselineMessageIdsRef.current = currentIds;
    } catch (err) {
      console.error('Failed to fetch new messages:', err);
    }
  }, [campaignId, isModalOpen]);

  useEffect(() => {
    if (!campaignId) return;
    fetchNewMessages();
    const interval = setInterval(fetchNewMessages, 60000);
    const handleVisibility = () => { if (document.visibilityState === 'visible') fetchNewMessages(); };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [campaignId, fetchNewMessages]);

  const logsMap = useMemo(() => {
    const map = {};
    liveLogs.forEach(log => {
      const phone = normalizePhone(log.phone || log.recipient);
      if (phone) {
        if (!map[phone] || log.status === 'failed' || log.status === 'delivered' || log.status === 'read') {
           map[phone] = log;
        }
      }
    });
    return map;
  }, [liveLogs]);

  const mergedRecipients = useMemo(() => {
    const recipients = campaign?.recipients || [];
    return recipients.map(r => {
      const phone = getRecipientPhone(r, campaign?.mapping);
      const log = logsMap[normalizePhone(phone)];
      
      return {
        ...r,
        recipientPhone: phone,
        deliveryStatus: log ? log.status : (r.status || 'sent'),
        sentAt: log ? log.timestamp : (r.timestamp || campaign.createdAt),
        failureReason: log ? log.failureReason : (r.failureReason || ''),
        logDetails: log ? (log.error || log.messageId) : ''
      };
    });
  }, [campaign, logsMap]);

  const handleOpenMessages = (recipient) => {
    const phone = getRecipientPhone(recipient, campaign?.mapping);
    setMessageRecipient(recipient);
    setNewMessagePhones(prev => {
      const next = new Set(prev);
      next.delete(phone);
      return next;
    });
    openedThreadPhonesRef.current.add(phone);
  };

  const handleRetryAll = async () => {
    const failedCount = mergedRecipients.filter(r => r.deliveryStatus === 'failed').length;
    if (failedCount === 0) { showToast('info', 'Nothing to retry', 'No failed recipients.'); return; }
    if (!window.confirm(`Retry sending to ${failedCount} failed recipient(s)?`)) return;
    setRetrying(true);
    try {
      await retryFailedMessages(campaignId);
      showToast('success', 'Retry started', 'Resending to failed recipients...');
      await fetchCampaign();
    } catch (err) {
      showToast('error', 'Retry failed', err.message);
    } finally {
      setRetrying(false);
    }
  };

  const handleResetCheckIn = async (recipient) => {
    const identifier = recipient._id || getRecipientPhone(recipient, campaign?.mapping);
    if (!identifier) { showToast('error', 'Invalid recipient', 'Cannot identify recipient.'); return; }
    if (!window.confirm('Reactivate this QR code? The attendee will be able to scan again.')) return;
    setResettingId(identifier);
    try {
      await resetRecipientCheckIn(campaignId, identifier);
      showToast('success', 'QR Reactivated', 'This recipient can now check in again.');
      await fetchCampaign();
    } catch (err) {
      showToast('error', 'Reset failed', err.message);
    } finally {
      setResettingId(null);
    }
  };

  // ─── Message body builder ────────────────────────────────────
  const buildMessageForRecipient = (recipientData, variantIdx = 0) => {
    let messageBody = '';
    if (template && template.variants && template.variants.length > 0) {
      const variant = template.variants[variantIdx] || template.variants[0];
      messageBody = variant.body || '';
    }
    if (recipientData) {
      const mapping = campaign?.mapping || {};
      messageBody = messageBody.replace(/\{\{(\d+)\}\}/g, (match, num) => {
        const columnName = resolveMappingColumn(mapping, num);
        if (columnName) {
          const value = getRecipientValue(recipientData, columnName);
          if (value) return value;
        }
        return match;
      });
    }
    return messageBody;
  };

  const buildRawMessageForRecipient = (recipientData, variantIdx = 0) => {
    const body = buildMessageForRecipient(recipientData, variantIdx);
    const imageUrl = recipientData?.qrUrl || campaign?.headerImageUrl || '';
    if (imageUrl && campaign?.includeHeaderImage) {
      return `${imageUrl}\n\n${body}`;
    }
    return body;
  };

  const buildHtmlMessageForRecipient = (recipientData, variantIdx = 0) => {
    let body = buildMessageForRecipient(recipientData, variantIdx);
    body = body.replace(/\*(.*?)\*/g, '<strong>$1</strong>');
    body = body.replace(/\n/g, '<br>');
    return body;
  };

  const openWhatsAppForRecipient = (phone, recipientData = null) => {
    const normalizedPhone = String(phone || '').replace(/^\+/, '');
    const activeIndex = (campaign?.activeVariants && campaign.activeVariants[0]) || 0;
    const finalMessage = buildRawMessageForRecipient(recipientData, activeIndex);
    const encodedMessage = encodeURIComponent(finalMessage);
    window.open(`https://wa.me/${normalizedPhone}?text=${encodedMessage}`, '_blank');
  };

  const handleOpenWhatsAppManual = () => {
    if (!selectedRecipientId) {
      showToast('warning', 'No recipient selected', 'Please choose a recipient from the dropdown.');
      return;
    }
    const recipient = mergedRecipients.find(
      r => (r._id || getRecipientPhone(r, campaign?.mapping)) === selectedRecipientId
    );
    if (recipient) openWhatsAppForRecipient(getRecipientPhone(recipient, campaign?.mapping), recipient);
  };

  const recipients = mergedRecipients;

  const previewableVariantIndices = useMemo(() => {
    const all = template?.variants || [];
    if (all.length === 0) return [];
    const active = campaign?.activeVariants || [];
    if (active.length === 0) return all.map((_, i) => i);
    const valid = active.filter(i => Number.isInteger(i) && i >= 0 && i < all.length);
    return valid.length > 0 ? valid : all.map((_, i) => i);
  }, [template, campaign]);

  const previewVariantIdx = previewableVariantIndices[previewVariantPos] ?? 0;
  const previewRecipient = recipients[previewIndex] || null;
  const previewVariantLabel = template?.variants?.[previewVariantIdx]?.label || `V${previewVariantIdx + 1}`;

  const openPreviewForRecipient = (recipient) => {
    const idx = recipients.indexOf(recipient);
    if (idx < 0) return;
    setPreviewIndex(idx);
    const active = campaign?.activeVariants || [];
    const startPos = active.length > 0 ? Math.max(0, previewableVariantIndices.indexOf(active[0])) : 0;
    setPreviewVariantPos(startPos >= 0 ? startPos : 0);
    setPreviewIncludeHeader(!!campaign?.includeHeaderImage);
    setShowPreviewModal(true);
  };

  const previewPrevRecipient = () => {
    if (recipients.length === 0) return;
    setPreviewIndex(i => (i - 1 + recipients.length) % recipients.length);
  };
  const previewNextRecipient = () => {
    if (recipients.length === 0) return;
    setPreviewIndex(i => (i + 1) % recipients.length);
  };
  const previewCycleVariant = (direction) => {
    if (previewableVariantIndices.length === 0) return;
    setPreviewVariantPos(pos => {
      const next = pos + direction;
      if (next < 0) return previewableVariantIndices.length - 1;
      if (next >= previewableVariantIndices.length) return 0;
      return next;
    });
  };

  const downloadAllQrCodes = async () => {
    const recipientsWithQr = (campaign?.recipients || []).filter(r => r.qrUrl);
    if (recipientsWithQr.length === 0) {
      showToast('info', 'No QR Codes', 'No recipients in this campaign have QR codes to download.');
      return;
    }
    if (!window.confirm(`Download ${recipientsWithQr.length} QR code image(s) as a ZIP file?`)) return;

    setDownloading(true);
    const zip = new JSZip();
    const folder = zip.folder(`campaign_${campaignId}_qrcodes`);

    try {
      await Promise.all(recipientsWithQr.map(async (r, index) => {
        try {
          const response = await fetch(r.qrUrl);
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const blob = await response.blob();
          const rawName = getRecipientName(r, campaign?.mapping) || getRecipientPhone(r, campaign?.mapping) || `recipient_${index}`;
          const safeName = String(rawName).replace(/[^a-z0-9]/gi, '_').substring(0, 50);
          folder.file(`QR_${safeName}_${getRecipientPhone(r, campaign?.mapping)}.png`, blob);
        } catch (err) {
          console.error(`Failed to fetch QR for ${getRecipientPhone(r, campaign?.mapping)}:`, err);
        }
      }));

      const content = await zip.generateAsync({ type: 'blob' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      link.download = `campaign_${campaignId}_qrcodes.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
      showToast('success', 'Download Started', 'Your ZIP file is downloading.');
    } catch (err) {
      showToast('error', 'Download Failed', 'Could not generate the ZIP file. ' + err.message);
    } finally {
      setDownloading(false);
    }
  };

  const exportCSV = () => {
    if (!campaign?.recipients?.length) { showToast('warning', 'No data', 'No recipients to export.'); return; }
    const headers = ['Attendee Name', 'Phone', 'Status', 'Checked In', 'QR URL'];
    const rows = campaign.recipients.map(r => [
      getRecipientName(r, campaign?.mapping),
      getRecipientPhone(r, campaign?.mapping),
      r.status || '',
      r.checkedIn ? 'Yes' : 'No',
      r.qrUrl || ''
    ]);
    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${campaign.name || 'campaign'}_recipients.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[80vh]">
        <i className="fas fa-circle-notch fa-spin text-3xl text-gray-400"></i>
      </div>
    );
  }

  if (!campaign) {
    return <div className="flex-1 flex items-center justify-center text-gray-500 font-medium">Campaign not found.</div>;
  }

  const total = mergedRecipients.length;
  const sent = mergedRecipients.filter(r => r.deliveryStatus === 'sent' || r.deliveryStatus === 'delivered' || r.deliveryStatus === 'read').length;
  const failed = mergedRecipients.filter(r => r.deliveryStatus === 'failed').length;
  const pending = mergedRecipients.filter(r => r.deliveryStatus === 'pending').length;
  const checkedIn = recipients.filter(r => r.checkedIn).length;
  const deliveryRate = total > 0 ? Math.round((sent / total) * 100) : 0;

  let filteredRecipients = mergedRecipients;

  if (hideNameless) {
    filteredRecipients = filteredRecipients.filter(r => {
      const name = getRecipientName(r, campaign?.mapping);
      return name && name !== '—' && name !== 'Unknown';
    });
  }

  if (statusFilter !== 'all') filteredRecipients = filteredRecipients.filter(r => r.deliveryStatus === statusFilter);
  
  if (search) {
    const s = search.toLowerCase();
    filteredRecipients = filteredRecipients.filter(r => {
      const name = (getRecipientName(r, campaign?.mapping) || '').toLowerCase();
      const phone = (getRecipientPhone(r, campaign?.mapping) || '').toLowerCase();
      return name.includes(s) || phone.includes(s);
    });
  }

  const failedRecipients = mergedRecipients.filter(r => r.deliveryStatus === 'failed');

  const statusBadge = (status) => {
    const colors = {
      sent: 'bg-emerald-50 text-emerald-600 border-emerald-200',
      delivered: 'bg-emerald-50 text-emerald-600 border-emerald-200',
      read: 'bg-emerald-50 text-emerald-600 border-emerald-200',
      failed: 'bg-red-50 text-red-600 border-red-200',
      pending: 'bg-gray-100 text-gray-700 border-gray-200',
    };
    return <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold border ${colors[status] || 'bg-gray-100 text-gray-500'}`}>{(status || 'unknown').toUpperCase()}</span>;
  };

  const checkInBadge = (checkedIn) => checkedIn
    ? <span className="text-[11px] font-bold text-emerald-600"><i className="fas fa-check-circle mr-1"></i> Checked In</span>
    : <span className="text-[11px] font-medium text-gray-400"><i className="fas fa-circle mr-1 text-[8px]"></i> Not checked</span>;

  const selectedManualRecipient = mergedRecipients.find(r =>
    (r._id || getRecipientPhone(r, campaign?.mapping)) === selectedRecipientId
  );

  return (
    <div className="flex-1 overflow-y-auto p-5 bg-gray-50/50">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="px-2.5 py-1 rounded-md text-[11px] font-bold border bg-[#111111] text-white border-transparent">
                CAMPAIGN
              </span>
              <span className="text-xs text-gray-500 font-medium">{new Date(campaign.createdAt).toLocaleString()}</span>
            </div>
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">{campaign.name}</h1>
            <p className="text-sm text-gray-500 mt-1">{total} recipients · Template: <span className="font-semibold text-gray-700">{campaign.templateName || 'Custom'}</span></p>
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => navigate(-1)} className="p-2.5 rounded-xl bg-white border border-gray-200 text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-colors shadow-sm" title="Back">
              <i className="fas fa-arrow-left"></i>
            </button>
            <button onClick={fetchCampaign} className="p-2.5 rounded-xl bg-white border border-gray-200 text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-colors shadow-sm" title="Refresh">
              <i className="fas fa-sync-alt"></i>
            </button>
            <Button variant="outline" onClick={exportCSV} icon="download">Export CSV</Button>
            <Button variant="outline" icon={downloading ? "circle-notch fa-spin" : "file-archive"} onClick={downloadAllQrCodes} disabled={downloading}>
              {downloading ? 'Zipping...' : 'Download QR Codes'}
            </Button>
            <Button variant="outline" icon="list" onClick={() => navigate(`/campaigns/${campaignId}/logs`)}>
              Message Logs
            </Button>
            <Button variant="outline" icon="user-plus" onClick={() => navigate(`/campaigns/${campaignId}/add-recipients`)}>
              Add Recipients
            </Button>
            <Button variant="primary" onClick={() => navigate(`/check-in/${campaignId}`)} icon="qrcode">
              Launch Check-In
            </Button>
          </div>
        </div>

        {/* Manual Send */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <h2 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-3">Send Manual Message via WhatsApp</h2>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedRecipientId}
              onChange={(e) => setSelectedRecipientId(e.target.value)}
              className="flex-1 min-w-[200px] border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:border-black focus:ring-2 focus:ring-black/5 outline-none bg-white font-medium"
            >
              <option value="">-- Select Recipient --</option>
              {mergedRecipients.map(r => (
                <option key={r._id || getRecipientPhone(r, campaign?.mapping)} value={r._id || getRecipientPhone(r, campaign?.mapping)}>
                  {getRecipientName(r, campaign?.mapping)} ({getRecipientPhone(r, campaign?.mapping)})
                </option>
              ))}
            </select>
            <Button variant="primary" onClick={handleOpenWhatsAppManual}>
              <i className="fab fa-whatsapp mr-1.5"></i> Send via WhatsApp
            </Button>
          </div>

          {selectedManualRecipient && (
            <div className="mt-4 p-4 bg-gray-50 rounded-xl border border-gray-100">
              <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-3">Selected Recipient Details:</p>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase block">Attendee Name</span>
                  <span className="font-semibold text-gray-900">{getRecipientName(selectedManualRecipient, campaign?.mapping)}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase block">Phone</span>
                  <span className="font-semibold text-gray-900">{getRecipientPhone(selectedManualRecipient, campaign?.mapping)}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase block">Status</span>
                  <span className="mt-0.5 block">{statusBadge(selectedManualRecipient.deliveryStatus)}</span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400 font-bold uppercase block">Check‑In</span>
                  <span className="mt-1 block">{checkInBadge(selectedManualRecipient.checkedIn)}</span>
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  onClick={() => openPreviewForRecipient(selectedManualRecipient)}
                  className="text-xs bg-white text-gray-900 border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50 font-bold transition shadow-sm"
                >
                  <i className="fas fa-eye mr-1"></i> Preview Message
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <StatBadge label="Total" value={total} icon="fa-users" />
          <StatBadge label="Sent" value={sent} icon="fa-check-circle" />
          <StatBadge label="Failed" value={failed} icon="fa-exclamation-circle" />
          <StatBadge label="Pending" value={pending} icon="fa-clock" />
          <StatBadge label="Checked In" value={checkedIn} icon="fa-qrcode" subtitle={`${total > 0 ? Math.round((checkedIn / total) * 100) : 0}%`} />
        </div>

        {/* Delivery Progress */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Delivery Progress</span>
            <span className="text-sm font-bold text-gray-900">{deliveryRate}%</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${deliveryRate >= 80 ? 'bg-[#111111]' : deliveryRate >= 50 ? 'bg-gray-500' : 'bg-red-500'}`}
              style={{ width: `${deliveryRate}%` }}
            ></div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 items-center bg-white p-3 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-center gap-2">
            <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Status:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:border-black focus:ring-2 focus:ring-black/5 outline-none bg-white font-medium"
            >
              <option value="all">All</option>
              <option value="sent">Sent</option>
              <option value="delivered">Delivered</option>
              <option value="read">Read</option>
              <option value="failed">Failed</option>
              <option value="pending">Pending</option>
            </select>
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-600 font-medium cursor-pointer ml-2 select-none">
            <input
              type="checkbox"
              checked={hideNameless}
              onChange={(e) => setHideNameless(e.target.checked)}
              className="rounded border-gray-300 text-black focus:ring-black w-4 h-4 accent-black"
            />
            Hide blank names
          </label>

          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-xs"></i>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or phone..."
                className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:border-black focus:ring-2 focus:ring-black/5 outline-none bg-gray-50 focus:bg-white transition-all"
              />
            </div>
          </div>
          <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider px-2">Showing {filteredRecipients.length} of {total}</div>
        </div>

        {/* Main Table */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
          <table className="min-w-full text-sm whitespace-nowrap">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-medium">
              <tr>
                <th className="px-5 py-4 text-left w-16">#</th>
                <th className="px-5 py-4 text-left">Name</th>
                <th className="px-5 py-4 text-left">Phone</th>
                <th className="px-5 py-4 text-left">Status</th>
                <th className="px-5 py-4 text-left">QR Code</th>
                <th className="px-5 py-4 text-left">Check‑In</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredRecipients.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-5 py-12 text-center text-gray-400">
                    <i className="fas fa-inbox text-4xl mb-3 block text-gray-300"></i>
                    <p className="font-medium">No recipients match your filters.</p>
                  </td>
                </tr>
              ) : (
                filteredRecipients.map((r, idx) => {
                  const hasNew = newMessagePhones.has(getRecipientPhone(r, campaign?.mapping));
                  const isFailed = r.deliveryStatus === 'failed';
                  
                  return (
                    <tr key={r._id || idx} className="hover:bg-gray-50/80 transition-colors group">
                      <td className="px-5 py-4 text-gray-400 text-xs font-medium">{idx + 1}</td>
                      <td className="px-5 py-4 font-semibold text-gray-900">
                        {getRecipientName(r, campaign?.mapping)}
                        {isFailed && r.failureReason && (
                          <span className="block text-[10px] text-red-500 font-medium mt-0.5 truncate max-w-[200px]" title={r.failureReason}>
                            {r.failureReason}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <button
                          onClick={() => setDetailRecipient(r)}
                          className="font-mono text-xs text-gray-500 hover:text-black hover:underline transition-colors"
                          title="View details"
                        >
                          {getRecipientPhone(r, campaign?.mapping)}
                        </button>
                      </td>
                      <td className="px-5 py-4">{statusBadge(r.deliveryStatus)}</td>
                      <td className="px-5 py-4">
                        {r.qrUrl ? (
                          <a href={r.qrUrl} target="_blank" rel="noopener noreferrer" className="inline-block w-10 h-10 border border-gray-200 rounded-lg overflow-hidden hover:opacity-80 transition-opacity">
                            <img src={r.qrUrl} alt="QR" className="w-full h-full object-cover" />
                          </a>
                        ) : (
                          <div className="w-10 h-10 border border-gray-100 border-dashed rounded-lg flex items-center justify-center text-gray-300" title="No QR generated">
                            <i className="fas fa-qrcode text-lg"></i>
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4">{checkInBadge(r.checkedIn)}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => openPreviewForRecipient(r)}
                            className="text-gray-400 hover:text-gray-900 p-2 rounded-lg hover:bg-gray-200 transition-colors"
                            title="Preview message"
                          >
                            <i className="fas fa-eye"></i>
                          </button>
                          <button
                            onClick={() => openWhatsAppForRecipient(getRecipientPhone(r, campaign?.mapping), r)}
                            className="text-gray-400 hover:text-emerald-600 p-2 rounded-lg hover:bg-emerald-50 transition-colors"
                            title="Send via WhatsApp"
                          >
                            <i className="fab fa-whatsapp"></i>
                          </button>
                          <button
                            onClick={() => handleOpenMessages(r)}
                            className="relative text-gray-400 hover:text-gray-900 p-2 rounded-lg hover:bg-gray-200 transition-colors"
                            title="Messages"
                          >
                            <i className="fas fa-comments"></i>
                            {hasNew && (
                              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
                            )}
                          </button>
                          {r.checkedIn && (
                            <button
                              onClick={() => handleResetCheckIn(r)}
                              disabled={resettingId === (r._id || getRecipientPhone(r, campaign?.mapping))}
                              className="text-gray-400 hover:text-red-500 p-2 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
                              title="Reset Check-in"
                            >
                              {resettingId === (r._id || getRecipientPhone(r, campaign?.mapping)) ? (
                                <i className="fas fa-circle-notch fa-spin"></i>
                              ) : (
                                <i className="fas fa-undo-alt"></i>
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Failed Recipients Box */}
        {failedRecipients.length > 0 && (
          <div className="bg-white border border-red-200 rounded-2xl p-5 shadow-sm mt-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
              <h3 className="text-sm font-bold text-red-600 flex items-center gap-2">
                <i className="fas fa-exclamation-circle"></i>
                Action Required: Failed Recipients ({failedRecipients.length})
              </h3>
              <Button variant="danger" onClick={handleRetryAll} disabled={retrying}>
                {retrying ? <><i className="fas fa-circle-notch fa-spin mr-2"></i> Retrying...</> : 'Retry All Failed'}
              </Button>
            </div>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
              {failedRecipients.map((r, idx) => (
                <div key={idx} className="bg-red-50/50 rounded-xl border border-red-100 p-3 text-sm flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900">
                      {getRecipientName(r, campaign?.mapping)} <span className="text-gray-500 font-mono text-xs ml-1">({getRecipientPhone(r, campaign?.mapping)})</span>
                    </p>
                    <p className="text-xs text-red-600 mt-0.5 font-medium">{r.failureReason || 'Unknown error'}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Modals */}
        <RecipientDetailModal recipient={detailRecipient} onClose={() => setDetailRecipient(null)} />

        <Modal
          isOpen={!!messageRecipient}
          onClose={() => setMessageRecipient(null)}
          title={`Conversation with ${getRecipientName(messageRecipient, campaign?.mapping)}`}
          size="max-w-2xl"
        >
          {messageRecipient && (
            <MessageThread
              campaignId={campaignId}
              phone={getRecipientPhone(messageRecipient, campaign?.mapping)}
              showHeader={false}
            />
          )}
        </Modal>

        <Modal
          isOpen={showPreviewModal}
          onClose={() => setShowPreviewModal(false)}
          title="Message Preview"
          size="max-w-md"
        >
          {template && previewRecipient ? (
            <div className="space-y-3">
              <div className="text-xs text-gray-500 -mt-1 bg-gray-50 p-3 rounded-xl border border-gray-100">
                This is exactly what <span className="font-semibold text-gray-900">{getRecipientName(previewRecipient, campaign?.mapping)}</span> received.
              </div>

              <PreviewPanel
                recipientData={{
                  name: getRecipientName(previewRecipient, campaign?.mapping),
                  phone: getRecipientPhone(previewRecipient, campaign?.mapping),
                }}
                messageText={buildHtmlMessageForRecipient(previewRecipient, 0)}
                qrUrl={previewRecipient.qrUrl || ''}
                showQR={template?.showQR !== false && !!previewRecipient.qrUrl}
                currentIndex={previewIndex + 1}
                total={recipients.length}
                onPrev={previewPrevRecipient}
                onNext={previewNextRecipient}
                variantLabel={previewVariantLabel}
                onCycleVariant={previewCycleVariant}
                buttonType={template?.buttonType || 'none'}
                buttonText={template?.buttonText || ''}
                buttonValue={template?.buttonValue || ''}
                headerImageUrl={previewIncludeHeader ? (campaign.headerImageUrl || '') : ''}
                includeHeaderImage={previewIncludeHeader}
                setIncludeHeaderImage={setPreviewIncludeHeader}
                quickReplies={template?.quickReplies || []}
              />

              <div className="flex justify-end pt-4 border-t border-gray-100 mt-2">
                <Button variant="outline" onClick={() => setShowPreviewModal(false)}>Close</Button>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-sm text-gray-500 font-medium">
              {!template ? 'Template not loaded for this campaign.' : 'No recipients available to preview.'}
            </div>
          )}
        </Modal>
      </div>
    </div>
  );
}
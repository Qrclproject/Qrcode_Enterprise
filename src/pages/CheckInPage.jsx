import { useState, useEffect, useRef } from 'react';
import { Scanner } from '@yudiel/react-qr-scanner';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useToast } from '../components/layout/Toast';
import Modal from '../components/common/Modal';
import api from '../services/api';
import Button from '../components/common/Button';

export default function CheckInPage() {
  const { campaignId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const showToast = useToast();

  const [scanning, setScanning] = useState(true);
  const [inputMode, setInputMode] = useState('camera');
  const [cameraError, setCameraError] = useState(null);
  const [result, setResult] = useState(null);
  const [manualInput, setManualInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [attendee, setAttendee] = useState(null);
  const [facingMode, setFacingMode] = useState('environment');
  const [scanHistory, setScanHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  const [selectedHistoryScan, setSelectedHistoryScan] = useState(null);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);

  const inputRef = useRef(null);
  const autoSubmitTimer = useRef(null);
  const scanLockRef = useRef(false);      // camera lock
  const processingRef = useRef(false);    // synchronous lock for ALL submissions

  // ─── Timer helpers ─────────────────────────────────────────
  const clearAutoSubmitTimer = () => {
    if (autoSubmitTimer.current) {
      clearTimeout(autoSubmitTimer.current);
      autoSubmitTimer.current = null;
    }
  };

  // ─── Fetch scan history ────────────────────────────────────
  const fetchScanHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await api.get(`/campaigns/${campaignId}/scan-history`, {
        params: { page: 1, limit: 20 },
      });
      if (res.success) {
        setScanHistory(res.data.history || []);
      }
    } catch (err) {
      console.error('Failed to load scan history:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchScanHistory();
  }, [campaignId]);

  // ─── Mode switching ────────────────────────────────────────
  const switchToCamera = () => {
    clearAutoSubmitTimer();
    setInputMode('camera');
    setScanning(true);
    setCameraError(null);
    scanLockRef.current = false;
    if (inputRef.current) inputRef.current.blur();
  };

  const switchToExternal = () => {
    clearAutoSubmitTimer();
    setInputMode('external');
    setScanning(false);
    setCameraError(null);
    setTimeout(() => {
      if (inputRef.current) inputRef.current.focus();
    }, 100);
  };

  // ─── Auto‑process QR from URL parameter ───────────────────
  useEffect(() => {
    const qrParam = new URLSearchParams(location.search).get('qr');
    if (qrParam) {
      processCheckIn(qrParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);

  // ─── Auto‑submit fallback for external scanners that don't send Enter ──
  useEffect(() => {
    clearAutoSubmitTimer();

    if (manualInput.length > 20) {
      autoSubmitTimer.current = setTimeout(() => {
        autoSubmitTimer.current = null;
        if (manualInput.trim()) {
          processCheckIn(manualInput.trim());
        }
      }, 500);
    }

    return () => {
      clearAutoSubmitTimer();
    };
  }, [manualInput]);

  // ─── Focus input when external mode is active ─────────────
  useEffect(() => {
    if (inputMode === 'external' && inputRef.current) {
      inputRef.current.focus();
    }
  }, [inputMode]);

  // ─── Camera scan handler ──────────────────────────────────
  const handleScan = (detectedCodes) => {
    if (!detectedCodes || detectedCodes.length === 0) return;
    if (scanLockRef.current || processingRef.current) return;
    scanLockRef.current = true;
    setScanning(false);
    processCheckIn(detectedCodes[0].rawValue);
  };

  const handleError = (err) => {
    console.error('QR scan error:', err);
    if (err && err.message && err.message.toLowerCase().includes('camera')) {
      setCameraError('Camera unavailable. Switch to external scanner mode.');
      setScanning(false);
    }
  };

  // ─── Process check‑in — ONLY place that calls the API ─────
  const processCheckIn = async (qrData) => {
    if (processingRef.current) return;
    processingRef.current = true;

    clearAutoSubmitTimer();

    setLoading(true);
    try {
      const res = await api.post(`/campaigns/${campaignId}/check-in`, { qrData });
      const { recipient } = res.data;

      setAttendee(recipient);
      setResult({ success: true, message: `Attendee checked in successfully!` });
      showToast('success', 'Checked In', 'Attendee has been admitted.');
      fetchScanHistory();
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      setResult({ success: false, message: msg });
      setAttendee(null);
      showToast('error', 'Check‑in failed', msg);
    } finally {
      setLoading(false);
      setManualInput('');
      setTimeout(() => {
        processingRef.current = false;
      }, 200);
    }
  };

  // ─── Manual submit (scanner Enter key) ────────────────────
  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    clearAutoSubmitTimer();
    processCheckIn(manualInput.trim());
  };

  // ─── Reset ────────────────────────────────────────────────
  const resetScan = () => {
    setResult(null);
    setAttendee(null);
    setManualInput('');
    setCameraError(null);
    scanLockRef.current = false;
    processingRef.current = false;
    clearAutoSubmitTimer();

    if (inputMode === 'camera') {
      setScanning(true);
    } else {
      setScanning(false);
      setTimeout(() => {
        if (inputRef.current) inputRef.current.focus();
      }, 100);
    }
  };

  // ─── Camera toggle ────────────────────────────────────────
  const toggleCamera = () => {
    setFacingMode(prev => (prev === 'environment' ? 'user' : 'environment'));
  };

  // ─── Attendee field builder (excludes phone & name) ───────
  const getAttendeeFields = (att) => {
    if (!att) return [];
    const fields = [];
    const excludedKeys = [
      '_id', '__v', 'checkedIn', 'checkedInAt', 'status', 'qrUrl', 'qrDataFields',
      'phone', 'name',
    ];

    if (att.qrDataFields && att.qrDataFields.length > 0) {
      att.qrDataFields.forEach(field => {
        fields.push({ label: field.label, value: field.value });
      });
    }

    Object.entries(att).forEach(([key, value]) => {
      if (excludedKeys.includes(key)) return;
      if (fields.some(f => f.label === key)) return;
      if (typeof value === 'object' || value === undefined || value === null) return;
      fields.push({ label: key, value: String(value) });
    });

    return fields;
  };

  const attendeeFields = getAttendeeFields(attendee);

  // ─── History helpers ──────────────────────────────────────
  const getHistoryPrimaryText = (scan) => {
    if (scan.qrDataFields && scan.qrDataFields.length > 0) {
      const nameField =
        scan.qrDataFields.find(f => f.label.toLowerCase().includes('name')) ||
        scan.qrDataFields[0];
      return nameField.value || 'Attendee';
    }
    return 'Attendee';
  };

  const openHistoryDetails = (scan) => {
    setSelectedHistoryScan(scan);
    setHistoryModalOpen(true);
  };

  const statusBadge = (status) =>
    status === 'success'
      ? 'bg-[#111111] text-white border-transparent'
      : 'bg-red-50 text-red-600 border-red-200';

  // ─── Render ───────────────────────────────────────────────
  return (
    <div className="flex-1 overflow-y-auto p-5 bg-gray-50/50">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
              <i className="fas fa-camera text-gray-900"></i> Check-In
            </h1>
            <p className="text-sm text-gray-500 font-medium mt-1">Event Check-In Scanner</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => navigate(`/campaigns/${campaignId}/scan-history`)}
              className="text-sm font-semibold text-gray-600 hover:text-gray-900 transition-colors bg-white border border-gray-200 px-4 py-2.5 rounded-xl shadow-sm"
            >
              <i className="fas fa-list mr-1.5"></i> Full History
            </button>
            <button
              onClick={() => navigate('/check-in')}
              className="text-sm font-semibold text-gray-600 hover:text-gray-900 transition-colors bg-white border border-gray-200 px-4 py-2.5 rounded-xl shadow-sm"
            >
              Exit Scanner
            </button>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Left Column: Scanner Area */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col">
            
            {/* Mode Selector */}
            <div className="flex bg-gray-100 rounded-xl p-1 mb-6 w-fit mx-auto">
              <button
                onClick={switchToCamera}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  inputMode === 'camera'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                <i className="fas fa-camera mr-1.5"></i> Camera
              </button>
              <button
                onClick={switchToExternal}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  inputMode === 'external'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                <i className="fas fa-plug mr-1.5"></i> External Scanner
              </button>
            </div>

            {/* Camera / Scanner View */}
            <div className="relative w-full aspect-square max-w-[400px] mx-auto bg-gray-50 border-2 border-dashed border-gray-300 rounded-2xl flex flex-col items-center justify-center overflow-hidden mb-6">
              
              {inputMode === 'camera' && scanning && !cameraError && (
                <>
                  <Scanner
                    onScan={handleScan}
                    onError={handleError}
                    constraints={{
                      facingMode: facingMode,
                      width: { ideal: 1280 },
                      height: { ideal: 720 },
                    }}
                    scanDelay={500}
                    paused={!scanning}
                    styles={{
                      container: {
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                      },
                      video: {
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                      },
                    }}
                  />
                  {/* Laser Overlay */}
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
                    <div className="w-3/4 h-3/4 border-2 border-white/50 rounded-xl"></div>
                    <div className="absolute w-full h-0.5 bg-red-500/80 shadow-[0_0_10px_rgba(239,68,68,0.8)] animate-[scan_2s_ease-in-out_infinite]" />
                  </div>
                </>
              )}

              {cameraError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-50 p-6 text-center z-10">
                  <i className="fas fa-exclamation-triangle text-3xl text-red-500 mb-2"></i>
                  <p className="text-sm font-bold text-red-700">{cameraError}</p>
                </div>
              )}

              {(!scanning || inputMode === 'external') && !cameraError && (
                <div className="flex flex-col items-center justify-center text-gray-400">
                  <i className={`fas ${inputMode === 'camera' ? 'fa-camera' : 'fa-qrcode'} text-5xl mb-3 text-gray-300`}></i>
                  <p className="text-sm font-semibold text-center px-4">
                    {inputMode === 'camera' ? 'Camera is off' : 'Scanner is ready'}
                  </p>
                </div>
              )}
            </div>

            {/* Controls */}
            <div className="flex justify-center gap-2 mb-6">
              {inputMode === 'camera' && !cameraError && (
                <>
                  <button
                    onClick={toggleCamera}
                    className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-xl font-semibold transition-colors"
                  >
                    <i className="fas fa-sync-alt mr-1.5"></i> Flip Camera
                  </button>
                  {scanning ? (
                    <button
                      onClick={() => setScanning(false)}
                      className="text-xs bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-xl font-semibold transition-colors shadow-sm"
                    >
                      Pause
                    </button>
                  ) : (
                    <button
                      onClick={() => { scanLockRef.current = false; setScanning(true); }}
                      className="text-xs bg-[#111111] hover:bg-black text-white px-4 py-2 rounded-xl font-semibold transition-colors shadow-sm"
                    >
                      Start Camera
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Manual Input Form */}
            <form onSubmit={handleManualSubmit} className="mt-auto border-t border-gray-100 pt-5">
              <div className="flex items-center justify-between mb-2">
                <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                  {inputMode === 'external' ? 'Hardware Scanner Input' : 'Manual QR Data Entry'}
                </label>
                {inputMode === 'external' && (
                  <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1.5 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span> Ready
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  placeholder={inputMode === 'external' ? 'Scan QR code...' : 'Paste QR data...'}
                  className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all bg-gray-50 focus:bg-white"
                  autoFocus={inputMode === 'external'}
                  disabled={loading}
                />
                <button
                  type="submit"
                  disabled={loading || !manualInput.trim()}
                  className="bg-[#111111] text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-black disabled:opacity-50 transition-colors shadow-sm"
                >
                  {loading ? <i className="fas fa-circle-notch fa-spin"></i> : 'Submit'}
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: Result & Recent History */}
          <div className="flex flex-col gap-6">
            
            {/* Latest Result Card */}
            <div className={`bg-white rounded-2xl border shadow-sm p-6 transition-all duration-300 min-h-[140px] flex flex-col ${result ? (result.success ? 'border-emerald-200' : 'border-red-200') : 'border-gray-200'}`}>
              <h3 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-4">Latest Scan Result</h3>
              
              {loading ? (
                 <div className="flex-1 flex items-center justify-center">
                    <i className="fas fa-circle-notch fa-spin text-2xl text-gray-400"></i>
                 </div>
              ) : result ? (
                <div className="flex items-start gap-4 flex-1">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${result.success ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                    <i className={`fas ${result.success ? 'fa-check' : 'fa-times'} text-xl`}></i>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-lg font-bold text-gray-900">
                      {result.success ? 'Access Granted' : 'Access Denied'}
                    </h4>
                    <p className={`text-sm font-semibold ${result.success ? 'text-emerald-600' : 'text-red-600'}`}>
                      {result.message}
                    </p>

                    {result.success && attendee && attendeeFields.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-gray-100 max-h-40 overflow-y-auto">
                        {attendeeFields.map((field, idx) => (
                          <div key={idx} className="flex justify-between gap-4 py-1 text-xs">
                            <span className="text-gray-500 capitalize">{field.label}</span>
                            <span className="font-semibold text-gray-900 text-right">{field.value || '—'}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-gray-400 py-4">
                  <i className="fas fa-search text-2xl mb-2 text-gray-300"></i>
                  <p className="text-sm font-medium">Waiting for scan...</p>
                </div>
              )}

              {result && (
                <button
                  onClick={resetScan}
                  className="mt-4 w-full bg-gray-50 border border-gray-200 text-gray-700 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-gray-100 transition-colors"
                >
                  Scan Next Attendee
                </button>
              )}
            </div>

            {/* Recent Scans List */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex-1 flex flex-col min-h-0">
              <h3 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-4">Recent Scans</h3>
              
              <div className="flex-1 overflow-y-auto pr-1 space-y-2">
                {historyLoading ? (
                  <div className="flex justify-center py-6">
                    <i className="fas fa-circle-notch fa-spin text-2xl text-gray-300"></i>
                  </div>
                ) : scanHistory.length === 0 ? (
                  <p className="text-center text-xs text-gray-400 py-6 font-medium">No scans yet.</p>
                ) : (
                  scanHistory.map((scan, idx) => (
                    <div
                      key={idx}
                      onClick={() => openHistoryDetails(scan)}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100 hover:bg-gray-100 transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${scan.status === 'success' ? 'bg-white border border-gray-200 text-gray-900' : 'bg-red-100 text-red-600'}`}>
                          {getHistoryPrimaryText(scan).charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-gray-900 truncate">
                            {getHistoryPrimaryText(scan)}
                          </p>
                          <p className="text-[10px] text-gray-500 font-medium mt-0.5">
                            {new Date(scan.timestamp).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                      <span className={`text-[9px] font-bold px-2 py-1 rounded-md shrink-0 border ${statusBadge(scan.status)}`}>
                        {scan.status === 'success' ? 'SUCCESS' : 'FAILED'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* History Detail Modal */}
      {selectedHistoryScan && (
        <Modal
          isOpen={historyModalOpen}
          onClose={() => setHistoryModalOpen(false)}
          title="Scan Details"
          size="max-w-md"
        >
          <div className="space-y-4 text-sm mt-2">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Status</span>
              <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold border ${statusBadge(selectedHistoryScan.status)}`}>
                {selectedHistoryScan.status.toUpperCase()}
              </span>
            </div>
            <div className="flex justify-between items-center pb-3 border-b border-gray-100">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Time</span>
              <span className="text-gray-900 font-medium">{new Date(selectedHistoryScan.timestamp).toLocaleString()}</span>
            </div>
            {selectedHistoryScan.message && (
              <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Message</span>
                <span className="text-gray-900 font-medium">{selectedHistoryScan.message}</span>
              </div>
            )}

            <div className="pt-2">
              <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-3">Attendee Details</p>
              {selectedHistoryScan.qrDataFields && selectedHistoryScan.qrDataFields.length > 0 ? (
                <div className="bg-gray-50 rounded-xl border border-gray-100 p-3 space-y-2">
                  {selectedHistoryScan.qrDataFields.map((field, idx) => (
                    <div key={idx} className="flex justify-between gap-4 text-xs">
                      <span className="text-gray-500 capitalize">{field.label}</span>
                      <span className="font-semibold text-gray-900 text-right">{field.value || '—'}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 italic text-xs">No additional details available.</p>
              )}
            </div>
          </div>
          
          <div className="flex justify-end mt-6 pt-4 border-t border-gray-100">
            <Button variant="outline" onClick={() => setHistoryModalOpen(false)}>Close</Button>
          </div>
        </Modal>
      )}

      {/* Global CSS for scan animation */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes scan {
          0% { top: 0; opacity: 1; }
          50% { top: 100%; opacity: 0.5; }
          100% { top: 0; opacity: 1; }
        }
      `}} />
    </div>
  );
}
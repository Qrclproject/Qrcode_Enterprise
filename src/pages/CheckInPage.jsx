import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useToast } from '../components/layout/Toast';
import api from '../services/api';

export default function CheckInPage() {
  const { campaignId } = useParams();
  const navigate = useNavigate();
  const showToast = useToast();
  
  const [campaign, setCampaign] = useState(null);
  const [scanResult, setScanResult] = useState(null);
  const [recentScans, setRecentScans] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Mock fetch for campaign details and recent scans
    const fetchData = async () => {
      try {
        // In reality, replace with actual API calls
        setCampaign({ name: 'Tech Summit 2026', _id: campaignId });
        setRecentScans([
          { _id: '1', name: 'John Doe', status: 'success', time: new Date(Date.now() - 5000).toISOString() },
          { _id: '2', name: 'Jane Smith', status: 'failed', time: new Date(Date.now() - 60000).toISOString(), reason: 'Already checked in' },
        ]);
      } catch (err) {
        showToast('error', 'Failed to load', err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [campaignId, showToast]);

  // Simulate a scan (Replace with actual html5-qrcode implementation)
  const handleSimulateScan = async () => {
    setIsScanning(true);
    setScanResult(null);
    
    setTimeout(async () => {
      // Mocking a successful scan
      const mockScan = {
        name: 'Alice Johnson',
        status: 'success',
        time: new Date().toISOString(),
        ticketType: 'VIP'
      };
      
      setScanResult(mockScan);
      setRecentScans(prev => [mockScan, ...prev]);
      setIsScanning(false);
      showToast('success', 'Check-in Successful', `${mockScan.name} has been checked in.`);
    }, 2000);
  };

  if (loading) return <div className="flex-1 flex items-center justify-center"><i className="fas fa-circle-notch fa-spin text-3xl text-gray-400"></i></div>;

  return (
    <div className="flex-1 overflow-y-auto p-5 bg-gray-50/50 flex flex-col">
      <div className="max-w-4xl mx-auto w-full flex-1 flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
              <i className="fas fa-camera text-gray-900"></i> Check-In
            </h1>
            <p className="text-sm text-gray-500 font-medium mt-1">{campaign?.name}</p>
          </div>
          <button onClick={() => navigate('/check-in')} className="text-sm font-semibold text-gray-500 hover:text-gray-900 transition-colors bg-white border border-gray-200 px-4 py-2 rounded-xl shadow-sm">
            Exit Scanner
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1">
          {/* Scanner Area */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col items-center justify-center relative overflow-hidden">
            {isScanning ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/90 z-10">
                <i className="fas fa-circle-notch fa-spin text-4xl text-gray-900 mb-4"></i>
                <p className="font-bold text-gray-900">Processing QR Code...</p>
              </div>
            ) : null}

            <div className="w-full aspect-square max-w-[300px] bg-gray-50 border-2 border-dashed border-gray-300 rounded-2xl flex flex-col items-center justify-center relative overflow-hidden group hover:border-black transition-colors">
              {/* Fake Scan Laser */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-red-500/50 shadow-[0_0_10px_rgba(239,68,68,0.5)] animate-[scan_2s_ease-in-out_infinite]" />
              
              <i className="fas fa-qrcode text-5xl text-gray-300 mb-3 group-hover:text-gray-400 transition-colors"></i>
              <p className="text-sm font-semibold text-gray-500 text-center px-4">Position QR code within the frame</p>
            </div>

            <button 
              onClick={handleSimulateScan}
              disabled={isScanning}
              className="mt-8 bg-[#111111] text-white px-6 py-3 rounded-xl text-sm font-bold hover:bg-black shadow-md transition-all w-full max-w-[300px]"
            >
              Simulate Scan
            </button>
          </div>

          {/* Right Column: Result & History */}
          <div className="flex flex-col gap-6">
            {/* Scan Result Card */}
            <div className={`bg-white rounded-2xl border shadow-sm p-6 transition-all duration-300 ${scanResult ? (scanResult.status === 'success' ? 'border-green-200' : 'border-red-200') : 'border-gray-200'}`}>
              <h3 className="text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-4">Latest Scan Result</h3>
              {scanResult ? (
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${scanResult.status === 'success' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                    <i className={`fas ${scanResult.status === 'success' ? 'fa-check' : 'fa-times'} text-xl`}></i>
                  </div>
                  <div>
                    <h4 className="text-lg font-bold text-gray-900">{scanResult.name}</h4>
                    <p className={`text-sm font-semibold ${scanResult.status === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                      {scanResult.status === 'success' ? 'Valid Ticket' : 'Check-in Failed'}
                    </p>
                    {scanResult.ticketType && <p className="text-xs text-gray-500 mt-1">Type: <span className="font-bold text-gray-700">{scanResult.ticketType}</span></p>}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-6 text-gray-400">
                  <i className="fas fa-search text-2xl mb-2 text-gray-300"></i>
                  <p className="text-sm font-medium">Waiting for scan...</p>
                </div>
              )}
            </div>

            {/* Recent Scans List */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex-1 overflow-hidden flex flex-col">
              <h3 className="text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-4">Recent Scans</h3>
              <div className="flex-1 overflow-y-auto pr-2 space-y-3">
                {recentScans.map((scan, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${scan.status === 'success' ? 'bg-white border border-gray-200 text-gray-900' : 'bg-red-100 text-red-600'}`}>
                        {scan.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-gray-900">{scan.name}</p>
                        <p className="text-[10px] text-gray-500">{new Date(scan.time).toLocaleTimeString()}</p>
                      </div>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-1 rounded-md ${scan.status === 'success' ? 'bg-gray-200 text-gray-800' : 'bg-red-100 text-red-600'}`}>
                      {scan.status === 'success' ? 'SUCCESS' : 'FAILED'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Tailwind style for scan animation */}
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
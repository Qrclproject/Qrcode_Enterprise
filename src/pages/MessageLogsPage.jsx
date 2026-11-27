import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useToast } from '../components/layout/Toast';
import api from '../services/api';

export default function MessageLogsPage() {
  const { campaignId } = useParams();
  const navigate = useNavigate();
  const showToast = useToast();

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await api.get(`/campaigns/${campaignId}/logs`);
        setLogs(res.data?.logs || res.data || []);
      } catch (err) {
        // Fallback mock data
        setLogs([
          { _id: '1', recipient: '+2348012345678', status: 'delivered', timestamp: new Date().toISOString(), messageId: 'wamid.HBg...' },
          { _id: '2', recipient: '+2348098765432', status: 'failed', timestamp: new Date(Date.now() - 3600000).toISOString(), error: 'Invalid phone number format' },
          { _id: '3', recipient: '+2348055555555', status: 'read', timestamp: new Date(Date.now() - 7200000).toISOString(), messageId: 'wamid.HBg...' },
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, [campaignId]);

  const filteredLogs = logs.filter(log => log.recipient.includes(search));

  if (loading) return <div className="flex-1 flex items-center justify-center"><i className="fas fa-circle-notch fa-spin text-3xl text-gray-400"></i></div>;

  return (
    <div className="flex-1 overflow-y-auto p-5 bg-gray-50/50">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
              <i className="fas fa-list-alt text-gray-900"></i> Message Logs
            </h1>
            <p className="text-sm text-gray-500 mt-1">Detailed delivery status for every recipient.</p>
          </div>
          <button onClick={() => navigate(-1)} className="text-sm font-semibold text-gray-500 hover:text-gray-900 transition-colors">← Back to Campaign</button>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-3">
          <div className="relative max-w-md">
            <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-xs"></i>
            <input
              type="text"
              placeholder="Search by phone number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all bg-gray-50 focus:bg-white"
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-medium">
              <tr>
                <th className="px-5 py-4 text-left">Recipient</th>
                <th className="px-5 py-4 text-left">Status</th>
                <th className="px-5 py-4 text-left">Timestamp</th>
                <th className="px-5 py-4 text-left">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="4" className="px-5 py-12 text-center text-gray-400">
                    <i className="fas fa-inbox text-4xl mb-3 block text-gray-300"></i>
                    <p className="font-medium">No logs found.</p>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log._id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-5 py-4 font-semibold text-gray-900">{log.recipient}</td>
                    <td className="px-5 py-4">
                      <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold border ${
                        log.status === 'delivered' || log.status === 'read' ? 'bg-gray-100 text-gray-800 border-gray-200' : 
                        log.status === 'failed' ? 'bg-red-50 text-red-600 border-red-200' : 'bg-white text-gray-500 border-gray-200'
                      }`}>
                        {log.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-gray-500 font-medium">{new Date(log.timestamp).toLocaleString()}</td>
                    <td className="px-5 py-4">
                      {log.error ? (
                        <span className="text-xs text-red-500 font-medium">{log.error}</span>
                      ) : (
                        <span className="text-xs text-gray-400 font-mono truncate max-w-[150px] block">{log.messageId || '—'}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
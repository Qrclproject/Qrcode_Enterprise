import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useToast } from '../components/layout/Toast';
import { getCampaignById } from '../services/campaignService';
import Button from '../components/common/Button';
import StatsCard from '../components/analytics/StatsCard';

export default function CampaignDetailPage() {
  const { campaignId } = useParams();
  const navigate = useNavigate();
  const showToast = useToast();

  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCampaign = async () => {
      try {
        const res = await getCampaignById(campaignId);
        setCampaign(res.data || res);
      } catch (err) {
        showToast('error', 'Failed to load campaign', err.message);
        navigate('/history');
      } finally {
        setLoading(false);
      }
    };
    fetchCampaign();
  }, [campaignId, navigate, showToast]);

  if (loading) return <div className="flex-1 flex items-center justify-center min-h-[80vh]"><i className="fas fa-circle-notch fa-spin text-3xl text-gray-400"></i></div>;
  if (!campaign) return null;

  const total = Array.isArray(campaign.recipients) ? campaign.recipients.length : campaign.recipients || 0;
  const delivered = campaign.delivered || 0;
  const failed = campaign.failed || 0;
  const pending = total - delivered - failed;
  const successRate = total > 0 ? Math.round((delivered / total) * 100) : 0;

  return (
    <div className="flex-1 overflow-y-auto p-5 bg-gray-50/50">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold border ${
                campaign.status === 'completed' ? 'bg-[#111111] text-white border-transparent' :
                campaign.status === 'failed' ? 'bg-red-50 text-red-600 border-red-200' :
                'bg-gray-100 text-gray-800 border-gray-200'
              }`}>
                {campaign.status.toUpperCase()}
              </span>
              <span className="text-xs text-gray-500 font-medium">{new Date(campaign.createdAt).toLocaleString()}</span>
            </div>
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">{campaign.name}</h1>
            <p className="text-sm text-gray-500 mt-1">Template: <span className="font-semibold text-gray-700">{campaign.templateName || 'Custom'}</span></p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate(`/campaigns/${campaignId}/add-recipients`)}>
              <i className="fas fa-user-plus mr-1.5"></i> Add Recipients
            </Button>
            {campaign.status === 'completed' && (
              <Button variant="primary" onClick={() => navigate(`/check-in/${campaignId}`)}>
                <i className="fas fa-qrcode mr-1.5"></i> Launch Check-In
              </Button>
            )}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard label="Total Recipients" value={total} icon="fa-users" />
          <StatsCard label="Delivered" value={delivered} icon="fa-check-circle" subtitle={`${successRate}% success rate`} />
          <StatsCard label="Failed" value={failed} icon="fa-exclamation-circle" subtitle={`${total > 0 ? ((failed/total)*100).toFixed(1) : 0}% of total`} />
          <StatsCard label="Pending" value={pending} icon="fa-clock" subtitle="Currently processing" />
        </div>

        {/* Action Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Link to={`/campaigns/${campaignId}/scan-history`} className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:border-gray-300 hover:shadow-md transition-all group flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-full bg-gray-50 border border-gray-100 flex items-center justify-center mb-4 group-hover:bg-gray-100 transition-colors">
              <i className="fas fa-history text-2xl text-gray-700"></i>
            </div>
            <h3 className="font-bold text-gray-900">Scan History</h3>
            <p className="text-xs text-gray-500 mt-1 font-medium">View and export all check-in scans.</p>
          </Link>

          <Link to={`/campaigns/${campaignId}/logs`} className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm hover:border-gray-300 hover:shadow-md transition-all group flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-full bg-gray-50 border border-gray-100 flex items-center justify-center mb-4 group-hover:bg-gray-100 transition-colors">
              <i className="fas fa-list-alt text-2xl text-gray-700"></i>
            </div>
            <h3 className="font-bold text-gray-900">Message Logs</h3>
            <p className="text-xs text-gray-500 mt-1 font-medium">Detailed delivery status per recipient.</p>
          </Link>

          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-full bg-gray-50 border border-gray-100 flex items-center justify-center mb-4">
              <i className="fas fa-cog text-2xl text-gray-700"></i>
            </div>
            <h3 className="font-bold text-gray-900">Campaign Settings</h3>
            <p className="text-xs text-gray-500 mt-1 font-medium mb-3">Batch Size: {campaign.batchSize || 50}</p>
            <button onClick={() => navigate('/')} className="text-xs font-bold text-gray-900 hover:underline">Clone Settings</button>
          </div>
        </div>

      </div>
    </div>
  );
}
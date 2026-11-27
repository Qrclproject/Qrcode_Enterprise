import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCampaignHistory } from '../services/campaignService';
import { useToast } from '../components/layout/Toast';

export default function CheckInSelectorPage() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const showToast = useToast();

  useEffect(() => {
    const fetchCampaigns = async () => {
      try {
        const res = await getCampaignHistory({ limit: 50, status: 'completed' });
        const data = res.data || res;
        setCampaigns(data.campaigns || []);
      } catch (err) {
        showToast('error', 'Failed to load campaigns', err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchCampaigns();
  }, [showToast]);

  if (loading) return <div className="flex-1 flex items-center justify-center"><i className="fas fa-circle-notch fa-spin text-3xl text-gray-400"></i></div>;

  return (
    <div className="flex-1 overflow-y-auto p-5 bg-gray-50/50">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
              <i className="fas fa-check-circle text-gray-900"></i> Select Event for Check-In
            </h1>
            <p className="text-sm text-gray-500 mt-1">Choose an active campaign to begin scanning attendee QR codes.</p>
          </div>
        </div>

        {campaigns.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-gray-200 shadow-sm">
            <i className="fas fa-calendar-times text-4xl text-gray-300 mb-3 block"></i>
            <p className="font-medium text-gray-500">No active campaigns available for check-in.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {campaigns.map((campaign) => (
              <div 
                key={campaign._id} 
                className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:border-gray-300 hover:shadow-md transition-all cursor-pointer group flex flex-col"
                onClick={() => navigate(`/check-in/${campaign._id}`)}
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="w-10 h-10 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center group-hover:bg-gray-100 transition-colors">
                    <i className="fas fa-qrcode text-gray-700"></i>
                  </div>
                  <span className="text-[10px] font-bold text-gray-500 bg-gray-50 px-2 py-1 rounded-md border border-gray-200 uppercase tracking-wider">
                    Active
                  </span>
                </div>
                <h3 className="font-bold text-gray-900 text-lg mb-1">{campaign.name}</h3>
                <p className="text-xs text-gray-500 font-medium mb-4">Created {new Date(campaign.createdAt).toLocaleDateString()}</p>
                
                <div className="mt-auto pt-4 border-t border-gray-100 flex items-center justify-between text-sm">
                  <span className="text-gray-500 text-xs font-medium"><i className="fas fa-users mr-1.5"></i> {campaign.recipients?.length || 0} attendees</span>
                  <span className="text-gray-900 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    Start <i className="fas fa-arrow-right text-xs"></i>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
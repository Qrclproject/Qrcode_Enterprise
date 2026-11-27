import { useState, useEffect } from 'react';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import StatsCard from '../components/analytics/StatsCard';
import { SkeletonCard } from '../components/common/Skeleton';
import {
  getDashboard,
  getMessagesOverTime,
  getTemplateUsage,
} from '../services/analyticsService';
import { getCampaignHistory } from '../services/campaignService';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function AnalyticsPage() {
  const [stats, setStats] = useState(null);
  const [messagesData, setMessagesData] = useState(null);
  const [templateUsage, setTemplateUsage] = useState(null);
  const [recentCampaigns, setRecentCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        // ─── Parallel Fetching (Huge speed boost) ───
        const [dashRes, messagesRes, usageRes, historyRes] = await Promise.all([
          getDashboard(),
          getMessagesOverTime(14),
          getTemplateUsage(),
          getCampaignHistory({ limit: 5 }),
        ]);

        const dashboard = dashRes?.data || dashRes;
        setStats(dashboard);

        const messages = messagesRes?.data || messagesRes || [];
        const labels = messages.map((m) => m._id || m.date);
        const counts = messages.map((m) => m.count || m.total);
        setMessagesData({ labels, counts });

        const usage = usageRes?.data || usageRes || [];
        setTemplateUsage(usage);

        const history = historyRes?.campaigns || historyRes?.data?.campaigns || [];
        setRecentCampaigns(history);
      } catch (err) {
        console.error('Failed to load analytics', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, []);

  if (loading) {
    return (
      <div className="flex-1 overflow-y-auto p-5 bg-gray-50/50">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="h-8 w-64 bg-gray-200 rounded-xl animate-pulse" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="h-80 bg-white border border-gray-200 rounded-2xl animate-pulse" />
            <div className="h-80 bg-white border border-gray-200 rounded-2xl animate-pulse" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="h-72 bg-white border border-gray-200 rounded-2xl animate-pulse" />
            <div className="lg:col-span-2 h-72 bg-white border border-gray-200 rounded-2xl animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  // Chart data - Monochrome
  const lineData = {
    labels: messagesData?.labels || [],
    datasets: [
      {
        label: 'Messages Sent',
        data: messagesData?.counts || [],
        borderColor: '#111111',
        backgroundColor: 'rgba(17, 17, 17, 0.05)',
        fill: true,
        tension: 0.3,
        pointRadius: 0,
      },
    ],
  };

  const barLabels = recentCampaigns.map((c) => c.name?.substring(0, 15) || '');
  const barSent = recentCampaigns.map((c) =>
    Array.isArray(c.recipients) ? c.recipients.length : c.recipients || 0
  );
  const barDelivered = recentCampaigns.map((c) => c.delivered || 0);

  const barData = {
    labels: barLabels,
    datasets: [
      {
        label: 'Sent',
        data: barSent,
        backgroundColor: '#d1d5db',
        borderRadius: 4,
      },
      {
        label: 'Delivered',
        data: barDelivered,
        backgroundColor: '#111111',
        borderRadius: 4,
      },
    ],
  };

  const doughnutLabels = templateUsage?.map((t) => t._id || 'Unknown') || [];
  const doughnutValues = templateUsage?.map((t) => t.count) || [];
  const doughnutData = {
    labels: doughnutLabels,
    datasets: [
      {
        data: doughnutValues,
        backgroundColor: ['#111111', '#374151', '#6b7280', '#9ca3af', '#d1d5db'],
        borderWidth: 0,
      },
    ],
  };

  return (
    <div className="flex-1 overflow-y-auto p-5 bg-gray-50/50">
      <div className="max-w-7xl mx-auto space-y-6">
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
          <i className="fas fa-chart-line text-gray-900"></i> Analytics Overview
        </h1>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatsCard icon="paper-plane" label="Total Campaigns" value={stats?.totalCampaigns ?? 0} subtitle={`${stats?.delivered ?? 0} delivered`} />
          <StatsCard icon="check-circle" label="Delivered" value={stats?.totalDelivered?.toLocaleString() ?? 0} subtitle={`${stats?.totalDelivered ? ((stats.totalDelivered / Math.max(1, stats.totalSent)) * 100).toFixed(1) + '%' : '0%'} delivery rate`} />
          <StatsCard icon="exclamation-circle" label="Failed" value={stats?.totalFailed ?? 0} subtitle={`${stats?.totalFailed ? ((stats.totalFailed / Math.max(1, stats.totalSent)) * 100).toFixed(1) + '%' : '0%'} of total`} />
          <StatsCard icon="clock" label="Avg. Send Time" value={stats?.avgSendTime ? `${stats.avgSendTime}s` : 'N/A'} subtitle="per message" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
            <h2 className="font-bold text-gray-900 mb-4">Messages Sent (Last 14 Days)</h2>
            <div className="h-64">
              {messagesData && (
                <Line
                  data={lineData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                      x: { grid: { display: false } },
                      y: { border: { display: false }, grid: { color: '#f3f4f6' } }
                    }
                  }}
                />
              )}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
            <h2 className="font-bold text-gray-900 mb-4">Campaign Performance (Recent)</h2>
            <div className="h-64">
              <Bar
                data={barData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } } },
                  scales: {
                    x: { grid: { display: false } },
                    y: { border: { display: false }, grid: { color: '#f3f4f6' } }
                  }
                }}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
            <h2 className="font-bold text-gray-900 mb-4">Template Usage</h2>
            <div className="h-56 flex justify-center">
              <Doughnut
                data={doughnutData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: 'right', labels: { usePointStyle: true, boxWidth: 8 } } },
                  cutout: '75%'
                }}
              />
            </div>
          </div>
          <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 shadow-sm p-5 overflow-hidden">
            <h2 className="font-bold text-gray-900 mb-4">Recent Campaigns</h2>
            {recentCampaigns.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-4">No campaigns yet</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm text-left">
                  <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3 rounded-tl-lg">Campaign</th>
                      <th className="px-4 py-3">Sent</th>
                      <th className="px-4 py-3">Delivered</th>
                      <th className="px-4 py-3">Rate</th>
                      <th className="px-4 py-3 rounded-tr-lg">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {recentCampaigns.map((c) => {
                      const sent = Array.isArray(c.recipients) ? c.recipients.length : c.recipients || 0;
                      const delivered = c.delivered || 0;
                      const rate = sent > 0 ? ((delivered / sent) * 100).toFixed(1) + '%' : '0%';
                      const date = c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '';
                      return (
                        <tr key={c._id} className="hover:bg-gray-50/80 transition-colors">
                          <td className="px-4 py-3 font-semibold text-gray-900">{c.name}</td>
                          <td className="px-4 py-3 text-gray-600">{sent}</td>
                          <td className="px-4 py-3 text-gray-900 font-medium">{delivered}</td>
                          <td className="px-4 py-3">
                            <span className="bg-gray-100 text-gray-800 px-2 py-0.5 rounded-full text-xs font-medium">
                              {rate}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-gray-500 text-xs">{date}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
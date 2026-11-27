import { useState, useEffect } from 'react';
import { useToast } from '../components/layout/Toast';
import Button from '../components/common/Button';
import api from '../services/api';

export default function MediaLibraryPage() {
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const showToast = useToast();

  useEffect(() => {
    const fetchMedia = async () => {
      try {
        const res = await api.get('/media');
        setMedia(res.data?.data || res.data || []);
      } catch (err) {
        // Fallback mock data if API doesn't exist yet
        setMedia([
          { _id: '1', name: 'header_banner.jpg', url: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&q=80&w=400', size: '1.2 MB', createdAt: new Date().toISOString() },
          { _id: '2', name: 'qr_background.png', url: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&q=80&w=400', size: '850 KB', createdAt: new Date().toISOString() },
          { _id: '3', name: 'event_logo.png', url: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&q=80&w=400', size: '320 KB', createdAt: new Date().toISOString() },
        ]);
      } finally {
        setLoading(false);
      }
    };
    fetchMedia();
  }, []);

  const handleCopyUrl = (url) => {
    navigator.clipboard.writeText(url);
    showToast('success', 'Copied', 'Image URL copied to clipboard.');
  };

  if (loading) return <div className="flex-1 flex items-center justify-center"><i className="fas fa-circle-notch fa-spin text-3xl text-gray-400"></i></div>;

  return (
    <div className="flex-1 overflow-y-auto p-5 bg-gray-50/50">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex justify-between items-end">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
              <i className="fas fa-images text-gray-900"></i> Media Library
            </h1>
            <p className="text-sm text-gray-500 mt-1">View and manage images uploaded to the platform.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {media.map((item) => (
            <div key={item._id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden group hover:border-gray-300 transition-all flex flex-col">
              <div className="h-40 bg-gray-100 relative overflow-hidden">
                <img src={item.url} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button onClick={() => handleCopyUrl(item.url)} className="bg-white text-gray-900 p-2.5 rounded-xl shadow-lg hover:bg-gray-50 transition-colors" title="Copy URL">
                    <i className="fas fa-link"></i>
                  </button>
                  <button className="bg-red-500 text-white p-2.5 rounded-xl shadow-lg hover:bg-red-600 transition-colors" title="Delete">
                    <i className="fas fa-trash-alt"></i>
                  </button>
                </div>
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-gray-900 text-sm truncate">{item.name}</h3>
                  <p className="text-[10px] text-gray-500 mt-1 font-medium">{item.size}</p>
                </div>
                <div className="mt-3 pt-3 border-t border-gray-100 flex justify-between items-center text-[10px] text-gray-400 font-medium">
                  <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                  <span className="bg-gray-100 px-2 py-0.5 rounded-md">IMG</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
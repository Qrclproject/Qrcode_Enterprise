import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../components/layout/Toast';
import api from '../services/api';

export default function DataDeletionPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const showToast = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/data-deletion-request', { email });
      showToast('success', 'Request received', 'Your data deletion request has been submitted.');
      setEmail('');
    } catch (err) {
      showToast('error', 'Request failed', err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6 font-sans">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center mx-auto mb-4">
            <i className="fas fa-trash-alt text-gray-900 text-xl"></i>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Data Deletion Request</h2>
          <p className="text-sm text-gray-500 mt-2 leading-relaxed">
            Enter the email address associated with your account. We will process your request and delete all associated data within 30 days.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-1.5">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-black/5 focus:border-black transition-all bg-gray-50/50 focus:bg-white"
              placeholder="name@company.com"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#111111] text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-black transition-all disabled:opacity-70 flex justify-center items-center h-11"
          >
            {loading ? <i className="fas fa-circle-notch fa-spin"></i> : 'Submit Request'}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-gray-100 text-center">
          <Link to="/login" className="text-sm font-semibold text-gray-500 hover:text-gray-900 transition-colors">
            Return to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../components/layout/Toast';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const showToast = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      showToast('success', 'Welcome back', 'You have successfully logged in.');
      navigate('/');
    } catch (err) {
      showToast('error', 'Login failed', err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-white font-sans">
      {/* Left Branding Panel - Hidden on mobile */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#111111] text-white flex-col justify-between p-12 relative overflow-hidden">
        {/* Abstract Background Pattern */}
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '32px 32px' }}></div>
        
        {/* Updated Logo Section */}
        <div className="relative z-10 flex items-center gap-4">
          <div className="bg-white rounded-xl px-3 py-2 shadow-sm flex items-center justify-center">
            <img src="/logo.png" alt="Logo" className="h-50 w-auto object-contain" />
          </div>
    
        </div>

        <div className="relative z-10">
          <h1 className="text-4xl font-bold tracking-tight leading-tight mb-4">
            Automate your event<br />operations seamlessly.
          </h1>
          <p className="text-gray-400 text-sm max-w-sm">
            Manage campaigns, generate QR passes, and track attendance all from one powerful dashboard.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-4 text-xs text-gray-500">
          <span>© {new Date().getFullYear()} EventPass Inc.</span>
          <Link to="/privacy" className="hover:text-white transition-colors">Privacy</Link>
          <Link to="/terms" className="hover:text-white transition-colors">Terms</Link>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm space-y-8">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <img src="/logo.png" alt="Logo" className="h-50 w-auto object-contain" />
      
          </div>

          <div>
            <h2 className="text-2xl font-bold tracking-tight text-gray-900">Sign in to your account</h2>
            <p className="text-sm text-gray-500 mt-1.5">Enter your details to access the dashboard.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-black/5 focus:border-black transition-all bg-gray-50/50 focus:bg-white"
                placeholder="name@company.com"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-gray-700">Password</label>
                <a href="#" className="text-xs font-medium text-gray-500 hover:text-black transition-colors">Forgot password?</a>
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-black/5 focus:border-black transition-all bg-gray-50/50 focus:bg-white"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#111111] text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-black transition-all disabled:opacity-70 flex justify-center items-center h-11"
            >
              {loading ? <i className="fas fa-circle-notch fa-spin"></i> : 'Sign In'}
            </button>
          </form>

          
        </div>
      </div>
    </div>
  );
}
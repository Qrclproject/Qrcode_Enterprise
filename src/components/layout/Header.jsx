import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import api from '../../services/api';
import Modal from '../common/Modal';
import Button from '../common/Button';

// ─── Breadcrumb mapping ──────────────────────────────────────────
const breadcrumbMap = {
  '/': ['Campaigns', 'New Broadcast'],
  '/history': ['History', 'Campaign Logs'],
  '/templates': ['Templates', 'Manage Templates'],
  '/analytics': ['Analytics', 'Dashboard'],
  '/settings': ['Settings', 'Configuration'],
  '/designs': ['Designs', 'Manage Designs'],
};

export default function Header({ onToggleMobileMenu }) {
  const location = useLocation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [parent, current] = breadcrumbMap[location.pathname] || ['', 'Page'];

  // ─── WhatsApp API health status ──────────────────────────────
  const [apiStatus, setApiStatus] = useState('loading');

  useEffect(() => {
    const checkHealth = async () => {
      try {
        await api.get('/whatsapp/health');
        setApiStatus('healthy');
      } catch {
        setApiStatus('unhealthy');
      }
    };
    checkHealth();
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  // ─── Logout confirmation & loading ────────────────────────────
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      console.error('Logout failed:', err);
      setIsLoggingOut(false);
      setShowLogoutModal(false);
    }
  };

  const openLogoutModal = () => setShowLogoutModal(true);
  const closeLogoutModal = () => {
    if (!isLoggingOut) setShowLogoutModal(false);
  };

  // ─── Status styling ──────────────────────────────────────────
  const statusConfig = {
    healthy: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-700',
      border: 'border-emerald-200',
      dot: 'bg-emerald-500',
      label: 'API Healthy',
    },
    unhealthy: {
      bg: 'bg-red-50',
      text: 'text-red-700',
      border: 'border-red-200',
      dot: 'bg-red-500',
      label: 'API Error',
    },
    loading: {
      bg: 'bg-gray-50',
      text: 'text-gray-500',
      border: 'border-gray-200',
      dot: 'bg-gray-400 animate-pulse',
      label: 'Checking...',
    },
  };
  const status = statusConfig[apiStatus] || statusConfig.loading;

  return (
    <>
      <header className="h-16 bg-white/80 backdrop-blur-md border-b border-gray-200 flex items-center justify-between px-6 shrink-0 sticky top-0 z-20">
        <div className="flex items-center gap-4">
          <button
            onClick={onToggleMobileMenu}
            className="lg:hidden text-gray-500 hover:text-gray-900 focus:outline-none transition-colors"
            aria-label="Toggle sidebar"
          >
            <i className="fas fa-bars text-lg"></i>
          </button>
          <div className="text-sm font-medium text-gray-400">
            {parent} <span className="mx-1.5">/</span> <span className="text-gray-900">{current}</span>
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm text-gray-500">
          {/* ─── Dynamic health badge ─────────────────────────────── */}
          <span
            className={`${status.bg} ${status.text} ${status.border} border px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-2 transition-colors duration-300 shadow-sm`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`}></span>
            {status.label}
          </span>

          <i className="fas fa-bell text-gray-400 cursor-pointer hover:text-gray-900 transition-colors"></i>
          
          <div className="flex items-center gap-3 ml-2 pl-4 border-l border-gray-200">
            <span className="text-gray-900 font-medium text-sm">{user?.name || 'User'}</span>
            <button
              onClick={openLogoutModal}
              className="text-gray-400 hover:text-red-500 transition-colors p-1"
              title="Logout"
              disabled={isLoggingOut}
            >
              {isLoggingOut ? (
                <i className="fas fa-circle-notch fa-spin"></i>
              ) : (
                <i className="fas fa-sign-out-alt"></i>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ─── Logout Confirmation Modal ───────────────────────────── */}
      <Modal
        isOpen={showLogoutModal}
        onClose={closeLogoutModal}
        title="Confirm Logout"
        size="max-w-md"
      >
        <div className="space-y-6">
          <p className="text-sm text-gray-500">
            Are you sure you want to log out? You will need to log in again to access your account.
          </p>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-gray-100">
            <Button
              variant="outline"
              onClick={closeLogoutModal}
              disabled={isLoggingOut}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              {isLoggingOut ? (
                <>
                  <i className="fas fa-circle-notch fa-spin mr-2"></i> Logging out...
                </>
              ) : (
                'Logout'
              )}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
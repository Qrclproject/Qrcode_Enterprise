import { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

export default function Sidebar({ onCloseMobile }) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const permissions = user?.permissions || [];

  // ─── Collapsed state (persisted) ─────────────────────────────
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('sidebar_collapsed') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('sidebar_collapsed', collapsed);
  }, [collapsed]);

  const toggleCollapsed = () => {
    setCollapsed(prev => !prev);
  };

  const menuItems = [
    { to: '/', label: 'Campaign Builder', icon: 'fa-inbox', permission: 'campaigns' },
    { to: '/history', label: 'Sent History', icon: 'fa-history', permission: 'history' },
    { to: '/templates', label: 'Templates', icon: 'fa-file-alt', permission: 'templates' },
    { to: '/analytics', label: 'Analytics', icon: 'fa-chart-bar', permission: 'analytics' },
    { to: '/designs', label: 'Designs', icon: 'fa-paint-brush', permission: 'designs' },
    { to: '/excel-test', label: 'Excel Test', icon: 'fa-table', permission: 'excel-test' },
    { to: '/check-in', label: 'Check‑In', icon: 'fa-check-circle', permission: 'checkin' },
    { to: '/media', label: 'Media Library', icon: 'fa-images', permission: 'media' }
  ];

  const visibleItems = isAdmin
    ? menuItems
    : menuItems.filter(item => permissions.includes(item.permission));

  const linkClass = ({ isActive }) =>
    `flex items-center ${collapsed ? 'justify-center px-2' : 'gap-3 px-3'} py-2.5 text-sm font-medium rounded-xl transition-all duration-200 ${
      isActive 
        ? 'bg-[#111111] text-white shadow-sm' 
        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
    }`;

  return (
    <aside
      className={`${collapsed ? 'w-20' : 'w-64'} h-full bg-white border-r border-gray-200 flex flex-col z-20 transition-all duration-300`}
    >
      {/* ─── Brand + Collapse Toggle ─────────────────────────── */}
      <div className={`h-16 flex items-center border-b border-gray-200 ${collapsed ? 'justify-center px-2' : 'justify-between px-6'}`}>
        {!collapsed && (
          <div className="flex items-center gap-2">
            {/* Replace with your actual logo image if preferred */}
            <img 
              src="/logo.png" 
              alt="QRCODE.NG" 
              className="h-8 w-auto object-contain" 
            />
          </div>
        )}
        <button
          onClick={toggleCollapsed}
          className="p-2 rounded-lg text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-colors"
          title={collapsed ? 'Expand sidebar' : 'Minimise sidebar'}
        >
          <i className={`fas ${collapsed ? 'fa-chevron-right' : 'fa-chevron-left'} text-xs`}></i>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {visibleItems.length === 0 && !isAdmin && (
          <div className="text-xs text-gray-400 text-center py-4">
            {collapsed ? '—' : 'No pages assigned.'}
          </div>
        )}
        {visibleItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            className={linkClass}
            onClick={onCloseMobile}
            end={item.to === '/'}
            title={collapsed ? item.label : undefined}
          >
            <i className={`fas ${item.icon} ${collapsed ? 'text-lg' : 'w-4 text-center text-[0.95em]'}`}></i>
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
        
        {isAdmin && (
          <div className="pt-2 mt-2 border-t border-gray-100">
            <NavLink
              to="/settings"
              className={linkClass}
              onClick={onCloseMobile}
              title={collapsed ? 'Settings' : undefined}
            >
              <i className={`fas fa-cog ${collapsed ? 'text-lg' : 'w-4 text-center text-[0.95em]'}`}></i>
              {!collapsed && <span>Settings</span>}
            </NavLink>
          </div>
        )}
      </nav>

      {/* API status */}
      <div className="p-3 border-t border-gray-200">
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-2.5'} text-xs font-medium text-gray-500 bg-gray-50 rounded-xl p-3 border border-gray-100`}>
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          {!collapsed && (
            <span className="truncate">API Connected</span>
          )}
        </div>
      </div>
    </aside>
  );
}
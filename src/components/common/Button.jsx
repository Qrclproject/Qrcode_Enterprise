export default function Button({ children, variant = 'primary', icon, className = '', ...props }) {
  const base = 'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2';

  const variants = {
    primary: 'bg-[#111111] text-white hover:bg-black shadow-sm focus:ring-gray-900',
    success: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm focus:ring-emerald-500',
    outline: 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 hover:text-gray-900 shadow-sm focus:ring-gray-200',
    danger: 'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 hover:text-red-700 shadow-sm focus:ring-red-500',
    ghost: 'text-gray-500 hover:text-gray-900 hover:bg-gray-100 focus:ring-gray-200',
  };

  return (
    <button className={`${base} ${variants[variant] || variants.primary} ${className}`} {...props}>
      {icon && <i className={`fas fa-${icon} text-[0.9em]`}></i>}
      {children}
    </button>
  );
}
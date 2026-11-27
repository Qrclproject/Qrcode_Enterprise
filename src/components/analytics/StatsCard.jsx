export default function StatsCard({ icon, label, value, subtitle }) {
  // Note: The `color` prop is retained in the parent component's calls 
  // for backward compatibility, but the design is now entirely monochrome.

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-all duration-200 group">
      <div className="flex items-center gap-4">
        {/* Minimalist Icon Container */}
        <div className="w-12 h-12 rounded-full bg-gray-50 border border-gray-100 flex items-center justify-center shrink-0 group-hover:bg-gray-100 transition-colors">
          <i className={`fas fa-${icon} text-gray-900 text-lg`}></i>
        </div>
        
        {/* Text Content */}
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider truncate">
            {label}
          </p>
          <p className="text-2xl font-bold text-gray-900 tracking-tight mt-0.5">
            {value}
          </p>
        </div>
      </div>
      
      {/* Optional Subtitle */}
      {subtitle && (
        <div className="mt-4 pt-3 border-t border-gray-100">
          <p className="text-[11px] text-gray-500 font-medium">
            {subtitle}
          </p>
        </div>
      )}
    </div>
  );
}
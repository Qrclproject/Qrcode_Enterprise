export default function ToggleSwitch({ checked, onChange, label }) {
  return (
    <label className="flex items-center gap-2.5 cursor-pointer group">
      {label && <span className="text-sm text-gray-700 font-medium">{label}</span>}
      <div className="relative inline-block w-10 h-5">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange?.(e.target.checked)}
          className="sr-only"
        />
        {/* Track */}
        <div
          className={`block w-10 h-5 rounded-full transition-colors duration-300 ${
            checked ? 'bg-[#111111]' : 'bg-gray-200 group-hover:bg-gray-300'
          }`}
        ></div>
        {/* Thumb */}
        <div
          className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-transform duration-300 ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        ></div>
      </div>
    </label>
  );
}
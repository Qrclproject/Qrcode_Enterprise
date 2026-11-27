export default function Modal({ isOpen, onClose, title, children, size = 'max-w-lg' }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300"
        onClick={onClose}
      ></div>

      {/* Modal Panel */}
      <div
        className={`relative z-10 w-full ${size} bg-white rounded-2xl shadow-2xl border border-gray-100 p-6 max-h-[90vh] overflow-y-auto transform transition-all duration-300 scale-100`}
      >
        <div className="flex justify-between items-start mb-5">
          <h2 className="text-xl font-bold text-gray-900 tracking-tight">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full p-1.5 transition-colors duration-200"
          >
            <i className="fas fa-times text-sm"></i>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
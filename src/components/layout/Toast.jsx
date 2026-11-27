import { createContext, useContext, useState, useCallback } from 'react';

// Export the context once
export const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);

  const showToast = useCallback((type, title, msg) => {
    setToast({ type, title, msg });
    setTimeout(() => setToast(null), 3500);
  }, []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      {toast && (
        <div
          className={`fixed top-6 right-6 px-4 py-3.5 rounded-xl shadow-xl border bg-white transform transition-transform z-50 flex items-start gap-3 max-w-sm slide-in ${
            toast.type === 'error'
              ? 'border-red-100 border-l-4 border-l-red-500'
              : toast.type === 'warning'
              ? 'border-amber-100 border-l-4 border-l-amber-500'
              : 'border-emerald-100 border-l-4 border-l-emerald-500'
          }`}
        >
          <i
            className={`${
              toast.type === 'error'
                ? 'fas fa-exclamation-circle text-red-500'
                : toast.type === 'warning'
                ? 'fas fa-exclamation-triangle text-amber-500'
                : 'fas fa-check-circle text-emerald-500'
            } text-lg mt-0.5`}
          ></i>
          <div className="flex-1">
            <h4 className="font-bold text-sm text-gray-900 tracking-tight">{toast.title}</h4>
            <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{toast.msg}</p>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

// Optionally export a hook directly (but we already have useToast.js)
export const useToast = () => useContext(ToastContext);
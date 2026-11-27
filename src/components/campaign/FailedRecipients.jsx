export default function FailedRecipients({ failedList, onRetryAll, onRetrySingle }) {
  if (!failedList || failedList.length === 0) return null;

  return (
    <div className="bg-white border border-red-200 rounded-xl p-3.5 shadow-sm">
      <h4 className="text-[11px] font-bold text-red-600 mb-2 flex justify-between items-center uppercase tracking-wide">
        <span>❌ Failed Recipients</span>
        <span className="font-medium text-red-400 normal-case">{failedList.length} remaining</span>
      </h4>
      <div className="max-h-24 overflow-y-auto text-[10px] space-y-1">
        {failedList.map((r, idx) => (
          <div key={idx} className="flex justify-between items-center py-1.5 border-b border-gray-100 last:border-0 hover:bg-gray-50 rounded px-1 transition-colors">
            <span className="font-medium text-gray-800">{r.phone}</span>
            <span className="text-red-500 truncate max-w-[120px]">{r.reason}</span>
            <button onClick={() => onRetrySingle(idx)} className="text-gray-900 font-semibold hover:underline text-[10px] ml-2">
              Retry
            </button>
          </div>
        ))}
      </div>
      <button
        onClick={onRetryAll}
        className="mt-3 w-full bg-red-50 text-red-600 border border-red-200 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-red-100 transition-all"
      >
        Retry All Failed
      </button>
    </div>
  );
}
export default function BatchPreview({ batchSize, total }) {
  const batches = Math.ceil(total / batchSize);
  return (
    <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 shadow-sm">
      <h4 className="text-[11px] font-bold text-gray-900 mb-2 flex justify-between items-center uppercase tracking-wide">
        <span>📦 Batch Preview</span>
        <span className="font-medium text-gray-500 normal-case">{batches} batch(es)</span>
      </h4>
      <div className="max-h-32 overflow-y-auto text-[10px] space-y-0.5">
        {Array.from({ length: Math.min(batches, 10) }, (_, i) => {
          const start = i * batchSize + 1;
          const end = Math.min((i + 1) * batchSize, total);
          return (
            <div key={i} className="flex justify-between py-1 border-b border-gray-200 last:border-0 hover:bg-gray-100 rounded px-1 transition-colors">
              <span className="font-semibold text-gray-700">Batch {i + 1}</span>
              <span className="text-gray-500">{start}–{end}</span>
              <span className="text-gray-900 font-medium">{i === 0 ? 'Immediate' : `Wait ${i}x`}</span>
            </div>
          );
        })}
        {batches > 10 && (
          <div className="text-center text-gray-400 py-1 font-medium">... {batches - 10} more batches ...</div>
        )}
      </div>
    </div>
  );
}
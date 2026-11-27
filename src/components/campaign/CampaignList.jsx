const statusColors = {
  completed: 'bg-[#111111] text-white border-transparent',
  delivered: 'bg-[#111111] text-white border-transparent',
  scheduled: 'bg-gray-100 text-gray-900 border-gray-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
  cancelled: 'bg-gray-50 text-gray-500 border-gray-200',
  sending: 'bg-gray-200 text-gray-800 border-gray-300',
  draft: 'bg-gray-50 text-gray-600 border-gray-200',
};

export default function CampaignList({ campaigns, onEdit, onDelete, onView }) {
  if (!campaigns || campaigns.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-500 shadow-sm">
        <i className="fas fa-inbox text-5xl mb-3 block text-gray-300"></i>
        <p className="font-medium">No campaigns found</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm text-left whitespace-nowrap">
          <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-200">
            <tr>
              <th className="px-5 py-4">Campaign</th>
              <th className="px-5 py-4">Template</th>
              <th className="px-5 py-4">Variants</th>
              <th className="px-5 py-4">Date</th>
              <th className="px-5 py-4">Recipients</th>
              <th className="px-5 py-4">Batch Info</th>
              <th className="px-5 py-4">Status</th>
              <th className="px-5 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {campaigns.map((c) => {
              const recipCount = Array.isArray(c.recipients) ? c.recipients.length : c.recipients;
              const activeVariantCount = c.activeVariants?.length || 1;
              const totalVariants = c.variants?.length || 1;
              const variantDisplay = `${activeVariantCount}/${totalVariants}`;
              const batchInfo = `${c.batchSize || '?'} msgs · ${
                c.waitValue || '?'} ${c.waitUnit || 'min'}`;

              return (
                <tr key={c._id || c.id} className="hover:bg-gray-50/80 transition-colors group">
                  <td className="px-5 py-4 font-semibold text-gray-900">{c.name}</td>
                  <td className="px-5 py-4 text-gray-600">{c.templateName || c.template || '—'}</td>
                  <td className="px-5 py-4">
                    <span className="text-xs bg-gray-100 text-gray-700 px-2.5 py-1 rounded-md border border-gray-200 font-medium">
                      {variantDisplay} variants
                    </span>
                  </td>
                  <td className="px-5 py-4 text-gray-500 text-xs">
                    {new Date(c.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-4 font-medium text-gray-800">{recipCount}</td>
                  <td className="px-5 py-4 text-xs text-gray-500">{batchInfo}</td>
                  <td className="px-5 py-4">
                    <span
                      className={`status-badge ${statusColors[c.status] || 'bg-gray-100 text-gray-600'}`}
                    >
                      {c.status === 'completed'
                        ? 'Delivered'
                        : c.status.charAt(0).toUpperCase() + c.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => onEdit(c._id || c.id)}
                        className="text-gray-400 hover:text-gray-900 p-2 rounded-lg hover:bg-gray-200 transition-colors"
                        title="Edit & Resend"
                      >
                        <i className="fas fa-edit"></i>
                      </button>
                      <button
                        onClick={() => onDelete(c._id || c.id)}
                        className="text-gray-400 hover:text-red-500 p-2 rounded-lg hover:bg-red-50 transition-colors"
                        title="Delete"
                      >
                        <i className="fas fa-trash-alt"></i>
                      </button>
                      {onView && (
                        <button
                          onClick={() => onView(c._id || c.id)}
                          className="text-gray-400 hover:text-gray-900 p-2 rounded-lg hover:bg-gray-200 transition-colors"
                          title="View details"
                        >
                          <i className="fas fa-eye"></i>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
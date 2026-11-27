import { categoryColor, categoryIcon, categoryEmoji } from '../../utils/constants';

export default function TemplateCard({ template, onEdit, onClone, onDelete, selected, onSelect, onEditProperties }) {
  const variantCount = template.variants?.length || 1;
  const activeCount = template.variants?.filter(v => v.active).length || 1;
  const templateId = template._id || template.id;

  const buttonLabel = {
    phone_number: '📞 Call',
    url: '🔗 URL',
  }[template.buttonType] || null;

  return (
    <div className="relative bg-white rounded-2xl border border-gray-200 p-5 template-card flex flex-col shadow-sm hover:border-gray-300 transition-all">
      {onSelect && (
        <div className="absolute top-4 left-4 z-10">
          <input
            type="checkbox"
            checked={selected || false}
            onChange={(e) => onSelect(templateId, e.target.checked)}
            className="w-4 h-4 text-black border-gray-300 rounded focus:ring-black cursor-pointer accent-black"
          />
        </div>
      )}

      <div className="flex items-start justify-between mb-4 ml-6">
        <div className="w-10 h-10 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center">
          <i className={`fas fa-${categoryIcon(template.category)} text-gray-600`}></i>
        </div>
        <div className="flex gap-1">
          <button
            onClick={() => onEdit(templateId)}
            className="text-gray-400 hover:text-gray-900 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            title="Edit Variants"
          >
            <i className="fas fa-edit text-sm"></i>
          </button>
          {onEditProperties && (
            <button
              onClick={() => onEditProperties(template)}
              className="text-gray-400 hover:text-gray-900 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
              title="Edit Template Properties"
            >
              <i className="fas fa-cog text-sm"></i>
            </button>
          )}
          <button onClick={() => onClone(templateId)} className="text-gray-400 hover:text-gray-900 p-1.5 rounded-lg hover:bg-gray-100 transition-colors" title="Clone">
            <i className="fas fa-clone text-sm"></i>
          </button>
          <button onClick={() => onDelete(templateId)} className="text-gray-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition-colors" title="Delete">
            <i className="fas fa-trash-alt text-sm"></i>
          </button>
        </div>
      </div>

      <h3 className="font-bold text-gray-900 text-base">{template.name}</h3>
      {template.whatsappTemplateName && (
        <p className="text-[11px] text-gray-500 mt-1 truncate">
          <span className="font-mono bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">WhatsApp: {template.whatsappTemplateName}</span>
        </p>
      )}

      {buttonLabel && (
        <span className="inline-block mt-2 text-[10px] font-semibold text-gray-700 bg-gray-50 px-2 py-0.5 rounded-md border border-gray-200 w-fit">
          {buttonLabel}
        </span>
      )}

      {/* Quick Reply Buttons */}
      {template.quickReplies?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {template.quickReplies.map((qr, idx) => (
            <span
              key={idx}
              className="text-[10px] bg-gray-50 text-gray-600 border border-gray-200 px-2 py-0.5 rounded-md"
            >
              {qr}
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 mt-3">
        {template.variants?.map(v => (
          <span
            key={v.label}
            className={`text-[10px] px-2 py-0.5 rounded-md border font-medium ${
              v.active ? 'bg-[#111111] text-white border-[#111111]' : 'bg-gray-50 text-gray-400 border-gray-200 line-through'
            }`}
          >
            {v.label}
          </span>
        ))}
      </div>

      <p className="text-[11px] text-gray-500 mt-3 font-medium">
        {activeCount}/{variantCount} active · Used {template.usageCount || 0}x
      </p>

      <div className="mt-auto pt-4 flex items-center justify-between text-[10px] text-gray-400 border-t border-gray-100 mt-4">
        <span className="font-medium">{template.showQR ? '📸 QR image' : '💬 Text only'}</span>
        <span className="capitalize font-medium">{categoryEmoji(template.category)} {template.category}</span>
      </div>
    </div>
  );
}
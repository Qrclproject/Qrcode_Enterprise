import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { deleteTemplateVariant } from '../../services/templateService';
import VariantBodyEditor from './VariantBodyEditor';

export default function VariantEditor({
  variants: initialVariants,
  onSave,
  onCancel,
  templateId,
  templateName,
  whatsappTemplateName,
  showToast,
}) {
  const [variants, setVariants] = useState(initialVariants || []);
  const navigate = useNavigate();

  useEffect(() => {
    setVariants(initialVariants || []);
  }, [initialVariants]);

  const handleLabelChange = (index, value) => {
    const updated = [...variants];
    updated[index] = { ...updated[index], label: value };
    setVariants(updated);
  };

  const handleBodyChange = (index, value) => {
    const updated = [...variants];
    updated[index] = { ...updated[index], body: value };
    setVariants(updated);
  };

  const toggleActive = (index) => {
    const updated = [...variants];
    const newActive = !updated[index].active;
    if (!newActive && updated.filter((v) => v.active).length <= 1) return;
    updated[index] = { ...updated[index], active: newActive };
    setVariants(updated);
  };

  const addVariant = () => {
    if (variants.length >= 5) return;
    const newVariant = {
      label: `Variant ${variants.length + 1}`,
      body: 'Hi {{1}}, your pass for {{2}} on {{3}} is ready.',
      active: true,
    };
    setVariants([...variants, newVariant]);
  };

  const removeVariant = async (index) => {
    if (variants.length <= 1) return;
    if (templateId) {
      try {
        await deleteTemplateVariant(templateId, index);
      } catch (err) {
        showToast('error', 'Failed to delete variant', err.response?.data?.message || err.message);
        return;
      }
    }
    setVariants(variants.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    if (!variants.some((v) => v.body.trim().length > 0)) {
      showToast('warning', 'Add content', 'Please add content to at least one variant.');
      return;
    }
    onSave(variants);
  };

  return (
    <div className="space-y-5">
      {/* ─── Header: show both template names ─── */}
      <div className="border-b border-gray-100 pb-4 mb-2">
        <h2 className="text-lg font-bold text-gray-900">{templateName}</h2>
        {whatsappTemplateName && (
          <p className="text-xs text-gray-500 mt-1">
            WhatsApp template: <span className="font-mono bg-gray-100 border border-gray-200 px-1.5 py-0.5 rounded text-gray-700">{whatsappTemplateName}</span>
          </p>
        )}
      </div>

      {/* Placeholder guidelines */}
      <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-xs text-gray-700 shadow-sm">
        <p className="font-bold flex items-center gap-1.5"><i className="fas fa-info-circle text-gray-400"></i> Placeholder guidelines</p>
        <ul className="list-disc list-inside mt-1.5 space-y-1 text-gray-600 font-medium">
          <li>
            Use <code className="bg-white border border-gray-200 px-1 rounded text-gray-900">{'{{1}}'}</code>,{' '}
            <code className="bg-white border border-gray-200 px-1 rounded text-gray-900">{'{{2}}'}</code>, … for dynamic content.
          </li>
          <li>The number of placeholders must match your Meta WhatsApp template.</li>
          <li>In the Campaign Builder, you will map columns to these numbers.</li>
        </ul>
      </div>

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-gray-900">📝 Message Variants</h3>
        <button
          onClick={addVariant}
          disabled={variants.length >= 5}
          className="text-gray-900 text-xs font-bold hover:underline disabled:opacity-40"
        >
          + Add Variant
        </button>
      </div>
      <p className="text-[10px] text-gray-400 font-medium">
        Each recipient randomly receives one active variant.
      </p>

      {variants.map((v, idx) => (
        <div key={idx} className="bg-white rounded-xl border border-gray-200 p-4 space-y-4 shadow-sm hover:border-gray-300 transition-colors">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => toggleActive(idx)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all ${
                  v.active
                    ? 'bg-[#111111] text-white border-[#111111] shadow-sm'
                    : 'bg-gray-100 text-gray-500 border-gray-200 hover:bg-gray-200'
                }`}
              >
                {v.active ? '●' : '○'} {v.label || `Variant ${idx + 1}`}
              </button>
              <span className="text-[10px] text-gray-400 font-medium">Variant {idx + 1}</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => navigate(`/templates/${templateId}/variants/${idx}`)}
                className="text-gray-400 hover:text-gray-900 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                title="Edit in full editor"
              >
                <i className="fas fa-pencil-alt text-xs"></i>
              </button>
              <button
                onClick={() => removeVariant(idx)}
                className="text-gray-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                title="Delete this variant"
              >
                <i className="fas fa-times text-xs"></i>
              </button>
            </div>
          </div>

          {/* Variant label */}
          <div>
            <label className="text-[10px] text-gray-500 font-bold uppercase tracking-wide mb-1 block">Label</label>
            <input
              type="text"
              value={v.label}
              onChange={(e) => handleLabelChange(idx, e.target.value)}
              placeholder="Label"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-900 focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all"
            />
          </div>

          {/* Message body container */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[10px] text-gray-500 font-bold uppercase tracking-wide">Message Body</label>
            </div>
            <VariantBodyEditor 
              value={v.body} 
              onChange={(value) => handleBodyChange(idx, value)} 
              showToolbar={false} 
            />
          </div>
        </div>
      ))}

      {/* Action Footer Buttons */}
      <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
        <button 
          onClick={onCancel} 
          className="text-gray-600 border border-gray-200 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-gray-50 transition-colors"
        >
          Cancel
        </button>
        <button 
          onClick={handleSave} 
          className="bg-[#111111] text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-black shadow-sm transition-all"
        >
          Save Changes
        </button>
      </div>
    </div>
  );
}
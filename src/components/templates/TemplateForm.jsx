import { useState } from 'react';
import Modal from '../common/Modal';

export default function TemplateForm({ isOpen, onClose, onSave, initialData }) {
  const [name, setName] = useState(initialData?.name || '');
  const [whatsappTemplateName, setWhatsappTemplateName] = useState(initialData?.whatsappTemplateName || '');
  const [category, setCategory] = useState(initialData?.category || 'delivery');
  const [showQR, setShowQR] = useState(initialData?.showQR ?? true);
  const [buttonType, setButtonType] = useState(initialData?.buttonType || 'none');
  const [buttonText, setButtonText] = useState(initialData?.buttonText || '');
  const [buttonValue, setButtonValue] = useState(initialData?.buttonValue || '');
  const [quickReplies, setQuickReplies] = useState(initialData?.quickReplies || []);

  const addQuickReply = () => {
    setQuickReplies([...quickReplies, '']);
  };

  const updateQuickReply = (index, value) => {
    const updated = [...quickReplies];
    updated[index] = value;
    setQuickReplies(updated);
  };

  const removeQuickReply = (index) => {
    const updated = quickReplies.filter((_, i) => i !== index);
    setQuickReplies(updated);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanedQuickReplies = quickReplies.map(q => q.trim()).filter(Boolean);
    onSave({
      name,
      whatsappTemplateName,
      category,
      showQR,
      buttonType,
      buttonText,
      buttonValue,
      quickReplies: cleanedQuickReplies,
    });
  };

  const inputClass = "w-full mt-1.5 border border-gray-200 rounded-xl p-2.5 text-sm text-gray-900 focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all bg-white";
  const labelClass = "text-[11px] font-bold text-gray-500 uppercase tracking-wide";

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={initialData ? 'Edit Template' : 'Create Template'} size="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelClass}>Template Name (Internal)</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
            required
            placeholder="e.g., Invitation Message"
          />
        </div>
        <div>
          <label className={labelClass}>WhatsApp Template Name</label>
          <input
            type="text"
            value={whatsappTemplateName}
            onChange={(e) => setWhatsappTemplateName(e.target.value)}
            className={inputClass}
            required
            placeholder="Exact name from Meta Business Suite"
          />
          <p className="text-[10px] text-gray-400 mt-1.5">
            This must match the template name you created in your WhatsApp Business account.
          </p>
        </div>

        <div>
          <label className={labelClass}>Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={inputClass}
          >
            <option value="delivery">🎫 Delivery</option>
            <option value="reminder">⏰ Reminder</option>
            <option value="thanks">💌 Thanks</option>
            <option value="custom">📋 Custom</option>
            <option value="marketing">📢 Marketing</option>
          </select>
        </div>

        <div className="flex items-center gap-2.5 bg-gray-50 p-3 rounded-xl border border-gray-100">
          <input
            type="checkbox"
            checked={showQR}
            onChange={(e) => setShowQR(e.target.checked)}
            className="rounded accent-black w-4 h-4 cursor-pointer"
          />
          <span className="text-sm text-gray-700 font-medium select-none cursor-pointer">Include QR Code Header</span>
        </div>

        {/* CTA Button Configuration */}
        <div className="border-t border-gray-100 pt-4">
          <label className={labelClass}>Call‑to‑Action Button</label>
          <select
            value={buttonType}
            onChange={(e) => {
              setButtonType(e.target.value);
              if (e.target.value === 'none') {
                setButtonText('');
                setButtonValue('');
              }
            }}
            className={inputClass}
          >
            <option value="none">None</option>
            <option value="phone_number">📞 Call Phone Number</option>
            <option value="url">🔗 Visit URL</option>
          </select>

          {buttonType !== 'none' && (
            <>
              <div className="mt-3">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">Button Text</label>
                <input
                  type="text"
                  value={buttonText}
                  onChange={(e) => setButtonText(e.target.value)}
                  className={inputClass}
                  placeholder={buttonType === 'phone_number' ? 'Call Now' : 'Learn More'}
                  required={buttonType !== 'none'}
                  maxLength={40}
                />
              </div>
              <div className="mt-3">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">
                  {buttonType === 'phone_number' ? 'Phone Number' : 'URL'}
                </label>
                <input
                  type={buttonType === 'phone_number' ? 'tel' : 'url'}
                  value={buttonValue}
                  onChange={(e) => setButtonValue(e.target.value)}
                  className={inputClass}
                  placeholder={buttonType === 'phone_number' ? '+2348012345678' : 'https://example.com'}
                  required={buttonType !== 'none'}
                />
              </div>
            </>
          )}
        </div>

        {/* Quick Reply Buttons */}
        <div className="border-t border-gray-100 pt-4">
          <label className={labelClass}>Quick Reply Buttons</label>
          <p className="text-[10px] text-gray-400 mt-1 mb-2">
            Add up to 3 buttons. These must be defined in the WhatsApp template.
          </p>
          {quickReplies.map((qr, idx) => (
            <div key={idx} className="flex items-center gap-2 mt-2">
              <input
                type="text"
                value={qr}
                onChange={(e) => updateQuickReply(idx, e.target.value)}
                className={inputClass + " !mt-0"}
                placeholder={`Button ${idx + 1}`}
              />
              <button
                type="button"
                onClick={() => removeQuickReply(idx)}
                className="text-gray-400 hover:text-red-500 p-2 rounded-lg hover:bg-red-50 transition-colors"
                title="Remove"
              >
                <i className="fas fa-trash-alt text-sm"></i>
              </button>
            </div>
          ))}
          {quickReplies.length < 3 && (
            <button
              type="button"
              onClick={addQuickReply}
              className="mt-2 text-xs text-gray-900 font-semibold hover:underline flex items-center gap-1"
            >
              <i className="fas fa-plus"></i> Add Button
            </button>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-gray-100 mt-2">
          <button
            type="button"
            onClick={onClose}
            className="text-gray-600 border border-gray-200 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="bg-[#111111] text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-black shadow-sm transition-all"
          >
            Save
          </button>
        </div>
      </form>
    </Modal>
  );
}
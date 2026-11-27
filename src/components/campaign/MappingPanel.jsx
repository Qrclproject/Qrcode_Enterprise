import { useState } from 'react';

const extractPlaceholders = (body) => {
  const matches = body.match(/{{(\d+)}}/g) || [];
  return matches.map(m => parseInt(m.match(/\d+/)[0], 10)).sort((a, b) => a - b);
};

export default function MappingPanel({
  columns,
  mapping,
  setMapping,
  template,
  setTemplate,
  templates,
  templateDefinitions,
  activeVariants,
  toggleVariant,
  customMessage,
  setCustomMessage,
  qrDataFields = [],
  textOverlayPlaceholders = [],
  showQrFields = false,
}) {
  const tplDef = templateDefinitions[template];
  const activeVariant = tplDef?.variants?.find(v => v.active) || tplDef?.variants?.[0];
  const variantPlaceholders = activeVariant ? extractPlaceholders(activeVariant.body) : [];

  const renderPlaceholderDropdown = (key, labelPrefix) => {
    const label = labelPrefix || `Placeholder ${key}`;
    return (
      <div key={key}>
        <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wide">
          {label} → {"{{" + key + "}}"}
        </label>
        <select
          value={mapping.placeholders?.[key] || ''}
          onChange={(e) => {
            const newPlaceholders = { ...(mapping.placeholders || {}) };
            newPlaceholders[key] = e.target.value;
            setMapping({ ...mapping, placeholders: newPlaceholders });
          }}
          className="w-full bg-white border border-gray-200 text-gray-900 text-sm rounded-xl p-2.5 mt-1.5 focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all"
        >
          <option value="">-- Select Column --</option>
          {columns.map(col => <option key={col} value={col}>[{col}]</option>)}
        </select>
      </div>
    );
  };

  return (
    <div className="dashboard-panel p-5">
      <div className="panel-header">
        <div className="panel-badge">2</div> COLUMN MAPPING
      </div>
      <div className="space-y-4 flex-1">
        
        {/* ─── Phone Number (always required) ─── */}
        <div>
          <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wide">Phone Number</label>
          <select
            value={mapping.phone || ''}
            onChange={(e) => setMapping({ ...mapping, phone: e.target.value })}
            className="w-full bg-white border border-gray-200 text-gray-900 text-sm rounded-xl p-2.5 mt-1.5 focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all"
          >
            <option value="">-- Select Column --</option>
            {columns.map(col => <option key={col} value={col}>[{col}]</option>)}
          </select>
        </div>

        {/* ─── QR Image URL (optional, for header) ─── */}
        <div>
          <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wide">QR Image URL → Header</label>
          <select
            value={mapping.qr || ''}
            onChange={(e) => setMapping({ ...mapping, qr: e.target.value })}
            className="w-full bg-white border border-gray-200 text-gray-900 text-sm rounded-xl p-2.5 mt-1.5 focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all"
          >
            <option value="">-- Select Column --</option>
            {columns.map(col => <option key={col} value={col}>[{col}]</option>)}
          </select>
        </div>

        {/* ─── VARIANT PLACEHOLDERS ─── */}
        {variantPlaceholders.length > 0 && (
          <div className="border-t border-gray-100 pt-4">
            <h4 className="text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-3">Message Variant Placeholders</h4>
            {variantPlaceholders.map(num => renderPlaceholderDropdown(String(num)))}
          </div>
        )}

        {/* ─── QR DATA FIELDS ─── */}
        {showQrFields && qrDataFields.length > 0 && (
          <div className="border-t border-gray-100 pt-4">
            <h4 className="text-[11px] font-bold text-gray-900 uppercase tracking-wide flex items-center gap-1.5">
              <i className="fas fa-qrcode"></i> QR Data Fields
            </h4>
            <p className="text-[10px] text-gray-500 mt-1">
              These fields will be encrypted inside the QR code.
            </p>
            {qrDataFields.map(key => renderPlaceholderDropdown(key, `QR Data ${key}`))}
          </div>
        )}

        {/* ─── TEXT OVERLAYS ─── */}
        {showQrFields && textOverlayPlaceholders.length > 0 && (
          <div className="border-t border-gray-100 pt-4">
            <h4 className="text-[11px] font-bold text-gray-900 uppercase tracking-wide flex items-center gap-1.5">
              <i className="fas fa-font"></i> Text Overlays
            </h4>
            <p className="text-[10px] text-gray-500 mt-1">
              These fields will be drawn on the pass image.
            </p>
            {textOverlayPlaceholders.map(key => renderPlaceholderDropdown(key, `Overlay ${key}`))}
          </div>
        )}

        {/* ─── Template Selector ─── */}
        <div className="pt-4 border-t border-gray-100">
          <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wide">Template Category</label>
          <select
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
            className="w-full bg-white border border-gray-200 text-gray-900 text-sm rounded-xl p-2.5 mt-1.5 focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all font-medium"
          >
            {templates.map(t => (
              <option key={t.id} value={t.id}>
                {t.name} {t.whatsappTemplateName ? `(WhatsApp: ${t.whatsappTemplateName})` : ''}
              </option>
            ))}
          </select>
        </div>

        {/* ─── Variant Pills ─── */}
        {template !== 'tpl4' && (
          <div className="pt-2">
            <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wide">
              Active Variants <span className="text-gray-400 normal-case font-normal">(random per recipient)</span>
            </label>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {tplDef?.variants?.map((v, idx) => {
                const isActive = activeVariants[template]?.includes(idx);
                return (
                  <button
                    key={idx}
                    onClick={() => toggleVariant(template, idx)}
                    className={`variant-pill px-3 py-1 rounded-full text-xs font-medium ${
                      isActive ? 'active' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {v.label} {isActive ? '✓' : ''}
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-gray-500 mt-2">
              Each recipient randomly gets one of the <strong className="text-gray-900">active</strong> variants.
            </p>
          </div>
        )}

        {/* ─── Custom Message (only for tpl4) ─── */}
        {template === 'tpl4' && (
          <div className="pt-2">
            <textarea
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              className="w-full border border-gray-200 rounded-xl p-3 text-sm resize-none h-20 focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all"
              placeholder="Type custom message... Use {{1}} {{2}} {{3}} for variables."
            />
            <div className="text-xs text-gray-400 text-right mt-1">{customMessage.length}/1024</div>
          </div>
        )}
      </div>
    </div>
  );
}
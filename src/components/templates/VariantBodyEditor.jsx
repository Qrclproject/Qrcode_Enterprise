import { useRef, useState, useCallback } from 'react';

export default function VariantBodyEditor({ value, onChange, showToolbar = false }) {
  const textareaRef = useRef(null);
  const [preview, setPreview] = useState('');

  const updatePreview = useCallback((text) => {
    let formatted = text
      .replace(/\*(.*?)\*/g, '<strong>$1</strong>')
      .replace(/_(.*?)_/g, '<em>$1</em>')
      .replace(/~(.*?)~/g, '<del>$1</del>')
      .replace(/```([\s\S]*?)```/g, '<code class="bg-gray-100 px-1 rounded">$1</code>')
      .replace(/`([^`]+)`/g, '<code class="bg-gray-100 px-1 rounded">$1</code>')
      .replace(/\n/g, '<br>');
    setPreview(formatted);
  }, []);

  const handleChange = (e) => {
    const val = e.target.value;
    onChange(val);
    updatePreview(val);
  };

  const wrapSelection = (wrapperStart, wrapperEnd = wrapperStart) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end);
    const newText =
      value.slice(0, start) + wrapperStart + selected + wrapperEnd + value.slice(end);
    onChange(newText);
    updatePreview(newText);
    setTimeout(() => {
      el.focus();
      if (start === end) {
        el.setSelectionRange(start + wrapperStart.length, start + wrapperStart.length);
      } else {
        el.setSelectionRange(start + wrapperStart.length, start + wrapperStart.length + selected.length);
      }
    }, 0);
  };

  const insertText = (text, cursorOffset = 0) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const newValue = value.slice(0, start) + text + value.slice(end);
    onChange(newValue);
    updatePreview(newValue);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(
        start + cursorOffset,
        start + cursorOffset
      );
    }, 0);
  };

  const insertVariablePlaceholder = () => {
    insertText('{{}}', 3);
  };

  return (
    <div className={showToolbar ? 'border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm' : ''}>
      {showToolbar && (
        <div className="flex items-center gap-0.5 bg-gray-50 px-2 py-1.5 border-b border-gray-200 flex-wrap">
          <button type="button" onClick={() => wrapSelection('*')} className="px-2 py-1 text-xs font-bold text-gray-700 hover:bg-white hover:shadow-sm rounded transition-all" title="Bold"><strong>B</strong></button>
          <button type="button" onClick={() => wrapSelection('_')} className="px-2 py-1 text-xs italic text-gray-700 hover:bg-white hover:shadow-sm rounded transition-all" title="Italic"><em>I</em></button>
          <button type="button" onClick={() => wrapSelection('~')} className="px-2 py-1 text-xs line-through text-gray-700 hover:bg-white hover:shadow-sm rounded transition-all" title="Strikethrough"><span className="line-through">S</span></button>
          <span className="w-px h-4 bg-gray-300 mx-1"></span>
          <button type="button" onClick={() => wrapSelection('`')} className="px-2 py-1 text-xs font-mono text-gray-700 hover:bg-white hover:shadow-sm rounded transition-all" title="Inline code">&lt;/&gt;</button>
          <button type="button" onClick={() => wrapSelection('```\n', '\n```')} className="px-2 py-1 text-xs font-mono text-gray-700 hover:bg-white hover:shadow-sm rounded transition-all" title="Code block">&lt;/&gt; block</button>
          <span className="w-px h-4 bg-gray-300 mx-1"></span>
          <button
            type="button"
            onClick={insertVariablePlaceholder}
            className="px-2 py-1 text-[10px] border border-gray-200 rounded-md bg-white text-gray-700 font-medium hover:bg-gray-100 transition-colors shadow-sm"
            title="Insert variable placeholder"
          >
            {'{{ }}'}
          </button>
          <span className="flex-1"></span>
          <button type="button" onClick={() => document.execCommand('undo')} className="px-2 py-1 text-xs text-gray-500 hover:text-gray-900 hover:bg-white hover:shadow-sm rounded transition-all" title="Undo"><i className="fas fa-undo"></i></button>
          <button type="button" onClick={() => document.execCommand('redo')} className="px-2 py-1 text-xs text-gray-500 hover:text-gray-900 hover:bg-white hover:shadow-sm rounded transition-all" title="Redo"><i className="fas fa-redo"></i></button>
        </div>
      )}

      <textarea
        ref={textareaRef}
        rows={showToolbar ? 8 : 5}
        value={value}
        onChange={handleChange}
        placeholder="Type your message… Use {{variable}} for placeholders."
        className={`w-full px-3 py-2.5 text-sm text-gray-900 resize-y focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all ${
          showToolbar ? 'border-0' : 'border border-gray-200 rounded-xl'
        }`}
      />

      {preview && (
        <div className="mt-2 bg-gray-50 p-3 rounded-xl border border-gray-100 text-sm shadow-sm">
          <p className="text-gray-500 mb-1 uppercase text-[10px] font-bold tracking-wide">Preview</p>
          <div className="text-gray-900 leading-relaxed" dangerouslySetInnerHTML={{ __html: preview }} />
        </div>
      )}
    </div>
  );
}
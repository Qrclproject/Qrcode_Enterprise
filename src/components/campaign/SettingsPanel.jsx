import { useState } from 'react';
import ProgressBar from '../common/ProgressBar';
import ToggleSwitch from '../common/ToggleSwitch';
import { COUNTRY_OPTIONS, DEFAULT_COUNTRY_CODE } from '../../utils/countries';

export default function SettingsPanel({
  batchSize, setBatchSize,
  waitValue, setWaitValue,
  waitUnit, setWaitUnit,
  scheduleTime, setScheduleTime,
  onLaunch, onTestSend,
  isRunning, progress, status,
  variantCount,
  generateQr,
  onToggleQR,
  onOpenDesignModal,
  selectedDesignName,
  headerImageUrl,
  onHeaderImageUpload,
  uploadingHeader,
  panelDisabled,
  canLaunch,
  headerImageEnabled,

  // ✅ NEW: phone-number normalization
  autoAddCountryCode,
  setAutoAddCountryCode,
  defaultCountryCode,
  setDefaultCountryCode,
}) {
  const [testNumber, setTestNumber] = useState('');

  return (
    <div className="dashboard-panel p-5">
      <div className="panel-header">
        <div className="panel-badge">4</div> SETTINGS & LAUNCH
      </div>

      <fieldset disabled={panelDisabled} className="space-y-4 flex-1">
        {/* ─── Phone Number Formatting (NEW) ─────────────────── */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-gray-700 uppercase tracking-wide flex items-center gap-1.5">
              <i className="fas fa-phone text-gray-400"></i>
              Auto-add Country Code
            </span>
            <ToggleSwitch
              checked={autoAddCountryCode}
              onChange={setAutoAddCountryCode}
            />
          </div>

          {autoAddCountryCode ? (
            <>
              <div>
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">
                  Default Country
                </label>
                <select
                  value={defaultCountryCode || DEFAULT_COUNTRY_CODE}
                  onChange={(e) => setDefaultCountryCode(e.target.value)}
                  className="w-full bg-white border border-gray-200 text-gray-900 text-sm rounded-xl p-2.5 mt-1.5 focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all"
                >
                  {COUNTRY_OPTIONS.map((o) => (
                    <option key={o.code} value={o.code}>
                      {o.flag} {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-[10px] text-gray-500 leading-relaxed">
                Local numbers (e.g. <code className="bg-gray-200 text-gray-800 px-1 py-0.5 rounded text-[10px]">0812…</code>) will
                be converted to <code className="bg-gray-200 text-gray-800 px-1 py-0.5 rounded text-[10px]">
                  {defaultCountryCode || DEFAULT_COUNTRY_CODE}812…
                </code>
              </p>
            </>
          ) : (
            <p className="text-[10px] text-gray-500 leading-relaxed">
              Numbers are stored exactly as submitted (minus separators). Make sure
              your spreadsheet already includes the country code.
            </p>
          )}
        </div>

        {/* Messages Per Batch */}
        <div>
          <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wide">Messages Per Batch</label>
          <div className="flex items-center gap-2 mt-1.5">
            <input type="number" value={batchSize} onChange={(e) => setBatchSize(Number(e.target.value))}
              min="1" max="500" className="w-full bg-white border border-gray-200 text-gray-900 text-sm rounded-xl p-2.5 focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all" />
            <span className="text-xs text-gray-500 font-medium">contacts</span>
          </div>
        </div>

        {/* Wait Between Batches */}
        <div>
          <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wide">Wait Between Batches</label>
          <div className="flex items-center gap-2 mt-1.5">
            <input type="number" value={waitValue} onChange={(e) => setWaitValue(Number(e.target.value))}
              min="1" max="999" className="w-24 bg-white border border-gray-200 text-gray-900 text-sm rounded-xl p-2.5 focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all" />
            <select value={waitUnit} onChange={(e) => setWaitUnit(e.target.value)}
              className="flex-1 bg-white border border-gray-200 text-gray-900 text-sm rounded-xl p-2.5 focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all">
              <option value="seconds">Seconds</option>
              <option value="minutes">Minutes</option>
              <option value="hours">Hours</option>
              <option value="days">Days</option>
            </select>
          </div>
        </div>

        {/* Schedule */}
        <div>
          <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wide">Start Sending At (optional)</label>
          <input type="datetime-local" value={scheduleTime} onChange={(e) => setScheduleTime(e.target.value)}
            className="w-full bg-white border border-gray-200 text-gray-900 text-sm rounded-xl p-2.5 mt-1.5 focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all" />
        </div>

        {/* Static Header Image */}
        <div className={`border-t border-gray-100 pt-4 ${!headerImageEnabled ? 'opacity-50' : ''}`}>
          <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wide">
            Attach Header Image (optional)
          </label>
          <p className="text-[10px] text-gray-500 mt-1">
            Use the same image for all recipients. Overrides personalised QR codes.
          </p>
          {!headerImageEnabled && (
            <p className="text-[10px] text-gray-600 mt-2 bg-gray-100 p-2 rounded-lg border border-gray-200">
              Turn on <strong>Include Header Image</strong> in Live Preview to activate this section.
            </p>
          )}
          <input
            type="file"
            accept="image/*"
            onChange={(e) => onHeaderImageUpload(e.target.files[0])}
            className="w-full text-xs mt-2 border border-gray-200 rounded-xl p-2 bg-white focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[11px] file:font-semibold file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200"
            disabled={uploadingHeader || !headerImageEnabled}
          />
          {uploadingHeader && (
            <span className="text-xs text-gray-600 flex items-center gap-1.5 mt-2">
              <i className="fas fa-circle-notch fa-spin"></i> Uploading...
            </span>
          )}
          {headerImageUrl && !uploadingHeader && (
            <div className="mt-2 flex items-center gap-2 bg-gray-50 p-2 rounded-xl border border-gray-100">
              <img src={headerImageUrl} alt="Header" className="w-10 h-10 object-cover rounded-lg border border-gray-200" />
              <span className="text-[11px] font-medium text-gray-900">✓ Image ready</span>
              <button
                onClick={() => onHeaderImageUpload(null)}
                className="text-gray-400 hover:text-red-500 hover:bg-white p-1.5 rounded-lg transition-colors ml-auto"
                title="Remove image"
                disabled={!headerImageEnabled}
              >
                <i className="fas fa-trash-alt text-xs"></i>
              </button>
            </div>
          )}
        </div>

        {/* QR Generation Toggle */}
        <div className={`flex items-center justify-between border-t border-gray-100 pt-4 ${!headerImageEnabled ? 'opacity-50' : ''}`}>
          <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wide">Generate QR codes</span>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={generateQr}
              onChange={(e) => onToggleQR(e.target.checked)}
              className="sr-only peer"
              disabled={!headerImageEnabled}
            />
            <div className="w-10 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#111111]"></div>
          </label>
        </div>

        {generateQr && headerImageEnabled && (
          <div>
            <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wide">Pass Design</label>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="text-sm text-gray-900 truncate flex-1 bg-gray-50 border border-gray-200 p-2.5 rounded-xl">{selectedDesignName}</span>
              <button
                onClick={onOpenDesignModal}
                className="bg-white border border-gray-200 text-gray-700 text-xs font-semibold px-3 py-2.5 rounded-xl hover:bg-gray-50 hover:text-gray-900 transition-colors whitespace-nowrap"
              >
                {selectedDesignName === 'None' ? 'Select' : 'Change'}
              </button>
            </div>
          </div>
        )}

        {/* Summary */}
        <div className="bg-gray-50 rounded-xl p-3.5 text-xs space-y-2 border border-gray-100">
          <div className="flex justify-between font-medium"><span className="text-gray-500">Variants Active:</span> <strong className="text-gray-900">{variantCount}</strong></div>
        </div>

        {/* Test Send */}
        <div>
          <button
            onClick={() => onTestSend(testNumber)}
            disabled={panelDisabled || !canLaunch || uploadingHeader}
            className="w-full bg-white text-gray-700 border border-gray-200 px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-gray-50 hover:text-gray-900 transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
          >
            <i className="fas fa-flask"></i> Send Test to My Number
          </button>
          <input type="tel" value={testNumber} onChange={(e) => setTestNumber(e.target.value)}
            placeholder="+234 801 234 5678" className="w-full border border-gray-200 rounded-xl p-2.5 text-sm mt-2 bg-white focus:ring-2 focus:ring-black/5 focus:border-black outline-none transition-all" />
        </div>

        {isRunning && (
          <div className="mt-4">
            <ProgressBar value={progress} max={100} label="Progress" />
            <p className="text-[10px] text-gray-500 mt-1.5 text-center font-medium">{status}</p>
          </div>
        )}

        <button
          onClick={onLaunch}
          disabled={panelDisabled || !canLaunch || isRunning || uploadingHeader}
          className="w-full bg-[#111111] text-white px-6 py-3 rounded-xl text-sm font-bold hover:bg-black transition shadow-md flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
        >
          <i className="fas fa-rocket"></i> <span>LAUNCH CAMPAIGN</span>
        </button>
      </fieldset>
    </div>
  );
}
import PhonePreview from '../common/PhonePreview';
import ToggleSwitch from '../common/ToggleSwitch';

export default function PreviewPanel({
  recipientData,
  messageText,
  qrUrl,
  showQR,
  currentIndex,
  total,
  onPrev,
  onNext,
  variantLabel,
  onCycleVariant,
  buttonType,
  buttonText,
  buttonValue,
  headerImageUrl,
  includeHeaderImage,
  setIncludeHeaderImage,
  quickReplies = [],          
}) {
  return (
    <div className="dashboard-panel p-5 bg-white">
      <div className="panel-header flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="panel-badge">3</div> LIVE PREVIEW
        </div>
        <div className="flex items-center gap-1 bg-gray-50 rounded-lg p-1 border border-gray-200">
          <button
            onClick={onPrev}
            className="text-gray-400 hover:text-gray-900 hover:bg-white text-xs px-2 py-1 rounded-md transition-colors"
            title="Previous recipient"
          >
            <i className="fas fa-chevron-left"></i>
          </button>
          <span className="text-xs text-gray-700 font-medium px-1">
            {currentIndex}/{total}
          </span>
          <button
            onClick={onNext}
            className="text-gray-400 hover:text-gray-900 hover:bg-white text-xs px-2 py-1 rounded-md transition-colors"
            title="Next recipient"
          >
            <i className="fas fa-chevron-right"></i>
          </button>
          <span className="text-gray-300 mx-1">|</span>
          <button
            onClick={() => onCycleVariant(-1)}
            className="text-gray-400 hover:text-gray-900 hover:bg-white text-xs px-2 py-1 rounded-md transition-colors"
            title="Previous variant"
          >
            <i className="fas fa-sync-alt fa-rotate-270 text-[10px]"></i>
          </button>
          <span className="text-xs text-gray-900 font-semibold px-1">
            {variantLabel || 'V1'}
          </span>
          <button
            onClick={() => onCycleVariant(1)}
            className="text-gray-400 hover:text-gray-900 hover:bg-white text-xs px-2 py-1 rounded-md transition-colors"
            title="Next variant"
          >
            <i className="fas fa-sync-alt fa-rotate-90 text-[10px]"></i>
          </button>
        </div>
      </div>

      {/* Toggle for Header Image */}
      <div className="flex items-center justify-between mb-4 mt-2 bg-gray-50 p-3 rounded-xl border border-gray-100">
        <span className="text-[11px] font-bold text-gray-600 uppercase tracking-wide">
          Include Header Image
        </span>
        <ToggleSwitch checked={includeHeaderImage} onChange={setIncludeHeaderImage} />
      </div>

      <PhonePreview
        name={recipientData?.name}
        phone={recipientData?.phone}
        message={messageText}
        isHtml={true}
        qrUrl={qrUrl}
        showQR={showQR}
        headerImageUrl={headerImageUrl}
        buttonType={buttonType}
        buttonText={buttonText}
        buttonValue={buttonValue}
        quickReplies={quickReplies}  
      />

      {/* Quick link to view the actual QR/composite image */}
      {showQR && qrUrl && !headerImageUrl && (
        <div className="mt-4 text-center bg-gray-50 p-3 rounded-xl border border-gray-100">
          <a
            href={qrUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-gray-900 font-semibold underline hover:text-black"
          >
            <i className="fas fa-external-link-alt mr-1.5"></i>
            View generated QR image
          </a>
          <div className="text-[10px] text-gray-400 mt-1 break-all">
            {qrUrl.length > 60 ? qrUrl.slice(0, 60) + '…' : qrUrl}
          </div>
        </div>
      )}
    </div>
  );
}
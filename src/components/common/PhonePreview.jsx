export default function PhonePreview({
  name,
  phone,
  message,
  qrUrl,
  showQR = true,
  headerImageUrl,
  buttonType,
  buttonText,
  buttonValue,
  quickReplies = [],
}) {
  const imageToShow = headerImageUrl || (showQR ? qrUrl || 'https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=Sample' : null);

  const renderButton = () => {
    if (!buttonType || buttonType === 'none') return null;

    let icon = 'fas fa-phone';
    let label = buttonText || (buttonType === 'phone_number' ? 'Call' : 'Visit');
    let href = '';
    let target = '';

    if (buttonType === 'phone_number') {
      href = `tel:${buttonValue}`;
      icon = 'fas fa-phone';
    } else if (buttonType === 'url') {
      href = buttonValue;
      icon = 'fas fa-external-link-alt';
      target = '_blank';
    }

    return (
      <div className="mt-3 text-center">
        <a
          href={href}
          target={target}
          rel={target === '_blank' ? 'noopener noreferrer' : undefined}
          className="inline-flex items-center gap-1.5 text-white text-xs font-semibold px-4 py-2 rounded-full transition-all duration-200 shadow-sm hover:shadow-md hover:scale-105"
          style={{
            background: '#111111', // Solid Black instead of WhatsApp green
          }}
        >
          <i className={icon}></i> {label}
        </a>
      </div>
    );
  };

  const renderQuickReplies = () => {
    if (!quickReplies || quickReplies.length === 0) return null;
    return (
      <div className="flex flex-wrap gap-1.5 mt-2">
        {quickReplies.map((reply, idx) => (
          <span
            key={idx}
            className="inline-block bg-white border border-gray-200 text-gray-700 text-[11px] font-medium px-3 py-1 rounded-full shadow-sm"
          >
            {reply}
          </span>
        ))}
      </div>
    );
  };

  return (
    <div className="phone-frame flex flex-col">
      <div className="phone-notch-bar"></div>
      
      {/* Header - Changed from WhatsApp Green to Dark Gray */}
      <div className="wa-chat-header" style={{ background: '#1f2937' }}>
        <i className="fas fa-arrow-left text-[10px]"></i>
        <div className="w-7 h-7 rounded-full bg-gray-300 overflow-hidden flex-shrink-0 ring-2 ring-white/20">
          <img
            src={`https://ui-avatars.com/api/?name=EP&background=111111&color=fff&size=28`}
            alt="avatar"
          />
        </div>
        <div className="leading-tight min-w-0">
          <div className="font-semibold text-[11px] truncate">EventPass</div>
          <div className="text-[9px] text-gray-400">Official Business</div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2 bg-[#efeae2]">
        <div className="wa-bubble-out !bg-white !border-gray-200">
          {imageToShow && (
            <div className="mb-2 bg-gray-50 p-1.5 rounded-lg border border-gray-200 text-center shadow-sm">
              <img
                src={imageToShow}
                alt={headerImageUrl ? 'Header' : 'QR'}
                className="mx-auto w-24 h-24 object-contain rounded"
              />
              <div className="text-[9px] text-gray-400 mt-1 truncate">
                {headerImageUrl ? 'header_image.png' : 'qr_pass.png'}
              </div>
            </div>
          )}

          <div
            className="leading-relaxed text-[12px] break-words text-gray-900 ql-snow ql-editor !p-0"
            dangerouslySetInnerHTML={{
              __html: message || '<p class="text-gray-400">Type your variant body message...</p>',
            }}
          />

          {renderButton()}
          {renderQuickReplies()}

          <div className="text-right text-[9px] text-gray-400 mt-2 flex items-center justify-end gap-1">
            {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}{' '}
            <i className="fas fa-check-double text-gray-500"></i>
          </div>
        </div>
      </div>

      {/* Input Bar */}
      <div className="flex-shrink-0 bg-[#f0f0f0] p-2 flex items-center gap-2 border-t border-gray-300">
        <i className="far fa-smile text-gray-400 text-sm pl-1"></i>
        <div className="bg-white rounded-full flex-1 h-7 px-3 flex items-center text-[10px] text-gray-400 shadow-sm border border-gray-200">
          Message
        </div>
        <div className="w-7 h-7 rounded-full bg-[#111111] text-white flex items-center justify-center text-[10px] shadow-sm">
          <i className="fas fa-microphone"></i>
        </div>
      </div>
    </div>
  );
}
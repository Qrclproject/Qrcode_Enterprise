import { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import UploadPanel from '../components/campaign/UploadPanel';
import MappingPanel from '../components/campaign/MappingPanel';
import PreviewPanel from '../components/campaign/PreviewPanel';
import SettingsPanel from '../components/campaign/SettingsPanel';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';
import { useToast } from '../components/layout/Toast';
import { getTemplates } from '../services/templateService';
import { getDesigns } from '../services/designService';
import { createCampaign } from '../services/campaignService';

export default function CampaignBuilderPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const showToast = useToast();

  // ─── Data State ───────────────────────────────────────────────
  const [parsedData, setParsedData] = useState(null);
  const [columns, setColumns] = useState([]);
  const [mapping, setMapping] = useState({ phone: '', qr: '', placeholders: {} });
  
  // ─── Templates & Designs ──────────────────────────────────────
  const [templates, setTemplates] = useState([]);
  const [templateDefs, setTemplateDefs] = useState({});
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [activeVariants, setActiveVariants] = useState({});
  const [customMessage, setCustomMessage] = useState('');

  const [designs, setDesigns] = useState([]);
  const [selectedDesign, setSelectedDesign] = useState(null);
  const [isDesignModalOpen, setIsDesignModalOpen] = useState(false);

  // ─── Settings State ───────────────────────────────────────────
  const [batchSize, setBatchSize] = useState(50);
  const [waitValue, setWaitValue] = useState(1);
  const [waitUnit, setWaitUnit] = useState('minutes');
  const [scheduleTime, setScheduleTime] = useState('');
  const [autoAddCountryCode, setAutoAddCountryCode] = useState(true);
  const [defaultCountryCode, setDefaultCountryCode] = useState('234');
  const [generateQr, setGenerateQr] = useState(true);

  // ─── UI State ─────────────────────────────────────────────────
  const [loading, setLoading] = useState(true);
  const [isLaunching, setIsLaunching] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');

  // ─── Preview State ────────────────────────────────────────────
  const [previewIndex, setPreviewIndex] = useState(0);
  const [previewVariantPos, setPreviewVariantPos] = useState(0);
  const [includeHeaderImage, setIncludeHeaderImage] = useState(true);

  // ─── Receive Data from Spreadsheet Editor ─────────────────────
  useEffect(() => {
    if (location.state?.spreadsheetData) {
      const data = location.state.spreadsheetData;
      setParsedData(data);
      if (data.length > 0) {
        setColumns(Object.keys(data[0]));
        setPreviewIndex(0);
      }
    }
  }, [location.state]);

  // ─── Fetch Initial Resources ──────────────────────────────────
  useEffect(() => {
    const fetchResources = async () => {
      try {
        const [tplRes, dsgnRes] = await Promise.all([getTemplates(), getDesigns()]);
        
        // 1. Process Templates
        let apiTemplates = tplRes.data?.templates || tplRes.data || tplRes || [];
        if (!Array.isArray(apiTemplates)) apiTemplates = [];
        
        const tplList = [];
        const tplDefs = {};
        const initialActive = {};
        
        apiTemplates.forEach(t => {
          tplList.push({ id: t._id, name: t.name });
          tplDefs[t._id] = {
            name: t.name,
            showQR: t.showQR ?? true,
            variants: (t.variants || []).length > 0
              ? t.variants.map(v => ({ label: v.label, body: v.body, active: v.active !== false }))
              : [{ label: 'Default', body: 'Hi {{1}}, your pass is ready.', active: true }],
            buttonType: t.buttonType || 'none',
            buttonText: t.buttonText || '',
            buttonValue: t.buttonValue || '',
            quickReplies: t.quickReplies || [],
          };
          initialActive[t._id] = tplDefs[t._id].variants.map((_, i) => i);
        });
        
        setTemplates(tplList);
        setTemplateDefs(tplDefs);
        if (tplList.length > 0) setSelectedTemplate(tplList[0].id);
        setActiveVariants(initialActive);

        // 2. Process Designs
        const dsgnList = dsgnRes.data?.data || dsgnRes.data || [];
        setDesigns(dsgnList);
        if (dsgnList.length > 0) setSelectedDesign(dsgnList[0]);

        // 3. Handle Edit/Resend Draft
        if (location.state?.campaignToLoad) {
          const c = location.state.campaignToLoad;
          showToast('info', 'Draft Loaded', `Restored settings for "${c.name}". Please re-upload your data file.`);
          if (c.batchSize) setBatchSize(c.batchSize);
          if (c.templateKey) setSelectedTemplate(c.templateKey);
        }
      } catch (err) {
        showToast('error', 'Failed to load resources', err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchResources();
  }, [location.state, showToast]);

  // ─── Handlers ─────────────────────────────────────────────────
  const handleFileParsed = (data) => {
    // This is kept for safety, but we removed it from UploadPanel to force navigation
    setParsedData(data);
    if (data.length > 0) setColumns(Object.keys(data[0]));
  };

  const openSpreadsheetEditor = () => {
    navigate('/spreadsheet-editor', {
      state: { parsedData: parsedData || [], fileName: 'Campaign Data' }
    });
  };

  const toggleVariant = (templateId, idx) => {
    setActiveVariants(prev => {
      const current = prev[templateId] || [];
      if (current.includes(idx)) {
        if (current.length === 1) return prev;
        return { ...prev, [templateId]: current.filter(i => i !== idx) };
      }
      return { ...prev, [templateId]: [...current, idx] };
    });
  };

  // ─── Derived Preview Logic ────────────────────────────────────
  const activeTplDef = templateDefs[selectedTemplate];
  const previewableVariants = activeVariants[selectedTemplate] || [0];
  const currentVariantIdx = previewableVariants[previewVariantPos % previewableVariants.length] || 0;
  const currentVariant = activeTplDef?.variants?.[currentVariantIdx];

  const buildMessageText = () => {
    if (!currentVariant) return '<p class="text-gray-400">No variant selected...</p>';
    
    let body = selectedTemplate === 'tpl4' ? customMessage : currentVariant.body;
    if (!body) return '<p class="text-gray-400">Empty message body...</p>';

    const row = parsedData?.[previewIndex] || {};
    
    body = body.replace(/\{\{(\d+)\}\}/g, (match, num) => {
      const col = mapping.placeholders?.[num] || mapping[num];
      if (col && row[col] !== undefined && row[col] !== null && row[col] !== '') {
        return row[col];
      }
      return match;
    });
    
    body = body.replace(/\*(.*?)\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
    return body;
  };

  const currentRecipient = parsedData?.[previewIndex] || {};

  // ─── Launch Handler ───────────────────────────────────────────
  const handleLaunch = async () => {
    if (!parsedData || parsedData.length === 0) {
      return showToast('warning', 'No Data', 'Please upload a contact list.');
    }
    if (!mapping.phone) {
      return showToast('warning', 'Missing Mapping', 'Please map the Phone Number column.');
    }

    setIsLaunching(true);
    setProgress(10);
    setStatus('Validating payload...');

    try {
      const recipients = parsedData.map(row => ({
        ...row,
        phone: row[mapping.phone] || '',
      })).filter(r => r.phone);

      if (recipients.length === 0) {
        throw new Error('No valid phone numbers found in the mapped column.');
      }

      setProgress(30);
      setStatus('Constructing campaign payload...');

      const payload = {
        name: `Campaign ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`,
        templateId: selectedTemplate,
        templateKey: selectedTemplate,
        mapping,
        recipients,
        activeVariants: activeVariants[selectedTemplate],
        customMessage: selectedTemplate === 'tpl4' ? customMessage : '',
        designId: generateQr ? selectedDesign?._id : null,
        includeHeaderImage: generateQr && includeHeaderImage,
        generateQr,
        settings: {
          batchSize: Number(batchSize),
          waitValue: Number(waitValue),
          waitUnit,
          scheduleTime: scheduleTime || null,
          autoAddCountryCode,
          defaultCountryCode
        }
      };

      setProgress(50);
      setStatus('Sending payload to server...');

      const res = await createCampaign(payload);
      const newCampaignId = res.data?._id || res._id || res.data?.data?._id;

      setProgress(100);
      setStatus('Campaign queued successfully!');

      showToast('success', 'Campaign Launched', 'Your messages are being processed.');
      
      setTimeout(() => {
        if (newCampaignId) navigate(`/campaigns/${newCampaignId}`);
        else navigate('/history');
      }, 1000);

    } catch (err) {
      showToast('error', 'Launch Failed', err.response?.data?.message || err.message);
      setIsLaunching(false);
      setProgress(0);
      setStatus('');
    }
  };

  const handleTestSend = (phoneNumber) => {
    if (!phoneNumber) return showToast('warning', 'No Number', 'Please enter a test phone number.');
    showToast('info', 'Test Queued', `A test message is being sent to ${phoneNumber}.`);
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[80vh]">
        <i className="fas fa-circle-notch fa-spin text-3xl text-gray-400"></i>
      </div>
    );
  }

  const panelDisabled = !parsedData || !mapping.phone;
  const canLaunch = parsedData && parsedData.length > 0 && mapping.phone;

  return (
    <div className="flex-1 overflow-y-auto p-5 bg-gray-50/50">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
              <i className="fas fa-paper-plane text-gray-900"></i> Campaign Builder
            </h1>
            <p className="text-sm text-gray-500 mt-1">Upload your list, map your data, and launch your broadcast.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate('/history')}>
              Cancel
            </Button>
          </div>
        </div>

        {/* Builder Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: Input & Settings */}
          <div className="lg:col-span-5 space-y-6">
            {/* Notice: We removed the onFileParsed prop here, so it will naturally redirect to /spreadsheet-editor */}
            <UploadPanel />
            
            {parsedData && (
              <div className="flex justify-end">
                <button 
                  onClick={openSpreadsheetEditor} 
                  className="text-xs font-semibold text-gray-900 bg-gray-100 hover:bg-gray-200 border border-gray-200 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-2"
                >
                  <i className="fas fa-edit"></i> Edit Uploaded Data
                </button>
              </div>
            )}

            {parsedData && (
              <MappingPanel
                columns={columns}
                mapping={mapping}
                setMapping={setMapping}
                template={selectedTemplate}
                setTemplate={setSelectedTemplate}
                templates={templates}
                templateDefinitions={templateDefs}
                activeVariants={activeVariants}
                toggleVariant={toggleVariant}
                customMessage={customMessage}
                setCustomMessage={setCustomMessage}
                qrDataFields={['1', '2', 'phone']}
                textOverlayPlaceholders={['1', '3']}
                showQrFields={generateQr}
              />
            )}

            <SettingsPanel
              batchSize={batchSize} setBatchSize={setBatchSize}
              waitValue={waitValue} setWaitValue={setWaitValue}
              waitUnit={waitUnit} setWaitUnit={setWaitUnit}
              scheduleTime={scheduleTime} setScheduleTime={setScheduleTime}
              onLaunch={handleLaunch}
              onTestSend={handleTestSend}
              isRunning={isLaunching}
              progress={progress}
              status={status}
              variantCount={activeVariants[selectedTemplate]?.length || 1}
              generateQr={generateQr}
              onToggleQR={setGenerateQr}
              onOpenDesignModal={() => setIsDesignModalOpen(true)}
              selectedDesignName={selectedDesign?.name || 'None'}
              headerImageUrl={selectedDesign?.imageUrl}
              onHeaderImageUpload={() => {}}
              uploadingHeader={false}
              headerImageEnabled={true}
              panelDisabled={panelDisabled}
              canLaunch={canLaunch}
              autoAddCountryCode={autoAddCountryCode} setAutoAddCountryCode={setAutoAddCountryCode}
              defaultCountryCode={defaultCountryCode} setDefaultCountryCode={setDefaultCountryCode}
            />
          </div>

          {/* Right Column: Sticky Live Preview */}
          <div className="lg:col-span-7 sticky top-6">
            <PreviewPanel
              recipientData={{
                name: currentRecipient[mapping.placeholders?.['1'] || mapping['1']] || 'Sample Name',
                phone: currentRecipient[mapping.phone] || '+234 800 000 0000',
              }}
              messageText={buildMessageText()}
              qrUrl={''}
              showQR={generateQr}
              currentIndex={previewIndex + 1}
              total={parsedData?.length || 1}
              onPrev={() => setPreviewIndex(i => Math.max(0, i - 1))}
              onNext={() => setPreviewIndex(i => Math.min((parsedData?.length || 1) - 1, i + 1))}
              variantLabel={currentVariant?.label || 'V1'}
              onCycleVariant={(dir) => setPreviewVariantPos(pos => {
                const next = pos + dir;
                if (next < 0) return previewableVariants.length - 1;
                if (next >= previewableVariants.length) return 0;
                return next;
              })}
              buttonType={activeTplDef?.buttonType}
              buttonText={activeTplDef?.buttonText}
              buttonValue={activeTplDef?.buttonValue}
              headerImageUrl={generateQr && includeHeaderImage ? selectedDesign?.imageUrl : null}
              includeHeaderImage={includeHeaderImage}
              setIncludeHeaderImage={setIncludeHeaderImage}
              quickReplies={activeTplDef?.quickReplies || []}
            />
          </div>

        </div>
      </div>

      {/* Design Selection Modal */}
      <Modal 
        isOpen={isDesignModalOpen} 
        onClose={() => setIsDesignModalOpen(false)} 
        title="Select Pass Design"
        size="max-w-3xl"
      >
        {designs.length === 0 ? (
          <div className="text-center py-10 text-gray-500">
            <i className="fas fa-palette text-4xl mb-3 text-gray-300"></i>
            <p>No designs available. Create one in the Designs page.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-2">
            {designs.map(design => (
              <div 
                key={design._id}
                onClick={() => { setSelectedDesign(design); setIsDesignModalOpen(false); }}
                className={`cursor-pointer rounded-xl border-2 p-2 transition-all ${
                  selectedDesign?._id === design._id 
                    ? 'border-black bg-gray-50 shadow-sm' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="aspect-[3/4] bg-gray-100 rounded-lg overflow-hidden mb-2 relative">
                  <img src={design.imageUrl} alt={design.name} className="w-full h-full object-cover" />
                  {selectedDesign?._id === design._id && (
                    <div className="absolute top-2 right-2 bg-black text-white w-6 h-6 rounded-full flex items-center justify-center shadow-md">
                      <i className="fas fa-check text-xs"></i>
                    </div>
                  )}
                </div>
                <p className="text-sm font-bold text-gray-900 truncate text-center">{design.name}</p>
              </div>
            ))}
          </div>
        )}
        <div className="flex justify-end pt-4 border-t border-gray-100 mt-4">
          <Button variant="outline" onClick={() => setIsDesignModalOpen(false)}>Close</Button>
        </div>
      </Modal>
    </div>
  );
}
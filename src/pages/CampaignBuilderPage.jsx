import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import UploadPanel from '../components/campaign/UploadPanel';
import MappingPanel from '../components/campaign/MappingPanel';
import PreviewPanel from '../components/campaign/PreviewPanel';
import SettingsPanel from '../components/campaign/SettingsPanel';
import { useToast } from '../components/layout/Toast';
import { getTemplates } from '../services/templateService';
import { getDesigns } from '../services/designService';
import { createCampaign } from '../services/campaignService';
import Button from '../components/common/Button';

export default function CampaignBuilderPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const showToast = useToast();

  // ─── State ─────────────────────────────────────────────────
  const [parsedData, setParsedData] = useState(null);
  const [columns, setColumns] = useState([]);
  const [mapping, setMapping] = useState({ phone: '', qr: '', placeholders: {} });
  
  const [templates, setTemplates] = useState([]);
  const [templateDefs, setTemplateDefs] = useState({});
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [activeVariants, setActiveVariants] = useState({});
  const [customMessage, setCustomMessage] = useState('');

  const [designs, setDesigns] = useState([]);
  const [selectedDesign, setSelectedDesign] = useState(null);
  const [generateQr, setGenerateQr] = useState(false);

  // Settings State
  const [batchSize, setBatchSize] = useState(50);
  const [waitValue, setWaitValue] = useState(1);
  const [waitUnit, setWaitUnit] = useState('minutes');
  const [scheduleTime, setScheduleTime] = useState('');
  const [autoAddCountryCode, setAutoAddCountryCode] = useState(true);
  const [defaultCountryCode, setDefaultCountryCode] = useState('234');

  const [loading, setLoading] = useState(true);
  const [isLaunching, setIsLaunching] = useState(false);

  // Preview state
  const [previewIndex, setPreviewIndex] = useState(0);
  const [previewVariantPos, setPreviewVariantPos] = useState(0);

  // ─── Fetch Initial Data ─────────────────────────────────────
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [tplRes, dsgnRes] = await Promise.all([getTemplates(), getDesigns()]);
        
        // Format Templates
        let apiTemplates = tplRes.data?.templates || tplRes.data || tplRes || [];
        if (!Array.isArray(apiTemplates)) apiTemplates = [];
        const tplList = [], tplDefs = {}, initialActive = {};
        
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
          initialActive[t._id] = t.variants?.map((v, i) => v.active ? i : -1).filter(i => i >= 0) || [0];
        });
        
        setTemplates(tplList);
        setTemplateDefs(tplDefs);
        if (tplList.length > 0) setSelectedTemplate(tplList[0].id);
        setActiveVariants(initialActive);

        // Format Designs
        setDesigns(dsgnRes.data?.data || dsgnRes.data || []);
      } catch (err) {
        showToast('error', 'Failed to load resources', err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    // Handle resuming a draft/edit
    if (location.state?.campaignToLoad) {
      const c = location.state.campaignToLoad;
      // Mock restoring state - in reality, map the campaign object back to these states
      showToast('info', 'Loaded', `Restored draft for ${c.name}`);
    }
  }, [location.state, showToast]);

  const handleFileParsed = (data) => {
    setParsedData(data);
    if (data.length > 0) setColumns(Object.keys(data[0]));
  };

  const toggleVariant = (templateId, idx) => {
    setActiveVariants(prev => {
      const current = prev[templateId] || [];
      if (current.includes(idx)) {
        if (current.length === 1) return prev; // Must keep at least one
        return { ...prev, [templateId]: current.filter(i => i !== idx) };
      }
      return { ...prev, [templateId]: [...current, idx] };
    });
  };

  // ─── Build Preview Data ─────────────────────────────────────
  const activeTplDef = templateDefs[selectedTemplate];
  const previewableVariants = activeVariants[selectedTemplate] || [0];
  const currentVariantIdx = previewableVariants[previewVariantPos % previewableVariants.length] || 0;
  const currentVariant = activeTplDef?.variants?.[currentVariantIdx];

  const buildMessageText = () => {
    if (!currentVariant || !parsedData || parsedData.length === 0) return '<p class="text-gray-400">Waiting for data...</p>';
    let body = currentVariant.body;
    const row = parsedData[previewIndex] || {};
    
    body = body.replace(/\{\{(\d+)\}\}/g, (match, num) => {
      const col = mapping.placeholders?.[num] || mapping[num];
      return col && row[col] !== undefined ? row[col] : match;
    });
    
    // Formatting for preview
    body = body.replace(/\*(.*?)\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
    return body;
  };

  const handleLaunch = async () => {
    if (!parsedData || !mapping.phone) {
      return showToast('warning', 'Missing Data', 'Please upload a file and map the phone column.');
    }
    
    setIsLaunching(true);
    try {
      const recipients = parsedData.map(row => ({ ...row, phone: row[mapping.phone] || '' }));
      
      const payload = {
        name: `Campaign ${new Date().toLocaleDateString()}`,
        templateId: selectedTemplate,
        mapping,
        recipients,
        activeVariants: activeVariants[selectedTemplate],
        customMessage,
        designId: selectedDesign?._id,
        generateQr,
        settings: { batchSize, waitValue, waitUnit, scheduleTime, autoAddCountryCode, defaultCountryCode }
      };

      const res = await createCampaign(payload);
      showToast('success', 'Campaign Created', 'Your campaign has been queued for sending.');
      navigate(`/campaigns/${res.data?._id || res._id}`);
      
    } catch (err) {
      showToast('error', 'Launch Failed', err.message);
      setIsLaunching(false);
    }
  };

  if (loading) return <div className="flex-1 flex items-center justify-center min-h-[80vh]"><i className="fas fa-circle-notch fa-spin text-3xl text-gray-400"></i></div>;

  return (
    <div className="flex-1 overflow-y-auto p-5 bg-gray-50/50">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
              <i className="fas fa-paper-plane text-gray-900"></i> Campaign Builder
            </h1>
            <p className="text-sm text-gray-500 mt-1">Upload your list, map your data, and launch your WhatsApp broadcast.</p>
          </div>
        </div>

        {/* Builder Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: Upload, Mapping, Settings */}
          <div className="lg:col-span-5 space-y-6">
            <UploadPanel onFileParsed={handleFileParsed} />
            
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
                qrDataFields={['1', '2', 'phone']} // Example QR fields
                textOverlayPlaceholders={['1', '3']}
                showQrFields={true}
              />
            )}

            <SettingsPanel
              batchSize={batchSize} setBatchSize={setBatchSize}
              waitValue={waitValue} setWaitValue={setWaitValue}
              waitUnit={waitUnit} setWaitUnit={setWaitUnit}
              scheduleTime={scheduleTime} setScheduleTime={setScheduleTime}
              onLaunch={handleLaunch}
              onTestSend={(num) => showToast('info', 'Test Sent', `Test message queued to ${num}`)}
              isRunning={isLaunching}
              progress={0}
              status="Ready"
              variantCount={activeVariants[selectedTemplate]?.length || 0}
              generateQr={generateQr}
              onToggleQR={setGenerateQr}
              onOpenDesignModal={() => showToast('info', 'Select Design', 'Open design selector modal')}
              selectedDesignName={selectedDesign?.name || 'None'}
              headerImageEnabled={true}
              onHeaderImageUpload={() => {}}
              uploadingHeader={false}
              panelDisabled={!parsedData || !mapping.phone}
              canLaunch={!!parsedData && !!mapping.phone}
              autoAddCountryCode={autoAddCountryCode} setAutoAddCountryCode={setAutoAddCountryCode}
              defaultCountryCode={defaultCountryCode} setDefaultCountryCode={setDefaultCountryCode}
            />
          </div>

          {/* Right Column: Live Preview */}
          <div className="lg:col-span-7 sticky top-6">
            <PreviewPanel
              recipientData={{
                name: parsedData?.[previewIndex]?.[mapping.placeholders?.['1'] || mapping['1']] || 'Sample Name',
                phone: parsedData?.[previewIndex]?.[mapping.phone] || '+234...',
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
              headerImageUrl={selectedDesign?.imageUrl}
              includeHeaderImage={generateQr}
              setIncludeHeaderImage={setGenerateQr}
              quickReplies={activeTplDef?.quickReplies}
            />
          </div>

        </div>
      </div>
    </div>
  );
}
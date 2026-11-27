import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import * as XLSX from 'xlsx';
import { useToast } from '../components/layout/Toast';
import Button from '../components/common/Button';

export default function ExcelTestPage() {
  const [parsedData, setParsedData] = useState(null);
  const [fileName, setFileName] = useState('');
  const showToast = useToast();

  const onDrop = useCallback((acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) return;
    
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(sheet, { defval: '' });
        setParsedData(json);
        showToast('success', 'Parsed successfully', `Found ${json.length} rows.`);
      } catch (err) {
        showToast('error', 'Parse Error', 'Could not parse file.');
        setParsedData(null);
      }
    };
    reader.readAsArrayBuffer(file);
  }, [showToast]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'], 'text/csv': ['.csv'] }, multiple: false });

  return (
    <div className="flex-1 overflow-y-auto p-5 bg-gray-50/50">
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
            <i className="fas fa-table text-gray-900"></i> Excel/CSV Parser Test
          </h1>
          <p className="text-sm text-gray-500 mt-1">Upload a file to see how the system reads and formats the raw data.</p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[160px] ${
              isDragActive ? 'border-black bg-gray-50' : 'border-gray-300 bg-gray-50/50 hover:border-black hover:bg-gray-50'
            }`}
          >
            <input {...getInputProps()} />
            <i className="fas fa-file-excel text-4xl text-gray-400 mb-3"></i>
            <p className="text-gray-900 font-semibold text-sm">Drag & drop your file here, or click to browse.</p>
          </div>
          {fileName && <p className="text-sm font-bold text-gray-900 mt-4 text-center">Current File: {fileName}</p>}
        </div>

        {parsedData && (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
              <h3 className="font-bold text-gray-900">Parsed Data ({parsedData.length} rows)</h3>
              <Button variant="outline" onClick={() => { navigator.clipboard.writeText(JSON.stringify(parsedData, null, 2)); showToast('success', 'Copied', 'JSON copied to clipboard.'); }}>
                <i className="fas fa-copy mr-1.5"></i> Copy JSON
              </Button>
            </div>
            <div className="p-5">
              <pre className="text-[11px] font-mono text-gray-800 bg-gray-50 p-4 rounded-xl border border-gray-200 overflow-x-auto max-h-[500px]">
                {JSON.stringify(parsedData, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
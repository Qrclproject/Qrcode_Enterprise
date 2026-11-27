import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';

export default function SpreadsheetEditorPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [columns, setColumns] = useState([]);
  const [fileName, setFileName] = useState('');
  const [restoreState, setRestoreState] = useState(null);
  const [fillValues, setFillValues] = useState({});

  useEffect(() => {
    const state = location.state;
    if (state && state.parsedData && state.fileName) {
      setFileName(state.fileName);
      const parsed = state.parsedData;
      setColumns(Object.keys(parsed[0] || {}));
      setData(parsed);
      if (state.restoreState) setRestoreState(state.restoreState);
    } else {
      navigate('/', { replace: true });
    }
  }, [location, navigate]);

  const handleCellChange = (rowIndex, col, value) => {
    const updated = [...data];
    updated[rowIndex] = { ...updated[rowIndex], [col]: value };
    setData(updated);
  };

  const addRow = () => {
    const newRow = {};
    columns.forEach((col) => (newRow[col] = ''));
    setData([...data, newRow]);
  };

  const deleteRow = (index) => {
    if (data.length <= 1) return;
    setData(data.filter((_, i) => i !== index));
  };

  const renameColumn = (oldName, newName) => {
    if (!newName.trim() || oldName === newName) return;
    if (columns.includes(newName)) return alert('A column with that name already exists.');
    const updated = data.map((row) => {
      const newRow = { ...row };
      newRow[newName] = newRow[oldName] || '';
      delete newRow[oldName];
      return newRow;
    });
    setColumns(columns.map((c) => (c === oldName ? newName : c)));
    setData(updated);
  };

  const addColumn = () => {
    const newCol = `Column_${columns.length + 1}`;
    setColumns([...columns, newCol]);
    setData(data.map((row) => ({ ...row, [newCol]: '' })));
  };

  const deleteColumn = (col) => {
    if (columns.length <= 1) return;
    setData(data.map((row) => {
      const newRow = { ...row };
      delete newRow[col];
      return newRow;
    }));
    setColumns(columns.filter((c) => c !== col));
  };

  const fillColumn = (col, value) => {
    if (!col || !value.trim()) return;
    setData(data.map(row => ({ ...row, [col]: value.trim() })));
    setFillValues(prev => ({ ...prev, [col]: '' }));
  };

  const handleDownload = () => {
    if (!data.length) return alert('No data to download.');
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
    XLSX.writeFile(workbook, fileName ? fileName.replace(/\.[^.]+$/, '') + '_edited.xlsx' : 'edited_sheet.xlsx');
  };

  const handleSave = () => {
    navigate('/', { state: { spreadsheetData: data, fileName, restoreState } });
  };

  return (
    <div className="flex-1 overflow-y-auto p-5 bg-gray-50/50">
      <div className="max-w-full mx-auto space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-4 bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
          <div>
            <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <i className="fas fa-edit text-gray-900"></i> Edit Spreadsheet
            </h1>
            <p className="text-xs text-gray-500 mt-1 font-medium">{fileName} · {data.length} rows · {columns.length} columns</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={addRow} className="bg-white border border-gray-200 text-gray-700 px-3 py-2 rounded-xl text-sm font-semibold hover:bg-gray-50 transition-colors shadow-sm">+ Row</button>
            <button onClick={addColumn} className="bg-white border border-gray-200 text-gray-700 px-3 py-2 rounded-xl text-sm font-semibold hover:bg-gray-50 transition-colors shadow-sm">+ Column</button>
            <button onClick={handleDownload} className="bg-white border border-gray-200 text-gray-700 px-3 py-2 rounded-xl text-sm font-semibold hover:bg-gray-50 transition-colors shadow-sm"><i className="fas fa-download mr-1.5"></i> Download</button>
            <div className="flex gap-2 border-l border-gray-200 pl-2">
              <button onClick={() => navigate(-1)} className="text-gray-600 border border-transparent px-3 py-2 rounded-xl text-sm font-semibold hover:bg-gray-100 transition-colors">Cancel</button>
              <button onClick={handleSave} className="bg-[#111111] text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-black shadow-sm transition-all">Save & Continue</button>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
          <table className="min-w-full text-sm text-left">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 w-10 text-gray-400 font-medium text-xs">#</th>
                {columns.map((col) => (
                  <th key={col} className="px-4 py-3 group relative">
                    <input type="text" defaultValue={col} onBlur={(e) => renameColumn(col, e.target.value)} className="bg-transparent border-none outline-none font-bold text-gray-700 w-28 focus:bg-white focus:ring-2 focus:ring-black/5 rounded p-1 transition-all" />
                    <button onClick={() => deleteColumn(col)} className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 ml-1 p-1 rounded transition-colors" title="Delete column"><i className="fas fa-times text-[10px]"></i></button>
                  </th>
                ))}
                <th className="px-4 py-3 w-10 text-gray-400 font-medium text-xs">Del</th>
              </tr>
              <tr className="bg-gray-50 border-b border-gray-200">
                <td className="px-4 py-2 text-gray-400 text-xs text-center"><i className="fas fa-fill-drip"></i></td>
                {columns.map((col) => (
                  <td key={col} className="px-4 py-2">
                    <div className="flex items-center gap-1">
                      <input type="text" value={fillValues[col] || ''} onChange={(e) => setFillValues({ ...fillValues, [col]: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); fillColumn(col, fillValues[col] || ''); } }} placeholder="Fill all..." className="w-full border border-gray-200 rounded-lg px-2 py-1 text-xs focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all bg-white" />
                      <button onClick={() => fillColumn(col, fillValues[col] || '')} className="text-xs bg-[#111111] text-white px-2 py-1 rounded-lg hover:bg-black transition-colors" title="Fill column"><i className="fas fa-arrow-right"></i></button>
                    </div>
                  </td>
                ))}
                <td className="px-4 py-2"></td>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-4 py-2 text-gray-400 text-xs font-medium">{rowIdx + 1}</td>
                  {columns.map((col) => (
                    <td key={col} className="px-4 py-2">
                      <input type="text" value={row[col] || ''} onChange={(e) => handleCellChange(rowIdx, col, e.target.value)} className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-sm focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all bg-transparent hover:bg-gray-50 focus:bg-white" />
                    </td>
                  ))}
                  <td className="px-4 py-2">
                    <button onClick={() => deleteRow(rowIdx)} className="text-gray-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition-colors" title="Delete row"><i className="fas fa-trash"></i></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data.length === 0 && <div className="text-center py-8 text-gray-400 bg-white rounded-2xl border border-gray-200 font-medium">No rows to display. Click <strong>+ Row</strong> to start.</div>}
      </div>
    </div>
  );
}
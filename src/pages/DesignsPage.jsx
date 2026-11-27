import { useState, useEffect, useCallback } from 'react';
import DesignEditor from '../components/designs/DesignEditor';
import { getDesigns, deleteDesign } from '../services/designService';
import { useToast } from '../components/layout/Toast';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';

export default function DesignsPage() {
  const [designs, setDesigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [selectedDesign, setSelectedDesign] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const showToast = useToast();

  const fetchDesigns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getDesigns();
      setDesigns(res.data?.data || res.data || []);
    } catch (err) {
      showToast('error', 'Failed to load designs', err.message);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { fetchDesigns(); }, [fetchDesigns]);

  const handleSave = () => {
    setIsEditorOpen(false);
    setSelectedDesign(null);
    fetchDesigns();
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteDesign(deleteId);
      showToast('success', 'Deleted', 'Design removed successfully.');
      fetchDesigns();
    } catch (err) {
      showToast('error', 'Delete failed', err.message);
    }
    setDeleteId(null);
  };

  if (isEditorOpen) {
    return (
      <div className="flex-1 h-full bg-gray-50/50">
        <DesignEditor 
          onClose={() => { setIsEditorOpen(false); setSelectedDesign(null); }}
          onDesignCreated={handleSave}
          initialDesign={selectedDesign}
        />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-5 bg-gray-50/50">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex justify-between items-end">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
              <i className="fas fa-paint-brush text-gray-900"></i> Pass Designs
            </h1>
            <p className="text-sm text-gray-500 mt-1">Manage the visual templates used for QR code generation.</p>
          </div>
          <Button variant="primary" icon="plus" onClick={() => setIsEditorOpen(true)}>
            Create Design
          </Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><i className="fas fa-circle-notch fa-spin text-3xl text-gray-400"></i></div>
        ) : designs.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-gray-200 shadow-sm">
            <i className="fas fa-palette text-4xl text-gray-300 mb-3 block"></i>
            <p className="font-medium text-gray-500">No designs created yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {designs.map((design) => (
              <div key={design._id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden group hover:border-gray-300 transition-all flex flex-col">
                <div className="h-48 bg-gray-100 relative overflow-hidden flex items-center justify-center border-b border-gray-100">
                  {design.imageUrl ? (
                    <img src={design.imageUrl} alt={design.name} className="w-full h-full object-contain" />
                  ) : (
                    <i className="fas fa-image text-4xl text-gray-300"></i>
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                    <button 
                      onClick={() => { setSelectedDesign(design); setIsEditorOpen(true); }}
                      className="bg-white text-gray-900 px-4 py-2 rounded-xl text-sm font-bold shadow-lg hover:bg-gray-50 transition-colors"
                    >
                      Edit
                    </button>
                    <button 
                      onClick={() => setDeleteId(design._id)}
                      className="bg-red-500 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-lg hover:bg-red-600 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-gray-900">{design.name}</h3>
                  <p className="text-xs text-gray-500 font-medium mt-1">Created {new Date(design.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Delete Design?">
        <p className="text-sm text-gray-500 mt-2">Are you sure you want to delete this design? Any campaigns currently using it will not be affected, but you won't be able to use it for future campaigns.</p>
        <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-gray-100">
          <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
          <Button variant="danger" onClick={confirmDelete}>Delete</Button>
        </div>
      </Modal>
    </div>
  );
}
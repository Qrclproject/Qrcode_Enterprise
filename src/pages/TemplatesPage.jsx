import { useState, useEffect, useCallback } from 'react';
import TemplateCard from '../components/templates/TemplateCard';
import TemplateForm from '../components/templates/TemplateForm';
import VariantEditor from '../components/templates/VariantEditor';
import Modal from '../components/common/Modal';
import Button from '../components/common/Button';
import { useToast } from '../components/layout/Toast';
import {
  getTemplates,
  createTemplate,
  updateTemplate,
  cloneTemplate,
  deleteTemplate,
  bulkDeleteTemplates,
} from '../services/templateService';

export default function TemplatesPage() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showVariantEditor, setShowVariantEditor] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const showToast = useToast();

  const [selectedIds, setSelectedIds] = useState(new Set());

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getTemplates();
      const data = res.data || res;
      setTemplates(data.templates || data || []);
    } catch (err) {
      showToast('error', 'Failed to load templates', err.message);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { fetchTemplates(); }, [fetchTemplates]);

  const toggleSelect = (id, isSelected) => {
    const newSet = new Set(selectedIds);
    if (isSelected) newSet.add(id); else newSet.delete(id);
    setSelectedIds(newSet);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === templates.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(templates.map(t => t._id)));
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    try {
      await bulkDeleteTemplates(Array.from(selectedIds));
      showToast('success', `Deleted ${selectedIds.size} templates`);
      setSelectedIds(new Set());
      fetchTemplates();
    } catch (err) {
      showToast('error', 'Bulk delete failed', err.response?.data?.message || err.message);
    }
  };

  const handleEditProperties = (template) => { setSelectedTemplate(template); setShowForm(true); };
  const handleNewTemplate = () => { setSelectedTemplate(null); setShowForm(true); };

  const handleFormSave = async (data) => {
    try {
      if (selectedTemplate) {
        await updateTemplate(selectedTemplate._id, data);
        showToast('success', 'Updated', `Template "${data.name}" updated.`);
      } else {
        await createTemplate({ ...data, variants: [{ label: 'Default', body: 'Hi {{1}}, your pass for {{2}} on {{3}} is ready.', active: true }] });
        showToast('success', 'Created', `Template "${data.name}" created.`);
      }
      fetchTemplates();
    } catch (err) {
      showToast('error', 'Save failed', err.response?.data?.message || err.message);
    }
    setShowForm(false); setSelectedTemplate(null);
  };

  const handleEditVariants = (template) => { setSelectedTemplate(template); setShowVariantEditor(true); };

  const handleSaveVariants = async (variants) => {
    try {
      await updateTemplate(selectedTemplate._id, { variants });
      showToast('success', 'Variants Saved', `Variants updated.`);
      fetchTemplates();
    } catch (err) {
      showToast('error', 'Save variants failed', err.message);
    }
    setShowVariantEditor(false);
  };

  const handleClone = async (id) => {
    try { await cloneTemplate(id); showToast('success', 'Cloned', `Template duplicated.`); fetchTemplates(); }
    catch (err) { showToast('error', 'Clone failed', err.message); }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try { await deleteTemplate(deleteId); showToast('success', 'Deleted', `Template removed.`); fetchTemplates(); }
    catch (err) { showToast('error', 'Delete failed', err.message); }
    setDeleteId(null);
  };

  const [view, setView] = useState('grid');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const filtered = templates.filter((t) => {
    const matchSearch = t.name?.toLowerCase().includes(search.toLowerCase());
    const matchCat = categoryFilter === 'all' || t.category === categoryFilter;
    return matchSearch && matchCat;
  });

  if (loading) return <div className="flex-1 flex items-center justify-center"><i className="fas fa-circle-notch fa-spin text-3xl text-gray-400"></i></div>;

  return (
    <div className="flex-1 overflow-y-auto p-5 bg-gray-50/50">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-wrap justify-between items-end gap-4">
          <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2 tracking-tight">
            <i className="fas fa-file-alt text-gray-900"></i> Message Templates
          </h1>
          <div className="flex items-center gap-3">
            <div className="flex bg-gray-100 rounded-xl p-1">
              <button onClick={() => setView('grid')} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${view === 'grid' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}><i className="fas fa-th-large mr-1.5"></i>Grid</button>
              <button onClick={() => setView('list')} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${view === 'list' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}><i className="fas fa-list mr-1.5"></i>List</button>
            </div>
            <Button variant="primary" icon="plus" onClick={handleNewTemplate}>New Template</Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-white p-3 rounded-2xl border border-gray-200 shadow-sm">
          {['all', 'delivery', 'reminder', 'thanks', 'custom'].map(cat => (
            <button key={cat} onClick={() => setCategoryFilter(cat)} className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all capitalize ${categoryFilter === cat ? 'bg-[#111111] text-white shadow-sm' : 'bg-white text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}>{cat}</button>
          ))}
          <div className="ml-auto relative w-64">
            <i className="fas fa-search absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 text-xs"></i>
            <input type="text" placeholder="Search templates..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all bg-gray-50 focus:bg-white" />
          </div>
          <div className="flex items-center gap-2 border-l border-gray-200 pl-2 ml-1">
            <button onClick={toggleSelectAll} className="text-xs font-semibold text-gray-500 hover:text-gray-900 transition-colors px-2">{selectedIds.size === templates.length ? 'Deselect All' : 'Select All'}</button>
            {selectedIds.size > 0 && <button onClick={handleBulkDelete} className="bg-red-50 text-red-600 border border-red-200 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-red-100 transition-colors"><i className="fas fa-trash-alt mr-1"></i> Delete ({selectedIds.size})</button>}
          </div>
        </div>

        <div className={view === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5' : 'space-y-4'}>
          {filtered.map((tpl) => (
            <TemplateCard key={tpl._id || tpl.id} template={tpl} onEdit={() => handleEditVariants(tpl)} onEditProperties={handleEditProperties} onClone={handleClone} onDelete={(id) => setDeleteId(id)} selected={selectedIds.has(tpl._id)} onSelect={toggleSelect} />
          ))}
          {filtered.length === 0 && <div className="col-span-full text-center text-gray-400 py-16 bg-white rounded-2xl border border-gray-200"><p className="font-medium">No templates found</p></div>}
        </div>
      </div>

      <TemplateForm key={selectedTemplate?._id || 'new'} isOpen={showForm} onClose={() => { setShowForm(false); setSelectedTemplate(null); }} onSave={handleFormSave} initialData={selectedTemplate} />

      <Modal isOpen={showVariantEditor} onClose={() => setShowVariantEditor(false)} title={`Edit Variants - ${selectedTemplate?.name}`} size="max-w-3xl">
        {selectedTemplate && <VariantEditor variants={selectedTemplate.variants} onSave={handleSaveVariants} onCancel={() => setShowVariantEditor(false)} templateId={selectedTemplate._id} templateName={selectedTemplate.name} whatsappTemplateName={selectedTemplate.whatsappTemplateName} showToast={showToast} />}
      </Modal>

      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Delete Template?">
        <p className="text-sm text-gray-500 mt-2">This will permanently delete the template and its variants.</p>
        <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-gray-100">
          <Button variant="outline" onClick={() => setDeleteId(null)}>Cancel</Button>
          <Button variant="danger" onClick={confirmDelete}>Delete</Button>
        </div>
      </Modal>
    </div>
  );
}
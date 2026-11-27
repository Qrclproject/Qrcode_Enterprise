import { useState, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './store/AppProvider';
import { AuthProvider } from './store/AuthContext';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import ProtectedRoute from './components/common/ProtectedRoute';

// ─── Lazy Load Pages for instant initial load ────────────────
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const CampaignBuilderPage = lazy(() => import('./pages/CampaignBuilderPage'));
const SentHistoryPage = lazy(() => import('./pages/SentHistoryPage'));
const NoAccessPage = lazy(() => import('./pages/NoAccessPage'));
const TemplatesPage = lazy(() => import('./pages/TemplatesPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const DesignsPage = lazy(() => import('./pages/DesignsPage'));
const DataDeletionPage = lazy(() => import('./pages/DataDeletionPage'));
const SpreadsheetEditorPage = lazy(() => import('./pages/SpreadsheetEditorPage'));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'));
const TermsOfServicePage = lazy(() => import('./pages/TermsOfServicePage'));
const VariantEditPage = lazy(() => import('./pages/VariantEditPage'));
const CheckInSelectorPage = lazy(() => import('./pages/CheckInSelectorPage'));
const CheckInPage = lazy(() => import('./pages/CheckInPage'));
const CampaignDetailPage = lazy(() => import('./pages/CampaignDetailPage'));
const ScanHistoryPage = lazy(() => import('./pages/ScanHistoryPage'));
const AddRecipientsPage = lazy(() => import('./pages/AddRecipientsPage'));
const ExcelTestPage = lazy(() => import('./pages/ExcelTestPage'));
const MediaLibraryPage = lazy(() => import('./pages/MediaLibraryPage'));
const MessageLogsPage = lazy(() => import('./pages/MessageLogsPage'));

// ─── Global Loading Fallback ────────────────────────────────
const PageLoader = () => (
  <div className="flex-1 flex items-center justify-center min-h-[80vh]">
    <div className="flex flex-col items-center gap-3">
      <i className="fas fa-circle-notch fa-spin text-3xl text-gray-300"></i>
      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Loading</p>
    </div>
  </div>
);

export default function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const toggleMobileMenu = () => setMobileMenuOpen((prev) => !prev);

  return (
    <AuthProvider>
      <AppProvider>
        <BrowserRouter>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              {/* Public routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/privacy" element={<PrivacyPolicyPage />} />
              <Route path="/data-deletion" element={<DataDeletionPage />} />
              <Route path="/terms" element={<TermsOfServicePage />} />

              {/* Protected routes */}
              <Route
                path="/*"
                element={
                  <ProtectedRoute>
                    <div className="flex h-screen overflow-hidden text-gray-900 bg-gray-50 font-sans">
                      <div
                        className={`fixed inset-y-0 left-0 z-30 transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0 ${
                          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
                        }`}
                      >
                        <Sidebar onCloseMobile={() => setMobileMenuOpen(false)} />
                      </div>
                      {mobileMenuOpen && (
                        <div
                          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-20 lg:hidden transition-opacity"
                          onClick={() => setMobileMenuOpen(false)}
                        />
                      )}
                      <main className="flex-1 flex flex-col h-screen overflow-hidden main-content-gradient">
                        <Header onToggleMobileMenu={toggleMobileMenu} />
                        <div className="flex-1 overflow-y-auto main-content-padding">
                          <Routes>
                            <Route path="/campaigns/:campaignId/add-recipients" element={<AddRecipientsPage />} />
                            <Route path="/media" element={<MediaLibraryPage />} />
                            <Route path="/" element={<CampaignBuilderPage />} />
                            <Route path="/excel-test" element={<ExcelTestPage />} />
                            <Route path="/history" element={<SentHistoryPage />} />
                            <Route path="/templates" element={<TemplatesPage />} />
                            <Route path="/analytics" element={<AnalyticsPage />} />
                            <Route path="/settings" element={<SettingsPage />} />
                            <Route path="/designs" element={<DesignsPage />} />
                            <Route path="/check-in" element={<CheckInSelectorPage />} />
                            <Route path="/check-in/:campaignId" element={<CheckInPage />} />
                            <Route path="/campaigns/:campaignId" element={<CampaignDetailPage />} />
                            <Route path="/campaigns/:campaignId/scan-history" element={<ScanHistoryPage />} />
                            <Route path="/campaigns/:campaignId/logs" element={<MessageLogsPage />} />
                            <Route path="/spreadsheet-editor" element={<SpreadsheetEditorPage />} />
                            <Route path="/templates/:templateId/variants/:variantIndex" element={<VariantEditPage />} />
                            <Route path="/no-access" element={<NoAccessPage />} />
                          </Routes>
                        </div>
                      </main>
                    </div>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AppProvider>
    </AuthProvider>
  );
}
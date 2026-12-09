import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  FileSpreadsheet,
  LayoutGrid,
  LogOut,
  Package,
  Receipt,
  Settings,
  Truck,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import type { CompanyProfile } from './types/models';
import { OFFICIAL_TECH_SOLUTION_LOGO } from './assets/officialLogo';
import { AvatarCircle } from './components/UiPrimitives';
import DashboardPage from './pages/DashboardPage';
import ProjectsPage from './pages/ProjectsPage';
import ClientsPage from './pages/ClientsPage';
import CatalogPage from './pages/CatalogPage';
import RabListPage from './pages/RabListPage';
import RabEditorPage from './pages/RabEditorPage';
import InvoiceListPage from './pages/InvoiceListPage';
import InvoiceDetailPage from './pages/InvoiceDetailPage';
import DeliveriesPage from './pages/DeliveriesPage';
import SettingsPage from './pages/SettingsPage';

type RouteName =
  | 'dashboard'
  | 'projects'
  | 'rabs'
  | 'rab-editor'
  | 'invoices'
  | 'invoice-detail'
  | 'deliveries'
  | 'clients'
  | 'catalog'
  | 'settings';

interface AppProps {
  userEmail?: string | null;
  onLogout?: () => void;
}

export default function App({ userEmail, onLogout }: AppProps = {}) {
  const [route, setRoute] = useState<RouteName>('invoices');
  const [routeParams, setRouteParams] = useState<Record<string, unknown>>({});
  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [logoutToastOpen, setLogoutToastOpen] = useState(false);

  useEffect(() => {
    window.api.getCompanyProfile().then(setCompany).catch(() => {});
  }, []);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 3800);
  };

  useEffect(() => {
    if (!logoutToastOpen) return;
    const timer = setTimeout(() => setLogoutToastOpen(false), 6000);
    return () => clearTimeout(timer);
  }, [logoutToastOpen]);

  const navigate = (nextRoute: string, params: Record<string, unknown> = {}) => {
    setRoute(nextRoute as RouteName);
    setRouteParams(params);
  };

  const capsuleTabs: Array<{ id: RouteName; label: string }> = [
    { id: 'rabs', label: 'RAB' },
    { id: 'invoices', label: 'Invoices' },
    { id: 'deliveries', label: 'Surat Jalan & BAST' },
    { id: 'projects', label: 'Pekerjaan' },
  ];

  const rightGhostIcons: Array<{ id: RouteName; label: string; icon: React.ReactNode }> = [
    { id: 'clients', label: 'Data Klien', icon: <Users className="w-4 h-4" /> },
    { id: 'catalog', label: 'Katalog Barang & Jasa', icon: <Package className="w-4 h-4" /> },
    { id: 'rabs', label: 'Dokumen RAB', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'deliveries', label: 'Surat Jalan & BAST', icon: <Truck className="w-4 h-4" /> },
    { id: 'projects', label: 'Proyek', icon: <Briefcase className="w-4 h-4" /> },
  ];

  const isActive = (id: RouteName) => {
    if (id === 'rabs' && route === 'rab-editor') return true;
    if (id === 'invoices' && route === 'invoice-detail') return true;
    return route === id;
  };

  return (
    <div className="min-h-screen h-screen flex flex-col overflow-hidden ambient-canvas text-[#141517]">
      {/* Top Floating Pill Navigation Bar (Dribbble 23876744 Architecture) */}
      <header className="shrink-0 h-[72px] px-7 flex items-center justify-between gap-4 z-30">
        {/* Left: Brand Logo + Wordmark (Locked Official TECH SOLUTION Logo) */}
        <button
          onClick={() => navigate('dashboard')}
          className="flex items-center gap-2.5 group focus:outline-none"
        >
          <img
            src={OFFICIAL_TECH_SOLUTION_LOGO}
            alt="TECH SOLUTION"
            className="w-11 h-11 object-contain group-hover:scale-105 transition-transform"
          />
          <div className="text-left leading-tight">
            <div className="text-[15px] font-semibold tracking-tight text-[#141517]">
              {company?.name || 'TECH SOLUTION'}
            </div>
            <div className="text-[10px] text-[#6E7480] font-medium">
              RAB &amp; Invoice Suite
            </div>
          </div>
        </button>

        {/* Center: App Grid Button + Floating Charcoal Capsule Nav + Utility Ghost Icons */}
        <div className="flex items-center gap-2.5">
          {/* App Dashboard Launcher Button */}
          <button
            onClick={() => navigate('dashboard')}
            title="Dashboard Ringkasan"
            className={`w-11 h-11 rounded-full flex items-center justify-center border transition-all ${
              route === 'dashboard'
                ? 'bg-[#232528] text-[#DDF730] border-[#232528] shadow-sm'
                : 'bg-white/80 text-[#141517] border-[#E5E7EB] hover:bg-white'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>

          {/* Signature Dark Charcoal Floating Capsule */}
          <nav className="h-[46px] px-1.5 rounded-full bg-[#232528] flex items-center gap-1 shadow-sm">
            <div className="w-8 h-8 rounded-full bg-[#D8DDE6] text-[#141517] flex items-center justify-center mr-1 shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
            {capsuleTabs.map((tab) => {
              const active = isActive(tab.id);
              return (
                <button
                  key={tab.id}
                  onClick={() => navigate(tab.id)}
                  className={`h-8 px-4 rounded-full text-xs font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                    active
                      ? 'bg-[#DDF730] text-[#141517] font-semibold shadow-sm'
                      : 'text-[#C9CFD9] hover:text-white hover:bg-white/10'
                  }`}
                >
                  {active && <span className="w-1.5 h-1.5 rounded-full bg-[#141517]" />}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Circular Ghost Shortcut Buttons */}
          <div className="hidden xl:flex items-center gap-1.5 ml-1">
            {rightGhostIcons.slice(0, 2).map((item) => {
              const active = isActive(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  title={item.label}
                  className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all ${
                    active
                      ? 'bg-[#232528] text-[#DDF730] border-[#232528]'
                      : 'bg-white/75 text-[#4B5563] border-[#E5E7EB] hover:bg-white hover:text-[#141517]'
                  }`}
                >
                  {item.icon}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Utility Cluster (Clients/Catalog on smaller screens, Settings, Company Avatar) */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('clients')}
            title="Data Klien"
            className={`xl:hidden w-10 h-10 rounded-full flex items-center justify-center border transition-all ${
              route === 'clients'
                ? 'bg-[#232528] text-[#DDF730] border-[#232528]'
                : 'bg-white/80 text-[#4B5563] border-[#E5E7EB] hover:bg-white'
            }`}
          >
            <Users className="w-4 h-4" />
          </button>
          <button
            onClick={() => navigate('catalog')}
            title="Katalog Barang & Jasa"
            className={`xl:hidden w-10 h-10 rounded-full flex items-center justify-center border transition-all ${
              route === 'catalog'
                ? 'bg-[#232528] text-[#DDF730] border-[#232528]'
                : 'bg-white/80 text-[#4B5563] border-[#E5E7EB] hover:bg-white'
            }`}
          >
            <Package className="w-4 h-4" />
          </button>
          <button
            onClick={() => navigate('settings')}
            title="Pengaturan & Backup Database"
            className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all relative ${
              route === 'settings'
                ? 'bg-[#232528] text-[#DDF730] border-[#232528]'
                : 'bg-white/80 text-[#4B5563] border-[#E5E7EB] hover:bg-white hover:text-[#141517]'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            onClick={() => navigate('settings')}
            title={`Foto Profil — ${company?.signer_name || 'Pengaturan'}`}
            className="w-10 h-10 rounded-full bg-white border border-[#E5E7EB] overflow-hidden shadow-sm hover:ring-2 hover:ring-[#DDF730] transition-all flex items-center justify-center"
          >
            {company?.avatar_data ? (
              <img
                src={company.avatar_data}
                alt="Foto Profil"
                className="w-full h-full object-cover"
              />
            ) : (
              <AvatarCircle name={company?.signer_name || 'TS'} size="lg" />
            )}
          </button>
          {onLogout && (
            <button
              onClick={() => setLogoutToastOpen(true)}
              title={`Keluar (${userEmail || 'Akun'})`}
              className="w-10 h-10 rounded-full flex items-center justify-center border bg-white/80 text-[#4B5563] border-[#E5E7EB] hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-all"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-1 overflow-y-auto px-7 pb-8 pt-2">
        <div className="max-w-[1440px] mx-auto">
          {route === 'dashboard' && <DashboardPage onNavigate={navigate} />}
          {route === 'projects' && <ProjectsPage onNavigate={navigate} onToast={showToast} />}
          {route === 'clients' && <ClientsPage onToast={showToast} />}
          {route === 'catalog' && <CatalogPage onToast={showToast} />}
          {route === 'rabs' && <RabListPage onNavigate={navigate} onToast={showToast} />}
          {route === 'rab-editor' && (
            <RabEditorPage
              rabId={(routeParams.id as number | null) ?? null}
              initialProjectId={(routeParams.projectId as number | null) ?? null}
              onNavigate={navigate}
              onToast={showToast}
            />
          )}
          {route === 'invoices' && <InvoiceListPage onNavigate={navigate} onToast={showToast} />}
          {route === 'invoice-detail' && (
            <InvoiceDetailPage
              invoiceId={(routeParams.id as number | null) ?? null}
              onNavigate={navigate}
              onToast={showToast}
            />
          )}
          {route === 'deliveries' && (
            <DeliveriesPage
              initialDeliveryId={(routeParams.id as number | null) ?? null}
              onToast={showToast}
            />
          )}
          {route === 'settings' && (
            <SettingsPage onToast={showToast} onCompanyUpdated={setCompany} />
          )}
        </div>
      </main>

      {/* Logout Confirmation Toast */}
      {logoutToastOpen && onLogout && (
        <div className="fixed bottom-5 right-6 z-50">
          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border border-white/10 bg-[#232528] text-white text-xs">
            <LogOut className="w-4 h-4 text-[#DDF730] shrink-0" />
            <div className="leading-snug pr-1">
              <div className="font-semibold">Yakin ingin keluar dari akun?</div>
              {userEmail && <div className="text-[11px] text-[#9CA3AF]">{userEmail}</div>}
            </div>
            <button
              onClick={() => setLogoutToastOpen(false)}
              className="h-7 px-3 rounded-full bg-white/10 hover:bg-white/20 text-white font-medium transition-colors"
            >
              Batal
            </button>
            <button
              onClick={() => {
                setLogoutToastOpen(false);
                onLogout();
              }}
              className="h-7 px-3.5 rounded-full bg-rose-500 hover:bg-rose-600 text-white font-semibold transition-colors"
            >
              Ya, Keluar
            </button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && !logoutToastOpen && (
        <div className="fixed bottom-5 right-6 z-50">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-full shadow-lg border text-xs font-semibold ${
              toast.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-[#232528] border-[#232528] text-white'
            }`}
          >
            {toast.type === 'error' ? (
              <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#DDF730] shrink-0" />
            )}
            <span>{toast.msg}</span>
          </div>
        </div>
      )}
    </div>
  );
}

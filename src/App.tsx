import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Cpu,
  FileSpreadsheet,
  LayoutDashboard,
  Package,
  Receipt,
  Settings,
  Truck,
  Users,
  XCircle,
} from 'lucide-react';
import type { CompanyProfile } from './types/models';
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

export default function App() {
  const [route, setRoute] = useState<RouteName>('dashboard');
  const [routeParams, setRouteParams] = useState<Record<string, unknown>>({});
  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    window.api.getCompanyProfile().then(setCompany).catch(() => {});
  }, []);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 3800);
  };

  const navigate = (nextRoute: string, params: Record<string, unknown> = {}) => {
    setRoute(nextRoute as RouteName);
    setRouteParams(params);
  };

  const navItems: Array<{ id: RouteName; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'projects', label: 'Pekerjaan / Proyek', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'rabs', label: 'Dokumen RAB', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'invoices', label: 'Invoice & Kwitansi', icon: <Receipt className="w-4 h-4" /> },
    { id: 'deliveries', label: 'Surat Jalan & BAST', icon: <Truck className="w-4 h-4" /> },
    { id: 'clients', label: 'Data Klien', icon: <Users className="w-4 h-4" /> },
    { id: 'catalog', label: 'Katalog Barang/Jasa', icon: <Package className="w-4 h-4" /> },
    { id: 'settings', label: 'Pengaturan & Backup', icon: <Settings className="w-4 h-4" /> },
  ];

  const isActive = (id: RouteName) => {
    if (id === 'rabs' && route === 'rab-editor') return true;
    if (id === 'invoices' && route === 'invoice-detail') return true;
    return route === id;
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-100">
      {/* Sidebar */}
      <aside className="w-64 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-200 flex flex-col shrink-0 border-r border-slate-800 relative">
        <div className="h-1 w-full bg-gradient-to-r from-cyan-400 via-blue-600 to-violet-600" />
        <div className="px-4 py-4 border-b border-slate-800/80 flex items-center gap-3">
          <div className="relative shrink-0">
            <div className="absolute -inset-0.5 rounded-xl bg-gradient-to-tr from-cyan-400 via-blue-500 to-violet-500 opacity-75 blur-[2px]" />
            {company?.logo_data ? (
              <img
                src={company.logo_data}
                alt="TECH SOLUTION Logo"
                className="relative w-12 h-12 rounded-xl object-contain bg-white p-1 shadow-md"
              />
            ) : (
              <div className="relative w-12 h-12 rounded-xl bg-brand-600 text-white flex items-center justify-center">
                <Cpu className="w-6 h-6" />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <div className="font-black text-sm tracking-wider bg-gradient-to-r from-cyan-300 via-white to-indigo-200 bg-clip-text text-transparent truncate">
              {company?.name || 'TECH SOLUTION'}
            </div>
            <div className="text-[11px] text-cyan-300/80 font-medium truncate">
              RAB &amp; Invoice Manager
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = isActive(item.id);
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-4 py-3 border-t border-slate-800 text-[11px] text-slate-500">
          Desktop Offline • SQLite Local DB
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-6 py-6">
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
      </main>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 animate-fade-in">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
              toast.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {toast.type === 'error' ? (
              <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span>{toast.msg}</span>
          </div>
        </div>
      )}
    </div>
  );
}

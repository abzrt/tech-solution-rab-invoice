import { contextBridge, ipcRenderer } from 'electron';

const api = {
  // Dashboard
  getDashboardStats: () => ipcRenderer.invoke('dashboard:stats'),

  // Company Profile
  getCompanyProfile: () => ipcRenderer.invoke('company:get'),
  updateCompanyProfile: (data: Record<string, unknown>) =>
    ipcRenderer.invoke('company:update', data),

  // Clients
  listClients: () => ipcRenderer.invoke('clients:list'),
  createClient: (data: Record<string, unknown>) => ipcRenderer.invoke('clients:create', data),
  updateClient: (id: number, data: Record<string, unknown>) =>
    ipcRenderer.invoke('clients:update', id, data),
  deleteClient: (id: number) => ipcRenderer.invoke('clients:delete', id),

  // Catalog
  listCatalog: () => ipcRenderer.invoke('catalog:list'),
  createCatalogItem: (data: Record<string, unknown>) => ipcRenderer.invoke('catalog:create', data),
  updateCatalogItem: (id: number, data: Record<string, unknown>) =>
    ipcRenderer.invoke('catalog:update', id, data),
  deleteCatalogItem: (id: number) => ipcRenderer.invoke('catalog:delete', id),

  // Projects
  listProjects: () => ipcRenderer.invoke('projects:list'),
  getProjectDetail: (id: number) => ipcRenderer.invoke('projects:detail', id),
  createProject: (data: Record<string, unknown>) => ipcRenderer.invoke('projects:create', data),
  updateProject: (id: number, data: Record<string, unknown>) =>
    ipcRenderer.invoke('projects:update', id, data),
  deleteProject: (id: number) => ipcRenderer.invoke('projects:delete', id),

  // RAB
  listRabs: () => ipcRenderer.invoke('rabs:list'),
  getRabDetail: (id: number) => ipcRenderer.invoke('rabs:detail', id),
  getNextRabNumber: (issueDate?: string) => ipcRenderer.invoke('rabs:nextNumber', issueDate),
  saveRab: (data: Record<string, unknown>) => ipcRenderer.invoke('rabs:save', data),
  duplicateRab: (id: number) => ipcRenderer.invoke('rabs:duplicate', id),
  updateRabStatus: (id: number, status: string) => ipcRenderer.invoke('rabs:status', id, status),
  deleteRab: (id: number) => ipcRenderer.invoke('rabs:delete', id),

  // Invoices
  listInvoices: () => ipcRenderer.invoke('invoices:list'),
  getInvoiceDetail: (id: number) => ipcRenderer.invoke('invoices:detail', id),
  getNextInvoiceNumber: (issueDate?: string) =>
    ipcRenderer.invoke('invoices:nextNumber', issueDate),
  saveInvoice: (data: Record<string, unknown>) => ipcRenderer.invoke('invoices:save', data),
  convertRabToInvoice: (payload: Record<string, unknown>) =>
    ipcRenderer.invoke('invoices:convertFromRab', payload),
  addInvoicePayment: (invoiceId: number, data: Record<string, unknown>) =>
    ipcRenderer.invoke('invoices:addPayment', invoiceId, data),
  deleteInvoicePayment: (paymentId: number) =>
    ipcRenderer.invoke('invoices:deletePayment', paymentId),
  updateInvoiceStatus: (id: number, status: string) =>
    ipcRenderer.invoke('invoices:status', id, status),
  deleteInvoice: (id: number) => ipcRenderer.invoke('invoices:delete', id),

  // Surat Jalan & BAST
  listDeliveries: (docType?: string) => ipcRenderer.invoke('deliveries:list', docType),
  getDeliveryDetail: (id: number) => ipcRenderer.invoke('deliveries:detail', id),
  getNextDeliveryNumber: (docType: string, docDate?: string) =>
    ipcRenderer.invoke('deliveries:nextNumber', docType, docDate),
  saveDelivery: (data: Record<string, unknown>) => ipcRenderer.invoke('deliveries:save', data),
  createDeliveryFromRab: (rabId: number, docType: string) =>
    ipcRenderer.invoke('deliveries:fromRab', rabId, docType),
  deleteDelivery: (id: number) => ipcRenderer.invoke('deliveries:delete', id),

  // PDF & Printing
  exportPdf: (html: string, defaultFileName: string) =>
    ipcRenderer.invoke('pdf:export', html, defaultFileName),
  printHtml: (html: string) => ipcRenderer.invoke('pdf:print', html),

  // Files & Database Backup/Restore
  pickImage: () => ipcRenderer.invoke('file:pickImage'),
  getDbInfo: () => ipcRenderer.invoke('db:info'),
  backupDatabase: () => ipcRenderer.invoke('db:backup'),
  restoreDatabase: () => ipcRenderer.invoke('db:restore'),
};

contextBridge.exposeInMainWorld('api', api);

export type ElectronApi = typeof api;

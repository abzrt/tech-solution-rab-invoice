import type {
  CatalogItem,
  Client,
  CompanyProfile,
  ConvertRabPayload,
  DashboardStats,
  DbInfo,
  DeliveryDetail,
  DeliveryDocType,
  DeliveryDocument,
  InvoiceDetail,
  InvoiceDocument,
  Project,
  ProjectDetail,
  RabDetail,
  RabDocument,
} from './models';

export interface WindowApi {
  getDashboardStats: () => Promise<DashboardStats>;
  getCompanyProfile: () => Promise<CompanyProfile>;
  updateCompanyProfile: (data: Partial<CompanyProfile>) => Promise<CompanyProfile>;

  listClients: () => Promise<Client[]>;
  createClient: (data: Partial<Client>) => Promise<Client>;
  updateClient: (id: number, data: Partial<Client>) => Promise<Client>;
  deleteClient: (id: number) => Promise<{ ok: boolean }>;

  listCatalog: () => Promise<CatalogItem[]>;
  createCatalogItem: (data: Partial<CatalogItem>) => Promise<CatalogItem>;
  updateCatalogItem: (id: number, data: Partial<CatalogItem>) => Promise<CatalogItem>;
  deleteCatalogItem: (id: number) => Promise<{ ok: boolean }>;

  listProjects: () => Promise<Project[]>;
  getProjectDetail: (id: number) => Promise<ProjectDetail | null>;
  createProject: (data: Partial<Project>) => Promise<Project>;
  updateProject: (id: number, data: Partial<Project>) => Promise<Project>;
  deleteProject: (id: number) => Promise<{ ok: boolean }>;

  listRabs: () => Promise<RabDocument[]>;
  getRabDetail: (id: number) => Promise<RabDetail | null>;
  getNextRabNumber: (issueDate?: string) => Promise<string>;
  saveRab: (data: Record<string, unknown>) => Promise<RabDetail>;
  duplicateRab: (id: number) => Promise<RabDetail>;
  updateRabStatus: (id: number, status: string) => Promise<RabDetail>;
  deleteRab: (id: number) => Promise<{ ok: boolean }>;

  listInvoices: () => Promise<InvoiceDocument[]>;
  getInvoiceDetail: (id: number) => Promise<InvoiceDetail | null>;
  getNextInvoiceNumber: (issueDate?: string) => Promise<string>;
  saveInvoice: (data: Record<string, unknown>) => Promise<InvoiceDetail>;
  convertRabToInvoice: (payload: ConvertRabPayload) => Promise<InvoiceDetail>;
  addInvoicePayment: (
    invoiceId: number,
    data: { payment_date: string; amount: number; method: string; reference: string; notes: string }
  ) => Promise<InvoiceDetail>;
  deleteInvoicePayment: (paymentId: number) => Promise<InvoiceDetail>;
  updateInvoiceStatus: (id: number, status: string) => Promise<InvoiceDetail>;
  deleteInvoice: (id: number) => Promise<{ ok: boolean }>;

  listDeliveries: (docType?: DeliveryDocType) => Promise<DeliveryDocument[]>;
  getDeliveryDetail: (id: number) => Promise<DeliveryDetail | null>;
  getNextDeliveryNumber: (docType: DeliveryDocType, docDate?: string) => Promise<string>;
  saveDelivery: (data: Record<string, unknown>) => Promise<DeliveryDetail>;
  createDeliveryFromRab: (rabId: number, docType: DeliveryDocType) => Promise<DeliveryDetail>;
  deleteDelivery: (id: number) => Promise<{ ok: boolean }>;

  exportPdf: (
    html: string,
    defaultFileName: string
  ) => Promise<{ canceled: boolean; filePath?: string }>;
  printHtml: (html: string) => Promise<{ success: boolean; failureReason?: string }>;

  pickImage: () => Promise<{ canceled: boolean; dataUrl?: string }>;
  getDbInfo: () => Promise<DbInfo>;
  backupDatabase: () => Promise<{ canceled: boolean; filePath?: string }>;
  restoreDatabase: () => Promise<{ canceled: boolean; filePath?: string }>;
}

declare global {
  interface Window {
    api: WindowApi;
  }
}

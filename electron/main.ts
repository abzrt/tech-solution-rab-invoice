import { app, BrowserWindow, dialog, ipcMain, Menu, shell } from 'electron';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  backupDatabase,
  getDbPath,
  initDatabase,
  restoreDatabase,
} from './db/database';
import * as repo from './db/repository';

let mainWindow: BrowserWindow | null = null;

const isDev = !app.isPackaged;

function createWindow() {
  const iconPath = path.join(__dirname, '..', 'build', 'icon.png');
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1080,
    minHeight: 680,
    title: 'TECH SOLUTION — RAB & Invoice Manager',
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    backgroundColor: '#f8fafc',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  Menu.setApplicationMenu(null);

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  if (isDev && process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else if (isDev && fs.existsSync(path.join(__dirname, '..', 'dist', 'index.html'))) {
    // Allow running `electron .` against built dist or dev server
    mainWindow.loadURL('http://localhost:5173').catch(() => {
      mainWindow?.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
    });
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

async function renderHtmlInHiddenWindow(html: string): Promise<{ win: BrowserWindow; tempFile: string }> {
  const tempFile = path.join(os.tmpdir(), `ts-print-${Date.now()}.html`);
  fs.writeFileSync(tempFile, html, 'utf8');

  const printWin = new BrowserWindow({
    show: false,
    width: 794,
    height: 1123,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  await printWin.loadFile(tempFile);
  // Allow layout & images to settle
  await new Promise((resolve) => setTimeout(resolve, 250));
  return { win: printWin, tempFile };
}

function registerIpcHandlers() {
  // Dashboard
  ipcMain.handle('dashboard:stats', () => repo.getDashboardStats());

  // Company Profile
  ipcMain.handle('company:get', () => repo.getCompanyProfile());
  ipcMain.handle('company:update', (_e, data) => repo.updateCompanyProfile(data));

  // Clients
  ipcMain.handle('clients:list', () => repo.listClients());
  ipcMain.handle('clients:create', (_e, data) => repo.createClient(data));
  ipcMain.handle('clients:update', (_e, id, data) => repo.updateClient(id, data));
  ipcMain.handle('clients:delete', (_e, id) => repo.deleteClient(id));

  // Catalog
  ipcMain.handle('catalog:list', () => repo.listCatalog());
  ipcMain.handle('catalog:create', (_e, data) => repo.createCatalogItem(data));
  ipcMain.handle('catalog:update', (_e, id, data) => repo.updateCatalogItem(id, data));
  ipcMain.handle('catalog:delete', (_e, id) => repo.deleteCatalogItem(id));

  // Projects
  ipcMain.handle('projects:list', () => repo.listProjects());
  ipcMain.handle('projects:detail', (_e, id) => repo.getProjectDetail(id));
  ipcMain.handle('projects:create', (_e, data) => repo.createProject(data));
  ipcMain.handle('projects:update', (_e, id, data) => repo.updateProject(id, data));
  ipcMain.handle('projects:delete', (_e, id) => repo.deleteProject(id));

  // RAB
  ipcMain.handle('rabs:list', () => repo.listRabs());
  ipcMain.handle('rabs:detail', (_e, id) => repo.getRabDetail(id));
  ipcMain.handle('rabs:nextNumber', (_e, issueDate) => repo.getNextRabNumber(issueDate));
  ipcMain.handle('rabs:save', (_e, data) => repo.saveRab(data));
  ipcMain.handle('rabs:duplicate', (_e, id) => repo.duplicateRab(id));
  ipcMain.handle('rabs:status', (_e, id, status) => repo.updateRabStatus(id, status));
  ipcMain.handle('rabs:delete', (_e, id) => repo.deleteRab(id));

  // Invoices
  ipcMain.handle('invoices:list', () => repo.listInvoices());
  ipcMain.handle('invoices:detail', (_e, id) => repo.getInvoiceDetail(id));
  ipcMain.handle('invoices:nextNumber', (_e, issueDate) => repo.getNextInvoiceNumber(issueDate));
  ipcMain.handle('invoices:save', (_e, data) => repo.saveInvoice(data));
  ipcMain.handle('invoices:convertFromRab', (_e, payload) => repo.convertRabToInvoice(payload));
  ipcMain.handle('invoices:addPayment', (_e, invoiceId, data) =>
    repo.addInvoicePayment(invoiceId, data)
  );
  ipcMain.handle('invoices:deletePayment', (_e, paymentId) =>
    repo.deleteInvoicePayment(paymentId)
  );
  ipcMain.handle('invoices:status', (_e, id, status) => repo.updateInvoiceStatus(id, status));
  ipcMain.handle('invoices:delete', (_e, id) => repo.deleteInvoice(id));

  // Surat Jalan & BAST
  ipcMain.handle('deliveries:list', (_e, docType) => repo.listDeliveries(docType));
  ipcMain.handle('deliveries:detail', (_e, id) => repo.getDeliveryDetail(id));
  ipcMain.handle('deliveries:nextNumber', (_e, docType, docDate) =>
    repo.getNextDeliveryNumber(docType, docDate)
  );
  ipcMain.handle('deliveries:save', (_e, data) => repo.saveDelivery(data));
  ipcMain.handle('deliveries:fromRab', (_e, rabId, docType) =>
    repo.createDeliveryFromRab(rabId, docType)
  );
  ipcMain.handle('deliveries:delete', (_e, id) => repo.deleteDelivery(id));

  // PDF Export
  ipcMain.handle('pdf:export', async (_e, html: string, defaultFileName: string) => {
    const safeName = defaultFileName.replace(/[<>:"/\\|?*]+/g, '-') + '.pdf';
    const saveResult = await dialog.showSaveDialog(mainWindow!, {
      title: 'Simpan Dokumen PDF',
      defaultPath: path.join(app.getPath('documents'), safeName),
      filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
    });

    if (saveResult.canceled || !saveResult.filePath) {
      return { canceled: true };
    }

    const { win, tempFile } = await renderHtmlInHiddenWindow(html);
    try {
      const pdfBuffer = await win.webContents.printToPDF({
        printBackground: true,
        pageSize: 'A4',
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
      });
      fs.writeFileSync(saveResult.filePath, pdfBuffer);
      await shell.openPath(saveResult.filePath);
      return { canceled: false, filePath: saveResult.filePath };
    } finally {
      win.destroy();
      try {
        fs.unlinkSync(tempFile);
      } catch {
        // ignore cleanup error
      }
    }
  });

  // Direct Print
  ipcMain.handle('pdf:print', async (_e, html: string) => {
    const { win, tempFile } = await renderHtmlInHiddenWindow(html);
    return new Promise((resolve) => {
      win.webContents.print({ silent: false, printBackground: true }, (success, failureReason) => {
        win.destroy();
        try {
          fs.unlinkSync(tempFile);
        } catch {
          // ignore
        }
        resolve({ success, failureReason });
      });
    });
  });

  // Image Picker (Logo / Signature)
  ipcMain.handle('file:pickImage', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      title: 'Pilih Gambar (PNG / JPG)',
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp'] }],
      properties: ['openFile'],
    });
    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true };
    }
    const filePath = result.filePaths[0];
    const ext = path.extname(filePath).toLowerCase().replace('.', '');
    const mime = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
    const base64 = fs.readFileSync(filePath).toString('base64');
    return { canceled: false, dataUrl: `data:${mime};base64,${base64}` };
  });

  // Database Info, Backup & Restore
  ipcMain.handle('db:info', () => {
    const dbPath = getDbPath();
    const stat = fs.existsSync(dbPath) ? fs.statSync(dbPath) : null;
    return {
      path: dbPath,
      sizeBytes: stat ? stat.size : 0,
    };
  });

  ipcMain.handle('db:backup', async () => {
    const now = new Date();
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const saveResult = await dialog.showSaveDialog(mainWindow!, {
      title: 'Backup Database TECH SOLUTION',
      defaultPath: path.join(app.getPath('documents'), `tech-solution-backup-${stamp}.db`),
      filters: [{ name: 'SQLite Database', extensions: ['db'] }],
    });
    if (saveResult.canceled || !saveResult.filePath) {
      return { canceled: true };
    }
    backupDatabase(saveResult.filePath);
    return { canceled: false, filePath: saveResult.filePath };
  });

  ipcMain.handle('db:restore', async () => {
    const openResult = await dialog.showOpenDialog(mainWindow!, {
      title: 'Restore Database TECH SOLUTION',
      filters: [{ name: 'SQLite Database', extensions: ['db'] }],
      properties: ['openFile'],
    });
    if (openResult.canceled || openResult.filePaths.length === 0) {
      return { canceled: true };
    }
    await restoreDatabase(openResult.filePaths[0]);
    return { canceled: false, filePath: openResult.filePaths[0] };
  });
}

app.whenReady().then(async () => {
  await initDatabase();
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

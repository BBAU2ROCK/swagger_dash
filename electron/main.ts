import { app, BrowserWindow, Menu, ipcMain, dialog } from 'electron';
import path from 'path';
import fs from 'fs';
import express from 'express';
import axios from 'axios';
import cors from 'cors';

// Set application name for taskbar / process list
app.setName('Swagger Dash');

console.log('--- STARTUP DEBUG ---');
console.log('App object type:', typeof app);
console.log('VITE_DEV_SERVER_URL:', process.env['VITE_DEV_SERVER_URL']);
console.log('--- END STARTUP DEBUG ---');

// --- Swagger Proxy Server ---
const proxyApp = express();
const PROXY_PORT = 3002;

proxyApp.use(cors());
proxyApp.use(express.json());

proxyApp.get('/proxy/swagger', async (req: any, res: any) => {
    const targetUrl = req.query.url as string;
    if (!targetUrl) {
        return res.status(400).json({ error: 'url query parameter is required' });
    }
    try {
        const response = await axios.get(targetUrl, {
            headers: { 'Accept': 'application/json' },
            timeout: 15000,
        });
        // Detect if the server returned an HTML page instead of JSON (e.g., reverse proxy SPA redirect)
        const contentType = response.headers['content-type'] || '';
        if (contentType.includes('text/html')) {
            return res.status(404).json({ error: `Server returned HTML instead of JSON API spec. The API docs endpoint may not exist at this path.` });
        }
        res.status(response.status).json(response.data);
    } catch (error: any) {
        if (error.response) {
            res.status(error.response.status).json({ error: error.response.data });
        } else {
            res.status(500).json({ error: error.message });
        }
    }
});

function startProxyServer() {
    proxyApp.listen(PROXY_PORT, () => {
        console.log(`🚀 Swagger Proxy Server running on port ${PROXY_PORT}`);
    });
}

// --- IPC: Export PDF ---
ipcMain.handle('export-pdf', async (_event: any, { html, filename }: { html: string; filename: string }) => {
    const { canceled, filePath } = await dialog.showSaveDialog({
        title: 'PDF 저장',
        defaultPath: filename,
        filters: [{ name: 'PDF', extensions: ['pdf'] }],
    });
    if (canceled || !filePath) return { success: false, reason: 'canceled' };

    try {
        const puppeteer = require('puppeteer');
        const browser = await puppeteer.launch({ headless: true });
        const page = await browser.newPage();
        await page.setContent(html, { waitUntil: 'networkidle0' });
        const pdfBuffer = await page.pdf({
            format: 'A4',
            printBackground: true,
            margin: { top: '20mm', right: '15mm', bottom: '20mm', left: '15mm' },
        });
        await browser.close();
        fs.writeFileSync(filePath, pdfBuffer);
        return { success: true, filePath };
    } catch (error: any) {
        return { success: false, reason: error.message };
    }
});

// --- IPC: Export Word ---
ipcMain.handle('export-word', async (_event: any, { docxBuffer, filename }: { docxBuffer: Buffer | Uint8Array; filename: string }) => {
    const { canceled, filePath } = await dialog.showSaveDialog({
        title: 'Word 파일 저장',
        defaultPath: filename,
        filters: [{ name: 'Word Document', extensions: ['docx'] }],
    });
    if (canceled || !filePath) return { success: false, reason: 'canceled' };

    try {
        const buffer = Buffer.isBuffer(docxBuffer) ? docxBuffer : Buffer.from(docxBuffer);
        fs.writeFileSync(filePath, buffer);
        return { success: true, filePath };
    } catch (error: any) {
        return { success: false, reason: error.message };
    }
});

let win: BrowserWindow | null = null;

async function createWindow() {
    const iconPath = app.isPackaged
        ? path.join(process.resourcesPath, 'icon.png')
        : path.join(__dirname, '../../build/icon.png');

    win = new BrowserWindow({
        width: 1400,
        height: 900,
        title: 'Swagger Dash',
        icon: iconPath,
        webPreferences: {
            preload: path.join(__dirname, '../preload/preload.js'),
            webSecurity: false,
            nodeIntegration: false,
            contextIsolation: true,
        },
    });

    Menu.setApplicationMenu(null);

    const devServerUrl = process.env['VITE_DEV_SERVER_URL'];

    const loadWithRetry = async (url: string, retries = 3) => {
        for (let i = 0; i < retries; i++) {
            try {
                if (!win) return false;
                console.log(`Attempting to load URL (Attempt ${i + 1}):`, url);
                await win.loadURL(url);
                return true;
            } catch (e) {
                console.log(`Failed to load ${url}, retrying...`);
                await new Promise(resolve => setTimeout(resolve, 500));
            }
        }
        return false;
    };

    const startApp = async () => {
        if (devServerUrl) {
            await loadWithRetry(devServerUrl);
        } else if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
            console.log('Trying fallback ports...');
            const success = await loadWithRetry('http://localhost:5173');
            if (!success) {
                await loadWithRetry('http://localhost:5174');
            }
        } else {
            const pathsToTry = [
                path.join(__dirname, '../renderer/index.html'),
                path.join(process.resourcesPath, 'app.asar', 'out', 'renderer', 'index.html'),
            ];
            let loaded = false;
            for (const rendererPath of pathsToTry) {
                try {
                    if (win) {
                        await win.loadFile(rendererPath);
                        loaded = true;
                        break;
                    }
                } catch (err) {
                    console.warn('loadFile failed for', rendererPath, err);
                }
            }
            if (!loaded && win?.webContents) {
                const lastPath = pathsToTry[pathsToTry.length - 1];
                win.webContents.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(
                    '<h1>Failed to load app</h1><p>Tried: ' + pathsToTry.join('; ') + '</p>'
                ));
            }
        }
    };

    await startApp();
    if (!app.isPackaged && win?.webContents) win.webContents.openDevTools();
}

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.whenReady().then(async () => {
    startProxyServer();
    await createWindow();
});

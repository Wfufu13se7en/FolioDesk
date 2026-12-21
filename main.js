/*
 * FolioDesk
 * Copyright (C) 2026 Wfufu13se7en
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published
 * by the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version (AGPL-3.0-or-later).
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 */

'use strict';

const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const { createStore } = require('./storage');
const fs = require('node:fs/promises');
const path = require('node:path');
const updater = require('./updater');
const BASE_VERSION = require('./package.json').version;
// Keep legacy data dir after rename FolioDesk -> FolioDesk so existing data is preserved.
try { app.setPath('userData', path.join(app.getPath('appData'), 'FolioDesk')); } catch (e) {}

const DATA_FILE_NAME = 'foliodesk-data.json';
const FETCH_TIMEOUT_MS = 30_000;

let mainWindow = null;

// ---------------------------------------------------------------------------
// Persistence
//
// State is stored as a single JSON file in app.getPath('userData')
// (macOS: ~/Library/Application Support/FolioDesk/foliodesk-data.json).
// JSON is used instead of a native SQLite module on purpose: native modules
// must be rebuilt per Electron version/architecture, which is a common
// source of arm64 packaging failures. The state here is one document that
// is loaded/saved whole, so a JSON file with atomic writes is sufficient.
// ---------------------------------------------------------------------------

let store = null;
function getStore() {
  if (!store) store = createStore(app.getPath('userData'));
  return store;
}
function loadState() { return getStore().load(); }
function saveState(state) { return getStore().save(state); }

async function exportFile(payload) {
  const { fileName, content } = payload || {};
  const result = await dialog.showSaveDialog(mainWindow, {
    title: '导出 FolioDesk 数据',
    defaultPath: fileName || 'foliodesk-backup.json',
    filters: [{ name: 'JSON', extensions: ['json'] }],
  });
  if (result.canceled || !result.filePath) return { ok: false, canceled: true };
  await fs.writeFile(result.filePath, String(content || ''), 'utf8');
  return { ok: true, path: result.filePath };
}
async function importFile() {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: '导入 FolioDesk 数据',
    properties: ['openFile'],
    filters: [{ name: 'JSON', extensions: ['json'] }],
  });
  if (result.canceled || !result.filePaths.length) return { ok: false, canceled: true };
  const content = await fs.readFile(result.filePaths[0], 'utf8');
  return { ok: true, path: result.filePaths[0], content };
}

// ---------------------------------------------------------------------------
// Network proxy (runs in the main process, so no browser CORS limits)
//
// Error results never include request headers, so an API key sent in a
// header cannot leak into the renderer through an error message.
// ---------------------------------------------------------------------------

function parseHttpUrl(url) {
  const parsed = new URL(String(url));
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Unsupported URL protocol: ${parsed.protocol}`);
  }
  return parsed.toString();
}

function describeFetchError(err) {
  if (err && err.name === 'AbortError') {
    return `Request timed out after ${FETCH_TIMEOUT_MS / 1000}s`;
  }
  const message = err && err.message ? err.message : String(err);
  const cause = err && err.cause && err.cause.message ? `: ${err.cause.message}` : '';
  return `${message}${cause}`;
}

async function fetchWithTimeout(url, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function apiProxy(request) {
  const { method = 'GET', url, headers, body } = request || {};
  let target;
  try {
    target = parseHttpUrl(url);
  } catch (err) {
    return { ok: false, status: 0, data: null, error: describeFetchError(err), url: String(url || '') };
  }

  const upperMethod = String(method).toUpperCase();
  const finalHeaders = {};
  if (headers && typeof headers === 'object') {
    for (const [key, value] of Object.entries(headers)) {
      if (value !== undefined && value !== null) finalHeaders[key] = String(value);
    }
  }

  let finalBody;
  if (upperMethod !== 'GET' && upperMethod !== 'HEAD' && body !== undefined && body !== null) {
    if (typeof body === 'string') {
      finalBody = body;
    } else {
      finalBody = JSON.stringify(body);
      const hasContentType = Object.keys(finalHeaders).some(
        (key) => key.toLowerCase() === 'content-type'
      );
      if (!hasContentType) finalHeaders['Content-Type'] = 'application/json';
    }
  }

  try {
    const response = await fetchWithTimeout(target, {
      method: upperMethod,
      headers: finalHeaders,
      body: finalBody,
      redirect: 'follow',
    });
    const text = await response.text();
    let data = text;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text; // non-JSON response: hand back the raw text
      }
    } else {
      data = null;
    }
    return {
      ok: response.ok,
      status: response.status,
      data,
      error: response.ok ? null : `HTTP ${response.status} ${response.statusText}`.trim(),
      url: target,
    };
  } catch (err) {
    return { ok: false, status: 0, data: null, error: describeFetchError(err), url: target };
  }
}

async function fetchText(url) {
  let target;
  try {
    target = parseHttpUrl(url);
  } catch (err) {
    return { ok: false, status: 0, text: '', error: describeFetchError(err), url: String(url || '') };
  }
  try {
    const response = await fetchWithTimeout(target, {
      method: 'GET',
      headers: { Accept: 'text/html,application/xhtml+xml,application/xml,text/plain,*/*' },
      redirect: 'follow',
    });
    const text = await response.text();
    return {
      ok: response.ok,
      status: response.status,
      text,
      error: response.ok ? null : `HTTP ${response.status} ${response.statusText}`.trim(),
      url: target,
    };
  } catch (err) {
    return { ok: false, status: 0, text: '', error: describeFetchError(err), url: target };
  }
}


// ---------------------------------------------------------------------------
// In-app update: small zip packages (renderer only) applied to an overlay in
// userData; packaged app.asar is read-only so files are never replaced there.
// ---------------------------------------------------------------------------
function currentVersion() {
  return updater.effectiveVersion(app.getPath('userData'), BASE_VERSION);
}
function relaunchSoon() {
  setTimeout(() => { app.relaunch(); app.exit(0); }, 900);
}
async function applyUpdateBuffer(buffer) {
  try {
    const res = await updater.applyUpdate(buffer, {
      userData: app.getPath('userData'), appRoot: __dirname, currentVersion: currentVersion(),
    });
    relaunchSoon();
    return { ok: true, version: res.version, notes: res.notes, message: '已更新到 v' + res.version + '，应用即将自动重启。你的数据不受影响。' };
  } catch (err) {
    return { ok: false, error: '更新失败，已自动回滚：' + (err.message || String(err)) };
  }
}
async function importUpdate() {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: '选择 FolioDesk 更新包',
    properties: ['openFile'],
    filters: [{ name: 'FolioDesk 更新包', extensions: ['zip'] }],
  });
  if (result.canceled || !result.filePaths.length) return { ok: false, canceled: true };
  const buffer = await fs.readFile(result.filePaths[0]);
  return applyUpdateBuffer(buffer);
}
async function checkUpdate(url) {
  let target;
  try { target = parseHttpUrl(url); }
  catch { return { ok: false, error: '更新地址无效，请填 http(s) 开头的 manifest 地址。' }; }
  try {
    const res = await fetchWithTimeout(target, { method: 'GET', headers: { Accept: 'application/json' } });
    if (!res.ok) return { ok: false, error: '检查更新失败：服务器返回 HTTP ' + res.status };
    const manifest = await res.json().catch(() => null);
    if (!manifest || !updater.parseVersion(manifest.version) || !manifest.url) {
      return { ok: false, error: '更新地址返回的不是有效的更新清单（需要 version 和 url）。' };
    }
    const cmp = updater.compareVersion(manifest.version, currentVersion());
    return {
      ok: true, currentVersion: currentVersion(), latestVersion: manifest.version,
      hasUpdate: cmp > 0, url: manifest.url, notes: manifest.notes || '',
      message: cmp > 0 ? '发现新版本 v' + manifest.version : '已经是最新版本 v' + currentVersion(),
    };
  } catch (err) {
    return { ok: false, error: '检查更新失败：' + describeFetchError(err) };
  }
}
async function downloadUpdate(url) {
  let target;
  try { target = parseHttpUrl(url); }
  catch { return { ok: false, error: '更新包下载地址无效。' }; }
  try {
    const res = await fetchWithTimeout(target, { method: 'GET' });
    if (!res.ok) return { ok: false, error: '下载更新包失败：服务器返回 HTTP ' + res.status };
    const buffer = Buffer.from(await res.arrayBuffer());
    return applyUpdateBuffer(buffer);
  } catch (err) {
    return { ok: false, error: '下载更新包失败：' + describeFetchError(err) };
  }
}

// ---------------------------------------------------------------------------
// Window / app lifecycle
// ---------------------------------------------------------------------------

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: 'FolioDesk',
    backgroundColor: '#161B21',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // External links open in the system browser, never inside the app.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    }
  });

  const rDir = updater.rendererDir(app.getPath('userData'), __dirname, BASE_VERSION);
  mainWindow.loadFile(path.join(rDir, 'index.html'));
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    ipcMain.handle('folio:load-state', () => loadState());
    ipcMain.handle('folio:save-state', (_event, state) => saveState(state));
    ipcMain.handle('folio:api-proxy', (_event, request) => apiProxy(request));
    ipcMain.handle('folio:fetch-text', (_event, url) => fetchText(url));
    ipcMain.handle('folio:export-file', (_event, payload) => exportFile(payload));
    ipcMain.handle('folio:import-file', () => importFile());
    ipcMain.handle('folio:get-version', () => ({ version: currentVersion(), baseVersion: BASE_VERSION }));
    ipcMain.handle('folio:import-update', () => importUpdate());
    ipcMain.handle('folio:check-update', (_event, url) => checkUpdate(url));
    ipcMain.handle('folio:download-update', (_event, url) => downloadUpdate(url));

    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}

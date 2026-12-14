'use strict';

const { contextBridge, ipcRenderer } = require('electron');

// The renderer only ever sees this narrow bridge (contextIsolation is on,
// nodeIntegration is off). All file and network work happens in main.js.
contextBridge.exposeInMainWorld('folio', {
  /** Returns the saved state object, or null on first run. */
  loadState: () => ipcRenderer.invoke('folio:load-state'),

  /** Atomically persists the whole state object. Resolves { ok, savedAt }. */
  saveState: (state) => ipcRenderer.invoke('folio:save-state', state),

  /**
   * Proxies an HTTP request through the main process (no CORS limits).
   * request: { method, url, headers, body } — an object body is sent as JSON.
   * Resolves { ok, status, data, error, url }; data is parsed JSON when the
   * response is JSON, otherwise raw text.
   */
  apiProxy: (request) => ipcRenderer.invoke('folio:api-proxy', request),

  /** GETs a URL as text. Resolves { ok, status, text, error, url }. */
  fetchText: (url) => ipcRenderer.invoke('folio:fetch-text', url),

  /** Save-dialog export. payload {fileName, content} -> {ok, canceled?, path?} */
  exportFile: (payload) => ipcRenderer.invoke('folio:export-file', payload),

  /** Open-dialog import -> {ok, canceled?, path?, content?} */
  importFile: () => ipcRenderer.invoke('folio:import-file'),

  /** Current app version -> {version, baseVersion} */
  getVersion: () => ipcRenderer.invoke('folio:get-version'),

  /** Pick a small update zip, apply + relaunch -> {ok, version?, message?, error?, canceled?} */
  importUpdate: () => ipcRenderer.invoke('folio:import-update'),

  /** Check a manifest JSON URL {version,url,notes} -> {ok, hasUpdate, ...} */
  checkUpdate: (url) => ipcRenderer.invoke('folio:check-update', url),

  /** Download update zip from URL, apply + relaunch */
  downloadUpdate: (url) => ipcRenderer.invoke('folio:download-update', url),
});

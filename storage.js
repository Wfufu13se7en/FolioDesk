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
/* Persistence: prefer built-in node:sqlite (Electron/Node >=22.5), fall back
   to an atomic JSON file. State is one document stored whole. */
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');

function createStore(dir) {
  const jsonFile = path.join(dir, 'foliodesk-data.json');
  const dbFile = path.join(dir, 'foliodesk.db');
  let db = null;
  let backend = 'json';
  try {
    const { DatabaseSync } = require('node:sqlite');
    fs.mkdirSync(dir, { recursive: true });
    db = new DatabaseSync(dbFile);
    db.exec('CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
    backend = 'sqlite';
  } catch (e) {
    db = null; backend = 'json';
  }

  async function loadJson() {
    let raw;
    try { raw = await fsp.readFile(jsonFile, 'utf8'); }
    catch (e) { if (e && e.code === 'ENOENT') return null; throw e; }
    if (!raw.trim()) return null;
    try { return JSON.parse(raw); }
    catch (e) {
      const backup = jsonFile + '.corrupt-' + Date.now();
      await fsp.rename(jsonFile, backup).catch(() => {});
      console.error('FolioDesk: corrupt data moved to ' + backup);
      return null;
    }
  }

  let queue = Promise.resolve();
  function save(state) {
    const run = queue.then(() => writeNow(state));
    queue = run.catch(() => {});
    return run;
  }
  async function writeNow(state) {
    if (!state || typeof state !== 'object') throw new TypeError('state must be an object');
    const content = JSON.stringify(state);
    if (db) {
      db.prepare('INSERT INTO kv(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value')
        .run('state', content);
      return { ok: true, backend, savedAt: new Date().toISOString() };
    }
    await fsp.mkdir(dir, { recursive: true });
    const tmp = path.join(dir, '.foliodesk-data.json.tmp-' + process.pid + '-' + Date.now());
    let handle = null;
    try {
      handle = await fsp.open(tmp, 'w');
      await handle.writeFile(content, 'utf8');
      await handle.sync();
      await handle.close(); handle = null;
      await fsp.rename(tmp, jsonFile);
    } catch (e) {
      if (handle) await handle.close().catch(() => {});
      await fsp.unlink(tmp).catch(() => {});
      throw e;
    }
    return { ok: true, backend, savedAt: new Date().toISOString() };
  }

  async function load() {
    if (db) {
      const row = db.prepare('SELECT value FROM kv WHERE key=?').get('state');
      if (row && row.value) {
        try { return JSON.parse(row.value); } catch (e) { /* fall through */ }
      }
      // migrate legacy JSON if present
      const legacy = await loadJson().catch(() => null);
      if (legacy) { await writeNow(legacy); return legacy; }
      return null;
    }
    return loadJson();
  }

  return { load, save, backend: () => backend, dir, jsonFile, dbFile };
}
module.exports = { createStore };

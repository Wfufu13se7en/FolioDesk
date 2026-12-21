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
/* FolioDesk in-app updater (no dependencies).
   Update package: zip with manifest.json {version, notes} and
   files/renderer/** entries. Applied files live in
   <userData>/updates/current/renderer/** and main.js loads the renderer
   from there when present (the packaged app.asar is read-only).
   Backups of replaced files go to <userData>/update-backup/<stamp>/.
   Any failure rolls back to the previous overlay state. */
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const zlib = require('node:zlib');

const ALLOWED_EXT = new Set(['.js', '.css', '.html', '.png', '.jpg', '.jpeg', '.svg', '.json', '.webp']);
const MAX_ZIP_BYTES = 30 * 1024 * 1024;
const MAX_FILE_BYTES = 15 * 1024 * 1024;

function parseVersion(v) {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(v || '').trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}
function compareVersion(a, b) {
  const pa = parseVersion(a), pb = parseVersion(b);
  if (!pa || !pb) return null;
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] > pb[i] ? 1 : -1;
  return 0;
}

/* ---------- minimal ZIP reader (store + deflate) ---------- */
function readZip(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 22) throw new Error('更新包不是有效的 zip 文件');
  // find End Of Central Directory
  let eocd = -1;
  const minPos = Math.max(0, buffer.length - 22 - 65536);
  for (let i = buffer.length - 22; i >= minPos; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('更新包不是有效的 zip 文件（找不到目录）');
  const count = buffer.readUInt16LE(eocd + 10);
  let off = buffer.readUInt32LE(eocd + 16);
  const entries = [];
  for (let n = 0; n < count; n++) {
    if (buffer.readUInt32LE(off) !== 0x02014b50) throw new Error('更新包目录损坏');
    const method = buffer.readUInt16LE(off + 10);
    const compSize = buffer.readUInt32LE(off + 20);
    const rawSize = buffer.readUInt32LE(off + 24);
    const nameLen = buffer.readUInt16LE(off + 28);
    const extraLen = buffer.readUInt16LE(off + 30);
    const commentLen = buffer.readUInt16LE(off + 32);
    const localOff = buffer.readUInt32LE(off + 42);
    const name = buffer.toString('utf8', off + 46, off + 46 + nameLen);
    entries.push({ name, method, compSize, rawSize, localOff });
    off += 46 + nameLen + extraLen + commentLen;
  }
  for (const e of entries) {
    if (e.name.endsWith('/')) { e.data = Buffer.alloc(0); continue; }
    if (buffer.readUInt32LE(e.localOff) !== 0x04034b50) throw new Error('更新包文件头损坏：' + e.name);
    const lnLen = buffer.readUInt16LE(e.localOff + 26);
    const leLen = buffer.readUInt16LE(e.localOff + 28);
    const start = e.localOff + 30 + lnLen + leLen;
    const comp = buffer.subarray(start, start + e.compSize);
    if (e.method === 0) e.data = Buffer.from(comp);
    else if (e.method === 8) e.data = zlib.inflateRawSync(comp);
    else throw new Error('更新包使用了不支持的压缩方式：' + e.name);
    if (e.data.length !== e.rawSize) throw new Error('更新包文件大小校验失败：' + e.name);
  }
  return entries;
}

/* ---------- minimal ZIP writer (deflate) ---------- */
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function writeZip(files) { // files: [{name, data:Buffer}]
  const chunks = [];
  const central = [];
  let offset = 0;
  for (const f of files) {
    const nameBuf = Buffer.from(f.name, 'utf8');
    const comp = zlib.deflateRawSync(f.data, { level: 9 });
    const crc = crc32(f.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(f.data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    chunks.push(local, nameBuf, comp);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(20, 4);
    cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(0x0800, 8);
    cen.writeUInt16LE(8, 10);
    cen.writeUInt32LE(crc, 16);
    cen.writeUInt32LE(comp.length, 20);
    cen.writeUInt32LE(f.data.length, 24);
    cen.writeUInt16LE(nameBuf.length, 28);
    cen.writeUInt32LE(offset, 42);
    central.push(cen, nameBuf);
    offset += local.length + nameBuf.length + comp.length;
  }
  const centralBuf = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...chunks, centralBuf, eocd]);
}

/* ---------- validation ---------- */
function validatePackage(buffer, currentVersion) {
  if (buffer.length > MAX_ZIP_BYTES) throw new Error('更新包过大（超过 30MB），已拒绝');
  const entries = readZip(buffer).filter(e => !e.name.endsWith('/'));
  const manifestEntry = entries.find(e => e.name === 'manifest.json');
  if (!manifestEntry) throw new Error('更新包缺少 manifest.json，不是 FolioDesk 更新包');
  let manifest;
  try { manifest = JSON.parse(manifestEntry.data.toString('utf8')); }
  catch { throw new Error('更新包 manifest.json 损坏'); }
  if (!parseVersion(manifest.version)) throw new Error('更新包版本号无效：' + String(manifest.version || '空'));
  const cmp = compareVersion(manifest.version, currentVersion);
  if (cmp === 0) throw new Error('这已经是当前版本 v' + currentVersion + '，不需要重复更新');
  if (cmp < 0) throw new Error('更新包是旧版本 v' + manifest.version + '（当前 v' + currentVersion + '），已拒绝降级');
  const files = [];
  for (const e of entries) {
    if (e.name === 'manifest.json') continue;
    if (!e.name.startsWith('files/')) throw new Error('更新包包含不允许的路径：' + e.name);
    const rel = e.name.slice('files/'.length);
    const norm = path.posix.normalize(rel);
    if (!norm.startsWith('renderer/') || norm.includes('..') || path.posix.isAbsolute(norm)) {
      throw new Error('更新包路径不允许（只能更新 renderer/）：' + e.name);
    }
    if (!ALLOWED_EXT.has(path.posix.extname(norm).toLowerCase())) {
      throw new Error('更新包包含不允许的文件类型：' + e.name);
    }
    if (e.data.length > MAX_FILE_BYTES) throw new Error('更新包单文件过大：' + e.name);
    files.push({ rel: norm, data: e.data });
  }
  if (!files.length) throw new Error('更新包里没有要更新的文件');
  return { manifest, files };
}

/* ---------- apply with backup + rollback ---------- */
async function copyDir(src, dst) {
  await fsp.mkdir(dst, { recursive: true });
  for (const ent of await fsp.readdir(src, { withFileTypes: true })) {
    const s = path.join(src, ent.name), d = path.join(dst, ent.name);
    if (ent.isDirectory()) await copyDir(s, d);
    else if (ent.isFile()) await fsp.copyFile(s, d);
  }
}
async function exists(p) { try { await fsp.access(p); return true; } catch { return false; } }

function overlayDir(userData) { return path.join(userData, 'updates', 'current'); }
function readOverlayVersion(userData) {
  try {
    const raw = fs.readFileSync(path.join(overlayDir(userData), 'version.json'), 'utf8');
    const v = JSON.parse(raw);
    return parseVersion(v.version) ? v.version : null;
  } catch { return null; }
}
function effectiveVersion(userData, baseVersion) {
  const ov = readOverlayVersion(userData);
  if (ov && compareVersion(ov, baseVersion) > 0) return ov;
  return baseVersion;
}
function rendererDir(userData, appRoot, baseVersion) {
  const ov = path.join(overlayDir(userData), 'renderer', 'index.html');
  const ovVersion = readOverlayVersion(userData);
  // A newer full-package base wins over an older small-update overlay.
  if (fs.existsSync(ov) && ovVersion && (!baseVersion || compareVersion(ovVersion, baseVersion) > 0)) {
    return path.join(overlayDir(userData), 'renderer');
  }
  return path.join(appRoot, 'renderer');
}

async function applyUpdate(buffer, { userData, appRoot, currentVersion }) {
  const { manifest, files } = validatePackage(buffer, currentVersion);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = path.join(userData, 'update-backup', stamp);
  const staging = path.join(userData, 'updates', 'staging-' + stamp);
  const current = overlayDir(userData);
  const previous = path.join(userData, 'updates', 'previous-' + stamp);
  let movedCurrent = false;
  try {
    // stage: start from existing overlay (merge), else from bundled renderer
    await fsp.mkdir(staging, { recursive: true });
    if (await exists(path.join(current, 'renderer'))) {
      await copyDir(path.join(current, 'renderer'), path.join(staging, 'renderer'));
    } else {
      await copyDir(path.join(appRoot, 'renderer'), path.join(staging, 'renderer'));
    }
    // backup files being replaced (from overlay or bundled)
    for (const f of files) {
      const cur = path.join(current, f.rel);
      const bundled = path.join(appRoot, f.rel);
      const src = (await exists(cur)) ? cur : bundled;
      if (await exists(src)) {
        const dst = path.join(backupDir, f.rel);
        await fsp.mkdir(path.dirname(dst), { recursive: true });
        await fsp.copyFile(src, dst);
      }
    }
    // write new files into staging
    for (const f of files) {
      const dst = path.join(staging, f.rel);
      await fsp.mkdir(path.dirname(dst), { recursive: true });
      await fsp.writeFile(dst, f.data);
    }
    await fsp.writeFile(path.join(staging, 'version.json'),
      JSON.stringify({ version: manifest.version, notes: manifest.notes || '', appliedAt: new Date().toISOString() }, null, 2));
    // sanity: staged renderer must have entry files
    for (const must of ['renderer/index.html', 'renderer/app.js']) {
      if (!(await exists(path.join(staging, must)))) throw new Error('更新后缺少 ' + must + '，已回滚');
    }
    // swap staging -> current
    if (await exists(current)) { await fsp.rename(current, previous); movedCurrent = true; }
    await fsp.rename(staging, current);
    if (movedCurrent) await fsp.rm(previous, { recursive: true, force: true });
    return { ok: true, version: manifest.version, notes: manifest.notes || '', files: files.map(f => f.rel), backupDir };
  } catch (err) {
    // rollback: restore previous overlay, drop staging
    try {
      await fsp.rm(staging, { recursive: true, force: true });
      if (movedCurrent && (await exists(previous))) {
        await fsp.rm(current, { recursive: true, force: true });
        await fsp.rename(previous, current);
      }
    } catch { /* best effort */ }
    throw err;
  }
}

module.exports = {
  parseVersion, compareVersion, readZip, writeZip, validatePackage,
  applyUpdate, overlayDir, readOverlayVersion, effectiveVersion, rendererDir
};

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
/* 生成 FolioDesk 小更新包：node make-update.js <版本号> <更新说明> [输出路径]
   只打包 renderer/ + manifest.json，产出 ~/workspace/your_files/FolioDesk-update-vX.Y.Z.zip */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { writeZip, parseVersion } = require('./updater');

const version = process.argv[2];
const notes = process.argv[3] || '';
if (!parseVersion(version)) {
  console.error('用法: node make-update.js <版本号 如 1.2.0> <更新说明> [输出路径]');
  process.exit(1);
}
const root = __dirname;
const rendererDir = path.join(root, 'renderer');
const files = [{ name: 'manifest.json', data: Buffer.from(JSON.stringify({ version, notes, app: 'FolioDesk' }, null, 2)) }];
let rawTotal = 0;
for (const name of fs.readdirSync(rendererDir).sort()) {
  const p = path.join(rendererDir, name);
  if (!fs.statSync(p).isFile()) continue;
  const data = fs.readFileSync(p);
  rawTotal += data.length;
  files.push({ name: 'files/renderer/' + name, data });
}
const zip = writeZip(files);
const out = process.argv[4] || path.join(os.homedir(), 'workspace', 'your_files', 'FolioDesk-update-v' + version + '.zip');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, zip);
console.log('更新包: ' + out);
console.log('版本: v' + version + '  文件: ' + (files.length - 1) + ' 个  原始: ' + (rawTotal / 1024).toFixed(1) + ' KB  zip: ' + (zip.length / 1024).toFixed(1) + ' KB');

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

/* FolioDesk exam xlsx parser — no external dependencies.
   Browser: window.parseExamXlsx(arrayBuffer)
   Node:    const { parseExamXlsx } = require('./exam-parser.js') */
(function (global) {
  'use strict';

  function decodeEntities(s) {
    return String(s == null ? '' : s)
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'").replace(/&#x([0-9a-fA-F]+);/g, function (_, h) { return String.fromCodePoint(parseInt(h, 16)); })
      .replace(/&#(\d+);/g, function (_, d) { return String.fromCodePoint(parseInt(d, 10)); })
      .replace(/&amp;/g, '&');
  }
  function textOfT(xml) {
    var out = [], m, re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g;
    while ((m = re.exec(xml)) !== null) out.push(decodeEntities(m[1]));
    return out.join('');
  }

  async function inflateRaw(bytes) {
    if (typeof DecompressionStream !== 'undefined') {
      var ds = new DecompressionStream('deflate-raw');
      var stream = new Blob([bytes]).stream().pipeThrough(ds);
      var buf = await new Response(stream).arrayBuffer();
      return new Uint8Array(buf);
    }
    if (typeof require === 'function') {
      var zlib = require('zlib');
      return new Uint8Array(zlib.inflateRawSync(Buffer.from(bytes)));
    }
    throw new Error('当前环境不支持 deflate 解压');
  }

  function readZipEntries(u8) {
    var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    var eocd = -1;
    var start = Math.max(0, u8.length - 65557);
    for (var i = u8.length - 22; i >= start; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('不是有效的 xlsx（zip）文件');
    var count = dv.getUint16(eocd + 10, true);
    var cdOffset = dv.getUint32(eocd + 16, true);
    var entries = {}, order = [];
    var p = cdOffset;
    var decoder = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8') : null;
    for (var n = 0; n < count; n++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      var method = dv.getUint16(p + 10, true);
      var compSize = dv.getUint32(p + 20, true);
      var nameLen = dv.getUint16(p + 28, true);
      var extraLen = dv.getUint16(p + 30, true);
      var commentLen = dv.getUint16(p + 32, true);
      var localOffset = dv.getUint32(p + 42, true);
      var nameBytes = u8.subarray(p + 46, p + 46 + nameLen);
      var name = decoder ? decoder.decode(nameBytes)
        : Buffer.from(nameBytes).toString('utf-8');
      entries[name] = { method: method, compSize: compSize, localOffset: localOffset };
      order.push(name);
      p += 46 + nameLen + extraLen + commentLen;
    }
    return { entries: entries, order: order };
  }

  async function extractText(u8, entry) {
    var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    var p = entry.localOffset;
    if (dv.getUint32(p, true) !== 0x04034b50) throw new Error('zip 本地文件头损坏');
    var nameLen = dv.getUint16(p + 26, true);
    var extraLen = dv.getUint16(p + 28, true);
    var dataStart = p + 30 + nameLen + extraLen;
    var comp = u8.subarray(dataStart, dataStart + entry.compSize);
    var raw;
    if (entry.method === 0) raw = comp;
    else if (entry.method === 8) raw = await inflateRaw(comp);
    else throw new Error('不支持的 zip 压缩方式: ' + entry.method);
    if (typeof TextDecoder !== 'undefined') return new TextDecoder('utf-8').decode(raw);
    return Buffer.from(raw).toString('utf-8');
  }

  function colIndex(ref) {
    var m = /^([A-Z]+)/.exec(ref || '');
    if (!m) return -1;
    var idx = 0;
    for (var i = 0; i < m[1].length; i++) idx = idx * 26 + (m[1].charCodeAt(i) - 64);
    return idx - 1;
  }

  function parseSharedStrings(xml) {
    var list = [], m, re = /<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g;
    while ((m = re.exec(xml)) !== null) list.push(textOfT(m[1]));
    return list;
  }

  function parseSheet(xml, shared) {
    var rows = [], rowM, rowRe = /<row(?:\s[^>]*)?>([\s\S]*?)<\/row>/g;
    while ((rowM = rowRe.exec(xml)) !== null) {
      var cells = [], cellM;
      var cellRe = /<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
      var autoCol = 0;
      while ((cellM = cellRe.exec(rowM[1])) !== null) {
        var attrs = cellM[1] || '', inner = cellM[2] || '';
        var refM = /\br="([A-Z]+\d+)"/.exec(attrs);
        var typeM = /\bt="([^"]+)"/.exec(attrs);
        var idx = refM ? colIndex(refM[1]) : autoCol;
        if (idx < 0) idx = autoCol;
        autoCol = idx + 1;
        var value = '';
        var type = typeM ? typeM[1] : '';
        if (type === 'inlineStr') {
          value = textOfT(inner);
        } else {
          var vM = /<v>([\s\S]*?)<\/v>/.exec(inner);
          if (vM) {
            value = decodeEntities(vM[1]);
            if (type === 's') value = shared[parseInt(value, 10)] || '';
          } else if (type === 'str') {
            value = textOfT(inner);
          }
        }
        cells[idx] = String(value).trim();
      }
      for (var i = 0; i < cells.length; i++) if (cells[i] == null) cells[i] = '';
      if (cells.some(function (c) { return c !== ''; })) rows.push(cells);
    }
    return rows;
  }

  var HEADER_MAP = [
    ['courseName', ['课程名称', '课程名', '课程']],
    ['time', ['考试时间', '时间']],
    ['location', ['考试地点', '地点']],
    ['campus', ['考试校区', '校区']],
    ['examName', ['考试名称']],
    ['method', ['考试方式', '方式']],
    ['venue', ['场地简称', '场地']]
  ];

  function mapHeader(headerRow) {
    var map = {};
    headerRow.forEach(function (cell, idx) {
      var name = String(cell || '').replace(/\s+/g, '');
      HEADER_MAP.forEach(function (pair) {
        if (map[pair[0]] != null) return;
        if (pair[1].some(function (alias) { return name === alias || name.indexOf(alias) >= 0; })) map[pair[0]] = idx;
      });
    });
    return map;
  }

  function pad2(n) { return String(n).padStart(2, '0'); }

  function parseExamTime(raw) {
    var s = String(raw || '').replace(/（/g, '(').replace(/）/g, ')').replace(/\s+/g, ' ').trim();
    var date = '', startTime = '', endTime = '';
    var dm = /(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s);
    if (dm) date = dm[1] + '-' + pad2(dm[2]) + '-' + pad2(dm[3]);
    var tm = /(\d{1,2}):(\d{2})\s*[-~至]\s*(\d{1,2}):(\d{2})/.exec(s);
    if (tm) {
      startTime = pad2(tm[1]) + ':' + tm[2];
      endTime = pad2(tm[3]) + ':' + tm[4];
    } else {
      var single = /(\d{1,2}):(\d{2})/.exec(s);
      if (single) startTime = pad2(single[1]) + ':' + single[2];
    }
    return { date: date, startTime: startTime, endTime: endTime };
  }

  function semesterFromExamName(examName) {
    var s = String(examName || '');
    var m = /(\d{4})\s*[-—]\s*(\d{4})\s*(春季|秋季|夏季|冬季|春|秋|夏|冬)?/.exec(s);
    if (!m) return '';
    var season = m[3] || '';
    if (season.length === 1) season += '季';
    return m[1] + '-' + m[2] + (season ? ' ' + season + '学期' : ' 学年');
  }

  function rowsToExams(grid) {
    if (!grid.length) return { rows: [], error: '表格为空' };
    var headerIdx = -1, map = null;
    for (var i = 0; i < Math.min(grid.length, 5); i++) {
      var m = mapHeader(grid[i]);
      if (m.courseName != null && m.time != null) { headerIdx = i; map = m; break; }
    }
    if (headerIdx < 0) return { rows: [], error: '未找到表头（需要「课程名称」与「考试时间」列）' };
    var rows = [];
    for (var r = headerIdx + 1; r < grid.length; r++) {
      var cells = grid[r];
      var get = function (key) { return map[key] != null ? String(cells[map[key]] || '').trim() : ''; };
      var courseName = get('courseName');
      if (!courseName) continue;
      var t = parseExamTime(get('time'));
      var examName = get('examName');
      rows.push({
        courseName: courseName,
        date: t.date, startTime: t.startTime, endTime: t.endTime,
        location: get('location'), campus: get('campus'),
        examName: examName, method: get('method'), venue: get('venue'),
        semesterName: semesterFromExamName(examName)
      });
    }
    return { rows: rows, error: rows.length ? null : '表头下没有考试行' };
  }

  async function parseExamXlsx(arrayBuffer) {
    try {
      var u8 = arrayBuffer instanceof Uint8Array ? arrayBuffer : new Uint8Array(arrayBuffer);
      var zip = readZipEntries(u8);
      var shared = [];
      if (zip.entries['xl/sharedStrings.xml']) {
        shared = parseSharedStrings(await extractText(u8, zip.entries['xl/sharedStrings.xml']));
      }
      var sheetName = null;
      if (zip.entries['xl/worksheets/sheet1.xml']) sheetName = 'xl/worksheets/sheet1.xml';
      if (!sheetName && zip.entries['xl/workbook.xml'] && zip.entries['xl/_rels/workbook.xml.rels']) {
        var wb = await extractText(u8, zip.entries['xl/workbook.xml']);
        var rels = await extractText(u8, zip.entries['xl/_rels/workbook.xml.rels']);
        var sheetM = /<sheet[^>]*r:id="([^"]+)"/.exec(wb);
        if (sheetM) {
          var relRe = /<Relationship[^>]*>/g, relM;
          while ((relM = relRe.exec(rels)) !== null) {
            var idM = /\bId="([^"]+)"/.exec(relM[0]);
            var targetM = /\bTarget="([^"]+)"/.exec(relM[0]);
            if (idM && targetM && idM[1] === sheetM[1]) {
              var target = targetM[1].replace(/^\//, '');
              sheetName = target.indexOf('xl/') === 0 ? target : 'xl/' + target.replace(/^\.\//, '');
              break;
            }
          }
        }
      }
      if (!sheetName) {
        var sheets = zip.order.filter(function (n) { return /^xl\/worksheets\/[^/]+\.xml$/.test(n); }).sort();
        sheetName = sheets[0] || null;
      }
      if (!sheetName || !zip.entries[sheetName]) return { rows: [], error: 'xlsx 中未找到工作表' };
      var sheetXml = await extractText(u8, zip.entries[sheetName]);
      return rowsToExams(parseSheet(sheetXml, shared));
    } catch (e) {
      return { rows: [], error: 'xlsx 解析失败：' + (e && e.message ? e.message : String(e)) };
    }
  }

  global.parseExamXlsx = parseExamXlsx;
  global.__examParserInternals = { parseExamTime: parseExamTime, semesterFromExamName: semesterFromExamName, rowsToExams: rowsToExams };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { parseExamXlsx: parseExamXlsx, parseExamTime: parseExamTime, semesterFromExamName: semesterFromExamName, rowsToExams: rowsToExams };
  }
})(typeof window !== 'undefined' ? window : globalThis);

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

/*
 * pdf-parser.js — 课表 PDF 内置识别（浏览器 + Node 双兼容，无外部依赖）
 *
 * 接口：
 *   window.parseTimetablePdf(arrayBuffer)
 *     -> Promise<{ semesterName, rows, textCount, error }>
 *   rows: [{ weekday(1=周一..7=周日), periods:"1-2", course, weeks, classroom, teacher }]
 *   Node 下 module.exports = { parseTimetablePdf }
 *
 * 原理（不依赖 pdf.js 等外部库）：
 *   1. 按对象头里的 /Length 精确截取 stream 字节（处理尾字节），FlateDecode 解压：
 *      Node 用 zlib.inflateSync；浏览器用 DecompressionStream('deflate')，
 *      失败再试 'deflate-raw' / zlib 兜底（Electron 等有 require 的环境）。
 *   2. 解析内容流的文本绘制操作符：Tj / TJ / ' / " 显示文本，
 *      Tm / Td / TD / T* 给坐标，Tf 给字号。
 *   3. 中文解码：优先 ToUnicode CMap（beginbfchar / beginbfrange）；
 *      无 CMap 时按字体 /Encoding 判断，UniGB-UCS2-H / Identity-H 等
 *      2 字节编码直接把码值当 Unicode；简单字体走 1 字节 / GB18030。
 *   4. 版面推断：表头「星期一..星期日」的 x 位置定星期列（相邻表头中点为列界），
 *      列内按 y 从上到下把文本行分组成课程块（字号变大 / 行距跳变 = 新课），
 *      块内拆课程名、节次（(1-2节) 优先，缺失时用左侧节次数字的 y 推断）、
 *      周次（1-16周 / 2-8周双周 / 2,6,10,14周 等）、教室、教师。
 *   5. 学号等长数字串一律过滤，不出现在结果里。
 */
(function (global) {
  'use strict';

  /* ---------------- 字节工具 ---------------- */

  function toUint8(input) {
    if (!input) return new Uint8Array(0);
    if (input instanceof Uint8Array) return input;
    if (input instanceof ArrayBuffer) return new Uint8Array(input);
    // cross-realm ArrayBuffer (e.g. from another frame/worker)
    if (typeof input === 'object' && typeof input.byteLength === 'number' &&
        Object.prototype.toString.call(input) === '[object ArrayBuffer]') {
      return new Uint8Array(input);
    }
    if (typeof ArrayBuffer !== 'undefined' && ArrayBuffer.isView && ArrayBuffer.isView(input)) {
      return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    }
    if (Array.isArray(input)) return Uint8Array.from(input);
    return new Uint8Array(0);
  }

  // 字节 -> latin1 字符串（charCode 即字节值），便于用正则扫 PDF 结构
  function bytesToLatin1(bytes) {
    var out = '';
    var CHUNK = 8192;
    for (var i = 0; i < bytes.length; i += CHUNK) {
      out += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
    }
    return out;
  }

  function latin1ToBytes(str) {
    var out = new Uint8Array(str.length);
    for (var i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
    return out;
  }

  /* ---------------- FlateDecode 解压 ---------------- */

  function nodeZlib() {
    try {
      if (typeof require === 'function' && typeof module !== 'undefined' && module.exports) {
        return require('zlib');
      }
    } catch (e) { /* 浏览器环境没有 require，忽略 */ }
    return null;
  }

  function inflateWithZlib(zlib, bytes) {
    // /Length 偶尔多算尾部换行，逐个变体试：原样、去尾换行、去最后一字节
    var variants = [bytes];
    var end = bytes.length;
    while (end > 0 && (bytes[end - 1] === 0x0a || bytes[end - 1] === 0x0d)) end--;
    if (end !== bytes.length) variants.push(bytes.subarray(0, end));
    if (bytes.length > 1) variants.push(bytes.subarray(0, bytes.length - 1));
    var lastErr = null;
    for (var i = 0; i < variants.length; i++) {
      try { return new Uint8Array(zlib.inflateSync(Buffer.from(variants[i]))); }
      catch (e) { lastErr = e; }
      try { return new Uint8Array(zlib.inflateRawSync(Buffer.from(variants[i]))); }
      catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('zlib 解压失败');
  }

  function inflateWithDecompressionStream(bytes) {
    // 'deflate' = zlib 格式（RFC1950，PDF FlateDecode 即此格式）；'deflate-raw' 兜底
    var formats = ['deflate', 'deflate-raw'];
    var variants = [bytes];
    var end = bytes.length;
    while (end > 0 && (bytes[end - 1] === 0x0a || bytes[end - 1] === 0x0d)) end--;
    if (end !== bytes.length) variants.push(bytes.subarray(0, end));

    function attempt(fmt, data) {
      var ds = new DecompressionStream(fmt);
      var stream = new Blob([data]).stream().pipeThrough(ds);
      if (typeof Response !== 'undefined') {
        return new Response(stream).arrayBuffer().then(function (buf) {
          return new Uint8Array(buf);
        });
      }
      var reader = stream.getReader();
      var chunks = [];
      var total = 0;
      function pump() {
        return reader.read().then(function (r) {
          if (r.done) {
            var out = new Uint8Array(total);
            var off = 0;
            chunks.forEach(function (c) { out.set(c, off); off += c.length; });
            return out;
          }
          chunks.push(r.value);
          total += r.value.length;
          return pump();
        });
      }
      return pump();
    }

    var chain = Promise.reject(new Error('init'));
    formats.forEach(function (fmt) {
      variants.forEach(function (data) {
        chain = chain.catch(function () { return attempt(fmt, data); });
      });
    });
    return chain;
  }

  function inflate(bytes) {
    var zlib = nodeZlib();
    if (zlib) {
      // Node 路径
      try { return Promise.resolve(inflateWithZlib(zlib, bytes)); }
      catch (e) { return Promise.reject(e); }
    }
    if (typeof DecompressionStream !== 'undefined' && typeof Blob !== 'undefined') {
      // 浏览器路径；失败后若有 require 再用 zlib 兜底
      return inflateWithDecompressionStream(bytes).catch(function (err) {
        var z = null;
        try { if (typeof require === 'function') z = require('zlib'); } catch (e) { /* ignore */ }
        if (z) return inflateWithZlib(z, bytes);
        throw err;
      });
    }
    return Promise.reject(new Error('当前环境不支持 FlateDecode 解压（无 DecompressionStream 也无 zlib）'));
  }

  /* ---------------- PDF 对象 / stream 提取 ---------------- */

  // 扫出所有 stream：按 /Length 精确截流，/Length 为间接引用时回查对象值，
  // 没有 /Length 时退到 endstream 定位。返回 { streams, masked }
  // masked 是把 stream 数据区抹成空格的全文，避免压缩字节里的假 "obj" 干扰结构解析。
  function extractStreams(bytes, text) {
    var streams = [];
    var masked = text.split('');
    var re = /stream(\r\n|\n|\r)/g;
    var m;
    while ((m = re.exec(text)) !== null) {
      var kwStart = m.index;
      // 'endstream' 里的 stream 跳过
      if (kwStart >= 3 && text.slice(kwStart - 3, kwStart) === 'end') continue;
      // 已落在先前截取的 stream 数据区内，跳过（压缩数据里的假关键字）
      var inside = streams.some(function (s) { return kwStart >= s.dataStart && kwStart < s.dataEnd; });
      if (inside) continue;

      var dataStart = kwStart + m[0].length;
      // 对象头：stream 之前最近的 "N G obj" 到 stream 之间的字典文本
      var headStart = Math.max(0, kwStart - 4096);
      var head = text.slice(headStart, kwStart);
      var objMatch = null;
      var objRe = /(\d+)\s+(\d+)\s+obj\b/g;
      var om;
      while ((om = objRe.exec(head)) !== null) objMatch = om;
      if (!objMatch || head.indexOf('<<', objMatch.index) === -1) continue;
      var dict = head.slice(objMatch.index);
      var objNum = parseInt(objMatch[1], 10);

      var length = null;
      var lenRef = /\/Length\s+(\d+)\s+\d+\s+R/.exec(dict);
      var lenDirect = /\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(dict);
      if (lenRef) {
        var refRe = new RegExp('(?:^|[^0-9])' + lenRef[1] + '\\s+\\d+\\s+obj\\s*(\\d+)');
        var refMatch = refRe.exec(text);
        if (refMatch) length = parseInt(refMatch[1], 10);
      } else if (lenDirect) {
        length = parseInt(lenDirect[1], 10);
      }

      var dataEnd;
      if (length !== null && dataStart + length <= bytes.length) {
        dataEnd = dataStart + length;
      } else {
        var endIdx = text.indexOf('endstream', dataStart);
        if (endIdx === -1) continue;
        dataEnd = endIdx;
        while (dataEnd > dataStart && (bytes[dataEnd - 1] === 0x0a || bytes[dataEnd - 1] === 0x0d)) dataEnd--;
      }

      var filterMatch = /\/Filter\s*(?:\[\s*)?\/([A-Za-z0-9]+)/.exec(dict);
      streams.push({
        objNum: objNum,
        dict: dict,
        filter: filterMatch ? filterMatch[1] : null,
        data: bytes.subarray(dataStart, dataEnd),
        dataStart: dataStart,
        dataEnd: dataEnd,
        decoded: null
      });
      for (var i = dataStart; i < dataEnd; i++) masked[i] = ' ';
      re.lastIndex = dataEnd;
    }
    return { streams: streams, masked: masked.join('') };
  }

  function decodeStream(stream) {
    if (!stream.filter) return Promise.resolve(stream.data);
    if (stream.filter === 'FlateDecode' || stream.filter === 'Fl') {
      return inflate(stream.data);
    }
    if (stream.filter === 'ASCIIHexDecode' || stream.filter === 'AHx') {
      var hex = bytesToLatin1(stream.data).replace(/[^0-9A-Fa-f]/g, '');
      if (hex.length % 2) hex += '0';
      var out = new Uint8Array(hex.length / 2);
      for (var i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
      return Promise.resolve(out);
    }
    return Promise.reject(new Error('不支持的 stream 过滤器：' + stream.filter));
  }

  /* ---------------- ToUnicode CMap ---------------- */

  function hexToUnicodeString(hex) {
    hex = hex.replace(/\s+/g, '');
    if (hex.length % 2) hex = '0' + hex;
    var out = '';
    // 目标码通常是 UTF-16BE 单元序列
    for (var i = 0; i + 4 <= hex.length; i += 4) {
      out += String.fromCharCode(parseInt(hex.substr(i, 4), 16));
    }
    if (hex.length % 4 === 2) {
      out += String.fromCharCode(parseInt(hex.slice(-2), 16));
    }
    return out;
  }

  // 返回 { map: {码值: 字符串}, codeBytes: 码字节数 }
  function parseCMap(text) {
    var map = {};
    var codeBytes = 2;
    var m;
    var bfcharRe = /beginbfchar([\s\S]*?)endbfchar/g;
    while ((m = bfcharRe.exec(text)) !== null) {
      var pairRe = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g;
      var p;
      while ((p = pairRe.exec(m[1])) !== null) {
        codeBytes = Math.max(codeBytes, Math.ceil(p[1].length / 2));
        map[parseInt(p[1], 16)] = hexToUnicodeString(p[2]);
      }
    }
    var bfrangeRe = /beginbfrange([\s\S]*?)endbfrange/g;
    while ((m = bfrangeRe.exec(text)) !== null) {
      var lines = m[1].split(/\r?\n/);
      lines.forEach(function (line) {
        var rangeArr = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*\[([^\]]*)\]/.exec(line);
        if (rangeArr) {
          var start = parseInt(rangeArr[1], 16);
          codeBytes = Math.max(codeBytes, Math.ceil(rangeArr[1].length / 2));
          var dsts = rangeArr[3].match(/<([0-9A-Fa-f]+)>/g) || [];
          dsts.forEach(function (d, idx) {
            map[start + idx] = hexToUnicodeString(d.replace(/[<>]/g, ''));
          });
          return;
        }
        var range = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/.exec(line);
        if (range) {
          var lo = parseInt(range[1], 16);
          var hi = parseInt(range[2], 16);
          codeBytes = Math.max(codeBytes, Math.ceil(range[1].length / 2));
          var dstBase = range[3];
          // 目标码末尾单元递增
          var prefix = dstBase.slice(0, -4);
          var lastUnit = parseInt(dstBase.slice(-4), 16);
          for (var code = lo; code <= hi && code - lo < 65536; code++) {
            var unit = (lastUnit + (code - lo)).toString(16);
            while (unit.length < 4) unit = '0' + unit;
            map[code] = hexToUnicodeString(prefix + unit);
          }
        }
      });
    }
    return { map: map, codeBytes: codeBytes };
  }

  /* ---------------- 字体资源映射 ---------------- */

  // 从（抹掉 stream 后的）全文 + 对象流文本里建：资源名 /F1 -> { cmap, encoding, type0 }
  function buildFontMap(structText, cmapByObjNum) {
    // 对象号 -> 对象字典文本
    var objDicts = {};
    var objRe = /(\d+)\s+\d+\s+obj\b([\s\S]*?)(?:endobj|stream\b)/g;
    var m;
    while ((m = objRe.exec(structText)) !== null) {
      if (!objDicts[m[1]]) objDicts[m[1]] = m[2];
    }

    function fontInfo(objNum, depth) {
      var dict = objDicts[objNum] || '';
      var info = { cmap: null, encoding: '', type0: false };
      var enc = /\/Encoding\s*\/([A-Za-z0-9\-]+)/.exec(dict);
      if (enc) info.encoding = enc[1];
      if (/\/Subtype\s*\/Type0/.test(dict)) info.type0 = true;
      var tu = /\/ToUnicode\s+(\d+)\s+\d+\s+R/.exec(dict);
      if (tu && cmapByObjNum[tu[1]]) info.cmap = cmapByObjNum[tu[1]];
      // DescendantFonts 里的 CID 字体可能带 Encoding 信息，递归一层补齐
      if (depth < 2) {
        var desc = /\/DescendantFonts\s*\[\s*(\d+)\s+\d+\s+R/.exec(dict);
        if (desc) {
          var sub = fontInfo(desc[1], depth + 1);
          if (!info.encoding) info.encoding = sub.encoding;
          if (!info.cmap) info.cmap = sub.cmap;
        }
      }
      return info;
    }

    var fonts = {};
    // Resources 字典里的 /F1 1 0 R（也兼容 /TT1、/C0_0 等名字）
    var resRe = /\/([A-Za-z][A-Za-z0-9_\-]*)\s+(\d+)\s+\d+\s+R/g;
    while ((m = resRe.exec(structText)) !== null) {
      var target = objDicts[m[2]] || '';
      if (/\/Type\s*\/Font/.test(target) || /\/Subtype\s*\/(?:Type0|Type1|TrueType|CIDFontType[02])/.test(target)) {
        fonts[m[1]] = fontInfo(m[2], 0);
      }
    }
    return fonts;
  }

  /* ---------------- 文本字节解码 ---------------- */

  function decodeWithCMap(bytes, cmap) {
    var step = cmap.codeBytes || 2;
    var out = '';
    var hits = 0;
    var total = 0;
    for (var i = 0; i + step <= bytes.length; i += step) {
      var code = 0;
      for (var j = 0; j < step; j++) code = code * 256 + bytes[i + j];
      total++;
      if (cmap.map[code] !== undefined) {
        out += cmap.map[code];
        hits++;
      } else if (step === 2 && code < 0x100) {
        out += String.fromCharCode(code);
      }
    }
    return { text: out, hitRate: total ? hits / total : 0 };
  }

  function decodeTwoByte(bytes) {
    var out = '';
    for (var i = 0; i + 1 < bytes.length; i += 2) {
      out += String.fromCharCode(bytes[i] * 256 + bytes[i + 1]);
    }
    if (bytes.length % 2 === 1) out += String.fromCharCode(bytes[bytes.length - 1]);
    return out;
  }

  function looksLikeText(str) {
    if (!str) return 0;
    var good = 0;
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if ((c >= 0x20 && c <= 0x7e) || (c >= 0x3000 && c <= 0x9fff) ||
          (c >= 0xff00 && c <= 0xffef) || c === 0x2014 || c === 0x00b7) good++;
    }
    return good / str.length;
  }

  function decodeTextBytes(bytes, font) {
    if (!bytes || bytes.length === 0) return '';
    font = font || {};
    if (font.cmap) {
      var r = decodeWithCMap(bytes, font.cmap);
      if (r.hitRate > 0.5 || r.text) return r.text;
    }
    var enc = font.encoding || '';
    // UniGB-UCS2-H / UniGB-UTF16-H / Identity-H / Type0：2 字节码即 Unicode 码值
    if (/UCS2|UTF16|Identity/i.test(enc) || font.type0) {
      return decodeTwoByte(bytes);
    }
    // 无字体信息时启发式：2 字节解码像正常文本就用它
    if (bytes.length >= 2 && bytes.length % 2 === 0) {
      var two = decodeTwoByte(bytes);
      if (looksLikeText(two) > 0.85) return two;
    }
    // 简单字体：含高字节时尝试 GB18030（中文简单字体常见），否则 latin1
    var hasHigh = false;
    for (var i = 0; i < bytes.length; i++) if (bytes[i] >= 0x80) { hasHigh = true; break; }
    if (hasHigh && typeof TextDecoder !== 'undefined') {
      try {
        var gb = new TextDecoder('gb18030').decode(bytes);
        if (looksLikeText(gb) > 0.7) return gb;
      } catch (e) { /* 不支持该编码则落回 latin1 */ }
    }
    return bytesToLatin1(bytes);
  }

  /* ---------------- 内容流解析 ---------------- */

  // 把内容流字节切成 token：{type:'string',bytes} {type:'array',items}
  // {type:'number'|'name'|'op', value}
  function tokenizeContent(bytes) {
    var s = bytesToLatin1(bytes);
    var tokens = [];
    var i = 0;
    var n = s.length;

    function parseLiteral(start) {
      // start 指向 '('，处理转义与嵌套括号
      var out = [];
      var depth = 1;
      var j = start + 1;
      while (j < n) {
        var c = s.charCodeAt(j);
        if (c === 0x5c) { // 反斜杠转义
          var next = s[j + 1];
          if (next === 'n') { out.push(10); j += 2; }
          else if (next === 'r') { out.push(13); j += 2; }
          else if (next === 't') { out.push(9); j += 2; }
          else if (next === 'b') { out.push(8); j += 2; }
          else if (next === 'f') { out.push(12); j += 2; }
          else if (next === '(' || next === ')' || next === '\\') {
            out.push(next.charCodeAt(0)); j += 2;
          } else if (next >= '0' && next <= '7') {
            var oct = '';
            var k = j + 1;
            while (k < n && oct.length < 3 && s[k] >= '0' && s[k] <= '7') oct += s[k++];
            out.push(parseInt(oct, 8) & 0xff);
            j = k;
          } else if (next === '\r' || next === '\n') {
            j += 2;
            if (next === '\r' && s[j] === '\n') j++;
          } else if (next !== undefined) {
            out.push(next.charCodeAt(0) & 0xff); j += 2;
          } else {
            j++;
          }
        } else if (c === 0x28) {
          depth++; out.push(c); j++;
        } else if (c === 0x29) {
          depth--;
          if (depth === 0) return { bytes: Uint8Array.from(out), next: j + 1 };
          out.push(c); j++;
        } else {
          out.push(c); j++;
        }
      }
      return { bytes: Uint8Array.from(out), next: j };
    }

    function parseHex(start) {
      var end = s.indexOf('>', start);
      if (end === -1) end = n;
      var hex = s.slice(start + 1, end).replace(/[^0-9A-Fa-f]/g, '');
      if (hex.length % 2) hex += '0';
      var out = new Uint8Array(hex.length / 2);
      for (var k = 0; k < out.length; k++) out[k] = parseInt(hex.substr(k * 2, 2), 16);
      return { bytes: out, next: end + 1 };
    }

    function parseArray(start) {
      var items = [];
      var j = start + 1;
      while (j < n) {
        var ch = s[j];
        if (ch === ']') { j++; break; }
        if (ch === '(') {
          var lit = parseLiteral(j);
          items.push({ type: 'string', bytes: lit.bytes });
          j = lit.next;
        } else if (ch === '<' && s[j + 1] !== '<') {
          var hx = parseHex(j);
          items.push({ type: 'string', bytes: hx.bytes });
          j = hx.next;
        } else if (/[\s]/.test(ch)) {
          j++;
        } else {
          var numMatch = /^[+-]?(?:\d+\.?\d*|\.\d+)/.exec(s.slice(j, j + 32));
          if (numMatch) {
            items.push({ type: 'number', value: parseFloat(numMatch[0]) });
            j += numMatch[0].length;
          } else {
            j++; // 跳过无法识别的字符，避免死循环
          }
        }
      }
      return { items: items, next: j };
    }

    while (i < n) {
      var ch = s[i];
      if (ch === '%') { // 注释到行尾
        while (i < n && s[i] !== '\n' && s[i] !== '\r') i++;
      } else if (/\s/.test(ch)) {
        i++;
      } else if (ch === '(') {
        var lit2 = parseLiteral(i);
        tokens.push({ type: 'string', bytes: lit2.bytes });
        i = lit2.next;
      } else if (ch === '<' && s[i + 1] === '<') {
        tokens.push({ type: 'op', value: '<<' });
        i += 2;
      } else if (ch === '>' && s[i + 1] === '>') {
        tokens.push({ type: 'op', value: '>>' });
        i += 2;
      } else if (ch === '<') {
        var hx2 = parseHex(i);
        tokens.push({ type: 'string', bytes: hx2.bytes });
        i = hx2.next;
      } else if (ch === '[') {
        var arr = parseArray(i);
        tokens.push({ type: 'array', items: arr.items });
        i = arr.next;
      } else if (ch === '/') {
        var nameMatch = /^\/([^\s\/\[\]<>()%]+)/.exec(s.slice(i, i + 64));
        tokens.push({ type: 'name', value: nameMatch ? nameMatch[1] : '' });
        i += nameMatch ? nameMatch[0].length : 1;
      } else if (ch === "'" || ch === '"') {
        tokens.push({ type: 'op', value: ch });
        i++;
      } else {
        var wordMatch = /^[^\s\/\[\]<>()%]+/.exec(s.slice(i, i + 64));
        if (!wordMatch) { i++; continue; }
        var word = wordMatch[0];
        if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(word)) {
          tokens.push({ type: 'number', value: parseFloat(word) });
        } else {
          tokens.push({ type: 'op', value: word });
        }
        i += word.length;
      }
    }
    return tokens;
  }

  // 执行内容流，收集文本段 {x, y, size, text}
  // 注意：不套用 cm 变换——横向课表常带 Rotate/cm，Tm 坐标本身即版面坐标。
  function extractTexts(contentBytes, fonts) {
    var tokens = tokenizeContent(contentBytes);
    var texts = [];
    var stack = [];
    var x = 0, y = 0;          // 当前文本位置
    var lineX = 0, lineY = 0;  // 行首位置（Td/T* 相对它移动）
    var size = 12;
    var leading = 0;
    var font = null;

    function show(bytes) {
      var text = decodeTextBytes(bytes, font);
      texts.push({ x: x, y: y, size: size, text: text });
    }

    tokens.forEach(function (tok) {
      if (tok.type !== 'op') { stack.push(tok); return; }
      var op = tok.value;
      var nums = stack.filter(function (t) { return t.type === 'number'; })
                      .map(function (t) { return t.value; });
      switch (op) {
        case 'BT':
          x = y = lineX = lineY = 0;
          break;
        case 'Tf': {
          var nameTok = stack.filter(function (t) { return t.type === 'name'; })[0];
          if (nameTok && fonts[nameTok.value]) font = fonts[nameTok.value];
          if (nums.length) size = nums[nums.length - 1];
          break;
        }
        case 'Tm':
          if (nums.length >= 6) {
            x = lineX = nums[4];
            y = lineY = nums[5];
          }
          break;
        case 'Td':
        case 'TD':
          if (nums.length >= 2) {
            lineX += nums[0];
            lineY += nums[1];
            x = lineX; y = lineY;
            if (op === 'TD') leading = -nums[1];
          }
          break;
        case 'TL':
          if (nums.length) leading = nums[0];
          break;
        case 'T*':
          lineY -= leading || size * 1.2;
          x = lineX; y = lineY;
          break;
        case 'Tj': {
          var strTok = stack.filter(function (t) { return t.type === 'string'; })[0];
          if (strTok) show(strTok.bytes);
          break;
        }
        case 'TJ': {
          var arrTok = stack.filter(function (t) { return t.type === 'array'; })[0];
          if (arrTok) {
            var parts = [];
            arrTok.items.forEach(function (item) {
              if (item.type === 'string') parts.push(decodeTextBytes(item.bytes, font));
              else if (item.type === 'number' && item.value < -250) parts.push(' ');
            });
            texts.push({ x: x, y: y, size: size, text: parts.join('') });
          }
          break;
        }
        case "'": { // 换行并显示
          lineY -= leading || size * 1.2;
          x = lineX; y = lineY;
          var s1 = stack.filter(function (t) { return t.type === 'string'; })[0];
          if (s1) show(s1.bytes);
          break;
        }
        case '"': { // 设字距、换行并显示
          lineY -= leading || size * 1.2;
          x = lineX; y = lineY;
          var s2 = stack.filter(function (t) { return t.type === 'string'; })[0];
          if (s2) show(s2.bytes);
          break;
        }
        default:
          break;
      }
      stack = [];
    });
    return texts;
  }

  /* ---------------- 版面推断与课程块拆分 ---------------- */

  var WEEKDAY_CHARS = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '日': 7, '天': 7 };

  function cleanText(t) {
    // 去掉学号等长数字串、全角空格统一
    return t.replace(/\d{8,}/g, '').replace(/　/g, ' ').trim();
  }

  function findSemesterName(texts) {
    for (var i = 0; i < texts.length; i++) {
      var t = texts[i].text;
      var m = /(\d{4})\s*-\s*(\d{4})[^\n]{0,6}?([春秋])\s*学期/.exec(t) ||
              /(\d{4})\s*-\s*(\d{4})\s*([春秋])/.exec(t);
      if (m) return m[1] + '-' + m[2] + ' ' + m[3] + '学期';
    }
    for (var j = 0; j < texts.length; j++) {
      var m2 = /(\d{4})\s*-\s*(\d{4})\s*学年\s*第\s*([一二1-2])\s*学期/.exec(texts[j].text);
      if (m2) {
        var term = (m2[3] === '一' || m2[3] === '1') ? '秋' : '春';
        return m2[1] + '-' + m2[2] + ' ' + term + '学期';
      }
    }
    return '';
  }

  function parseWeeks(joined) {
    var m;
    // 列表式：2周,6周,10周,14周 -> 2,6,10,14周
    m = /(\d+\s*周(?:\s*[,，、]\s*\d+\s*周)+)/.exec(joined);
    if (m) {
      var nums = m[1].match(/\d+/g);
      return nums.join(',') + '周';
    }
    // 斜杠列表：2/6/10/14周
    m = /((?:\d+\s*\/)+\d+)\s*周/.exec(joined);
    if (m) return m[1].replace(/\s+/g, '') + '周';
    // 区间 + 单双周：2-8周(双) / 2-8周双周 / 1-16周单周
    m = /(\d+)\s*[-~至]\s*(\d+)\s*周\s*[（(]?\s*([单双])\s*(?:周)?\s*[)）]?/.exec(joined);
    if (m && m[3]) return m[1] + '-' + m[2] + '周' + m[3] + '周';
    // 普通区间：1-16周 / 9-16周
    m = /(\d+)\s*[-~至]\s*(\d+)\s*周/.exec(joined);
    if (m) return m[1] + '-' + m[2] + '周';
    // 单周次：5周
    m = /(\d+)\s*周/.exec(joined);
    if (m) return m[1] + '周';
    return '';
  }

  function parseClassroom(joined) {
    var m = /(?:场地|教室|地点)\s*[:：]\s*([^\s\/]+)/.exec(joined);
    if (m) {
      // 去掉「-多媒体教室」等中文后缀，只留教室本身（1-213 这类数字教室不能截）
      return m[1].replace(/[-—](?=[一-龥]).*$/, '').replace(/多媒体教室?$/, '').trim();
    }
    // 无标签时按教室形态找（如 教学楼301 / 1-103）
    m = /(文[荟博德汇][A-Za-z]?\d{2,4}|\d{1,2}-\d{3})/.exec(joined);
    if (m) return m[1];
    return '';
  }

  function parseTeacher(joined) {
    var m = /教师\s*[:：]\s*([一-龥·]{2,4})/.exec(joined);
    if (m) return m[1].replace(/(选课|备注).*$/, '');
    // 无标签：取最后一个 /2-4字中文/ 片段
    var parts = joined.split('/');
    for (var i = parts.length - 1; i >= 0; i--) {
      var seg = parts[i].trim();
      if (/^[一-龥]{2,4}$/.test(seg) && !/校区|场地|备注|学生|学位/.test(seg)) return seg;
    }
    return '';
  }

  function parseBlock(blockLines, weekday, periodLabels) {
    var joined = blockLines.map(function (l) { return l.text; }).join('');
    joined = cleanText(joined);
    if (!joined) return null;

    // 节次：优先块内 (1-2节) / 1-2节 / 第1-2节
    var periods = '';
    var periodMatch = /[（(]\s*(\d+)\s*[-~]\s*(\d+)\s*节\s*[)）]/.exec(joined) ||
                      /第\s*(\d+)\s*[-~]\s*(\d+)\s*节/.exec(joined) ||
                      /(\d+)\s*[-~]\s*(\d+)\s*节/.exec(joined);
    if (periodMatch) {
      periods = periodMatch[1] + '-' + periodMatch[2];
    } else {
      var single = /第\s*(\d+)\s*节/.exec(joined);
      if (single) periods = single[1];
    }

    var weeks = parseWeeks(joined);
    var classroom = parseClassroom(joined);
    var teacher = parseTeacher(joined);

    // 没有节次也没有周次/教室/教师的块不是课程（页脚、图例等）
    if (!periods && !weeks && !classroom && !teacher) return null;

    // 节次缺失时用左侧节次数字的 y 推断：块顶 y 最接近的节次为起始节
    if (!periods && periodLabels.length) {
      var topY = blockLines[0].y;
      var best = null;
      periodLabels.forEach(function (p) {
        var d = Math.abs(p.y - topY);
        if (!best || d < best.d) best = { n: p.n, d: d };
      });
      if (best && best.d < 30) {
        periods = best.n % 2 === 1 ? best.n + '-' + (best.n + 1) : String(best.n);
      }
    }
    if (!periods) return null;

    // 课程名：节次括号之前的部分，去掉课程代码括号
    var head = periodMatch ? joined.slice(0, periodMatch.index) : joined;
    head = head.replace(/[（(][A-Za-z0-9]{5,}[)）]/g, ''); // 课程代码 (1100L011)
    head = head.replace(/[（(]\s*[)）]/g, '');              // 长数字被过滤后剩的空括号
    head = head.split(/校区\s*[:：]|场地\s*[:：]|教师\s*[:：]|\d+\s*[-~]\s*\d+\s*周/)[0];
    var course = head.replace(/[\s\/:：]+$/, '').trim();
    if (!course || course.length > 40) return null;
    if (/^(星期|周[一二三四五六日天]|上午|下午|晚上|时间段|节次)/.test(course)) return null;

    return {
      weekday: weekday,
      periods: periods,
      course: course,
      weeks: weeks,
      classroom: classroom,
      teacher: teacher
    };
  }

  function buildRows(texts) {
    // 星期表头
    var headers = [];
    texts.forEach(function (t) {
      var txt = t.text.trim();
      var m = /^(?:星期|周)([一二三四五六日天])$/.exec(txt);
      if (m) headers.push({ weekday: WEEKDAY_CHARS[m[1]], x: t.x, y: t.y });
    });
    if (headers.length < 3) {
      return { rows: [], error: '未找到星期表头（星期一至星期日），无法按列识别课表' };
    }
    headers.sort(function (a, b) { return a.x - b.x; });
    var headerY = headers.map(function (h) { return h.y; })
                         .sort(function (a, b) { return a - b; })[Math.floor(headers.length / 2)];
    var spacing = headers.length > 1
      ? (headers[headers.length - 1].x - headers[0].x) / (headers.length - 1)
      : 100;
    // 列界：相邻表头 x 的中点，两端各外推半个列距
    var columns = headers.map(function (h, i) {
      return {
        weekday: h.weekday,
        left: i === 0 ? h.x - spacing / 2 : (headers[i - 1].x + h.x) / 2,
        right: i === headers.length - 1 ? h.x + spacing / 2 : (h.x + headers[i + 1].x) / 2
      };
    });
    var tableLeft = columns[0].left;

    // 左侧节次数字（节次列）：表头行下方、表格左界以左的纯数字 / 第N节
    var periodLabels = [];
    texts.forEach(function (t) {
      var txt = t.text.trim();
      if (t.y >= headerY - 3 || t.x >= tableLeft) return;
      var m = /^(\d{1,2})$/.exec(txt) || /^第\s*(\d{1,2})\s*节$/.exec(txt);
      if (m) periodLabels.push({ n: parseInt(m[1], 10), y: t.y });
    });

    // 把表头行下方的文本行分到各星期列
    var byColumn = {};
    columns.forEach(function (c) { byColumn[c.weekday] = []; });
    texts.forEach(function (t) {
      var txt = t.text.trim();
      if (!txt) return;
      if (t.y >= headerY - 3) return;                    // 表头及其上方（标题/学号/学期）
      if (/学号|打印时间/.test(txt)) return;
      if (/^(上午|下午|晚上|时间段|节次)$/.test(txt)) return;
      if (/理论.*实验|上机.*实践/.test(txt)) return;    // 页脚图例
      for (var i = 0; i < columns.length; i++) {
        if (t.x >= columns[i].left && t.x < columns[i].right) {
          byColumn[columns[i].weekday].push(t);
          break;
        }
      }
    });

    var rows = [];
    Object.keys(byColumn).forEach(function (wd) {
      var weekday = parseInt(wd, 10);
      var lines = byColumn[wd].slice().sort(function (a, b) {
        return b.y - a.y || a.x - b.x;
      });
      // 列内分块：新课程标题（字号大于细节行）或行距跳变处切分
      var blocks = [];
      var current = [];
      var detailSize = null;
      function flush() {
        if (current.length) blocks.push(current);
        current = [];
        detailSize = null;
      }
      lines.forEach(function (line, idx) {
        var hasPeriod = /[（(]?\s*\d+\s*[-~]\s*\d+\s*节/.test(line.text);
        if (current.length) {
          var prev = lines[idx - 1];
          var gap = prev.y - line.y;
          var currentJoined = current.map(function (l) { return l.text; }).join('');
          var currentHasPeriod = /\d+\s*[-~]\s*\d+\s*节/.test(currentJoined);
          var isNewTitle = currentHasPeriod && detailSize !== null &&
                           line.size > detailSize + 0.5 && !hasPeriod;
          var isGapJump = gap > 24 && currentHasPeriod;
          if (isNewTitle || isGapJump) flush();
        }
        current.push(line);
        if (hasPeriod && detailSize === null) detailSize = line.size;
      });
      flush();

      blocks.forEach(function (block) {
        var row = parseBlock(block, weekday, periodLabels);
        if (row) rows.push(row);
      });
    });

    // 去重 + 按星期、起始节次排序
    var seen = {};
    rows = rows.filter(function (r) {
      var key = [r.weekday, r.periods, r.course, r.weeks, r.classroom, r.teacher].join('|');
      if (seen[key]) return false;
      seen[key] = true;
      return true;
    });
    rows.sort(function (a, b) {
      return a.weekday - b.weekday ||
             parseInt(a.periods, 10) - parseInt(b.periods, 10) ||
             a.course.localeCompare(b.course, 'zh');
    });
    return { rows: rows, error: '' };
  }

  /* ---------------- 主入口 ---------------- */

  function parseTimetablePdf(arrayBuffer) {
    var bytes = toUint8(arrayBuffer);
    var result = { semesterName: '', rows: [], textCount: 0, error: '' };
    if (!bytes.length) {
      result.error = '文件为空，无法识别课表';
      return Promise.resolve(result);
    }
    var text = bytesToLatin1(bytes);
    if (text.indexOf('%PDF') === -1) {
      result.error = '不是有效的 PDF 文件';
      return Promise.resolve(result);
    }

    var extracted = extractStreams(bytes, text);
    if (!extracted.streams.length) {
      result.error = 'PDF 中没有可解析的数据流';
      return Promise.resolve(result);
    }

    // 逐个解压 stream（单个失败不拖垮整体，记下原因）
    var decodeErrors = [];
    var jobs = extracted.streams.map(function (stream) {
      return decodeStream(stream).then(function (decoded) {
        stream.decoded = decoded;
      }).catch(function (err) {
        decodeErrors.push(err && err.message ? err.message : String(err));
        stream.decoded = null;
      });
    });

    return Promise.all(jobs).then(function () {
      // 分类：ToUnicode CMap / 对象流 / 内容流
      var cmapByObjNum = {};
      var objStmText = '';
      var contentStreams = [];
      extracted.streams.forEach(function (stream) {
        if (!stream.decoded) return;
        var decodedText = bytesToLatin1(stream.decoded);
        if (/beginbfchar|beginbfrange|begincmap/.test(decodedText)) {
          cmapByObjNum[stream.objNum] = parseCMap(decodedText);
        } else if (/\/Type\s*\/ObjStm/.test(stream.dict)) {
          objStmText += '\n' + decodedText;
        } else if (/\/Subtype\s*\/Image/.test(stream.dict) ||
                   /\/Type\s*\/XObject/.test(stream.dict)) {
          // 图片流跳过
        } else if (/\bBT\b/.test(decodedText) && /(?:Tj|TJ|'|")/.test(decodedText)) {
          contentStreams.push(stream.decoded);
        }
      });

      if (!contentStreams.length) {
        result.error = decodeErrors.length
          ? 'PDF 内容流解压失败：' + decodeErrors[0]
          : 'PDF 中没有找到文本内容流，可能是扫描图片版课表';
        return result;
      }

      var fonts = buildFontMap(extracted.masked + objStmText, cmapByObjNum);
      var texts = [];
      contentStreams.forEach(function (cs) {
        texts = texts.concat(extractTexts(cs, fonts));
      });
      // 文本段数：非空且不含学号的段（学号不进结果，也不计数）
      result.textCount = texts.filter(function (t) {
        return t.text.trim() && t.text.indexOf('学号') === -1;
      }).length;

      if (!result.textCount) {
        result.error = 'PDF 文本层为空，可能是扫描图片版课表';
        return result;
      }

      result.semesterName = findSemesterName(texts);
      var built = buildRows(texts);
      result.rows = built.rows;
      if (built.error) {
        result.error = built.error;
      } else if (!built.rows.length) {
        result.error = '已提取文本但未识别出课程行，请确认这是课表 PDF';
      }
      return result;
    }).catch(function (err) {
      result.error = '解析失败：' + (err && err.message ? err.message : String(err));
      return result;
    });
  }

  global.parseTimetablePdf = parseTimetablePdf;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { parseTimetablePdf: parseTimetablePdf };
  }
})(typeof window !== 'undefined' ? window : globalThis);

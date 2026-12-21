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
/* FolioDesk renderer — vanilla JS, no framework, no build step. */

/* ================= constants ================= */
const MODULES = [
  { id: 'calendar', label: '日历', icon: 'calendar' },
  { id: 'todos', label: '待办', icon: 'check-square' },
  { id: 'focus', label: '专注', icon: 'timer' },
  { id: 'ai', label: 'AI', icon: 'sparkles' },
  { id: 'academics', label: '学业', icon: 'book' },
  { id: 'briefing', label: '早报', icon: 'newspaper' },
  { id: 'diary', label: '日记', icon: 'pen' }
];
const NAV_BASE = [
  { id: 'dashboard', label: '工作台', icon: 'grid' },
  { id: 'calendar', label: '日历', icon: 'calendar' },
  { id: 'todos', label: '待办与专注', icon: 'clock' },
  { id: 'ai', label: 'AI 伴侣', icon: 'sparkles' },
  { id: 'academics', label: '学业', icon: 'book' },
  { id: 'briefing', label: '每日早报', icon: 'newspaper' },
  { id: 'diary', label: '日记', icon: 'pen' },
  { id: 'profile', label: '我的主页', icon: 'user' }
];
const WEEKDAY_CN = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const PERIOD_START = { 1: '08:00', 2: '08:55', 3: '10:00', 4: '10:55', 5: '13:00', 6: '13:55', 7: '15:00', 8: '15:55', 9: '18:00', 10: '18:55', 11: '20:00', 12: '20:55', 13: '21:50' };
const AVATAR_COLORS = ['#2F7DE1', '#5E7A92', '#2E9E6B', '#C98A1B', '#8B6FC7', '#D6456B', '#1F8A9E', '#3B4654'];
const MOOD_PRESETS = [
  { name: '开心', emoji: '😊', color: '#F2B33D' },
  { name: '平静', emoji: '😌', color: '#7FB4EC' },
  { name: '专注', emoji: '🎯', color: '#2F7DE1' },
  { name: '疲惫', emoji: '😮‍💨', color: '#97A4B1' },
  { name: '焦虑', emoji: '😟', color: '#D64545' },
  { name: '满足', emoji: '🥰', color: '#E58BB1' }
];
const PROVIDER_PRESETS = [
  { name: 'DeepSeek', protocol: 'openai', baseUrl: 'https://api.deepseek.com', models: ['deepseek-chat', 'deepseek-reasoner'] },
  { name: 'OpenAI', protocol: 'openai', baseUrl: 'https://api.openai.com/v1', models: ['gpt-4o-mini', 'gpt-4o'] },
  { name: 'Anthropic', protocol: 'anthropic', baseUrl: 'https://api.anthropic.com', models: ['claude-sonnet-4-5', 'claude-haiku-4-5'] },
  { name: 'Moonshot', protocol: 'openai', baseUrl: 'https://api.moonshot.cn/v1', models: ['moonshot-v1-8k', 'moonshot-v1-32k'] },
  { name: '自定义', protocol: 'openai', baseUrl: '', models: [] }
];
const DEFAULT_SOURCES = [
  { name: '36氪', url: 'https://36kr.com/feed', enabled: true },
  { name: '澎湃新闻', url: 'https://www.thepaper.cn/rss_25950.jsp', enabled: true },
  { name: '少数派', url: 'https://sspai.com/feed', enabled: true },
  { name: 'IT之家', url: 'https://www.ithome.com/rss/', enabled: true },
  { name: '虎嗅', url: 'https://www.huxiu.com/rss/0.xml', enabled: true },
  { name: 'BBC 中文', url: 'https://feeds.bbci.co.uk/zhongwen/simp/rss.xml', enabled: false }
];

const RENDERER_VERSION = '1.4.2';
const FOCUS_METHODS = [
  { id: 'pomodoro', name: '番茄钟', work: 25, rest: 5, scene: '适合写作业、背单词等短任务，25 分钟专注 + 5 分钟休息。' },
  { id: 'rule5217', name: '52/17 法则', work: 52, rest: 17, scene: '适合做 PPT、写报告等中等任务，52 分钟专注 + 17 分钟休息。' },
  { id: 'ultradian', name: '90 分钟超昼夜节律', work: 90, rest: 20, scene: '适合深度学习、攻克难题，90 分钟专注 + 20 分钟休息。' },
  { id: 'classroom', name: '45+15 课堂节奏', work: 45, rest: 15, scene: '适合跟课堂一样的节奏复习，45 分钟专注 + 15 分钟休息。' }
];
function displayVersion() { return ui.appVersion || RENDERER_VERSION; }
function defaultState() {
  return {
    profile: { name: '', signature: '', avatar: '' },
    semesters: [], currentSemesterId: null, courses: [], exams: [],
    todos: [], schedules: [], diary: [], moods: [],
    focus: { records: [], minutes: 25, method: 'pomodoro', mode: 'down' },
    ai: { provider: '', protocol: 'openai', baseUrl: '', apiKey: '', models: [], defaultModel: '', selectedModel: '', chats: [] },
    briefing: { sources: JSON.parse(JSON.stringify(DEFAULT_SOURCES)), items: [], fetchedAt: null, keywords: [], keywordOnly: false },
    lastImportSnapshot: null,
    checkin: {
      items: [
        { id: 'ci-words', name: '背单词' },
        { id: 'ci-sport', name: '运动' },
        { id: 'ci-sleep', name: '早睡' }
      ],
      records: {},
      goals: { dailyItems: 3, weeklyDays: 5, streakDays: 7, focusMinutes: 50, weeklyFocusHours: 8 }
    },
    settings: { theme: 'light', privacy: false, privacyPasswordHash: '', privacySalt: '', resetPasswordHash: '', resetSalt: '', hiddenModules: [], deletedModules: [], navOrder: [], updateUrl: '', activated: false, activatedAt: '', inviteHash: '' }
  };
}
function normalizeState(s) {
  const d = defaultState();
  if (!s || typeof s !== 'object') return d;
  const out = { ...d, ...s };
  out.profile = { ...d.profile, ...(s.profile || {}) };
  out.focus = { ...d.focus, ...(s.focus || {}) };
  out.ai = { ...d.ai, ...(s.ai || {}) };
  out.briefing = { ...d.briefing, ...(s.briefing || {}) };
  out.settings = { ...d.settings, ...(s.settings || {}) };
  out.checkin = { ...d.checkin, ...(s.checkin || {}) };
  out.checkin.goals = { ...d.checkin.goals, ...((s.checkin || {}).goals || {}) };
  if (!Array.isArray(out.checkin.items)) out.checkin.items = d.checkin.items;
  if (!out.checkin.records || typeof out.checkin.records !== 'object') out.checkin.records = {};
  if (out.checkin.goals.streakDays === 21 && !Object.keys(out.checkin.records).length) out.checkin.goals.streakDays = 7;
  ['semesters', 'courses', 'exams', 'todos', 'schedules', 'diary', 'moods'].forEach(k => { if (!Array.isArray(out[k])) out[k] = []; });
  if (!Array.isArray(out.focus.records)) out.focus.records = [];
  if (!Array.isArray(out.ai.models)) out.ai.models = [];
  if (!Array.isArray(out.ai.chats)) out.ai.chats = [];
  if (!Array.isArray(out.briefing.sources)) out.briefing.sources = d.briefing.sources;
  if (!Array.isArray(out.briefing.items)) out.briefing.items = [];
  if (!Array.isArray(out.briefing.keywords)) out.briefing.keywords = [];
  out.briefing.keywordOnly = !!out.briefing.keywordOnly;
  ['hiddenModules', 'deletedModules', 'navOrder'].forEach(k => { if (!Array.isArray(out.settings[k])) out.settings[k] = []; });
  out.settings.activated = !!out.settings.activated;
  out.courses.forEach(migrateCourseNote);
  out.schedules.forEach(x => { x.done = !!x.done; if (!x.done) delete x.completedAt; });
  // 考试是提醒类，不进待办：清掉旧版考试导入自动生成的「考试：X」待办（考试本身保留在日历提醒里）。
  // 用户自己建的带时间待办原样保留，不擅自改类型。
  const snap = out.lastImportSnapshot;
  if (!snap || typeof snap !== 'object' || !snap.data || typeof snap.data !== 'object' || !snap.at) out.lastImportSnapshot = null;
  else { delete snap.data.lastImportSnapshot; }
  out.todos = out.todos.filter(t => {
    const m = /^考试：(.+)$/.exec(String((t && t.title) || ''));
    if (!m) return true;
    return !out.exams.some(e => e.courseName === m[1] && e.date === t.date);
  });
  return out;
}
function migrateCourseNote(c) {
  if (!c || typeof c !== 'object' || typeof c.note === 'string') return;
  const a = c.assessment || {};
  const parts = [];
  if (a.method) parts.push('考核方式：' + a.method);
  const ratios = [];
  if (a.usual != null && a.usual !== '') ratios.push('平时 ' + a.usual + '%');
  if (a.mid != null && a.mid !== '') ratios.push('期中 ' + a.mid + '%');
  if (a.final != null && a.final !== '') ratios.push('期末 ' + a.final + '%');
  if (ratios.length) parts.push('占比：' + ratios.join(' · '));
  if (c.chapters) parts.push('重点章节：\n' + c.chapters);
  if (c.teacherReq) parts.push('老师要求：\n' + c.teacherReq);
  if (c.importantDates) parts.push('重要日期：\n' + c.importantDates);
  c.note = parts.join('\n\n');
}

/* ================= storage bridge ================= */
const hasBridge = typeof window !== 'undefined' && window.folio && typeof window.folio.loadState === 'function';
const LS_KEY = 'foliodesk-state-v1';
async function loadState() {
  if (hasBridge) return window.folio.loadState();
  try { const raw = localStorage.getItem(LS_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
}
let saveTimer = null;
function saveState() {
  const snapshot = JSON.parse(JSON.stringify(state));
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      if (hasBridge) await window.folio.saveState(snapshot);
      else localStorage.setItem(LS_KEY, JSON.stringify(snapshot));
    } catch (e) { toast('保存失败：' + (e.message || e), true); }
  }, 120);
}
async function apiProxy(req) {
  if (hasBridge && window.folio.apiProxy) return window.folio.apiProxy(req);
  try {
    const res = await fetch(req.url, { method: req.method || 'GET', headers: req.headers || {}, body: req.body || undefined });
    const text = await res.text();
    let data = null; try { data = JSON.parse(text); } catch (e) { data = text; }
    return { ok: res.ok, status: res.status, data, error: res.ok ? null : text.slice(0, 300), url: req.url };
  } catch (e) { return { ok: false, status: 0, data: null, error: String(e.message || e), url: req.url }; }
}
async function fetchText(url) {
  if (hasBridge && window.folio.fetchText) return window.folio.fetchText(url);
  try {
    const res = await fetch(url);
    return { ok: res.ok, status: res.status, text: await res.text(), error: res.ok ? null : 'HTTP ' + res.status };
  } catch (e) { return { ok: false, status: 0, text: '', error: String(e.message || e) }; }
}

/* ================= helpers ================= */
let state = defaultState();
const ui = {
  view: 'dashboard', admin: false,
  calYear: new Date().getFullYear(), calMonth: new Date().getMonth(), calMode: 'month',
  selectedDate: todayStr(), calAddOpen: '',
  importTab: 'course', importOpen: true, importPreview: null, examPreview: null, importMsg: '', importBusy: false,
  focusLeft: 25 * 60, focusTotal: 25 * 60, focusElapsed: 0, focusNote: '', focusStartAt: 0, focusBaseElapsed: 0, focusBaseLeft: 0, focusRunning: false, focusTimer: null,
  currentChatId: null, aiBusy: false, planPreview: null,
  diaryOpenId: null, showKey: false, briefingBusy: false, adminMsg: '', aiMsg: '',
  adminSection: 'overview', appVersion: '', updateMsg: '', updateErr: false, updateBusy: false, updateAvailable: null,
  checkinYear: new Date().getFullYear(), checkinMonth: new Date().getMonth(), checkinPraise: '', checkinEditDate: '', checkinEditSel: [], planGoal: '', chatDraft: '',
  aiAddDraft: '', aiAddPreview: null
};
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function pad2(n) { return String(n).padStart(2, '0'); }
function dateStr(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function todayStr() { return dateStr(new Date()); }
function parseDate(s) { const p = String(s || '').split('-').map(Number); return p.length === 3 ? new Date(p[0], p[1] - 1, p[2]) : null; }
function addDays(s, n) { const d = parseDate(s) || new Date(); d.setDate(d.getDate() + n); return dateStr(d); }
function weekdayOf(s) { const d = parseDate(s); if (!d) return 0; const w = d.getDay(); return w === 0 ? 7 : w; }
function fmtDateCN(s) {
  const d = parseDate(s); if (!d) return s || '';
  return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + WEEKDAY_CN[weekdayOf(s)];
}
function daysUntil(s) {
  const a = parseDate(todayStr()), b = parseDate(s);
  if (!a || !b) return null;
  return Math.round((b - a) / 86400000);
}
function toast(msg, isErr) {
  const root = document.getElementById('toast-root');
  const el = document.createElement('div');
  el.className = 'toast' + (isErr ? ' err' : '');
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => el.remove(), isErr ? 5200 : 3200);
}
async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/* icons: 1.5px stroke inline SVG */
const ICON_PATHS = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  'check-square': '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8.5 12.5 2.5 2.5 5-5.5"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2.5h6"/>',
  sparkles: '<path d="M12 3l1.7 4.6L18 9l-4.3 1.4L12 15l-1.7-4.6L6 9l4.3-1.4z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  newspaper: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 8h2a1 1 0 0 1 1 1v8a2 2 0 0 1-2 2"/><path d="M7 9h7M7 13h7M7 17h4"/>',
  pen: '<path d="M17 3a2.8 2.8 0 1 1 4 4L8 20l-5 1 1-5z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.7-1.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.5 4.5l1.4 1.4M18.1 18.1l1.4 1.4M19.5 4.5l-1.4 1.4M5.9 18.1l-1.4 1.4"/>',
  moon: '<path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a7 7 0 0 0 9.5 9.5z"/>',
  settings: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5 5l2.1 2.1M16.9 16.9L19 19M19 5l-2.1 2.1M7.1 16.9L5 19"/>',
  play: '<path d="M7 4.5v15l13-7.5z"/>',
  pause: '<path d="M7 4h3.5v16H7zM13.5 4H17v16h-3.5z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  edit: '<path d="M17 3a2.8 2.8 0 1 1 4 4L8 20l-5 1 1-5z"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="m4.5 12.5 5 5 10-11"/>',
  upload: '<path d="M12 16V4M6 10l6-6 6 6"/><path d="M4 20h16"/>',
  download: '<path d="M12 4v12M6 10l6 6 6-6"/><path d="M4 20h16"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 3v5h-5"/>',
  send: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>',
  eye: '<path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  'eye-off': '<path d="M4 4l16 16"/><path d="M9.9 5.2A9.5 9.5 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-3 3.9M6 8A16.6 16.6 0 0 0 2.5 12S6 19 12 19c1.5 0 2.9-.4 4.1-1"/>',
  'chevron-left': '<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',
  'chevron-right': '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
  'arrow-left': '<path d="M20 12H4M10 6l-6 6 6 6"/>',
  'arrow-up': '<path d="M12 20V4M6 10l6-6 6 6"/>',
  'arrow-down': '<path d="M12 4v16M6 14l6 6 6-6"/>',
  alert: '<path d="M12 3 2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5V8"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  pin: '<path d="M12 21s-7-5.6-7-11a7 7 0 0 1 14 0c0 5.4-7 11-7 11z"/><circle cx="12" cy="10" r="2.6"/>',
  file: '<path d="M6 2.5h8L19 8v13.5H6z"/><path d="M13.5 2.5v6H19"/>',
  restore: '<path d="M4 12a8 8 0 1 1 2.3 5.6M4 21v-5h5"/>',
  shield: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>',
  database: '<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20.5 20.5-4.6-4.6"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  external: '<path d="M14 4h6v6M20 4L11 13"/><path d="M19 13.5V20H4V5h6.5"/>'
};
function icon(name, cls) {
  return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICON_PATHS[name] || '') + '</svg>';
}

/* ================= domain helpers ================= */
function currentSemester() { return state.semesters.find(s => s.id === state.currentSemesterId) || null; }
function semesterCourses(semId) { return state.courses.filter(c => c.semesterId === (semId || state.currentSemesterId)); }
function currentWeekOf(sem, dateStrArg) {
  if (!sem || !sem.startDate) return null;
  const start = parseDate(sem.startDate), d = parseDate(dateStrArg || todayStr());
  if (!start || !d) return null;
  const w = Math.floor((d - start) / (7 * 86400000)) + 1;
  return w;
}
function semesterTotalWeeks(sem) {
  if (!sem) return 18;
  const t = (+sem.teachingWeeks || 0) + (+sem.examWeeks || 0);
  return t > 0 ? t : (+sem.totalWeeks || 18);
}
function semesterWeekLabel(sem, ds) {
  if (!sem) return '';
  const wk = currentWeekOf(sem, ds);
  if (wk == null || wk < 1) return sem.name + ' \u00b7 \u672a\u5f00\u5b66';
  const teach = +sem.teachingWeeks || 16;
  const total = semesterTotalWeeks(sem);
  const phase = wk <= teach ? '\u6388\u8bfe\u5468' : wk <= total ? '\u8003\u8bd5\u5468' : '\u5b66\u671f\u5df2\u7ed3\u675f';
  return sem.name + ' \u00b7 \u7b2c ' + wk + ' \u5468 \u00b7 ' + phase;
}
function moduleVisible(id) {
  return !state.settings.hiddenModules.includes(id) && !state.settings.deletedModules.includes(id);
}
function weekMatches(weeks, week) {
  const s = String(weeks || '').trim();
  if (!s || week == null) return true;
  if (s.includes('单') && week % 2 === 0) return false;
  if (s.includes('双') && week % 2 === 1) return false;
  const ranges = [...s.matchAll(/(\d+)\s*[-~至]\s*(\d+)/g)];
  if (ranges.length) return ranges.some(m => week >= +m[1] && week <= +m[2]);
  const singles = [...s.matchAll(/(\d+)/g)].map(m => +m[1]);
  if (singles.length && !s.includes('单') && !s.includes('双')) return singles.includes(week);
  return true;
}
function periodStartTime(periods) {
  const m = /(\d+)/.exec(String(periods || ''));
  return m ? (PERIOD_START[+m[1]] || '') : '';
}
function periodEndTime(periods) {
  const nums = String(periods || '').match(/\d+/g);
  if (!nums || !nums.length) return '';
  const last = +nums[nums.length - 1];
  const start = PERIOD_START[last];
  if (!start) return '';
  const [h, m] = start.split(':').map(Number);
  const total = h * 60 + m + 45;
  return pad2(Math.floor(total / 60)) + ':' + pad2(total % 60);
}
function courseTimeLabel(c) {
  const start = periodStartTime(c.periods), end = periodEndTime(c.periods);
  return WEEKDAY_CN[+c.weekday] + ' 第' + (c.periods || '') + '节' + (start ? ' ' + start + (end ? '–' + end : '') : '');
}
function coursesOnDate(ds) {
  const sem = currentSemester();
  if (!sem) return [];
  const wd = weekdayOf(ds), wk = currentWeekOf(sem, ds);
  return semesterCourses(sem.id)
    .filter(c => +c.weekday === wd && weekMatches(c.weeks, wk))
    .sort((a, b) => String(periodStartTime(a.periods)).localeCompare(String(periodStartTime(b.periods))));
}
function examsOnDate(ds) {
  return state.exams.filter(e => e.date === ds)
    .sort((a, b) => String(a.startTime || '').localeCompare(String(b.startTime || '')));
}
function upcomingExams(limit) {
  const t = todayStr();
  return state.exams.filter(e => e.date && e.date >= t)
    .sort((a, b) => (a.date + (a.startTime || '')).localeCompare(b.date + (b.startTime || '')))
    .slice(0, limit || 5);
}
function normalizeCourseName(name) {
  return String(name || '').replace(/[（(][^）)]*[）)]/g, '').replace(/\s+/g, '').toLowerCase();
}
function normalizeWeekday(v) {
  if (typeof v === 'number' && v >= 1 && v <= 7) return v;
  const str = String(v == null ? '' : v).trim();
  const m = /([1-7])/.exec(str);
  if (/^[1-7]$/.test(str)) return +str;
  const cn = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '日': 7, '天': 7 };
  for (const k in cn) if (str.includes(k)) return cn[k];
  return m ? +m[1] : 0;
}
function normalizePeriods(v) {
  const nums = String(v == null ? '' : v).match(/\d+/g);
  if (!nums || !nums.length) return '';
  const a = +nums[0], b = nums.length > 1 ? +nums[nums.length - 1] : a;
  return a === b ? String(a) : a + '-' + b;
}
function courseMatchKey(name, weekday, periods) {
  return normalizeCourseName(name) + '|' + normalizeWeekday(weekday) + '|' + normalizePeriods(periods);
}
function examsForCourse(course) {
  const cn = normalizeCourseName(course.name);
  if (!cn) return [];
  return state.exams.filter(e => {
    const en = normalizeCourseName(e.courseName);
    return en && (en === cn || en.includes(cn) || cn.includes(en));
  }).sort((a, b) => String(a.date).localeCompare(String(b.date)));
}
function todosOnDate(ds) {
  return state.todos.filter(t => t.date === ds)
    .sort((a, b) => (a.done - b.done) || String(a.time || '99').localeCompare(String(b.time || '99')));
}
function schedulesOnDate(ds) {
  return (state.schedules || []).filter(x => x.date === ds)
    .sort((a, b) => (!!a.done - !!b.done) || String(a.time || '99:99').localeCompare(String(b.time || '99:99')));
}
function upcomingSchedules(limit) {
  const t = todayStr();
  return (state.schedules || []).filter(x => !x.done && x.date && x.date >= t)
    .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))
    .slice(0, limit || 5);
}
function overdueTodos() {
  const t = todayStr();
  return state.todos.filter(x => !x.done && x.date && x.date < t)
    .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
}
function overdueSchedules() {
  const t = todayStr();
  return (state.schedules || []).filter(x => !x.done && x.date && x.date < t)
    .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
}
function overdueDays(ds) { const d = daysUntil(ds); return d != null && d < 0 ? -d : 0; }
const REMIND_LABELS = { none: '不提醒', ontime: '准时提醒', '15m': '提前 15 分钟', '1h': '提前 1 小时', '1d': '提前 1 天' };
function focusMinutesThisWeek(){ const t=todayStr(); const mon=addDays(t,-(weekdayOf(t)-1)); let s=0; for(let i=0;i<7;i++) s+=focusMinutesOn(addDays(mon,i)); return s; }
function focusMinutesOn(ds) {
  return state.focus.records.filter(r => r.date === ds).reduce((sum, r) => sum + (+r.minutes || 0), 0);
}
function avatarHtml(cls) {
  const a = state.profile.avatar || '';
  const name = (state.profile.name || '我').trim();
  if (a.startsWith('data:') || a.startsWith('http')) return '<span class="avatar ' + (cls || '') + '"><img src="' + esc(a) + '" alt=""></span>';
  const color = a.startsWith('color:') ? a.slice(6) : '#8FA3B5';
  return '<span class="avatar ' + (cls || '') + '" style="background:linear-gradient(135deg,' + esc(color) + ',' + esc(color) + '99)">' + esc(name.slice(0, 1).toUpperCase()) + '</span>';
}
function greeting() {
  const h = new Date().getHours();
  if (h < 6) return '夜深了';
  if (h < 9) return '早上好';
  if (h < 12) return '上午好';
  if (h < 14) return '中午好';
  if (h < 18) return '下午好';
  return '晚上好';
}
function aiConfigured() { return !!(state.ai.apiKey && state.ai.baseUrl && (state.ai.selectedModel || state.ai.defaultModel)); }
function activeModel() { return state.ai.selectedModel || state.ai.defaultModel || ''; }
function modelOptionsHtml(selected) {
  const models = state.ai.models || [];
  if (!models.length) return '<option value="">未配置模型</option>';
  return models.map(m => {
    const id = typeof m === 'string' ? m : m.id;
    const preset = typeof m === 'object' && m.preset;
    return '<option value="' + esc(id) + '"' + (id === selected ? ' selected' : '') + '>' + esc(id) + (preset ? '（预置）' : '') + '</option>';
  }).join('');
}
function modelIds() { return (state.ai.models || []).map(m => typeof m === 'string' ? m : m.id); }

/* ================= modal ================= */
function openModal(html, wide) {
  document.getElementById('modal-root').innerHTML =
    '<div class="modal-mask" data-action="modal-mask"><div class="modal' + (wide ? ' wide' : '') + '" role="dialog">' + html + '</div></div>';
  const first = document.querySelector('.modal input,.modal textarea,.modal select');
  if (first) setTimeout(() => first.focus({ preventScroll: true }), 30);
}
function closeModal() { document.getElementById('modal-root').innerHTML = ''; }
function confirmModal(title, body, confirmLabel, onConfirm, danger) {
  ui._confirm = onConfirm;
  openModal('<h3>' + icon(danger ? 'alert' : 'info') + esc(title) + '</h3><div class="muted">' + body + '</div>' +
    '<div class="modal-foot"><button class="btn" data-action="modal-close">取消</button>' +
    '<button class="btn ' + (danger ? 'danger' : 'primary') + '" data-action="modal-confirm">' + esc(confirmLabel || '确认') + '</button></div>');
}
function fieldVal(id) { const el = document.getElementById(id); return el ? el.value.trim() : ''; }

/* ================= shell ================= */
function visibleNav() {
  const hidden = new Set([...state.settings.hiddenModules, ...state.settings.deletedModules]);
  let items = NAV_BASE.filter(n => !hidden.has(n.id));
  const order = state.settings.navOrder || [];
  if (order.length) {
    items.sort((a, b) => {
      const ia = order.indexOf(a.id), ib = order.indexOf(b.id);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
  }
  return items;
}
/* Re-rendering replaces #app entirely, which recreates the .content scroll
   container at scrollTop 0 — so every click that triggered render() used to
   jump the page back to the top. Capture scroll (and focus) before the swap
   and restore it synchronously after, unless the caller is a real page
   navigation asking for the top via render({ top: true }). */
function captureScrollState() {
  const content = document.querySelector('#app .content');
  const inner = [];
  document.querySelectorAll('#app .course-scroll, #app .chat-box, #app .tbl-wrap').forEach((el, i) => {
    inner.push({ cls: el.className, i, top: el.scrollTop, left: el.scrollLeft });
  });
  const ae = document.activeElement;
  const focusKey = ae && ae.dataset && ae.dataset.action
    ? { action: ae.dataset.action, id: ae.dataset.id || '', view: ae.dataset.view || '', target: ae.dataset.target || '' }
    : null;
  return {
    top: content ? content.scrollTop : 0,
    left: content ? content.scrollLeft : 0,
    winTop: window.scrollY || 0,
    inner, focusKey,
  };
}
function restoreScrollState(saved) {
  if (!saved) return;
  const content = document.querySelector('#app .content');
  if (content) { content.scrollTop = saved.top; content.scrollLeft = saved.left; }
  if (saved.winTop) window.scrollTo(0, saved.winTop);
  const inners = document.querySelectorAll('#app .course-scroll, #app .chat-box, #app .tbl-wrap');
  saved.inner.forEach(s => {
    const el = inners[s.i];
    if (el && el.className === s.cls) { el.scrollTop = s.top; el.scrollLeft = s.left; }
  });
  if (saved.focusKey) {
    const sel = '[data-action="' + saved.focusKey.action + '"]' +
      (saved.focusKey.id ? '[data-id="' + saved.focusKey.id + '"]' : '') +
      (saved.focusKey.view ? '[data-view="' + saved.focusKey.view + '"]' : '') +
      (saved.focusKey.target ? '[data-target="' + saved.focusKey.target + '"]' : '');
    const el = document.querySelector('#app ' + sel);
    if (el) el.focus({ preventScroll: true });
  }
}

/* ================= 内测邀请码激活 =================
   app 内只存邀请码的 SHA-256 哈希，不存明文；激活状态存本机 settings，
   不随导出/导入流转，清空数据也保留（避免锁死）。 */
const INVITE_CODE_HASHES = [
  '2e295a1558efef61d190da56bf8661100dffcedde4bed30b7a59eaa6db9e5279',
  '1e283180dd969f1eb04725331c515e487cebb59036047e16bc71464c1ec083e1',
  '40646fbf85a5a1d53924390ee7fd48f0c2994df14f11c54c10b1861ec05a37ea',
  '113030a88034b8d818c631d1a9193b6759ad7668e90185751e8e93c62c749227',
  'ead1c9395cf6ba8574e64e72f2eddabcc8ccd947beeecf3e2a5da8bd465d870e',
  '72ed34621e9e4d176bad195baebad7a7f6277460967e8343ef71a0a2278b3814',
  '54309c0bc021e52b46f41c2f48fa2a6115cde456f452c7d20970253db21b0c00',
  '34e4eb52de9e1729923445ac51da03e4a786f0fd6a16a7768745796330d4c2d8',
  '69e0ebce2c7e785643660cda491197f8af501c744af20961de8a8937cbc8c853',
  'b2e923a316d777d7234b19375a6b55b6824455afb3e0df2478bedb34441704de',
  'dc0cd1599c3439eaeb02359d7201da26132e0d51be5c0d5cb30cf8344ffbac18',
  'af468b6998fd9179cf2f4bb628a0ca502bb4f07c1d9d26d55d940b171c195c0b',
  '6984e38d5a3e8fdcb02924a063dd1f515c1b15b7e4801a899493835719442de2',
  'f2fe15ae9c423fd6434e7b75e60da075ef081728b1a7ec2f3ae0ed376c8b56a7',
  'b2ab5e7f9153839b8c159a82010bb7fee998e92e615e4018c63483e0ecac1b58',
  'e1784c3eaefedfcd835a7d71bcc91e2d89f1a543284bd9b7bb1739d7f866c2bb',
  '3f662e9367e61176061bc889c3f66a309c1049421add607b356c1c1f24c7ee2d',
  '9c9c30fdd04827d730c55a4b7e5bac2ee138bf0b99f421f028f2c30f0579bd32',
  'c0658c2dadfd6ae296907792178331d94d19dcb10b33c4449d49df3701566f08',
  '6e57044875db00260e38806cac1aed7f2e8cc4fa0017d4a58ab746bf9c46978c',
  '943c6132f555b0f42f332d1ca85d306d4c90ec7f66024887fa8e2e30c5306bc5',
  'b75dde84a6938871f34829d7c2b9e5fce6bb5a4f42076cb25c6e8aa4914e1a80',
  'ed047f7a68de387fd747d32607b0b3e38dffb351c68601619a4ec0ce72bddeb4',
  '4d6aca4f2cc52e09d9f92a9a3cf5863e2b5cfe9368cff549bb865aa663041986',
  '5ec23a27959a3a573c67050cdc65568bb897fade8663f4d32b82c8beefeffe5e',
  '749228987df36658f7a9e4754ec94f68f82b569c26774c7c561e3457c8e3ee39',
  '034712d97e7ba040a26febf5d5c3688fe3ce05e0cb09f20a8fa125bea35a24b5',
  'fdf36f5182c086b1113f0d1e7eaed91d762a14791be6032a7a9bfda6c50f2a7a',
  '9a32b1acd40da6520b56ad3d751ea949a51f1fab12661e8cb535d763bf1edf3e',
  '7d12d41445e0cc24ebaf00f588afebafa8352e01e714a3a269ddce8a2529945f',
  'ddfe4ee68b5ab3a34848f8662b9cd174b5d592069c7a01fb6c064a89cb4aa734',
  '2d90721f9fe21246eea700166cabfb61a29bdbc785b874aac6643e5a4e77380a',
  'a3b6494984409e00f6d140a43ef4d61f4d94c6b0443cc24104d3d7891ced1097',
  '5c69fcbec21cb5a45f4ef9889635a3850166550b782bcb392ba60d6952f5146c',
  'e55f15b964a8d720d2011f4f346a195f39a7ad7b7ac2735a8c1d3d604a64a7f6',
  '916973ffe71b666670beea82c8d771e64a1a5b88764041a54063da05f1c2f7e7',
  'c60ed3530bdbde88bf75a1bddd0897e567fe301c1c2f42f4e27d4c2e5db4d542',
  '219f049416eb6a9c89b756ccb99ca80b77934d9409e670fed26c02dd4423c197',
  '702aa1930af50ded8bfb66415bb98843166d2b0ac5e837098b402b918084341f',
  '2d85a9a7b8f870bd4856f6e81c208729f8896063d31b433bd0c84aef5e38d0d3',
  '2bd4f821a554de0caff0c818627f3b7263bd704ebcf65fdb534b24df1b69366a',
  'adff213586a5e8cb4fc788ff6578b232447413f7292c5499c3ea80b5e7967ca7',
  'c7f6a9c024dad232cef4a283187e3375ae0ad69b69d247843304af4031d75c05',
  '20ecd94abde84b4b36410fb7ed6e3bbbd8f699ae288c1fcfc7ef67387e136646',
  '6e78edeb503dc35b3f872d01ea23acd2197ee8ff5c18de5ad634b4690a407716',
  '5003d2c59e5c27a8a5782ba8081d1341f55f9ff8d429a1f08efe7a370ab7d8c1',
  '9adab2436ec4059797ea0bd3d257e4b61719efd54d00f3a1413aaea2c2290eef',
  'e8b701e2e57e79bc73623763721add089a8e2ce2a304a22f9217b60d1ea668cf',
  '5e908e94ccaf295b7cd76b9cee44c93f821cf11e7d505664dc8c1e6d6e6ae2ca',
  'd5662ac1f3abcf7fc1d59fa46e87f3f9e7c5ac1c8c6f89884589a61eaddc7a8f'
];
function isActivated() { return !!(state.settings && state.settings.activated); }
function activationHtml() {
  return '<div class="activate-wrap"><div class="activate-card">' +
    '<img class="activate-logo" src="logo.png" alt="FolioDesk">' +
    '<h1>FolioDesk</h1><p class="activate-sub">拾光书桌 · 内测版</p>' +
    '<p class="activate-tip">输入邀请码激活后即可使用。还没有邀请码？向邀请你的人索取一个。</p>' +
    '<input type="text" id="invite-code" class="activate-input" placeholder="FD-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false">' +
    '<div id="invite-err"></div>' +
    '<button class="btn primary activate-btn" data-action="activate-submit">激活并进入</button>' +
    '<p class="activate-ver tabular">v' + esc(displayVersion()) + '</p>' +
    '</div></div>';
}
async function tryActivate() {
  const input = document.getElementById('invite-code');
  const err = document.getElementById('invite-err');
  const raw = String((input && input.value) || '').trim().toUpperCase().replace(/\s+/g, '');
  const fail = msg => { if (err) err.innerHTML = '<div class="notice red">' + icon('alert') + '<span>' + msg + '</span></div>'; };
  if (!raw) { fail('请先输入邀请码。'); return; }
  const code = raw.startsWith('FD-') ? raw : 'FD-' + raw;
  const hash = await sha256(code);
  if (!INVITE_CODE_HASHES.includes(hash)) { fail('邀请码不对，请检查后重新输入（格式 FD-XXXX-XXXX）。'); return; }
  state.settings.activated = true;
  state.settings.activatedAt = new Date().toISOString();
  state.settings.inviteHash = hash;
  saveState(); render({ top: true });
  toast('激活成功，欢迎使用 FolioDesk');
}
function render(opts) {
  const savedScroll = opts && opts.top ? null : captureScrollState();
  document.documentElement.dataset.theme = state.settings.theme === 'dark' ? 'dark' : 'light';
  const app = document.getElementById('app');
  if (!isActivated()) {
    app.innerHTML = activationHtml();
    const inp = document.getElementById('invite-code');
    if (inp) inp.focus({ preventScroll: true });
    return;
  }
  if (ui.admin) { app.innerHTML = adminShellHtml(); restoreScrollState(savedScroll); return; }
  const nav = visibleNav();
  // 「focus」是待办与专注下的整页子视图，不在左侧导航里，不能被踢回工作台；
  // 专注模块被隐藏/删除时才退回待办页。
  if (ui.view === 'focus' && !moduleVisible('focus')) ui.view = 'todos';
  if (ui.view !== 'focus' && !nav.some(n => n.id === ui.view)) ui.view = 'dashboard';
  // 整页专注是真全屏：不渲染侧栏/顶栏/连续学习卡等任何外壳，只铺满整个窗口。
  if (ui.view === 'focus') { app.innerHTML = focusHtml(); return; }
  const sem = currentSemester();
  const wk = sem ? currentWeekOf(sem) : null;
  const title = ui.view === 'focus' ? '专注' : ((NAV_BASE.find(n => n.id === ui.view) || {}).label || '工作台');
  const navItems = nav.filter(n => n.id !== 'profile');
  app.innerHTML =
    '<div class="shell">' +
    '<aside class="sidebar"><div class="brand"><img class="brand-mark" src="logo.png" alt="FolioDesk"><div><b>FolioDesk</b><div class="muted small tabular">v' + esc(displayVersion()) + '</div></div></div>' +
    '<div class="nav-group">学习</div>' +
    navItems.map(n => '<button class="nav-item' + (ui.view === n.id || (n.id === 'todos' && ui.view === 'focus') ? ' active' : '') + '" data-action="nav" data-view="' + n.id + '">' + icon(n.icon) + '<span class="lbl">' + n.label + '</span></button>').join('') +
    '<div class="side-spacer"></div>' + checkinCardHtml() +
    '<div class="user-card"><button class="user-row" data-action="nav" data-view="profile">' + avatarHtml() +
    '<span class="grow user-name">' + esc(state.profile.name || '未设置姓名') + '</span><span class="user-chev">›</span></button>' +
    '<div class="user-btns"><button class="btn sm" data-action="theme-toggle">' + (state.settings.theme === 'dark' ? '浅色' : '深色') + '</button>' +
    '<button class="btn sm primary" data-action="open-admin">切到后台</button></div></div></aside>' +
    '<div class="main"><header class="topbar"><span class="spacer"></span>' +
    '<button class="btn sm btn-outline-blue" data-action="open-admin">切到后台</button>' +
    '<button class="btn sm' + (state.settings.privacy ? ' on' : '') + '" data-action="privacy-toggle" title="隐私模式">' + icon(state.settings.privacy ? 'lock' : 'unlock') + '隐私</button>' +
    '<button class="icon-btn" data-action="notify" title="提醒">' + icon('bell') + '</button>' +
    '<button class="btn sm primary" data-action="start-focus">开始专注</button>' +
    '<button class="avatar-btn" data-action="nav" data-view="profile" title="我的主页">' + avatarHtml() + '</button>' +
    '</header><div class="content">' + viewHtml() + '</div></div></div>';
  restoreScrollState(savedScroll);
}
function viewHtml() {
  switch (ui.view) {
    case 'calendar': return calendarHtml();
    case 'todos': return todosHtml();
    case 'focus': return focusHtml();
    case 'ai': return aiHtml();
    case 'academics': return academicsHtml();
    case 'briefing': return briefingHtml();
    case 'diary': return diaryHtml();
    case 'profile': return profileHtml();
    default: return dashboardHtml();
  }
}
function emptyHtml(iconName, text, actionHtml) {
  return '<div class="empty">' + icon(iconName) + '<div>' + text + '</div>' + (actionHtml || '') + '</div>';
}
function todoRowHtml(t) {
  const prioLabel = { high: '高', mid: '中', low: '低' }[t.priority] || '中';
  return '<div class="todo-row' + (t.done ? ' done' : '') + '">' +
    '<button class="todo-check' + (t.done ? ' on' : '') + '" data-action="todo-toggle" data-id="' + t.id + '" aria-label="完成">' + (t.done ? icon('check') : '') + '</button>' +
    '<span class="prio ' + esc(t.priority || 'mid') + '" title="优先级' + prioLabel + '"></span>' +
    '<span class="grow todo-title">' + esc(t.title) + '</span>' +
    (t.date ? '<span class="chip tabular">' + esc(fmtDateCN(t.date)) + (t.time ? ' ' + esc(t.time) : '') + '</span>' : '') +
    (!t.done && overdueDays(t.date) ? '<span class="chip red">已逾期 ' + overdueDays(t.date) + ' 天</span>' : '') +
    '<button class="icon-btn sm" data-action="todo-edit" data-id="' + t.id + '" title="编辑">' + icon('edit') + '</button>' +
    '<button class="icon-btn sm" data-action="todo-delete" data-id="' + t.id + '" title="删除">' + icon('trash') + '</button></div>';
}
function scheduleRowHtml(x, showDate) {
  // 日程是提醒类：可打钩标记完成，但永远不进待办列表；完成后不再算逾期
  return '<div class="list-item schedule-row' + (x.done ? ' done' : '') + '">' +
    '<button class="todo-check' + (x.done ? ' on' : '') + '" data-action="schedule-toggle" data-id="' + x.id + '" aria-label="' + (x.done ? '取消完成' : '标记完成') + '" title="' + (x.done ? '已完成，点击取消' : '标记已完成') + '">' + (x.done ? icon('check') : '') + '</button>' +
    icon('bell') +
    (x.time ? '<span class="chip blue tabular">' + esc(x.time) + '</span>' : '<span class="chip">全天</span>') +
    '<span class="grow"><b class="schedule-title">' + esc(x.title) + '</b>' +
    '<br><span class="muted small">' + (showDate ? esc(fmtDateCN(x.date)) + ' · ' : '') + '日程提醒' +
    (x.remind && x.remind !== 'none' ? ' · ' + esc(REMIND_LABELS[x.remind] || x.remind) : '') +
    (x.note ? ' · ' + esc(x.note) : '') + '</span></span>' +
    (x.done ? '<span class="chip">已完成</span>' : (overdueDays(x.date) ? '<span class="chip red">已逾期 ' + overdueDays(x.date) + ' 天</span>' : '')) +
    '<button class="icon-btn sm" data-action="schedule-edit" data-id="' + x.id + '" title="编辑日程">' + icon('edit') + '</button>' +
    '<button class="icon-btn sm" data-action="schedule-delete" data-id="' + x.id + '" title="删除日程">' + icon('trash') + '</button></div>';
}
function examRowHtml(e, showDelete) {
  const du = daysUntil(e.date);
  const duText = du === 0 ? '今天' : du === 1 ? '明天' : du > 1 ? du + ' 天后' : '';
  return '<div class="list-item">' + icon('alert') +
    '<span class="grow"><b>' + esc(e.courseName) + '</b> <span class="muted small">' + esc(fmtDateCN(e.date)) +
    (e.startTime ? ' <span class="tabular">' + esc(e.startTime) + (e.endTime ? '–' + esc(e.endTime) : '') + '</span>' : '') +
    (e.location ? ' · ' + esc(e.location) : '') + (e.campus ? ' · ' + esc(e.campus) : '') + '</span></span>' +
    (duText ? '<span class="chip red">' + duText + '</span>' : '') +
    (state.courses.some(c => { const cn = normalizeCourseName(c.name), en = normalizeCourseName(e.courseName); return cn && en && (cn === en || cn.includes(en) || en.includes(cn)); }) ? '' : '<span class="chip">独立考试</span>') +
    (showDelete ? '<button class="icon-btn sm" data-action="exam-delete" data-id="' + e.id + '" title="删除考试">' + icon('trash') + '</button>' : '') +
    '</div>';
}

/* ================= dashboard ================= */
function dashboardHtml() {
  const today = todayStr();
  const courses = coursesOnDate(today);
  const nowHM = pad2(new Date().getHours()) + ':' + pad2(new Date().getMinutes());
  let nextIdx = courses.findIndex(c => periodStartTime(c.periods) > nowHM);
  if (nextIdx < 0 && courses.length && periodStartTime(courses[courses.length - 1].periods) <= nowHM) nextIdx = -1;
  const todayTodos = todosOnDate(today);
  const todaySchedules = schedulesOnDate(today);
  const overdue = overdueTodos();
  const overdueSch = overdueSchedules();
  const sem = currentSemester();
  const semCourses = sem ? semesterCourses(sem.id) : [];
  const semCredits = semCourses.reduce((s, c) => s + (+c.credit || 0), 0);
  const wk = sem ? currentWeekOf(sem) : null;
  const totalWk = semesterTotalWeeks(sem);
  const weekPct = sem && wk ? Math.max(0, Math.min(100, Math.round(wk / totalWk * 100))) : 0;
  const name = state.profile.name ? '，' + esc(state.profile.name) : '';
  const upcoming = upcomingExams(3);
  const briefTop = sortBriefingItems([...(state.briefing.items || [])]).slice(0, 3);
  const diaryToday = state.diary.filter(d => d.date === today).length;

  const weekFocusMin = focusMinutesThisWeek();
  const hero =
    '<section class="hero"><span class="hero-orbit"></span><span class="hero-ball"></span><div class="hero-left">' +
    '<div class="hero-date tabular">' + '星期' + '一二三四五六日'[weekdayOf(today)-1] + ' · ' + (+today.slice(5,7)) + ' 月 ' + (+today.slice(8,10)) + ' 日</div>' +
    '<h2>' + greeting() + name + '</h2>' +
    '<div class="hero-sem"><span>当前学期：</span>' +
    (sem ? '<button class="hero-chip" data-action="nav" data-view="academics">' + esc(semesterWeekLabel(sem)) + '</button>'
         : '<button class="hero-chip" data-action="semester-new">未设置，去新增</button>') + '</div>' +
    '<div class="row hero-pills"><span class="hero-pill">' + (courses.length ? '今日 ' + courses.length + ' 节课' : '暂无课程') + '</span>' +
    '<span class="hero-pill">' + (overdue.length ? '已逾期 ' + overdue.length + ' 项 · ' : '') + (todayTodos.filter(t=>!t.done).length ? '今日待办 ' + todayTodos.filter(t=>!t.done).length + ' 项' : '暂无今日待办') + '</span>' +
    '<span class="hero-pill">' + (todaySchedules.length ? '今日日程 ' + todaySchedules.length + ' 项' : '暂无日程') + '</span>' +
    '<span class="hero-pill tabular">本周专注 ' + weekFocusMin + ' 分钟</span></div></div>' +
    '<div class="today-courses"><h3>今日课程' + '<span class="spacer"></span>' +
    (courses.length ? '<span class="chip blue tabular">' + courses.length + ' 节</span>' : '<span class="chip blue">无课</span>') + '</h3>' +
    (courses.length
      ? '<div class="course-scroll">' + courses.map((c, i) =>
          '<div class="course-row clickable' + (i === nextIdx ? ' next' : '') + '" data-action="course-detail" data-id="' + c.id + '" title="点击查看课程详情"><span class="per tabular">' + esc(periodStartTime(c.periods)) + '<br>第' + esc(c.periods) + '节</span>' +
          '<span class="grow"><b>' + esc(c.name) + '</b>' + (i === nextIdx ? ' <span class="chip blue">下一节</span>' : '') +
          '<br><span class="muted small">' + esc(c.classroom || '地点待补充') + (c.teacher ? ' · ' + esc(c.teacher) : '') + '</span></span></div>').join('') + '</div>'
      : '<div class="today-empty"><b>今日暂无课程</b><p>导入课表或添加课程后会显示在这里。</p>' +
        '<div class="row"><button class="btn primary" data-action="goto-import">导入课表</button>' +
        '<button class="btn" data-action="' + (sem ? 'course-new' : 'semester-new') + '">添加课程</button></div></div>') +
    '</div></section>';

  const doneToday = todayTodos.filter(t => t.done).length;
  const creditPct = semCredits ? 0 : 0;
  const metrics =
    '<div class="metric-grid">' +
    '<section class="metric-card"><div class="metric-label">今日课程</div><div class="metric-num tabular">' + courses.length + '<span>节</span></div><div class="metric-sub">' + (courses.length ? '下一节 ' + esc((courses[nextIdx]||courses[0]).name) : '暂无课程') + '</div></section>' +
    '<section class="metric-card"><div class="metric-label">本周专注</div><div class="metric-num tabular">' + Math.round(weekFocusMin/60*10)/10 + '<span>小时</span></div><div class="metric-sub">周目标 ' + (state.checkin.goals.weeklyFocusHours || 8) + ' 小时 · 已完成 <b class="tabular">' + Math.min(100, Math.round(weekFocusMin/((state.checkin.goals.weeklyFocusHours||8)*60)*100)) + '%</b></div></section>' +
    '<section class="metric-card"><div class="metric-label">学分进度<span class="spacer"></span><span class="chip blue tabular">' + creditPct + '%</span></div><div class="metric-num tabular">' + semCredits + '<span>/ ' + semCredits + '</span></div><div class="metric-sub">' + (sem ? esc(sem.name || '本学期') : '暂无学分记录') + '</div></section>' +
    '<section class="metric-card"><div class="metric-label">待办完成<span class="spacer"></span><span class="chip blue">今日</span></div><div class="metric-num tabular">' + doneToday + '<span>/ ' + todayTodos.length + ' 件</span></div><div class="metric-sub">' + (todayTodos.length ? '还剩 ' + (todayTodos.length-doneToday) + ' 件' : '暂无待办') + '</div></section>' +
    '</div><h2 class="desk-title">我的桌面</h2>';

  const examCard =
    '<section class="card"><div class="card-head"><h3>' + icon('bell') + '今日日程与提醒</h3><span class="spacer"></span>' +
    '<button class="btn sm" data-action="schedule-new">' + icon('plus') + '添加日程</button>' +
    '<button class="btn sm ghost" data-action="nav" data-view="calendar">日历</button></div>' +
    (overdueSch.length ? '<h4 class="muted small" style="margin:6px 0 4px;color:var(--danger)">已逾期日程（打钩完成或删除后消失）</h4>' +
      overdueSch.map(x => scheduleRowHtml(x, true)).join('') : '') +
    (todaySchedules.length ? (overdueSch.length ? '<h4 class="muted small" style="margin:14px 0 4px">今日日程</h4>' : '') + todaySchedules.map(x => scheduleRowHtml(x, false)).join('')
      : (overdueSch.length ? '' : '<p class="muted small">今天没有日程。日程只是提醒，不会进待办。</p>')) +
    (upcoming.length ? '<h4 class="muted small" style="margin:14px 0 4px">临近考试（提醒）</h4>' +
      upcoming.map(e => examRowHtml(e, false)).join('') : '') +
    '</section>';

  const cardsAll =
    '<div class="dash-grid">' +
    '<section class="card" data-mod="todos"><div class="card-head"><h3>' + icon('check-square') + '今日待办</h3><span class="spacer"></span>' +
    '<button class="btn sm" data-action="todo-new">' + icon('plus') + '添加待办</button></div>' +
    (overdue.length ? '<div class="notice amber" style="margin-bottom:8px">' + icon('alert') + '<span><b>' + overdue.length + ' 项已逾期未完成</b>，勾选完成才会消失</span></div>' +
      overdue.map(todoRowHtml).join('') +
      (todayTodos.length ? '<h4 class="muted small" style="margin:14px 0 4px">今日待办</h4>' : '') : '') +
    (todayTodos.length ? todayTodos.map(todoRowHtml).join('') : (overdue.length ? '' : emptyHtml('check-square', '今天没有待办'))) +
    '</section>' +

    focusCardHtml(true) +

    '<section class="card" data-mod="ai"><div class="card-head"><h3>' + icon('sparkles') + 'AI 规划</h3></div>' +
    (aiConfigured()
      ? '<label class="f"><span>模型</span><select data-change="ai-model">' + modelOptionsHtml(activeModel()) + '</select></label>' +
        '<div class="row" style="margin-top:12px"><button class="btn primary" data-action="ai-plan" ' + (ui.aiBusy ? 'disabled' : '') + '>' + icon('sparkles') + (ui.aiBusy ? '生成中…' : '生成今日规划') + '</button></div>' +
        '<p class="muted small" style="margin-top:10px">生成后先预览，确认才加入待办。</p>'
      : '<div class="notice amber">' + icon('alert') + '<span>AI 未配置。去后台填 Base URL、Key 并选模型后可用。</span></div>' +
        '<div class="row" style="margin-top:12px"><button class="btn" data-action="open-admin">去后台配置</button></div>') +
    '</section>' +

    '<section class="card" data-mod="diary"><div class="card-head"><h3>' + icon('pen') + '日记一角</h3><span class="spacer"></span>' +
    '<button class="btn sm ghost" data-action="nav" data-view="diary">全部</button></div>' +
    (state.settings.privacy
      ? '<div class="row">' + icon('lock') + '<span>隐私模式已开启 · 共 <b class="tabular">' + state.diary.length + '</b> 篇，今天 ' + diaryToday + ' 篇</span></div>'
      : state.diary.length
        ? (() => { const d = [...state.diary].sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
            return '<b>' + esc(d.title || '无标题') + '</b><p class="muted small" style="margin-top:6px">' + esc((d.body || '').slice(0, 90)) + ((d.body || '').length > 90 ? '…' : '') + '</p>' +
              '<div class="row" style="margin-top:10px"><span class="chip">' + esc(fmtDateCN(d.date)) + '</span>' + (d.mood ? '<span class="chip">' + esc(d.mood) + '</span>' : '') + '</div>'; })()
        : emptyHtml('pen', '还没有日记', '<button class="btn sm primary" data-action="diary-new">写一篇</button>')) +
    '</section>' +

    '<section class="card" data-mod="academics"><div class="card-head"><h3>' + icon('book') + '学业进度</h3><span class="spacer"></span>' +
    '<button class="btn sm ghost" data-action="nav" data-view="academics">学业</button></div>' +
    (sem
      ? '<div class="row"><span class="grow">' + esc(semesterWeekLabel(sem)) + ' / 共 ' + totalWk + ' 周</span><b class="tabular">' + weekPct + '%</b></div>' +
        '<div class="progress" style="margin:10px 0 14px"><i style="width:' + weekPct + '%"></i></div>' +
        '<div class="row"><div class="stat grow"><b class="tabular">' + semCourses.length + '</b><span>本学期课程</span></div>' +
        '<div class="stat grow"><b class="tabular">' + semCredits + '</b><span>本学期学分</span></div></div>'
      : emptyHtml('book', '尚未创建学期', '<button class="btn sm primary" data-action="goto-import">导入课表</button>')) +
    '</section>' +

    '<section class="card" data-mod="briefing"><div class="card-head"><h3>' + icon('newspaper') + '早报精选</h3><span class="spacer"></span>' +
    '<button class="btn sm ghost" data-action="nav" data-view="briefing">早报</button></div>' +
    (briefTop.length
      ? briefTop.map(it => '<div class="list-item"><span class="grow">' + esc(it.title) + '<br><span class="muted tiny">' + esc(it.source || '') + '</span></span></div>').join('')
      : emptyHtml('newspaper', '尚未抓取早报', '<button class="btn sm" data-action="nav" data-view="briefing">去刷新</button>')) +
    '</section></div>';

  const cards = cardsAll.replace(/<section class="card" data-mod="(\w+)">[\s\S]*?(?=<section class="card" data-mod=|<\/div>$)/g,
    (m, mod) => moduleVisible(mod) ? m : '');
  return '<div class="page wide">' + hero + metrics + (moduleVisible('calendar') ? examCard : '') + cards +
    (moduleVisible('academics') ? weekTableHtml() : '') + '</div>';
}
function weekTableHtml() {
  const sem = currentSemester();
  const today = todayStr();
  const monday = addDays(today, -(weekdayOf(today) - 1));
  const wk = sem ? currentWeekOf(sem) : null;
  let periodsSet = new Set();
  if (sem) semesterCourses(sem.id).forEach(c => { const m = /(\d+)\s*[-~]\s*(\d+)/.exec(c.periods || ''); if (m) periodsSet.add(m[1] + '-' + m[2]); else if (c.periods) periodsSet.add(String(c.periods)); });
  const periods = [...periodsSet].sort((a, b) => parseInt(a) - parseInt(b));
  if (!periods.length) periods.push('1-2', '3-4', '5-6', '7-8', '9-10');
  const colgroup = '<colgroup><col class="wt-period">' +
    '<col class="wt-weekday">'.repeat(5) + '<col class="wt-weekend">'.repeat(2) + '</colgroup>';
  const head = '<tr><th>节次</th>' + [1, 2, 3, 4, 5, 6, 7].map(wd => {
    const ds = addDays(monday, wd - 1);
    return '<th' + (ds === today ? ' style="color:var(--accent-text)"' : '') + '>' + WEEKDAY_CN[wd] + '<br><span class="tabular muted">' + ds.slice(5) + '</span></th>';
  }).join('') + '</tr>';
  const body = periods.map(p => '<tr><th class="tabular">第' + esc(p) + '节<br><span class="muted">' + esc(periodStartTime(p)) + '</span></th>' +
    [1, 2, 3, 4, 5, 6, 7].map(wd => {
      const ds = addDays(monday, wd - 1);
      const cs = sem ? semesterCourses(sem.id).filter(c => +c.weekday === wd && String(c.periods) === p && weekMatches(c.weeks, wk)) : [];
      const exams = wd ? examsOnDate(ds) : [];
      return '<td' + (ds === today ? ' class="today-col"' : '') + '>' +
        cs.map(c => '<div class="week-cell-course clickable" data-action="course-detail" data-id="' + c.id + '" title="点击查看课程详情"><b>' + esc(c.name) + '</b><br><span class="course-loc">' + esc(c.classroom || '地点待补充') + '</span></div>').join('') +
        (p === periods[0] ? exams.map(e => '<div class="cal-tag exam">考试 ' + esc(e.courseName) + (e.startTime ? ' ' + esc(e.startTime) : '') + '</div>').join('') +
          schedulesOnDate(ds).map(x => '<div class="cal-tag schedule' + (x.done ? ' done' : '') + ' clickable" data-action="schedule-toggle" data-id="' + x.id + '" title="' + (x.done ? '已完成，点击取消' : '点击标记完成') + '">' + (x.done ? '✓ ' : '') + esc(x.time ? x.time + ' ' : '') + esc(x.title) + '</div>').join('') : '') +
        '</td>';
    }).join('') + '</tr>').join('');
  return '<section class="card"><div class="card-head"><h3>' + icon('layers') + '整周课表</h3>' +
    (wk && wk > 0 ? '<span class="chip blue">第 ' + wk + ' 周</span>' : '') +
    '<span class="spacer"></span><button class="btn sm" data-action="goto-import">' + icon('upload') + '导入课表</button></div>' +
    (sem ? '<div style="overflow-x:auto"><table class="week-table">' + colgroup + head + body + '</table></div>'
         : emptyHtml('calendar', '导入课表后这里显示整周安排', '<button class="btn sm primary" data-action="goto-import">导入课表</button>')) +
    '</section>';
}

/* ================= calendar ================= */

/* ================= import undo snapshot ================= */
function cloneForImportSnapshot() {
  const copy = JSON.parse(JSON.stringify(state));
  delete copy.lastImportSnapshot;
  if (copy.ai) copy.ai.apiKey = '';
  if (copy.settings) { copy.settings.privacyPasswordHash = ''; copy.settings.privacySalt = ''; copy.settings.resetPasswordHash = ''; copy.settings.resetSalt = ''; copy.settings.activated = false; copy.settings.activatedAt = ''; copy.settings.inviteHash = ''; }
  return copy;
}
function takeImportSnapshot(type, label) {
  state.lastImportSnapshot = { at: new Date().toISOString(), type, label, data: cloneForImportSnapshot() };
}
function fmtSnapshotTime(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return String(iso || '');
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
}
function importSnapshotInfo() {
  const snap = state.lastImportSnapshot;
  if (!snap) return '';
  return fmtSnapshotTime(snap.at) + ' · ' + (snap.label || (snap.type === 'exam' ? '导入考试安排' : '导入课表'));
}
function undoLastImport() {
  const snap = state.lastImportSnapshot;
  if (!snap) { toast('暂无可撤回的导入', true); return; }
  confirmModal('撤回上次导入',
    '将恢复到 ' + esc(importSnapshotInfo()) + ' 导入前的状态：课程、考试、日程、待办等数据整体回到导入前（保留本机 API Key、隐私密码与二级密码）。导入之后做的其他修改也会一并回到当时。确认撤回？',
    '确认撤回', () => {
      const keepKey = state.ai.apiKey;
      const keepHash = state.settings.privacyPasswordHash;
      const keepSalt = state.settings.privacySalt;
      const keepResetHash = state.settings.resetPasswordHash;
      const keepResetSalt = state.settings.resetSalt;
      const keepPrivacy = state.settings.privacy;
      const label = importSnapshotInfo();
      state = normalizeState(JSON.parse(JSON.stringify(snap.data)));
      state.ai.apiKey = keepKey;
      state.settings.privacyPasswordHash = keepHash;
      state.settings.privacySalt = keepSalt;
      state.settings.resetPasswordHash = keepResetHash;
      state.settings.resetSalt = keepResetSalt;
      state.settings.privacy = keepPrivacy;
      state.lastImportSnapshot = null;
      ui.importPreview = null; ui.examPreview = null;
      ui.importMsg = '已撤回导入（' + label + '），数据已恢复到导入前。';
      ui.adminMsg = ui.importMsg; ui.adminMsgErr = false;
      saveState(); render();
      toast('已撤回这次导入，恢复到导入前');
    }, true);
}
function undoImportNoticeHtml() {
  if (!state.lastImportSnapshot) return '';
  return '<div class="notice amber" style="margin-bottom:12px">' + icon('restore') +
    '<span>导错了可以撤回：上次导入 ' + esc(importSnapshotInfo()) + '，撤回后恢复到导入前。</span>' +
    '<button class="btn sm" data-action="import-undo">' + icon('restore') + '撤回这次导入</button></div>';
}
function importSectionHtml() {
  if (!ui.importOpen) {
    return '<div class="row"><button class="btn" data-action="import-toggle">' + icon('upload') + '导入课表 / 考试安排</button></div>';
  }
  return '<section class="card"><div class="card-head"><h3>' + icon('upload') + '导入</h3>' +
    '<div class="pill-tabs"><button class="' + (ui.importTab === 'course' ? 'active' : '') + '" data-action="import-tab" data-tab="course">导入课表</button>' +
    '<button class="' + (ui.importTab === 'exam' ? 'active' : '') + '" data-action="import-tab" data-tab="exam">导入考试安排</button></div>' +
    '<span class="spacer"></span><button class="btn sm ghost" data-action="import-toggle">收起</button></div>' +
    (ui.importMsg ? '<div class="notice amber" style="margin-bottom:12px">' + icon('info') + '<span>' + esc(ui.importMsg) + '</span></div>' : '') +
    undoImportNoticeHtml() +
    (ui.importTab === 'course' ? courseImportHtml() : examImportHtml()) + '</section>';
}
function courseImportHtml() {
  if (ui.importPreview) return coursePreviewHtml();
  const sem = currentSemester();
  const missingRoom = sem ? semesterCourses(sem.id).filter(c => !String(c.classroom || '').trim()).length : 0;
  const banner = missingRoom
    ? '<div class="notice amber" style="margin-bottom:12px">' + icon('alert') + '<span>当前学期有 <b>' + missingRoom + ' 条课程还没有地点</b>。重新上传课表 PDF 即可：地点会自动识别并补齐到已有课程（不重复建课、保留备注和学分），导入后课表直接显示，不用手动填。</span></div>'
    : '';
  return banner + '<div class="dropzone" id="dropzone">' + icon('file') +
    '<div><b>上传课表 PDF 或课表图片（jpg/png）</b>，或 CSV / ICS / 文本文件</div><div class="small">图片用后台配置的 AI 模型视觉识别；识别后先预览，逐行可改，确认才写入</div>' +
    (ui.importBusy ? '<div class="notice blue" style="margin-top:10px">' + icon('refresh') + '<span>正在用 AI 识别图片，请稍等…</span></div>' : '') +
    '<button class="btn primary" data-action="pick-course-file">选择文件</button></div>' +
    '<div style="margin-top:14px"><label class="f"><span>或粘贴文本（每行一门：周几,节次,课程,周次,教室,教师）</span>' +
    '<textarea id="paste-course" placeholder="1,1-2,高等数学,1-16周,A101,张老师"></textarea></label>' +
    '<div class="row" style="margin-top:10px"><button class="btn" data-action="parse-paste-course">解析粘贴内容</button></div></div>';
}
function examImportHtml() {
  if (ui.examPreview) return examPreviewHtml();
  return '<div class="dropzone" id="dropzone">' + icon('file') +
    '<div><b>上传考试安排 xlsx</b>，或同表头 CSV</div>' +
    '<div class="small">表头：课程名称 | 考试时间 | 考试地点 | 考试校区 | 考试名称 | 考试方式 | 场地简称</div>' +
    '<button class="btn primary" data-action="pick-exam-file">选择文件</button></div>' +
    '<p class="muted small" style="margin-top:10px">识别后先预览，逐行可改，确认才写入；与已有考试重复的自动跳过。</p>';
}
function coursePreviewHtml() {
  const p = ui.importPreview;
  const rows = p.rows.map((r, i) =>
    '<tr><td><select data-preview="weekday" data-i="' + i + '">' + [1, 2, 3, 4, 5, 6, 7].map(w => '<option value="' + w + '"' + (+r.weekday === w ? ' selected' : '') + '>' + WEEKDAY_CN[w] + '</option>').join('') + '</select></td>' +
    '<td><input type="text" data-preview="periods" data-i="' + i + '" value="' + esc(r.periods) + '"></td>' +
    '<td><input type="text" data-preview="course" data-i="' + i + '" value="' + esc(r.course) + '"></td>' +
    '<td><input type="text" data-preview="weeks" data-i="' + i + '" value="' + esc(r.weeks) + '"></td>' +
    '<td><input type="text" data-preview="classroom" data-i="' + i + '" value="' + esc(r.classroom) + '"></td>' +
    '<td><input type="text" data-preview="teacher" data-i="' + i + '" value="' + esc(r.teacher) + '"></td>' +
    '<td><input type="number" min="0" step="0.5" data-preview="credit" data-i="' + i + '" value="' + (+r.credit || 0) + '"></td>' +
    '<td><button class="icon-btn sm" data-action="preview-del" data-i="' + i + '">' + icon('trash') + '</button></td></tr>').join('');
  const withRoom = p.rows.filter(r => String(r.classroom || '').trim()).length;
  const roomNotice = withRoom
    ? '<div class="notice green" style="margin-bottom:12px">' + icon('check') + '<span><b>教室/地点已自动识别 ' + withRoom + ' / ' + p.rows.length + ' 条</b>（见下方「教室」列），确认导入后整周课表直接显示地点，已有课程会自动补齐，不用手动填写。' +
      (p.textCount != null ? '文本段 ' + p.textCount + '。' : '') + '与已有课程重复的不会重复建课，备注、学分保留。</span></div>'
    : '<div class="notice amber" style="margin-bottom:12px">' + icon('alert') + '<span>识别到 ' + p.rows.length + ' 条安排，但教室列为空：这份文件里可能没有地点信息。确认导入后可在课程详情里补填（兜底）。</span></div>';
  return roomNotice +
    '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>星期</th><th>节次</th><th>课程</th><th>周次</th><th>教室</th><th>教师</th><th>学分</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<div class="row" style="margin-top:12px"><button class="btn sm" data-action="preview-add">' + icon('plus') + '新增一行</button></div>' +
    '<div class="form-grid" style="margin-top:14px">' +
    '<label class="f"><span>导入到（默认当前学期，自动补齐地点）</span><select id="import-target">' +
    [...state.semesters].sort((a, b) => (b.id === state.currentSemesterId) - (a.id === state.currentSemesterId))
      .map(s => '<option value="' + s.id + '"' + (s.id === state.currentSemesterId ? ' selected' : '') + '>' + esc(s.name) + (s.id === state.currentSemesterId ? '（当前学期）' : '') + '</option>').join('') +
    '<option value="__new__">新建学期</option></select></label>' +
    '<label class="f"><span>新学期名称（新建时）</span><input type="text" id="import-semester-name" value="' + esc(p.semesterName || '') + '" placeholder="如 2025-2026 春季学期"></label>' +
    '<label class="f"><span>开学日期（新建时）</span><input type="date" id="import-start-date"></label>' +
    '<label class="f"><span>授课周数（新建时）</span><input type="number" id="import-teaching-weeks" value="16" min="1" max="30"></label>' +
    '<label class="f"><span>考试周数（新建时，可 0）</span><input type="number" id="import-exam-weeks" value="2" min="0" max="10"></label></div>' +
    '<div class="row" style="margin-top:14px"><label class="check"><input type="checkbox" id="import-set-current" checked>设为当前学期</label><span class="spacer grow"></span>' +
    '<button class="btn" data-action="preview-cancel">取消</button>' +
    '<button class="btn primary" data-action="preview-confirm">确认导入 ' + p.rows.length + ' 条</button></div>';
}
function examPreviewHtml() {
  const rows = ui.examPreview.map((r, i) =>
    '<tr><td><input type="text" data-exam-preview="courseName" data-i="' + i + '" value="' + esc(r.courseName) + '"></td>' +
    '<td><input type="date" data-exam-preview="date" data-i="' + i + '" value="' + esc(r.date) + '"></td>' +
    '<td><input type="time" data-exam-preview="startTime" data-i="' + i + '" value="' + esc(r.startTime) + '"></td>' +
    '<td><input type="time" data-exam-preview="endTime" data-i="' + i + '" value="' + esc(r.endTime) + '"></td>' +
    '<td><input type="text" data-exam-preview="location" data-i="' + i + '" value="' + esc(r.location) + '"></td>' +
    '<td><input type="text" data-exam-preview="campus" data-i="' + i + '" value="' + esc(r.campus) + '"></td>' +
    '<td><input type="text" data-exam-preview="examName" data-i="' + i + '" value="' + esc(r.examName) + '"></td>' +
    '<td><input type="text" data-exam-preview="method" data-i="' + i + '" value="' + esc(r.method) + '"></td>' +
    '<td><input type="text" data-exam-preview="venue" data-i="' + i + '" value="' + esc(r.venue) + '"></td>' +
    '<td><button class="icon-btn sm" data-action="exam-preview-del" data-i="' + i + '">' + icon('trash') + '</button></td></tr>').join('');
  return '<div class="notice blue" style="margin-bottom:12px">' + icon('info') + '<span>识别到 ' + ui.examPreview.length + ' 条考试。逐行核对后确认导入，重复的自动跳过。</span></div>' +
    '<div class="tbl-wrap"><table class="tbl" style="min-width:1080px"><thead><tr><th>课程名称</th><th>日期</th><th>开始</th><th>结束</th><th>考试地点</th><th>考试校区</th><th>考试名称</th><th>考试方式</th><th>场地简称</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<div class="row" style="margin-top:14px"><button class="btn sm" data-action="exam-preview-add">' + icon('plus') + '新增一行</button><span class="grow"></span>' +
    '<button class="btn" data-action="exam-preview-cancel">取消</button>' +
    '<button class="btn primary" data-action="exam-preview-confirm">确认导入 ' + ui.examPreview.length + ' 条</button></div>';
}
function calendarHtml() {
  const y = ui.calYear, m = ui.calMonth;
  const head =
    '<div class="card-head" style="margin:0"><h2 style="font-size:18px">' + y + ' 年 ' + (m + 1) + ' 月</h2>' +
    '<button class="icon-btn sm" data-action="cal-prev">' + icon('chevron-left') + '</button>' +
    '<button class="icon-btn sm" data-action="cal-next">' + icon('chevron-right') + '</button>' +
    '<button class="btn sm" data-action="cal-today">今天</button><span class="spacer"></span>' +
    '<div class="pill-tabs"><button class="' + (ui.calMode === 'month' ? 'active' : '') + '" data-action="cal-mode" data-mode="month">月历</button>' +
    '<button class="' + (ui.calMode === 'year' ? 'active' : '') + '" data-action="cal-mode" data-mode="year">年日历</button></div></div>';

  let calBody = '';
  if (ui.calMode === 'year') {
    calBody = '<div class="year-grid">' + Array.from({ length: 12 }, (_, mm) => {
      const first = new Date(y, mm, 1);
      const lead = (first.getDay() + 6) % 7;
      const days = new Date(y, mm + 1, 0).getDate();
      let cells = '<span></span>'.repeat(lead);
      for (let d = 1; d <= days; d++) {
        const ds = y + '-' + pad2(mm + 1) + '-' + pad2(d);
        const hasExam = examsOnDate(ds).length > 0;
        const has = coursesOnDate(ds).length || todosOnDate(ds).length || schedulesOnDate(ds).length;
        cells += '<button class="' + (hasExam ? 'has-exam' : has ? 'has' : '') + (ds === todayStr() ? ' today' : '') +
          '" data-action="cal-pick" data-date="' + ds + '">' + d + '</button>';
      }
      return '<div class="mini-month"><h4>' + (mm + 1) + ' 月</h4><div class="mini-days">' + cells + '</div></div>';
    }).join('') + '</div>';
  } else {
    const first = new Date(y, m, 1);
    const lead = (first.getDay() + 6) % 7;
    const startDs = dateStr(new Date(y, m, 1 - lead));
    let cells = [1, 2, 3, 4, 5, 6, 7].map(w => '<div class="cal-head">' + WEEKDAY_CN[w] + '</div>').join('');
    for (let i = 0; i < 42; i++) {
      const ds = addDays(startDs, i);
      const d = parseDate(ds);
      const cs = coursesOnDate(ds), ts = todosOnDate(ds), es = examsOnDate(ds), xs = schedulesOnDate(ds), fm = focusMinutesOn(ds);
      const tags = [
        ...es.map(e => '<span class="cal-tag exam">考试 ' + esc(e.courseName) + (e.startTime ? ' ' + esc(e.startTime) : '') + '</span>'),
        ...xs.slice(0, 2).map(x => '<span class="cal-tag schedule' + (x.done ? ' done' : '') + '">' + (x.done ? '✓ ' : '') + esc(x.time ? x.time + ' ' : '') + esc(x.title) + '</span>'),
        ...cs.slice(0, 2).map(c => '<span class="cal-tag course">' + esc(periodStartTime(c.periods)) + ' ' + esc(c.name) + '</span>'),
        ...(cs.length > 2 ? ['<span class="cal-tag course">+' + (cs.length - 2) + ' 节课</span>'] : []),
        ...ts.slice(0, 2).map(t => '<span class="cal-tag todo' + (t.done ? ' done' : '') + '">' + esc(t.title) + '</span>'),
        ...(fm ? ['<span class="cal-tag focus">专注 ' + fm + ' 分钟</span>'] : [])
      ].slice(0, 4).join('');
      cells += '<button class="cal-cell' + (d.getMonth() !== m ? ' other' : '') + (weekdayOf(ds) >= 6 ? ' weekend' : '') +
        (ds === ui.selectedDate ? ' selected' : '') + (ds === todayStr() ? ' today' : '') +
        '" data-action="cal-pick" data-date="' + ds + '"><span class="dnum"><span class="n tabular">' + d.getDate() + '</span>' +
        (es.length ? '<span class="chip red" style="min-height:20px;padding:1px 7px">考试</span>' : '') + '</span>' + tags + '</button>';
    }
    calBody = '<div class="cal-grid">' + cells + '</div>';
  }

  const sel = ui.selectedDate;
  const selCourses = coursesOnDate(sel), selTodos = todosOnDate(sel), selExams = examsOnDate(sel), selSchedules = schedulesOnDate(sel);
  const deadlines = state.todos.filter(t => !t.done && t.date)
    .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))).slice(0, 8);
  const nearExams = upcomingExams(4);
  const nearSchedules = [...overdueSchedules(), ...upcomingSchedules(6)];
  const tomorrowCourses = coursesOnDate(addDays(todayStr(), 1));

  const bottom =
    '<div class="grid c3">' +
    '<section class="card"><div class="card-head"><h3>' + icon('calendar') + esc(fmtDateCN(sel)) + '安排</h3></div>' +
    (selExams.length ? selExams.map(e => examRowHtml(e, true)).join('') : '') +
    (selCourses.length ? selCourses.map(c => '<div class="list-item clickable" data-action="course-detail" data-id="' + c.id + '" title="点击查看课程详情"><span class="chip blue tabular">' + esc(periodStartTime(c.periods)) + ' 第' + esc(c.periods) + '节</span>' +
      '<span class="grow"><b>' + esc(c.name) + '</b><br><span class="muted small">' + esc(c.classroom || '地点待补充') + (c.teacher ? ' · ' + esc(c.teacher) : '') + '</span></span></div>').join('') : '') +
    (selSchedules.length ? '<h4 class="muted small" style="margin:14px 0 4px">日程（只是提醒，不进待办）</h4>' +
      selSchedules.map(x => scheduleRowHtml(x, false)).join('') : '') +
    (selTodos.length ? '<h4 class="muted small" style="margin:14px 0 4px">待办（要做的事，可勾选）</h4>' +
      selTodos.map(todoRowHtml).join('') : '') +
    (!selExams.length && !selCourses.length && !selTodos.length && !selSchedules.length ? emptyHtml('calendar', '这天没有安排') : '') +
    '<div style="border-top:1px solid var(--border);margin-top:12px;padding-top:14px">' +
    '<div class="row"><button class="btn' + (ui.calAddOpen === 'schedule' ? ' primary' : '') + '" data-action="cal-add-toggle" data-kind="schedule">' + icon('plus') + '添加日程</button>' +
    '<button class="btn' + (ui.calAddOpen === 'todo' ? ' primary' : '') + '" data-action="cal-add-toggle" data-kind="todo">' + icon('plus') + '添加待办</button></div>' +
    '<p class="muted small" style="margin-top:8px">点按钮展开对应表单，再点一次收起，避免填错。</p></div>' +
    (ui.calAddOpen === 'schedule' ? '<div style="border-top:1px solid var(--border);margin-top:12px;padding-top:14px">' +
    '<h4 style="margin-bottom:8px">' + icon('bell') + ' 添加日程</h4>' +
    '<p class="muted small" style="margin-bottom:10px">某个时间点的安排，只是提醒，不会出现在待办里。</p>' +
    '<div class="form-grid"><label class="f" style="grid-column:1/-1"><span>日程标题</span><input type="text" id="cal-schedule-title" placeholder="如 去医院复查"></label>' +
    '<label class="f"><span>时间</span><input type="time" id="cal-schedule-time"></label>' +
    '<label class="f"><span>提醒</span><select id="cal-schedule-remind">' +
    Object.keys(REMIND_LABELS).map(k => '<option value="' + k + '"' + (k === 'ontime' ? ' selected' : '') + '>' + REMIND_LABELS[k] + '</option>').join('') +
    '</select></label></div>' +
    '<div class="row" style="margin-top:10px"><button class="btn primary" data-action="cal-add-schedule">' + icon('plus') + '加入日程</button></div></div>' : '') +
    (ui.calAddOpen === 'todo' ? '<div style="border-top:1px solid var(--border);margin-top:16px;padding-top:14px">' +
    '<h4 style="margin-bottom:8px">' + icon('check-square') + ' 添加待办</h4>' +
    '<p class="muted small" style="margin-bottom:10px">要做的事，可勾选完成，进待办列表。</p>' +
    '<div class="form-grid"><label class="f" style="grid-column:1/-1"><span>待办标题</span><input type="text" id="cal-todo-title" placeholder="待办标题"></label>' +
    '<label class="f"><span>截止时间</span><input type="time" id="cal-todo-time"></label>' +
    '<label class="f"><span>优先级</span><select id="cal-todo-priority"><option value="high">高</option><option value="mid" selected>中</option><option value="low">低</option></select></label></div>' +
    '<div class="row" style="margin-top:10px"><button class="btn" data-action="cal-add-todo">' + icon('plus') + '加入待办</button></div></div>' : '') + '</section>' +

    '<section class="card"><div class="card-head"><h3>' + icon('bell') + '临近提醒与截止</h3></div>' +
    (nearSchedules.length ? '<h4 class="muted small" style="margin:6px 0 4px">日程提醒</h4>' +
      nearSchedules.map(x => scheduleRowHtml(x, true)).join('') : '') +
    (nearExams.length ? '<h4 class="muted small" style="margin:14px 0 4px">考试提醒</h4>' +
      nearExams.map(e => examRowHtml(e, false)).join('') : '') +
    (deadlines.length ? '<h4 class="muted small" style="margin:14px 0 4px">待办截止</h4>' : '') +
    (deadlines.length ? deadlines.map(t => '<div class="list-item"><span class="prio ' + esc(t.priority || 'mid') + '"></span><span class="grow">' + esc(t.title) +
      '<br><span class="muted small tabular">' + esc(fmtDateCN(t.date)) + (t.time ? ' ' + esc(t.time) : '') + '</span></span>' +
      '<span class="chip ' + (daysUntil(t.date) <= 1 ? 'red' : 'amber') + '">' + (daysUntil(t.date) < 0 ? '已逾期 ' + (-daysUntil(t.date)) + ' 天' : daysUntil(t.date) === 0 ? '今天' : daysUntil(t.date) + ' 天后') + '</span></div>').join('')
      : (!nearExams.length && !nearSchedules.length ? emptyHtml('clock', '没有临近的提醒或截止事项') : '')) +
    '</section>' +

    '<section class="card"><div class="card-head"><h3>' + icon('book') + '课程提醒</h3></div>' +
    '<p class="muted small">明天 ' + esc(fmtDateCN(addDays(todayStr(), 1))) + '</p>' +
    (tomorrowCourses.length ? tomorrowCourses.map(c => '<div class="list-item clickable" data-action="course-detail" data-id="' + c.id + '" title="点击查看课程详情"><span class="chip blue tabular">' + esc(periodStartTime(c.periods)) + '</span>' +
      '<span class="grow"><b>' + esc(c.name) + '</b><br><span class="muted small">' + esc(c.classroom || '地点待补充') + (c.teacher ? ' · ' + esc(c.teacher) : '') + '</span></span></div>').join('')
      : emptyHtml('book', '明天没有课')) +
    '</section></div>';

  return '<div class="page wide">' + importSectionHtml() +
    '<section class="card">' + head + '<div style="margin-top:14px">' + calBody + '</div></section>' + bottom + '</div>';
}

/* ================= todos ================= */
/* 专注卡：工作台与「待办与专注」页共用同一张卡。
   clickable=true（工作台）时整卡可点，跳到待办与专注页的专注区；
   卡内按钮各自带 data-action，点击时 closest 取最内层，不会和整卡冲突。 */
function focusCardHtml(clickable) {
  const today = todayStr();
  return '<section class="card focus-card' + (clickable ? ' clickable' : '') + '" id="focus-card" data-mod="focus"' +
    (clickable ? ' data-action="goto-focus" title="点击打开待办与专注"' : '') + '>' +
    '<div class="card-head"><h3>' + icon('timer') + '专注</h3><span class="spacer"></span>' +
    '<button class="btn sm ghost" data-action="focus-full">整页</button></div>' +
    '<div class="row"><div class="stat grow"><b class="tabular">' + focusMinutesOn(today) + '<span class="small muted"> 分钟</span></b><span>今日专注</span></div>' +
    '<div class="stat grow"><b class="tabular">' + state.focus.records.length + '</b><span>累计次数</span></div></div>' +
    '<div class="preset-row" style="justify-content:flex-start;margin-top:14px">' +
    [15, 25, 45, 60].map(m => '<button class="btn sm' + (state.focus.minutes === m ? ' primary' : '') + '" data-action="focus-preset" data-min="' + m + '">' + m + ' 分</button>').join('') +
    '<button class="btn sm primary" data-action="start-focus">' + icon('play') + '开始</button></div></section>';
}

function addFocusRecord(minutes) {
  const now = new Date();
  state.focus.records.push({ id: uid(), date: todayStr(), minutes: minutes,
    note: ui.focusNote.trim(), time: pad2(now.getHours()) + ':' + pad2(now.getMinutes()) });
}
const FOCUS_COLORS = ['#4f8cff', '#34c759', '#ff9f0a', '#bf5af2', '#ff6482', '#64d2ff', '#ffd60a', '#30d158'];
function focusDonutHtml() {
  const today = todayStr();
  const recs = state.focus.records.filter(r => r.date === today);
  const total = recs.reduce((a, r) => a + (+r.minutes || 0), 0);
  const R = 52, C = 2 * Math.PI * R;
  let acc = 0;
  const segs = total ? recs.map((r, i) => {
    const frac = (+r.minutes || 0) / total;
    const seg = '<circle cx="70" cy="70" r="' + R + '" fill="none" stroke="' + FOCUS_COLORS[i % FOCUS_COLORS.length] +
      '" stroke-width="18" stroke-dasharray="' + Math.max(0, frac * C - 2) + ' ' + C + '" stroke-dashoffset="' + (-acc * C) +
      '" transform="rotate(-90 70 70)"><title>' + esc(r.note || '专注') + ' · ' + (+r.minutes || 0) + ' 分钟</title></circle>';
    acc += frac;
    return seg;
  }).join('') : '<circle cx="70" cy="70" r="' + R + '" fill="none" stroke="var(--border)" stroke-width="18"/>';
  return '<div class="focus-donut-wrap clickable" data-action="focus-donut-open" title="点击查看专注详情"><div class="focus-donut">' +
    '<svg viewBox="0 0 140 140" width="140" height="140" role="img" aria-label="今日专注构成">' + segs + '</svg>' +
    '<div class="focus-donut-center"><b class="tabular">' + total + '</b><span>今日分钟</span></div></div>' +
    '<div class="focus-donut-legend">' +
    (recs.length ? recs.map((r, i) =>
      '<div class="focus-legend-row"><i style="background:' + FOCUS_COLORS[i % FOCUS_COLORS.length] + '"></i>' +
      '<span class="grow">' + esc(r.note || '专注') + (r.time ? '<span class="muted small"> · ' + esc(r.time) + '</span>' : '') + '</span>' +
      '<b class="tabular">' + (+r.minutes || 0) + ' 分</b></div>').join('')
      : '<p class="muted small">今天还没有专注记录，完成一次后这里会画成一个圆。</p>') +
    '</div></div>';
}
/* 「待办与专注」页左侧大专注区：方法卡 + 预设 + 开始 */
function focusPanelHtml() {
  const today = todayStr();
  const method = FOCUS_METHODS.find(m => m.id === state.focus.method) || null;
  return '<section class="card focus-panel" id="focus-card" data-mod="focus">' +
    '<div class="card-head"><h3>' + icon('timer') + '专注</h3>' +
    (method ? '<span class="chip blue">' + esc(method.name) + ' · ' + method.work + '+' + method.rest + '</span>' : '') +
    '<span class="spacer"></span><button class="btn sm ghost" data-action="focus-full">整页</button></div>' +
    focusModeToggleHtml() +
    '<div class="focus-panel-hero"><div class="focus-panel-time tabular" id="focus-panel-time">' +
    ((ui.focusRunning || (focusMode() === 'up' ? ui.focusElapsed > 0 : ui.focusLeft < ui.focusTotal))
      ? focusTimeText()
      : (focusMode() === 'up' ? '正计时' : state.focus.minutes + '<span>分钟</span>')) + '</div>' +
    '<div class="row focus-panel-stats"><div class="stat"><b class="tabular">' + focusMinutesOn(today) + '<span class="small muted"> 分钟</span></b><span>今日专注</span></div>' +
    '<div class="stat"><b class="tabular">' + state.focus.records.length + '</b><span>累计次数</span></div></div></div>' +
    focusDonutHtml() +
    '<h4 class="muted small focus-methods-title">推荐专注方法</h4>' +
    '<div class="focus-methods">' + FOCUS_METHODS.map(m =>
      '<button class="focus-method' + (state.focus.method === m.id ? ' selected' : '') + '" data-action="focus-method" data-method="' + m.id + '" aria-pressed="' + (state.focus.method === m.id) + '">' +
      '<span class="focus-method-top"><b>' + esc(m.name) + '</b><span class="chip tabular">' + m.work + '+' + m.rest + '</span></span>' +
      '<span class="focus-method-scene">' + esc(m.scene) + '</span></button>').join('') + '</div>' +
    '<div class="preset-row focus-panel-presets">' +
    [15, 25, 45, 60].map(m => '<button class="btn' + (state.focus.minutes === m && !method ? ' primary' : '') + '" data-action="focus-preset" data-min="' + m + '">' + m + ' 分</button>').join('') +
    '</div>' + focusNoteInputHtml() +
    '<div class="row focus-panel-actions">' +
    (ui.focusRunning
      ? '<button class="btn primary focus-panel-start" data-action="focus-pause">' + icon('pause') + '暂停</button><button class="btn" data-action="focus-end">结束并记录</button>'
      : '<button class="btn primary focus-panel-start" data-action="start-focus">' + icon('play') + ((focusMode() === 'up' ? ui.focusElapsed > 0 : ui.focusLeft < ui.focusTotal) ? '继续专注' : '开始专注') + '</button>' +
        ((focusMode() === 'up' ? ui.focusElapsed > 0 : ui.focusLeft < ui.focusTotal) ? '<button class="btn" data-action="focus-end">结束并记录</button>' : '')) +
    '</div></section>';
}
function todosHtml() {
  const groups = [
    ['已逾期', state.todos.filter(t => !t.done && t.date && t.date < todayStr())],
    ['今天', todosOnDate(todayStr())],
    ['接下来', state.todos.filter(t => t.date && t.date > todayStr()).sort((a, b) => a.date.localeCompare(b.date))],
    ['无日期', state.todos.filter(t => !t.date)]
  ];
  const pastDone = state.todos.filter(t => t.done && t.date && t.date < todayStr());
  const todoCard = '<section class="card todo-note"><div class="card-head"><h3>' + icon('check-square') + '全部待办</h3>' +
    '<span class="chip">' + state.todos.filter(t => !t.done).length + ' 项未完成</span><span class="spacer"></span>' +
    '<button class="btn" data-action="schedule-new">' + icon('plus') + '添加日程</button>' +
    '<button class="btn primary" data-action="todo-new">' + icon('plus') + '添加待办</button></div>' +
    '<p class="muted small">这里只放要做的事，可勾选完成。日程是提醒，在日历里添加，不会出现在这里。</p>' +
    (state.todos.length
      ? groups.filter(g => g[1].length).map(g => '<h4 class="muted small" style="margin:14px 0 4px">' + g[0] + '</h4>' + g[1].map(todoRowHtml).join('')).join('')
      : emptyHtml('check-square', '还没有待办', '<button class="btn sm primary" data-action="todo-new">新增一条</button>')) +
    (pastDone.length
      ? '<div class="past-done-row"><button class="btn" data-action="past-done-open">' + icon('check') + '查看过去已完成（' + pastDone.length + '）</button></div>'
      : '') +
    '</section>';
  // 「待办与专注」页：专注卡与全部待办并列（专注模块隐藏时只显示待办）
  if (!moduleVisible('focus')) return '<div class="page wide">' + todoCard + '</div>';
  return '<div class="page wide"><div class="todos-focus-grid">' + focusPanelHtml() + todoCard + '</div></div>';
}
function todoModal(t) {
  const isNew = !t;
  t = t || { id: '', title: '', date: ui.selectedDate || todayStr(), time: '', priority: 'mid', done: false };
  ui._todoId = t.id;
  openModal('<h3>' + icon('check-square') + (isNew ? '新增待办' : '编辑待办') + '</h3>' +
    '<label class="f"><span>标题</span><input type="text" id="todo-title" value="' + esc(t.title) + '" placeholder="要做什么"></label>' +
    '<div class="form-grid"><label class="f"><span>截止日期</span><input type="date" id="todo-date" value="' + esc(t.date || '') + '"></label>' +
    '<label class="f"><span>截止时间</span><input type="time" id="todo-time" value="' + esc(t.time || '') + '"></label>' +
    '<label class="f"><span>优先级</span><select id="todo-priority">' +
    [['high', '高'], ['mid', '中'], ['low', '低']].map(p => '<option value="' + p[0] + '"' + (t.priority === p[0] ? ' selected' : '') + '>' + p[1] + '</option>').join('') +
    '</select></label></div>' +
    '<div class="modal-foot"><button class="btn" data-action="modal-close">取消</button>' +
    '<button class="btn primary" data-action="todo-save">保存</button></div>');
}

function scheduleModal(x) {
  const isNew = !x;
  x = x || { id: '', title: '', date: ui.selectedDate || todayStr(), time: '', remind: 'ontime', note: '' };
  ui._scheduleId = x.id;
  openModal('<h3>' + icon('bell') + (isNew ? '添加日程' : '编辑日程') + '</h3>' +
    '<p class="muted small" style="margin-bottom:12px">日程只是提醒，不勾选、不会进待办列表。</p>' +
    '<label class="f"><span>标题</span><input type="text" id="schedule-title" value="' + esc(x.title) + '" placeholder="什么安排"></label>' +
    '<div class="form-grid"><label class="f"><span>日期</span><input type="date" id="schedule-date" value="' + esc(x.date || '') + '"></label>' +
    '<label class="f"><span>时间</span><input type="time" id="schedule-time" value="' + esc(x.time || '') + '"></label>' +
    '<label class="f"><span>提醒</span><select id="schedule-remind">' +
    Object.keys(REMIND_LABELS).map(k => '<option value="' + k + '"' + ((x.remind || 'ontime') === k ? ' selected' : '') + '>' + REMIND_LABELS[k] + '</option>').join('') +
    '</select></label>' +
    '<label class="f"><span>备注（可选）</span><input type="text" id="schedule-note" value="' + esc(x.note || '') + '" placeholder="地点等"></label></div>' +
    '<div class="modal-foot"><button class="btn" data-action="modal-close">取消</button>' +
    '<button class="btn primary" data-action="schedule-save">保存日程</button></div>');
}

/* ================= focus ================= */
function focusMode() { return state.focus.mode === 'up' ? 'up' : 'down'; }
function focusTimeText() {
  if (focusMode() === 'up') {
    const s = Math.max(0, ui.focusElapsed);
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return (h ? h + ':' : '') + pad2(m) + ':' + pad2(sec);
  }
  const s = Math.max(0, ui.focusLeft);
  return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60);
}
function focusNoteInputHtml() {
  return '<div class="focus-note-row"><input id="focus-note" placeholder="这次专注在做什么？比如：中微观作业（可选）" value="' + esc(ui.focusNote) + '" maxlength="60"></div>';
}
function focusModeToggleHtml() {
  const mode = focusMode();
  return '<div class="preset-row focus-mode-row">' +
    '<button class="btn' + (mode === 'down' ? ' primary' : '') + '" data-action="focus-mode" data-mode="down">倒计时</button>' +
    '<button class="btn' + (mode === 'up' ? ' primary' : '') + '" data-action="focus-mode" data-mode="up">正计时</button></div>';
}
function focusHtml() {
  const today = todayStr();
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const maxMin = Math.max(1, ...last7.map(d => focusMinutesOn(d)));
  return '<div class="focus-fullscreen" role="main" aria-label="整页专注">' +
    '<button class="focus-close-btn" data-action="focus-close" title="关闭整页专注（Esc）" aria-label="关闭整页专注">×</button>' +
    '<div class="focus-center">' + focusModeToggleHtml() +
    '<div class="focus-ring"><div class="focus-time" id="focus-time">' + focusTimeText() + '</div>' +
    '<div class="muted small" id="focus-state">' + (ui.focusRunning ? (focusMode() === 'up' ? '正计时中' : '专注中') : '准备好了就开始') + '</div></div>' +
    (focusMode() === 'up'
      ? '<p class="muted small">正计时不限时长，学多久记多久，点「结束」保存记录。</p>'
      : '<div class="preset-row">' + [15, 25, 45, 60].map(m =>
          '<button class="btn' + (state.focus.minutes === m ? ' primary' : '') + '" data-action="focus-preset" data-min="' + m + '">' + m + ' 分钟</button>').join('') + '</div>' +
        '<div class="focus-custom"><label class="f"><span>自定义时长：<b class="tabular" id="focus-custom-label">' + state.focus.minutes + '</b> 分钟（1–180）</span>' +
        '<input type="range" id="focus-custom" min="1" max="180" value="' + state.focus.minutes + '"></label>' +
        '<div class="row focus-custom-row"><input type="number" id="focus-custom-num" min="1" max="180" value="' + state.focus.minutes + '" aria-label="自定义专注分钟">' +
        '<button class="btn" data-action="focus-custom-apply">应用</button></div></div>') +
    focusNoteInputHtml() +
    '<div class="row focus-actions">' +
    (ui.focusRunning
      ? '<button class="btn primary" data-action="focus-pause">' + icon('pause') + '暂停</button>'
      : '<button class="btn primary" data-action="focus-start">' + icon('play') + ((focusMode() === 'up' ? ui.focusElapsed > 0 : ui.focusLeft < ui.focusTotal) ? '继续' : '开始') + '</button>') +
    '<button class="btn" data-action="focus-reset">' + icon('restore') + '重置</button>' +
    '<button class="btn" data-action="focus-end">结束</button></div>' +
    '</div>' +
    '<details class="focus-records"><summary>近 7 天 · 专注记录</summary>' +
    '<div class="focus-records-panel"><section><div class="card-head"><h3>' + icon('timer') + '近 7 天</h3></div>' +
    last7.map(d => '<div class="row focus-day-row"><span class="muted small tabular">' + esc(fmtDateCN(d)) + '</span>' +
      '<span class="progress grow"><i style="width:' + Math.round(focusMinutesOn(d) / maxMin * 100) + '%"></i></span>' +
      '<b class="tabular">' + focusMinutesOn(d) + ' 分</b></div>').join('') + '</section>' +
    '<section><div class="card-head"><h3>' + icon('clock') + '专注记录</h3></div>' +
    (state.focus.records.length
      ? [...state.focus.records].reverse().slice(0, 10).map(r => '<div class="list-item"><span class="grow">' + esc(fmtDateCN(r.date)) +
          (r.note ? '<span class="muted small"> · ' + esc(r.note) + '</span>' : '') +
          '</span><span class="chip blue tabular">' + (+r.minutes || 0) + ' 分钟</span>' +
          '<button class="btn sm ghost" data-action="focus-note-edit" data-id="' + r.id + '" title="编辑备注">' + icon('edit') + '</button></div>').join('')
      : emptyHtml('timer', '完成一次专注后这里会有记录')) +
    '</section></div></details>' +
    '<div class="focus-esc-hint">按 Esc 返回</div>' +
    '</div>';
}
function setFocusMinutes(min, methodId) {
  min = Math.max(1, Math.min(180, Math.round(+min) || 25));
  state.focus.minutes = min;
  state.focus.mode = 'down';
  state.focus.method = methodId || '';
  stopFocusTimer();
  ui.focusTotal = min * 60; ui.focusLeft = min * 60;
  saveState(); render();
}
function syncFocusClock() {
  if (!ui.focusRunning || !ui.focusStartAt) return;
  const passed = Math.floor((Date.now() - ui.focusStartAt) / 1000);
  if (focusMode() === 'up') ui.focusElapsed = ui.focusBaseElapsed + passed;
  else ui.focusLeft = Math.max(0, ui.focusBaseLeft - passed);
}
function paintFocusTime() {
  const el = document.getElementById('focus-time');
  if (el) el.textContent = focusTimeText();
  const pel = document.getElementById('focus-panel-time');
  if (pel) pel.textContent = focusTimeText();
}
function stopFocusTimer() {
  syncFocusClock();
  ui.focusRunning = false;
  ui.focusStartAt = 0;
  if (ui.focusTimer) { clearInterval(ui.focusTimer); ui.focusTimer = null; }
}
function startFocusTimer() {
  stopFocusTimer();
  if (focusMode() === 'down' && ui.focusLeft <= 0) ui.focusLeft = ui.focusTotal;
  ui.focusBaseElapsed = ui.focusElapsed;
  ui.focusBaseLeft = ui.focusLeft;
  ui.focusStartAt = Date.now();
  ui.focusRunning = true;
  ui.focusTimer = setInterval(() => {
    syncFocusClock();
    paintFocusTime();
    if (focusMode() === 'down' && ui.focusLeft <= 0) {
      stopFocusTimer();
      addFocusRecord(Math.round(ui.focusTotal / 60));
      ui.focusNote = '';
      maybeAutoCheckinFocus();
      saveState();
      const doneMethod = FOCUS_METHODS.find(m => m.id === state.focus.method);
      toast('专注完成，已记录 ' + Math.round(ui.focusTotal / 60) + ' 分钟' + (doneMethod ? '，按' + doneMethod.name + '休息 ' + doneMethod.rest + ' 分钟' : ''));
      ui.focusLeft = ui.focusTotal;
      render();
    }
  }, 250);
  render();
}

/* ================= diary ================= */
function allMoods() {
  const custom = state.moods || [];
  const names = new Set(custom.map(m => m.name));
  return [...custom, ...MOOD_PRESETS.filter(m => !names.has(m.name))];
}
function moodOf(name) { return allMoods().find(m => m.name === name) || { name: name || '', emoji: '•', color: '#97A4B1' }; }
function diaryHtml() {
  const privacy = state.settings.privacy;
  const sorted = [...state.diary].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return '<div class="page"><section class="card"><div class="card-head"><h3>' + icon('pen') + '日记</h3>' +
    '<span class="chip">共 ' + state.diary.length + ' 篇</span><span class="spacer"></span>' +
    '<button class="btn" data-action="mood-new">' + icon('plus') + '自定义心情</button>' +
    '<button class="btn primary" data-action="diary-new">' + icon('plus') + '写日记</button></div>' +
    (privacy ? '<div class="notice blue" style="margin-bottom:12px">' + icon('lock') + '<span>隐私模式已开启：只显示篇数与日期，标题、正文与具体心情已隐藏。</span></div>' : '') +
    moodWeekHtml(privacy) +
    (sorted.length
      ? '<div class="grid c2">' + sorted.map(d => {
          if (privacy) return '<article class="card diary-card"><div class="row">' + icon('lock') +
            '<span class="grow">已记录</span><span class="chip tabular">' + esc(fmtDateCN(d.date)) + '</span></div></article>';
          const mood = moodOf(d.mood);
          return '<article class="card diary-card" data-action="diary-open" data-id="' + d.id + '">' +
            '<div class="row"><span class="mood-dot" style="background:' + esc(mood.color) + '33">' + esc(mood.emoji) + '</span>' +
            '<b class="grow">' + esc(d.title || '无标题') + '</b><span class="chip tabular">' + esc(fmtDateCN(d.date)) + '</span></div>' +
            '<p class="muted small" style="margin-top:9px">' + esc((d.body || '').slice(0, 120)) + ((d.body || '').length > 120 ? '…' : '') + '</p>' +
            (d.mood ? '<div class="row" style="margin-top:9px"><span class="chip">' + esc(mood.emoji) + ' ' + esc(d.mood) + '</span></div>' : '') +
            '</article>';
        }).join('') + '</div>'
      : emptyHtml('pen', '还没有日记', '<button class="btn sm primary" data-action="diary-new">写第一篇</button>')) +
    '</section></div>';
}
function diaryModal(d) {
  const isNew = !d;
  d = d || { id: '', title: '', body: '', mood: '', date: todayStr() };
  ui._diaryId = d.id;
  openModal('<h3>' + icon('pen') + (isNew ? '写日记' : '编辑日记') + '</h3>' +
    '<label class="f"><span>标题</span><input type="text" id="diary-title" value="' + esc(d.title) + '"></label>' +
    '<label class="f"><span>正文</span><textarea id="diary-body" rows="7">' + esc(d.body) + '</textarea></label>' +
    '<div class="form-grid"><label class="f"><span>日期</span><input type="date" id="diary-date" value="' + esc(d.date) + '"></label>' +
    '<label class="f"><span>心情</span><select id="diary-mood"><option value="">不选</option>' +
    allMoods().map(m => '<option value="' + esc(m.name) + '"' + (d.mood === m.name ? ' selected' : '') + '>' + esc(m.emoji) + ' ' + esc(m.name) + '</option>').join('') +
    '</select></label></div>' +
    '<div class="modal-foot"><button class="btn" data-action="modal-close">取消</button>' +
    '<button class="btn primary" data-action="diary-save">保存</button></div>', true);
}
function diaryViewModal(d) {
  const mood = moodOf(d.mood);
  openModal('<h3>' + esc(d.title || '无标题') + '</h3>' +
    '<div class="row"><span class="chip tabular">' + esc(fmtDateCN(d.date)) + '</span>' +
    (d.mood ? '<span class="chip">' + esc(mood.emoji) + ' ' + esc(d.mood) + '</span>' : '') + '</div>' +
    '<div style="white-space:pre-wrap;line-height:1.75">' + esc(d.body || '') + '</div>' +
    '<div class="modal-foot"><button class="btn danger" data-action="diary-delete" data-id="' + d.id + '">' + icon('trash') + '删除</button>' +
    '<button class="btn" data-action="diary-edit" data-id="' + d.id + '">' + icon('edit') + '编辑</button>' +
    '<button class="btn primary" data-action="modal-close">关闭</button></div>', true);
}
function moodModal() {
  openModal('<h3>' + icon('plus') + '自定义心情</h3>' +
    '<div class="form-grid c3"><label class="f"><span>名称</span><input type="text" id="mood-name" placeholder="如 充实"></label>' +
    '<label class="f"><span>表情</span><input type="text" id="mood-emoji" placeholder="🌿" maxlength="4"></label>' +
    '<label class="f"><span>颜色</span><input type="color" id="mood-color" value="#2F7DE1"></label></div>' +
    (state.moods.length ? '<div><p class="muted small" style="margin-bottom:8px">已自定义</p>' +
      state.moods.map((m, i) => '<div class="list-item"><span class="mood-dot" style="background:' + esc(m.color) + '33">' + esc(m.emoji) + '</span>' +
        '<span class="grow">' + esc(m.name) + '</span><button class="icon-btn sm" data-action="mood-delete" data-i="' + i + '">' + icon('trash') + '</button></div>').join('') + '</div>' : '') +
    '<div class="modal-foot"><button class="btn" data-action="modal-close">关闭</button>' +
    '<button class="btn primary" data-action="mood-save">添加心情</button></div>');
}

/* ================= profile ================= */
function profileHtml() {
  const p = state.profile;
  return '<div class="page"><section class="card">' +
    '<div class="row" style="align-items:center;gap:18px">' + avatarHtml('lg') +
    '<div class="grow"><h2 style="font-size:20px">' + esc(p.name || '未填写姓名') + '</h2>' +
    '<p class="muted">' + esc(p.signature || '还没有签名') + '</p></div>' +
    '<button class="btn" data-action="open-admin">' + icon('settings') + '后台</button></div></section>' +

    '<section class="card"><div class="card-head"><h3>' + icon('user') + '基本信息</h3></div>' +
    '<div class="form-grid"><label class="f"><span>姓名</span><input type="text" id="profile-name" value="' + esc(p.name) + '" placeholder="你的名字"></label>' +
    '<label class="f"><span>签名</span><input type="text" id="profile-signature" value="' + esc(p.signature) + '" placeholder="一句话"></label></div>' +
    '<div style="margin-top:16px"><p class="muted small" style="margin-bottom:8px">头像</p><div class="row">' +
    '<button class="btn" data-action="avatar-upload">' + icon('upload') + '上传图片</button>' +
    '<span class="color-swatches">' + AVATAR_COLORS.map(c =>
      '<button class="swatch' + (p.avatar === 'color:' + c ? ' sel' : '') + '" style="background:' + c + '" data-action="avatar-color" data-color="' + c + '" aria-label="预设色"></button>').join('') + '</span>' +
    (p.avatar ? '<button class="btn ghost" data-action="avatar-clear">清除头像</button>' : '') + '</div></div>' +
    '<div class="row" style="margin-top:16px"><button class="btn primary" data-action="profile-save">保存</button></div></section>' +

    '<section class="card"><div class="card-head"><h3>' + icon('shield') + '隐私模式</h3><span class="spacer"></span>' +
    '<button class="switch' + (state.settings.privacy ? ' on' : '') + '" data-action="privacy-toggle" aria-label="隐私模式开关"></button></div>' +
    '<p class="muted small">开启后隐藏日记标题、正文、具体心情与 AI 对话；课表、日程、待办、学分、专注照常显示。' +
    (state.settings.privacyPasswordHash ? '已设置隐私密码，关闭时需要输入密码。' : '尚未设置隐私密码，可去后台设置。') + '</p></section>' +

    '<section class="card"><div class="card-head"><h3>' + icon('database') + '数据</h3></div>' +
    '<div class="row"><button class="btn" data-action="data-export">' + icon('download') + '导出 JSON</button>' +
    '<button class="btn" data-action="data-import">' + icon('upload') + '导入 JSON</button></div>' +
    '<p class="muted small" style="margin-top:10px">导出不包含 API Key 与隐私密码。</p></section></div>';
}

/* ================= check-in ================= */
function checkinRecordsOn(ds) { return state.checkin.records[ds] || []; }
function dayChecked(ds) { return checkinRecordsOn(ds).length > 0; }
function checkinDayState(ds) {
  const recs = checkinRecordsOn(ds);
  if (!recs.length) return { kind: 'none', done: 0, total: state.checkin.items.length };
  if (recs.every(x => x === '__makeup__')) return { kind: 'makeup', done: 0, total: state.checkin.items.length };
  const total = state.checkin.items.length + (recs.includes('__focus__') ? 1 : 0);
  const done = recs.filter(id => id === '__focus__' || state.checkin.items.some(it => it.id === id)).length;
  if (done <= 0) return { kind: 'partial', done: 0, total };
  return { kind: done >= total ? 'full' : 'partial', done, total };
}
function streakDays() {
  let n = 0; let ds = todayStr();
  if (!dayChecked(ds)) ds = addDays(ds, -1);
  while (dayChecked(ds)) { n++; ds = addDays(ds, -1); }
  return n;
}
function weekCheckedDays() {
  const monday = addDays(todayStr(), -(weekdayOf(todayStr()) - 1));
  let n = 0;
  for (let i = 0; i < 7; i++) if (dayChecked(addDays(monday, i))) n++;
  return n;
}
function checkinPraiseText() {
  const streak = streakDays();
  const goal = state.checkin.goals.streakDays || 21;
  const pct = Math.min(100, Math.round(streak / goal * 100));
  return '打卡成功，又离目标更近一步！已连续 ' + streak + ' 天，完成连续目标的 ' + pct + '%。';
}
function maybeAutoCheckinFocus() {
  const today = todayStr();
  const goal = state.checkin.goals.focusMinutes || 0;
  if (goal > 0 && focusMinutesOn(today) >= goal && !checkinRecordsOn(today).includes('__focus__')) {
    if (!state.checkin.records[today]) state.checkin.records[today] = [];
    state.checkin.records[today].push('__focus__');
    toast('专注已达每日目标 ' + goal + ' 分钟，自动打卡成功，又离目标更近一步！');
  }
}
function checkinCardHtml() {
  const today = todayStr();
  const streak = streakDays();
  const goal = state.checkin.goals.streakDays || 7;
  const wkMin = focusMinutesThisWeek();
  const wkGoalH = state.checkin.goals.weeklyFocusHours || 8;
  const pct = Math.min(100, Math.round(wkMin / (wkGoalH * 60) * 100));
  const monday = addDays(today, -(weekdayOf(today) - 1));
  const dots = [0,1,2,3,4,5,6].map(i => { const ds = addDays(monday, i);
    const kind = checkinDayState(ds).kind;
    const cls = kind === 'full' ? ' on' : kind === 'partial' ? ' partial' : kind === 'makeup' ? ' makeup' : '';
    return '<span class="ci-dot' + cls + (ds === today ? ' today' : '') + '"><i></i><em>' + '一二三四五六日'[i] + '</em></span>'; }).join('');
  return '<button class="checkin-card" data-action="checkin-open" title="打开连续学习打卡">' +
    '<span class="row" style="justify-content:space-between"><span class="ci-title">连续学习 ' + icon('edit') + '</span>' +
    '<span class="chip blue">目标 ' + goal + ' 天</span></span>' +
    '<span class="checkin-streak"><b class="tabular">' + streak + '</b><span>天</span></span>' +
    '<span class="ci-line"><span>本周专注</span><b class="tabular">' + (Math.round(wkMin/60*10)/10) + ' 小时</b></span>' +
    '<span class="ci-line"><span>离周目标还差</span><b class="tabular">' + Math.max(0, Math.round((wkGoalH*60-wkMin)/60*10)/10) + ' 小时</b></span>' +
    '<span class="ci-line muted"><span>周目标进度 · ' + wkGoalH + ' 小时</span><b class="tabular ci-pct">' + pct + '%</b></span>' +
    '<span class="progress" style="display:block"><i style="width:' + pct + '%"></i></span>' +
    '<span class="ci-dots">' + dots + '</span></button>';
}
function checkinPanelHtml() {
  const y = ui.checkinYear, m = ui.checkinMonth;
  const first = new Date(y, m, 1);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(y, m + 1, 0).getDate();
  const today = todayStr();
  let cells = [1, 2, 3, 4, 5, 6, 7].map(w => '<span class="ci-head">' + '一二三四五六日'[w - 1] + '</span>').join('');
  cells += '<span></span>'.repeat(lead);
  for (let d = 1; d <= days; d++) {
    const ds = y + '-' + pad2(m + 1) + '-' + pad2(d);
    const st = checkinDayState(ds);
    const isToday = ds === today;
    const isPast = ds < today;
    const cls = st.kind === 'full' ? ' checked' : st.kind === 'partial' ? ' partial' : st.kind === 'makeup' ? ' checked makeup' : '';
    const status = st.kind === 'makeup' ? ' 已补签'
      : st.kind === 'none' ? '' : ' 已完成 ' + st.done + '/' + st.total + ' 项';
    cells += '<button class="ci-day' + cls + (isToday ? ' today' : '') + (isPast ? ' past' : '') + '"' +
      (!isPast && !isToday ? ' disabled' : ' data-action="checkin-day" data-date="' + ds + '"') +
      ' title="' + ds + status + (!isPast && !isToday ? '' : st.kind === 'none' && isPast ? '（点按补签）' : '（点按查看/修改）') + '">' +
      '<span class="ci-num tabular">' + d + '</span>' + (st.kind === 'full' || st.kind === 'makeup' ? '<span class="ci-tick">' + icon('check') + '</span>' : '') + '</button>';
  }
  const streak = streakDays();
  const goal = state.checkin.goals;
  const pct = Math.min(100, Math.round(streak / (goal.streakDays || 7) * 100));
  const doneIds = checkinRecordsOn(today);
  const focusDone = doneIds.includes('__focus__');
  const left =
    '<div class="ci-left"><div class="row" style="justify-content:space-between">' +
    '<h4>' + y + ' 年 ' + (m + 1) + ' 月</h4><span class="row">' +
    '<button class="icon-btn sm" data-action="checkin-prev">' + icon('chevron-left') + '</button>' +
    '<button class="btn sm" data-action="checkin-this-month">回本月</button>' +
    '<button class="icon-btn sm" data-action="checkin-next">' + icon('chevron-right') + '</button></span></div>' +
    '<div class="ci-grid">' + cells + '</div>' +
    '<div class="row" style="justify-content:space-between;margin-top:12px"><span>连续 <b class="tabular">' + streak + '</b> / ' + goal.streakDays + ' 天</span><b class="tabular">' + pct + '%</b></div>' +
    '<div class="progress" style="margin-top:6px"><i style="width:' + pct + '%"></i></div>' +
    '<p class="muted small" style="margin-top:10px">空圈没打卡，浅绿完成部分，深绿全部完成。点日期查看/修改那天的打卡项，过去的日期点「确定补签」保存。</p></div>';
  const right =
    '<div class="ci-right"><h4>今日打卡</h4>' +
    state.checkin.items.map(it => {
      const on = doneIds.includes(it.id);
      return '<div class="list-item"><button class="todo-check' + (on ? ' on' : '') + '" data-action="checkin-item" data-id="' + it.id + '">' + (on ? icon('check') : '') + '</button>' +
      '<span class="grow">' + esc(it.name) + '</span>' +
      '<button class="icon-btn sm" data-action="checkin-item-edit" data-id="' + it.id + '" title="编辑">' + icon('edit') + '</button>' +
      '<button class="icon-btn sm" data-action="checkin-item-delete" data-id="' + it.id + '" title="删除">' + icon('trash') + '</button></div>';
    }).join('') +
    '<div class="list-item"><span class="todo-check' + (focusDone ? ' on' : '') + '">' + (focusDone ? icon('check') : '') + '</span>' +
    '<span class="grow">专注 ' + focusMinutesOn(today) + ' / ' + goal.focusMinutes + ' 分钟' + (focusDone ? '（已自动打卡）' : '') + '</span></div>' +
    '<div class="row" style="margin-top:10px"><input type="text" id="ci-new-name" placeholder="个性打卡，如 练字" style="flex:1">' +
    '<button class="btn" data-action="checkin-item-add">' + icon('plus') + '新增</button></div>' +
    '<button class="btn primary" style="width:100%;margin-top:14px" data-action="checkin-toggle-today">' +
    (dayChecked(today) ? '撤销今日打卡' : '今日打卡') + '</button>' +
    '<h4 style="margin-top:20px">目标设置</h4><div class="form-grid">' +
    '<label class="f"><span>每日打卡项数</span><input type="number" id="ci-goal-daily" min="1" max="20" value="' + goal.dailyItems + '"></label>' +
    '<label class="f"><span>每周打卡天数</span><input type="number" id="ci-goal-weekly" min="1" max="7" value="' + goal.weeklyDays + '"></label>' +
    '<label class="f"><span>连续目标天数</span><input type="number" id="ci-goal-streak" min="1" max="365" value="' + goal.streakDays + '"></label>' +
    '<label class="f"><span>每周专注目标（小时）</span><input type="number" id="ci-goal-weekfocus" min="1" max="80" value="' + (goal.weeklyFocusHours || 8) + '"></label>' +
    '<label class="f"><span>每日专注目标（分钟）</span><input type="number" id="ci-goal-focus" min="0" max="600" value="' + goal.focusMinutes + '"></label></div>' +
    '<div class="row" style="margin-top:12px"><button class="btn primary" data-action="checkin-goals-save">保存目标</button>' +
    '<span class="muted small">本周已打卡 ' + weekCheckedDays() + ' / ' + goal.weeklyDays + ' 天</span></div></div>';
  return '<h3>' + icon('check-square') + '连续学习打卡</h3>' +
    (ui.checkinPraise ? '<div class="notice green ci-praise">' + icon('check') + '<span>' + esc(ui.checkinPraise) + '</span></div>' : '') +
    '<div class="ci-panel">' + left + right + '</div>' +
    '<div class="modal-foot"><button class="btn" data-action="modal-close">关闭</button></div>';
}
function openCheckinPanel() { openModal(checkinPanelHtml(), true); }
function checkinDayLabel(ds) { return (+ds.slice(5, 7)) + '月' + (+ds.slice(8, 10)) + '日'; }
function applyCheckinDay(ds, selIds) {
  const keepFocus = checkinRecordsOn(ds).includes('__focus__');
  const valid = selIds.filter(id => state.checkin.items.some(it => it.id === id));
  const recs = keepFocus ? valid.concat('__focus__') : valid;
  if (recs.length) state.checkin.records[ds] = recs;
  else delete state.checkin.records[ds];
  return recs.length > 0;
}
function openCheckinDayEditor(ds) {
  const recs = checkinRecordsOn(ds);
  const makeupOnly = recs.length > 0 && recs.every(x => x === '__makeup__');
  ui.checkinEditDate = ds;
  ui.checkinEditSel = makeupOnly ? state.checkin.items.map(it => it.id)
    : recs.filter(id => state.checkin.items.some(it => it.id === id));
  openModal(checkinDayEditorHtml());
}
function checkinDayEditorHtml() {
  const ds = ui.checkinEditDate;
  const isToday = ds === todayStr();
  const recs = checkinRecordsOn(ds);
  const makeupOnly = recs.length > 0 && recs.every(x => x === '__makeup__');
  const sel = ui.checkinEditSel;
  const rows = state.checkin.items.map(it => {
    const on = sel.includes(it.id);
    return '<div class="list-item"><button class="todo-check' + (on ? ' on' : '') + '" data-action="checkin-day-item" data-id="' + it.id + '">' + (on ? icon('check') : '') + '</button>' +
      '<span class="grow">' + esc(it.name) + '</span>' +
      '<span class="chip ' + (on ? 'green' : 'amber') + '">' + (on ? '已完成' : '未完成') + '</span></div>';
  }).join('');
  const focusRow = recs.includes('__focus__')
    ? '<div class="list-item"><span class="todo-check on">' + icon('check') + '</span><span class="grow">专注（已自动打卡）</span><span class="chip green">已完成</span></div>' : '';
  return '<h3>' + icon('check-square') + (isToday ? '今日打卡 · ' : '') + checkinDayLabel(ds) + (isToday ? '' : '打卡') + '</h3>' +
    '<p class="muted small">已完成 ' + sel.length + ' / 共 ' + state.checkin.items.length + ' 项，点方框更改，改完点「' + (isToday ? '确定' : '确定补签') + '」保存。</p>' +
    (makeupOnly ? '<div class="notice" style="margin:10px 0">这天之前是整天补签，没有记具体项，已先帮你全勾上，按实际情况改。</div>' : '') +
    (rows || '<p class="muted small">还没有打卡项，先返回在面板右侧新增。</p>') + focusRow +
    '<div class="modal-foot"><button class="btn" data-action="checkin-back">返回</button>' +
    '<button class="btn primary" data-action="checkin-day-save">' + (isToday ? '确定' : '确定补签') + '</button></div>';
}
function refreshCheckinDayEditor() {
  const modal = document.querySelector('.modal');
  if (modal) modal.innerHTML = checkinDayEditorHtml();
}
function refreshCheckinPanel() {
  const modal = document.querySelector('.modal');
  if (modal && document.querySelector('.ci-panel')) modal.innerHTML = checkinPanelHtml();
  else render();
}
function moodWeekHtml(privacy) {
  const today = todayStr();
  const y = +today.slice(0, 4), m = +today.slice(5, 7);
  const daysInMonth = new Date(y, m, 0).getDate();
  const firstDs = y + '-' + pad2(m) + '-01';
  const offset = (weekdayOf(firstDs) + 6) % 7; // 周一为首列
  const cells = [];
  for (let i = 0; i < offset; i++) cells.push('<span class="mood-day empty"></span>');
  for (let d = 1; d <= daysInMonth; d++) {
    const ds = y + '-' + pad2(m) + '-' + pad2(d);
    const entry = state.diary.filter(x => x.date === ds && x.mood).slice(-1)[0];
    const mood = entry ? moodOf(entry.mood) : null;
    cells.push('<span class="mood-day' + (ds === today ? ' today' : '') + '" title="' + ds + (privacy ? '' : entry ? ' ' + esc(entry.mood) : ' 未记录') + '">' +
      '<span class="mood-dot" style="background:' + (mood && !privacy ? esc(mood.color) + '33' : 'var(--surface2)') + '">' +
      (privacy ? (entry ? '•' : '·') : mood ? esc(mood.emoji) : '·') + '</span>' +
      '<span class="tiny muted">' + d + '</span></span>');
  }
  return '<div class="mood-month-wrap"><span class="muted small">心情月 · ' + m + '月</span>' +
    '<div class="mood-month">' +
    ['一', '二', '三', '四', '五', '六', '日'].map(w => '<span class="tiny muted mood-month-head">' + w + '</span>').join('') +
    cells.join('') + '</div></div>';
}

/* ================= academics ================= */
function semesterModal(sem) {
  const isNew = !sem;
  sem = sem || { id: '', name: '', startDate: '', teachingWeeks: 16, examWeeks: 2 };
  ui._semesterId = sem.id;
  openModal('<h3>' + icon('book') + (isNew ? '新增学期' : '编辑学期') + '</h3>' +
    '<label class="f"><span>学期名称</span><input type="text" id="sem-name" value="' + esc(sem.name) + '" placeholder="如 2026-2027 秋学期"></label>' +
    '<div class="form-grid"><label class="f"><span>开学日期</span><input type="date" id="sem-start" value="' + esc(sem.startDate || '') + '"></label>' +
    '<label class="f"><span>授课周数</span><input type="number" id="sem-teach" min="1" max="30" value="' + (+sem.teachingWeeks || 16) + '"></label>' +
    '<label class="f"><span>考试周数（可 0）</span><input type="number" id="sem-exam" min="0" max="10" value="' + (sem.examWeeks == null ? 2 : +sem.examWeeks) + '"></label></div>' +
    '<p class="muted small">默认 18 周 = 16 周授课 + 2 周考试；短学期按实际周数改。填开学日期后自动算当前周与授课/考试周。</p>' +
    '<label class="check"><input type="checkbox" id="sem-current"' + (isNew || sem.id === state.currentSemesterId ? ' checked' : '') + '>设为当前学期</label>' +
    '<div class="modal-foot">' + (!isNew ? '<button class="btn danger" data-action="semester-delete" data-id="' + sem.id + '">删除学期</button>' : '') +
    '<button class="btn" data-action="modal-close">取消</button>' +
    '<button class="btn primary" data-action="semester-save">保存</button></div>');
}
function courseModal(course) {
  const isNew = !course;
  course = course || { id: '', name: '', weekday: 1, periods: '1-2', weeks: '1-16周', classroom: '', teacher: '', credit: 0 };
  ui._courseId = course.id;
  openModal('<h3>' + icon('book') + (isNew ? '新增课程' : '编辑课程') + '</h3>' +
    '<label class="f"><span>课程名</span><input type="text" id="course-name" value="' + esc(course.name) + '"></label>' +
    '<div class="form-grid"><label class="f"><span>星期</span><select id="course-weekday">' +
    [1, 2, 3, 4, 5, 6, 7].map(w => '<option value="' + w + '"' + (+course.weekday === w ? ' selected' : '') + '>' + WEEKDAY_CN[w] + '</option>').join('') + '</select></label>' +
    '<label class="f"><span>节次</span><input type="text" id="course-periods" value="' + esc(course.periods) + '" placeholder="1-2"></label>' +
    '<label class="f"><span>周次</span><input type="text" id="course-weeks" value="' + esc(course.weeks) + '" placeholder="1-16周 / 2-8周双周"></label>' +
    '<label class="f"><span>教室</span><input type="text" id="course-classroom" value="' + esc(course.classroom || '') + '"></label>' +
    '<label class="f"><span>教师</span><input type="text" id="course-teacher" value="' + esc(course.teacher || '') + '"></label>' +
    '<label class="f"><span>学分</span><input type="number" id="course-credit" min="0" step="0.5" value="' + (+course.credit || 0) + '"></label></div>' +
    '<div class="modal-foot"><button class="btn" data-action="modal-close">取消</button>' +
    '<button class="btn primary" data-action="course-save">保存</button></div>');
}
function courseDetailModal(course, editing) {
  if (!course) return;
  migrateCourseNote(course);
  ui._courseDetailId = course.id;
  const sem = state.semesters.find(x => x.id === course.semesterId);
  const exams = examsForCourse(course);
  const head = '<div class="course-detail-head"><h3>' + icon('book') + esc(course.name) + '</h3>' +
    '<button class="icon-btn" data-action="modal-close" title="关闭">' + icon('x') + '</button></div>';
  const examsHtml = exams.length ? '<div><p class="muted small" style="margin-bottom:6px">考试安排（自动同步）</p>' + exams.map(e => examRowHtml(e, false)).join('') + '</div>' : '';
  if (!editing) {
    // 默认只读展示：全部文本，无输入框；点「编辑」才出现编辑窗口
    openModal(head +
      '<dl class="kv course-detail-kv">' +
      '<dt>上课时间</dt><dd class="tabular">' + esc(courseTimeLabel(course)) + '</dd>' +
      '<dt>周次</dt><dd>' + esc(course.weeks || '未填写') + '</dd>' +
      '<dt>教师</dt><dd>' + esc(course.teacher || '未填写') + '</dd>' +
      '<dt>学分</dt><dd class="tabular">' + (+course.credit || 0) + '</dd>' +
      (sem ? '<dt>学期</dt><dd>' + esc(sem.name) + '</dd>' : '') +
      '<dt>上课地点</dt><dd>' + esc(course.classroom || '地点待补充') + '</dd>' +
      '<dt>备注</dt><dd style="white-space:pre-wrap;align-items:flex-start;word-break:break-word">' + esc(course.note || '暂无备注') + '</dd>' +
      '</dl>' + examsHtml +
      '<div class="modal-foot"><span class="spacer grow"></span>' +
      '<button class="btn" data-action="modal-close">关闭</button>' +
      '<button class="btn primary" data-action="course-detail-edit">编辑</button></div>');
    return;
  }
  openModal(head +
    '<label class="f"><span>课程名</span><input type="text" id="cd-name" value="' + esc(course.name) + '"></label>' +
    '<div class="form-grid"><label class="f"><span>星期</span><select id="cd-weekday">' +
    [1, 2, 3, 4, 5, 6, 7].map(w => '<option value="' + w + '"' + (+course.weekday === w ? ' selected' : '') + '>' + WEEKDAY_CN[w] + '</option>').join('') + '</select></label>' +
    '<label class="f"><span>节次</span><input type="text" id="cd-periods" value="' + esc(course.periods) + '" placeholder="1-2"></label>' +
    '<label class="f"><span>周次</span><input type="text" id="cd-weeks" value="' + esc(course.weeks) + '" placeholder="1-16周 / 2-8周双周"></label>' +
    '<label class="f"><span>教师</span><input type="text" id="cd-teacher" value="' + esc(course.teacher || '') + '"></label>' +
    '<label class="f"><span>学分</span><input type="number" id="cd-credit" min="0" step="0.5" value="' + (+course.credit || 0) + '"></label>' +
    (sem ? '<label class="f"><span>学期</span><input type="text" value="' + esc(sem.name) + '" disabled></label>' : '') +
    '</div>' +
    '<label class="f"><span>上课地点（教室）</span><input type="text" id="course-detail-classroom" value="' + esc(course.classroom || '') + '" placeholder="导入时会自动识别；没有时可在这里补，保存后同步这门课全部安排"></label>' +
    '<label class="f"><span>备注</span><textarea class="course-note" id="course-detail-note" placeholder="像备忘录一样随便写，没有字数限制。">' + esc(course.note || '') + '</textarea></label>' +
    examsHtml +
    '<div class="modal-foot"><span class="spacer grow"></span>' +
    '<button class="btn" data-action="course-detail-cancel">取消</button>' +
    '<button class="btn primary" data-action="course-detail-save">保存</button></div>');
  const note = document.getElementById('course-detail-note');
  if (note) autoGrowNote(note);
}
function academicsHtml() {
  const sem = currentSemester();
  const courses = sem ? semesterCourses(sem.id) : [];
  const credits = courses.reduce((s, c) => s + (+c.credit || 0), 0);
  const bar = '<section class="card"><div class="semester-bar">' +
    '<button class="btn primary" data-action="goto-import">' + icon('upload') + '导入课表 / 考试安排</button>' +
    (state.semesters.length
      ? '<select data-change="semester-switch" aria-label="切换学期">' +
        state.semesters.map(s => '<option value="' + s.id + '"' + (sem && s.id === sem.id ? ' selected' : '') + '>' + esc(s.name) + (s.id === state.currentSemesterId ? '（当前）' : '') + '</option>').join('') + '</select>'
      : '<span class="muted">尚未创建学期</span>') +
    '<button class="btn" data-action="semester-new">' + icon('plus') + '新增学期</button>' +
    (sem ? '<button class="btn" data-action="semester-edit" data-id="' + sem.id + '">编辑学期</button>' +
      (sem.id !== state.currentSemesterId ? '<button class="btn" data-action="semester-set-current" data-id="' + sem.id + '">设为当前</button>' : '') +
      '<button class="btn" data-action="course-new">' + icon('plus') + '新增课程</button>' : '') +
    '</div>' +
    (sem ? '<div class="row" style="margin-top:14px;flex-wrap:wrap"><span class="chip blue">' + esc(semesterWeekLabel(sem)) + '</span>' +
      '<span class="chip">共 ' + semesterTotalWeeks(sem) + ' 周（授课 ' + (+sem.teachingWeeks || 16) + ' + 考试 ' + (+sem.examWeeks || 0) + '）</span>' +
      (sem.startDate ? '<span class="chip tabular">开学 ' + esc(sem.startDate) + '</span>' : '<span class="chip amber">未填开学日期</span>') +
      '<span class="chip">' + courses.length + ' 条课程安排</span><span class="chip">学分合计 ' + credits + '</span></div>' : '') +
    '</section>';
  if (!sem) return '<div class="page wide">' + bar + '<section class="card">' +
    emptyHtml('book', '先导入课表，或手动新增一个学期', '<button class="btn sm primary" data-action="goto-import">导入课表</button>') + '</section></div>';
  const sorted = [...courses].sort((a, b) => (+a.weekday - +b.weekday) || String(periodStartTime(a.periods)).localeCompare(String(periodStartTime(b.periods))));
  const list = sorted.length ? sorted.map(c => {
    migrateCourseNote(c);
    const exams = examsForCourse(c);
    return '<article class="card"><div class="row" style="align-items:flex-start">' +
      '<span class="chip blue tabular">' + WEEKDAY_CN[+c.weekday] + ' 第' + esc(c.periods) + '节 ' + esc(periodStartTime(c.periods)) + '</span>' +
      '<span class="grow"><b>' + esc(c.name) + '</b><br><span class="muted small">' + esc(c.weeks || '') +
      (c.classroom ? ' · ' + esc(c.classroom) : '') + (c.teacher ? ' · ' + esc(c.teacher) : '') +
      ' · 学分 ' + (+c.credit || 0) + '</span></span>' +
      '<button class="icon-btn sm" data-action="course-edit" data-id="' + c.id + '" title="编辑">' + icon('edit') + '</button>' +
      '<button class="icon-btn sm" data-action="course-delete" data-id="' + c.id + '" title="删除">' + icon('trash') + '</button></div>' +
      '<div class="course-note-block"><div class="course-note-head"><span>备注</span>' +
      '<button class="btn sm ghost" data-action="course-note-edit" data-id="' + c.id + '">' + icon('edit') + '编辑</button></div>' +
      '<div class="course-note-view' + (c.note ? '' : ' empty') + '" data-note-view="' + c.id + '">' +
      (c.note ? esc(c.note) : '暂无备注，点「编辑」添加') + '</div>' +
      '<textarea class="course-note" data-course-note="' + c.id + '" hidden placeholder="像备忘录一样随便写：考核方式、重点章节、老师要求、重要日期……没有字数限制，输入即自动保存。">' + esc(c.note || '') + '</textarea>' +
      '<div class="course-note-foot" data-note-foot="' + c.id + '" hidden>' +
      '<span class="muted small note-saved" data-note-saved="' + c.id + '">输入即自动保存</span>' +
      '<button class="btn sm primary" data-action="course-note-done" data-id="' + c.id + '">完成</button></div>' +
      (exams.length ? '<div style="margin-top:10px"><p class="muted small">考试安排（自动同步）</p>' + exams.map(e => examRowHtml(e, false)).join('') + '</div>' : '') +
      '</div></article>';
  }).join('') : '<section class="card">' + emptyHtml('book', '本学期还没有课程', '<button class="btn sm primary" data-action="goto-import">导入课表</button>') + '</section>';
  const unmatched = state.exams.filter(e => !state.courses.some(c => {
    const cn = normalizeCourseName(c.name), en = normalizeCourseName(e.courseName);
    return cn && en && (cn === en || cn.includes(en) || en.includes(cn));
  }));
  const examSection = state.exams.length ? '<section class="card"><div class="card-head"><h3>' + icon('alert') + '考试安排</h3>' +
    '<span class="chip">' + state.exams.length + ' 场</span>' + (unmatched.length ? '<span class="chip amber">' + unmatched.length + ' 场未匹配课程（独立考试）</span>' : '') + '</div>' +
    [...state.exams].sort((a, b) => String(a.date).localeCompare(String(b.date))).map(e => examRowHtml(e, true)).join('') + '</section>' : '';
  return '<div class="page wide">' + bar + examSection + list + '</div>';
}

/* ================= AI ================= */
function normalizeBaseUrl(raw, protocol) {
  let url = String(raw || '').trim().replace(/\/+$/, '');
  const notes = [];
  if (/\/chat\/completions$/i.test(url)) { url = url.replace(/\/chat\/completions$/i, ''); notes.push('已去掉误填的 /chat/completions'); }
  if (/\/messages$/i.test(url)) { url = url.replace(/\/messages$/i, ''); notes.push('已去掉误填的 /messages'); }
  if (/\/v1\/v1$/i.test(url)) { url = url.replace(/\/v1\/v1$/i, '/v1'); notes.push('已合并重复的 /v1'); }
  if (protocol === 'anthropic') url = url.replace(/\/v1$/i, '');
  return { url, notes };
}
function detectProtocol(url, fallback) {
  return /\/anthropic(\/|$)/i.test(String(url || '')) ? 'anthropic' : (fallback || 'openai');
}
function aiErrorText(res, requestUrl) {
  const status = res && res.status;
  let kind;
  if (status === 401 || status === 403) kind = '鉴权失败（' + status + '）：Key 不对或无权限';
  else if (status === 404) kind = '地址不存在（404）：Base URL 或协议可能不匹配';
  else if (status === 429) kind = '请求太频繁或额度不足（429）';
  else if (status >= 500) kind = '服务商服务器错误（' + status + '）';
  else if (!status) {
    const msg = String((res && res.error) || '');
    kind = /timed out|timeout|abort/i.test(msg) ? '请求超时：网络慢或服务无响应' : '网络错误：连不上服务商（' + msg + '）';
  } else kind = '请求失败（' + status + '）';
  let detail = '';
  const d = res && res.data;
  if (d && typeof d === 'object') detail = (d.error && (d.error.message || d.error.type)) || d.message || '';
  else if (typeof d === 'string' && d && status) detail = d.slice(0, 200);
  return kind + (detail ? '。服务商返回：' + detail : '') + '。请求地址：' + requestUrl;
}
async function callAI(messages, opts) {
  opts = opts || {};
  const ai = state.ai;
  const protocol = detectProtocol(ai.baseUrl, ai.protocol);
  const base = normalizeBaseUrl(ai.baseUrl, protocol).url;
  const model = opts.model || activeModel();
  if (!ai.apiKey || !base || !model) throw new Error('AI 未配置：请去后台填 Base URL、Key 并选择模型。');
  if (protocol === 'anthropic') {
    const url = base + '/v1/messages';
    const system = messages.filter(m => m.role === 'system').map(m => m.content).join('\n');
    const res = await apiProxy({
      method: 'POST', url,
      headers: { 'x-api-key': ai.apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: { model, max_tokens: opts.maxTokens || 2048, system: system || undefined,
        messages: messages.filter(m => m.role !== 'system').map(m => ({ role: m.role, content: m.content })) }
    });
    if (!res.ok) throw new Error(aiErrorText(res, url));
    const text = ((res.data && res.data.content) || []).filter(b => b.type === 'text').map(b => b.text).join('');
    if (!text) throw new Error('服务商返回为空。请求地址：' + url);
    return text;
  }
  const url = base + '/chat/completions';
  const res = await apiProxy({
    method: 'POST', url,
    headers: { Authorization: 'Bearer ' + ai.apiKey, 'content-type': 'application/json' },
    body: { model, messages }
  });
  if (!res.ok) throw new Error(aiErrorText(res, url));
  const text = res.data && res.data.choices && res.data.choices[0] && res.data.choices[0].message && res.data.choices[0].message.content;
  if (!text) throw new Error('服务商返回为空。请求地址：' + url);
  return text;
}
async function fetchModels(cfg) {
  const protocol = detectProtocol(cfg.baseUrl, cfg.protocol);
  const base = normalizeBaseUrl(cfg.baseUrl, protocol).url;
  if (!base) throw new Error('请先填 Base URL。');
  if (!cfg.apiKey) throw new Error('请先填 API Key（识别模型需要鉴权）。');
  const url = protocol === 'anthropic' ? base + '/v1/models' : base + '/models';
  const headers = protocol === 'anthropic'
    ? { 'x-api-key': cfg.apiKey, 'anthropic-version': '2023-06-01' }
    : { Authorization: 'Bearer ' + cfg.apiKey };
  const res = await apiProxy({ method: 'GET', url, headers });
  if (!res.ok) throw new Error(aiErrorText(res, url) + '。也可以手动添加模型，或一键加入预置模型兜底。');
  const list = (res.data && (res.data.data || res.data.models)) || [];
  const ids = list.map(m => typeof m === 'string' ? m : m.id).filter(Boolean);
  if (!ids.length) throw new Error('服务商返回了空模型列表。请求地址：' + url + '。可手动添加模型。');
  return { ids, url, protocol };
}
function aiHtml() {
  const privacy = state.settings.privacy;
  const configured = aiConfigured();
  const chats = state.ai.chats || [];
  const left = '<section class="card ai-pane"><div class="card-head"><h3>聊聊</h3><span class="spacer"></span>' +
    '<label class="row small muted">模型 <select data-change="ai-model" style="width:auto">' + modelOptionsHtml(activeModel()) + '</select></label>' +
    (chats.length ? '<button class="btn sm ghost" data-action="ai-clear-chat">清空对话</button>' : '') + '</div>' +
    (!configured ? '<div class="notice amber">' + icon('alert') + '<span>AI 未配置：还没有可用的 Base URL、Key 或模型，不会假装回复。</span></div>' +
      '<div class="row" style="margin-top:12px"><button class="btn primary" data-action="open-admin">去后台配置</button></div>'
    : privacy ? '<div class="notice blue">' + icon('lock') + '<span>隐私模式已开启，AI 对话已隐藏。关闭隐私模式（需输密码）后可见。</span></div>'
    : '<div class="chat-box" id="chat-box">' +
      (chats.length ? chats.map(m => '<div class="msg ' + m.role + '"><div class="msg-meta">' +
        (m.role === 'user' ? '我' : esc(m.model || 'AI')) + '</div>' + esc(m.content) + '</div>').join('')
        : emptyHtml('sparkles', '问点什么，或让它帮你拆一个任务')) +
      (ui.aiBusy ? '<div class="msg assistant">思考中…</div>' : '') + '</div>' +
      (ui.aiMsg ? '<div class="notice red" style="margin-top:10px">' + icon('alert') + '<span>' + esc(ui.aiMsg) + '</span></div>' : '') +
      '<div class="composer" style="margin-top:12px"><textarea id="chat-input" rows="2" placeholder="输入消息，Enter 发送。如「明天下午3点提醒我交PPT」可直接加日程">' + esc(ui.chatDraft || '') + '</textarea>' +
      '<button class="btn primary" data-action="ai-send" ' + (ui.aiBusy ? 'disabled' : '') + '>' + icon('send') + '发送</button></div>' +
      '<p class="muted small" style="margin-top:8px">说「提醒我…」「加个待办…」会自动识别，确认后才写入；普通聊天照常。</p>') +
    '</section>';
  const plan = ui.planPreview;
  const right = '<section class="card ai-pane"><div class="card-head"><h3>规划</h3></div>' +
    (!configured ? '<div class="notice amber">' + icon('alert') + '<span>配置 AI 后可生成今日规划，也可用一句话添加待办/日程，确认后才写入。</span></div>' +
      '<div class="row" style="margin-top:12px"><button class="btn primary" data-action="open-admin">去后台配置</button></div>'
    : '<label class="f"><span>AI 添加待办 / 日程</span><input type="text" id="ai-add-input" value="' + esc(ui.aiAddDraft || '') + '" placeholder="如 周五加个待办复习化妆品透视，高优先级"></label>' +
      '<div class="row" style="margin-top:10px"><button class="btn primary" data-action="ai-add-parse" ' + (ui.aiBusy ? 'disabled' : '') + '>' +
      icon('plus') + (ui.aiBusy ? '识别中…' : 'AI 添加') + '</button>' +
      '<span class="muted small">识别后先确认，可改标题/日期/时间/优先级</span></div>' +
      '<hr class="ai-add-sep">' +
      '<label class="f"><span>规划目标（可选）</span><input type="text" id="plan-goal" value="' + esc(ui.planGoal || '') + '" placeholder="如 复习计量经济学第 3 章"></label>' +
      '<div class="row" style="margin-top:12px"><button class="btn primary" data-action="ai-plan" ' + (ui.aiBusy ? 'disabled' : '') + '>' +
      icon('sparkles') + (ui.aiBusy ? '生成中…' : '生成今日规划') + '</button>' +
      '<span class="muted small">结合今日课程、待办与临近考试</span></div>' +
      (plan && plan.length ? '<div style="margin-top:14px"><p class="muted small">预览（确认后才加入待办）：</p>' +
        plan.map((p, i) => '<div class="list-item"><label class="check"><input type="checkbox" data-plan-check="' + i + '" checked></label>' +
          '<span class="grow">' + esc(p.title) + '</span><span class="chip tabular">' + esc(p.date || todayStr()) + (p.time ? ' ' + esc(p.time) : '') + '</span></div>').join('') +
        '<div class="row" style="margin-top:12px"><button class="btn" data-action="ai-plan-discard">放弃</button>' +
        '<button class="btn primary" data-action="ai-plan-confirm">确认加入待办</button></div></div>' : '')) +
    '</section>';
  return '<div class="page wide"><section class="ai-hero"><h2>AI 伴侣</h2>' +
    '<p class="muted small" style="margin-top:6px">' + (configured
      ? '当前模型 ' + esc(activeModel()) + ' · ' + (detectProtocol(state.ai.baseUrl, state.ai.protocol) === 'anthropic' ? 'Anthropic 协议' : 'OpenAI 协议')
      : '尚未配置 AI，去后台填 Base URL、Key 并选模型。') + '</p></section>' +
    '<div class="ai-grid">' + left + right + '</div></div>';
}
async function generatePlan() {
  if (!aiConfigured()) { toast('AI 未配置，请去后台配置', true); return; }
  ui.aiBusy = true; ui.aiMsg = ''; render();
  const today = todayStr();
  const ctx = {
    date: today, semester: semesterWeekLabel(currentSemester()),
    courses: coursesOnDate(today).map(c => periodStartTime(c.periods) + ' ' + c.name + ' ' + (c.classroom || '')),
    todos: state.todos.filter(t => !t.done).slice(0, 20).map(t => t.title + (t.date ? '（' + t.date + '）' : '')),
    exams: upcomingExams(3).map(e => e.courseName + ' ' + e.date)
  };
  try {
    const text = await callAI([
      { role: 'system', content: '你是学习规划助手。只输出 JSON 数组，不要解释。每项 {"title":"...","date":"YYYY-MM-DD","time":"HH:MM"}，time 可为空字符串。生成 3-6 项今天可执行的规划。' },
      { role: 'user', content: '今天情况：' + JSON.stringify(ctx) + (ui.planGoal ? '\n我的目标：' + ui.planGoal : '') }
    ]);
    const m = /\[[\s\S]*\]/.exec(text);
    if (!m) throw new Error('AI 返回的规划格式无法解析，请重试。');
    const arr = JSON.parse(m[0]);
    ui.planPreview = arr.filter(p => p && p.title).map(p => ({
      title: String(p.title), date: /^\d{4}-\d{2}-\d{2}$/.test(p.date || '') ? p.date : today,
      time: /^\d{2}:\d{2}$/.test(p.time || '') ? p.time : ''
    }));
    if (!ui.planPreview.length) throw new Error('AI 没有生成可用规划，请重试。');
    if (ui.view !== 'ai') ui.view = 'ai';
  } catch (e) {
    ui.aiMsg = e.message || String(e);
    toast(ui.aiMsg, true);
  } finally { ui.aiBusy = false; render(); }
}

/* ---- AI 自然语言添加待办/日程 ----
   双通道：聊聊里识别到添加意图自动走结构化流程；规划栏「AI 添加」入口明确触发。
   AI 只负责解析成结构化动作，写入前必须经确认卡片（可改），取消不写。
   待办进待办列表（可勾选）；日程只是提醒，进日历，不进待办。 */
function looksLikeAddIntent(text) {
  return /提醒我|加个?待办|添加待办|新增待办|加个?日程|添加日程|新增日程|帮我加|帮我记|记一下|别忘了|别忘/.test(String(text || ''));
}
function normalizeAiAdd(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const type = raw.type === 'schedule' ? 'schedule' : raw.type === 'todo' ? 'todo' : '';
  const title = String(raw.title || '').trim();
  if (!type || !title) return null;
  let date = String(raw.date || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !parseDate(date)) date = todayStr();
  let time = String(raw.time || '').trim();
  const tm = /^(\d{1,2}):(\d{2})$/.exec(time);
  time = tm && +tm[1] < 24 && +tm[2] < 60 ? pad2(+tm[1]) + ':' + tm[2] : '';
  const prioMap = { high: 'high', mid: 'mid', medium: 'mid', low: 'low', '高': 'high', '中': 'mid', '低': 'low' };
  return { type, title, date, time, priority: prioMap[String(raw.priority || '').trim().toLowerCase()] || 'mid' };
}
async function parseAiAdd(text) {
  if (!aiConfigured()) throw new Error('AI 未配置：请去后台填 Base URL、Key 并选择模型后再用 AI 添加。');
  const now = new Date();
  const today = todayStr();
  const reply = await callAI([
    { role: 'system', content: [
      '你是 FolioDesk 的指令解析器，把用户一句话解析成一条待办或日程。只输出一个 JSON 对象，不要解释、不要代码块。',
      '格式：{"type":"todo"|"schedule","title":"...","date":"YYYY-MM-DD","time":"HH:MM","priority":"high"|"mid"|"low"}',
      '今天是 ' + today + '（' + WEEKDAY_CN[weekdayOf(today)] + '），当前时间 ' + pad2(now.getHours()) + ':' + pad2(now.getMinutes()) + '。相对日期（明天/后天/周五/下周一等）按今天换算成具体日期；说「周五」指最近的周五（今天已过则下周五），「下周五」指下周的周五。',
      'type 判断：明确说了待办/要做的事/截止 → todo；说了提醒/日程/某时某事的安排 → schedule。',
      'title 简洁，只留事情本身，去掉日期时间词和「提醒我/加个待办」等指令词。没说具体时间 time 填 ""；没说优先级填 "mid"；说了高优先级/紧急填 "high"，不急填 "low"。',
      '如果这句话根本不是添加待办/日程的指令，输出 {"type":"none"}。'
    ].join('\n') },
    { role: 'user', content: text }
  ]);
  const m = /\{[\s\S]*\}/.exec(reply);
  let parsed = null;
  if (m) { try { parsed = JSON.parse(m[0]); } catch (e) { parsed = null; } }
  if (Array.isArray(parsed)) parsed = parsed[0];
  const item = normalizeAiAdd(parsed);
  if (!item) throw new Error('没识别出要添加的待办/日程，换种说法试试，如「明天下午3点提醒我交PPT」。');
  return item;
}
function aiAddConfirmModal(item) {
  ui.aiAddPreview = item;
  openModal('<h3>' + icon('sparkles') + '确认添加' + (item.type === 'schedule' ? '日程' : '待办') + '</h3>' +
    '<p class="muted small" style="margin-bottom:12px">AI 已识别，核对一下，可修改；确认后才写入。' +
    (item.type === 'schedule' ? '日程只是提醒，进日历，不进待办。' : '待办可勾选完成。') + '</p>' +
    '<label class="f"><span>标题</span><input type="text" id="ai-add-title" value="' + esc(item.title) + '"></label>' +
    '<div class="form-grid"><label class="f"><span>类型</span><select id="ai-add-type">' +
    '<option value="todo"' + (item.type === 'todo' ? ' selected' : '') + '>待办</option>' +
    '<option value="schedule"' + (item.type === 'schedule' ? ' selected' : '') + '>日程（提醒）</option></select></label>' +
    '<label class="f"><span>优先级（待办）</span><select id="ai-add-priority">' +
    [['high', '高'], ['mid', '中'], ['low', '低']].map(p => '<option value="' + p[0] + '"' + (item.priority === p[0] ? ' selected' : '') + '>' + p[1] + '</option>').join('') +
    '</select></label>' +
    '<label class="f"><span>日期</span><input type="date" id="ai-add-date" value="' + esc(item.date) + '"></label>' +
    '<label class="f"><span>时间（可空）</span><input type="time" id="ai-add-time" value="' + esc(item.time || '') + '"></label></div>' +
    '<p class="muted small" style="margin-top:10px">' + esc(fmtDateCN(item.date)) + (item.time ? ' ' + esc(item.time) : '') + '</p>' +
    '<div class="modal-foot"><button class="btn" data-action="ai-add-cancel">取消</button>' +
    '<button class="btn primary" data-action="ai-add-confirm">确认添加</button></div>');
}
async function runAiAdd(text, fromChat) {
  ui.aiBusy = true; ui.aiMsg = ''; render();
  try {
    const item = await parseAiAdd(text);
    ui.aiBusy = false; render();
    aiAddConfirmModal(item);
  } catch (e) {
    ui.aiBusy = false;
    ui.aiMsg = e.message || String(e);
    if (fromChat) state.ai.chats.push({ role: 'assistant', content: ui.aiMsg, model: activeModel(), at: new Date().toISOString() });
    saveState(); render();
    toast(ui.aiMsg, true);
  }
}

/* ================= briefing ================= */
function parseRss(xmlText, source) {
  const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
  const nodes = [...doc.querySelectorAll('item, entry')].slice(0, 12);
  const pick = (node, sel) => { const el = node.querySelector(sel); return el ? el.textContent.trim() : ''; };
  return nodes.map(node => {
    let link = pick(node, 'link');
    if (!link) { const l = node.querySelector('link'); link = l ? (l.getAttribute('href') || '') : ''; }
    const pub = pick(node, 'pubDate') || pick(node, 'published') || pick(node, 'updated') || pick(node, 'date');
    const desc = (pick(node, 'description') || pick(node, 'summary')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    return {
      id: uid(), source: source.name, sourceUrl: source.url,
      title: pick(node, 'title'), link, publishedAt: pub, fact: desc.slice(0, 300),
      fetchedAt: new Date().toISOString(), fetchMethod: 'RSS 主进程抓取',
      summary: '', summaryAt: ''
    };
  }).filter(it => it.title);
}
function briefingKeywords() {
  return (state.briefing.keywords || []).map(k => String(k).trim()).filter(Boolean);
}
function briefingMatch(it) {
  const hay = ((it.title || '') + ' ' + (it.fact || '')).toLowerCase();
  return briefingKeywords().find(k => hay.includes(k.toLowerCase())) || '';
}
function sortBriefingItems(items) {
  return items.sort((a, b) =>
    ((briefingMatch(b) ? 1 : 0) - (briefingMatch(a) ? 1 : 0)) ||
    String(b.publishedAt).localeCompare(String(a.publishedAt)));
}
async function refreshBriefing() {
  const enabled = state.briefing.sources.filter(s => s.enabled);
  if (!enabled.length) { toast('没有启用的早报源，去后台打开至少一个', true); return; }
  ui.briefingBusy = true;
  ui.briefingProgress = '正在并行抓取 ' + enabled.length + ' 个源…';
  render();
  const items = []; const errors = [];
  let doneCount = 0;
  // 并行抓取：总耗时约等于最慢的单个源；每个源回来就先上屏，不等全部完成。
  // 单源渲染层 12 秒超时兜底，慢源不拖住整页。
  await Promise.all(enabled.map(async src => {
    const res = await Promise.race([
      fetchText(src.url),
      new Promise(resolve => setTimeout(() => resolve({ ok: false, text: '', error: '超时' }), 12000))
    ]);
    if (res.ok && res.text) {
      try { items.push(...parseRss(res.text, src)); }
      catch (e) { errors.push(src.name + ' 解析失败'); }
    } else errors.push(src.name + ' 抓取失败' + (res.error ? '（' + res.error + '）' : ''));
    doneCount++;
    ui.briefingProgress = '已完成 ' + doneCount + '/' + enabled.length + ' 个源，已抓取 ' + items.length + ' 条…';
    state.briefing.items = sortBriefingItems([...items]).slice(0, 40);
    state.briefing.errors = [...errors];
    render();
  }));
  state.briefing.items = sortBriefingItems(items).slice(0, 40);
  state.briefing.fetchedAt = new Date().toISOString();
  state.briefing.errors = errors;
  ui.briefingProgress = '';
  saveState();
  if (items.length && aiConfigured()) {
    try {
      const top = state.briefing.items.slice(0, 15);
      const text = await callAI([
        { role: 'system', content: '你是早报导读助手。只根据给定的标题与原文摘录写一句话中文摘要，不要编造，不要改标题。只输出 JSON 数组，长度与输入相同，每项是摘要字符串。' },
        { role: 'user', content: JSON.stringify(top.map(it => ({ title: it.title, fact: it.fact }))) }
      ]);
      const m = /\[[\s\S]*\]/.exec(text);
      if (m) {
        const arr = JSON.parse(m[0]);
        top.forEach((it, i) => { if (arr[i]) { it.summary = String(arr[i]); it.summaryAt = new Date().toISOString(); } });
        saveState();
      }
    } catch (e) {
      state.briefing.aiError = e.message || String(e);
      saveState();
    }
  }
  ui.briefingBusy = false; render();
  if (!items.length) toast('早报抓取失败：' + (errors.join('；') || '无数据'), true);
  else toast('已抓取 ' + items.length + ' 条' + (errors.length ? '，部分源失败' : ''));
}
function briefingHtml() {
  const b = state.briefing;
  const kws = briefingKeywords();
  const kwEditor = '<div class="brief-kw"><span class="brief-kw-label">关注关键词</span>' +
    kws.map((k, i) => '<span class="chip blue">' + esc(k) +
      ' <button class="kw-del" data-action="brief-kw-del" data-i="' + i + '" title="删除关键词">×</button></span>').join('') +
    '<input type="text" id="brief-kw-input" placeholder="输入关键词，如 大宗商品、雅思，多个用逗号分隔">' +
    '<button class="btn sm" data-action="brief-kw-add">添加</button>' +
    '<label class="brief-kw-only"><span>仅看命中</span>' +
    '<button class="switch' + (b.keywordOnly ? ' on' : '') + '" data-action="brief-kw-only" aria-label="仅看命中关键词"></button></label></div>' +
    '<p class="muted small" style="margin-top:6px">命中关键词的新闻会置顶并标记，AI 摘要优先生成命中条目。</p>';
  const head = '<section class="card"><div class="card-head"><h3>' + icon('newspaper') + '每日早报</h3>' +
    (b.fetchedAt ? '<span class="chip tabular">抓取于 ' + esc(b.fetchedAt.slice(0, 16).replace('T', ' ')) + '</span>' : '') +
    '<span class="spacer"></span><button class="btn" data-action="open-admin">' + icon('settings') + '早报源开关</button>' +
    '<button class="btn primary" data-action="briefing-refresh" ' + (ui.briefingBusy ? 'disabled' : '') + '>' +
    icon('refresh') + (ui.briefingBusy ? '抓取中…' : '刷新早报') + '</button></div>' +
    (ui.briefingBusy && ui.briefingProgress ? '<p class="muted small" style="margin-top:8px">' + esc(ui.briefingProgress) + '</p>' : '') +
    '<p class="muted small">RSS 并行抓取原文事实，AI 只做导读摘要，不改标题、来源、时间与链接。' +
    (aiConfigured() ? '' : '当前未配置 AI，只显示原文事实，未生成摘要。') + '</p>' + kwEditor +
    ((b.errors && b.errors.length) ? '<div class="notice amber" style="margin-top:10px">' + icon('alert') + '<span>' + esc(b.errors.join('；')) + '</span></div>' : '') +
    (b.aiError ? '<div class="notice amber" style="margin-top:10px">' + icon('alert') + '<span>AI 摘要未生成：' + esc(b.aiError) + '</span></div>' : '') +
    '</section>';
  if (!b.items.length) return '<div class="page wide">' + head + '<section class="card">' +
    emptyHtml('newspaper', '还没有早报。点「刷新早报」从启用的 RSS 源抓取；无网络时这里保持空，不编造内容。') + '</section></div>';
  const visible = sortBriefingItems([...b.items]).filter(it => !b.keywordOnly || briefingMatch(it));
  if (!visible.length) return '<div class="page wide">' + head + '<section class="card">' +
    emptyHtml('newspaper', '本次抓取没有命中关键词的新闻。关掉「仅看命中」可看全部，或换个关键词再刷新。') + '</section></div>';
  const list = '<section class="card">' + visible.map(it => {
    const hit = briefingMatch(it);
    return '<article class="brief-item"><h4>' + (it.link ? '<a href="' + esc(it.link) + '" target="_blank" rel="noreferrer">' + esc(it.title) + '</a>' : esc(it.title)) + '</h4>' +
    '<div class="row" style="margin-top:6px;flex-wrap:wrap"><span class="chip">' + esc(it.source) + '</span>' +
    (hit ? '<span class="chip amber">命中「' + esc(hit) + '」</span>' : '') +
    (it.publishedAt ? '<span class="chip tabular">发布 ' + esc(it.publishedAt) + '</span>' : '') +
    '<span class="chip tabular">抓取 ' + esc((it.fetchedAt || '').slice(0, 16).replace('T', ' ')) + ' · ' + esc(it.fetchMethod || 'RSS') + '</span></div>' +
    (it.fact ? '<div class="fact-box"><div class="box-label">原文事实</div>' + esc(it.fact) + '</div>' : '') +
    (it.summary
      ? '<div class="summary-box"><div class="box-label">AI 导读摘要 · 生成于 ' + esc((it.summaryAt || '').slice(0, 16).replace('T', ' ')) + '</div>' + esc(it.summary) + '</div>'
      : '<div class="summary-box"><div class="box-label">AI 导读摘要</div><span class="muted">' +
        (aiConfigured() ? '未生成（刷新时自动生成）' : '未配置 AI，未生成摘要') + '</span></div>') +
    '<p class="muted tiny" style="margin-top:8px">来源链：' + esc(it.source) + ' RSS（' + esc(it.sourceUrl || '') + '）→ 原文' +
    (it.link ? ' <a href="' + esc(it.link) + '" target="_blank" rel="noreferrer">' + esc(it.link) + '</a>' : '') + '</p></article>';
  }).join('') + '</section>';
  return '<div class="page wide">' + head + list + '</div>';
}

/* ================= admin ================= */
const ADMIN_NAV = [
  { id: 'overview', label: '概览', icon: 'grid' },
  { id: 'modules', label: '功能模块', icon: 'layers' },
  { id: 'navtheme', label: '导航与主题', icon: 'list' },
  { id: 'briefing', label: '早报与 AI', icon: 'newspaper' },
  { id: 'ai', label: 'AI / API 配置', icon: 'sparkles' },
  { id: 'privacy', label: '隐私模式', icon: 'lock' },
  { id: 'data', label: '数据与备份', icon: 'database' },
  { id: 'update', label: '应用更新', icon: 'refresh' }
];
const ADMIN_MODULE_LABELS = { calendar: '日历与课表', todos: '待办', focus: '专注', ai: 'AI 伴侣', academics: '学业', briefing: '每日早报', diary: '日记' };
function adminShellHtml() {
  const s = state.settings;
  const ai = state.ai;
  const protocol = detectProtocol(ai.baseUrl, ai.protocol);
  const isDeepSeekAnthropic = /deepseek/i.test(ai.baseUrl || '') && /\/anthropic/i.test(ai.baseUrl || '');
  const preset = PROVIDER_PRESETS.find(p => p.name === ai.provider);
  const today = todayStr();
  const sem = currentSemester();
  const semCourseCount = sem ? new Set(semesterCourses(sem.id).map(c => normalizeCourseName(c.name) || c.name)).size : 0;
  const openTodos = state.todos.filter(t => !t.done).length;
  const weekFocusMin = focusMinutesThisWeek();
  const weekGoalH = state.checkin.goals.weeklyFocusHours || 8;
  const weekFocusPct = Math.min(100, Math.round(weekFocusMin / (weekGoalH * 60) * 100));
  const monthDiary = state.diary.filter(d => String(d.date || '').startsWith(today.slice(0, 7))).length;
  const mon = addDays(today, -(weekdayOf(today) - 1));
  const dayMins = [0, 1, 2, 3, 4, 5, 6].map(i => focusMinutesOn(addDays(mon, i)));
  const maxDayMin = Math.max(60, ...dayMins);
  const focusBars = dayMins.map((m, i) => {
    const h = Math.max(7, Math.round(m / maxDayMin * 64));
    const val = m ? Math.round(m / 60 * 10) / 10 : 0;
    return '<div class="focus-bar' + (i === weekdayOf(today) - 1 ? ' today' : '') + '">' +
      '<span class="focus-bar-val tabular">' + val + '</span>' +
      '<span class="focus-bar-track"><i style="height:' + h + 'px"></i></span>' +
      '<span class="focus-bar-day">' + '一二三四五六日'[i] + '</span></div>';
  }).join('');
  const moduleRows = MODULES.map(mod => {
    const hidden = s.hiddenModules.includes(mod.id) || s.deletedModules.includes(mod.id);
    return '<div class="admin-module-row"><span class="grow admin-module-name">' + (ADMIN_MODULE_LABELS[mod.id] || mod.label) + '</span>' +
      '<span class="chip ' + (hidden ? '' : 'blue') + '">' + (hidden ? '已隐藏' : '显示中') + '</span>' +
      '<button class="switch' + (hidden ? '' : ' on') + '" data-action="module-toggle-hide" data-id="' + mod.id + '" aria-label="' + (ADMIN_MODULE_LABELS[mod.id] || mod.label) + (hidden ? '显示' : '隐藏') + '" title="' + (hidden ? '点击显示' : '点击隐藏') + '"></button></div>';
  }).join('');
  const navOrder = visibleNav();
  const sourceRows = state.briefing.sources.map((src, i) =>
    '<div class="module-row"><span class="grow"><b>' + esc(src.name) + '</b><br><span class="muted small">' + esc(src.url) + '</span></span>' +
    '<button class="switch' + (src.enabled ? ' on' : '') + '" data-action="source-toggle" data-i="' + i + '" aria-label="早报源开关"></button>' +
    '<button class="icon-btn sm" data-action="source-delete" data-i="' + i + '" title="删除源">' + icon('trash') + '</button></div>').join('');
  const enabledSources = state.briefing.sources.filter(src => src.enabled).length;
  const modelRows = (ai.models || []).map(m => {
    const id = typeof m === 'string' ? m : m.id;
    const isPreset = typeof m === 'object' && m.preset;
    return '<div class="module-row"><span class="grow"><b>' + esc(id) + '</b>' +
      (isPreset ? ' <span class="chip amber">预置兜底</span>' : '') +
      (id === ai.defaultModel ? ' <span class="chip blue">默认</span>' : '') + '</span>' +
      (id !== ai.defaultModel ? '<button class="btn sm" data-action="model-set-default" data-id="' + esc(id) + '">设为默认</button>' : '') +
      '<button class="icon-btn sm" data-action="model-delete" data-id="' + esc(id) + '" title="删除模型">' + icon('trash') + '</button></div>';
  }).join('');

  const sidebar =
    '<aside class="sidebar admin-sidebar"><div class="brand"><img class="brand-mark" src="logo.png" alt="FolioDesk"><div><b>FolioDesk 后台</b><div class="muted small tabular">v' + esc(displayVersion()) + '</div></div></div>' +
    '<div class="admin-user-card">' + avatarHtml() +
    '<span class="grow user-name">' + esc(state.profile.name || '未设置姓名') + '</span>' +
    '<span class="chip blue">个人工作台</span></div>' +
    '<div class="nav-group">管理</div>' +
    ADMIN_NAV.map(n => '<button class="nav-item admin-nav-item' + (ui.adminSection === n.id ? ' active' : '') + '" data-action="admin-nav" data-target="' + n.id + '">' + icon(n.icon) + '<span class="lbl">' + n.label + '</span></button>').join('') +
    '<div class="side-spacer"></div>' +
    '<button class="btn admin-back-btn" data-action="close-admin">' + icon('arrow-left') + '返回前台</button></aside>';

  const metrics =
    '<div class="metric-grid" id="admin-overview">' +
    '<section class="metric-card"><div class="metric-label">本学期课程</div><div class="metric-num tabular">' + semCourseCount + '<span>门</span></div><div class="metric-sub">' + (semCourseCount ? esc(sem.name || '本学期') : '暂无课程') + '</div></section>' +
    '<section class="metric-card"><div class="metric-label">未完成待办</div><div class="metric-num tabular">' + openTodos + '<span>件</span></div><div class="metric-sub">' + (openTodos ? '还有 ' + openTodos + ' 件未完成' : '暂无待办') + '</div></section>' +
    '<section class="metric-card"><div class="metric-label">本周专注</div><div class="metric-num tabular">' + Math.round(weekFocusMin / 60 * 10) / 10 + '<span>小时</span></div><div class="metric-sub">周目标 ' + weekGoalH + ' 小时 · 已完成 <b class="tabular">' + weekFocusPct + '%</b></div></section>' +
    '<section class="metric-card"><div class="metric-label">本月日记</div><div class="metric-num tabular">' + monthDiary + '<span>篇</span></div><div class="metric-sub">' + (monthDiary ? '本月已记录 ' + monthDiary + ' 篇' : '暂无日记') + '</div></section></div>';

  return '<div class="shell admin-shell">' + sidebar +
    '<div class="main"><header class="topbar admin-topbar"><span class="admin-top-title">我的后台</span><span class="spacer"></span>' +
    '<button class="btn sm" data-action="theme-toggle">' + (s.theme === 'dark' ? '浅色' : '深色') + '</button>' +
    '<button class="btn sm primary" data-action="close-admin">返回前台</button></header>' +
    '<div class="content admin-content"><div class="admin-page">' +
    '<h1 class="admin-title">我的后台</h1>' +
    (ui.adminMsg ? '<div class="notice ' + (ui.adminMsgErr ? 'red' : 'green') + '">' + icon(ui.adminMsgErr ? 'alert' : 'check') + '<span>' + esc(ui.adminMsg) + '</span></div>' : '') +
    metrics +

    '<div class="admin-masonry">' +
    '<section class="card" id="admin-modules"><div class="card-head"><h3>功能模块</h3></div>' + moduleRows + '</section>' +
    '<section class="card admin-focus-card"><div class="card-head"><h3>本周专注</h3><span class="spacer"></span>' +
    '<span class="chip blue tabular">' + Math.round(weekFocusMin / 60 * 10) / 10 + ' 小时</span></div>' +
    '<div class="focus-bars">' + focusBars + '</div></section>' +

    '<section class="card" id="admin-navtheme"><div class="card-head"><h3>导航与主题</h3><span class="spacer"></span><span class="chip">已切到后台</span></div>' +
    '<div class="module-row"><span class="grow"><b>深色模式</b><br><span class="muted small">铬银未来 · 深浅可切</span></span>' +
    '<button class="switch' + (s.theme === 'dark' ? ' on' : '') + '" data-action="theme-toggle" aria-label="深色模式"></button></div>' +
    navOrder.map((n, i) => '<div class="module-row"><span class="module-ic">' + icon(n.icon) + '</span><span class="grow">' + n.label + '</span>' +
      '<button class="icon-btn sm" data-action="nav-move" data-id="' + n.id + '" data-dir="-1" ' + (i === 0 ? 'disabled' : '') + '>' + icon('arrow-up') + '</button>' +
      '<button class="icon-btn sm" data-action="nav-move" data-id="' + n.id + '" data-dir="1" ' + (i === navOrder.length - 1 ? 'disabled' : '') + '>' + icon('arrow-down') + '</button></div>').join('') +
    '</section>' +

    '<section class="card" id="admin-briefing"><div class="card-head"><h3>早报与 AI</h3><span class="spacer"></span>' +
    '<span class="chip blue tabular">早报源 ' + enabledSources + ' 个</span></div>' +
    '<p class="muted small">爬虫/RSS 抓取事实，AI 只做导读摘要；新闻保留来源与原文链接可溯源。</p>' + sourceRows +
    '<div class="form-grid" style="margin-top:14px"><label class="f"><span>源名称</span><input type="text" id="src-name" placeholder="如 新华网"></label>' +
    '<label class="f"><span>RSS 地址</span><input type="text" id="src-url" placeholder="https://…/rss"></label></div>' +
    '<div class="row" style="margin-top:12px"><button class="btn" data-action="source-add">' + icon('plus') + '添加源</button></div></section>' +

    '<section class="card" id="admin-ai"><div class="card-head"><h3>AI / API 配置</h3><span class="spacer"></span>' +
    (aiConfigured() ? '<span class="chip green">已配置</span>' : '<span class="chip amber">未配置</span>') + '</div>' +
    '<div class="form-grid">' +
    '<label class="f"><span>服务商</span><select id="ai-provider" data-change="ai-provider">' +
    '<option value="">选择服务商…</option>' +
    PROVIDER_PRESETS.map(p => '<option value="' + esc(p.name) + '"' + (ai.provider === p.name ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '</select></label>' +
    '<label class="f"><span>协议</span><select id="ai-protocol">' +
    '<option value="openai"' + (protocol === 'openai' ? ' selected' : '') + '>OpenAI 协议</option>' +
    '<option value="anthropic"' + (protocol === 'anthropic' ? ' selected' : '') + '>Anthropic 协议</option></select></label>' +
    '<label class="f" style="grid-column:1/-1"><span>Base URL</span><input type="text" id="ai-base-url" value="' + esc(ai.baseUrl) + '" placeholder="https://api.deepseek.com"></label>' +
    '<label class="f" style="grid-column:1/-1"><span>API Key（只存本地，不随导出）</span><span class="row">' +
    '<input type="' + (ui.showKey ? 'text' : 'password') + '" id="ai-api-key" value="' + esc(ai.apiKey) + '" placeholder="sk-…" style="flex:1" autocomplete="off">' +
    '<button class="icon-btn" data-action="ai-toggle-key" title="显示/隐藏 Key">' + icon(ui.showKey ? 'eye-off' : 'eye') + '</button></span></label>' +
    '<label class="f"><span>默认模型</span><select id="ai-default-model">' + modelOptionsHtml(ai.defaultModel) + '</select></label>' +
    '<label class="f"><span>手动添加模型</span><span class="row"><input type="text" id="ai-manual-model" placeholder="模型 ID" style="flex:1">' +
    '<button class="btn" data-action="model-add-manual">添加</button></span></label></div>' +
    (isDeepSeekAnthropic ? '<div class="notice amber" style="margin-top:12px">' + icon('alert') +
      '<span>这是 DeepSeek 的 Anthropic 兼容地址。想用 OpenAI 协议可一键改成 https://api.deepseek.com。</span>' +
      '<button class="btn sm" data-action="ai-fix-deepseek">一键改地址</button></div>' : '') +
    '<p class="muted small" style="margin-top:10px">地址含 /anthropic 时自动按 Anthropic 协议识别。识别模型与对话都经主进程代理，不受跨域限制；错误信息不回显 Key。</p>' +
    '<div class="row" style="margin-top:14px;flex-wrap:wrap">' +
    '<button class="btn primary" data-action="ai-save-config">保存配置</button>' +
    '<button class="btn" data-action="ai-fetch-models">' + icon('refresh') + '识别模型</button>' +
    '<button class="btn" data-action="ai-test">测试连接</button>' +
    (preset && preset.models.length ? '<button class="btn" data-action="ai-add-preset-models">一键加入预置模型（兜底）</button>' : '') +
    '</div>' +
    (modelRows ? '<h4 class="muted small" style="margin:16px 0 4px">可用模型（前台可选）</h4>' + modelRows
      : '<p class="muted small" style="margin-top:14px">还没有模型：填好地址与 Key 后点「识别模型」，或手动添加 / 加入预置兜底。</p>') +
    '</section>' +

    '<section class="card" id="admin-privacy"><div class="card-head"><h3>隐私模式</h3><span class="spacer"></span>' +
    '<button class="switch' + (s.privacy ? ' on' : '') + '" data-action="privacy-toggle" aria-label="隐私模式开关"></button></div>' +
    '<p class="muted small">开启免密；关闭须输对密码，输错继续隐藏。开启时隐藏日记标题正文、具体心情与 AI 对话，只显示篇数日期；课表、日程、待办、学分、专注照常。锁定中导出/导入不能绕过。' +
    (s.privacyPasswordHash ? '已设置密码（哈希保存，不随导出）。' : '尚未设置密码。') + '</p>' +
    '<div class="form-grid" style="margin-top:14px">' +
    '<label class="f"><span>' + (s.privacyPasswordHash ? '新密码' : '设置密码') + '</span><input type="password" id="privacy-pw1" autocomplete="new-password"></label>' +
    '<label class="f"><span>再输一次确认</span><input type="password" id="privacy-pw2" autocomplete="new-password"></label></div>' +
    '<div class="row" style="margin-top:12px"><button class="btn primary" data-action="privacy-set-password">保存密码</button>' +
    (s.privacyPasswordHash ? '<button class="btn danger" data-action="privacy-clear-password">清除密码</button>' : '') + '</div></section>' +

    '<section class="card" id="admin-data"><div class="card-head"><h3>数据与备份</h3></div>' +
    '<p class="muted small">数据保存在本机应用数据目录，重启不丢。导出 JSON 不包含 API Key、隐私密码与二级密码；导入会覆盖当前数据（保留本机 Key、隐私密码与二级密码）。</p>' +
    '<div class="row" style="margin-top:14px;flex-wrap:wrap">' +
    '<button class="btn primary" data-action="data-export">' + icon('download') + '导出 / 备份 JSON</button>' +
    '<button class="btn" data-action="data-import">' + icon('upload') + '导入 JSON</button>' +
    '<button class="btn danger" data-action="data-reset">清空全部数据</button></div>' +
    '<p class="muted small" style="margin-top:14px">' + (state.lastImportSnapshot
      ? '上次导入：' + esc(importSnapshotInfo()) + '。导错了可撤回，恢复到导入前（只保留最近一次，撤回后失效）。'
      : '暂无可撤回的导入。每次导入课表/考试安排前会自动保存导入前快照，导错了可在这里撤回。') + '</p>' +
    '<div class="row" style="margin-top:10px"><button class="btn" data-action="import-undo" ' + (state.lastImportSnapshot ? '' : 'disabled') + '>' + icon('restore') + '撤回上次导入</button></div>' +
    '<h4 class="muted small" style="margin:18px 0 4px">' + icon('lock') + ' 二级密码（清空保护）</h4>' +
    '<p class="muted small">独立于隐私模式密码：点「清空全部数据」必须先输对二级密码，输错或取消不会清空。' +
    (s.resetPasswordHash ? '已设置（盐哈希保存，不随导出）。修改或清除须先输当前二级密码。' : '尚未设置——未设置时点清空会先强制设置，设置好才能继续清空。') +
    '清空后数据回到空白初始，二级密码与隐私密码保留（避免锁死），AI 配置等其余数据一并清空。</p>' +
    '<div class="form-grid" style="margin-top:12px">' +
    (s.resetPasswordHash ? '<label class="f" style="grid-column:1/-1"><span>当前二级密码（修改/清除时必填）</span><input type="password" id="reset-pw-current" autocomplete="current-password"></label>' : '') +
    '<label class="f"><span>' + (s.resetPasswordHash ? '新二级密码' : '设置二级密码') + '</span><input type="password" id="reset-pw1" autocomplete="new-password"></label>' +
    '<label class="f"><span>再输一次确认</span><input type="password" id="reset-pw2" autocomplete="new-password"></label></div>' +
    '<div class="row" style="margin-top:12px"><button class="btn primary" data-action="reset-set-password">' + (s.resetPasswordHash ? '修改二级密码' : '保存二级密码') + '</button>' +
    (s.resetPasswordHash ? '<button class="btn danger" data-action="reset-clear-password">清除二级密码</button>' : '') + '</div></section>' +

    '<section class="card" id="admin-update"><div class="card-head"><h3>应用更新</h3><span class="spacer"></span>' +
    '<span class="chip blue tabular" style="font-size:15px;padding:6px 14px">当前版本 v' + esc(displayVersion()) + '</span></div>' +
    '<p class="muted small">以后更新不用再下载整个应用：拿到小更新包（几百 KB）后点「导入更新包」，校验通过会自动替换并重启，你的数据不受影响。也可以填更新地址检查新版。</p>' +
    (ui.updateMsg ? '<div class="notice ' + (ui.updateErr ? 'red' : 'green') + '" style="margin-top:12px">' + icon(ui.updateErr ? 'alert' : 'check') + '<span>' + esc(ui.updateMsg) + '</span></div>' : '') +
    '<div class="row" style="margin-top:14px;flex-wrap:wrap">' +
    '<button class="btn primary" data-action="update-import" ' + (ui.updateBusy ? 'disabled' : '') + '>' + icon('upload') + '导入更新包</button></div>' +
    '<div class="form-grid" style="margin-top:14px"><label class="f" style="grid-column:1/-1"><span>更新地址（manifest JSON，可选）</span>' +
    '<input type="text" id="update-url" value="' + esc(s.updateUrl || '') + '" placeholder="https://…/foliodesk-update.json"></label></div>' +
    '<div class="row" style="margin-top:12px;flex-wrap:wrap">' +
    '<button class="btn" data-action="update-check" ' + (ui.updateBusy ? 'disabled' : '') + '>' + icon('refresh') + '检查更新</button>' +
    (ui.updateAvailable ? '<button class="btn primary" data-action="update-download" ' + (ui.updateBusy ? 'disabled' : '') + '>下载并更新到 v' + esc(ui.updateAvailable.version) + '</button>' : '') +
    '</div>' +
    (ui.updateAvailable && ui.updateAvailable.notes ? '<p class="muted small" style="margin-top:10px">更新说明：' + esc(ui.updateAvailable.notes) + '</p>' : '') +
    '</section></div>' +
    '</div></div></div></div>';
}
function readAiConfigFromForm() {
  return {
    provider: fieldVal('ai-provider'),
    protocol: fieldVal('ai-protocol') || 'openai',
    baseUrl: fieldVal('ai-base-url'),
    apiKey: fieldVal('ai-api-key'),
    defaultModel: fieldVal('ai-default-model')
  };
}
function applyAiConfig(cfg) {
  const detected = detectProtocol(cfg.baseUrl, cfg.protocol);
  const norm = normalizeBaseUrl(cfg.baseUrl, detected);
  state.ai.provider = cfg.provider;
  state.ai.protocol = detected;
  state.ai.baseUrl = norm.url;
  state.ai.apiKey = cfg.apiKey;
  if (cfg.defaultModel) state.ai.defaultModel = cfg.defaultModel;
  if (!state.ai.selectedModel && state.ai.defaultModel) state.ai.selectedModel = state.ai.defaultModel;
  return norm.notes;
}
function adminMessage(msg, isErr) { ui.adminMsg = msg; ui.adminMsgErr = !!isErr; render(); }

/* ================= privacy & data ================= */
async function hashPassword(pw, salt) { return sha256(salt + ':' + pw); }
function promptPassword(title, onOk) {
  ui._passwordOk = onOk;
  openModal('<h3>' + icon('lock') + esc(title) + '</h3>' +
    '<label class="f"><span>隐私密码</span><input type="password" id="unlock-pw" autocomplete="current-password"></label>' +
    '<div id="unlock-err"></div>' +
    '<div class="modal-foot"><button class="btn" data-action="modal-close">取消</button>' +
    '<button class="btn primary" data-action="privacy-unlock-confirm">确认</button></div>');
}
async function togglePrivacy() {
  if (!state.settings.privacy) {
    state.settings.privacy = true; saveState(); render();
    toast('隐私模式已开启');
    return;
  }
  if (!state.settings.privacyPasswordHash) {
    state.settings.privacy = false; saveState(); render();
    toast('隐私模式已关闭');
    return;
  }
  promptPassword('关闭隐私模式', () => {
    state.settings.privacy = false; saveState(); render();
    toast('隐私模式已关闭');
  });
}
async function guardPrivacyForData(actionLabel, proceed) {
  if (!state.settings.privacy) { proceed(); return; }
  if (!state.settings.privacyPasswordHash) {
    toast('隐私模式锁定中：请先关闭隐私模式再' + actionLabel + '，不能绕过。', true);
    return;
  }
  promptPassword(actionLabel + '前验证', proceed);
}
/* 二级密码：独立于隐私密码，专门保护「清空全部数据」。盐哈希存储，不随导出/导入/撤回快照流转。 */
async function verifyResetPassword(pw) {
  if (!state.settings.resetPasswordHash) return false;
  return (await hashPassword(pw, state.settings.resetSalt || '')) === state.settings.resetPasswordHash;
}
async function saveResetPassword(pw) {
  const salt = uid() + uid();
  state.settings.resetSalt = salt;
  state.settings.resetPasswordHash = await hashPassword(pw, salt);
  saveState();
}
function promptResetPassword(onOk) {
  ui._resetPasswordOk = onOk;
  openModal('<h3>' + icon('lock') + '清空数据 · 二级密码验证</h3>' +
    '<p class="muted small">清空全部数据前须输对二级密码（独立于隐私模式密码）。输错或取消都不会清空。</p>' +
    '<label class="f"><span>二级密码</span><input type="password" id="reset-unlock-pw" autocomplete="current-password"></label>' +
    '<div id="reset-unlock-err"></div>' +
    '<div class="modal-foot"><button class="btn" data-action="reset-pw-cancel">取消</button>' +
    '<button class="btn primary" data-action="reset-pw-verify-confirm">验证并继续</button></div>');
}
function promptSetResetPasswordThen(onOk) {
  ui._resetPasswordOk = onOk;
  openModal('<h3>' + icon('lock') + '先设置二级密码</h3>' +
    '<p class="muted small">尚未设置二级密码。为防止误删，清空前必须先设置一个二级密码（独立于隐私模式密码，盐哈希保存、不随导出）。设置后还要再确认一次才会清空，现在不会动你的数据。</p>' +
    '<label class="f"><span>设置二级密码</span><input type="password" id="reset-new-pw1" autocomplete="new-password"></label>' +
    '<label class="f" style="margin-top:10px"><span>再输一次确认</span><input type="password" id="reset-new-pw2" autocomplete="new-password"></label>' +
    '<div id="reset-unlock-err"></div>' +
    '<div class="modal-foot"><button class="btn" data-action="reset-pw-cancel">取消</button>' +
    '<button class="btn primary" data-action="reset-pw-set-continue">设置并继续</button></div>');
}
function startDataReset() {
  const proceed = () => confirmModal('清空全部数据',
    '将清空学期、课程、待办、日程、日记、打卡、AI 配置等全部数据，回到空白初始状态。二级密码与隐私密码会保留（避免锁死），下次清空仍须输二级密码。确认？',
    '确认清空', () => {
      const keepPrivacyHash = state.settings.privacyPasswordHash;
      const keepPrivacySalt = state.settings.privacySalt;
      const keepResetHash = state.settings.resetPasswordHash;
      const keepResetSalt = state.settings.resetSalt;
      const keepActivated = state.settings.activated;
      const keepActivatedAt = state.settings.activatedAt;
      const keepInviteHash = state.settings.inviteHash;
      state = defaultState();
      state.settings.activated = keepActivated;
      state.settings.activatedAt = keepActivatedAt;
      state.settings.inviteHash = keepInviteHash;
      state.settings.privacyPasswordHash = keepPrivacyHash;
      state.settings.privacySalt = keepPrivacySalt;
      state.settings.resetPasswordHash = keepResetHash;
      state.settings.resetSalt = keepResetSalt;
      ui.view = 'dashboard'; ui.admin = false;
      saveState(); render({ top: true }); toast('已回到空白初始状态（二级密码与隐私密码已保留）');
    }, true);
  if (!state.settings.resetPasswordHash) promptSetResetPasswordThen(proceed);
  else promptResetPassword(proceed);
}
function exportStateJson() {
  const copy = JSON.parse(JSON.stringify(state));
  if (copy.ai) copy.ai.apiKey = '';
  if (copy.settings) { copy.settings.privacyPasswordHash = ''; copy.settings.privacySalt = ''; copy.settings.resetPasswordHash = ''; copy.settings.resetSalt = ''; copy.settings.activated = false; copy.settings.activatedAt = ''; copy.settings.inviteHash = ''; }
  delete copy.lastImportSnapshot;
  return JSON.stringify(copy, null, 2);
}
async function doExport() {
  const content = exportStateJson();
  const fileName = 'foliodesk-backup-' + todayStr() + '.json';
  if (hasBridge && window.folio.exportFile) {
    const res = await window.folio.exportFile({ fileName, content });
    if (res && res.ok) toast('已导出到 ' + res.path);
    return;
  }
  const blob = new Blob([content], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = fileName; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('已导出备份 JSON');
}
function applyImportedState(parsed) {
  const keepKey = state.ai.apiKey;
  const keepHash = state.settings.privacyPasswordHash;
  const keepSalt = state.settings.privacySalt;
  const keepResetHash = state.settings.resetPasswordHash;
  const keepResetSalt = state.settings.resetSalt;
  const keepActivated = state.settings.activated;
  const keepActivatedAt = state.settings.activatedAt;
  const keepInviteHash = state.settings.inviteHash;
  state = normalizeState(parsed);
  state.settings.activated = keepActivated;
  state.settings.activatedAt = keepActivatedAt;
  state.settings.inviteHash = keepInviteHash;
  state.ai.apiKey = keepKey;
  state.settings.privacyPasswordHash = keepHash;
  state.settings.privacySalt = keepSalt;
  state.settings.resetPasswordHash = keepResetHash;
  state.settings.resetSalt = keepResetSalt;
  state.lastImportSnapshot = null;
  ui.view = 'dashboard'; ui.admin = false;
  saveState(); render({ top: true });
  toast('导入完成');
}
async function doImport() {
  if (hasBridge && window.folio.importFile) {
    const res = await window.folio.importFile();
    if (!res || !res.ok) return;
    try {
      const parsed = JSON.parse(res.content);
      confirmModal('导入数据', '导入将覆盖当前全部数据（保留本机 API Key、隐私密码与二级密码）。确认导入？', '确认导入',
        () => applyImportedState(parsed), true);
    } catch (e) { toast('导入失败：文件不是有效的 JSON', true); }
    return;
  }
  pickFile('data', '.json,application/json');
}

/* ================= import parsing ================= */
function parseCourseText(text) {
  const rows = [];
  const wdMap = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '日': 7, '天': 7 };
  String(text || '').split(/\r?\n/).forEach(line => {
    line = line.trim();
    if (!line || /星期|节次|课程名/.test(line) && line.includes(',')) {
      if (/^(星期|周几|weekday)/i.test(line)) return;
      if (!line) return;
    }
    const parts = line.split(/[,，\t;；]/).map(x => x.trim()).filter(Boolean);
    if (parts.length < 3) return;
    let weekday = parseInt(parts[0], 10);
    if (!(weekday >= 1 && weekday <= 7)) {
      const m = /周([一二三四五六日天])|星期([一二三四五六日天])/.exec(parts[0]);
      weekday = m ? wdMap[m[1] || m[2]] : 0;
    }
    if (!weekday) return;
    rows.push({
      weekday, periods: parts[1] || '', course: parts[2] || '',
      weeks: parts[3] || '', classroom: parts[4] || '', teacher: parts[5] || ''
    });
  });
  return rows.filter(r => r.course);
}
function parseCourseIcs(text) {
  const rows = [];
  const events = String(text || '').split(/BEGIN:VEVENT/i).slice(1);
  events.forEach(ev => {
    const get = key => { const m = new RegExp('^' + key + '[^:\\r\\n]*:([^\\r\\n]+)', 'im').exec(ev); return m ? m[1].trim() : ''; };
    const summary = get('SUMMARY');
    const dt = get('DTSTART');
    const loc = get('LOCATION');
    const dm = /(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/.exec(dt);
    if (!summary || !dm) return;
    const date = new Date(+dm[1], +dm[2] - 1, +dm[3]);
    const weekday = date.getDay() === 0 ? 7 : date.getDay();
    const hour = dm[4] ? +dm[4] : 8;
    let period = 1;
    Object.entries(PERIOD_START).forEach(([p, t]) => { if (parseInt(t, 10) <= hour) period = +p; });
    if (period % 2 === 0) period -= 1;
    rows.push({ weekday, periods: period + '-' + (period + 1), course: summary, weeks: '', classroom: loc, teacher: '' });
  });
  // dedupe same course/weekday/periods
  const seen = new Set();
  return rows.filter(r => {
    const k = r.weekday + '|' + r.periods + '|' + r.course;
    if (seen.has(k)) return false; seen.add(k); return true;
  });
}
function splitCsvLine(line) {
  const out = []; let cur = ''; let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') { if (inQ && line[i + 1] === '"') { cur += '"'; i++; } else inQ = !inQ; }
    else if (c === ',' && !inQ) { out.push(cur.trim()); cur = ''; }
    else cur += c;
  }
  out.push(cur.trim());
  return out;
}
function parseExamCsv(text) {
  const lines = String(text || '').split(/\r?\n/).filter(l => l.trim());
  if (!lines.length) return [];
  const head = splitCsvLine(lines[0]);
  const idx = name => head.findIndex(h => h.includes(name));
  const ci = idx('课程'), ti = idx('考试时间'), li = idx('考试地点'), cai = idx('校区'),
    ni = idx('考试名称'), mi = idx('考试方式'), vi = idx('场地');
  const rows = [];
  lines.slice(1).forEach(line => {
    const p = splitCsvLine(line);
    const timeRaw = ti >= 0 ? p[ti] : '';
    const tm = /(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:\D+(\d{1,2}):(\d{2})\s*[-~至]\s*(\d{1,2}):(\d{2}))?/.exec(timeRaw || '');
    if (!tm || !(ci >= 0 && p[ci])) return;
    rows.push({
      courseName: p[ci],
      date: tm[1] + '-' + pad2(+tm[2]) + '-' + pad2(+tm[3]),
      startTime: tm[4] ? pad2(+tm[4]) + ':' + tm[5] : '',
      endTime: tm[6] ? pad2(+tm[6]) + ':' + tm[7] : '',
      location: li >= 0 ? (p[li] || '') : '', campus: cai >= 0 ? (p[cai] || '') : '',
      examName: ni >= 0 ? (p[ni] || '') : '', method: mi >= 0 ? (p[mi] || '') : '',
      venue: vi >= 0 ? (p[vi] || '') : ''
    });
  });
  return rows;
}
function pickFile(mode, accept) {
  ui._fileMode = mode;
  const input = document.getElementById('hidden-file');
  input.accept = accept || '';
  input.value = '';
  input.click();
}

const COURSE_IMAGE_PROMPT = [
  '这是一张大学课表图片。请识别其中每一门课程安排，只输出一个 JSON 对象，不要输出任何解释或 Markdown。',
  '格式：{"semesterName":"学期名或空字符串","courses":[{"course":"课程名","weekday":1,"periods":"1-2","weeks":"9-16周","classroom":"文博404","teacher":"教师名","credit":4}]}',
  '规则：',
  '1. weekday 用数字：周一=1，周二=2，周三=3，周四=4，周五=5，周六=6，周日=7，按课程所在的星期列判断。',
  '2. periods 用节次范围，如 "1-2"、"7-8"、"11-12"，按课程所在的节次行判断。',
  '3. weeks 写周次原文，如 "9-16周"、"1-16周"、"2-8周(双)"，保留单双周标注。',
  '4. classroom 只写场地/教室号，如 "文博404"、"1-213"、"文德201"；去掉校区名和"-多媒体教室/-计算机实验室"等后缀；没有就填空字符串。',
  '5. course 只写课程名，去掉括号里的课程编号。teacher 写教师姓名。credit 写学分数字，没有就填 0。',
  '6. 同一门课在不同星期/节次出现多次时，每次单独输出一条。',
  '7. 忽略姓名、学号、打印时间、选课备注、校区、课程编号，绝不要把学号写进 JSON。看不清的字段填空字符串或 0，不要编造。'
].join('\n');
function parseCourseVisionJson(text) {
  let raw = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  const start = raw.search(/[{[]/);
  const end = Math.max(raw.lastIndexOf('}'), raw.lastIndexOf(']'));
  if (start < 0 || end <= start) throw new Error('AI 返回里没有可解析的 JSON');
  const parsed = JSON.parse(raw.slice(start, end + 1));
  const list = Array.isArray(parsed) ? parsed : (parsed.courses || parsed.rows || []);
  const rows = (Array.isArray(list) ? list : []).map(r => ({
    course: String((r && (r.course || r.name)) || '').replace(/[（(][^）)]*[）)]\s*$/, '').trim(),
    weekday: normalizeWeekday(r && r.weekday),
    periods: normalizePeriods(r && r.periods),
    weeks: String((r && r.weeks) || '').trim(),
    classroom: String((r && (r.classroom || r.location || r.venue)) || '').trim(),
    teacher: String((r && r.teacher) || '').trim(),
    credit: parseFloat(r && r.credit) || 0
  })).filter(r => r.course && r.weekday >= 1 && r.weekday <= 7);
  return { rows, semesterName: (!Array.isArray(parsed) && parsed.semesterName) ? String(parsed.semesterName).trim() : '' };
}
async function handleCourseImage(file) {
  ui.importTab = 'course'; ui.importOpen = true;
  if (ui.view !== 'calendar') ui.view = 'calendar';
  if (!aiConfigured()) {
    ui.importMsg = '图片识别需要 AI 视觉模型：请先去后台「AI / API 配置」填 Base URL、Key 并选择支持视觉的模型，再上传图片。也可以改用课表 PDF 导入（不需要 AI）。';
    render(); return;
  }
  if (file.size > 10 * 1024 * 1024) {
    ui.importMsg = '图片太大了（超过 10MB），请压缩或截图后再上传。';
    render(); return;
  }
  ui.importBusy = true; ui.importMsg = '';
  render();
  try {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('图片读取失败'));
      reader.readAsDataURL(file);
    });
    const mime = (file.type || (/\.png$/i.test(file.name || '') ? 'image/png' : 'image/jpeg')).toLowerCase();
    const protocol = detectProtocol(state.ai.baseUrl, state.ai.protocol);
    const content = protocol === 'anthropic'
      ? [{ type: 'image', source: { type: 'base64', media_type: mime, data: dataUrl.split(',')[1] || '' } },
         { type: 'text', text: COURSE_IMAGE_PROMPT }]
      : [{ type: 'text', text: COURSE_IMAGE_PROMPT },
         { type: 'image_url', image_url: { url: dataUrl } }];
    const text = await callAI([{ role: 'user', content }], { maxTokens: 4096 });
    const res = parseCourseVisionJson(text);
    if (!res.rows.length) {
      ui.importMsg = 'AI 没从图片里识别到课程。请确认图片是完整课表、尽量清晰平整，或换支持视觉的模型再试；也可以改用 PDF 导入。';
      render(); return;
    }
    ui.importPreview = { rows: res.rows, semesterName: res.semesterName, textCount: null, source: 'image' };
    ui.importMsg = '图片识别完成：' + res.rows.length + ' 条。请逐行核对（尤其是星期、节次、周次、教室），确认后才写入；导错了导入后可撤回。';
    render();
  } catch (e) {
    const msg = String((e && e.message) || e);
    ui.importMsg = '图片识别失败：' + msg +
      (/image|vision|multimodal|unsupported|content type|invalid.*content/i.test(msg)
        ? '。当前模型可能不支持视觉/图片输入，请在后台换一个支持视觉的模型再试，或改用 PDF 导入。' : '');
    render();
  } finally {
    ui.importBusy = false;
    render();
  }
}
async function handleCourseFile(file) {
  ui.importMsg = '';
  try {
    const name = (file.name || '').toLowerCase();
    if (/\.(jpe?g|png|webp)$/.test(name) || /^image\//.test(file.type || '')) {
      await handleCourseImage(file);
      return;
    }
    if (name.endsWith('.pdf')) {
      const buf = await file.arrayBuffer();
      const res = await window.parseTimetablePdf(buf);
      if (!res.rows || !res.rows.length) {
        ui.importMsg = 'PDF 没识别到课程' + (res.error ? '：' + res.error : '') + '。可改用 CSV / ICS / 粘贴文本兜底。';
        render(); return;
      }
      ui.importPreview = { rows: res.rows, semesterName: res.semesterName || '', textCount: res.textCount };
    } else {
      const text = await file.text();
      const rows = name.endsWith('.ics') ? parseCourseIcs(text) : parseCourseText(text);
      if (!rows.length) { ui.importMsg = '文件里没解析到课程行，请检查格式（周几,节次,课程,周次,教室,教师）。'; render(); return; }
      ui.importPreview = { rows, semesterName: '', textCount: null };
    }
    ui.importTab = 'course'; ui.importOpen = true;
    if (ui.view !== 'calendar') ui.view = 'calendar';
    render();
  } catch (e) {
    ui.importMsg = '导入识别失败：' + (e.message || e);
    render();
  }
}
async function handleExamFile(file) {
  ui.importMsg = '';
  try {
    const name = (file.name || '').toLowerCase();
    let rows = [];
    if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
      const buf = await file.arrayBuffer();
      const res = await window.parseExamXlsx(buf);
      if (res.error && !res.rows.length) { ui.importMsg = res.error; render(); return; }
      rows = res.rows;
    } else {
      rows = parseExamCsv(await file.text());
    }
    if (!rows.length) { ui.importMsg = '没识别到考试行，请确认表头为 课程名称|考试时间|考试地点|考试校区|考试名称|考试方式|场地简称。'; render(); return; }
    ui.examPreview = rows;
    ui.importTab = 'exam'; ui.importOpen = true;
    if (ui.view !== 'calendar') ui.view = 'calendar';
    render();
  } catch (e) {
    ui.importMsg = '考试导入识别失败：' + (e.message || e);
    render();
  }
}
function confirmCourseImport() {
  const p = ui.importPreview;
  if (!p || !p.rows.length) return;
  // 确认前先把预览表里当前输入同步回来，防止 input 事件漏同步导致教室列丢失
  document.querySelectorAll('[data-preview]').forEach(el => {
    const row = p.rows[+el.dataset.i];
    if (row) row[el.dataset.preview] = el.dataset.preview === 'weekday' ? +el.value : el.value;
  });
  if (!p.rows.some(r => r.course && String(r.course).trim())) { toast('没有可导入的课程行', true); return; }
  const target = fieldVal('import-target');
  if (target && target !== '__new__' && !state.semesters.some(x => x.id === target)) { toast('所选学期不存在', true); return; }
  takeImportSnapshot('course', '导入课表（' + p.rows.length + ' 条' + (p.source === 'image' ? '，图片识别' : '') + '）');
  let sem, mergedSemester = false;
  if (target === '__new__' || !target) {
    const wantedName = fieldVal('import-semester-name') || p.semesterName || '新学期';
    // 已有同名学期时直接并入，避免建出第二个同名学期、地点补到看不见的学期里
    sem = state.semesters.find(x => normalizeCourseName(x.name) === normalizeCourseName(wantedName));
    if (sem) mergedSemester = true;
    else {
      sem = {
        id: uid(),
        name: wantedName,
        startDate: fieldVal('import-start-date'),
        teachingWeeks: Math.max(1, parseInt(fieldVal('import-teaching-weeks'), 10) || 16),
        examWeeks: Math.max(0, parseInt(fieldVal('import-exam-weeks'), 10) || 0)
      };
      if (fieldVal('import-exam-weeks') === '') sem.examWeeks = 2;
      state.semesters.push(sem);
    }
  } else {
    sem = state.semesters.find(x => x.id === target);
    if (!sem) { toast('所选学期不存在', true); return; }
  }
  let added = 0, skipped = 0, filled = 0, crossFilled = 0, withRoom = 0;
  const fillCourse = (c, r) => {
    let changed = false;
    if (!String(c.classroom || '').trim() && String(r.classroom || '').trim()) { c.classroom = String(r.classroom).trim(); changed = true; }
    if (!String(c.teacher || '').trim() && String(r.teacher || '').trim()) { c.teacher = String(r.teacher).trim(); changed = true; }
    if (!(+c.credit > 0) && +r.credit > 0) { c.credit = +r.credit; changed = true; }
    // 顺手把旧数据的星期/节次/名称格式规范化，后续匹配和显示都稳定
    const wd = normalizeWeekday(c.weekday), pd = normalizePeriods(c.periods);
    if (wd && c.weekday !== wd) { c.weekday = wd; changed = true; }
    if (pd && c.periods !== pd) { c.periods = pd; changed = true; }
    if (typeof c.name === 'string' && c.name !== c.name.trim()) { c.name = c.name.trim(); changed = true; }
    return changed;
  };
  p.rows.forEach(r => {
    if (!r.course || !String(r.course).trim()) return;
    if (String(r.classroom || '').trim()) withRoom++;
    // 匹配只看 课程名（去空格/括号）+ 星期 + 节次（格式归一），周次不参与硬匹配；
    // 同一时段有多条（分段周次）时全部补齐，不重复建课，备注/学分保留。
    const key = courseMatchKey(r.course, r.weekday, r.periods);
    const inTarget = state.courses.filter(c => c.semesterId === sem.id &&
      courseMatchKey(c.name, c.weekday, c.periods) === key);
    if (inTarget.length) {
      let anyChanged = false;
      inTarget.forEach(c => { if (fillCourse(c, r)) { filled++; anyChanged = true; } });
      if (!anyChanged) skipped++;
    } else {
      state.courses.push({
        id: uid(), semesterId: sem.id, name: String(r.course).trim(),
        weekday: normalizeWeekday(r.weekday) || 1,
        periods: normalizePeriods(r.periods) || r.periods || '', weeks: r.weeks || '',
        classroom: String(r.classroom || '').trim(), teacher: String(r.teacher || '').trim(),
        credit: +r.credit || 0, note: ''
      });
      added++;
    }
    // 其他学期里同一安排若还没地点，也一并自动补齐（不新建课程），
    // 免得用户导入到 A 学期、却在 B 学期看课表时地点还是空的。
    state.courses.forEach(c => {
      if (c.semesterId === sem.id) return;
      if (courseMatchKey(c.name, c.weekday, c.periods) !== key) return;
      if (fillCourse(c, r)) crossFilled++;
    });
  });
  const setCurrent = document.getElementById('import-set-current');
  if ((setCurrent && setCurrent.checked) || !state.currentSemesterId) state.currentSemesterId = sem.id;
  ui.importPreview = null;
  ui.importMsg = '已导入到「' + sem.name + '」：新增 ' + added + ' 条' +
    (filled ? '，为已有课程自动补齐地点/教师 ' + filled + ' 条（备注、学分保留）' : '') +
    (crossFilled ? '，其他学期同名课程补齐 ' + crossFilled + ' 条' : '') +
    (skipped ? '，重复跳过 ' + skipped + ' 条' : '') +
    (mergedSemester ? '（已并入同名已有学期，未新建）' : '') +
    '。本次识别含地点 ' + withRoom + ' 条，课表已直接显示地点。';
  saveState(); render();
  toast(ui.importMsg);
}
function confirmExamImport() {
  const rows = ui.examPreview || [];
  if (!rows.some(r => r.courseName && r.date)) { toast('没有可导入的考试行', true); return; }
  takeImportSnapshot('exam', '导入考试安排（' + rows.length + ' 条）');
  let added = 0, skipped = 0;
  rows.forEach(r => {
    if (!r.courseName || !r.date) return;
    const dup = state.exams.some(e => normalizeCourseName(e.courseName) === normalizeCourseName(r.courseName) &&
      e.date === r.date && String(e.startTime || '') === String(r.startTime || ''));
    if (dup) { skipped++; return; }
    state.exams.push({ id: uid(), ...r });
    added++;
    // 考试是提醒类，只进日历/提醒区，不生成待办
  });
  ui.examPreview = null;
  ui.importMsg = '已导入 ' + added + ' 场考试并同步日历提醒与学业页（不进待办）' + (skipped ? '，跳过重复 ' + skipped + ' 场' : '') + '。';
  saveState(); render();
  toast(ui.importMsg);
}

/* ================= events ================= */
async function handleAction(action, el) {
  const id = el.dataset.id;
  switch (action) {
    case 'nav': ui.view = el.dataset.view; ui.admin = false; render({ top: true }); break;
    case 'open-admin': ui.admin = true; ui.adminMsg = ''; ui.adminSection = 'overview'; render({ top: true }); break;
    case 'admin-nav': {
      ui.adminSection = el.dataset.target || 'overview';
      document.querySelectorAll('.admin-nav-item').forEach(b => b.classList.toggle('active', b.dataset.target === ui.adminSection));
      const scroller = document.querySelector('.admin-content');
      const target = document.getElementById('admin-' + ui.adminSection);
      if (scroller && ui.adminSection === 'overview') {
        scroller.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (scroller && target) {
        const top = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 16;
        scroller.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }
      break;
    }
    case 'close-admin': ui.admin = false; render({ top: true }); break;
    case 'notify': { const od = overdueTodos(); const ods = overdueSchedules(); const n = state.todos.filter(t => !t.done).length; const ex = upcomingExams(1)[0]; const sc = upcomingSchedules(1)[0];
      toast(od.length ? od.length + ' 项待办已逾期未完成：' + od[0].title + '（已逾期 ' + overdueDays(od[0].date) + ' 天）'
        : ods.length ? ods.length + ' 项日程已逾期：' + ods[0].title
        : sc ? '最近日程：' + sc.title + ' ' + sc.date + (sc.time ? ' ' + sc.time : '') : ex ? '下一场考试：' + ex.courseName + ' ' + ex.date : n ? '还有 ' + n + ' 项待办未完成' : '暂无提醒'); break; }
    case 'theme-toggle':
      state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
      saveState(); render(); break;
    case 'activate-submit': await tryActivate(); break;
    case 'privacy-toggle': await togglePrivacy(); break;
    case 'privacy-unlock-confirm': {
      const pw = fieldVal('unlock-pw');
      const hash = await hashPassword(pw, state.settings.privacySalt || '');
      if (hash === state.settings.privacyPasswordHash) {
        const ok = ui._passwordOk; ui._passwordOk = null;
        closeModal(); if (ok) ok();
      } else {
        const err = document.getElementById('unlock-err');
        if (err) err.innerHTML = '<div class="notice red">' + icon('alert') + '<span>密码不对，继续保持隐藏。</span></div>';
      }
      break;
    }
    case 'goto-import':
      ui.view = 'calendar'; ui.admin = false; ui.importOpen = true; render({ top: true }); break;
    case 'import-toggle': ui.importOpen = !ui.importOpen; render(); break;
    case 'import-tab': ui.importTab = el.dataset.tab; render(); break;
    case 'pick-course-file': pickFile('course', '.pdf,.csv,.ics,.txt,.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp'); break;
    case 'pick-exam-file': pickFile('exam', '.xlsx,.csv'); break;
    case 'parse-paste-course': {
      const rows = parseCourseText(fieldVal('paste-course'));
      if (!rows.length) { ui.importMsg = '粘贴内容没解析到课程行（格式：周几,节次,课程,周次,教室,教师）。'; render(); break; }
      ui.importPreview = { rows, semesterName: '', textCount: null };
      ui.importMsg = ''; render(); break;
    }
    case 'preview-del': ui.importPreview.rows.splice(+el.dataset.i, 1); render(); break;
    case 'preview-add':
      ui.importPreview.rows.push({ weekday: 1, periods: '1-2', course: '', weeks: '1-16周', classroom: '', teacher: '', credit: 0 });
      render(); break;
    case 'preview-cancel': ui.importPreview = null; ui.importMsg = '已取消导入，未写入任何数据。'; render(); break;
    case 'preview-confirm': confirmCourseImport(); break;
    case 'import-undo': undoLastImport(); break;
    case 'exam-preview-del': ui.examPreview.splice(+el.dataset.i, 1); render(); break;
    case 'exam-preview-add':
      ui.examPreview.push({ courseName: '', date: todayStr(), startTime: '', endTime: '', location: '', campus: '', examName: '', method: '', venue: '' });
      render(); break;
    case 'exam-preview-cancel': ui.examPreview = null; ui.importMsg = '已取消导入，未写入任何数据。'; render(); break;
    case 'exam-preview-confirm': confirmExamImport(); break;
    case 'exam-delete':
      confirmModal('删除考试', '确认删除这场考试提醒？', '删除', () => {
        state.exams = state.exams.filter(e => e.id !== id); saveState(); render();
      }, true); break;

    /* calendar */
    case 'cal-prev':
      ui.calMonth--; if (ui.calMonth < 0) { ui.calMonth = 11; ui.calYear--; } render(); break;
    case 'cal-next':
      ui.calMonth++; if (ui.calMonth > 11) { ui.calMonth = 0; ui.calYear++; } render(); break;
    case 'cal-today': {
      const now = new Date();
      ui.calYear = now.getFullYear(); ui.calMonth = now.getMonth();
      ui.selectedDate = todayStr(); render(); break;
    }
    case 'cal-mode': ui.calMode = el.dataset.mode; render(); break;
    case 'cal-pick': {
      ui.selectedDate = el.dataset.date; ui.calAddOpen = '';
      const d = parseDate(ui.selectedDate);
      if (d) { ui.calYear = d.getFullYear(); ui.calMonth = d.getMonth(); }
      if (ui.view !== 'calendar') ui.view = 'calendar';
      render(); break;
    }
    case 'cal-add-toggle':
      ui.calAddOpen = ui.calAddOpen === el.dataset.kind ? '' : el.dataset.kind; render(); break;
    case 'cal-add-todo': {
      const title = fieldVal('cal-todo-title');
      if (!title) { toast('先填待办标题', true); break; }
      state.todos.push({ id: uid(), title, date: ui.selectedDate, time: fieldVal('cal-todo-time'),
        priority: fieldVal('cal-todo-priority') || 'mid', done: false });
      ui.calAddOpen = ''; saveState(); render(); toast('已加入待办'); break;
    }

    case 'cal-add-schedule': {
      const title = fieldVal('cal-schedule-title');
      if (!title) { toast('先填日程标题', true); break; }
      state.schedules.push({ id: uid(), done: false, title, date: ui.selectedDate, time: fieldVal('cal-schedule-time'),
        remind: fieldVal('cal-schedule-remind') || 'ontime', note: '' });
      ui.calAddOpen = ''; saveState(); render(); toast('已加入日程（只是提醒，不进待办）'); break;
    }
    case 'schedule-new': scheduleModal(null); break;
    case 'schedule-edit': scheduleModal(state.schedules.find(x => x.id === id)); break;
    case 'schedule-save': {
      const title = fieldVal('schedule-title');
      if (!title) { toast('先填日程标题', true); break; }
      const data = { title, date: fieldVal('schedule-date') || todayStr(), time: fieldVal('schedule-time'),
        remind: fieldVal('schedule-remind') || 'ontime', note: fieldVal('schedule-note') };
      if (ui._scheduleId) Object.assign(state.schedules.find(x => x.id === ui._scheduleId) || {}, data);
      else state.schedules.push({ id: uid(), done: false, ...data });
      ui.selectedDate = data.date;
      closeModal(); saveState(); render(); toast('日程已保存（只是提醒，不进待办）'); break;
    }
    case 'schedule-toggle': {
      const x = state.schedules.find(v => v.id === id);
      if (x) { x.done = !x.done; if (x.done) x.completedAt = new Date().toISOString(); else delete x.completedAt; saveState(); render(); }
      break;
    }
    case 'schedule-delete':
      state.schedules = state.schedules.filter(x => x.id !== id); saveState(); render(); break;

    /* todos */
    case 'todo-new': todoModal(null); break;
    case 'todo-edit': todoModal(state.todos.find(t => t.id === id)); break;
    case 'todo-save': {
      const title = fieldVal('todo-title');
      if (!title) { toast('先填待办标题', true); break; }
      const data = { title, date: fieldVal('todo-date'), time: fieldVal('todo-time'), priority: fieldVal('todo-priority') || 'mid' };
      if (ui._todoId) Object.assign(state.todos.find(t => t.id === ui._todoId) || {}, data);
      else state.todos.push({ id: uid(), done: false, ...data });
      closeModal(); saveState(); render(); break;
    }
    case 'todo-toggle': {
      const t = state.todos.find(x => x.id === id);
      if (t) { t.done = !t.done; saveState(); render(); }
      break;
    }
    case 'todo-delete':
      state.todos = state.todos.filter(t => t.id !== id); saveState(); render(); break;

    /* focus */
    case 'goto-focus': {
      // 工作台专注卡整卡点击：跳到「待办与专注」页并定位到专注卡
      if (!moduleVisible('focus')) { toast('专注模块已隐藏，去后台恢复', true); break; }
      ui.view = 'todos'; ui.admin = false; render({ top: true });
      requestAnimationFrame(() => {
        const card = document.getElementById('focus-card');
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          card.classList.add('flash');
          setTimeout(() => card.classList.remove('flash'), 1600);
        }
      });
      break;
    }
    case 'focus-full':
      if (!moduleVisible('focus')) { toast('专注模块已隐藏，去后台恢复', true); break; }
      ui.view = 'focus'; ui.admin = false; render({ top: true }); break;
    case 'focus-close':
      ui.view = 'todos'; ui.admin = false; render({ top: true }); break;
    case 'start-focus':
      if (!moduleVisible('focus')) { toast('专注模块已隐藏，去后台恢复', true); break; }
      ui.view = 'focus'; ui.admin = false; render({ top: true }); startFocusTimer(); break;
    case 'focus-start': startFocusTimer(); break;
    case 'focus-pause': stopFocusTimer(); render(); break;
    case 'focus-mode':
      stopFocusTimer();
      state.focus.mode = el.dataset.mode === 'up' ? 'up' : 'down';
      ui.focusElapsed = 0; ui.focusLeft = ui.focusTotal;
      saveState(); render(); break;
    case 'focus-reset': stopFocusTimer(); ui.focusElapsed = 0; ui.focusLeft = ui.focusTotal; render(); break;
    case 'focus-end': {
      stopFocusTimer();
      const elapsedSec = focusMode() === 'up' ? Math.max(0, ui.focusElapsed) : Math.max(0, ui.focusTotal - ui.focusLeft);
      if (elapsedSec >= 60) {
        const mins = Math.round(elapsedSec / 60);
        addFocusRecord(mins);
        ui.focusNote = '';
        maybeAutoCheckinFocus();
        saveState();
        toast('专注结束，已记录 ' + mins + ' 分钟');
      } else if (elapsedSec > 0) {
        toast('未满 1 分钟，本次不记录');
      }
      ui.focusElapsed = 0; ui.focusLeft = ui.focusTotal;
      render();
      break;
    }
    case 'focus-preset': setFocusMinutes(+el.dataset.min); break;
    case 'focus-method': {
      const m = FOCUS_METHODS.find(x => x.id === el.dataset.method);
      if (m) { setFocusMinutes(m.work, m.id); toast('已选' + m.name + '：专注 ' + m.work + ' 分钟，休息 ' + m.rest + ' 分钟'); }
      break;
    }
    case 'focus-custom-apply': setFocusMinutes(+fieldVal('focus-custom-num')); break;
    case 'focus-note-edit': {
      const r = state.focus.records.find(x => x.id === id);
      if (!r) break;
      openModal('<h3>专注备注</h3><p class="muted small">' + esc(fmtDateCN(r.date)) + ' · ' + (+r.minutes || 0) + ' 分钟</p>' +
        '<label class="f"><span>这次专注在做什么</span><input id="focus-note-edit-input" value="' + esc(r.note || '') + '" maxlength="60" placeholder="比如：中微观作业"></label>' +
        '<div class="modal-actions"><button class="btn" data-action="modal-close">取消</button>' +
        '<button class="btn primary" data-action="focus-note-save" data-id="' + r.id + '">保存</button></div>');
      break;
    }
    case 'past-done-open': {
      const past = state.todos.filter(t => t.done && t.date && t.date < todayStr())
        .sort((a, b) => b.date.localeCompare(a.date));
      const byDate = {};
      past.forEach(t => { (byDate[t.date] = byDate[t.date] || []).push(t); });
      openModal('<h3>' + icon('check-square') + '过去已完成</h3>' +
        '<p class="muted small">今天之前完成的待办，共 ' + past.length + ' 项。</p>' +
        '<div class="past-done-wrap"><nav class="timeline-nav">' +
        Object.keys(byDate).sort().reverse().map(d =>
          '<button class="timeline-nav-item" data-action="timeline-jump" data-date="' + d + '">' +
          '<span class="timeline-nav-dot"></span>' + esc(fmtDateCN(d)) + '</button>').join('') +
        '</nav><div class="past-done-list" id="past-done-list">' +
        Object.keys(byDate).sort().reverse().map(d =>
          '<div class="timeline-group" id="past-done-' + d + '">' +
          '<h4 class="muted small timeline-date">' + esc(fmtDateCN(d)) + '</h4>' +
          byDate[d].map(todoRowHtml).join('') + '</div>').join('') +
        '</div></div><div class="modal-foot"><button class="btn primary" data-action="modal-close">关闭</button></div>', true);
      break;
    }
    case 'timeline-jump': {
      const target = document.getElementById('past-done-' + el.dataset.date);
      const list = document.getElementById('past-done-list');
      if (target && list) list.scrollTo({ top: target.offsetTop - list.offsetTop - 4, behavior: 'smooth' });
      document.querySelectorAll('.timeline-nav-item').forEach(n =>
        n.classList.toggle('active', n.dataset.date === el.dataset.date));
      break;
    }
    case 'focus-donut-open': {
      const today = todayStr();
      const recs = state.focus.records.filter(r => r.date === today);
      openModal('<h3>' + icon('timer') + '今日专注</h3>' +
        '<div class="focus-detail-wrap"><div class="focus-detail-left">' + focusDonutHtml() + '</div>' +
        '<div class="focus-detail-right">' +
        (recs.length ? recs.map(r =>
          '<div class="focus-detail-row">' +
          '<span class="muted small focus-detail-time">' + esc(r.time || '') + '</span>' +
          '<b class="tabular focus-detail-min">' + (+r.minutes || 0) + ' 分钟</b>' +
          '<input type="text" class="focus-detail-note" id="fd-note-' + r.id + '" value="' + esc(r.note || '') + '" placeholder="这次专注在做什么">' +
          '<button class="btn sm" data-action="focus-detail-save" data-id="' + r.id + '">保存</button>' +
          '<button class="btn sm danger" data-action="focus-detail-del" data-id="' + r.id + '">删除</button></div>').join('')
          : '<p class="muted small">今天还没有专注记录。</p>') +
        '</div></div>' +
        '<div class="modal-foot"><button class="btn primary" data-action="modal-close">关闭</button></div>', true);
      break;
    }
    case 'focus-detail-save': {
      const r = state.focus.records.find(x => x.id === el.dataset.id);
      if (r) {
        r.note = ((document.getElementById('fd-note-' + r.id) || {}).value || '').trim();
        saveState(); render();
        // reopen detail to refresh donut
        const opener = document.querySelector('[data-action="focus-donut-open"]');
        if (opener) opener.click();
      }
      break;
    }
    case 'focus-detail-del': {
      state.focus.records = state.focus.records.filter(x => x.id !== el.dataset.id);
      saveState(); render();
      const opener = document.querySelector('[data-action="focus-donut-open"]');
      if (opener) opener.click(); else closeModal();
      break;
    }
    case 'focus-note-save': {
      const r = state.focus.records.find(x => x.id === id);
      if (r) { r.note = fieldVal('focus-note-edit-input').trim(); saveState(); }
      closeModal(); render(); toast('备注已保存');
      break;
    }

    /* diary */
    case 'diary-new':
      if (state.settings.privacy) { toast('隐私模式锁定中，关闭后才能写日记', true); break; }
      diaryModal(null); break;
    case 'diary-open': {
      if (state.settings.privacy) break;
      const d = state.diary.find(x => x.id === id);
      if (d) diaryViewModal(d);
      break;
    }
    case 'diary-edit': diaryModal(state.diary.find(x => x.id === id)); break;
    case 'diary-save': {
      const data = { title: fieldVal('diary-title'), body: fieldVal('diary-body'),
        date: fieldVal('diary-date') || todayStr(), mood: fieldVal('diary-mood') };
      if (ui._diaryId) Object.assign(state.diary.find(d => d.id === ui._diaryId) || {}, data);
      else state.diary.push({ id: uid(), ...data });
      closeModal(); saveState(); render(); toast('日记已保存'); break;
    }
    case 'diary-delete':
      confirmModal('删除日记', '确认删除这篇日记？删除后不能恢复。', '删除', () => {
        state.diary = state.diary.filter(d => d.id !== id);
        closeModal(); saveState(); render();
      }, true); break;
    case 'mood-new': moodModal(); break;
    case 'mood-save': {
      const name = fieldVal('mood-name');
      if (!name) { toast('先填心情名称', true); break; }
      state.moods = state.moods.filter(m => m.name !== name);
      state.moods.push({ name, emoji: fieldVal('mood-emoji') || '🌿', color: fieldVal('mood-color') || '#2F7DE1' });
      saveState(); moodModal(); toast('心情已添加'); break;
    }
    case 'mood-delete':
      state.moods.splice(+el.dataset.i, 1); saveState(); moodModal(); break;

    /* profile */
    case 'profile-save':
      state.profile.name = fieldVal('profile-name');
      state.profile.signature = fieldVal('profile-signature');
      saveState(); render(); toast('已保存'); break;
    case 'avatar-upload': pickFile('avatar', 'image/*'); break;
    case 'avatar-color': state.profile.avatar = 'color:' + el.dataset.color; saveState(); render(); break;
    case 'avatar-clear': state.profile.avatar = ''; saveState(); render(); break;

    /* check-in */
    case 'checkin-open':
      ui.checkinPraise = '';
      ui.checkinYear = new Date().getFullYear(); ui.checkinMonth = new Date().getMonth();
      openCheckinPanel(); break;
    case 'checkin-prev':
      ui.checkinMonth--; if (ui.checkinMonth < 0) { ui.checkinMonth = 11; ui.checkinYear--; }
      refreshCheckinPanel(); break;
    case 'checkin-next':
      ui.checkinMonth++; if (ui.checkinMonth > 11) { ui.checkinMonth = 0; ui.checkinYear++; }
      refreshCheckinPanel(); break;
    case 'checkin-this-month':
      ui.checkinYear = new Date().getFullYear(); ui.checkinMonth = new Date().getMonth();
      refreshCheckinPanel(); break;
    case 'checkin-toggle-today': {
      const today = todayStr();
      if (dayChecked(today)) {
        delete state.checkin.records[today];
        ui.checkinPraise = '';
        toast('已撤销今日打卡');
      } else {
        state.checkin.records[today] = state.checkin.items.map(it => it.id);
        ui.checkinPraise = checkinPraiseText();
      }
      saveState(); refreshCheckinPanel();
      if (!document.querySelector('.ci-panel')) render();
      break;
    }
    case 'checkin-day': {
      const ds = el.dataset.date;
      if (ds && ds <= todayStr()) openCheckinDayEditor(ds);
      break;
    }
    case 'checkin-day-item': {
      const i = ui.checkinEditSel.indexOf(id);
      if (i >= 0) ui.checkinEditSel.splice(i, 1); else ui.checkinEditSel.push(id);
      refreshCheckinDayEditor(); break;
    }
    case 'checkin-day-save': {
      const ds = ui.checkinEditDate;
      if (!ds) break;
      const checked = applyCheckinDay(ds, ui.checkinEditSel.slice());
      saveState();
      if (ds === todayStr()) {
        ui.checkinPraise = checked ? checkinPraiseText() : '';
      } else {
        toast(checked ? '已补签' + checkinDayLabel(ds) + '，连续 ' + streakDays() + ' 天'
                      : '已清除' + checkinDayLabel(ds) + '的打卡');
      }
      openCheckinPanel(); break;
    }
    case 'checkin-back': openCheckinPanel(); break;
    case 'checkin-item': {
      const today = todayStr();
      if (!state.checkin.records[today]) state.checkin.records[today] = [];
      const arr = state.checkin.records[today];
      const idx = arr.indexOf(id);
      if (idx >= 0) { arr.splice(idx, 1); ui.checkinPraise = ''; }
      else { arr.push(id); ui.checkinPraise = checkinPraiseText(); }
      if (!arr.length) delete state.checkin.records[today];
      saveState(); refreshCheckinPanel(); break;
    }
    case 'checkin-item-add': {
      const name = fieldVal('ci-new-name');
      if (!name) { toast('先填打卡项名称', true); break; }
      state.checkin.items.push({ id: uid(), name });
      saveState(); refreshCheckinPanel(); break;
    }
    case 'checkin-item-edit': {
      const item = state.checkin.items.find(it => it.id === id);
      if (!item) break;
      ui._checkinItemId = id;
      openModal('<h3>' + icon('edit') + '编辑打卡项</h3>' +
        '<label class="f"><span>名称</span><input type="text" id="ci-edit-name" value="' + esc(item.name) + '"></label>' +
        '<div class="modal-foot"><button class="btn" data-action="checkin-open">返回</button>' +
        '<button class="btn primary" data-action="checkin-item-edit-save">保存</button></div>');
      break;
    }
    case 'checkin-item-edit-save': {
      const item = state.checkin.items.find(it => it.id === ui._checkinItemId);
      const name = fieldVal('ci-edit-name');
      if (item && name) item.name = name;
      saveState(); openCheckinPanel(); break;
    }
    case 'checkin-item-delete':
      state.checkin.items = state.checkin.items.filter(it => it.id !== id);
      Object.keys(state.checkin.records).forEach(ds => {
        state.checkin.records[ds] = state.checkin.records[ds].filter(x => x !== id);
        if (!state.checkin.records[ds].length) delete state.checkin.records[ds];
      });
      saveState(); refreshCheckinPanel(); break;
    case 'checkin-goals-save':
      state.checkin.goals = {
        dailyItems: Math.max(1, parseInt(fieldVal('ci-goal-daily'), 10) || 3),
        weeklyDays: Math.max(1, Math.min(7, parseInt(fieldVal('ci-goal-weekly'), 10) || 5)),
        streakDays: Math.max(1, parseInt(fieldVal('ci-goal-streak'), 10) || 7),
        weeklyFocusHours: Math.max(1, parseInt(fieldVal('ci-goal-weekfocus'), 10) || 8),
        focusMinutes: Math.max(0, parseInt(fieldVal('ci-goal-focus'), 10) || 0)
      };
      maybeAutoCheckinFocus();
      saveState(); refreshCheckinPanel(); toast('目标已保存，各处已重算'); break;

    /* academics */
    case 'semester-new': semesterModal(null); break;
    case 'semester-edit': semesterModal(state.semesters.find(s => s.id === id)); break;
    case 'semester-save': {
      const name = fieldVal('sem-name');
      if (!name) { toast('先填学期名称', true); break; }
      const data = { name, startDate: fieldVal('sem-start'),
        teachingWeeks: Math.max(1, parseInt(fieldVal('sem-teach'), 10) || 16),
        examWeeks: Math.max(0, parseInt(fieldVal('sem-exam'), 10) || 0) };
      let sem;
      if (ui._semesterId) { sem = state.semesters.find(s => s.id === ui._semesterId); Object.assign(sem || {}, data); }
      else { sem = { id: uid(), ...data }; state.semesters.push(sem); }
      const cur = document.getElementById('sem-current');
      if ((cur && cur.checked) || !state.currentSemesterId) state.currentSemesterId = sem.id;
      closeModal(); saveState(); render(); break;
    }
    case 'semester-set-current': state.currentSemesterId = id; saveState(); render(); break;
    case 'semester-delete':
      confirmModal('删除学期', '删除该学期及其全部课程？考试与待办保留。', '删除', () => {
        state.semesters = state.semesters.filter(s => s.id !== id);
        state.courses = state.courses.filter(c => c.semesterId !== id);
        if (state.currentSemesterId === id) state.currentSemesterId = state.semesters.length ? state.semesters[0].id : null;
        closeModal(); saveState(); render();
      }, true); break;
    case 'course-new':
      if (!currentSemester()) { toast('先创建学期', true); break; }
      courseModal(null); break;
    case 'course-note-edit': {
      const view = document.querySelector('[data-note-view="' + id + '"]');
      const ta = document.querySelector('[data-course-note="' + id + '"]');
      const foot = document.querySelector('[data-note-foot="' + id + '"]');
      if (view) view.hidden = true;
      if (ta) { ta.hidden = false; autoGrowNote(ta); ta.focus(); }
      if (foot) foot.hidden = false;
      el.hidden = true;
      break;
    }
    case 'course-note-done': {
      const course = state.courses.find(c => c.id === id);
      const view = document.querySelector('[data-note-view="' + id + '"]');
      const ta = document.querySelector('[data-course-note="' + id + '"]');
      const foot = document.querySelector('[data-note-foot="' + id + '"]');
      if (view) {
        const text = course ? (course.note || '') : '';
        view.textContent = text || '暂无备注，点「编辑」添加';
        view.classList.toggle('empty', !text);
        view.hidden = false;
        view.scrollTop = 0;
      }
      if (ta) ta.hidden = true;
      if (foot) foot.hidden = true;
      const editBtn = document.querySelector('[data-action="course-note-edit"][data-id="' + id + '"]');
      if (editBtn) editBtn.hidden = false;
      break;
    }
    case 'course-edit': courseModal(state.courses.find(c => c.id === id)); break;
    case 'course-detail': courseDetailModal(state.courses.find(c => c.id === id)); break;
    case 'course-detail-edit':
      courseDetailModal(state.courses.find(c => c.id === ui._courseDetailId), true); break;
    case 'course-detail-cancel':
      courseDetailModal(state.courses.find(c => c.id === ui._courseDetailId), false); break;
    case 'course-detail-save': {
      const course = state.courses.find(c => c.id === ui._courseDetailId);
      if (!course) { closeModal(); break; }
      const name = fieldVal('cd-name');
      if (!name) { toast('先填课程名', true); break; }
      course.name = name;
      course.weekday = +fieldVal('cd-weekday') || course.weekday;
      course.periods = fieldVal('cd-periods') || course.periods;
      course.weeks = fieldVal('cd-weeks');
      course.teacher = fieldVal('cd-teacher');
      course.credit = parseFloat(fieldVal('cd-credit')) || 0;
      const room = fieldVal('course-detail-classroom').trim();
      course.classroom = room;
      // 手动补地点只是兜底：同步到本学期这门课的全部安排，免得逐节填
      let synced = 0;
      if (room) state.courses.forEach(c => {
        if (c.id !== course.id && c.semesterId === course.semesterId &&
            normalizeCourseName(c.name) === normalizeCourseName(course.name) && c.classroom !== room) {
          c.classroom = room; synced++;
        }
      });
      const noteEl = document.getElementById('course-detail-note');
      course.note = noteEl ? noteEl.value : (course.note || '');
      saveState(); render();
      courseDetailModal(course, false); // 保存后回到只读展示
      toast('已保存' + (synced ? '，地点已同步这门课另外 ' + synced + ' 条安排' : '')); break;
    }
    case 'course-save': {
      const name = fieldVal('course-name');
      if (!name) { toast('先填课程名', true); break; }
      const data = { name, weekday: +fieldVal('course-weekday') || 1, periods: fieldVal('course-periods'),
        weeks: fieldVal('course-weeks'), classroom: fieldVal('course-classroom'),
        teacher: fieldVal('course-teacher'), credit: parseFloat(fieldVal('course-credit')) || 0 };
      if (ui._courseId) Object.assign(state.courses.find(c => c.id === ui._courseId) || {}, data);
      else state.courses.push({ id: uid(), semesterId: state.currentSemesterId, note: '', ...data });
      closeModal(); saveState(); render(); break;
    }
    case 'course-delete':
      confirmModal('删除课程', '确认删除这条课程安排？', '删除', () => {
        state.courses = state.courses.filter(c => c.id !== id); saveState(); render();
      }, true); break;
    /* AI */
    case 'ai-send': {
      const input = document.getElementById('chat-input');
      const text = input ? input.value.trim() : '';
      if (!text) break;
      if (!aiConfigured()) { ui.aiMsg = 'AI 未配置：去后台填 Base URL、Key 并选模型后再聊，不会假装回复。'; render(); break; }
      ui.chatDraft = '';
      state.ai.chats.push({ role: 'user', content: text, at: new Date().toISOString() });
      saveState();
      if (looksLikeAddIntent(text)) { await runAiAdd(text, true); break; }
      ui.aiBusy = true; ui.aiMsg = ''; render();
      try {
        const history = state.ai.chats.slice(-20).map(m => ({ role: m.role, content: m.content }));
        const reply = await callAI([{ role: 'system', content: '你是 FolioDesk 学习伴侣，回答简洁、具体、中文。' }, ...history]);
        state.ai.chats.push({ role: 'assistant', content: reply, model: activeModel(), at: new Date().toISOString() });
      } catch (e) { ui.aiMsg = e.message || String(e); }
      ui.aiBusy = false; saveState(); render();
      break;
    }
    case 'ai-clear-chat': state.ai.chats = []; saveState(); render(); break;
    case 'ai-plan': {
      const goalEl = document.getElementById('plan-goal');
      if (goalEl) ui.planGoal = goalEl.value.trim();
      await generatePlan(); break;
    }
    case 'ai-plan-confirm': {
      const checks = [...document.querySelectorAll('[data-plan-check]')];
      let added = 0;
      (ui.planPreview || []).forEach((p, i) => {
        const box = checks.find(c => +c.dataset.planCheck === i);
        if (box && !box.checked) return;
        state.todos.push({ id: uid(), title: p.title, date: p.date || todayStr(), time: p.time || '', priority: 'mid', done: false });
        added++;
      });
      ui.planPreview = null; saveState(); render();
      toast('已加入 ' + added + ' 项待办'); break;
    }
    case 'ai-plan-discard': ui.planPreview = null; render(); break;
    case 'ai-add-parse': {
      const input = document.getElementById('ai-add-input');
      const text = input ? input.value.trim() : '';
      if (!text) { toast('先写一句话，如「明天下午3点提醒我交PPT」', true); break; }
      if (!aiConfigured()) { ui.aiMsg = 'AI 未配置：请去后台填 Base URL、Key 并选择模型后再用 AI 添加。'; toast(ui.aiMsg, true); render(); break; }
      ui.aiAddDraft = text;
      await runAiAdd(text, false);
      break;
    }
    case 'ai-add-cancel':
      ui.aiAddPreview = null; closeModal(); toast('已取消，没有写入'); break;
    case 'ai-add-confirm': {
      const title = fieldVal('ai-add-title');
      if (!title) { toast('标题不能为空', true); break; }
      const type = fieldVal('ai-add-type') === 'schedule' ? 'schedule' : 'todo';
      const date = fieldVal('ai-add-date') || todayStr();
      const time = fieldVal('ai-add-time');
      if (type === 'schedule') {
        state.schedules.push({ id: uid(), done: false, title, date, time, remind: 'ontime', note: '' });
      } else {
        state.todos.push({ id: uid(), title, date, time, priority: fieldVal('ai-add-priority') || 'mid', done: false });
      }
      ui.aiAddPreview = null; ui.aiAddDraft = '';
      closeModal(); saveState(); render();
      toast('已加入' + (type === 'schedule' ? '日程' : '待办') + '：' + title);
      break;
    }
    case 'briefing-refresh': await refreshBriefing(); break;
    case 'brief-kw-add': {
      const input = document.getElementById('brief-kw-input');
      const parts = String(input ? input.value : '').split(/[,，、\s]+/).map(x => x.trim()).filter(Boolean);
      if (!parts.length) { toast('先输入关键词', true); break; }
      const cur = briefingKeywords();
      parts.forEach(k => { if (!cur.includes(k)) cur.push(k); });
      state.briefing.keywords = cur;
      saveState(); render(); toast('已添加关键词，命中新闻将置顶');
      break;
    }
    case 'brief-kw-del': {
      const cur = briefingKeywords();
      cur.splice(+el.dataset.i, 1);
      state.briefing.keywords = cur;
      if (!cur.length) state.briefing.keywordOnly = false;
      saveState(); render();
      break;
    }
    case 'brief-kw-only':
      state.briefing.keywordOnly = !state.briefing.keywordOnly;
      saveState(); render();
      break;

    /* admin: modules / nav / sources */
    case 'module-toggle-hide': {
      const arr = state.settings.hiddenModules;
      const i = arr.indexOf(id);
      const wasDeleted = state.settings.deletedModules.includes(id);
      if (i >= 0 || wasDeleted) {
        if (i >= 0) arr.splice(i, 1);
        state.settings.deletedModules = state.settings.deletedModules.filter(x => x !== id);
      } else arr.push(id);
      saveState(); render(); break;
    }
    case 'nav-move': {
      const order = visibleNav().map(n => n.id);
      const i = order.indexOf(id);
      const j = i + (+el.dataset.dir);
      if (j < 0 || j >= order.length) break;
      [order[i], order[j]] = [order[j], order[i]];
      state.settings.navOrder = order;
      saveState(); render(); break;
    }
    case 'source-toggle': {
      const src = state.briefing.sources[+el.dataset.i];
      if (src) { src.enabled = !src.enabled; saveState(); render(); }
      break;
    }
    case 'source-delete':
      state.briefing.sources.splice(+el.dataset.i, 1); saveState(); render(); break;
    case 'source-add': {
      const name = fieldVal('src-name'), url = fieldVal('src-url');
      if (!name || !/^https?:\/\//i.test(url)) { adminMessage('请填源名称和 http(s) RSS 地址。', true); break; }
      state.briefing.sources.push({ name, url, enabled: true });
      saveState(); adminMessage('早报源已添加。'); break;
    }

    /* admin: AI config */
    case 'ai-toggle-key': {
      const cfg = readAiConfigFromForm(); applyAiConfig(cfg);
      ui.showKey = !ui.showKey; render(); break;
    }
    case 'ai-fix-deepseek': {
      const cfg = readAiConfigFromForm();
      cfg.baseUrl = 'https://api.deepseek.com'; cfg.protocol = 'openai';
      applyAiConfig(cfg); saveState();
      adminMessage('地址已改为 https://api.deepseek.com（OpenAI 协议），记得保存配置。'); break;
    }
    case 'ai-save-config': {
      const cfg = readAiConfigFromForm();
      const notes = applyAiConfig(cfg);
      saveState();
      adminMessage('AI 配置已保存（协议：' + (state.ai.protocol === 'anthropic' ? 'Anthropic' : 'OpenAI') + '，地址：' + (state.ai.baseUrl || '未填') + '）。' + notes.join('；'));
      break;
    }
    case 'ai-fetch-models': {
      const cfg = readAiConfigFromForm(); applyAiConfig(cfg); saveState();
      adminMessage('正在识别模型…');
      try {
        const { ids, url } = await fetchModels(state.ai);
        state.ai.models = ids.map(mid => ({ id: mid }));
        if (!ids.includes(state.ai.defaultModel)) state.ai.defaultModel = ids[0];
        if (!ids.includes(state.ai.selectedModel)) state.ai.selectedModel = state.ai.defaultModel;
        saveState();
        adminMessage('识别到 ' + ids.length + ' 个模型（请求地址：' + url + '），默认模型 ' + state.ai.defaultModel + '。');
      } catch (e) { adminMessage(e.message || String(e), true); }
      break;
    }
    case 'ai-test': {
      const cfg = readAiConfigFromForm(); applyAiConfig(cfg); saveState();
      if (!state.ai.defaultModel && !state.ai.selectedModel) {
        adminMessage('还没有模型：先识别模型、手动添加或加入预置兜底，再测试。', true); break;
      }
      adminMessage('正在测试连接…');
      try {
        const reply = await callAI([{ role: 'user', content: '只回复：连接正常' }], { maxTokens: 64 });
        adminMessage('连接正常，模型回复：' + reply.slice(0, 80));
      } catch (e) { adminMessage(e.message || String(e), true); }
      break;
    }
    case 'ai-add-preset-models': {
      const cfg = readAiConfigFromForm(); applyAiConfig(cfg);
      const preset = PROVIDER_PRESETS.find(p => p.name === state.ai.provider);
      if (!preset || !preset.models.length) { adminMessage('当前服务商没有预置模型，可手动添加。', true); break; }
      preset.models.forEach(mid => {
        if (!modelIds().includes(mid)) state.ai.models.push({ id: mid, preset: true });
      });
      if (!state.ai.defaultModel) state.ai.defaultModel = preset.models[0];
      if (!state.ai.selectedModel) state.ai.selectedModel = state.ai.defaultModel;
      saveState();
      adminMessage('已加入预置兜底模型：' + preset.models.join('、') + '（标注为预置，识别成功后会被真实列表替换）。');
      break;
    }
    case 'model-add-manual': {
      const cfg = readAiConfigFromForm(); applyAiConfig(cfg);
      const mid = fieldVal('ai-manual-model');
      if (!mid) { adminMessage('先填模型 ID。', true); break; }
      if (!modelIds().includes(mid)) state.ai.models.push({ id: mid });
      if (!state.ai.defaultModel) state.ai.defaultModel = mid;
      if (!state.ai.selectedModel) state.ai.selectedModel = state.ai.defaultModel;
      saveState(); adminMessage('模型 ' + mid + ' 已添加。'); break;
    }
    case 'model-set-default':
      state.ai.defaultModel = id; state.ai.selectedModel = id;
      saveState(); render(); break;
    case 'model-delete':
      state.ai.models = state.ai.models.filter(m => (typeof m === 'string' ? m : m.id) !== id);
      if (state.ai.defaultModel === id) state.ai.defaultModel = modelIds()[0] || '';
      if (state.ai.selectedModel === id) state.ai.selectedModel = state.ai.defaultModel;
      saveState(); render(); break;

    /* admin: privacy password */
    case 'privacy-set-password': {
      const pw1 = fieldVal('privacy-pw1'), pw2 = fieldVal('privacy-pw2');
      if (!pw1) { adminMessage('密码不能为空。', true); break; }
      if (pw1 !== pw2) { adminMessage('两次输入的密码不一致。', true); break; }
      const salt = uid() + uid();
      state.settings.privacySalt = salt;
      state.settings.privacyPasswordHash = await hashPassword(pw1, salt);
      saveState(); adminMessage('隐私密码已保存（哈希存储，不随导出）。'); break;
    }
    case 'privacy-clear-password':
      if (state.settings.privacy) { adminMessage('隐私模式锁定中，先关闭隐私模式再清除密码。', true); break; }
      state.settings.privacyPasswordHash = ''; state.settings.privacySalt = '';
      saveState(); adminMessage('隐私密码已清除。'); break;

    /* data */
    case 'data-export': await guardPrivacyForData('导出', () => { doExport(); }); break;
    case 'data-import': await guardPrivacyForData('导入', () => { doImport(); }); break;
    case 'data-reset':
      await guardPrivacyForData('清空数据', () => { startDataReset(); }); break;
    case 'reset-pw-cancel':
      ui._resetPasswordOk = null; closeModal(); toast('已取消，未清空任何数据'); break;
    case 'reset-pw-verify-confirm': {
      const pw = fieldVal('reset-unlock-pw');
      if (await verifyResetPassword(pw)) {
        const ok = ui._resetPasswordOk; ui._resetPasswordOk = null;
        closeModal(); if (ok) ok();
      } else {
        const err = document.getElementById('reset-unlock-err');
        if (err) err.innerHTML = '<div class="notice red" style="margin-top:10px">' + icon('alert') + '<span>二级密码不对，未清空任何数据。</span></div>';
      }
      break;
    }
    case 'reset-pw-set-continue': {
      const pw1 = fieldVal('reset-new-pw1'), pw2 = fieldVal('reset-new-pw2');
      const err = document.getElementById('reset-unlock-err');
      const fail = msg => { if (err) err.innerHTML = '<div class="notice red" style="margin-top:10px">' + icon('alert') + '<span>' + msg + '</span></div>'; };
      if (!pw1) { fail('二级密码不能为空，未清空任何数据。'); break; }
      if (pw1 !== pw2) { fail('两次输入的二级密码不一致，未清空任何数据。'); break; }
      await saveResetPassword(pw1);
      const ok = ui._resetPasswordOk; ui._resetPasswordOk = null;
      closeModal(); toast('二级密码已设置');
      if (ok) ok();
      break;
    }
    case 'reset-set-password': {
      const pw1 = fieldVal('reset-pw1'), pw2 = fieldVal('reset-pw2');
      if (state.settings.resetPasswordHash && !(await verifyResetPassword(fieldVal('reset-pw-current')))) {
        adminMessage('当前二级密码不对，未修改。', true); break;
      }
      if (!pw1) { adminMessage('二级密码不能为空。', true); break; }
      if (pw1 !== pw2) { adminMessage('两次输入的二级密码不一致。', true); break; }
      await saveResetPassword(pw1);
      adminMessage('二级密码已保存（盐哈希存储，不随导出）。清空数据时须输对它。'); break;
    }
    case 'reset-clear-password': {
      if (!state.settings.resetPasswordHash) break;
      if (!(await verifyResetPassword(fieldVal('reset-pw-current')))) {
        adminMessage('当前二级密码不对，未清除。先在上方输对当前二级密码再清除。', true); break;
      }
      state.settings.resetPasswordHash = ''; state.settings.resetSalt = '';
      saveState(); adminMessage('二级密码已清除。下次清空数据时会先强制重新设置。'); break;
    }

    /* app update */
    case 'update-import': {
      if (!hasBridge || !window.folio.importUpdate) { ui.updateMsg = '当前环境不支持应用内更新，请在 Mac app 里操作。'; ui.updateErr = true; render(); break; }
      ui.updateBusy = true; ui.updateMsg = '正在校验并应用更新包…'; ui.updateErr = false; render();
      const r = await window.folio.importUpdate();
      ui.updateBusy = false;
      if (r && r.canceled) { ui.updateMsg = ''; render(); break; }
      if (r && r.ok) { ui.updateMsg = r.message || ('已更新到 v' + r.version + '，即将重启。'); ui.updateErr = false; }
      else { ui.updateMsg = (r && r.error) || '更新失败，已回滚。'; ui.updateErr = true; }
      render(); break;
    }
    case 'update-check': {
      const url = fieldVal('update-url');
      state.settings.updateUrl = url; saveState();
      if (!url) { ui.updateMsg = '先填更新地址，或直接用「导入更新包」。'; ui.updateErr = true; render(); break; }
      if (!hasBridge || !window.folio.checkUpdate) { ui.updateMsg = '当前环境不支持检查更新，请在 Mac app 里操作。'; ui.updateErr = true; render(); break; }
      ui.updateBusy = true; ui.updateMsg = '正在检查更新…'; ui.updateErr = false; render();
      const r = await window.folio.checkUpdate(url);
      ui.updateBusy = false;
      if (r && r.ok) {
        ui.updateMsg = r.message + (r.notes ? '：' + r.notes : '');
        ui.updateErr = false;
        ui.updateAvailable = r.hasUpdate ? { version: r.latestVersion, url: r.url, notes: r.notes } : null;
      } else { ui.updateMsg = (r && r.error) || '检查更新失败。'; ui.updateErr = true; ui.updateAvailable = null; }
      render(); break;
    }
    case 'update-download': {
      if (!ui.updateAvailable) break;
      ui.updateBusy = true; ui.updateMsg = '正在下载并应用更新…'; ui.updateErr = false; render();
      const r = await window.folio.downloadUpdate(ui.updateAvailable.url);
      ui.updateBusy = false;
      if (r && r.ok) { ui.updateMsg = r.message || '更新完成，即将重启。'; ui.updateErr = false; ui.updateAvailable = null; }
      else { ui.updateMsg = (r && r.error) || '更新失败，已回滚。'; ui.updateErr = true; }
      render(); break;
    }

    /* modal */
    case 'modal-close': closeModal(); break;
    case 'modal-mask': if (el.classList.contains('modal-mask')) closeModal(); break;
    case 'modal-confirm': {
      const fn = ui._confirm; ui._confirm = null;
      closeModal(); if (fn) fn();
      break;
    }
  }
}
document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  if (el.dataset.action === 'modal-mask' && e.target !== el) return;
  handleAction(el.dataset.action, el).catch(err => toast(String(err && err.message || err), true));
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset && el.dataset.preview && ui.importPreview) {
    const row = ui.importPreview.rows[+el.dataset.i];
    if (row) row[el.dataset.preview] = el.dataset.preview === 'weekday' ? +el.value : el.value;
    return;
  }
  if (el.dataset && el.dataset.examPreview && ui.examPreview) {
    const row = ui.examPreview[+el.dataset.i];
    if (row) row[el.dataset.examPreview] = el.value;
    return;
  }
  const kind = el.dataset && el.dataset.change;
  if (kind === 'ai-model') { state.ai.selectedModel = el.value; saveState(); render(); }
  if (kind === 'semester-switch') { state.currentSemesterId = el.value; saveState(); render(); }
  if (kind === 'ai-provider') {
    const preset = PROVIDER_PRESETS.find(p => p.name === el.value);
    if (preset) {
      const urlEl = document.getElementById('ai-base-url');
      const protoEl = document.getElementById('ai-protocol');
      if (urlEl && preset.baseUrl) urlEl.value = preset.baseUrl;
      if (protoEl) protoEl.value = preset.protocol;
      state.ai.provider = preset.name;
    }
  }
});
function autoGrowNote(el) {
  if (!el) return;
  const cap = el.id === 'course-detail-note' ? 280 : 168;
  const floor = el.id === 'course-detail-note' ? 180 : 120;
  el.style.height = 'auto';
  el.style.height = Math.min(cap, Math.max(floor, el.scrollHeight + 2)) + 'px';
}
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'focus-custom') {
    const label = document.getElementById('focus-custom-label');
    const num = document.getElementById('focus-custom-num');
    if (label) label.textContent = el.value;
    if (num) num.value = el.value;
  }
  if (el.dataset && el.dataset.courseNote) {
    const course = state.courses.find(c => c.id === el.dataset.courseNote);
    if (course) {
      course.note = el.value;
      saveState();
      autoGrowNote(el);
      const view = document.querySelector('[data-note-view="' + course.id + '"]');
      if (view) { view.textContent = course.note || '暂无备注，点「编辑」添加'; view.classList.toggle('empty', !course.note); }
      const saved = document.querySelector('[data-note-saved="' + course.id + '"]');
      if (saved) saved.textContent = '已自动保存';
    }
  }
  if (el.id === 'chat-input') ui.chatDraft = el.value;
  if (el.id === 'focus-note') ui.focusNote = el.value;
  if (el.id === 'plan-goal') ui.planGoal = el.value;
  if (el.id === 'ai-add-input') ui.aiAddDraft = el.value;
  if (el.dataset && el.dataset.preview && ui.importPreview) {
    const row = ui.importPreview.rows[+el.dataset.i];
    if (row) row[el.dataset.preview] = el.value;
  }
  if (el.dataset && el.dataset.examPreview && ui.examPreview) {
    const row = ui.examPreview[+el.dataset.i];
    if (row) row[el.dataset.examPreview] = el.value;
  }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey && e.target && e.target.id === 'chat-input') {
    e.preventDefault();
    const btn = document.querySelector('[data-action="ai-send"]');
    if (btn) btn.click();
  }
  if (e.key === 'Enter' && e.target && e.target.id === 'ai-add-input') {
    e.preventDefault();
    const btn = document.querySelector('[data-action="ai-add-parse"]');
    if (btn) btn.click();
  }
  if (e.key === 'Enter' && e.target && e.target.id === 'invite-code') {
    e.preventDefault();
    const btn = document.querySelector('[data-action="activate-submit"]');
    if (btn) btn.click();
  }
  if (e.key === 'Enter' && e.target && e.target.id === 'unlock-pw') {
    const btn = document.querySelector('[data-action="privacy-unlock-confirm"]');
    if (btn) btn.click();
  }
  if (e.key === 'Escape') {
    const modal = document.getElementById('modal-root');
    if (modal && modal.innerHTML.trim()) closeModal();
    else if (!ui.admin && ui.view === 'focus') { ui.view = 'todos'; render({ top: true }); }
  }
});
document.addEventListener('dragover', e => {
  const dz = e.target.closest && e.target.closest('#dropzone');
  if (dz) { e.preventDefault(); dz.classList.add('over'); }
});
document.addEventListener('dragleave', e => {
  const dz = e.target.closest && e.target.closest('#dropzone');
  if (dz) dz.classList.remove('over');
});
document.addEventListener('drop', e => {
  const dz = e.target.closest && e.target.closest('#dropzone');
  if (!dz) return;
  e.preventDefault(); dz.classList.remove('over');
  const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (!file) return;
  if (ui.importTab === 'exam') handleExamFile(file); else handleCourseFile(file);
});

/* ================= init ================= */
(async function init() {
  try {
    const loaded = await loadState();
    state = normalizeState(loaded);
  } catch (e) {
    state = defaultState();
    console.error('load failed', e);
  }
  if (hasBridge && window.folio.getVersion) {
    try { const v = await window.folio.getVersion(); if (v && v.version) ui.appVersion = v.version; } catch (e) {}
  }
  ui.focusTotal = (state.focus.minutes || 25) * 60;
  ui.focusLeft = ui.focusTotal;
  const fileInput = document.getElementById('hidden-file');
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    const mode = ui._fileMode;
    if (mode === 'course') handleCourseFile(file);
    else if (mode === 'exam') handleExamFile(file);
    else if (mode === 'avatar') {
      const reader = new FileReader();
      reader.onload = () => { state.profile.avatar = String(reader.result); saveState(); render(); };
      reader.readAsDataURL(file);
    } else if (mode === 'data') {
      try {
        const parsed = JSON.parse(await file.text());
        confirmModal('导入数据', '导入将覆盖当前全部数据（保留本机 API Key、隐私密码与二级密码）。确认导入？', '确认导入',
          () => applyImportedState(parsed), true);
      } catch (e) { toast('导入失败：文件不是有效的 JSON', true); }
    }
  });
  render();
})();

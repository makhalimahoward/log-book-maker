// =====================================================================
//  Log Book Maker  ·  © 2026 Howard Makhalima  ·  howardmakhalima.com
//  MIT licence. Attribution required.
//  store.js: dates, saved data and setup. Nothing here touches the page.
// =====================================================================

// ===================== KEYS =====================
// Same keys as version 1, so nobody's saved log book is lost
const LOGS_KEY = "hm_log_book_data_v5";
const SETUP_KEY = "hm_cover_settings_v1";

// ===================== DATES =====================
const DAY = 86400000;
const pad = (n) => String(n).padStart(2, "0");

// Entries keep dates as DD/MM/YYYY. All the counting is done in UTC so clock changes can't shift a week
const toUTC = (s) => {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s || "");
  return m ? Date.UTC(+m[3], +m[2] - 1, +m[1]) : NaN;
};
const fromUTC = (t) => {
  const d = new Date(t);
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
};
const toInput = (s) => s.split("/").reverse().join("-");
const fromInput = (s) => s.split("-").reverse().join("/");
const todayUTC = () => {
  const n = new Date();
  return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
};
const mondayOf = (t) => t - ((new Date(t).getUTCDay() + 6) % 7) * DAY;
const say = (t, opts) => new Date(t).toLocaleDateString("en-GB", { timeZone: "UTC", ...opts });
const shortDate = (t) => say(t, { day: "numeric", month: "short" });
const longDate = (t) => say(t, { day: "numeric", month: "short", year: "numeric" });

// ===================== STATE =====================
const store = {
  logs: [],
  setup: {},
  demo: false,

  weekOne() { return mondayOf(toUTC(this.setup.startDate)); },

  // Week number of a date, or 0 when it is outside the attachment
  weekOf(date) {
    const w = Math.floor((toUTC(date) - this.weekOne()) / (7 * DAY)) + 1;
    return w >= 1 && w <= this.setup.totalWeeks ? w : 0;
  },

  weekRange(w) {
    const start = this.weekOne() + (w - 1) * 7 * DAY;
    return { start, end: start + 6 * DAY };
  },

  weekLabel(w) {
    const r = this.weekRange(w);
    return `${shortDate(r.start)} to ${longDate(r.end)}`;
  },

  // Which week today is in: 0 before the start, totalWeeks + 1 after the end
  currentWeek() {
    const w = Math.floor((todayUTC() - this.weekOne()) / (7 * DAY)) + 1;
    return Math.max(0, Math.min(w, this.setup.totalWeeks + 1));
  },

  sort() { this.logs.sort((a, b) => toUTC(a.date) - toUTC(b.date) || (a.timestamp || 0) - (b.timestamp || 0)); },

  byWeek(logs = this.logs) {
    const map = new Map();
    logs.forEach((l) => {
      const w = this.weekOf(l.date);
      map.set(w, [...(map.get(w) || []), l]);
    });
    return map;
  },

  // Returns false when the browser refuses (storage full or blocked)
  save() {
    this.sort();
    try {
      localStorage.setItem(LOGS_KEY, JSON.stringify(this.logs));
      localStorage.setItem(SETUP_KEY, JSON.stringify({ ...this.setup, demo: this.demo }));
      return true;
    } catch (e) {
      return false;
    }
  },

  snapshot() { return JSON.stringify({ logs: this.logs, setup: this.setup, demo: this.demo }); },
  restore(snap) { Object.assign(this, JSON.parse(snap)); this.save(); },

  loadDemo() {
    const start = mondayOf(todayUTC()) - (DEMO_NOW - 1) * 7 * DAY;
    this.demo = true;
    this.setup = { ...PAGE_DEFAULTS, ...DEMO_SETUP, startDate: fromUTC(start) };
    this.logs = DEMO_ENTRIES.map((e, i) => ({
      id: `demo_${i}`,
      date: fromUTC(start + ((e.w - 1) * 7 + e.d) * DAY),
      client: e.client,
      role: e.role,
      workDone: e.work,
      comments: e.learn,
      timestamp: i,
    })).filter((l) => toUTC(l.date) <= todayUTC());
    this.sort();
  },

  startFresh() {
    this.demo = false;
    this.logs = [];
    this.setup = { ...PAGE_DEFAULTS, startDate: fromUTC(mondayOf(todayUTC())), totalWeeks: 40 };
  },

  load() {
    let logs = null;
    let setup = {};
    try {
      logs = JSON.parse(localStorage.getItem(LOGS_KEY));
      setup = JSON.parse(localStorage.getItem(SETUP_KEY)) || {};
    } catch (e) { /* unreadable or blocked storage: show the demo */ }

    // The old version saved its own sample entries on the first visit. Those are not anybody's work
    const oldSample = Array.isArray(logs) && logs.length && logs.every((l) => /^demo_0\d\d$/.test(l.id)) && !setup.startDate;
    const nothing = !Array.isArray(logs) || oldSample;
    if (nothing && !setup.startDate) return this.loadDemo();

    this.logs = cleanLogs(logs || []);
    this.demo = Boolean(setup.demo);
    delete setup.demo;
    // Version 1 always counted 40 weeks from 22 September 2025, so its users keep those week numbers
    this.setup = { ...PAGE_DEFAULTS, startDate: "22/09/2025", totalWeeks: 40, ...cleanSetup(setup) };
    this.sort();
  },
};

const PAGE_DEFAULTS = {
  name: "", number: "", degree: "", university: "", faculty: "", department: "",
  industrialSup: "", academicSup: "", company: "", location: "",
  crestSrc: "", logoSrc: "", crestSize: 150,
  font: "times", pageMargin: 60, signature: "last", emptyWeeks: false,
};

// ===================== CHECKING SAVED OR RESTORED DATA =====================
const text = (v) => (typeof v === "string" ? v : "");

function cleanLogs(list) {
  return list
    .filter((l) => l && !Number.isNaN(toUTC(l.date)))
    .map((l, i) => {
      const log = {
        id: text(l.id).replace(/[^\w-]/g, "") || `e${Date.now()}${i}`,
        date: fromUTC(toUTC(l.date)),
        client: text(l.client),
        role: text(l.role),
        workDone: text(l.workDone),
        comments: text(l.comments),
        timestamp: Number(l.timestamp) || i,
      };
      if (l.sheet && typeof l.sheet === "object") {
        log.sheet = {};
        ["work", "learn"].forEach((k) => { if (l.sheet[k]) log.sheet[k] = cleanHTML(text(l.sheet[k])); });
      }
      return log;
    });
}

function cleanSetup(s) {
  const out = {};
  Object.entries(PAGE_DEFAULTS).forEach(([k, d]) => { if (typeof s[k] === typeof d) out[k] = s[k]; });
  ["crestSrc", "logoSrc"].forEach((k) => { if (out[k] && !out[k].startsWith("data:image/")) out[k] = ""; });
  out.pageMargin = Math.min(100, Math.max(40, out.pageMargin || 60));
  out.crestSize = Math.min(240, Math.max(60, out.crestSize || 150));
  if (!Number.isNaN(toUTC(s.startDate))) out.startDate = s.startDate;
  const weeks = Math.round(Number(s.totalWeeks));
  if (weeks >= 1 && weeks <= 104) out.totalWeeks = weeks;
  return out;
}

// ===================== SAFE TEXT =====================
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Edits typed on the page keep bold, italics, underline and lists. Everything else is dropped
function cleanHTML(html) {
  const keep = new Set(["B", "STRONG", "I", "EM", "U", "UL", "LI", "BR", "DIV", "P"]);
  const walk = (node) => [...node.childNodes].map((n) => {
    if (n.nodeType === 3) return esc(n.data);
    if (n.nodeType !== 1 || ["SCRIPT", "STYLE", "TEMPLATE"].includes(n.tagName)) return "";
    const inner = walk(n);
    if (!keep.has(n.tagName)) return inner;
    const tag = n.tagName.toLowerCase();
    if (tag === "br") return "<br>";
    return tag === "ul" && n.classList.contains("ticks") ? `<ul class="ticks">${inner}</ul>` : `<${tag}>${inner}</${tag}>`;
  }).join("");
  return walk(new DOMParser().parseFromString(html, "text/html").body);
}

const linesOf = (s) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const sentencesOf = (s) => linesOf(s).flatMap((l) => l.split(/(?<=[.!?])\s+/)).map((x) => x.trim()).filter(Boolean);

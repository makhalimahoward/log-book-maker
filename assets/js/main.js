// =====================================================================
//  main.js: what you see and click. Data is in store.js, pages in book.js
// =====================================================================

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const ui = { view: "entries", week: 0, role: "", search: "", bookWeek: 0, editing: null };

// ===================== TOAST, WITH UNDO =====================
let toastTimer;
function toast(message, undo) {
  const box = $("#toast");
  box.innerHTML = `<i class="ri-check-line"></i><span>${esc(message)}</span>${undo ? "<button>Undo</button>" : ""}`;
  if (undo) $("button", box).onclick = () => { store.restore(undo); drawAll(); toast("Brought back"); };
  box.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove("on"), undo ? 8000 : 2600);
}

function save() {
  if (store.save()) return true;
  toast("This browser is out of space or blocks saving. Save a backup file now.");
  return false;
}

// ===================== BANNER =====================
function drawBanner() {
  const { setup, logs } = store;
  const now = store.currentWeek();
  const map = store.byWeek();
  const total = setup.totalWeeks;
  const written = [...map.keys()].filter(Boolean).length;
  // A week only counts as missed once it is over
  let missed = 0;
  for (let w = 1; w < Math.min(now, total + 1); w++) if (!map.has(w)) missed++;

  const title = $("#hero-title");
  const sub = $("#hero-sub");
  if (ui.view === "book") {
    title.textContent = "Your log book";
    sub.textContent = written ? `${plural(written, "week")} written, ready to print` : "Write your first entry to fill the pages";
  } else if (ui.view === "details") {
    title.textContent = "Your details";
    sub.textContent = "These go on the cover and set your week numbers";
  } else if (!now) {
    title.textContent = "Starting soon";
    sub.textContent = `Week 1 begins on ${longDate(toUTC(setup.startDate))}`;
  } else if (now > total) {
    title.textContent = missed ? "Attachment finished" : "All done, every week written";
    sub.textContent = missed ? `${plural(missed, "week")} still to fill in before you print` : "Your log book is ready to print";
  } else {
    const count = (map.get(now) || []).length;
    title.textContent = `Week ${now} of ${total}`;
    sub.textContent = count ? `${plural(count, "entry", "entries")} this week so far` : "Nothing written this week yet";
  }

  $("#stats").innerHTML = [[logs.length, logs.length === 1 ? "entry" : "entries"], [written, written === 1 ? "week written" : "weeks written"], [missed, missed === 1 ? "week missed" : "weeks missed"]]
    .map(([n, label]) => `<div><dd>${n}</dd><dt>${label}</dt></div>`).join("");

  $("#weeks").innerHTML = Array.from({ length: total }, (_, i) => {
    const w = i + 1;
    const count = (map.get(w) || []).length;
    const state = count ? "written" : w < now ? "missed" : "ahead";
    const label = `Week ${w}, ${store.weekLabel(w)}, ${count ? plural(count, "entry", "entries") : state === "missed" ? "missed" : "empty"}`;
    return `<button class="wk ${state}${w === now ? " now" : ""}" style="--i:${i}" data-week="${w}" aria-pressed="${ui.week === w}" aria-label="${label}" title="${label}">${w}</button>`;
  }).join("");
  // Even rows: one row up to 28 weeks, then split equally
  $("#weeks").style.setProperty("--cols", Math.ceil(total / Math.ceil(total / 28)));
  $("#weeks").classList.toggle("many", total > 24);
}

// ===================== ENTRIES =====================
const matches = (l) =>
  (!ui.week || store.weekOf(l.date) === ui.week) &&
  (!ui.role || l.role === ui.role) &&
  (!ui.search || [l.date, l.client, l.role, l.workDone, l.comments].join(" ").toLowerCase().includes(ui.search));

function drawChips() {
  const count = new Map();
  store.logs.forEach((l) => l.role && count.set(l.role, (count.get(l.role) || 0) + 1));
  if (ui.role && !count.has(ui.role)) ui.role = "";
  const list = [...count].sort((a, b) => b[1] - a[1]);
  const chip = (role, label, n) => `<button class="chip" data-role="${esc(role)}" aria-pressed="${ui.role === role}">${esc(label)}<b>${n}</b></button>`;
  $("#chips").innerHTML = list.length ? chip("", "All", store.logs.length) + list.map(([r, n]) => chip(r, r, n)).join("") : "";
}

function entryHTML(l) {
  const t = toUTC(l.date);
  return `
    <article class="entry" data-id="${l.id}">
      <time datetime="${toInput(l.date)}"><b>${say(t, { day: "numeric" })}</b>${say(t, { weekday: "short" })}</time>
      <div class="entry-in">
        <header>
          <h3>${esc(l.client)}</h3>
          ${l.role ? `<span class="tag">${esc(l.role)}</span>` : ""}
          <div class="entry-acts">
            <button class="icon-btn" data-edit="${l.id}" aria-label="Edit entry"><i class="ri-pencil-line"></i></button>
            <button class="icon-btn" data-delete="${l.id}" aria-label="Delete entry"><i class="ri-delete-bin-line"></i></button>
          </div>
        </header>
        <div class="entry-cols">
          <div><h4>Work done</h4><ul>${linesOf(l.workDone).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
          <div><h4>What I learned</h4><ul class="ticked">${sentencesOf(l.comments).map((x) => `<li><i class="ri-check-line"></i>${esc(x)}</li>`).join("")}</ul></div>
        </div>
      </div>
    </article>`;
}

const addBtn = (w, label = "Add entry") => `<button class="btn btn-clear neu neu-glass" data-add="${w}"><i class="ri-add-line"></i>${label}</button>`;

function weekHTML(w, logs) {
  const head = `<header class="week-head"><h2>${w ? `Week ${w}` : "Other dates"}</h2><p>${w ? store.weekLabel(w) : "Outside your attachment period"}</p>${w ? addBtn(w) : ""}</header>`;
  return `<section class="week">${head}${logs.length ? logs.map(entryHTML).join("") : `<p class="nothing">Nothing written for this week.</p>`}</section>`;
}

function drawList() {
  const found = store.logs.filter(matches);
  const map = store.byWeek(found);
  const filtering = ui.role || ui.search;
  const now = store.currentWeek();
  const last = Math.min(now, store.setup.totalWeeks);
  let html = "";

  if (ui.week) {
    html = `<button class="back" data-week="${ui.week}"><i class="ri-arrow-left-line"></i>All weeks</button>` + weekHTML(ui.week, map.get(ui.week) || []);
  } else if (!store.logs.length) {
    html = `<div class="empty">${$(".rail-logo").innerHTML}<h2>Your first page is blank</h2><p>Write down what you did today and what you learned. Two minutes is enough.</p>${`<button class="btn btn-blue" data-act="new"><i class="ri-add-line"></i>Write the first entry</button>`}</div>`;
  } else if (!found.length) {
    html = `<div class="empty"><h2>No entries match</h2><p>Try another word or role.</p><button class="btn btn-clear neu neu-glass" data-act="clear">Clear the search</button></div>`;
  } else {
    // Newest week first, because that is the one being written. Missed weeks are one slim line each
    const top = Math.max(last, ...map.keys());
    for (let w = top; w >= 1; w--) {
      const logs = map.get(w);
      if (logs) html += weekHTML(w, logs);
      else if (!filtering && w <= last) html += `<div class="gap-line${w === now ? " is-now" : ""}"><p><b>Week ${w}</b>${w === now ? "This week" : "Missed"}<span>${store.weekLabel(w)}</span></p>${addBtn(w, w === now ? "Write it" : "Fill it in")}</div>`;
    }
    if (map.has(0)) html += weekHTML(0, map.get(0));
  }
  $("#list").innerHTML = html;
}

// ===================== LOG BOOK =====================
function fitPages() {
  // The pages are always true A4. On a small screen they are zoomed out to fit
  const fit = (box, max) => { if (box.clientWidth) box.style.setProperty("--zoom", Math.min(max, box.clientWidth / 794)); };
  fit($("#desk"), 1);
  fit($(".cover-live"), 1);
}

function drawBook() {
  const { setup } = store;
  const map = store.byWeek();
  if (ui.bookWeek > setup.totalWeeks) ui.bookWeek = 0;
  $("#book-week").innerHTML = `<option value="0">Full book</option>` + Array.from({ length: setup.totalWeeks }, (_, i) => `<option value="${i + 1}">Week ${i + 1}${map.has(i + 1) ? "" : " (empty)"}</option>`).join("");
  $("#book-week").value = ui.bookWeek;
  $("#opt-font").value = setup.font;
  $("#opt-signature").value = setup.signature;
  $("#opt-margin").value = setup.pageMargin;
  $("#opt-empty").checked = setup.emptyWeeks;
  const desk = $("#desk");
  desk.dataset.font = setup.font;
  desk.style.setProperty("--margin", `${setup.pageMargin}px`);
  desk.innerHTML = bookHTML(ui.bookWeek);
  fitPages();
}

// What is typed on a page goes back into the entry, so both views always agree
let pageTimer;
$("#desk").addEventListener("input", (e) => {
  const cell = e.target.closest("[data-id]");
  const log = cell && store.logs.find((l) => l.id === cell.dataset.id);
  if (!log) return;
  const part = cell.dataset.part;
  log.sheet = { ...log.sheet, [part]: cleanHTML(cell.innerHTML) };
  log[part === "work" ? "workDone" : "comments"] = linesOf(cell.innerText).join("\n");
  clearTimeout(pageTimer);
  pageTimer = setTimeout(() => { pageTimer = 0; save(); }, 400);
});
$("#desk").addEventListener("paste", (e) => {
  if (!e.target.closest("[contenteditable]")) return;
  e.preventDefault();
  document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
});
window.addEventListener("pagehide", () => { if (pageTimer) store.save(); });

$$("[data-format]").forEach((b) => {
  b.addEventListener("mousedown", (e) => e.preventDefault()); // keep the text selected
  b.addEventListener("click", () => document.execCommand(b.dataset.format));
});

const option = (id, key, read) => $(id).addEventListener("input", (e) => {
  store.setup[key] = read(e.target);
  store.save();
  drawBook();
});
option("#opt-font", "font", (el) => el.value);
option("#opt-signature", "signature", (el) => el.value);
option("#opt-margin", "pageMargin", (el) => +el.value);
option("#opt-empty", "emptyWeeks", (el) => el.checked);
$("#book-week").addEventListener("change", (e) => { ui.bookWeek = +e.target.value; drawBook(); });

// ===================== DETAILS =====================
function drawCover() {
  $("#cover-live").innerHTML = coverHTML(store.setup);
  fitPages();
}

function drawDetails() {
  $$("[data-set]").forEach((el) => {
    const v = store.setup[el.dataset.set] ?? "";
    el.value = el.type === "date" ? toInput(v) : v;
  });
  $$("[data-clear]").forEach((b) => { b.hidden = !store.setup[b.dataset.clear]; });
  drawCover();
}

$("#setup").addEventListener("submit", (e) => e.preventDefault());
$("#setup").addEventListener("input", (e) => {
  const key = e.target.dataset.set;
  if (!key) return;
  let v = e.target.value;
  if (key === "startDate") { v = fromInput(v); if (Number.isNaN(toUTC(v))) return; }
  if (key === "totalWeeks") { v = Math.round(+v); if (!(v >= 1 && v <= 104)) return; }
  if (key === "crestSize") v = +v;
  store.setup[key] = v;
  save();
  drawCover();
  drawBanner();
});

// Pictures are made smaller before saving, so they never fill the browser's storage
function shrink(file) {
  return new Promise((done, fail) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 640 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round((img.naturalWidth || 640) * k));
      c.height = Math.max(1, Math.round((img.naturalHeight || 640) * k));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      done(c.toDataURL("image/png"));
    };
    img.onerror = fail;
    img.src = URL.createObjectURL(file);
  });
}

$$("[data-image]").forEach((input) => input.addEventListener("change", async () => {
  const file = input.files[0];
  input.value = "";
  if (!file) return;
  try {
    store.setup[input.dataset.image] = await shrink(file);
    if (save()) toast("Picture added to the cover");
  } catch (e) {
    toast("That file isn't a picture this browser can open");
  }
  drawDetails();
}));

// ===================== WRITING AN ENTRY =====================
function showWeekHint() {
  const date = fromInput($("#in-date").value);
  const w = Number.isNaN(toUTC(date)) ? null : store.weekOf(date);
  $("#entry-week").textContent = w === null ? "" : w ? `Goes in week ${w}, ${store.weekLabel(w)}` : "This date is outside your attachment period";
}
$("#in-date").addEventListener("input", showWeekHint);

function openEntry(log, week) {
  ui.editing = log ? log.id : null;
  const now = store.currentWeek();
  const date = log ? log.date : fromUTC(week && week !== now ? store.weekRange(week).start : todayUTC());
  $("#entry-title").textContent = log ? "Edit entry" : "New entry";
  $("#in-date").value = toInput(date);
  $("#in-role").value = log ? log.role : "";
  $("#in-client").value = log ? log.client : store.setup.company;
  $("#in-work").value = log ? log.workDone : "";
  $("#in-learn").value = log ? log.comments : "";
  const options = (key) => [...new Set(store.logs.map((l) => l[key]).filter(Boolean))].map((v) => `<option value="${esc(v)}">`).join("");
  $("#roles").innerHTML = options("role");
  $("#clients").innerHTML = options("client");
  showWeekHint();
  $("#dlg-entry").showModal();
  if (!log && matchMedia("(pointer: fine)").matches) $("#in-work").focus();
}

$("#entry-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const old = store.logs.find((l) => l.id === ui.editing);
  const log = {
    id: old ? old.id : `e${Date.now()}`,
    date: fromInput($("#in-date").value),
    client: $("#in-client").value.trim(),
    role: $("#in-role").value.trim(),
    workDone: $("#in-work").value.trim(),
    comments: $("#in-learn").value.trim(),
    timestamp: old ? old.timestamp : Date.now(),
  };
  // Keep bold and italics from the page only where the words didn't change
  const sheet = {};
  if (old?.sheet?.work && old.workDone === log.workDone) sheet.work = old.sheet.work;
  if (old?.sheet?.learn && old.comments === log.comments) sheet.learn = old.sheet.learn;
  if (Object.keys(sheet).length) log.sheet = sheet;

  store.logs = old ? store.logs.map((l) => (l === old ? log : l)) : [...store.logs, log];
  ui.search = ui.role = $("#search").value = "";
  if (ui.week && ui.week !== store.weekOf(log.date)) ui.week = 0;
  const saved = save();
  $("#dlg-entry").close();
  drawAll();
  if (saved) toast(old ? "Entry updated" : "Entry saved");
  turnPage();
  const card = $(`.entry[data-id="${log.id}"]`);
  if (card) { card.scrollIntoView({ block: "center" }); card.classList.add("fresh"); }
});

// The logo turns its page each time something is saved
function turnPage() {
  $$(".rail-logo .mark, .banner .mark").forEach((m) => {
    m.classList.remove("turn");
    void m.getBoundingClientRect();
    m.classList.add("turn");
  });
}

// ===================== ACTIONS =====================
function sure(title, message, yes) {
  const d = $("#dlg-sure");
  $("#sure-title").textContent = title;
  $("#sure-text").textContent = message;
  $("#sure-yes").textContent = yes;
  d.returnValue = "no";
  d.showModal();
  return new Promise((done) => d.addEventListener("close", () => done(d.returnValue === "yes"), { once: true }));
}

const hasOwnWork = () => store.logs.some((l) => !/^demo_/.test(l.id));
const resetFilters = () => { Object.assign(ui, { week: 0, role: "", search: "", bookWeek: 0 }); $("#search").value = ""; };

const actions = {
  new: () => openEntry(null, ui.week),
  export: () => $("#dlg-export").showModal(),
  clear: () => { resetFilters(); drawAll(); },
  theme: () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* not saved, still works */ }
    drawTheme();
  },
  print: () => { if (ui.view !== "book") { ui.bookWeek = 0; go("book"); } setTimeout(() => window.print(), 120); },
  docs: async () => toast(await copyRich(docsHTML(), plainText()) ? "Copied. Paste it in Word or Google Docs" : "This browser blocked copying"),
  copy: async () => {
    try { await navigator.clipboard.writeText(plainText()); toast("Table copied"); } catch (e) { toast("This browser blocked copying"); }
  },
  csv: () => { download(`${fileStem()}.csv`, csvText(), "text/csv"); toast("Spreadsheet downloaded"); },
  backup: () => { download(`${fileStem()}-backup.json`, backupText(), "application/json"); toast("Backup saved. Keep the file somewhere safe"); },
  restore: () => $("#in-backup").click(),
  fresh: async () => {
    if (hasOwnWork() && !(await sure("Start a new log book?", `This clears your ${plural(store.logs.length, "entry", "entries")} and your details. Save a backup file first if you may need them.`, "Clear and start"))) return;
    const undo = store.snapshot();
    store.startFresh();
    resetFilters();
    save();
    go("details");
    drawAll();
    toast("Fresh log book. Add your details first", undo);
  },
  demo: async () => {
    if (hasOwnWork() && !(await sure("Show the demo?", "The demo replaces your entries and details. Save a backup file first if you may need them.", "Show the demo"))) return;
    const undo = store.snapshot();
    store.loadDemo();
    resetFilters();
    save();
    go("entries");
    drawAll();
    toast("Showing the demo", undo);
  },
};

$("#in-backup").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  const undo = store.snapshot();
  try {
    const raw = await file.text();
    if (hasOwnWork() && !(await sure("Open this backup?", "It replaces the entries and details that are here now.", "Open backup"))) return;
    readBackup(raw);
    resetFilters();
    save();
    go("entries");
    drawAll();
    toast(`Backup opened, ${plural(store.logs.length, "entry", "entries")}`, undo);
  } catch (err) {
    store.restore(undo);
    toast("That isn't a Log Book Maker backup file");
  }
});

document.addEventListener("click", (e) => {
  const hit = (s) => e.target.closest(s);
  let el;
  if ((el = hit("[data-act]"))) {
    el.closest("dialog")?.close();
    actions[el.dataset.act]();
  } else if (hit("[data-close]")) {
    hit("dialog").close();
  } else if ((el = hit("[data-week]"))) {
    const w = +el.dataset.week;
    ui.week = ui.week === w ? 0 : w;
    drawBanner();
    drawList();
    $(".panel").scrollTo({ top: 0 });
  } else if ((el = hit("[data-role]"))) {
    ui.role = el.dataset.role;
    drawChips();
    drawList();
  } else if ((el = hit("[data-add]"))) {
    openEntry(null, +el.dataset.add);
  } else if ((el = hit("[data-edit]"))) {
    openEntry(store.logs.find((l) => l.id === el.dataset.edit));
  } else if ((el = hit("[data-delete]"))) {
    const undo = store.snapshot();
    store.logs = store.logs.filter((l) => l.id !== el.dataset.delete);
    save();
    drawAll();
    toast("Entry deleted", undo);
  } else if ((el = hit("[data-clear]"))) {
    store.setup[el.dataset.clear] = "";
    save();
    drawDetails();
  } else if (e.target.tagName === "DIALOG" && e.target.id !== "dlg-entry") {
    e.target.close(); // a click on the dark part closes it, except while writing
  }
});

$("#search").addEventListener("input", (e) => { ui.search = e.target.value.trim().toLowerCase(); drawList(); });

// ===================== MOVING BETWEEN VIEWS =====================
function go(view) {
  if (location.hash !== `#${view}`) history.pushState(null, "", `#${view}`);
  show();
}

function show() {
  const want = location.hash.slice(1);
  ui.view = ["entries", "book", "details"].includes(want) ? want : "entries";
  document.body.dataset.view = ui.view;
  $$(".view").forEach((v) => { v.hidden = v.id !== `view-${ui.view}`; });
  $$("[data-go]").forEach((a) => (a.dataset.go === ui.view ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  $(".panel").scrollTo({ top: 0 });
  window.scrollTo(0, 0);
  drawAll();
}

function drawTheme() {
  const dark = document.documentElement.dataset.theme === "dark";
  $(".banner-icon i").className = dark ? "ri-sun-line" : "ri-moon-line";
  $('meta[name="theme-color"]').content = dark ? "#09132F" : "#F5F6FA";
}

function drawAll() {
  $("#demo-note").hidden = !store.demo;
  drawBanner();
  if (ui.view === "entries") { drawChips(); drawList(); }
  if (ui.view === "book") drawBook();
  if (ui.view === "details") drawDetails();
}

window.addEventListener("popstate", show);
window.addEventListener("hashchange", show);
window.addEventListener("resize", fitPages);
// Ctrl+P from any view prints the book, not the screen
window.addEventListener("beforeprint", () => { if (ui.view !== "book") { ui.bookWeek = 0; drawBook(); } });

// ===================== START =====================
store.load();
drawTheme();
show();
setTimeout(() => {
  $("#intro").classList.add("gone");
  try { sessionStorage.setItem("lbm_seen", "1"); } catch (e) { /* the intro just plays again */ }
}, document.documentElement.classList.contains("seen") || matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1900);

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");

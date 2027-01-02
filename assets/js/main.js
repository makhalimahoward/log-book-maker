// =====================================================================
//  main.js: what you see and click. Data is in store.js, pages in book.js
// =====================================================================

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// week is the one on screen: 1 to the last week, or 0 for entries outside the attachment dates
const ui = { view: "entries", week: 1, bookWeek: 0, editing: null };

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

// ===================== WEEKS: one on screen at a time =====================
const weekOrder = () => [...Array.from({ length: store.setup.totalWeeks }, (_, i) => i + 1), ...(store.byWeek().has(0) ? [0] : [])];
const thisWeek = () => Math.max(1, Math.min(store.currentWeek(), store.setup.totalWeeks));
const calm = matchMedia("(prefers-reduced-motion: reduce)");

function weekState(w, map) {
  if (map.has(w)) return "written";
  return w < store.currentWeek() ? "missed" : "ahead";
}

// Slides to a week. The new one comes in from the side you are moving towards
function goWeek(w) {
  const order = weekOrder();
  const from = order.indexOf(ui.week);
  const to = order.indexOf(w);
  if (to < 0) return;
  ui.week = w;
  drawBanner();
  drawWeek();
  $(".panel").scrollTo({ top: 0 });
  const side = Math.sign(to - from);
  if (side && !calm.matches) {
    [$("#list"), $(".banner-say")].forEach((el) => el.animate([{ transform: `translateX(${side * 70}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" }));
  }
}

function stepWeek(step) {
  const order = weekOrder();
  const next = order[order.indexOf(ui.week) + step];
  if (next !== undefined) goWeek(next);
}

function drawBanner() {
  const { setup } = store;
  const map = store.byWeek();
  const written = [...map.keys()].filter(Boolean).length;
  const title = $("#hero-title");
  const sub = $("#hero-sub");

  if (ui.view === "book") {
    title.textContent = "Your log book";
    sub.textContent = written ? `${plural(written, "week")} written` : "Write your first entry to fill the pages";
  } else if (ui.view === "details") {
    title.textContent = "Your details";
    sub.textContent = "These go on the cover and set your week numbers";
  } else {
    const order = weekOrder();
    if (!order.includes(ui.week)) ui.week = thisWeek();
    title.textContent = ui.week ? `Week ${ui.week}` : "Other dates";
    sub.textContent = ui.week ? store.weekLabel(ui.week) : "Outside your attachment period";
    const at = order.indexOf(ui.week);
    $('[data-step="-1"]').disabled = at === 0;
    $('[data-step="1"]').disabled = at === order.length - 1;
    $("#track").innerHTML = order.map((w) => `<i class="${weekState(w, map)}${w === ui.week ? " on" : ""}"></i>`).join("");
  }
}

// ===================== ENTRIES =====================
function entryHTML(l) {
  const t = toUTC(l.date);
  return `
    <article class="entry" data-id="${l.id}" data-edit="${l.id}">
      <time datetime="${toInput(l.date)}"><b>${say(t, { day: "numeric" })}</b>${say(t, { weekday: "short" })}</time>
      <div class="entry-in">
        <header>
          <h3>${esc(l.client)}</h3>
          ${l.role ? `<span class="tag">${esc(l.role)}</span>` : ""}
          <button class="icon-btn" data-edit="${l.id}" aria-label="Edit this entry"><i class="ri-pencil-line"></i></button>
        </header>
        <ul>${linesOf(l.workDone).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        <ul class="ticked" aria-label="What I learned">${sentencesOf(l.comments).map((x) => `<li><i class="ri-check-line"></i>${esc(x)}</li>`).join("")}</ul>
      </div>
    </article>`;
}

function drawWeek() {
  const logs = store.byWeek().get(ui.week) || [];
  const now = store.currentWeek();
  const isNow = ui.week === now;
  const add = (label, cls) => `<button class="btn ${cls}" data-act="new"><i class="ri-add-line"></i>${label}</button>`;
  const back = ui.week !== thisWeek() ? `<button class="btn btn-clear" data-act="today">${now >= 1 && now <= store.setup.totalWeeks ? "Back to this week" : `Go to week ${thisWeek()}`}</button>` : "";
  $("#list").innerHTML = logs.length
    ? logs.map(entryHTML).join("") + `<div class="week-end">${ui.week ? add("Add entry", "btn-blue") : ""}${back}</div>`
    : `<div class="empty">${$(".rail-logo").innerHTML}<h2>${isNow ? "Nothing written this week yet" : ui.week < now ? "Nothing was written this week" : "This week is still ahead"}</h2><p>What did you do, and what did you learn?</p><div class="week-end">${add("Write an entry", "btn-blue")}${back}</div></div>`;
}

// Swipe on phones, arrow keys on laptops
const swipe = { x: 0, y: 0, on: false };
const weekView = $("#view-entries");
weekView.addEventListener("touchstart", (e) => {
  swipe.on = e.touches.length === 1;
  swipe.x = e.touches[0].clientX;
  swipe.y = e.touches[0].clientY;
}, { passive: true });
weekView.addEventListener("touchmove", (e) => {
  if (!swipe.on) return;
  const dx = e.touches[0].clientX - swipe.x;
  const dy = e.touches[0].clientY - swipe.y;
  $("#list").style.transform = Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) ? `translateX(${dx * 0.6}px)` : "";
}, { passive: true });
const endSwipe = (e) => {
  if (!swipe.on) return;
  swipe.on = false;
  $("#list").style.transform = "";
  const dx = e.changedTouches[0].clientX - swipe.x;
  const dy = e.changedTouches[0].clientY - swipe.y;
  if (e.type === "touchend" && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) stepWeek(dx < 0 ? 1 : -1);
};
weekView.addEventListener("touchend", endSwipe);
weekView.addEventListener("touchcancel", endSwipe);
document.addEventListener("keydown", (e) => {
  if (ui.view !== "entries" || $("dialog[open]") || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === "ArrowLeft") stepWeek(-1);
  if (e.key === "ArrowRight") stepWeek(1);
});

// ===================== ALL WEEKS AND SEARCH =====================
function openWeeks() {
  const map = store.byWeek();
  const order = weekOrder();
  const states = order.filter(Boolean).map((w) => weekState(w, map));
  const count = (state) => states.filter((x) => x === state).length;
  $("#weeks-sum").textContent = `${count("written")} written, ${count("missed")} missed`;
  $("#weeks").innerHTML = order.map((w) => {
    const state = weekState(w, map);
    const label = w ? `Week ${w}, ${store.weekLabel(w)}, ${state === "ahead" ? "empty" : state}` : "Other dates";
    return `<button class="wk ${state}" data-week="${w}" ${w === ui.week ? 'aria-current="true"' : ""} aria-label="${label}" title="${label}">${w || "…"}</button>`;
  }).join("");
  $("#search").value = "";
  drawFound();
  $("#dlg-weeks").showModal();
}

function drawFound() {
  const q = $("#search").value.trim().toLowerCase();
  $("#weeks").hidden = Boolean(q);
  $("#found").hidden = !q;
  if (!q) return;
  const hits = store.logs.filter((l) => [l.date, l.client, l.role, l.workDone, l.comments].join(" ").toLowerCase().includes(q)).reverse();
  $("#found").innerHTML = hits.length
    ? hits.map((l) => `<button data-week="${store.weekOf(l.date)}" data-show="${l.id}"><b>${esc(l.client)}</b><span>${shortDate(toUTC(l.date))}</span><p>${esc(linesOf(l.workDone)[0] || "")}</p></button>`).join("")
    : `<p class="nothing">No entries match.</p>`;
}
$("#search").addEventListener("input", drawFound);

function showEntry(id) {
  const card = $(`.entry[data-id="${id}"]`);
  if (!card) return;
  card.scrollIntoView({ block: "center" });
  card.classList.add("fresh");
}

// ===================== LOG BOOK =====================
function fitPages() {
  // The pages are always true A4. On a small screen they are zoomed out to fit
  const fit = (box, max) => { if (box.clientWidth) box.style.setProperty("--zoom", Math.min(max, box.clientWidth / 794)); };
  fit($("#desk"), 1);
  fit($("#doc-live"), 1);
}

// The pages look the same on the desk and in the small preview next to the details
function paintPages(box, html) {
  box.dataset.font = store.setup.font;
  box.style.setProperty("--margin", `${store.setup.pageMargin}px`);
  box.innerHTML = html;
  fitPages();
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
  paintPages($("#desk"), bookHTML(ui.bookWeek));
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
// The whole document, cover and written weeks, read only
function drawDoc() {
  paintPages($("#doc-live"), bookHTML().replaceAll('contenteditable="true"', ""));
}

function drawDetails() {
  $$("[data-set]").forEach((el) => {
    const v = store.setup[el.dataset.set] ?? "";
    el.value = el.type === "date" ? toInput(v) : v;
  });
  $$("[data-clear]").forEach((b) => { b.hidden = !store.setup[b.dataset.clear]; });
  drawDoc();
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
  drawDoc();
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

function openEntry(log) {
  const week = ui.view === "entries" ? ui.week : 0;
  ui.editing = log ? log.id : null;
  const now = store.currentWeek();
  const date = log ? log.date : fromUTC(week && week !== now ? store.weekRange(week).start : todayUTC());
  $("#entry-title").textContent = log ? "Edit entry" : "New entry";
  $("#entry-delete").hidden = !log;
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
  ui.week = store.weekOf(log.date);
  const saved = save();
  $("#dlg-entry").close();
  drawAll();
  if (saved) toast(old ? "Entry updated" : "Entry saved");
  turnPage();
  showEntry(log.id);
});

$("#entry-delete").addEventListener("click", () => {
  const undo = store.snapshot();
  store.logs = store.logs.filter((l) => l.id !== ui.editing);
  save();
  $("#dlg-entry").close();
  drawAll();
  toast("Entry deleted", undo);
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
const resetFilters = () => Object.assign(ui, { week: thisWeek(), bookWeek: 0 });

const actions = {
  new: () => openEntry(null),
  today: () => goWeek(thisWeek()),
  weeks: openWeeks,
  options: () => $("#dlg-options").showModal(),
  export: () => $("#dlg-export").showModal(),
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
  } else if ((el = hit("[data-step]"))) {
    stepWeek(+el.dataset.step);
  } else if ((el = hit("[data-week]"))) {
    el.closest("dialog").close();
    if (ui.view !== "entries") go("entries");
    goWeek(+el.dataset.week);
    if (el.dataset.show) showEntry(el.dataset.show);
  } else if ((el = hit("[data-edit]"))) {
    if (!String(getSelection())) openEntry(store.logs.find((l) => l.id === el.dataset.edit));
  } else if ((el = hit("[data-clear]"))) {
    store.setup[el.dataset.clear] = "";
    save();
    drawDetails();
  } else if (e.target.tagName === "DIALOG" && e.target.id !== "dlg-entry") {
    e.target.close(); // a click on the dark part closes it, except while writing
  }
});

// ===================== MOVING BETWEEN VIEWS =====================
function go(view) {
  if (location.hash !== `#${view}`) history.pushState(null, "", `#${view}`);
  show();
}

const wantedView = () => (["book", "details"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "entries");

function show() {
  ui.view = wantedView();
  document.body.dataset.view = ui.view;
  $$(".view").forEach((v) => { v.hidden = v.id !== `view-${ui.view}`; });
  $$("[data-go]").forEach((a) => (a.dataset.go === ui.view ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  $(".panel").scrollTo({ top: 0 });
  window.scrollTo(0, 0);
  drawAll();
  // Open the book at the week you were just looking at, so the entries are right there
  if (ui.view === "book" && ui.came !== "book") $(`#desk [data-sheet="${ui.week}"]`)?.scrollIntoView();
  ui.came = ui.view;
}

function drawAll() {
  $("#demo-note").hidden = !store.demo;
  drawBanner();
  if (ui.view === "entries") drawWeek();
  if (ui.view === "book") drawBook();
  if (ui.view === "details") drawDetails();
}

// A browser can fire both of these for one click, so only the first one draws
const follow = () => { if (wantedView() !== ui.view) show(); };
window.addEventListener("popstate", follow);
window.addEventListener("hashchange", follow);
window.addEventListener("resize", fitPages);
// Ctrl+P from any view prints the book, not the screen
window.addEventListener("beforeprint", () => { if (ui.view !== "book") { ui.bookWeek = 0; drawBook(); } });

// ===================== START =====================
store.load();
ui.week = thisWeek();
show();
setTimeout(() => {
  $("#intro").classList.add("gone");
  try { sessionStorage.setItem("lbm_seen", "1"); } catch (e) { /* the intro just plays again */ }
}, document.documentElement.classList.contains("seen") || matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1900);

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");

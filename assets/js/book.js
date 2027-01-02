// =====================================================================
//  book.js: the A4 pages, and everything that leaves the app
//  (print, Word and Docs, spreadsheet, backup file)
// =====================================================================

// ===================== COVER =====================
function coverHTML(s) {
  const row = (label, value) => value ? `<tr><th>${label}</th><td>${esc(value)}</td></tr>` : "";
  return `
    <div class="cover-top">
      ${s.crestSrc ? `<img src="${esc(s.crestSrc)}" alt="University crest" style="height:${s.crestSize}px">` : `<div class="cover-blank no-print">Your crest goes here</div>`}
      ${s.university ? `<p class="cover-uni">${esc(s.university)}</p>` : ""}
      ${s.faculty ? `<p>${esc(s.faculty)}</p>` : ""}
      ${s.department ? `<p>${esc(s.department)}</p>` : ""}
    </div>
    <h2>Industrial Attachment Log Book</h2>
    <table class="cover-table">
      ${row("Name", s.name)}
      ${row("Student number", s.number)}
      ${row("Degree programme", s.degree)}
      ${row("Industrial supervisor", s.industrialSup)}
      ${row("Academic supervisor", s.academicSup)}
      ${row("Period", `${longDate(toUTC(s.startDate))} to ${longDate(store.weekRange(s.totalWeeks).end)}`)}
    </table>
    ${s.degree ? `<p class="cover-note">Submitted in partial fulfilment of the requirements for the<br><strong>${esc(s.degree)}</strong></p>` : ""}
    <div class="cover-bottom">
      <p>Based on experience at</p>
      ${s.logoSrc ? `<img src="${esc(s.logoSrc)}" alt="Company logo">` : ""}
      ${s.company ? `<p class="cover-company">${esc(s.company)}</p>` : ""}
      ${s.location ? `<p>${esc(s.location)}</p>` : ""}
    </div>`;
}

// ===================== WEEK PAGES =====================
const workHTML = (l) => l.sheet?.work || `<ul>${linesOf(l.workDone).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
const learnHTML = (l) => l.sheet?.learn || `<ul class="ticks">${sentencesOf(l.comments).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
const whoOf = (l) => esc(l.client) + (l.role ? ` (${esc(l.role)})` : "");

// Weeks that go in the book: written ones, plus empty ones if the student wants lines to fill by hand
function bookWeeks(only) {
  const map = store.byWeek();
  if (only) return [[only, map.get(only) || []]];
  const list = [];
  for (let w = 1; w <= store.setup.totalWeeks; w++) {
    if (map.has(w) || store.setup.emptyWeeks) list.push([w, map.get(w) || []]);
  }
  if (map.has(0)) list.push([0, map.get(0)]);
  return list;
}

function weekSheetHTML([w, logs], signed) {
  const list = logs.length
    ? logs.map((l) => `
      <tr>
        <td class="c-date">${l.date}</td>
        <td><div class="c-who">${whoOf(l)}</div><div class="c-edit" contenteditable="true" spellcheck="true" data-id="${l.id}" data-part="work" aria-label="Work done on ${l.date}">${workHTML(l)}</div></td>
        <td><div class="c-edit" contenteditable="true" spellcheck="true" data-id="${l.id}" data-part="learn" aria-label="What I learned on ${l.date}">${learnHTML(l)}</div></td>
      </tr>`)
    : Array(5).fill("<tr class='c-blank'><td></td><td></td><td></td></tr>");
  // The signatures share a group with the last entry, so they never print alone on a page
  const last = list.pop();
  const signs = `<tr class="sign-row"><td colspan="3"><div class="signs"><div>Student signature</div><div>Supervisor signature</div><div>Date</div></div></td></tr>`;

  // The gap rows repeat on every printed page, which keeps the margins when a long week runs over
  return `
    <section class="sheet" data-sheet="${w}">
      <table class="week-table">
        <colgroup><col class="col-date"><col class="col-work"><col class="col-learn"></colgroup>
        <thead>
          <tr class="gap"><td colspan="3"></td></tr>
          <tr class="week-row"><th colspan="3"><span>${w ? `Week ${w}` : "Other dates"}</span><span>${w ? store.weekLabel(w) : "Outside the attachment period"}</span></th></tr>
          <tr><th>Date</th><th>Work done</th><th>What I learned</th></tr>
        </thead>
        <tbody>${list.join("")}</tbody>
        <tbody class="ending">${last}${signed ? signs : ""}</tbody>
        <tfoot><tr class="gap"><td colspan="3"></td></tr></tfoot>
      </table>
    </section>`;
}

function bookHTML(only) {
  const weeks = bookWeeks(only);
  const mode = store.setup.signature;
  const sheets = weeks.map((wk, i) => weekSheetHTML(wk, mode === "every" || (mode === "last" && i === weeks.length - 1)));
  return (only ? "" : `<section class="sheet cover">${coverHTML(store.setup)}</section>`) + sheets.join("");
}

// ===================== WORD AND GOOGLE DOCS =====================
function docsHTML(only) {
  const cell = "border:1px solid #000;padding:6px 8px;font-size:11pt;vertical-align:top;text-align:left;";
  const ticks = (l) => learnHTML(l).replace('<ul class="ticks">', '<ul style="list-style:none;margin:0;padding:0">').replace(/<li>/g, "<li>✓&nbsp;");
  return bookWeeks(only).filter(([, logs]) => logs.length).map(([w, logs]) => `
    <p><strong>${w ? `WEEK ${w}: ${store.weekLabel(w)}` : "OTHER DATES"}</strong></p>
    <table style="border-collapse:collapse;width:100%;font-family:'Times New Roman',serif">
      <tr><th style="${cell}width:13%">Date</th><th style="${cell}width:44%">Work done</th><th style="${cell}width:43%">What I learned</th></tr>
      ${logs.map((l) => `<tr><td style="${cell}">${l.date}</td><td style="${cell}"><em>${whoOf(l)}</em>${workHTML(l)}</td><td style="${cell}">${ticks(l)}</td></tr>`).join("")}
    </table><p>&nbsp;</p>`).join("");
}

async function copyRich(html, plain) {
  try {
    await navigator.clipboard.write([new ClipboardItem({
      "text/html": new Blob([html], { type: "text/html" }),
      "text/plain": new Blob([plain], { type: "text/plain" }),
    })]);
    return true;
  } catch (e) {
    // Older browsers: select a hidden copy and use the old command
    const box = document.createElement("div");
    box.innerHTML = html;
    box.style.cssText = "position:fixed;left:-9999px;background:#fff;color:#000";
    document.body.append(box);
    getSelection().selectAllChildren(box);
    const done = document.execCommand("copy");
    getSelection().removeAllRanges();
    box.remove();
    return done;
  }
}

// ===================== FILES =====================
function download(name, body, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

const tableRows = () => store.logs.map((l) => [store.weekOf(l.date) || "", l.date, l.client, l.role, l.workDone, l.comments]);
const TABLE_HEAD = ["Week", "Date", "Company or client", "Role", "Work done", "What I learned"];

function csvText() {
  // A leading = + - or @ would run as a formula in Excel, so it gets an apostrophe
  const cell = (v) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  return "\ufeff" + [TABLE_HEAD, ...tableRows()].map((r) => r.map(cell).join(",")).join("\r\n");
}

const plainText = () => [TABLE_HEAD, ...tableRows()].map((r) => r.map((v) => String(v).replace(/\s*\n\s*/g, "; ")).join("\t")).join("\n");
const fileStem = () => (store.setup.name || "My").replace(/[^\p{L}\p{N} ]/gu, "").trim().replace(/\s+/g, "-") + "-Log-Book";

const backupText = () => JSON.stringify({ app: "log-book-maker", version: 2, saved: new Date().toISOString(), setup: store.setup, logs: store.logs }, null, 2);

function readBackup(raw) {
  const data = JSON.parse(raw);
  if (data?.app !== "log-book-maker" || !Array.isArray(data.logs)) throw new Error("not a backup");
  store.demo = false;
  store.logs = cleanLogs(data.logs);
  store.setup = { ...PAGE_DEFAULTS, startDate: fromUTC(mondayOf(todayUTC())), totalWeeks: 40, ...cleanSetup(data.setup || {}) };
}

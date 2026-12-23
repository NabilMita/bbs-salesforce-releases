(() => {
const D = window.BBS, $ = (s, e = document) => e.querySelector(s), view = $("#view"), dock = $("#dock"), root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, byId = Object.fromEntries(D.items.map(i => [i.id, i]));
const strip = h => { const d = document.createElement("div"); d.innerHTML = h || ""; return d.textContent; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem("bbs-" + D.month + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("bbs-" + D.month + k, JSON.stringify(v)); } catch { } } };
let saved = mem.get("saved", []).filter(i => byId[i]), ticked = mem.get("ticked", []);
const IC = { play: '<path class="f" d="M8 5.500l11 6.500-11 6.500z"/>', pause: '<path d="M8 6v12M16 6v12" stroke-width="3.600"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', prev: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', find: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', zoom: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', spark: '<path d="M12 3v6M12 15v6M3 12h6M15 12h6M6 6l2.500 2.500M15.500 15.500L18 18M18 6l-2.500 2.500M8.500 15.500L6 18"/>', star: '<path d="M12 3.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L12 17l-5.300 3 1.100-6L3.400 9.800l6-.8z"/>', tick: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', again: '<path d="M5 12a7 7 0 1 0 2.300-5.200M5 4v4h4"/>', bell: '<path d="M12 8v5M12 16.500v.1M12 3.500L2.800 19.500h18.400z"/>' };
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const ib = (act, icon, label) => `<button class="ib" data-act="${act}" aria-label="${label}" title="${label}">${ic(icon)}</button>`;
const live = r => new Date() >= new Date(D.releases[r].live + "T00:00");
const orb = i => `<span class="orb" style="--o:${D.products[i].c}"><svg viewBox="0 0 44 44" aria-hidden="true"><path d="${D.products[i].icon}"/></svg></span>`;
const toast = m => { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 1900); };
const copy = async s => { try { await navigator.clipboard.writeText(s); } catch { const a = document.createElement("textarea"); a.value = s; document.body.append(a); a.select(); document.execCommand("copy"); a.remove(); } toast("Copied"); };

// ---- sets of cards: tour, one product, one release, saved
const NEW = ["S", "W", "U", "P"], rank = i => i.r ? NEW.indexOf(i.r) : 9, KIND = { "new": "New", changed: "Changed", gone: "Goes away" };
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const SETS = { top: { name: "Highlights", items: () => [D.top.lead, ...D.top.also, ...D.top.cards].map(i => byId[i]) }, tour: { name: "The quick tour", items: () => D.tour.map(i => byId[i]) }, saved: { name: "Saved", items: () => saved.map(i => byId[i]) } };
D.products.forEach((p, n) => SETS[slug(p.name)] = { name: p.name, p: n, items: () => D.items.filter(i => i.p === n).sort((a, b) => rank(a) - rank(b)) });
Object.entries(D.releases).forEach(([k, r]) => SETS[slug(r.name)] = { name: r.name, r: k, items: () => D.items.filter(i => i.r === k) });
const secs = i => i.type === "swap" ? 6.5 : 6;

// ---- routing: #/set/kind/card, #/check, #/find
const go = (h, replace) => { h = "#/" + h; if (replace) { history.replaceState(null, "", h); route(); } else if (location.hash === h) route(); else location.hash = h; };
let P = null, raf = 0, base = "";   // base = the page that Close goes back to
function route() {
  const [a, b, c] = location.hash.replace(/^#\/?/, "").split("/"); if ($("#zoom").open) $("#zoom").close();
  if (SETS[a]) return play(a, b, c);
  stop(); P = null; root.classList.remove("in"); mark(); base = a === "find" || a === "highlights" ? location.hash.slice(2) : "";
  if (a === "check") check(); else if (a === "find") find(b === "saved"); else if (a === "highlights") highlights(); else home();
}
const mark = n => { dock.classList.toggle("slim", location.hash.length > 2); [...dock.children].forEach((b, i) => b.setAttribute("aria-current", i === n)); };
dock.innerHTML = D.products.map((p, i) => `<button data-go="${slug(p.name)}" aria-label="${esc(p.name)}">${orb(i)}<span>${esc(p.name.replace("Marketing Cloud", "MC").replace("Salesforce ", ""))}<small>${D.items.filter(x => x.p === i).length} updates</small></span></button>`).join("");

function home() {
  const t = SETS.tour.items().reduce((s, i) => s + secs(i), 0);
  view.innerHTML = `<div class="home"><section class="intro"><img class="logo" src="assets/logo-white.png" alt="NBS Group"><p class="bbs"><b>BBS</b>Brown Bag Sessions</p>
  <h1 tabindex="-1">Salesforce <em>Releases</em></h1><p class="lede">The lazy version: press play and watch. Or pick a season, or a product.</p>
  <div class="cta"><button class="btn main play" data-go="tour"><i>${ic("play")}</i><span><b>Play the quick tour</b><small>${D.tour.length} cards, about ${Math.round(t / 10) * 10} seconds</small></span></button>
  <div class="row2"><button class="btn" data-go="highlights">${ic("spark")}Highlights</button><button class="btn" data-go="check">${ic("bell")}What stops?</button><button class="btn" data-go="find" aria-label="Find">${ic("find")}Find</button></div></div>
  <p class="care">Made with care <i>♥</i> by <b>Nabil MITA</b></p></section>
  <section class="isles" aria-label="Releases"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${[["#2BB8E6", 18, .13, ""], ["#5FD8F0", 8, .28, ""], ["#fff", 3, .95, 'stroke-dasharray="1 11"']].map(([c, w, o, e]) => `<path d="M4 112C8 92 14 84 25 84S60 96 74 82S44 58 27 42S60 46 74 36S96 20 112 14" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}" stroke-linecap="round" vector-effect="non-scaling-stroke" ${e}/>`).join("")}</svg>
  ${Object.entries(D.releases).map(([k, r]) => `<button class="isle" data-go="${slug(r.name)}">${D.isles[k]}<span>${esc(r.name)}<small>${live(k) ? "live" : esc(r.soon || "coming")}</small></span></button>`).join("")}</section></div>`;
}

// ---- player
function play(set, kind, id) {
  const S = SETS[set], all = S.items(), kinds = Object.keys(KIND).filter(k => all.some(i => i.k === k)); if (!KIND[kind]) { id = id || kind; kind = null; }
  if (S.p === undefined || kinds.length < 2) kind = null; else if (!kind || !kinds.includes(kind)) kind = byId[id]?.k || kinds[0];
  const list = kind ? all.filter(i => i.k === kind) : all; if (!list.length) return go("", true);
  const same = P && P.set === set && P.kind === kind; let n = id === "end" ? list.length : Math.max(0, list.findIndex(i => i.id === id));
  const back = same && n < P.n; P = { set, kind, list, n, paused: same ? P.paused : calm, f: 0 };
  root.classList.add("in"); root.style.setProperty("--p", D.products[S.p ?? list[Math.min(n, list.length - 1)].p].c); mark(S.p ?? (list[n] ? list[n].p : -1));
  if (n >= list.length) return ending(S, set, kind, kinds);
  const it = list[n], many = list.length > 30;
  view.innerHTML = `<div class="player"><div class="prog" aria-hidden="true">${many ? '<i class="now"></i>' : list.map((_, i) => `<i class="${i < n ? "done" : i === n ? "now" : ""}"></i>`).join("")}</div>
  <div class="bar"><h2>${esc(S.name)}<small>${n + 1} of ${list.length}</small></h2><span class="sp"></span>${kind ? `<div class="kinds" role="group" aria-label="Show">${kinds.map(k => `<button data-go="${set}/${k}" aria-pressed="${k === kind}">${KIND[k]}</button>`).join("")}</div>` : ""}
  ${ib("pause", P.paused ? "play" : "pause", P.paused ? "Play" : "Pause")}${ib("home", "close", "Close")}</div>
  <div class="stage">${ib("prev", "prev", "Previous")}${card(it, back)}${ib("next", "next", "Next")}</div></div>`;
  [list[n + 1], list[n + 2]].forEach(x => { if (x && x.img) new Image().src = x.img; }); stop(); tick(many);
}
function pic(it, big) {
  if (it.svg) return it.svg;
  if (it.img) return `<img src="${it.img}" alt="Screenshot: ${esc(strip(it.t))}"${big ? "" : ' loading="lazy"'}>` + (big ? ib("zoom", "zoom", "Enlarge the screenshot") : "");
  if (!big) return `<span>${it.type === "lim" ? it.bt + " → " + it.at : it.before}</span>`;
  if (it.type === "lim") return `<div class="lim"><span>Before</span><div><i style="--w:${it.b / it.a}"></i>${it.bt}</div><span>Now</span><div class="a"><i style="--w:1;--from:${it.b / it.a}"></i>${it.at}</div></div>`;
  return `<div class="swap"><div class="o"><small>${it.k === "gone" ? "Goes away" : "Before"}</small><b>${it.before}</b></div><div class="n"><small>${it.k === "gone" ? "Use instead" : "Now"}</small><b>${it.after}</b></div></div>`;
}
const star = it => `<button class="star" data-act="star" aria-pressed="${saved.includes(it.id)}" aria-label="Save this card">${ic("star")}<span>${saved.includes(it.id) ? "Saved" : "Save"}</span></button>`;
const tags = it => `<span class="tag" style="--c:${D.products[it.p].c}">${esc(D.products[it.p].name)}</span>` + (it.r ? `<span class="tag" style="--c:${D.releases[it.r].c}">${esc(D.releases[it.r].name)}${live(it.r) ? "" : ", preview"}</span>` : "") + (it.beta ? '<span class="tag" style="--c:#6A6F8F">Beta</span>' : "");
const card = (it, back) => `<article class="card${back ? " back" : ""}"><div class="pic">${pic(it, 1)}</div><div class="txt"><div class="tags">${tags(it)}</div><div><h3>${it.type === "swap" && it.when ? "Ends " + it.when : it.t}</h3>${it.d ? `<p>${it.d}</p>` : ""}${it.credit ? `<p class="cr">${it.credit}</p>` : ""}</div>${star(it)}</div></article>`;
function ending(S, set, kind, kinds) {
  stop(); const k = kinds[kinds.indexOf(kind) + 1], next = kind && k ? [`${set}/${k}`, `${S.name}: ${KIND[k].toLowerCase()}`] : S.p !== undefined ? (q => [slug(q.name), q.name])(D.products[(S.p + 1) % D.products.length]) : set === "tour" ? ["check", "What stops for us?"] : ["tour", "The quick tour"];
  view.innerHTML = `<div class="end"><h2 tabindex="-1">${set === "tour" ? "That was the year." : "That's all for " + esc(S.name) + (kind ? ", " + KIND[kind].toLowerCase() : "") + "."}</h2><p>${saved.length ? `You saved ${saved.length} card${saved.length > 1 ? "s" : ""}.` : "Tip: the star keeps a card for later."}</p>
  <button class="btn main" data-go="${next[0]}">${ic("play")}Next: ${esc(next[1])}</button><div class="row2"><button class="btn" data-go="${set}${kind ? "/" + kind : ""}">${ic("again")}Again</button>${saved.length ? `<button class="btn" data-go="find/saved">${ic("star")}My saved cards</button>` : ""}<button class="btn" data-go="">Start page</button></div></div>`;
}
const stop = () => cancelAnimationFrame(raf);
function tick(many) {
  let last = performance.now(); const el = $(".prog .now");
  const f = now => { const dt = Math.min(now - last, 500); last = now; if (!P) return;
    if (!P.paused && !P.hold && !document.hidden && !$("#zoom").open) P.f += dt / 1000 / secs(P.list[P.n]);
    el.style.setProperty("--f", many ? (P.n + Math.min(P.f, 1)) / P.list.length : Math.min(P.f, 1)); if (P.f >= 1) return step(1); raf = requestAnimationFrame(f); };
  raf = requestAnimationFrame(f);
}
const step = d => { if (!P) return; const n = P.n + d; if (n < 0 || n > P.list.length) return; go([P.set, P.kind, n === P.list.length ? "end" : P.list[n].id].filter(Boolean).join("/"), true); };
const pause = v => { P.paused = v ?? !P.paused; const b = $("[data-act=pause]"); if (b) { b.innerHTML = ic(P.paused ? "play" : "pause"); b.title = P.paused ? "Play" : "Pause"; b.setAttribute("aria-label", b.title); } };

// ---- what stops for us
const day = s => new Date(s + "T00:00"), fmt = d => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: d.getFullYear() === 2027 ? undefined : "numeric" });
const todo = () => D.checks.filter((_, i) => ticked.includes(i)).flatMap(c => c.todo).sort((a, b) => a.when < b.when ? -1 : 1);
const left = t => { const n = Math.ceil((day(t.when) - new Date()) / 864e5); return t.label ? "" : n > 1 ? `in ${n} days` : n === 1 ? "tomorrow" : n === 0 ? "today" : "already live"; };
function check() {
  view.innerHTML = `<div class="page"><header><h1 tabindex="-1">Tick what is true for you</h1>${ib("home", "close", "Close")}</header><div class="check"><div class="qs">${D.checks.map((c, i) => `<button data-tick="${i}" aria-pressed="${ticked.includes(i)}"><i>${ic("tick")}</i><span>${esc(c.q)}<small>${esc(c.s)}</small></span></button>`).join("")}</div><button class="btn main jump" data-act="jump" hidden></button><div class="out" aria-live="polite"></div></div></div>`; out();
}
function out() {
  const l = todo(), j = $(".jump"); j.hidden = !l.length; j.textContent = `See my list: ${l.length}`; $(".out").innerHTML = l.length ? `<h2>${l.length} thing${l.length > 1 ? "s" : ""} to do, soonest first</h2><ol>${l.map(t => { const n = (day(t.when) - new Date()) / 864e5; return `<li class="${n > 70 ? "later" : ""}"><b>${esc(t.label || fmt(day(t.when)))}<small>${left(t)}</small></b><div><strong>${esc(t.t)}</strong><p>${esc(t.do)}</p></div></li>`; }).join("")}</ol><div class="row2"><button class="btn" data-act="copylist">Copy the list</button><button class="btn" data-act="ics">Add to my calendar</button></div>` : `<h2>Your list</h2><p class="empty">Nothing yet. Tick a line and see what stops, when, and what to do.</p>`;
}
function ics() {
  const l = todo().filter(t => !t.label), z = s => s.replace(/-/g, ""), e = s => s.replace(/([,;\\])/g, "\\$1"), nx = s => { const d = new Date(s + "T12:00Z"); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); }; if (!l.length) return toast("No exact dates in this list");
  const s = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//BBS//Salesforce Releases//EN", ...l.flatMap((t, i) => ["BEGIN:VEVENT", `UID:bbs-${D.month}-${t.when}-${i}@nbs`, `DTSTAMP:${z(D.month)}01T000000Z`, `DTSTART;VALUE=DATE:${z(t.when)}`, `DTEND;VALUE=DATE:${z(nx(t.when))}`, `SUMMARY:${e("Salesforce: " + t.t)}`, `DESCRIPTION:${e(t.do)}`, "END:VEVENT"]), "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([s], { type: "text/calendar" })); a.download = "salesforce-dates.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast(`${l.length} date${l.length > 1 ? "s" : ""} in the file`);
}

// ---- highlights: one screen, the lead story, one card per product, the dates
function highlights() {
  const T = D.top, it = i => byId[i], lead = it(T.lead);
  view.innerHTML = `<div class="page hl"><header><h1 tabindex="-1">Highlights</h1>${ib("home", "close", "Close")}</header><div class="news">
  <section class="lead"><button data-go="top/${lead.id}"><div class="pic">${pic(lead)}</div><div class="cap"><div class="tags">${tags(lead)}</div><h2>${lead.t}</h2><p>${lead.d}</p></div></button>
  <div class="also">${T.also.map(it).map(x => `<button data-go="top/${x.id}"><b>${x.type === "lim" ? `${x.bt} → ${x.at}` : x.t}</b><small>${x.type === "lim" ? x.t : x.d}${x.beta ? ", beta" : ""}</small></button>`).join("")}</div></section>
  ${T.cards.map(it).map(x => `<button class="story" data-go="top/${x.id}" style="--c:${D.products[x.p].c}"><div class="pic">${pic(x)}</div><div class="cap"><span>${esc(D.products[x.p].name)}${x.beta ? ", beta" : ""}</span><h3>${x.t}</h3><p>${x.d}</p></div></button>`).join("")}</div>
  <button class="dates" data-go="check" aria-label="Dates not to miss. Open the checklist">${T.dates.map(([w, t]) => `<span><b>${fmt(day(w))}</b>${esc(t)}<small>${left({ when: w })}</small></span>`).join("")}</button></div>`;
}

// ---- find + saved
const text = i => strip([i.t, i.d, i.before, i.after, i.when, D.products[i.p].name, i.r && D.releases[i.r].name, KIND[i.k]].filter(Boolean).join(" ")).toLowerCase();
function find(mine) {
  view.innerHTML = `<div class="page"><header>${mine ? `<h1 tabindex="-1">My saved cards</h1>${saved.length ? '<button class="btn" data-act="copysaved">Copy</button>' : ""}` : `<input class="find" type="search" placeholder="flow, email, report" aria-label="Find an update">`}${ib("home", "close", "Close")}</header><div class="grid"></div></div>`;
  const draw = q => { const w = q.toLowerCase().split(/\s+/).filter(Boolean), l = (mine ? saved.map(i => byId[i]) : D.items).filter(i => w.every(x => text(i).includes(x)));
    $(".grid").innerHTML = l.map(i => `<button class="mini" data-go="${mine ? "saved" : slug(D.products[i.p].name)}/${i.id}"><div class="pic" aria-hidden="true">${pic(i)}</div><div><b>${i.type === "swap" ? i.after : i.t}</b><small>${esc(D.products[i.p].name)}${i.r ? ", " + esc(D.releases[i.r].name) : ""}</small></div></button>`).join("") + `<p class="note">${l.length ? "" : mine ? "Nothing saved yet. Press the star on a card." : "No update with that word. "}Read on ${esc(D.read)}. Independent summary, not a Salesforce publication. Pictures use example data, screenshots belong to their publishers.</p>`; };
  draw(""); const f = $(".find"); if (f) { f.addEventListener("input", () => draw(f.value)); f.focus({ preventScroll: true }); }
}

// ---- input
document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return; e.stopPropagation();
  if (b.dataset.go !== undefined) return go(b.dataset.go, P && b.closest(".kinds"));
  if (b.dataset.tick) { const i = +b.dataset.tick; ticked = ticked.includes(i) ? ticked.filter(x => x !== i) : [...ticked, i]; mem.set("ticked", ticked); b.setAttribute("aria-pressed", ticked.includes(i)); return out(); }
  const it = P && P.list[P.n];
  ({ home: () => go(P ? base : ""), jump: () => $(".out").scrollIntoView({ behavior: calm ? "auto" : "smooth" }), pause: () => pause(), prev: () => step(-1), next: () => step(1), copylist: () => copy(todo().map(t => `${t.label || fmt(day(t.when))}: ${t.t}. ${t.do}`).join("\n")), ics,
    copysaved: () => copy(saved.map(i => byId[i]).map(i => `${D.products[i.p].name}: ${strip(i.type === "swap" ? `${i.before} -> ${i.after}` : i.t + (i.d ? ". " + i.d : ""))}`).join("\n")),
    star: () => { saved = saved.includes(it.id) ? saved.filter(x => x !== it.id) : [...saved, it.id]; mem.set("saved", saved); b.setAttribute("aria-pressed", saved.includes(it.id)); $("span", b).textContent = saved.includes(it.id) ? "Saved" : "Save"; },
    zoom: () => { const z = $("#zoom"); $("img", z).src = it.img; $("img", z).alt = strip(it.t); z.showModal(); }, unzoom: () => $("#zoom").close() })[b.dataset.act]?.();
});
$("#zoom .ib").innerHTML = ic("close");
let s0 = null;
view.addEventListener("pointerdown", e => { if (!P || e.button || !e.target.closest(".card") || e.target.closest("button")) return; s0 = { x: e.clientX, y: e.clientY, t: Date.now() }; P.hold = true; });
addEventListener("pointercancel", () => { s0 = null; if (P) P.hold = false; });
addEventListener("pointerup", e => { if (!s0 || !P) return; const dx = e.clientX - s0.x, dy = e.clientY - s0.y, long = Date.now() - s0.t > 450; s0 = null; P.hold = false;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) return step(dx < 0 ? 1 : -1); if (long || Math.abs(dx) > 10 || Math.abs(dy) > 10) return;
  const c = $(".card")?.getBoundingClientRect(); if (c) step(e.clientX - c.left < c.width * .3 ? -1 : 1); });
addEventListener("keydown", e => { if (e.metaKey || e.ctrlKey || e.altKey || $("#zoom").open) return; const typing = e.target.matches("input");
  if (e.key === "Escape" && location.hash.length > 2) go(P ? base : ""); if (typing) return;
  if (e.key === "/") { e.preventDefault(); go("find"); } if (!P) return;
  if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); if (e.key === " " && !e.target.closest("button")) { e.preventDefault(); pause(); } });

// ---- stars
const cv = $("#stars"), paint = () => { const r = devicePixelRatio || 1, w = cv.width = innerWidth * r, h = cv.height = innerHeight * r, g = cv.getContext("2d"); let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 170; i++) { g.globalAlpha = .25 + rnd() * .6; g.fillStyle = "#fff"; g.beginPath(); g.arc(rnd() * w, rnd() * h * .85, (.6 + rnd() * 1.2) * r, 0, 7); g.fill(); } };
paint(); addEventListener("resize", paint); addEventListener("hashchange", route); route();
})();

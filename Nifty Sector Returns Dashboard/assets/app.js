/* Nifty Sector Returns dashboard. Plain JS + Chart.js. Data: window.NIFTY_DATA (data/data.js). */
(function () {
  "use strict";
  const BENCH = "NIFTY 50";
  const D = window.NIFTY_DATA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  // ---------- glossary for hover explanations ----------
  const GLOSS = {
    range: "<b>Year range</b><br>Limits every chart, table and statistic to these calendar years (January to December).",
    sectors: "<b>Sectors</b><br>Choose which Nifty sectoral indices to show. 'Full history only' keeps indices with data from 2005.",
    benchmark: "<b>Nifty 50</b><br>India's main large-company index. Used as the yardstick: a sector 'beats the market' when it does better than the Nifty 50.",
    show: "<b>Return %</b>: how much the index rose or fell that year.<br><b>vs Nifty 50</b>: sector return minus Nifty 50 return, in percentage points.<br><b>Rank</b>: 1 = best sector that year.",
    ret: "<b>Annual return</b><br>Change in the index from the last trading day of the previous year to the last trading day of this year. Price only, no dividends.",
    exc: "<b>vs Nifty 50 (excess return)</b><br>Sector return minus Nifty 50 return. +5 means the sector did 5 percentage points better than the market.",
    rank: "<b>Rank</b><br>Position among the sectors shown that year. 1 = best return.",
    cagr: "<b>CAGR (average yearly growth)</b><br>The steady yearly rate that would turn the starting value into the ending value. Example: 12% CAGR roughly doubles money in 6 years.",
    vol: "<b>Volatility</b><br>How much the index swings around. Standard deviation of monthly returns, scaled to a year. Higher = bumpier ride.",
    mdd: "<b>Max drawdown</b><br>The biggest fall from a peak to a later low (using month-end prices). Shows the worst loss someone buying at the top would have seen.",
    hit: "<b>Hit rate</b><br>Out of the years shown, the share of years in which the sector did better than the Nifty 50. 50% = beat it half the time.",
    best: "<b>Best year</b><br>The sector's highest calendar-year return in the range.",
    worst: "<b>Worst year</b><br>The sector's lowest calendar-year return in the range.",
    years: "<b>Years</b><br>Number of complete calendar years with data in the selected range.",
    growth: "<b>Growth of ₹100</b><br>What ₹100 put in at the end of the year before your start year would be worth over time. Price only, no dividends or costs.",
    log: "<b>Log scale</b><br>Equal distances mean equal percentage moves, so a 50% rise looks the same at any level. Helpful over long periods.",
    olyear: "<b>Year chosen</b><br>The simulation stands at 31 December of this year, uses only prices known by then, and ranks sectors for the following year.",
    weights: "<b>Signal weights</b><br>How much each signal counts in the score. 0 switches a signal off. Equal weights are the honest default; tuning them while looking at the results below builds in hindsight.",
    backtest: "<b>Backtest</b><br>Re-runs the ranking for every past year using only data known at that time, then checks it against what really happened the next year.",
    mom: "<b>1-year momentum</b><br>The sector's return during the chosen year. Higher scores better: recent winners have often kept winning for a while.",
    rs3: "<b>3-year strength vs Nifty 50</b><br>Sector 3-year CAGR minus Nifty 50 3-year CAGR. Higher scores better.",
    trend: "<b>Trend</b><br>How far the December close is above (+) or below (−) its average over the last 10 month-ends. Above the average scores better.",
    rev5: "<b>5-year reversal</b><br>Sector 5-year CAGR minus Nifty 50 5-year CAGR, with the sign flipped. Big 5-year winners score lower, because long-run winners often cool off.",
    score: "<b>Score</b><br>Weighted average of the sector's signal z-scores. Positive = stronger than the average sector on these signals. It is a ranking, not a return forecast.",
    stab: "<b>Stability (low volatility)</b><br>How calm the sector's price has been over the last 3 years (yearly volatility of monthly returns). Calmer sectors score higher. Historically this was the most useful of the signals, though still weak.",
    fmode: "<b>Equal weights</b>: every signal counts the same.<br><b>Evidence-weighted</b>: each signal counts in proportion to how well it predicted next-year sector rankings in the years before. Signals that did not help get zero weight. Only past years are used, so there is no hindsight.",
    track: "<b>Signal track record</b><br>For each signal, the average rank match between the signal and the next year's sector returns, across all past years. Above 0 = it helped on average; below 0 = it pointed the wrong way.",
    repeat: "<b>Do winners repeat?</b><br>For each past year, the 3 best sectors and where they ranked the following year. Answers: if a sector tops this year, does it usually stay on top?",
    conf: "<b>Confidence</b><br>Based on how well this method ranked sectors in past years. Low means the past record is close to random, so treat the ranking as a starting point for research only.",
    z: "<b>z-score</b><br>How many standard deviations a sector's signal is above (+) or below (−) the average sector that year.",
    outlook: "<b>Outlook</b><br>Top third of scores = relatively favourable, middle third = neutral, bottom third = relatively unfavourable. Relative to other sectors only.",
    actual: "<b>Actual next year</b><br>What the sector really returned in the following calendar year. Never used to make the ranking. YTD = year not finished, return so far.",
    spearman: "<b>Rank match (Spearman correlation)</b><br>How closely the predicted order matched the real order of next-year returns. +1 = perfect, 0 = no better than random, −1 = exactly backwards.",
    tophit: "<b>Top-third hit rate</b><br>Share of 'favourable' picks that went on to beat the middle (median) sector next year. Random guessing gives about 50%.",
    spread: "<b>Top-3 minus bottom-3</b><br>Average next-year return of the 3 highest-scored sectors minus the 3 lowest. Positive = the ranking helped.",
    ytd: "<b>Year to date</b><br>The year is not finished. Return from last year's close to the latest available close.",
    na: "<b>No data</b><br>The index had no published values for this whole year (it did not exist yet, even back-calculated).",
    first: "<b>First data</b><br>Earliest date with a published close on niftyindices.com. Values before an index's launch date are back-calculated by NSE.",
  };

  // ---------- tooltip ----------
  const tipEl = $("#tooltip");
  let tipTimer = null;
  function showTip(html, x, y) {
    tipEl.innerHTML = html; tipEl.classList.add("show");
    const r = tipEl.getBoundingClientRect();
    let left = x + 14, top = y + 14;
    if (left + r.width > innerWidth - 8) left = x - r.width - 14;
    if (top + r.height > innerHeight - 8) top = y - r.height - 14;
    tipEl.style.left = Math.max(8, left) + "px"; tipEl.style.top = Math.max(8, top) + "px";
  }
  function hideTip() { tipEl.classList.remove("show"); }
  function tipFor(el) {
    if (el.dataset.term) return GLOSS[el.dataset.term] || "";
    if (el.dataset.tip) return el.dataset.tip;
    if (el.dataset.html) return el.dataset.html;
    return "";
  }
  document.addEventListener("mouseover", (e) => {
    const el = e.target.closest("[data-term],[data-tip],[data-html]");
    if (!el) { hideTip(); return; }
    const h = tipFor(el); if (h) showTip(h, e.clientX, e.clientY);
  });
  document.addEventListener("mousemove", (e) => {
    if (!tipEl.classList.contains("show")) return;
    const el = e.target.closest("[data-term],[data-tip],[data-html]");
    if (el) showTip(tipFor(el), e.clientX, e.clientY);
  });
  // touch: tap an (i) icon to toggle its explanation
  document.addEventListener("click", (e) => {
    const el = e.target.closest(".tip");
    if (el) { e.stopPropagation(); const r = el.getBoundingClientRect(); showTip(tipFor(el), r.left, r.bottom); clearTimeout(tipTimer); tipTimer = setTimeout(hideTip, 5000); }
  }, true);
  document.addEventListener("focusin", (e) => {
    const el = e.target.closest("[data-term],[data-tip]");
    if (el) { const r = el.getBoundingClientRect(); showTip(tipFor(el), r.left, r.bottom); }
  });
  document.addEventListener("focusout", hideTip);
  const T = (term, label) => `<span data-term="${term}">${label}</span>`;

  // ---------- data model ----------
  // series[name] = {first,last, m:[[YYYY-MM, close]], imported?:bool}
  const official = JSON.parse(JSON.stringify(D.series));
  let series = {};
  function loadSeries() {
    series = JSON.parse(JSON.stringify(official));
    const imp = sessionStorage.getItem("nsd_import");
    if (imp) { try { Object.assign(series, JSON.parse(imp)); } catch (e) { sessionStorage.removeItem("nsd_import"); } }
    prep();
  }
  // derived: per series a Map month->close, year-end closes, yearly returns
  let model = {};
  let lastDate = "", curYear = 0, years = [];
  function prep() {
    model = {};
    lastDate = "";
    for (const [n, s] of Object.entries(series)) if (s.last > lastDate) lastDate = s.last;
    curYear = +lastDate.slice(0, 4);
    const ytdPartial = lastDate.slice(5) < "12-31" && !isLastTradingDayOfYear(lastDate);
    for (const [n, s] of Object.entries(series)) {
      const mm = new Map(s.m);
      const ye = {}; // year -> close at year end (or latest for current year)
      for (const [k, c] of s.m) { const y = +k.slice(0, 4); if (k.slice(5) === "12") ye[y] = c; }
      if (s.last.slice(0, 4) == curYear && !ye[curYear]) ye[curYear] = s.m[s.m.length - 1][1];
      if (s.last.slice(0, 4) == curYear && s.m.length) ye[curYear] = s.m[s.m.length - 1][1];
      const ret = {};
      for (const y of Object.keys(ye).map(Number)) if (ye[y - 1] != null) ret[y] = ye[y] / ye[y - 1] - 1;
      model[n] = { name: n, label: prettify(n), mm, ye, ret, s, imported: !!s.imported };
    }
    model.__ytd = ytdPartial;
    const ys = new Set();
    for (const n in model) if (n !== "__ytd") Object.keys(model[n].ret).forEach((y) => ys.add(+y));
    years = [...ys].sort((a, b) => a - b);
  }
  function isLastTradingDayOfYear(d) { return d.slice(5) >= "12-29"; }
  function prettify(n) {
    if (n === BENCH) return "Nifty 50";
    let s = n.replace(/^NIFTY500 /, "Nifty500 ").replace(/^NIFTY /, "");
    s = s.toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase())
      .replace(/\bIt\b/, "IT").replace(/\bFmcg\b/, "FMCG").replace(/\bPsu\b/, "PSU").replace(/\bNbfc\b/, "NBFC")
      .replace(/\bReits\b/, "REITs").replace(/\bEx-bank\b/, "Ex-Bank").replace(/Midsmall/, "MidSmall").replace(/Nifty500/, "Nifty500");
    return s;
  }
  const sectorNames = () => Object.keys(model).filter((n) => n !== "__ytd" && n !== BENCH).sort((a, b) => model[a].label.localeCompare(model[b].label));
  const isYtd = (y) => y === curYear && model.__ytd;

  // ---------- state ----------
  const DEF = { tab: "heatmap", from: 2010, to: 0, sel: null, bench: 1, mode: "ret", sort: "cagr", scale: "linear", view: "chart", metric: "cagr", lines: null, oy: 0, w: [1, 1, 1, 1, 1], fmode: "evidence" };
  let S = {};
  function readHash() {
    S = JSON.parse(JSON.stringify(DEF));
    try {
      const h = decodeURIComponent(location.hash.slice(1));
      if (h) Object.assign(S, JSON.parse(h));
    } catch (e) { /* ignore bad hash */ }
  }
  function writeHash() { history.replaceState(null, "", "#" + encodeURIComponent(JSON.stringify(S))); }
  function normalizeState() {
    const minY = years[0], maxY = years[years.length - 1];
    if (!S.to || S.to > maxY) S.to = maxY;
    if (S.from < minY) S.from = minY;
    if (S.from > S.to) S.from = S.to;
    const all = sectorNames();
    if (!Array.isArray(S.sel)) S.sel = all.slice();
    S.sel = S.sel.filter((n) => model[n]);
    if (!Array.isArray(S.lines)) S.lines = [BENCH, "NIFTY BANK", "NIFTY IT", "NIFTY FMCG", "NIFTY PHARMA", "NIFTY METAL"].filter((n) => model[n]);
    S.lines = S.lines.filter((n) => model[n]);
    const oyMin = outlookMinYear(), oyMax = curYear;
    if (!S.oy || S.oy < oyMin || S.oy > oyMax) S.oy = Math.min(oyMax - 1, Math.max(oyMin, oyMax - 1));
    if (!Array.isArray(S.w) || S.w.length !== SIG.length) S.w = SIG.map(() => 1);
    if (S.fmode !== "equal" && S.fmode !== "evidence") S.fmode = "evidence";
  }

  // ---------- helpers ----------
  const nz = (v) => { const t = (v * 100).toFixed(1); return t === "-0.0" ? "0.0" : t; };
  const fmtPct = (v, d = 1, sign = true) => { if (v == null || !isFinite(v)) return "–"; let t = (v * 100).toFixed(d); if (/^-0\.?0*$/.test(t)) t = t.slice(1); return (sign && +t > 0 ? "+" : "") + t + "%"; };
  const fmtPP = (v) => v == null || !isFinite(v) ? "–" : (v > 0 ? "+" : "") + (v * 100).toFixed(1) + " pp";
  const yrsInRange = () => years.filter((y) => y >= S.from && y <= S.to);
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  function mix(c1, c2, t) {
    const a = hex(c1), b = hex(c2);
    return `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(a[2] + (b[2] - a[2]) * t)})`;
  }
  function hex(c) { c = c.replace("#", ""); if (c.length === 3) c = c.split("").map((x) => x + x).join(""); return [0, 2, 4].map((i) => parseInt(c.substr(i, 2), 16)); }
  function divColor(v, cap) {
    if (v == null) return "";
    const t = Math.min(1, Math.abs(v) / cap);
    const base = dark() ? "#1a1e25" : "#ffffff";
    return mix(base, v >= 0 ? (dark() ? "#3b82f6" : "#1f6fd1") : (dark() ? "#f08a4b" : "#d9661f"), 0.12 + 0.78 * t);
  }
  const dark = () => document.documentElement.dataset.theme === "dark";
  const txtOn = (v, cap) => (Math.abs(v) / cap > 0.6 ? "#fff" : "");

  function monthsBetween(n, fromKey, toKey) { // month-end closes from fromKey..toKey inclusive
    return series[n].m.filter(([k]) => k >= fromKey && k <= toKey);
  }
  function stats(n, y0, y1) {
    const m = model[n]; const out = { n };
    const ys = []; for (let y = y0; y <= y1; y++) if (m.ret[y] != null) ys.push(y);
    out.years = ys.filter((y) => !isYtd(y)).length; out.covered = ys.length;
    out.full = ys.length === (y1 - y0 + 1);
    if (out.full && m.ye[y0 - 1] != null && m.ye[y1] != null) {
      let span = y1 - y0 + 1;
      if (isYtd(y1)) { const [yy, mo, dd] = series[n].last.split("-").map(Number); span = (y1 - y0) + ((mo - 1) * 30.4 + dd) / 365; }
      out.cagr = Math.pow(m.ye[y1] / m.ye[y0 - 1], 1 / span) - 1;
    }
    const mon = monthsBetween(n, (y0 - 1) + "-12", y1 + "-12");
    if (mon.length > 3) {
      const r = []; for (let i = 1; i < mon.length; i++) r.push(mon[i][1] / mon[i - 1][1] - 1);
      const mu = r.reduce((a, b) => a + b, 0) / r.length;
      out.vol = Math.sqrt(r.reduce((a, b) => a + (b - mu) ** 2, 0) / (r.length - 1)) * Math.sqrt(12);
      let pk = -Infinity, dd = 0; for (const [, c] of mon) { pk = Math.max(pk, c); dd = Math.min(dd, c / pk - 1); } out.mdd = dd;
    }
    const b = model[BENCH];
    let beat = 0, cnt = 0, best = null, worst = null;
    for (const y of ys) {
      const v = m.ret[y];
      if (best == null || v > m.ret[best]) best = y; if (worst == null || v < m.ret[worst]) worst = y;
      if (b && b.ret[y] != null && n !== BENCH) { cnt++; if (v > b.ret[y]) beat++; }
    }
    out.hit = cnt ? beat / cnt : null; out.best = best; out.worst = worst;
    out.last = m.ret[y1];
    return out;
  }

  // ---------- outlook model (no look-ahead: everything computed from closes up to Dec of year Y) ----------
  const SIG = [
    { key: "mom", label: "1-year momentum", fmt: fmtPct },
    { key: "rs3", label: "3-year strength vs Nifty 50", fmt: fmtPP },
    { key: "trend", label: "Trend (vs 10-month average)", fmt: fmtPct },
    { key: "rev5", label: "5-year reversal", fmt: fmtPP },
    { key: "stab", label: "Stability (low volatility)", fmt: (v) => v == null ? "–" : fmtPct(-v, 1, false) + " vol" },
  ];
  function outlookMinYear() { return Math.max(years[0] + 2, 2008); }
  function cutSeries(n, Y) { // month-end closes up to and including Dec of Y — the only data the signals see
    return series[n].m.filter(([k]) => k <= Y + "-12");
  }
  function closeAt(cut, key) { for (let i = cut.length - 1; i >= 0; i--) { if (cut[i][0] === key) return cut[i][1]; if (cut[i][0] < key) break; } return null; }
  function signalsFor(n, Y, benchCut) {
    const cut = cutSeries(n, Y);
    const c = (y) => closeAt(cut, y + "-12");
    const bc = (y) => closeAt(benchCut, y + "-12");
    const cY = c(Y); if (cY == null) return null;
    const out = { raw: {} };
    if (c(Y - 1) != null) out.raw.mom = cY / c(Y - 1) - 1;
    if (c(Y - 3) != null && bc(Y - 3) != null && bc(Y) != null) out.raw.rs3 = Math.pow(cY / c(Y - 3), 1 / 3) - Math.pow(bc(Y) / bc(Y - 3), 1 / 3);
    const last10 = cut.slice(-10); if (last10.length === 10 && last10[9][0] === Y + "-12") out.raw.trend = cY / (last10.reduce((a, b) => a + b[1], 0) / 10) - 1;
    if (c(Y - 5) != null && bc(Y - 5) != null && bc(Y) != null) out.raw.rev5 = -(Math.pow(cY / c(Y - 5), 1 / 5) - Math.pow(bc(Y) / bc(Y - 5), 1 / 5));
    const last37 = cut.slice(-37);
    if (last37.length === 37) { const r = []; for (let i = 1; i < 37; i++) r.push(last37[i][1] / last37[i - 1][1] - 1); const mu = r.reduce((a, b) => a + b, 0) / 36; out.raw.stab = -Math.sqrt(r.reduce((a, b) => a + (b - mu) ** 2, 0) / 35) * Math.sqrt(12); }
    if (out.raw.rs3 == null) return null; // need >= 3 years history
    return out;
  }
  function runOutlook(Y, names, w) {
    const benchCut = model[BENCH] ? cutSeries(BENCH, Y) : [];
    const rows = [];
    for (const n of names) { const s = signalsFor(n, Y, benchCut); if (s) rows.push({ n, ...s, z: {} }); }
    for (const { key } of SIG) {
      const vals = rows.map((r) => r.raw[key]).filter((v) => v != null);
      if (vals.length < 3) continue;
      const mu = vals.reduce((a, b) => a + b, 0) / vals.length;
      const sd = Math.sqrt(vals.reduce((a, b) => a + (b - mu) ** 2, 0) / (vals.length - 1)) || 1;
      for (const r of rows) if (r.raw[key] != null) r.z[key] = Math.max(-3, Math.min(3, (r.raw[key] - mu) / sd));
    }
    for (const r of rows) {
      let num = 0, den = 0;
      SIG.forEach(({ key }, i) => { if (r.z[key] != null && w[i] > 0) { num += w[i] * r.z[key]; den += w[i]; } });
      r.score = den ? num / den : null;
      r.contrib = {}; SIG.forEach(({ key }, i) => { r.contrib[key] = r.z[key] != null && den ? (w[i] * r.z[key]) / den : null; });
    }
    const ranked = rows.filter((r) => r.score != null).sort((a, b) => b.score - a.score);
    const k = ranked.length;
    ranked.forEach((r, i) => { r.rank = i + 1; r.bucket = i < Math.round(k / 3) ? "fav" : i >= k - Math.round(k / 3) ? "unf" : "neu"; });
    for (const r of ranked) r.actual = model[r.n].ret[Y + 1];
    return ranked;
  }
  function spearman(a, b) {
    const rk = (arr) => { const idx = arr.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]); const r = new Array(arr.length); idx.forEach(([, i], j) => (r[i] = j + 1)); return r; };
    const n = a.length; if (n < 4) return null;
    const ra = rk(a), rb = rk(b); let d2 = 0; for (let i = 0; i < n; i++) d2 += (ra[i] - rb[i]) ** 2;
    return 1 - (6 * d2) / (n * (n * n - 1));
  }
  // per-signal rank match with next-year returns, for each past year (computed once per selection)
  let icCache = { key: "", ic: {} };
  function signalICs(names) {
    const key = names.join("|") + "#" + Object.keys(series).length;
    if (icCache.key === key) return icCache.ic;
    const ic = {}; SIG.forEach(({ key: k }) => (ic[k] = {}));
    for (let Y = outlookMinYear(); Y < curYear; Y++) {
      if (isYtd(Y + 1)) continue;
      const benchCut = model[BENCH] ? cutSeries(BENCH, Y) : [];
      const rows = []; for (const n of names) { const sg = signalsFor(n, Y, benchCut); const a = model[n].ret[Y + 1]; if (sg && a != null) rows.push([sg.raw, a]); }
      for (const { key: k } of SIG) { const r = rows.filter((x) => x[0][k] != null); if (r.length >= 6) ic[k][Y] = spearman(r.map((x) => x[0][k]), r.map((x) => x[1])); }
    }
    icCache = { key, ic }; return ic;
  }
  // weights learned only from years whose next-year result was known by the end of Y (walk-forward)
  function evidenceWeights(Y, names) {
    const ic = signalICs(names);
    const w = SIG.map(({ key: k }) => { const v = Object.entries(ic[k]).filter(([y]) => +y + 1 <= Y).map(([, x]) => x); return v.length >= 3 ? Math.max(0, v.reduce((a, b) => a + b, 0) / v.length) : 0; });
    return w.some((x) => x > 0) ? w : SIG.map(() => 1);
  }
  function backtestMode(names, mode) {
    const res = [];
    for (let Y = outlookMinYear(); Y < curYear; Y++) {
      if (isYtd(Y + 1)) continue;
      const w = mode === "evidence" ? evidenceWeights(Y, names) : SIG.map(() => 1);
      const r = runOutlook(Y, names, w).filter((x) => x.actual != null);
      if (r.length < 6) continue;
      const sorted = r.map((x) => x.actual).sort((a, b) => a - b), med = sorted[Math.floor(sorted.length / 2)];
      const fav = r.filter((x) => x.bucket === "fav");
      res.push({ Y, rho: spearman(r.map((x) => x.score), r.map((x) => x.actual)), hit: fav.length ? fav.filter((x) => x.actual > med).length / fav.length : null,
        spread: r.slice(0, 3).reduce((a, x) => a + x.actual, 0) / 3 - r.slice(-3).reduce((a, x) => a + x.actual, 0) / 3 });
    }
    return res;
  }
  function backtest(names, w) {
    const res = [];
    for (let Y = outlookMinYear(); Y < curYear; Y++) {
      if (isYtd(Y + 1)) continue; // only complete next years count
      const r = runOutlook(Y, names, w).filter((x) => x.actual != null);
      if (r.length < 6) continue;
      const sc = r.map((x) => x.score), ac = r.map((x) => x.actual);
      const sorted = ac.slice().sort((a, b) => a - b), med = sorted[Math.floor(sorted.length / 2)];
      const fav = r.filter((x) => x.bucket === "fav");
      const top3 = r.slice(0, 3), bot3 = r.slice(-3);
      res.push({ Y, rho: spearman(sc, ac), hit: fav.length ? fav.filter((x) => x.actual > med).length / fav.length : null,
        spread: top3.reduce((a, x) => a + x.actual, 0) / 3 - bot3.reduce((a, x) => a + x.actual, 0) / 3, n: r.length });
    }
    return res;
  }

  // ---------- controls ----------
  function fillYearSelects() {
    const f = $("#fromYear"), t = $("#toYear");
    f.innerHTML = t.innerHTML = "";
    for (const y of years) {
      const lbl = isYtd(y) ? `${y} (YTD)` : y;
      f.add(new Option(lbl, y)); t.add(new Option(lbl, y));
    }
    f.value = S.from; t.value = S.to;
  }
  function renderSectorList() {
    const q = $("#secSearch").value.trim().toLowerCase();
    $("#secList").innerHTML = sectorNames().filter((n) => model[n].label.toLowerCase().includes(q)).map((n) =>
      `<label><input type="checkbox" value="${n}" ${S.sel.includes(n) ? "checked" : ""}> ${model[n].label}${model[n].imported ? ' <span class="muted small">(imported)</span>' : ""} <span class="muted small" style="margin-left:auto">from ${series[n].first.slice(0, 4)}</span></label>`).join("");
    const all = sectorNames().length;
    $("#secBtn").textContent = S.sel.length === all ? `All sectors (${all})` : `${S.sel.length} of ${all} sectors`;
  }
  function segInit(id, key, after) {
    const el = $(id);
    $$("button", el).forEach((b) => b.addEventListener("click", () => {
      let v = b.dataset.v; if (key === "bench") v = +v;
      S[key] = v; syncSegs(); after ? after() : render();
    }));
  }
  function syncSegs() {
    const map = { "#benchSeg": "bench", "#modeSeg": "mode", "#scaleSeg": "scale", "#viewSeg": "view" };
    for (const [id, k] of Object.entries(map)) $$("button", $(id)).forEach((b) => b.classList.toggle("on", String(S[k]) === b.dataset.v));
  }

  // ---------- render: heatmap ----------
  function visibleNames() {
    const names = S.sel.slice();
    return names;
  }
  function renderHeatmap() {
    const ys = yrsInRange();
    const names = visibleNames();
    const st = {}; for (const n of names.concat(model[BENCH] ? [BENCH] : [])) st[n] = stats(n, S.from, S.to);
    const sorters = {
      cagr: (a, b) => (st[b].cagr ?? -9) - (st[a].cagr ?? -9),
      last: (a, b) => (model[b].ret[S.to] ?? -9) - (model[a].ret[S.to] ?? -9),
      vol: (a, b) => (st[a].vol ?? 9) - (st[b].vol ?? 9),
      hit: (a, b) => (st[b].hit ?? -1) - (st[a].hit ?? -1),
      name: (a, b) => model[a].label.localeCompare(model[b].label),
    };
    names.sort(sorters[S.sort]);
    // ranks per year among visible names
    const ranks = {};
    for (const y of ys) {
      const arr = names.filter((n) => model[n].ret[y] != null).sort((a, b) => model[b].ret[y] - model[a].ret[y]);
      ranks[y] = { n: arr.length }; arr.forEach((n, i) => (ranks[y][n] = i + 1));
    }
    const cap = S.mode === "exc" ? 0.3 : 0.6;
    const legend = S.mode === "rank"
      ? `<span>Rank 1 (best)</span><span class="bar" style="background:linear-gradient(90deg,${divColor(0.6, 0.6)},${divColor(0.001, 0.6)},${divColor(-0.6, 0.6)})"></span><span>last (worst)</span>`
      : `<span>${S.mode === "exc" ? "−30 pp or worse" : "−60% or worse"}</span><span class="bar" style="background:linear-gradient(90deg,${divColor(-cap, cap)},${divColor(0, cap)},${divColor(cap, cap)})"></span><span>${S.mode === "exc" ? "+30 pp or better" : "+60% or better"}</span>`;
    $("#hmLegend").innerHTML = legend + `<span style="margin-left:14px"><span class="sw" style="background:repeating-linear-gradient(45deg,var(--na),var(--na) 3px,transparent 3px,transparent 6px);border:1px solid var(--line)"></span> no data</span>`;
    const head = `<thead><tr><th class="name">Sector</th>${ys.map((y) => `<th class="num">${y}${isYtd(y) ? `<br><span class="small" data-term="ytd" style="font-weight:500">YTD</span>` : ""}</th>`).join("")}<th class="num" data-term="cagr">CAGR</th><th class="num" data-term="hit">Hit rate</th></tr></thead>`;
    const b = model[BENCH];
    const rowHtml = (n, bench) => {
      const m = model[n];
      const cells = ys.map((y) => {
        const v = m.ret[y];
        if (v == null) return `<td class="c na" data-term="na"></td>`;
        let disp, col, val;
        const ex = b && b.ret[y] != null ? v - b.ret[y] : null;
        if (S.mode === "ret") { val = v; disp = nz(v); col = divColor(v, cap); }
        else if (S.mode === "exc") { val = bench ? 0 : ex; disp = bench ? "0.0" : ex == null ? "–" : nz(ex); col = bench ? "" : divColor(ex, cap); }
        else { const r = ranks[y][n]; const k = ranks[y].n; val = bench ? null : k > 1 ? 0.6 - (1.2 * (r - 1)) / (k - 1) : 0; disp = bench ? "–" : r; col = bench ? "" : divColor(val, 0.6); }
        const tcol = val != null && S.mode !== "rank" ? txtOn(val, cap) : val != null ? txtOn(val, 0.6) : "";
        const tip = `<b>${m.label}, ${y}${isYtd(y) ? " (to " + series[n].last + ")" : ""}</b><br>Return: ${fmtPct(v)}` +
          (b && !bench && ex != null ? `<br>vs Nifty 50: ${fmtPP(ex)}` : "") +
          (!bench && ranks[y][n] ? `<br>Rank: ${ranks[y][n]} of ${ranks[y].n}` : "") +
          `<br>Year-end close: ${m.ye[y].toLocaleString("en-IN")}` + (m.imported ? "<br><i>Imported data</i>" : "") + `<br><span style="opacity:.7">Click for sector details</span>`;
        return `<td class="c num" style="background:${col};color:${tcol}" data-html="${tip.replace(/"/g, "&quot;")}" data-n="${n}" data-y="${y}">${disp}</td>`;
      }).join("");
      const s = st[n];
      return `<tr class="${bench ? "bench" : ""}"><th class="name" data-n="${n}" data-tip="Click to open ${m.label} details">${m.label}${m.imported ? ' <span class="muted small">(imported)</span>' : ""}</th>${cells}` +
        `<td class="agg num ${s.cagr > 0 ? "pos" : s.cagr < 0 ? "neg" : ""}" data-html="${s.cagr == null ? "CAGR needs data for every year in the range. This index starts in " + series[n].first.slice(0, 4) + "." : "<b>CAGR " + S.from + "–" + S.to + "</b><br>" + fmtPct(s.cagr) + " a year"}">${s.cagr == null ? "partial" : fmtPct(s.cagr)}</td>` +
        `<td class="agg num" data-term="hit">${bench || s.hit == null ? "–" : Math.round(s.hit * 100) + "%"}</td></tr>`;
    };
    let body = "";
    if (S.bench && b) body += rowHtml(BENCH, true);
    body += names.map((n) => rowHtml(n, false)).join("");
    if (!names.length) body += `<tr><td colspan="${ys.length + 3}" style="padding:20px;text-align:center" class="muted">No sectors selected. Use the Sectors filter above.</td></tr>`;
    $("#hm").innerHTML = head + `<tbody>${body}</tbody>`;
  }

  // ---------- render: compare ----------
  const PALETTE = ["#2457c5", "#d9661f", "#2a9d8f", "#b5179e", "#6a994e", "#e9a400", "#7b2cbf", "#c1121f", "#4361ee", "#8d6e63", "#00838f", "#5c677d"];
  let growthChart, barChart, btChart, dBarChart, dRollChart;
  function yearTicks(labels) {
    const jan = labels.filter((k) => k.endsWith("-01")).length || 1;
    const room = Math.max(4, Math.floor((innerWidth < 700 ? 320 : 900) / 46));
    const step = Math.max(1, Math.ceil(jan / room));
    return { autoSkip: false, maxRotation: 0, callback: function (v, i) { const l = labels[i]; if (!l) return null; const y = +l.slice(0, 4); return l.endsWith("-01") && y % step === 0 ? String(y) : null; } };
  }
  function chartDefaults() {
    Chart.defaults.color = css("--muted"); Chart.defaults.borderColor = css("--line");
    Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
  }
  function renderLineChips() {
    const pool = (S.bench && model[BENCH] ? [BENCH] : []).concat(S.sel);
    S.lines = S.lines.filter((n) => pool.includes(n));
    $("#lineChips").innerHTML = pool.map((n) => {
      const i = S.lines.indexOf(n);
      return `<button class="chip ${i >= 0 ? "on" : ""}" data-n="${n}" style="${i >= 0 ? `background:${PALETTE[i % PALETTE.length]};border-color:${PALETTE[i % PALETTE.length]}` : ""}">${model[n].label}</button>`;
    }).join("") + `<span class="small muted" style="align-self:center">Up to 12 lines</span>`;
  }
  function renderCompare() {
    renderLineChips();
    chartDefaults();
    const startKey = (S.from - 1) + "-12", endKey = S.to + "-12";
    // union of month keys
    const keySet = new Set();
    S.lines.forEach((n) => monthsBetween(n, startKey, endKey).forEach(([k]) => keySet.add(k)));
    const labels = [...keySet].sort();
    const ds = S.lines.map((n, i) => {
      const mon = monthsBetween(n, startKey, endKey);
      const base = mon.length ? mon[0][1] : null; const baseKey = mon.length ? mon[0][0] : null;
      const mm = new Map(mon);
      return { label: model[n].label + (baseKey && baseKey !== startKey ? ` (from ${baseKey})` : ""), data: labels.map((k) => (mm.has(k) && base ? (100 * mm.get(k)) / base : null)),
        borderColor: PALETTE[i % PALETTE.length], backgroundColor: PALETTE[i % PALETTE.length], borderWidth: n === BENCH ? 3 : 1.8, borderDash: n === BENCH ? [6, 4] : [], pointRadius: 0, tension: 0.15, spanGaps: false, _n: n };
    });
    if (growthChart) growthChart.destroy();
    growthChart = new Chart($("#growthChart"), {
      type: "line", data: { labels, datasets: ds },
      options: { responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
        scales: { y: { type: S.scale === "log" ? "logarithmic" : "linear", title: { display: true, text: "Value of ₹100 (₹)" },
          ticks: S.scale === "log" ? { callback: (v) => ([10, 20, 30, 50, 75, 100, 150, 200, 300, 500, 750, 1000, 1500, 2000, 3000, 5000].includes(+v) ? "₹" + v : "") } : { callback: (v) => "₹" + v } },
          x: { ticks: yearTicks(labels), title: { display: true, text: "Month-end" } } },
        plugins: { legend: { position: "bottom", labels: { boxWidth: 14 } },
          tooltip: { callbacks: { title: (it) => it[0].label, label: (c) => c.parsed.y == null ? null : ` ${c.dataset.label}: ₹${c.parsed.y.toFixed(0)}` } } },
        onClick: (e, els) => { if (els.length) openDrawer(ds[els[0].datasetIndex]._n); } },
    });
    // scorecard
    const names = S.sel.slice();
    const all = (S.bench && model[BENCH] ? [BENCH] : []).concat(names);
    const st = all.map((n) => stats(n, S.from, S.to));
    const metric = S.metric;
    const mLabel = { cagr: "Avg yearly growth (CAGR)", vol: "Volatility (yearly)", mdd: "Max drawdown", hit: "Hit rate vs Nifty 50" }[metric];
    const sorted = st.filter((s) => s[metric] != null).sort((a, b) => metric === "vol" ? a.vol - b.vol : b[metric] - a[metric]);
    const missing = st.filter((s) => s[metric] == null).map((s) => model[s.n].label);
    if (barChart) barChart.destroy();
    $("#barWrap").style.height = Math.max(260, sorted.length * 22 + 80) + "px";
    barChart = new Chart($("#barChart"), {
      type: "bar",
      data: { labels: sorted.map((s) => model[s.n].label), datasets: [{ label: mLabel, data: sorted.map((s) => s[metric] * 100),
        backgroundColor: sorted.map((s) => s.n === BENCH ? css("--muted") : metric === "vol" || metric === "mdd" ? (dark() ? "#f08a4b" : "#d9661f") : s[metric] >= (metric === "hit" ? 0.5 : 0) ? (dark() ? "#4c95ef" : "#1f6fd1") : (dark() ? "#f08a4b" : "#d9661f")) }] },
      options: { indexAxis: "y", responsive: true, maintainAspectRatio: false,
        scales: { x: { title: { display: true, text: mLabel + " (%)" } }, y: { ticks: { autoSkip: false } } },
        plugins: { legend: { display: false }, subtitle: { display: !!missing.length, text: missing.length ? `Not shown (data does not cover the full range): ${missing.join(", ")}` : "", position: "bottom" },
          tooltip: { callbacks: { label: (c) => ` ${mLabel}: ${c.parsed.x.toFixed(1)}%` } } },
        onClick: (e, els) => { if (els.length) openDrawer(sorted[els[0].index].n); } },
    });
    // table
    const cols = [["Sector", "n", null], ["CAGR", "cagr", "cagr"], ["Volatility", "vol", "vol"], ["Max drawdown", "mdd", "mdd"], ["Hit rate", "hit", "hit"], ["Best year", "best", "best"], ["Worst year", "worst", "worst"], ["Years", "years", "years"]];
    const tk = S.tsort || "cagr", dir = S.tdir || -1;
    const val = (s, k) => k === "n" ? model[s.n].label : k === "best" ? model[s.n].ret[s.best] : k === "worst" ? model[s.n].ret[s.worst] : s[k];
    st.sort((a, b) => { const x = val(a, tk), y = val(b, tk); if (x == null) return 1; if (y == null) return -1; return typeof x === "string" ? dir * x.localeCompare(y) * -1 : dir * (y - x) * -1; });
    $("#statTable").innerHTML = `<thead><tr>${cols.map(([l, k, t]) => `<th data-k="${k}" ${t ? `data-term="${t}"` : ""}>${l}${tk === k ? (dir > 0 ? " ▲" : " ▼") : ""}</th>`).join("")}</tr></thead><tbody>` +
      st.map((s) => `<tr data-n="${s.n}"><td>${model[s.n].label}</td><td class="num ${s.cagr > 0 ? "pos" : "neg"}">${s.cagr == null ? "partial" : fmtPct(s.cagr)}</td><td class="num">${fmtPct(s.vol, 1, false)}</td><td class="num neg">${fmtPct(s.mdd, 1, false)}</td><td class="num">${s.n === BENCH || s.hit == null ? "–" : Math.round(s.hit * 100) + "%"}</td>` +
        `<td class="num">${s.best ? fmtPct(model[s.n].ret[s.best]) + ` <span class="muted small">${s.best}</span>` : "–"}</td><td class="num">${s.worst ? fmtPct(model[s.n].ret[s.worst]) + ` <span class="muted small">${s.worst}</span>` : "–"}</td><td class="num">${s.years}</td></tr>`).join("") + "</tbody>";
    $("#barWrap").classList.toggle("hidden", S.view !== "chart");
    $("#metricCtrl").classList.toggle("hidden", S.view !== "chart");
    $("#statWrap").classList.toggle("hidden", S.view !== "table");
  }

  // ---------- render: outlook ----------
  function renderWeights() {
    $("#weights").innerHTML = SIG.map((s, i) => `<div class="w"><span data-term="${s.key}">${s.label} <i class="tip" data-term="${s.key}">i</i></span><input type="range" min="0" max="3" step="0.5" value="${S.w[i]}" data-i="${i}"><span class="small muted">Weight: <b>${S.w[i]}</b></span></div>`).join("");
    const eq = S.w.every((x) => x === S.w[0]) && S.w[0] > 0;
    $("#wWarn").textContent = eq ? "Using equal weights (default)." : S.w.every((x) => x === 0) ? "All weights are 0, so nothing can be ranked." : "Custom weights: the backtest below now includes hindsight.";
  }
  function renderOutlook() {
    const r = $("#olYear"); r.min = outlookMinYear(); r.max = curYear; r.value = S.oy;
    const Y = S.oy; $("#olYearLbl").textContent = Y; $("#olNextLbl").textContent = Y + 1 + (Y + 1 > curYear ? " (future)" : isYtd(Y + 1) ? " (year in progress)" : "");
    $("#olNote").textContent = Y === curYear && model.__ytd ? `${Y} is not finished, so the latest close (${lastDate}) stands in for the December close.` : "";
    $("#olPrev").disabled = Y <= +r.min; $("#olNext").disabled = Y >= +r.max;
    renderWeights();
    const names = S.sel.slice();
    const rows = runOutlook(Y, names, S.w);
    const skipped = names.filter((n) => !rows.find((x) => x.n === n)).map((n) => model[n].label);
    const maxAbs = Math.max(0.5, ...rows.map((x) => Math.abs(x.score)));
    const badge = (b) => b === "fav" ? `<span class="badge b-fav">Favourable</span>` : b === "unf" ? `<span class="badge b-unf">Unfavourable</span>` : `<span class="badge b-neu">Neutral</span>`;
    $("#olTable").innerHTML = `<thead><tr><th>#</th><th>Sector</th><th data-term="outlook">Outlook</th><th data-term="score">Score</th>${SIG.map((s) => `<th data-term="${s.key}">${s.label.replace(" (vs 10-month average)", "")}</th>`).join("")}<th data-term="actual">Actual ${Y + 1}</th><th data-term="actual">Next-yr rank</th></tr></thead><tbody>` +
      (rows.length ? rows.map((x) => {
        const actualRanked = rows.filter((z) => z.actual != null).sort((a, b) => b.actual - a.actual);
        const ar = actualRanked.findIndex((z) => z.n === x.n) + 1;
        return `<tr data-n="${x.n}"><td>${x.rank}</td><td>${model[x.n].label}</td><td>${badge(x.bucket)}</td>` +
          `<td class="num"><span class="sbar" style="width:${(Math.abs(x.score) / maxAbs) * 50}px;background:${x.score >= 0 ? "var(--pos)" : "var(--neg)"}"></span> ${x.score.toFixed(2)}</td>` +
          SIG.map((s) => `<td class="num" data-html="<b>${s.label}</b><br>Value: ${s.fmt(x.raw[s.key])}<br>z-score: ${x.z[s.key] == null ? "not available" : x.z[s.key].toFixed(2)}">${s.fmt(x.raw[s.key])}</td>`).join("") +
          `<td class="num ${x.actual > 0 ? "pos" : x.actual < 0 ? "neg" : ""}">${x.actual == null ? '<span class="muted">not yet known</span>' : fmtPct(x.actual) + (isYtd(Y + 1) ? ' <span class="small muted" data-term="ytd">YTD</span>' : "")}</td><td class="num">${x.actual == null ? "–" : ar + " of " + actualRanked.length}</td></tr>`;
      }).join("") : `<tr><td colspan="10" class="muted" style="padding:16px">No sector has enough history (3 years) at the end of ${Y}, or all weights are 0.</td></tr>`) + "</tbody>" +
      (skipped.length ? `<caption style="caption-side:bottom;text-align:left;padding-top:8px" class="small muted">Not ranked (less than 3 years of data by Dec ${Y}): ${skipped.join(", ")}</caption>` : "");
    // backtest
    const bt = backtest(names, S.w);
    const avg = (k) => { const v = bt.map((x) => x[k]).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    const pos = bt.filter((x) => x.rho > 0).length;
    $("#btKpis").innerHTML = bt.length ? [
      ["spearman", "Avg rank match", avg("rho") == null ? "–" : avg("rho").toFixed(2), `0 = random, +1 = perfect`],
      ["spearman", "Years with positive match", `${pos} of ${bt.length}`, `${bt[0].Y + 1}–${bt[bt.length - 1].Y + 1}`],
      ["tophit", "Top-third hit rate", avg("hit") == null ? "–" : Math.round(avg("hit") * 100) + "%", "Random ≈ 50%"],
      ["spread", "Avg top-3 minus bottom-3", fmtPP(avg("spread")), "Next-year return gap"],
    ].map(([t, k, v, s]) => `<div class="kpi" data-term="${t}"><div class="k">${k} <i class="tip" data-term="${t}">i</i></div><div class="v num">${v}</div><div class="s">${s}</div></div>`).join("")
      : `<div class="muted">Not enough history to backtest with the current sector selection.</div>`;
    chartDefaults();
    if (btChart) btChart.destroy();
    btChart = new Chart($("#btChart"), {
      type: "bar",
      data: { labels: bt.map((x) => `${x.Y}→${x.Y + 1}`), datasets: [{ label: "Rank match (Spearman)", data: bt.map((x) => x.rho),
        backgroundColor: bt.map((x) => (x.Y === Y ? css("--ink") : x.rho >= 0 ? (dark() ? "#4c95ef" : "#1f6fd1") : (dark() ? "#f08a4b" : "#d9661f"))) }] },
      options: { responsive: true, maintainAspectRatio: false, scales: { y: { min: -1, max: 1, title: { display: true, text: "Rank match (−1 to +1)" } }, x: { title: { display: true, text: "Ranking made at end of year → year tested" } } },
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => { const x = bt[c.dataIndex]; return [` Rank match: ${x.rho.toFixed(2)}`, ` Top-third hit rate: ${x.hit == null ? "–" : Math.round(x.hit * 100) + "%"}`, ` Top-3 minus bottom-3: ${fmtPP(x.spread)}`, ` Sectors ranked: ${x.n}`]; } } } },
        onClick: (e, els) => { if (els.length) { S.oy = bt[els[0].index].Y; render(); } } },
    });
  }

  // ---------- render: future ----------
  function futureWeights(names) { return S.fmode === "evidence" ? evidenceWeights(curYear, names) : SIG.map(() => 1); }
  function reasons(r) {
    const Y = curYear, out = [];
    const txt = {
      mom: (v) => v >= 0 ? `Up ${fmtPct(v, 1, false)} in ${Y}${isYtd(Y) ? " so far" : ""}` : `Down ${fmtPct(-v, 1, false)} in ${Y}${isYtd(Y) ? " so far" : ""}`,
      rs3: (v) => v >= 0 ? `Beat the Nifty 50 by ${(v * 100).toFixed(1)} pp a year over 3 years` : `Trailed the Nifty 50 by ${(-v * 100).toFixed(1)} pp a year over 3 years`,
      trend: (v) => v >= 0 ? `Price ${fmtPct(v, 1, false)} above its 10-month average` : `Price ${fmtPct(-v, 1, false)} below its 10-month average`,
      rev5: (v) => v < 0 ? `Big 5-year winner (beat Nifty 50 by ${(-v * 100).toFixed(1)} pp a year), may cool off` : `Lagged the Nifty 50 over 5 years, room to catch up`,
      stab: (v, z) => z >= 0 ? `Calmer than most sectors (${fmtPct(-v, 0, false)} volatility)` : `Bumpier than most sectors (${fmtPct(-v, 0, false)} volatility)`,
    };
    Object.entries(r.contrib).filter(([, c]) => c != null && Math.abs(c) > 0.02).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3)
      .forEach(([k, c]) => { let t = txt[k](r.raw[k], r.z[k]); const rawGood = k === "stab" ? r.z[k] >= 0 : r.raw[k] >= 0;
        if (c > 0 && !rawGood) t += ", still better than most sectors"; if (c < 0 && rawGood) t += ", but less than most sectors"; out.push({ good: c > 0, t }); });
    return out;
  }
  function renderFuture() {
    const Y = curYear, NY = Y + 1, names = S.sel.slice();
    $$(".fYear").forEach((e) => (e.textContent = NY));
    $("#fAsOf").textContent = isYtd(Y) ? `Uses prices up to the latest close, ${lastDate}.` : `Uses prices up to 31 December ${Y}.`;
    $$("button", $("#fmodeSeg")).forEach((b) => b.classList.toggle("on", b.dataset.v === S.fmode));
    const w = futureWeights(names);
    const rows = runOutlook(Y, names, w);
    const bt = backtestMode(names, S.fmode);
    const avg = (k) => { const v = bt.map((x) => x[k]).filter((x) => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
    const rho = avg("rho"), hit = avg("hit");
    const conf = rho == null ? "–" : rho < 0.1 ? "Low" : rho < 0.25 ? "Moderate" : "Higher";
    const wsum = w.reduce((a, b) => a + b, 0) || 1;
    $("#fKpis").innerHTML = [
      ["conf", "Confidence", conf, rho == null ? "" : rho < 0.1 ? "Past rankings were close to random" : "Past rankings helped somewhat"],
      ["spearman", "Past rank match", rho == null ? "–" : rho.toFixed(2), `Average over ${bt.length} years (0 = random)`],
      ["tophit", "Favourable picks that beat the median", hit == null ? "–" : Math.round(hit * 100) + "%", "Random ≈ 50%"],
      ["fmode", "Signals used", SIG.filter((_, i) => w[i] > 0).length + " of " + SIG.length, SIG.map((sg, i) => w[i] > 0 ? `${sg.label.split(" (")[0]} ${Math.round((w[i] / wsum) * 100)}%` : "").filter(Boolean).join(", ")],
    ].map(([t, k, v, sub]) => `<div class="kpi" data-term="${t}"><div class="k">${k} <i class="tip" data-term="${t}">i</i></div><div class="v">${v}</div><div class="s">${sub}</div></div>`).join("");
    const lead3 = names.filter((n) => model[n].ret[Y] != null).sort((a, b) => model[b].ret[Y] - model[a].ret[Y]).slice(0, 3);
    const col = (b, title, cls) => {
      const list = rows.filter((r) => r.bucket === b);
      return `<div class="fcol"><h3><span class="badge ${cls}">${title}</span> <span class="muted small">${list.length} sectors</span></h3>` +
        list.map((r) => `<div class="fcard" data-n="${r.n}" tabindex="0"><div class="row"><b>${model[r.n].label}</b><span class="spacer"></span><span class="small muted" data-term="score">score ${r.score.toFixed(2)}</span></div>` +
          `<div class="small muted">#${r.rank} of ${rows.length} · ${Y}${isYtd(Y) ? " YTD" : ""}: <span class="${model[r.n].ret[Y] >= 0 ? "pos" : "neg"}">${fmtPct(model[r.n].ret[Y])}</span></div>` +
          (lead3.includes(r.n) ? `<div class="small" style="margin-top:6px;color:var(--warn-ink);background:var(--warn-bg);padding:4px 6px;border-radius:6px" data-term="repeat">Top-3 sector of ${Y}. Past top-3 sectors often fell back the next year (see below).</div>` : "") +
          `<ul>${reasons(r).map((x) => `<li class="${x.good ? "pos" : "neg"}"><span>${x.good ? "▲" : "▼"}</span> <span style="color:var(--ink)">${x.t}</span></li>`).join("")}</ul></div>`).join("") + `</div>`;
    };
    $("#fCols").innerHTML = rows.length ? col("fav", "Relatively favourable", "b-fav") + col("neu", "Neutral", "b-neu") + col("unf", "Relatively unfavourable", "b-unf") : `<p class="muted">No sectors selected.</p>`;
    const skipped = names.filter((n) => !rows.find((x) => x.n === n)).map((n) => model[n].label);
    $("#fSkipped").textContent = skipped.length ? `Not ranked (less than 3 years of data): ${skipped.join(", ")}.` : "";
    // signal track record
    const ic = signalICs(names);
    const maxA = 0.3;
    $("#fTrack").innerHTML = SIG.map(({ key, label }, i) => {
      const v = Object.values(ic[key]); const m = v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; const pos = v.filter((x) => x > 0).length;
      const wpct = Math.round((w[i] / wsum) * 100);
      return `<div class="trk" data-html="<b>${label}</b><br>Average rank match: ${m == null ? "–" : m.toFixed(2)}<br>Helped in ${pos} of ${v.length} years<br>Weight now: ${wpct}%"><span data-term="${key}">${label}</span>` +
        `<div class="trk-bar"><div class="mid"></div><div class="fill" style="${m >= 0 ? "left:50%" : `right:50%`};width:${Math.min(50, (Math.abs(m || 0) / maxA) * 50)}%;background:${m >= 0 ? "var(--pos)" : "var(--neg)"}"></div></div>` +
        `<span class="num small">${m == null ? "–" : (m > 0 ? "+" : "") + m.toFixed(2)}</span><span class="num small muted">${pos}/${v.length} yrs</span><span class="num small">${S.fmode === "evidence" ? wpct + "%" : "equal"}</span></div>`;
    }).join("");
    // winners repeat?
    const hist = [];
    for (let y = Math.max(years[0], S.from); y < Y; y++) {
      if (isYtd(y + 1)) continue;
      const have = names.filter((n) => model[n].ret[y] != null && model[n].ret[y + 1] != null);
      if (have.length < 6) continue;
      const now = have.slice().sort((a, b) => model[b].ret[y] - model[a].ret[y]);
      const nxt = have.slice().sort((a, b) => model[b].ret[y + 1] - model[a].ret[y + 1]);
      hist.push({ y, k: have.length, top: now.slice(0, 3).map((n) => ({ n, r: model[n].ret[y], nr: model[n].ret[y + 1], rank: nxt.indexOf(n) + 1 })) });
    }
    let stay = 0, drop = 0, tot = 0;
    hist.forEach((h) => h.top.forEach((t) => { tot++; if (t.rank <= Math.round(h.k / 3)) stay++; if (t.rank > h.k - Math.round(h.k / 3)) drop++; }));
    const leaders = names.filter((n) => model[n].ret[Y] != null).sort((a, b) => model[b].ret[Y] - model[a].ret[Y]).slice(0, 3).map((n) => model[n].label);
    $("#fRepeatSum").innerHTML = tot ? `Across ${hist.length} years, a year's top-3 sectors stayed in the <b>top third</b> the next year <b>${Math.round((stay / tot) * 100)}%</b> of the time and fell to the <b>bottom third ${Math.round((drop / tot) * 100)}%</b> of the time (about 33% each would be pure chance). ${leaders.length ? `This year's leaders are ${leaders.join(", ")}.` : ""}` : "Not enough history.";
    $("#fRepeat").innerHTML = `<thead><tr><th>Year</th><th>Top 3 that year</th><th>Their rank the next year</th></tr></thead><tbody>` +
      hist.slice().reverse().map((h) => `<tr><td>${h.y} → ${h.y + 1}</td><td style="text-align:left">${h.top.map((t) => `${model[t.n].label} <span class="pos small">${fmtPct(t.r, 0)}</span>`).join(", ")}</td><td style="text-align:left">${h.top.map((t) => `<span class="${t.rank <= Math.round(h.k / 3) ? "pos" : t.rank > h.k - Math.round(h.k / 3) ? "neg" : ""}" data-html="<b>${model[t.n].label}, ${h.y + 1}</b><br>Return ${fmtPct(t.nr)}<br>Rank ${t.rank} of ${h.k}">${t.rank}/${h.k}</span>`).join(" · ")}</td></tr>`).join("") + "</tbody>";
  }

  // ---------- render: data tab ----------
  function renderData() {
    $("#srcLine").innerHTML = `Source: <a href="${D.sourceUrl}" target="_blank" rel="noopener">${D.source}</a>. Downloaded ${D.fetched}. Latest close in the data: ${lastDate}.`;
    const all = (model[BENCH] ? [BENCH] : []).concat(sectorNames());
    $("#covTable").innerHTML = `<thead><tr><th>Index</th><th data-term="first">First data</th><th>Last data</th><th data-term="years">Complete years with returns</th><th>Origin</th></tr></thead><tbody>` +
      all.map((n) => { const m = model[n]; const ys = Object.keys(m.ret).map(Number).filter((y) => !isYtd(y)); return `<tr data-n="${n}"><td>${m.label}</td><td class="num">${series[n].first}</td><td class="num">${series[n].last}</td><td class="num">${ys.length ? ys[0] + "–" + ys[ys.length - 1] + " (" + ys.length + ")" : "none"}</td><td>${m.imported ? "Imported by you" : "niftyindices.com"}</td></tr>`; }).join("") + "</tbody>";
  }

  // ---------- drawer ----------
  let drawerN = null;
  function openDrawer(n, y) {
    if (!model[n]) return;
    drawerN = n; const m = model[n];
    const st = stats(n, S.from, S.to);
    const ys = yrsInRange();
    const fut = S.tab === "future"; const OY = fut ? curYear : S.oy; const pool = S.sel.includes(n) ? S.sel : S.sel.concat([n]);
    const ol = n === BENCH ? null : runOutlook(OY, pool, fut ? futureWeights(pool) : S.w).find((x) => x.n === n);
    const list = (model[BENCH] ? [BENCH] : []).concat(S.sel);
    const idx = list.indexOf(n);
    $("#drawer").innerHTML = `
      <div class="row"><button class="iconbtn" id="dPrev" ${idx <= 0 ? "disabled" : ""}>◀ Prev</button><button class="iconbtn" id="dNext" ${idx < 0 || idx >= list.length - 1 ? "disabled" : ""}>Next ▶</button><div class="spacer"></div><button class="iconbtn" id="dClose">Close ✕</button></div>
      <h2 style="margin-top:12px">${m.label}${m.imported ? ' <span class="muted small">(imported)</span>' : ""}</h2>
      <p class="small muted">Data ${series[n].first} to ${series[n].last}. Showing ${S.from}–${S.to}${y ? `, you clicked ${y}: ${fmtPct(m.ret[y])}` : ""}.</p>
      <div class="kpis">
        <div class="kpi"><div class="k">${T("cagr", "CAGR")} <i class="tip" data-term="cagr">i</i></div><div class="v num">${st.cagr == null ? "partial" : fmtPct(st.cagr)}</div></div>
        <div class="kpi"><div class="k">${T("vol", "Volatility")} <i class="tip" data-term="vol">i</i></div><div class="v num">${fmtPct(st.vol, 1, false)}</div></div>
        <div class="kpi"><div class="k">${T("mdd", "Max drawdown")} <i class="tip" data-term="mdd">i</i></div><div class="v num">${fmtPct(st.mdd, 1, false)}</div></div>
        <div class="kpi"><div class="k">${T("hit", "Hit rate")} <i class="tip" data-term="hit">i</i></div><div class="v num">${n === BENCH || st.hit == null ? "–" : Math.round(st.hit * 100) + "%"}</div></div>
      </div>
      <h3 style="font-size:14px;margin:10px 0 4px">Calendar-year returns ${n !== BENCH ? "vs Nifty 50" : ""}</h3>
      <div class="chart-box sm"><canvas id="dBar"></canvas></div>
      <h3 style="font-size:14px;margin:14px 0 4px">${T("cagr", "Rolling 3-year CAGR")} <i class="tip" data-tip="<b>Rolling 3-year CAGR</b><br>At each month-end, the average yearly growth over the previous 36 months. Shows whether the sector has been in a strong or weak phase.">i</i></h3>
      <div class="chart-box sm"><canvas id="dRoll"></canvas></div>
      <h3 style="font-size:14px;margin:14px 0 4px">Outlook simulation at end of ${OY} <i class="tip" data-term="outlook">i</i></h3>
      ${n === BENCH ? `<p class="small muted">The Nifty 50 is the yardstick, so it is not ranked.</p>` : !ol ? `<p class="small muted">Not ranked for ${OY}: needs at least 3 years of data by December ${OY}${(!fut && S.w.every((x) => x === 0)) ? ", and at least one weight above 0" : ""}.</p>` :
        `<p class="small">Rank <b>${ol.rank}</b> · ${ol.bucket === "fav" ? "Relatively favourable" : ol.bucket === "unf" ? "Relatively unfavourable" : "Neutral"} · score ${ol.score.toFixed(2)}${ol.actual != null ? ` · actual ${OY + 1}: <b class="${ol.actual >= 0 ? "pos" : "neg"}">${fmtPct(ol.actual)}</b>${isYtd(OY + 1) ? " (YTD)" : ""}` : ""}</p>
        <table class="t"><thead><tr><th>Signal</th><th>Value</th><th data-term="z">z-score</th><th>Effect on score</th></tr></thead><tbody>${SIG.map((s) => `<tr><td data-term="${s.key}">${s.label}</td><td class="num">${s.fmt(ol.raw[s.key])}</td><td class="num">${ol.z[s.key] == null ? "–" : ol.z[s.key].toFixed(2)}</td><td class="num ${ol.contrib[s.key] > 0 ? "pos" : ol.contrib[s.key] < 0 ? "neg" : ""}">${ol.contrib[s.key] == null ? "not used" : (ol.contrib[s.key] > 0 ? "+" : "") + ol.contrib[s.key].toFixed(2)}</td></tr>`).join("")}</tbody></table>
        <p class="small">${explain(ol)}</p>`}
      <p class="small muted" style="margin-top:14px">Historical simulation, not investment advice.</p>`;
    $("#drawer").classList.add("open"); $("#scrim").classList.add("show");
    $("#dClose").onclick = closeDrawer;
    $("#dPrev").onclick = () => openDrawer(list[idx - 1]);
    $("#dNext").onclick = () => openDrawer(list[idx + 1]);
    chartDefaults();
    if (dBarChart) dBarChart.destroy();
    const b = model[BENCH];
    const dsets = [{ label: m.label, data: ys.map((yy) => m.ret[yy] == null ? null : m.ret[yy] * 100), backgroundColor: ys.map((yy) => (m.ret[yy] ?? 0) >= 0 ? (dark() ? "#4c95ef" : "#1f6fd1") : (dark() ? "#f08a4b" : "#d9661f")) }];
    if (b && n !== BENCH) dsets.push({ label: "Nifty 50", data: ys.map((yy) => b.ret[yy] == null ? null : b.ret[yy] * 100), backgroundColor: css("--muted") + "99" });
    dBarChart = new Chart($("#dBar"), { type: "bar", data: { labels: ys.map((yy) => yy + (isYtd(yy) ? " YTD" : "")), datasets: dsets },
      options: { responsive: true, maintainAspectRatio: false, scales: { y: { title: { display: true, text: "Return (%)" } } }, plugins: { legend: { position: "bottom", labels: { boxWidth: 12 } }, tooltip: { callbacks: { label: (c) => c.parsed.y == null ? " no data" : ` ${c.dataset.label}: ${c.parsed.y.toFixed(1)}%` } } } } });
    if (dRollChart) dRollChart.destroy();
    const roll = (nn) => { const mon = series[nn].m; const out = new Map(); for (let i = 36; i < mon.length; i++) { const k = mon[i][0]; if (k >= (S.from) + "-01" && k <= S.to + "-12") out.set(k, (Math.pow(mon[i][1] / mon[i - 36][1], 1 / 3) - 1) * 100); } return out; };
    const r1 = roll(n), r2 = b && n !== BENCH ? roll(BENCH) : new Map();
    const lbl = [...new Set([...r1.keys(), ...r2.keys()])].sort();
    const rs = [{ label: m.label, data: lbl.map((k) => r1.get(k) ?? null), borderColor: dark() ? "#4c95ef" : "#1f6fd1", pointRadius: 0, borderWidth: 2 }];
    if (r2.size) rs.push({ label: "Nifty 50", data: lbl.map((k) => r2.get(k) ?? null), borderColor: css("--muted"), borderDash: [5, 4], pointRadius: 0, borderWidth: 1.5 });
    dRollChart = new Chart($("#dRoll"), { type: "line", data: { labels: lbl, datasets: rs },
      options: { responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false }, scales: { y: { title: { display: true, text: "3-yr CAGR (%)" } }, x: { ticks: yearTicks(lbl) } },
        plugins: { legend: { position: "bottom", labels: { boxWidth: 12 } }, tooltip: { callbacks: { label: (c) => c.parsed.y == null ? null : ` ${c.dataset.label}: ${c.parsed.y.toFixed(1)}%` } } } } });
  }
  function explain(ol) {
    const parts = [];
    const names = { mom: "its return during the year", rs3: "its 3-year performance versus the Nifty 50", trend: "its price versus its 10-month average", rev5: "its 5-year performance versus the Nifty 50 (reversal signal)" };
    const c = Object.entries(ol.contrib).filter(([, v]) => v != null).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    if (!c.length) return "";
    const [k1, v1] = c[0];
    parts.push(`The biggest influence is ${names[k1]}, which ${v1 >= 0 ? "pushes the score up" : "pulls the score down"}.`);
    if (c[1]) parts.push(`Next is ${names[c[1][0]]} (${c[1][1] >= 0 ? "positive" : "negative"}).`);
    return "Why: " + parts.join(" ");
  }
  function closeDrawer() { $("#drawer").classList.remove("open"); $("#scrim").classList.remove("show"); drawerN = null; }

  // ---------- CSV import / export ----------
  function parseCSV(text) {
    const lines = text.replace(/\r/g, "").split("\n").filter((l) => l.trim());
    if (!lines.length) throw new Error("The file is empty.");
    const head = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const iD = head.indexOf("date"), iI = head.indexOf("index"), iC = head.indexOf("close");
    if (iD < 0 || iI < 0 || iC < 0) throw new Error("Header must be Date,Index,Close.");
    const by = {}; let bad = 0;
    for (const l of lines.slice(1)) {
      const p = l.split(","); const d = (p[iD] || "").trim(), n = (p[iI] || "").trim().toUpperCase(), c = parseFloat((p[iC] || "").replace(/[^0-9.\-]/g, ""));
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !n || !isFinite(c) || c <= 0) { bad++; continue; }
      (by[n] = by[n] || []).push([d, c]);
    }
    const out = {};
    for (const [n, rows] of Object.entries(by)) {
      rows.sort((a, b) => (a[0] < b[0] ? -1 : 1));
      const months = new Map(); rows.forEach(([d, c]) => months.set(d.slice(0, 7), c));
      out[n] = { first: rows[0][0], last: rows[rows.length - 1][0], m: [...months.entries()], imported: true };
    }
    return { out, bad };
  }
  $("#csvFile").addEventListener("change", (e) => {
    const f = e.target.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const { out, bad } = parseCSV(rd.result);
        const names = Object.keys(out); if (!names.length) throw new Error("No valid rows found.");
        const prev = JSON.parse(sessionStorage.getItem("nsd_import") || "{}");
        Object.assign(prev, out); sessionStorage.setItem("nsd_import", JSON.stringify(prev));
        loadSeries(); names.forEach((n) => { if (!S.sel.includes(n) && n !== BENCH) S.sel.push(n); });
        normalizeState(); fillYearSelects();
        $("#importMsg").innerHTML = `<span class="pos">Imported ${names.length} series: ${names.map(prettify).join(", ")}.</span>${bad ? ` Skipped ${bad} invalid rows.` : ""}`;
        render();
      } catch (err) { $("#importMsg").innerHTML = `<span class="neg">Import failed: ${err.message}</span>`; }
      e.target.value = "";
    };
    rd.readAsText(f);
  });
  $("#resetData").addEventListener("click", () => {
    sessionStorage.removeItem("nsd_import"); loadSeries(); normalizeState(); fillYearSelects();
    $("#importMsg").textContent = "Imported data removed. Showing official data only."; render();
  });
  $("#exportBtn").addEventListener("click", () => {
    const ys = yrsInRange(); const all = (model[BENCH] ? [BENCH] : []).concat(S.sel);
    let csv = "Index," + ys.map((y) => y + (isYtd(y) ? " YTD" : "")).join(",") + "\n";
    for (const n of all) csv += `"${model[n].label}",` + ys.map((y) => model[n].ret[y] == null ? "" : (model[n].ret[y] * 100).toFixed(2)).join(",") + "\n";
    csv += `\n"Annual price return in %. Source: ${D.source}. Downloaded ${D.fetched}."\n`;
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = `nifty_sector_returns_${S.from}_${S.to}.csv`; a.click();
  });

  // ---------- wiring ----------
  function render() {
    normalizeState();
    $$("nav.tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === S.tab));
    ["heatmap", "compare", "future", "outlook", "data"].forEach((t) => $("#tab-" + t).classList.toggle("hidden", t !== S.tab));
    $("#fromYear").value = S.from; $("#toYear").value = S.to; $("#sortSel").value = S.sort; $("#metricSel").value = S.metric;
    syncSegs(); renderSectorList();
    if (S.tab === "heatmap") renderHeatmap();
    if (S.tab === "compare") renderCompare();
    if (S.tab === "outlook") renderOutlook();
    if (S.tab === "data") renderData();
    if (S.tab === "future") renderFuture();
    if (drawerN) openDrawer(drawerN);
    writeHash();
  }
  function init() {
    if (!D || !D.series) { $("#dataBanner").classList.remove("hidden"); $("#dataBanner").textContent = "No data file found (data/data.js). Run scripts/fetch_data.py or import a CSV in Data & method."; return; }
    const th = localStorage.getItem("nsd_theme"); if (th) document.documentElement.dataset.theme = th;
    $("#themeBtn").textContent = dark() ? "Light mode" : "Dark mode";
    loadSeries(); readHash(); normalizeState(); fillYearSelects();
    $$("nav.tabs button").forEach((b) => b.addEventListener("click", () => { S.tab = b.dataset.tab; render(); }));
    $("#fromYear").addEventListener("change", (e) => { S.from = +e.target.value; if (S.from > S.to) S.to = S.from; render(); });
    $("#toYear").addEventListener("change", (e) => { S.to = +e.target.value; if (S.to < S.from) S.from = S.to; render(); });
    $("#secBtn").addEventListener("click", (e) => { e.stopPropagation(); $("#secPop").classList.toggle("open"); });
    document.addEventListener("click", (e) => { if (!e.target.closest("#secPop")) $("#secPop").classList.remove("open"); });
    $("#secSearch").addEventListener("input", renderSectorList);
    $("#secList").addEventListener("change", (e) => { const n = e.target.value; if (e.target.checked) { if (!S.sel.includes(n)) S.sel.push(n); } else S.sel = S.sel.filter((x) => x !== n); render(); });
    $$("#secPanel [data-preset]").forEach((b) => b.addEventListener("click", () => {
      const p = b.dataset.preset; S.sel = p === "all" ? sectorNames() : p === "none" ? [] : sectorNames().filter((n) => series[n].first <= "2005-12-31"); render();
    }));
    segInit("#benchSeg", "bench"); segInit("#modeSeg", "mode"); segInit("#scaleSeg", "scale"); segInit("#viewSeg", "view");
    $("#sortSel").addEventListener("change", (e) => { S.sort = e.target.value; render(); });
    $("#metricSel").addEventListener("change", (e) => { S.metric = e.target.value; render(); });
    $("#hm").addEventListener("click", (e) => { const td = e.target.closest("[data-n]"); if (td) openDrawer(td.dataset.n, td.dataset.y ? +td.dataset.y : undefined); });
    $("#lineChips").addEventListener("click", (e) => { const c = e.target.closest("[data-n]"); if (!c) return; const n = c.dataset.n; const i = S.lines.indexOf(n); if (i >= 0) S.lines.splice(i, 1); else if (S.lines.length < 12) S.lines.push(n); render(); });
    $("#statTable").addEventListener("click", (e) => { const th = e.target.closest("th[data-k]"); if (th) { const k = th.dataset.k; S.tdir = S.tsort === k ? -(S.tdir || -1) : (k === "n" || k === "vol" ? 1 : -1); S.tsort = k; render(); return; } const tr = e.target.closest("tr[data-n]"); if (tr) openDrawer(tr.dataset.n); });
    $("#fCols").addEventListener("click", (e) => { const c = e.target.closest("[data-n]"); if (c) openDrawer(c.dataset.n); });
    $("#fCols").addEventListener("keydown", (e) => { const c = e.target.closest("[data-n]"); if (c && e.key === "Enter") openDrawer(c.dataset.n); });
    $$("button", $("#fmodeSeg")).forEach((b) => b.addEventListener("click", () => { S.fmode = b.dataset.v; render(); }));
    $("#olTable").addEventListener("click", (e) => { const tr = e.target.closest("tr[data-n]"); if (tr) openDrawer(tr.dataset.n); });
    $("#covTable").addEventListener("click", (e) => { const tr = e.target.closest("tr[data-n]"); if (tr) openDrawer(tr.dataset.n); });
    $("#olYear").addEventListener("input", (e) => { S.oy = +e.target.value; render(); });
    $("#olPrev").addEventListener("click", () => { S.oy--; render(); });
    $("#olNext").addEventListener("click", () => { S.oy++; render(); });
    $("#weights").addEventListener("input", (e) => { const i = e.target.dataset.i; if (i == null) return; S.w[+i] = +e.target.value; render(); });
    $("#wReset").addEventListener("click", () => { S.w = SIG.map(() => 1); render(); });
    $("#scrim").addEventListener("click", closeDrawer);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeDrawer(); $("#secPop").classList.remove("open"); hideTip(); } });
    $("#resetBtn").addEventListener("click", () => { const tab = S.tab; S = JSON.parse(JSON.stringify(DEF)); S.tab = tab; closeDrawer(); render(); });
    $("#themeBtn").addEventListener("click", () => { document.documentElement.dataset.theme = dark() ? "" : "dark"; localStorage.setItem("nsd_theme", document.documentElement.dataset.theme); $("#themeBtn").textContent = dark() ? "Light mode" : "Dark mode"; render(); });
    $$(".fYear").forEach((e) => (e.textContent = curYear + 1));
    $("#subtitle").textContent = `Calendar-year price returns of ${sectorNames().length} Nifty sectoral indices, data to ${lastDate}`;
    render();
  }
  init();
})();

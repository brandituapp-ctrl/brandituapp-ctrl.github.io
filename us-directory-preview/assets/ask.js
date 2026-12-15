/* Brand It Upp homepage script.
   - Ask box: live suggestions while typing (trade + city searches, business pages, trades),
     then the top 5 from recommendations.json, sortable. Runs in the browser only.
   - Hero: rotating background photos with dots and a pause button (no autoplay with reduced motion).
   - Carousels with trade filter tabs, reveal-on-scroll.
   No network calls except loading the same-folder JSON file. No AI APIs, no trackers, no cookies.
   All page text from data is written with textContent, never as HTML. */
(function () {
  "use strict";

  var TRADES = [
    { name: "Roofing", ask: "Roofer", words: ["roof", "roofs", "roofer", "roofers", "roofing"] },
    { name: "Plumbing", ask: "Plumber", words: ["plumber", "plumbers", "plumbing", "water heater", "drain"] },
    { name: "HVAC", ask: "HVAC company", words: ["hvac", "ac", "a/c", "air conditioning", "heating", "furnace", "heat pump", "hvac company"] },
    { name: "Electrical", ask: "Electrician", words: ["electrician", "electricians", "electrical", "electric"] },
    { name: "Remodeling", ask: "Remodeler", words: ["remodel", "remodeler", "remodelers", "remodeling", "renovation", "contractor", "general contractor"] },
    { name: "Kitchen & bath", ask: "Kitchen remodeler", words: ["kitchen", "kitchens", "bath", "bathroom", "bathrooms", "cabinet", "cabinets",
      "kitchen remodel", "kitchen remodeler", "kitchen remodelers", "kitchen remodeling", "bathroom remodel", "bathroom remodeler", "bathroom remodeling", "bath remodeler"] },
    { name: "Flooring", ask: "Flooring company", words: ["floor", "floors", "flooring", "tile", "hardwood", "carpet", "flooring company"] },
    { name: "Painting", ask: "House painter", words: ["painter", "painters", "painting", "house painter"] },
    { name: "Landscaping", ask: "Landscaper", words: ["landscaper", "landscapers", "landscaping", "lawn", "yard", "irrigation"] },
    { name: "Fences & decks", ask: "Fence company", words: ["fence", "fences", "fencing", "deck", "decks", "patio", "fence company"] },
    { name: "Garage doors", ask: "Garage door company", words: ["garage door", "garage doors", "garage", "garage door company"] },
    { name: "Handyman", ask: "Handyman", words: ["handyman", "handymen", "repairs"] }
  ];

  /* Recognised cities beyond the dataset, so "no answers yet" can name the city. */
  var CITIES = [
    ["New York","NY"],["Los Angeles","CA"],["Chicago","IL"],["Houston","TX"],["Phoenix","AZ"],["Philadelphia","PA"],
    ["San Antonio","TX"],["San Diego","CA"],["Dallas","TX"],["Austin","TX"],["Jacksonville","FL"],["Fort Worth","TX"],
    ["San Jose","CA"],["Columbus","OH"],["Charlotte","NC"],["Indianapolis","IN"],["San Francisco","CA"],["Seattle","WA"],
    ["Denver","CO"],["Oklahoma City","OK"],["Nashville","TN"],["Washington","DC"],["El Paso","TX"],["Las Vegas","NV"],
    ["Boston","MA"],["Detroit","MI"],["Portland","OR"],["Louisville","KY"],["Memphis","TN"],["Baltimore","MD"],
    ["Milwaukee","WI"],["Albuquerque","NM"],["Tucson","AZ"],["Fresno","CA"],["Sacramento","CA"],["Mesa","AZ"],
    ["Kansas City","MO"],["Atlanta","GA"],["Omaha","NE"],["Colorado Springs","CO"],["Raleigh","NC"],["Miami","FL"],
    ["Minneapolis","MN"],["Tulsa","OK"],["Tampa","FL"],["Orlando","FL"],["New Orleans","LA"],["Cleveland","OH"],
    ["Pittsburgh","PA"],["Cincinnati","OH"],["St. Louis","MO"],["Salt Lake City","UT"],["Boise","ID"],["Richmond","VA"],
    ["Birmingham","AL"],["Little Rock","AR"],["Des Moines","IA"],["Spokane","WA"],["Charleston","SC"],["Greenville","SC"],
    ["Knoxville","TN"],["Buffalo","NY"]
  ];
  var STOP = { best: 1, top: 1, in: 1, near: 1, around: 1, the: 1, a: 1, an: 1, for: 1, who: 1, is: 1, my: 1, me: 1,
    company: 1, companies: 1, good: 1, local: 1, find: 1, recommended: 1, of: 1, to: 1 };

  var POINTS = { 1: 100, 2: 80, 3: 60, 4: 40 }; /* 5th or lower = 20, not named = 0 */
  var TOP = 5;
  var data = null, loadError = false, lastQ = "", sortMode = "score";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (id) { return document.getElementById(id); };
  var form = $("ask-form"), input = $("ask-input"), panel = $("answer"), sug = $("ask-sug"), hint = $("ask-hint");
  var HINT0 = hint ? hint.textContent : "";

  function norm(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9/&.\s-]/g, " ").replace(/\s+/g, " ").trim(); }
  function esc(w) { return w.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&"); }
  function hasWord(hay, w) { return new RegExp("(^|[^a-z])" + esc(w) + "([^a-z]|$)").test(hay); }

  function tradeObj(name) { for (var i = 0; i < TRADES.length; i++) if (TRADES[i].name === name) return TRADES[i]; return null; }
  function findTrade(q) {
    var best = null, bestLen = 0;
    TRADES.forEach(function (t) {
      var n = norm(t.name);
      if (hasWord(q, n) && n.length > bestLen) { best = t.name; bestLen = n.length; }
      t.words.forEach(function (w) { if (hasWord(q, w) && w.length > bestLen) { best = t.name; bestLen = w.length; } });
    });
    return best;
  }

  function cityList() {
    var seen = {}, out = [];
    function add(c, s) { var k = norm(c) + "|" + s; if (!seen[k]) { seen[k] = 1; out.push([c, s]); } }
    if (data) data.rows.forEach(function (r) { add(r.city, r.state); });
    CITIES.forEach(function (c) { add(c[0], c[1]); });
    return out.sort(function (a, b) { return b[0].length - a[0].length; });
  }

  function findCity(q) {
    var list = cityList();
    for (var i = 0; i < list.length; i++) {
      if (hasWord(q, norm(list[i][0]))) return { city: list[i][0], state: list[i][1] };
    }
    var m = q.match(/\b(?:in|near|around)\s+([a-z .'-]{2,40})$/);
    if (m) {
      var raw = m[1].replace(/\b[a-z]{2}$/, "").trim();
      if (raw) return { city: raw.replace(/\b\w/g, function (c) { return c.toUpperCase(); }), state: "" };
    }
    return null;
  }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function ordinal(n) { var s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  function isEx(r) { return r.example !== false; }
  function safeRel(p, re) { return typeof p === "string" && re.test(p) ? p : null; }
  function place(r) { return r.city + (r.state ? ", " + r.state : ""); }

  function scoreOf(r) {
    if (typeof r.overall_score === "number") return r.overall_score;
    var eng = data.engines || [], sum = 0;
    if (!eng.length) return null;
    eng.forEach(function (e) { var k = r.ranks ? r.ranks[e.id] : null; sum += k ? (POINTS[k] || 20) : 0; });
    return Math.round(sum / eng.length);
  }
  function namedOf(r) { var n = 0; (data.engines || []).forEach(function (e) { if (r.ranks && r.ranks[e.id]) n++; }); return n; }

  function initials(name) {
    var w = String(name).split(/\s+/).filter(function (x) { return x && x.toLowerCase() !== "example"; });
    return ((w[0] || "?").charAt(0) + (w[1] ? w[1].charAt(0) : "")).toUpperCase();
  }

  function countUp(node, to) {
    if (reduce || typeof to !== "number") { node.textContent = to == null ? "—" : String(to); return; }
    var t0 = null, dur = 800;
    node.textContent = "0";
    function step(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      node.textContent = String(Math.round(to * e));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- result cards ---------- */
  function card(r, rank, i, animate) {
    var c = el("article", "rc" + (animate ? " in" : ""));
    c.style.setProperty("--i", i);
    c.appendChild(el("span", "pos" + (rank === 0 ? " p1" : ""), String(rank + 1)));
    c.firstChild.setAttribute("aria-label", "AI rank " + (rank + 1));

    var photo = safeRel(r.photo, /^assets\/photos\/[a-z0-9._-]+\.(jpe?g|png|webp)$/i);
    var av;
    if (photo) { av = el("img", "avatar"); av.src = photo; av.alt = ""; av.width = 64; av.height = 64; }
    else { av = el("div", "avatar av" + (rank % 5), initials(r.business)); av.setAttribute("aria-hidden", "true"); }
    c.appendChild(av);

    var main = el("div", "rc-main");
    var nm = el("h3", "rc-name");
    var slug = safeRel(r.slug, /^[a-z0-9-]+$/);
    var a = el(slug ? "a" : "span", null, r.business);
    if (slug) a.href = "biz/" + slug + "/";
    nm.appendChild(a);
    if (isEx(r)) nm.appendChild(el("span", "tag-ex", "Example"));
    main.appendChild(nm);
    main.appendChild(el("p", "rc-where", r.trade + " · " + place(r)));
    var st = el("div", "stars");
    if (typeof r.gbp_stars === "number") {
      var g = el("span", "g", "G"); g.setAttribute("aria-hidden", "true"); st.appendChild(g);
      var s = el("span", "st"); s.style.setProperty("--p", Math.max(0, Math.min(100, r.gbp_stars / 5 * 100)) + "%"); s.setAttribute("aria-hidden", "true");
      st.appendChild(s);
      var b = el("b", null, r.gbp_stars.toFixed(1)); b.setAttribute("aria-hidden", "true"); st.appendChild(b);
      var cnt = el("span", null, typeof r.gbp_review_count === "number" ? "(" + r.gbp_review_count.toLocaleString("en-US") + " Google reviews)" : "Google rating");
      cnt.setAttribute("aria-hidden", "true"); st.appendChild(cnt);
      st.setAttribute("role", "img");
      st.setAttribute("aria-label", "Google rating " + r.gbp_stars.toFixed(1) + " out of 5" + (typeof r.gbp_review_count === "number" ? ", " + r.gbp_review_count + " reviews" : "") + (isEx(r) ? ", Example" : ""));
    } else {
      st.appendChild(el("span", null, "Google rating not recorded yet"));
    }
    main.appendChild(st);
    c.appendChild(main);

    var ranks = el("div", "ranks"), named = 0, rankSum = 0;
    ranks.setAttribute("role", "list"); ranks.setAttribute("aria-label", "Rank by engine");
    (data.engines || []).forEach(function (e) {
      var k = r.ranks ? r.ranks[e.id] : null;
      var box = el("div", "rk" + (k ? (k === 1 ? " top" : "") : " off"));
      box.setAttribute("role", "listitem");
      var logo = safeRel(e.logo, /^assets\/logos\/[a-z0-9-]+\.svg$/);
      if (logo) { var im = el("img"); im.src = logo; im.alt = ""; im.width = 22; im.height = 22; box.appendChild(im); }
      box.appendChild(el("span", null, e.name));
      box.appendChild(el("b", null, k ? ordinal(k) : "—"));
      box.setAttribute("aria-label", e.name + (k ? ": ranked " + ordinal(k) : ": not named"));
      if (k) { named++; rankSum += k; }
      ranks.appendChild(box);
    });
    c.appendChild(ranks);

    var sc = scoreOf(r);
    var score = el("div", "score");
    var num = el("div", "num"), nb = el("b");
    num.appendChild(nb); num.appendChild(el("span", null, "AI score"));
    score.appendChild(num);
    score.appendChild(el("p", "meta", "Named by " + named + " of " + (data.engines || []).length + (named ? " · avg rank " + (rankSum / named).toFixed(1) : "")));
    c.appendChild(score);
    if (animate) countUp(nb, sc); else nb.textContent = sc == null ? "—" : String(sc);

    c.appendChild(el("p", "rc-note" + (isEx(r) ? "" : " real"), isEx(r)
      ? "Example: placeholder name, rating and ranks to show the format. Not a real business."
      : "Recorded " + r.date_recorded + (r.question ? " · Asked: “" + r.question + "”" : "")));
    return c;
  }

  function byScore(a, b) {
    if (isEx(a) !== isEx(b)) return isEx(a) ? 1 : -1;
    var d = (scoreOf(b) || 0) - (scoreOf(a) || 0);
    return d || String(a.business).localeCompare(String(b.business));
  }
  function sorter(mode) {
    if (mode === "stars") return function (a, b) {
      var sa = typeof a.gbp_stars === "number" ? a.gbp_stars : -1, sb = typeof b.gbp_stars === "number" ? b.gbp_stars : -1;
      return (sb - sa) || ((b.gbp_review_count || 0) - (a.gbp_review_count || 0)) || byScore(a, b);
    };
    if (mode === "engines") return function (a, b) { return (namedOf(b) - namedOf(a)) || byScore(a, b); };
    return byScore;
  }

  function match(q) {
    var qn = norm(q), trade = findTrade(qn), city = findCity(qn);
    var rows = (trade || city) ? data.rows.filter(function (r) {
      return (!trade || r.trade === trade) && (!city || norm(r.city) === norm(city.city));
    }) : [];
    return { trade: trade, city: city, rows: rows };
  }

  function render(q, animate) {
    var title = $("answer-title"), sum = $("answer-sum"), out = $("results"), exTag = $("answer-ex"), sortBox = $("sort");
    panel.hidden = false;
    lastQ = q;
    $("answer-q").textContent = q ? "You asked: “" + q + "”" : "";
    out.textContent = "";
    exTag.hidden = true;
    sortBox.hidden = true;
    title.textContent = "Answer";

    if (loadError || !data) { sum.textContent = "The answer list could not be loaded right now. Please refresh the page and try again."; return; }
    var m = match(q), trade = m.trade, city = m.city, rows = m.rows;
    if (!trade && !city) { sum.textContent = "Tell us the trade and the city, for example “best roofer in Dallas”."; return; }
    var label = (trade || "Pros") + (city ? " in " + city.city + (city.state ? ", " + city.state : "") : "");

    if (!rows.length) {
      title.textContent = label;
      sum.textContent = "No recorded answers yet for " + label + ".";
      var others = trade ? data.rows.filter(function (r) { return r.trade === trade; }) : [];
      var seen = {}, names = [];
      others.forEach(function (r) { var n = place(r); if (!seen[n]) { seen[n] = 1; names.push([r.city, n]); } });
      var box = el("div", "empty");
      box.appendChild(el("b", null, "We haven’t asked the engines about this one yet."));
      box.appendChild(document.createTextNode(" New trades and cities are added as answers are recorded."));
      if (names.length) {
        box.appendChild(el("br"));
        box.appendChild(document.createTextNode("Answers we have for " + trade + ": "));
        names.forEach(function (n, i) {
          var b = el("button", "linkbtn", n[1]); b.type = "button"; b.setAttribute("data-q", trade + " in " + n[0]);
          box.appendChild(b);
          box.appendChild(document.createTextNode(i < names.length - 1 ? ", " : "."));
        });
      }
      out.appendChild(box);
      return;
    }

    var top = rows.slice().sort(byScore).slice(0, TOP);
    var rankOf = new Map(); top.forEach(function (r, i) { rankOf.set(r, i); });
    var shown = top.slice().sort(sorter(sortMode));
    var exampleOnly = shown.every(isEx);
    title.textContent = "Top " + shown.length + " for " + label;
    exTag.hidden = !exampleOnly;
    sortBox.hidden = shown.length < 2;
    sum.textContent = exampleOnly
      ? "These are Example results that show the format. No real answers are recorded for this search yet."
      : "Ranked by AI score across " + (data.engines || []).length + " engines. Tap a business for its full page.";
    shown.forEach(function (r, i) { out.appendChild(card(r, rankOf.get(r), i, animate !== false)); });
  }

  function setUrl(q) {
    if (!window.history || !history.replaceState) return;
    var u = new URL(window.location.href); u.searchParams.set("q", q); u.hash = "answer";
    history.replaceState(null, "", u.toString());
  }

  function run(q, push) {
    input.value = q;
    closeSug();
    render(q, true);
    if (push) setUrl(q);
    panel.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    $("answer-title").focus({ preventScroll: true });
  }

  /* sort control */
  $("sort").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-sort]"); if (!b) return;
    sortMode = b.getAttribute("data-sort");
    Array.prototype.forEach.call(this.querySelectorAll("button"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    if (lastQ) render(lastQ, true);
  });

  /* ---------- live suggestions (ARIA combobox) ---------- */
  var items = [], active = -1, liveTimer = null;

  function tokens(qn) { return qn.split(" ").filter(function (t) { return t && !STOP[t]; }); }
  function hit(hay, toks) {
    var words = hay.split(" ");
    return toks.every(function (t) { return words.some(function (w) { return w.indexOf(t) === 0; }) || (t.length > 3 && hay.indexOf(t) >= 0); });
  }

  function buildSuggestions(q) {
    var qn = norm(q), toks = tokens(qn), out = [];
    if (!data) return out;
    var combos = {}, order = [];
    data.rows.forEach(function (r) {
      var k = r.trade + "|" + r.city;
      if (!combos[k]) { combos[k] = { trade: r.trade, city: r.city, state: r.state, n: 0, ex: true }; order.push(k); }
      combos[k].n++; if (!isEx(r)) combos[k].ex = false;
    });
    var cmb = [], biz = [], trd = [];
    order.forEach(function (k) {
      var c = combos[k], t = tradeObj(c.trade);
      var hay = norm(c.trade + " " + (t ? t.words.join(" ") : "") + " " + c.city + " " + (c.state || ""));
      if (!toks.length || hit(hay, toks)) {
        var askWord = t ? t.ask : c.trade;
        cmb.push({ kind: "q", label: c.trade + " in " + c.city + (c.state ? ", " + c.state : ""), meta: c.n + (c.ex ? " Example" : "") + " businesses",
          q: askWord + " in " + c.city, key: "Top 5" });
      }
    });
    if (toks.length) {
      data.rows.slice().sort(byScore).forEach(function (r) {
        if (!safeRel(r.slug, /^[a-z0-9-]+$/)) return;
        if (hit(norm(r.business), toks))
          biz.push({ kind: "biz", label: r.business, meta: r.trade + " · " + r.city + (isEx(r) ? " · Example" : ""), href: "biz/" + r.slug + "/", key: "Page" });
      });
      var hasCity = !!findCity(qn);
      TRADES.forEach(function (t) {
        if (hit(norm(t.name + " " + t.words.join(" ")), toks.slice(0, 1)) && !hasCity && !cmb.some(function (c) { return c.label.indexOf(t.name + " in") === 0; }))
          trd.push({ kind: "trade", label: t.name + " in…", meta: "Add your city", fill: t.ask + " in ", key: "Trade" });
      });
    }
    out = out.concat(cmb.slice(0, toks.length ? 4 : 5), biz.slice(0, 3), trd.slice(0, 2));
    return out.map(function (x) { x.toks = toks; return x; });
  }

  function highlight(node, text, toks) {
    var parts = String(text).split(/(\s+)/);
    parts.forEach(function (p) {
      var pn = p.toLowerCase(), t = null;
      toks.forEach(function (k) { if (pn.indexOf(k) === 0 && (!t || k.length > t.length)) t = k; });
      if (t && /\S/.test(p)) { node.appendChild(el("mark", null, p.slice(0, t.length))); node.appendChild(document.createTextNode(p.slice(t.length))); }
      else node.appendChild(document.createTextNode(p));
    });
  }

  function openSug(list) {
    items = list; active = -1;
    sug.textContent = "";
    input.removeAttribute("aria-activedescendant");
    if (!list.length) { closeSug(); return; }
    list.forEach(function (it, i) {
      var li = el("li");
      li.id = "sug-" + i;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", "false");
      li.appendChild(el("span", "k", it.key));
      var t = el("span", "t"); highlight(t, it.label, it.toks); li.appendChild(t);
      li.appendChild(el("span", "m", it.meta));
      li.addEventListener("mousedown", function (e) { e.preventDefault(); });
      li.addEventListener("click", function () { choose(i); });
      sug.appendChild(li);
    });
    sug.hidden = false;
    input.setAttribute("aria-expanded", "true");
  }
  function closeSug() {
    sug.hidden = true; items = []; active = -1;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
  }
  function move(d) {
    if (!items.length) return;
    active = (active + d + items.length) % items.length;
    Array.prototype.forEach.call(sug.children, function (li, i) { li.setAttribute("aria-selected", i === active ? "true" : "false"); });
    var cur = $("sug-" + active);
    input.setAttribute("aria-activedescendant", cur.id);
    cur.scrollIntoView({ block: "nearest" });
  }
  function choose(i) {
    var it = items[i]; if (!it) return;
    if (it.kind === "q") run(it.q, true);
    else if (it.kind === "biz") { closeSug(); window.location.href = it.href; }
    else { input.value = it.fill; input.focus(); update(); }
  }

  function setHint(q) {
    if (!hint) return;
    hint.textContent = "";
    if (!q.trim() || !data) { hint.textContent = HINT0; return; }
    var m = match(q);
    if (m.rows.length) {
      var ex = m.rows.every(isEx);
      var label = (m.trade || "Pros") + (m.city ? " in " + m.city.city : "");
      hint.appendChild(el("b", null, m.rows.length + (ex ? " Example" : "") + " businesses"));
      hint.appendChild(document.createTextNode(" match " + label + ". Press Enter for the top 5."));
    } else if (items.length && items[0].kind === "q") {
      hint.textContent = "Press the down arrow to pick “" + items[0].label + "”, or keep typing.";
    } else if (m.trade && m.city) {
      hint.textContent = "No recorded answers yet for " + m.trade + " in " + m.city.city + ". Press Enter to check.";
    } else if (m.trade) {
      hint.textContent = "Add a city to see the top 5 for " + m.trade + ".";
    } else if (m.city) {
      hint.textContent = "Add a trade, for example roofer or plumber.";
    } else {
      hint.textContent = items.length ? "Pick a suggestion or keep typing." : "Try a trade and a city, for example plumber in Phoenix.";
    }
  }

  function update() {
    var q = input.value;
    if (document.activeElement === input) openSug(buildSuggestions(q));
    setHint(q);
    /* Live filter: if results are already showing, refresh them as the question changes. */
    clearTimeout(liveTimer);
    if (!panel.hidden && q.trim()) {
      liveTimer = setTimeout(function () {
        var m = match(q);
        if (m.rows.length) { render(q, false); setUrl(q); }
      }, 350);
    }
  }

  input.addEventListener("input", update);
  input.addEventListener("focus", function () { if (data) openSug(buildSuggestions(input.value)); });
  input.addEventListener("blur", function () { setTimeout(closeSug, 120); });
  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); if (sug.hidden) openSug(buildSuggestions(input.value)); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Enter" && active >= 0 && !sug.hidden) { e.preventDefault(); choose(active); }
    else if (e.key === "Escape") { if (!sug.hidden) { e.preventDefault(); closeSug(); } }
  });

  form.addEventListener("submit", function (e) { e.preventDefault(); var q = input.value.trim(); if (q) run(q, true); else input.focus(); });
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-q]");
    if (t) { e.preventDefault(); run(t.getAttribute("data-q"), true); return; }
    var tr = e.target.closest("button[data-trade]");
    if (tr && tr.classList.contains("tile")) {
      e.preventDefault();
      input.value = tr.getAttribute("data-trade") + " in ";
      $("ask").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      input.focus({ preventScroll: true });
      update();
    }
  });

  /* ---------- hero slideshow ---------- */
  (function () {
    var slides = Array.prototype.slice.call(document.querySelectorAll(".slides .slide"));
    var credits = Array.prototype.slice.call(document.querySelectorAll(".credits .credit"));
    var dots = $("hero-dots"), btn = $("hero-pause");
    if (slides.length < 2 || !dots || !btn) return;
    var cur = 0, timer = null, paused = reduce, DELAY = 6500;
    var dotBtns = slides.map(function (s, i) {
      var b = el("button"); b.type = "button";
      b.setAttribute("aria-label", "Show photo " + (i + 1) + " of " + slides.length);
      b.addEventListener("click", function () { show(i); restart(); });
      dots.appendChild(b); return b;
    });
    function show(i) {
      cur = (i + slides.length) % slides.length;
      slides.forEach(function (s, j) { s.classList.toggle("is-on", j === cur); });
      credits.forEach(function (c, j) { c.classList.toggle("is-on", j === cur); });
      dotBtns.forEach(function (b, j) { b.setAttribute("aria-current", j === cur ? "true" : "false"); });
    }
    function restart() { clearInterval(timer); timer = null; if (!paused && !document.hidden) timer = setInterval(function () { show(cur + 1); }, DELAY); }
    function label() { btn.textContent = paused ? "Play photos" : "Pause photos"; btn.setAttribute("aria-pressed", paused ? "true" : "false"); }
    btn.addEventListener("click", function () { paused = !paused; label(); restart(); });
    document.addEventListener("visibilitychange", restart);
    show(0); label(); restart();
  })();

  /* ---------- carousels and filter tabs ---------- */
  function initCarousel(box) {
    var track = box.querySelector(".track"), prev = box.querySelector(".prev"), next = box.querySelector(".next");
    if (!track) return function () {};
    function state() {
      var max = track.scrollWidth - track.clientWidth;
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= max - 2;
    }
    box.addEventListener("click", function (e) {
      var b = e.target.closest(".car-btn"); if (!b) return;
      track.scrollBy({ left: Number(b.getAttribute("data-dir")) * track.clientWidth * 0.85, behavior: reduce ? "auto" : "smooth" });
    });
    track.addEventListener("scroll", function () { window.requestAnimationFrame(state); }, { passive: true });
    window.addEventListener("resize", state);
    state();
    return state;
  }
  var picksState = null;
  Array.prototype.forEach.call(document.querySelectorAll("[data-carousel]"), function (box) {
    var s = initCarousel(box); if (box.querySelector(".picks")) picksState = s;
  });
  var ftabs = document.querySelector(".ftabs");
  if (ftabs) ftabs.addEventListener("click", function (e) {
    var b = e.target.closest(".ftab"); if (!b) return;
    var f = b.getAttribute("data-filter");
    Array.prototype.forEach.call(ftabs.querySelectorAll(".ftab"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    var track = document.querySelector(".track.picks"), i = 0;
    Array.prototype.forEach.call(track.querySelectorAll(".pick"), function (li) {
      var on = !f || li.getAttribute("data-trade") === f;
      li.hidden = !on;
      if (on && !reduce) { li.style.animation = "none"; void li.offsetWidth; li.style.animation = "rise .45s var(--ease) both " + (i++ * 60) + "ms"; }
    });
    track.scrollLeft = 0;
    if (picksState) picksState();
  });

  /* ---------- reveal on scroll ---------- */
  var rev = document.querySelectorAll(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    Array.prototype.forEach.call(rev, function (n) { n.classList.add("seen"); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("seen"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    Array.prototype.forEach.call(rev, function (n) { io.observe(n); });
  }

  /* ---------- data ---------- */
  fetch("recommendations.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (j) { data = j; if (!Array.isArray(data.rows)) data.rows = []; if (!Array.isArray(data.engines)) data.engines = []; })
    .catch(function () { loadError = true; })
    .then(function () {
      var q = new URLSearchParams(window.location.search).get("q");
      if (q) run(q, false);
      else if (document.activeElement === input) update();
    });
})();

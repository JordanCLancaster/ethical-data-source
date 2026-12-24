// Ethical Data Source - small client script: reading-font menu and consent gating.
(function () {
  var root = document.documentElement;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var f = get("eds-font");
  if (f === "lx" || f === "od") root.classList.add("lx");
  var btns = document.querySelectorAll("button[data-font]");
  function mark() { var on = root.classList.contains("lx"); btns.forEach(function (b) { b.setAttribute("aria-pressed", (b.getAttribute("data-font") === "lx") === on ? "true" : "false"); }); }
  btns.forEach(function (b) {
    b.addEventListener("click", function () {
      var lx = b.getAttribute("data-font") === "lx";
      root.classList.toggle("lx", lx); set("eds-font", lx ? "lx" : "std"); mark();
      var d = b.closest("details"); if (d) d.open = false;
    });
  });
  mark();
  // Consent: box 2 stays disabled until the end of the statement has been reached
  // (by scrolling, or by keyboard focus on the end marker).
  var box = document.getElementById("consent_ok");
  var end = document.getElementById("consent-end");
  var hint = document.getElementById("consent-hint");
  if (box && end) {
    var ageBox = document.getElementById("age_ok");
    box.disabled = true; if (ageBox) ageBox.disabled = true;
    var unlock = function () {
      box.disabled = false; if (ageBox) ageBox.disabled = false;
      if (hint) hint.textContent = box.checked && (!ageBox || ageBox.checked)
        ? "You've reached the end. Review your choices before sending."
        : "You've reached the end. You can tick the box now.";
    };
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { unlock(); io.disconnect(); } });
      }, { root: document.getElementById("consent-box"), threshold: 1 });
      io.observe(end);
    } else { unlock(); }
    end.addEventListener("focus", unlock);
    // A disabled box is skipped by browser validation, so block sending until both are ticked.
    var form = box.form, age = document.getElementById("age_ok");
    if (form) form.addEventListener("submit", function (ev) {
      if (box.disabled || !box.checked || (age && (age.disabled || !age.checked))) {
        ev.preventDefault();
        if (hint) hint.textContent = box.disabled ? "Please read to the end of the statement, then tick both boxes." : "Please tick both boxes before sending.";
        (box.disabled ? document.getElementById("consent-box") : (age && !age.checked ? age : box)).focus();
      }
    });
  }
})();
// Installable app: register the service worker (pages stay live; only the shell is cached).
if ("serviceWorker" in navigator) { window.addEventListener("load", function () { navigator.serviceWorker.register("/sw.js").catch(function () {}); }); }
// Topic questions: one at a time, tap to answer and move on (decided 19 Dec). Without JS the whole form shows.
(function () {
  var form = document.getElementById("qform"); if (!form) return;
  document.documentElement.classList.add("js");
  var all = [].slice.call(form.querySelectorAll(".qstep"));
  var prog = form.querySelector(".qprog"), nav = form.querySelector(".qnav"), back = form.querySelector(".qback");
  var msIn = form.querySelector("input[name=ms]"), started = 0, cur = 0, mode = "";
  var shortBtn = form.querySelector(".qshort"), shortIn = form.querySelector("input[name=short]"), quit = -1; // quit: the question they stopped at
  function given(s) { var t = s.querySelector("textarea"); return !!s.querySelector("input[type=radio]:checked") || !!(t && t.value.trim()); }
  function live() { return all.filter(function (s) { var o = s.getAttribute("data-only"); return !o || o === mode; }); }
  function show(i) {
    var steps = live(); cur = Math.max(0, Math.min(i, steps.length - 1));
    all.forEach(function (s) {
      var on = s === steps[cur]; s.classList.toggle("on", on);
      var skip = steps.indexOf(s) < 0 || (quit >= 0 && s !== steps[steps.length - 1] && !given(s)); // answers for skipped steps are left out entirely
      [].forEach.call(s.querySelectorAll("input,textarea,button"), function (el) { if (skip) { if (!el.disabled) { el.disabled = true; el.setAttribute("data-skipd", "1"); } } else if (el.getAttribute("data-skipd")) { el.disabled = false; el.removeAttribute("data-skipd"); } });
    });
    prog.hidden = false; nav.hidden = cur === 0;
    if (shortBtn) shortBtn.hidden = quit >= 0 || cur < 2 || cur >= steps.length - 1;
    if (quit >= 0) { prog.textContent = "Last step"; } else prog.innerHTML = "Question " + (cur + 1) + " of " + steps.length + '<span class="qbar"><i style="width:' + Math.round(100 * (cur + 1) / steps.length) + '%"></i></span>';
    var lg = steps[cur].querySelector("legend"); if (lg && cur > 0) { lg.tabIndex = -1; lg.focus({ preventScroll: true }); }
    var top = form.getBoundingClientRect().top + window.scrollY - 90; if (window.scrollY > top) window.scrollTo({ top: top });
  }
  form.addEventListener("change", function (ev) {
    var el = ev.target; if (!el || el.type !== "radio") return;
    if (!started) started = Date.now();
    if (el.name === "mode") {
      if (el.value === "curious") { location.href = location.pathname + "?view=teaser"; return; }
      mode = el.value;
    }
    if (el.value === "other") { var box = el.parentNode.querySelector("input[type=text]"); if (box) box.focus(); showNext(el); return; }
    setTimeout(function () { show(cur + 1); }, 250);
  });
  form.addEventListener("click", function (ev) { if (ev.target.closest && ev.target.closest(".qnext")) show(cur + 1); });
  // "Something else": typing picks the option, and a Next button appears (no auto-advance while typing).
  function showNext(el) { var st = el.closest(".qstep"); if (st && !st.querySelector(".qnext")) { var b = document.createElement("button"); b.type = "button"; b.className = "btn out qnext"; b.textContent = "Next"; b.style.marginTop = "6px"; st.appendChild(b); } }
  form.addEventListener("input", function (ev) { var el = ev.target; if (el && el.type === "text" && el.name && el.name.indexOf("ao_") === 0) { var r = el.parentNode.querySelector("input[type=radio]"); if (r && !r.checked) { r.checked = true; if (!started) started = Date.now(); } showNext(r); } });
  back.addEventListener("click", function () { var to = cur - 1; if (quit >= 0) { to = quit; quit = -1; if (shortIn) shortIn.value = ""; } show(to); });
  // "Finish early": straight to the last step with whatever they've answered. Back returns to the question they left.
  if (shortBtn) shortBtn.addEventListener("click", function () { quit = cur; shortIn.value = "1"; show(live().length - 1); });
  form.addEventListener("submit", function () { if (started) msIn.value = String(Date.now() - started); });
  show(0);
  // Answers given to Ed in the side chat: put them in, then open the last step. Nothing is sent until the
  // visitor reads the consent, ticks the boxes and presses the button themselves.
  var pre = null; try { pre = JSON.parse(sessionStorage.getItem("ed-prefill") || "null"); } catch (e) {}
  if (pre && pre.topic && form.getAttribute("action") === "/t/" + pre.topic && pre.answers) {
    try { sessionStorage.removeItem("ed-prefill"); } catch (e) {}
    Object.keys(pre.answers).forEach(function (name) {
      if (name.indexOf("ao_") === 0) { var tx = form.querySelector('input[type=text][name="' + name + '"]'); if (tx) tx.value = String(pre.answers[name]).slice(0, 80); return; }
      var el = form.querySelector('input[type=radio][name="' + name + '"][value="' + String(pre.answers[name]).replace(/"/g, "") + '"]');
      if (el) el.checked = true;
    });
    mode = pre.answers.mode || ""; started = Date.now() - (Number(pre.ms) || 0);
    var t0In = form.querySelector("input[name=t0]"); if (t0In && Number(pre.t0) > 0 && Number(pre.t0) < Number(t0In.value)) t0In.value = String(pre.t0); // time spent answering in Ed counts
    var steps = live(); show(steps.length - 1);
    var note = document.createElement("p"); note.className = "warn";
    note.textContent = "Your answers from Ed are filled in. Press Back to check or change any of them, then read the statement, tick the boxes and press the button to send.";
    steps[steps.length - 1].insertBefore(note, steps[steps.length - 1].firstChild.nextSibling);
  }
})();

// Ask Ed uses a desktop side panel and a mobile bottom sheet.
// The conversation lives only in this tab (sessionStorage); the server doesn't save it.
(function () {
  if (!window.fetch || !document.body) return;
  var skin = document.createElement("link"); skin.rel = "stylesheet"; skin.href = "/ask-ed-panel.css"; document.head.appendChild(skin);
  var path = location.pathname, tm = path.match(/^\/t\/(.+)$/), topic = tm ? decodeURIComponent(tm[1]) : "";
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
  var hist = []; try { hist = JSON.parse(ss("ed-chat") || "[]") || []; } catch (e) { hist = []; }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  var fab = el("button", "edfab"); fab.type = "button"; fab.setAttribute("aria-haspopup", "dialog"); fab.setAttribute("aria-controls", "edpanel"); fab.setAttribute("aria-expanded", "false");
  fab.innerHTML = '<img src="/brand/ed.svg" alt=""><span class="edlbl">Ask Ed</span>'; fab.setAttribute("aria-label", "Ask Ed, the site's helper");
  var panel = el("aside", "edpanel"); panel.id = "edpanel"; panel.hidden = true; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Ask Ed"); panel.setAttribute("aria-modal", "false");
  panel.innerHTML = '<div class="edhead"><img src="/brand/ed.svg" alt=""><div><strong tabindex="-1">Ask Ed</strong><small>Topic search and reporting help</small></div><button type="button" class="edx" aria-label="Close">&times;</button></div>' +
    '<div class="edlog" aria-live="polite"></div><div class="edchips"></div>' +
    '<form class="edform"><label for="edin">Your message<textarea id="edin" rows="1" maxlength="600" placeholder="Ask Ed a question…"></textarea></label><button class="btn" type="submit">Send</button></form>' +
    '<p class="ednote">Ed is an AI on our own servers. It isn\'t a vet, doctor or lawyer, and can get things wrong. Chats aren\'t saved; please leave out names, phone numbers and addresses. In an emergency, call 911.</p>';
  var emergency = document.querySelector('main [aria-label="Emergency help"]');
  if (emergency) {
    var help = el("div", "eds-help");
    help.appendChild(el("strong", null, "Urgent help · U.S."));
    [].forEach.call(emergency.querySelectorAll('a[href^="tel:"]'), function (source) {
      var labels = { "tel:911": "Call 911", "tel:+18002221222": "Poison Control", "tel:+18884264435": "Call ASPCA", "tel:+18557647661": "Pet Poison Helpline" };
      var href = source.getAttribute("href");
      if (!labels[href]) return;
      var call = el("a", "eds-call", labels[href]); call.href = href; help.appendChild(call);
    });
    if (help.children.length > 1) panel.insertBefore(help, panel.querySelector(".edlog"));
  }
  var shade = el("div", "eds-shade"); shade.hidden = true; shade.setAttribute("aria-hidden", "true");
  document.body.appendChild(fab); document.body.appendChild(shade); document.body.appendChild(panel);
  var log = panel.querySelector(".edlog"), chips = panel.querySelector(".edchips"), form = panel.querySelector(".edform"), input = panel.querySelector("textarea"), busy = false;

  function card(href, title, sub, cls) { var a = el("a", "edcard" + (cls ? " " + cls : "")); a.href = href; a.appendChild(el("b", null, title)); if (sub) a.appendChild(el("span", null, sub)); return a; }
  function render(m) {
    if (m.role === "user") { log.appendChild(el("div", "edm me", m.content)); return; }
    if (m.emergency) log.appendChild(el("div", "edm sos", m.emergency));
    log.appendChild(el("div", "edm ed", m.content));
    var c = el("div", "edcards");
    (m.topics || []).forEach(function (t) {
      var wrap = el("div", "edtopic"); wrap.appendChild(card("/t/" + t.id.split("/").map(encodeURIComponent).join("/"), t.title, t.q || t.lane));
      var go = el("button", "edfill", "Answer the questions here with Ed"); go.type = "button"; go.addEventListener("click", function () { startFill(t.id); });
      wrap.appendChild(go); c.appendChild(wrap);
    });
    if (m.newTopic) c.appendChild(card("/report?new=1&q=" + encodeURIComponent(m.newTopic), "None of these? Start a new topic", "Tell us what happened and we'll add it", "new"));
    if (c.childNodes.length) log.appendChild(c);
  }
  function save() { ss("ed-chat", JSON.stringify(hist.slice(-16))); }
  function greet() {
    log.innerHTML = "";
    if (!hist.length) log.appendChild(el("div", "edm ed", topic ? "Hi, I'm Ed. Answer the questions on this page for the result that matches your case. Ask me if you're stuck, or if this isn't quite what happened." : "Hi, I'm Ed. Tell me what happened, like \"my dog swallowed a sock\", and I'll find the topic for it."));
    hist.forEach(render); log.scrollTop = log.scrollHeight; chips.hidden = hist.length > 0;
  }
  var CHIPS = [
    { label: "Find my topic", message: "Help me find the right topic for what happened." },
    { label: "Add a report", href: topic ? "/report?topic=" + encodeURIComponent(topic) : "/report" },
    { label: "Start a new topic", href: "/report?new=1" }
  ];
  if (topic) CHIPS.unshift({ label: "Answer this page's questions with Ed", fill: true });
  CHIPS.forEach(function (c) {
    var b = el("button", null, c.label); b.type = "button";
    b.addEventListener("click", function () {
      if (c.fill) { startFill(topic); return; }
      if (c.href) { ss("ed-open", "0"); location.href = c.href; return; }
      send(c.message);
    });
    chips.appendChild(b);
  });

  // Guided answers: Ed asks the topic's own questions one at a time, as tap buttons (no AI in this part, so
  // every answer maps exactly to the report's fields). At the end Ed shows every answer and asks the visitor to
  // confirm. Confirming only fills in the topic page's form; the visitor still reads the consent, ticks the
  // boxes and sends it themselves. Ed never sends a report or creates a topic.
  var fill = null;
  function startFill(id) {
    if (busy) return;
    if (id === "other/delivery/porch-theft-camera-evidence") {
      ss("ed-open", "0"); location.href = "/t/other/delivery/porch-theft-camera-evidence#survey"; return;
    } busy = true; chips.hidden = true;
    fetch("/api/ed/questions?topic=" + encodeURIComponent(id)).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      fill = { topic: d.topic, title: d.title, steps: d.steps, i: 0, answers: {}, labels: {}, t0: Date.now(), st0: d.t0 };
      log.appendChild(el("div", "edm ed", "Let's do it here. I'll ask the same questions as the page, one at a time, about " + d.who + ". Answer exactly as things are, so the result matches. Nothing is sent until you check it and send it yourself."));
      busy = false; ask();
    }).catch(function () { busy = false; log.appendChild(el("div", "edm ed", "I couldn't load those questions. You can answer them on the topic page instead.")); });
  }
  function stepsNow() { var mode = fill.answers.mode; return fill.steps.filter(function (s) { return !s.only || s.only === mode; }); }
  function ask() {
    var steps = stepsNow(); if (fill.i >= steps.length) return review();
    var s = steps[fill.i], box = el("div", "edq");
    box.appendChild(el("div", "edm ed", "(" + (fill.i + 1) + " of " + steps.length + ") " + s.q + (s.help ? "\n" + s.help : "")));
    var opts = el("div", "edopts");
    s.opts.forEach(function (o) {
      var b = el("button", null, o[1]); b.type = "button";
      b.addEventListener("click", function () {
        [].forEach.call(opts.querySelectorAll("button"), function (x) { x.disabled = true; }); b.classList.add("picked");
        fill.answers[s.name] = o[0];
        if (o[0] === "other" && s.other) { // "Something else": let them type it
          var row = el("form", "edform"); var tx = el("input"); tx.type = "text"; tx.maxLength = 80; tx.placeholder = "Type it"; tx.style.flex = "1";
          var ok = el("button", "btn", "OK"); row.appendChild(tx); row.appendChild(ok); box.appendChild(row); tx.focus();
          row.addEventListener("submit", function (e) { e.preventDefault(); var v = tx.value.trim(); if (!v) return; tx.disabled = true; ok.disabled = true;
            fill.answers[s.other] = v; fill.labels[s.name] = [s.q, v]; log.appendChild(el("div", "edm me", v)); fill.i++; ask(); });
          return;
        }
        fill.labels[s.name] = [s.q, o[1]];
        log.appendChild(el("div", "edm me", o[1])); fill.i++; ask();
      });
      opts.appendChild(b);
    });
    if (fill.i > 0) { var bk = el("button", "edback", "Back"); bk.type = "button"; bk.addEventListener("click", function () { [].forEach.call(opts.querySelectorAll("button"), function (x) { x.disabled = true; }); fill.i--; ask(); }); opts.appendChild(bk); }
    box.appendChild(opts); log.appendChild(box); box.scrollIntoView({ block: "start" });
  }
  function review() {
    var steps = stepsNow(), box = el("div", "edq");
    box.appendChild(el("div", "edm ed", "Here's everything you told me for \"" + fill.title + "\". Please check it. Is it all right?"));
    var ul = el("ul", "edsum");
    steps.forEach(function (s) { var l = fill.labels[s.name]; if (l) { var li = el("li"); li.appendChild(el("b", null, l[0] + " ")); li.appendChild(el("span", null, l[1])); ul.appendChild(li); } });
    box.appendChild(ul);
    var opts = el("div", "edopts");
    var ok = el("button", "picked", "Yes, that's right. Take me to send it"); ok.type = "button";
    ok.addEventListener("click", function () {
      ss("ed-open", "0"); ss("ed-prefill", JSON.stringify({ topic: fill.topic, answers: fill.answers, ms: Date.now() - fill.t0, t0: fill.st0 }));
      location.href = "/t/" + fill.topic.split("/").map(encodeURIComponent).join("/") + "?from=ed&n=" + Date.now() + "#survey";
    });
    var redo = el("button", null, "Change something"); redo.type = "button";
    redo.addEventListener("click", function () { fill.i = 0; fill.answers = {}; fill.labels = {}; ask(); });
    opts.appendChild(ok); opts.appendChild(redo); box.appendChild(opts); log.appendChild(box); box.scrollIntoView({ block: "start" });
  }

  function send(text) {
    text = (text || "").trim(); if (!text || busy) return;
    busy = true; hist.push({ role: "user", content: text.slice(0, 600) }); render(hist[hist.length - 1]); var mine = log.lastChild; input.value = ""; chips.hidden = true;
    var typing = el("div", "edtyping", "Ed is looking..."); log.appendChild(typing); log.scrollTop = log.scrollHeight;
    fetch("/api/ed", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ topic: topic, messages: hist.map(function (m) { return { role: m.role, content: m.content }; }) }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { var m = { role: "assistant", content: d.reply || "Sorry, I didn't catch that.", topics: d.topics || [], emergency: d.emergency || "", newTopic: d.newTopic || "" }; hist.push(m); render(m); })
      .catch(function () { var m = { role: "assistant", content: "I can't reach the site right now. Try again in a moment, or use Search at the top." }; hist.push(m); render(m); })
      .then(function () { typing.remove(); busy = false; save(); log.scrollTop = Math.max(0, mine.offsetTop - log.offsetTop - 8); });
  }
  var compact = window.matchMedia("(max-width: 860px)"), obscured = [];
  function updateMode() {
    var modal = compact.matches && !panel.hidden;
    while (obscured.length) obscured.pop().inert = false;
    panel.setAttribute("aria-modal", String(modal));
    if (modal) {
      [].forEach.call(document.body.children, function (node) {
        if (node !== panel && node !== shade && !node.inert && !/^(SCRIPT|STYLE|LINK)$/.test(node.tagName)) { node.inert = true; obscured.push(node); }
      });
    }
  }
  var returnTo = null;
  function open() {
    panel.hidden = false; shade.hidden = false; panel.classList.add("open"); document.body.classList.add("eds-chat-open");
    fab.hidden = true; fab.setAttribute("aria-expanded", "true"); updateMode();
    if (!log.childNodes.length) greet(); ss("ed-open", "1"); panel.querySelector(".edhead strong").focus({ preventScroll: true });
  }
  function close() {
    panel.classList.remove("open"); panel.hidden = true; shade.hidden = true; document.body.classList.remove("eds-chat-open");
    updateMode(); fab.hidden = false; fab.setAttribute("aria-expanded", "false"); ss("ed-open", "0"); (returnTo && returnTo.isConnected ? returnTo : fab).focus({ preventScroll: true }); returnTo = null;
  }
  fab.addEventListener("click", open);
  document.querySelectorAll("[data-ed-refine]").forEach(function (button) {
    button.addEventListener("click", function () {
      returnTo = button; open(); var field = document.getElementById("what-happened"); if (field && !input.value) input.value = field.value;
    });
  });
  shade.addEventListener("click", close);
  panel.querySelector(".edx").addEventListener("click", close);
  compact.addEventListener("change", updateMode);
  if (window.visualViewport) {
    var fit = function () {
      var vv = window.visualViewport;
      panel.style.setProperty("--eds-viewport", vv.height + "px");
      panel.style.setProperty("--eds-keyboard", Math.max(0, window.innerHeight - vv.height - vv.offsetTop) + "px");
    };
    window.visualViewport.addEventListener("resize", fit);
    window.visualViewport.addEventListener("scroll", fit);
    fit();
  }
  panel.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key !== "Tab" || !compact.matches) return;
    var controls = [].filter.call(panel.querySelectorAll("a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled])"), function (node) { return node.getClientRects().length; });
    if (e.shiftKey && (document.activeElement === controls[0] || document.activeElement === panel.querySelector(".edhead strong"))) { e.preventDefault(); controls[controls.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === controls[controls.length - 1]) { e.preventDefault(); controls[0].focus(); }
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); send(input.value); });
  input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input.value); } });
  input.addEventListener("input", function () { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 140) + "px"; });
  if (!document.querySelector("[data-home-results]") && ss("ed-open") === "1") open();
})();

// Find-as-you-type (density pass, 19 Dec): suggestions under every find box; on list pages, also narrows the list.
(function () {
  [].forEach.call(document.querySelectorAll("form[data-find]"), function (form) {
    var input = form.querySelector("input[type=search]"), list = form.querySelector(".findlist");
    var filterSel = form.getAttribute("data-filter"), rows = filterSel ? [].slice.call(document.querySelectorAll(filterSel)) : [];
    var timer = 0, last = "";
    function words(s) { return s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(function (w) { return w.length > 1; }); }
    function narrow(q) {
      if (!rows.length) return;
      var w = words(q);
      [].forEach.call(document.querySelectorAll(".tmore"), function (d) { // a search looks inside the closed part of a long list too
        if (w.length && d.was === undefined) { d.was = d.open; d.open = true; }
        if (!w.length && d.was !== undefined) { d.open = d.was; d.was = undefined; }
      });
      rows.forEach(function (li) { var t = li.textContent.toLowerCase(); li.hidden = w.length > 0 && !w.every(function (x) { return t.indexOf(x) >= 0; }); });
      [].forEach.call(document.querySelectorAll(".tgrp"), function (g) { g.classList.toggle("none", !g.querySelector(".trows li:not([hidden])")); });
      [].forEach.call(document.querySelectorAll(".tmore"), function (d) { d.hidden = !d.querySelector("li:not([hidden])"); });
    }
    function show(items, q) {
      list.innerHTML = "";
      if (!q) { list.hidden = true; return; }
      if (!items.length) { var n = document.createElement("li"); n.className = "none"; n.textContent = "No topic yet. Press Search, or start a new topic."; list.appendChild(n); }
      items.forEach(function (it) {
        var li = document.createElement("li"), a = document.createElement("a");
        a.href = "/t/" + it.id.split("/").map(encodeURIComponent).join("/"); a.textContent = it.title;
        var sp = document.createElement("span"); sp.textContent = it.lane; a.appendChild(sp); li.appendChild(a); list.appendChild(li);
      });
      list.hidden = false;
    }
    input.addEventListener("input", function () {
      var q = input.value.trim(); narrow(q); clearTimeout(timer);
      if (rows.length) { list.hidden = true; return; } // list pages: the list itself is the result
      if (q.length < 2) { show([], ""); return; }
      timer = setTimeout(function () {
        if (q === last) return; last = q;
        fetch("/api/topics?q=" + encodeURIComponent(q)).then(function (r) { return r.ok ? r.json() : []; }).then(function (d) { if (input.value.trim() === q) show(d, q); }).catch(function () {});
      }, 200);
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" && !list.hidden) { var f = list.querySelector("a"); if (f) { e.preventDefault(); f.focus(); } }
      if (e.key === "Escape") list.hidden = true;
    });
    list.addEventListener("keydown", function (e) {
      var a = document.activeElement; if (!a || a.tagName !== "A") return;
      var li = a.parentNode;
      if (e.key === "ArrowDown" && li.nextSibling) { e.preventDefault(); li.nextSibling.querySelector("a").focus(); }
      if (e.key === "ArrowUp") { e.preventDefault(); if (li.previousSibling) li.previousSibling.querySelector("a").focus(); else input.focus(); }
      if (e.key === "Escape") { list.hidden = true; input.focus(); }
    });
    document.addEventListener("click", function (e) { if (!form.contains(e.target)) list.hidden = true; });
  });
})();

// The topic actions work on the published page, without location or report data collection here.
(function () {
  var survey = document.querySelector('details#survey');
  if (survey) {
    function showSurvey() { if (location.hash === "#survey") survey.open = true; }
    document.querySelectorAll('a[href="#survey"]').forEach(function (a) {
      a.addEventListener("click", function () { survey.open = true; });
    });
    window.addEventListener("hashchange", showSurvey); showSurvey();
  }
  // The report button while reading: shown once they've scrolled, gone when the questions themselves are on screen.
  var rfab = document.querySelector(".reportfab");
  if (rfab) {
    var goal = survey || document.querySelector(".guide .cta"), waiting = false;
    var place = function () {
      waiting = false;
      var b = goal && goal.getBoundingClientRect(), there = b && b.top < innerHeight - 90 && b.bottom > 90;
      rfab.hidden = scrollY < 350 || !!there; document.body.classList.toggle("reading", !rfab.hidden);
    };
    var soon = function () { if (!waiting) { waiting = true; requestAnimationFrame(place); } };
    addEventListener("scroll", soon, { passive: true }); addEventListener("resize", soon); place();
    if (survey) { survey.addEventListener("toggle", soon); rfab.addEventListener("click", function () { survey.open = true; }); }
  }
  document.querySelectorAll("details[data-eds-map]").forEach(function (area) {
    var input = area.querySelector("input"), button = area.querySelector("button"), status = area.querySelector("[role=status]");
    function maps() {
      var value = input.value.trim();
      if (!/^\d{5}$/.test(value)) { status.textContent = "Enter a 5-digit U.S. ZIP code."; input.focus(); return; }
      var url = new URL("https://www.google.com/maps/search/");
      url.searchParams.set("api", "1"); url.searchParams.set("query", area.dataset.edsMap + " near " + value);
      location.assign(url.href);
    }
    button.addEventListener("click", maps);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); maps(); } });
  });
  // Share buttons: the sheet's own script and styles load on the first tap.
  var shareReady;
  document.addEventListener("click", function (e) {
    var button = e.target.closest && e.target.closest("[data-share-url]"); if (!button) return;
    e.preventDefault();
    shareReady = shareReady || new Promise(function (ok, no) {
      var css = document.createElement("link"); css.rel = "stylesheet"; css.href = "/share.css";
      css.onload = css.onerror = function () { var js = document.createElement("script"); js.src = "/share.js"; js.onload = ok; js.onerror = no; document.head.appendChild(js); };
      document.head.appendChild(css);
    });
    shareReady.then(function () { window.EDShare.open(button); }).catch(function () {
      shareReady = null; // offline or blocked: fall back to the phone's own share menu, or copy
      if (navigator.share) navigator.share({ title: button.dataset.shareTitle, url: button.dataset.shareUrl }).catch(function () {});
      else window.prompt("Copy this link:", button.dataset.shareUrl);
    });
  });
  document.querySelectorAll("[data-topic-share]").forEach(function (button) {
    button.addEventListener("click", async function () {
      var status = button.parentElement.querySelector(".share-status"), url = button.dataset.topicShare;
      try { await navigator.clipboard.writeText(url); status.replaceChildren("Link copied."); }
      catch (e) { var input = document.createElement("input"); input.setAttribute("aria-label", "Public topic link"); input.readOnly = true; input.value = url; status.replaceChildren(input); input.select(); }
    });
  });
})();

// Check marks: the card opens when a mouse points at the mark, and closes when it leaves. A tap, click or Enter keeps it open.
(function () {
  var marks = [].slice.call(document.querySelectorAll("details.verif")); if (!marks.length) return;
  function shut(except) { marks.forEach(function (d) { if (d !== except) { d.open = false; d.pinned = false; } }); }
  marks.forEach(function (d) {
    var timer = 0, tile = d.querySelector(".vtile");
    d.addEventListener("pointerenter", function (e) { if (e.pointerType !== "mouse") return; clearTimeout(timer); if (!d.open) { shut(d); d.open = true; } });
    d.addEventListener("pointerleave", function (e) { if (e.pointerType !== "mouse" || d.pinned) return; timer = setTimeout(function () { d.open = false; }, 180); });
    d.querySelector("summary").addEventListener("click", function (e) {
      if (d.open && !d.pinned && e.detail && matchMedia("(hover:hover)").matches) { e.preventDefault(); d.pinned = true; return; }
      if (!d.open) { shut(d); d.pinned = true; } else d.pinned = false;
    });
    d.addEventListener("toggle", function () {
      if (!d.open || !tile) return;
      tile.style.left = "0"; var over = tile.getBoundingClientRect().right - document.documentElement.clientWidth + 10; if (over > 0) tile.style.left = -over + "px";
    });
  });
  document.addEventListener("click", function (e) { if (!e.target.closest || !e.target.closest("details.verif")) shut(); });
  document.addEventListener("keydown", function (e) { if (e.key !== "Escape") return; var o = marks.filter(function (d) { return d.open; })[0]; if (o) { shut(); o.querySelector("summary").focus(); } });
})();

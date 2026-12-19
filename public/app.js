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
      if (hint) hint.textContent = "You've reached the end. You can tick the box now.";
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
      if (!box.checked || (age && !age.checked)) {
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
  function live() { return all.filter(function (s) { var o = s.getAttribute("data-only"); return !o || o === mode; }); }
  function show(i) {
    var steps = live(); cur = Math.max(0, Math.min(i, steps.length - 1));
    all.forEach(function (s) {
      var on = s === steps[cur]; s.classList.toggle("on", on);
      var skip = steps.indexOf(s) < 0; // answers for skipped steps are left out entirely
      [].forEach.call(s.querySelectorAll("input,textarea,button"), function (el) { if (skip) { if (!el.disabled) { el.disabled = true; el.setAttribute("data-skipd", "1"); } } else if (el.getAttribute("data-skipd")) { el.disabled = false; el.removeAttribute("data-skipd"); } });
    });
    prog.hidden = false; nav.hidden = cur === 0;
    prog.innerHTML = "Question " + (cur + 1) + " of " + steps.length + '<span class="qbar"><i style="width:' + Math.round(100 * (cur + 1) / steps.length) + '%"></i></span>';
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
    setTimeout(function () { show(cur + 1); }, 250);
  });
  form.addEventListener("click", function (ev) { if (ev.target.closest && ev.target.closest(".qnext")) show(cur + 1); });
  back.addEventListener("click", function () { show(cur - 1); });
  form.addEventListener("submit", function () { if (started) msIn.value = String(Date.now() - started); });
  show(0);
})();

// Ed side chat (19 Dec): launcher bottom-right, panel slides in from the right (ModderBot side-chat pattern).
// The conversation lives only in this tab (sessionStorage); the server doesn't save it.
(function () {
  if (!window.fetch || !document.body) return;
  var path = location.pathname, tm = path.match(/^\/t\/(.+)$/), topic = tm ? decodeURIComponent(tm[1]) : "";
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
  var hist = []; try { hist = JSON.parse(ss("ed-chat") || "[]") || []; } catch (e) { hist = []; }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  var fab = el("button", "edfab"); fab.type = "button"; fab.setAttribute("aria-haspopup", "dialog"); fab.setAttribute("aria-controls", "edpanel");
  fab.innerHTML = '<img src="/brand/ed.svg" alt=""><span class="edlbl">Ask Ed</span>'; fab.setAttribute("aria-label", "Ask Ed, the site's helper");
  var panel = el("aside", "edpanel"); panel.id = "edpanel"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Ask Ed"); panel.setAttribute("aria-modal", "false");
  panel.innerHTML = '<div class="edhead"><img src="/brand/ed.svg" alt=""><div><strong>Ed</strong><small>I help you find your topic or add a report</small></div><button type="button" class="edx" aria-label="Close">&times;</button></div>' +
    '<div class="edlog" aria-live="polite"></div><div class="edchips"></div>' +
    '<form class="edform"><label class="skip" for="edin">Message Ed</label><textarea id="edin" rows="1" maxlength="600" placeholder="What happened?"></textarea><button class="btn" type="submit">Send</button></form>' +
    '<p class="ednote">Ed is an AI on our own servers. It isn\'t a vet, doctor or lawyer, and can get things wrong. Chats aren\'t saved; please leave out names, phone numbers and addresses. In an emergency, call 911.</p>';
  document.body.appendChild(fab); document.body.appendChild(panel);
  var log = panel.querySelector(".edlog"), chips = panel.querySelector(".edchips"), form = panel.querySelector(".edform"), input = panel.querySelector("textarea"), busy = false;

  function card(href, title, sub, cls) { var a = el("a", "edcard" + (cls ? " " + cls : "")); a.href = href; a.appendChild(el("b", null, title)); if (sub) a.appendChild(el("span", null, sub)); return a; }
  function render(m) {
    if (m.role === "user") { log.appendChild(el("div", "edm me", m.content)); return; }
    if (m.emergency) log.appendChild(el("div", "edm sos", m.emergency));
    log.appendChild(el("div", "edm ed", m.content));
    var c = el("div", "edcards");
    (m.topics || []).forEach(function (t) { c.appendChild(card("/t/" + t.id.split("/").map(encodeURIComponent).join("/"), t.title, t.q || t.lane)); });
    if (m.newTopic) c.appendChild(card("/report?new=1&q=" + encodeURIComponent(m.newTopic), "None of these? Start a new topic", "Tell us what happened and we'll add it", "new"));
    if (c.childNodes.length) log.appendChild(c);
  }
  function save() { ss("ed-chat", JSON.stringify(hist.slice(-16))); }
  function greet() {
    log.innerHTML = "";
    if (!hist.length) log.appendChild(el("div", "edm ed", topic ? "Hi, I'm Ed. Answer the questions on this page for the result that matches your case. Ask me if you're stuck, or if this isn't quite what happened." : "Hi, I'm Ed. Tell me what happened, like \"my dog swallowed a sock\", and I'll find the topic for it."));
    hist.forEach(render); log.scrollTop = log.scrollHeight; chips.hidden = hist.length > 0;
  }
  var CHIPS = [["Find my topic", "Help me find the right topic for what happened."], ["Add a report", "I want to add a report about something that happened."], ["Start a new topic", null]];
  CHIPS.forEach(function (c) { var b = el("button", null, c[0]); b.type = "button"; b.addEventListener("click", function () { if (!c[1]) { location.href = "/report?new=1"; return; } send(c[1]); }); chips.appendChild(b); });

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
  function open() { panel.classList.add("open"); fab.hidden = true; fab.setAttribute("aria-expanded", "true"); if (!log.childNodes.length) greet(); ss("ed-open", "1"); setTimeout(function () { input.focus(); }, 260); }
  function close() { panel.classList.remove("open"); fab.hidden = false; fab.setAttribute("aria-expanded", "false"); ss("ed-open", "0"); fab.focus(); }
  fab.addEventListener("click", open);
  panel.querySelector(".edx").addEventListener("click", close);
  panel.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  form.addEventListener("submit", function (e) { e.preventDefault(); send(input.value); });
  input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input.value); } });
  input.addEventListener("input", function () { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 140) + "px"; });
  if (ss("ed-open") === "1") open();
})();

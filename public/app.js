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

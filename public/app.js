// Ethical Data Source - small client script: reading-font toggle and consent gating.
(function () {
  var root = document.documentElement;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  if (get("eds-font") === "od") root.classList.add("od");
  var t = document.getElementById("fonttoggle");
  if (t) {
    t.setAttribute("aria-pressed", root.classList.contains("od") ? "true" : "false");
    t.addEventListener("click", function () {
      var on = root.classList.toggle("od");
      set("eds-font", on ? "od" : "std");
      t.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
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

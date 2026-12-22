// Share sheet. Loaded the first time someone taps a share button (see app.js).
// Every app here is a plain link. Nothing from any social app runs on this site.
(function () {
  "use strict";
  if (window.EDShare) return;
  // App logos: Simple Icons (CC0 1.0). The logos belong to their owners.
  var ICON = {
    "facebook": "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z",
    "x": "M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z",
    "instagram": "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077",
    "snapchat": "M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.299 4.847l-.003.06c-.012.18-.022.345-.03.51.075.045.203.09.401.09.3-.016.659-.12 1.033-.301.165-.088.344-.104.464-.104.182 0 .359.029.509.09.45.149.734.479.734.838.015.449-.39.839-1.213 1.168-.089.029-.209.075-.344.119-.45.135-1.139.36-1.333.81-.09.224-.061.524.12.868l.015.015c.06.136 1.526 3.475 4.791 4.014.255.044.435.27.42.509 0 .075-.015.149-.045.225-.24.569-1.273.988-3.146 1.271-.059.091-.12.375-.164.57-.029.179-.074.36-.134.553-.076.271-.27.405-.555.405h-.03c-.135 0-.313-.031-.538-.074-.36-.075-.765-.135-1.273-.135-.3 0-.599.015-.913.074-.6.104-1.123.464-1.723.884-.853.599-1.826 1.288-3.294 1.288-.06 0-.119-.015-.18-.015h-.149c-1.468 0-2.427-.675-3.279-1.288-.599-.42-1.107-.779-1.707-.884-.314-.045-.629-.074-.928-.074-.54 0-.958.089-1.272.149-.211.043-.391.074-.54.074-.374 0-.523-.224-.583-.42-.061-.192-.09-.389-.135-.567-.046-.181-.105-.494-.166-.57-1.918-.222-2.95-.642-3.189-1.226-.031-.063-.052-.15-.055-.225-.015-.243.165-.465.42-.509 3.264-.54 4.73-3.879 4.791-4.02l.016-.029c.18-.345.224-.645.119-.869-.195-.434-.884-.658-1.332-.809-.121-.029-.24-.074-.346-.119-1.107-.435-1.257-.93-1.197-1.273.09-.479.674-.793 1.168-.793.146 0 .27.029.383.074.42.194.789.3 1.104.3.234 0 .384-.06.465-.105l-.046-.569c-.098-1.626-.225-3.651.307-4.837C7.392 1.077 10.739.807 11.727.807l.419-.015h.06z",
    "whatsapp": "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z",
    "telegram": "M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z",
    "threads": "M18.263 11.097c-.03-3.486-1.92-5.586-5.111-5.586-2.13 0-3.922.963-4.863 2.499l2.062 1.438c.535-.843 1.272-1.543 2.628-1.543 1.528 0 2.318.85 2.544 2.431a15 15 0 0 0-2.236-.173c-4.125 0-6.068 1.867-6.068 4.336s1.943 3.99 4.804 3.99c3.139 0 5.013-2.115 5.781-4.735.798.361 1.348 1.204 1.348 2.47 0 3.387-3.907 5.232-7.22 5.232-4.885 0-8.077-3.207-8.077-8.424 0-6.392 4.223-10.487 9.9-10.487 3.808 0 5.69 1.671 6.97 3.914l2.108-1.475C21.44 2.078 18.331 0 13.663 0 6.227 0 1.168 5.277 1.168 12.934c0 7 4.953 11.066 10.856 11.066 4.878 0 9.809-2.846 9.809-7.716 0-2.545-1.46-4.231-3.569-5.187m-6.33 4.855c-1.077 0-2.026-.512-2.026-1.453 0-1.483 1.822-1.934 3.606-1.934.678 0 1.34.045 1.927.173-.422 1.927-1.671 3.215-3.508 3.214Z",
    "reddit": "M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z",
    "bluesky": "M5.202 2.857C7.954 4.922 10.913 9.11 12 11.358c1.087-2.247 4.046-6.436 6.798-8.501C20.783 1.366 24 .213 24 3.883c0 .732-.42 6.156-.667 7.037-.856 3.061-3.978 3.842-6.755 3.37 4.854.826 6.089 3.562 3.422 6.299-5.065 5.196-7.28-1.304-7.847-2.97-.104-.305-.152-.448-.153-.327 0-.121-.05.022-.153.327-.568 1.666-2.782 8.166-7.847 2.97-2.667-2.737-1.432-5.473 3.422-6.3-2.777.473-5.899-.308-6.755-3.369C.42 10.04 0 4.615 0 3.883c0-3.67 3.217-2.517 5.202-1.026"
  };
  var LINE = { // Lucide icons (ISC License)
    nextdoor: ["M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", "M9 21v-7h6v7"],
    text: ["M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"],
    email: ["m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7", "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"],
    link: ["M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71", "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"],
    more: ["M12 13V2", "m16 6-4-4-4 4", "M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"],
    close: ["M18 6 6 18", "m6 6 12 12"], back: ["m12 19-7-7 7-7", "M19 12H5"]
  };
  var NS = "http://www.w3.org/2000/svg", enc = encodeURIComponent;
  var phone = window.matchMedia("(pointer: coarse)").matches;
  var data, dlg, box, status, back;

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function svg(name) {
    var s = document.createElementNS(NS, "svg"), brand = ICON[name];
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); s.setAttribute("class", brand ? "brand" : "line");
    (brand ? [brand] : LINE[name]).forEach(function (d) { var p = document.createElementNS(NS, "path"); p.setAttribute("d", d); s.appendChild(p); });
    return s;
  }
  function say(t) { status.textContent = ""; setTimeout(function () { status.textContent = t; }, 30); }
  function message() { var t = document.getElementById("share-msg"); return (t ? t.value : data.text).trim(); }
  function both() { var m = message(); return m ? m + "\n" + data.url : data.url; }
  async function copy(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
    var a = el("textarea", "share-off"); a.value = t; a.setAttribute("aria-hidden", "true"); box.appendChild(a); a.select();
    var ok = false; try { ok = document.execCommand("copy"); } catch (e) {} a.remove(); return ok;
  }
  // Facebook and Snapchat only take a link, so the message is copied for the person to paste.
  function copyFirst(app, where) {
    return function () { var m = message(); if (m) copy(m).then(function (ok) { say(ok ? "Your message is copied. Paste it in " + app + where + "." : ""); }); };
  }

  // Link formats: each app's own docs, checked 21 Dec 2026.
  var APPS = [
    { id: "text", name: "Text", href: function () { return "sms:?&body=" + enc(both()); }, click: function (e) {
      if (phone) return; e.preventDefault(); copy(both()).then(function (ok) { say(ok ? "Copied. Paste it in a text on your phone." : "Copy didn't work. Use Copy link instead."); }); } },
    { id: "facebook", name: "Facebook", href: function () { return "https://www.facebook.com/sharer/sharer.php?u=" + enc(data.url); }, click: copyFirst("Facebook", " above the link") },
    { id: "instagram", name: "Instagram", run: story },
    { id: "snapchat", name: "Snapchat", href: function () { return "https://snapchat.com/scan?attachmentUrl=" + enc(data.url); }, click: function (e) { if (phone) copyFirst("Snapchat", "")(e); else say("Point Snapchat's camera at the yellow code that opens."); } },
    { id: "whatsapp", name: "WhatsApp", href: function () { return "https://wa.me/?text=" + enc(both()); } },
    { id: "x", name: "X (Twitter)", href: function () { return "https://x.com/intent/post?text=" + enc(message()) + "&url=" + enc(data.url); } },
    { id: "telegram", name: "Telegram", href: function () { return "https://t.me/share/url?url=" + enc(data.url) + "&text=" + enc(message()); } },
    { id: "reddit", name: "Reddit", href: function () { return "https://www.reddit.com/submit?url=" + enc(data.url) + "&title=" + enc(data.title); } },
    { id: "nextdoor", name: "Nextdoor", href: function () { return "https://nextdoor.com/sharekit/?source=ethicaldatasource&body=" + enc(both()); } },
    { id: "threads", name: "Threads", href: function () { return "https://www.threads.com/intent/post?text=" + enc(message()) + "&url=" + enc(data.url); } },
    { id: "bluesky", name: "Bluesky", href: function () { var m = both(); return "https://bsky.app/intent/compose?text=" + enc(m.length > 300 && message() === data.text ? data.title + "\n" + data.url : m); } },
    { id: "email", name: "Email", href: function () { return "mailto:?subject=" + enc(data.title) + "&body=" + enc(both()); } }
  ];

  function head(title, onBack) {
    var h = el("div", "share-head");
    if (onBack) { var b = el("button", "share-x"); b.type = "button"; b.setAttribute("aria-label", "Back"); b.appendChild(svg("back")); b.addEventListener("click", onBack); h.appendChild(b); }
    var t = el("h2", null, title); t.id = "share-title"; t.tabIndex = -1; h.appendChild(t);
    var x = el("button", "share-x"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.appendChild(svg("close")); x.addEventListener("click", function () { dlg.close(); }); h.appendChild(x);
    return h;
  }
  function copyButton() {
    var c = el("button", "share-copy"); c.type = "button"; c.appendChild(svg("link")); c.appendChild(el("span", null, "Copy link"));
    c.addEventListener("click", function () { copy(data.url).then(function (ok) { if (ok) say("Link copied."); else { var i = el("input", "share-manual"); i.readOnly = true; i.value = data.url; i.setAttribute("aria-label", "Link to copy"); c.replaceWith(i); i.select(); } }); });
    return c;
  }
  function main() {
    var typed = document.getElementById("share-msg") ? message() : (main.kept || data.text); main.kept = null;
    box.textContent = ""; box.appendChild(head("Share this"));
    box.appendChild(el("p", "share-what", data.title));
    var l = el("label", "share-label", "Your message"); l.htmlFor = "share-msg"; box.appendChild(l);
    var t = el("textarea"); t.id = "share-msg"; t.rows = 4; t.maxLength = 1000; t.value = typed; box.appendChild(t);
    box.appendChild(el("p", "share-hint", "Change it if you like. The link is added for you."));
    var row = el("div", "share-row"); row.appendChild(copyButton());
    if (navigator.share) {
      var n = el("button", "share-copy"); n.type = "button"; n.appendChild(svg("more")); n.appendChild(el("span", null, "More apps"));
      n.addEventListener("click", function () { navigator.share({ title: data.title, text: message(), url: data.url }).catch(function () {}); }); row.appendChild(n);
    }
    box.appendChild(row);
    var ul = el("ul", "share-apps");
    APPS.forEach(function (a) {
      var li = el("li"), b;
      if (a.run) { b = el("button"); b.type = "button"; b.addEventListener("click", function () { main.kept = message(); a.run(); }); }
      else {
        b = el("a"); b.href = a.href(); if (!/^(sms|mailto):/.test(b.href)) { b.target = "_blank"; b.rel = "noopener noreferrer"; }
        var fresh = function () { b.href = a.href(); };
        b.addEventListener("click", function (e) { fresh(); if (a.click) a.click(e); }); b.addEventListener("contextmenu", fresh); b.addEventListener("focus", fresh);
      }
      b.className = "share-app"; b.dataset.app = a.id;
      var i = el("span", "share-ic share-b-" + a.id); i.appendChild(svg(a.id)); b.appendChild(i); b.appendChild(el("span", null, a.name)); li.appendChild(b); ul.appendChild(li);
    });
    box.appendChild(ul); box.appendChild(status);
    box.appendChild(el("p", "share-note", "Nothing goes to these apps until you tap one. If you've sent us a report, it's never part of the link."));
  }

  // Instagram has no share link for websites. So we draw a story picture here in the browser and hand it over.
  function wrap(c, text, w) {
    var out = [], line = ""; text.split(/\s+/).forEach(function (word) { var n = line ? line + " " + word : word; if (c.measureText(n).width > w && line) { out.push(line); line = word; } else line = n; }); if (line) out.push(line); return out;
  }
  async function picture() {
    var W = 1080, H = 1920, cv = document.createElement("canvas"); cv.width = W; cv.height = H; var c = cv.getContext("2d");
    var font = document.documentElement.classList.contains("lx") ? "Lexend" : "Atkinson";
    try { await Promise.all([document.fonts.load("700 80px " + font), document.fonts.load("400 40px " + font)]); } catch (e) {}
    var f = font + ", system-ui, sans-serif";
    c.fillStyle = "#0C4A6E"; c.fillRect(0, 0, W, H); c.fillStyle = "#E0A63E"; c.fillRect(0, 0, W, 16); c.fillRect(0, H - 16, W, 16);
    c.fillStyle = "#FFFCF4"; c.beginPath(); if (c.roundRect) c.roundRect(70, 300, W - 140, 1010, 44); else c.rect(70, 300, W - 140, 1010); c.fill();
    c.textAlign = "center"; c.fillStyle = "#8f261b"; c.font = "700 50px " + f; c.fillText(data.asking ? "HAS THIS HAPPENED TO YOU?" : "WORTH A LOOK", W / 2, 645);
    var size = 88, lines; do { c.font = "700 " + size + "px " + f; lines = wrap(c, data.story, W - 260); size -= 4; } while ((lines.length * size * 1.16 > 430 || lines.some(function (l) { return c.measureText(l).width > W - 240; })) && size > 40);
    size += 4; c.fillStyle = "#142723"; var y = 925 - (lines.length - 1) * size * 0.58; lines.forEach(function (l, i) { c.fillText(l, W / 2, y + i * size * 1.16); });
    c.fillStyle = "#435753"; c.font = "400 44px " + f; c.fillText(data.asking ? "Answer a few quick questions" : "Real outcomes from real people", W / 2, 1205); c.fillText(data.asking ? "and help the next person." : "and pets.", W / 2, 1262);
    c.fillStyle = "#FFFCF4"; c.font = "700 52px " + f; c.fillText("ethicaldatasource.com", W / 2, 1600);
    await new Promise(function (done) { var im = new Image(); im.onload = function () { c.save(); c.beginPath(); c.arc(W / 2, 400, 165, 0, 7); c.fillStyle = "#FFFCF4"; c.fill(); c.lineWidth = 12; c.strokeStyle = "#E0A63E"; c.stroke(); c.restore(); c.drawImage(im, W / 2 - 118, 270, 236, 254); done(); }; im.onerror = done; im.src = "/brand/ed-story.svg"; });
    return new Promise(function (done) { cv.toBlob(function (blob) { done(blob && { blob: blob, preview: cv.toDataURL("image/jpeg", .85) }); }, "image/png"); });
  }
  async function story() {
    box.textContent = ""; box.appendChild(head("Share on Instagram", function () { main(); box.querySelector('[data-app="instagram"]').focus(); }));
    var wrapEl = el("div", "share-story"), img = el("img"); img.alt = "Story picture that says: " + (data.asking ? "Has this happened to you? " : "") + data.story; img.width = 180; img.height = 320;
    var side = el("div"), ol = el("ol");
    var can = false; try { can = phone && navigator.canShare({ files: [new File(["x"], "ed-story.png", { type: "image/png" })] }); } catch (e) {}
    (can ? ["Tap Share picture, then pick Instagram and choose Story.", "In Instagram, tap the sticker button and pick Link.", "Paste the link and post it. People tap it to answer."]
      : [phone ? "Tap Save picture." : "Save the picture and send it to your phone.", "Start an Instagram story with it.", "Add a Link sticker and paste the link. People tap it to answer."]).forEach(function (t) { ol.appendChild(el("li", null, t)); });
    var go = el("button", "share-go", "Making your picture..."); go.type = "button"; go.disabled = true;
    side.appendChild(ol); side.appendChild(go); side.appendChild(copyButton()); wrapEl.appendChild(img); wrapEl.appendChild(side); box.appendChild(wrapEl); box.appendChild(status);
    box.appendChild(el("p", "share-note", "Sending it to one person instead? Copy the link and paste it in a message."));
    box.querySelector("#share-title").focus();
    var linked = await copy(data.url); say(linked ? "Link copied, ready to paste." : "");
    var made = await picture().catch(function () {}); if (!img.isConnected) return; if (!made) { go.textContent = "The picture didn't work. Copy the link instead."; return; }
    var file = new File([made.blob], "ed-story.png", { type: "image/png" }); img.src = made.preview; // the security rules allow data: pictures, not blob: ones
    go.disabled = false; go.textContent = can ? "Share picture" : "Save picture";
    go.addEventListener("click", function () {
      if (can) { navigator.share({ files: [file] }).catch(function () {}); return; }
      var a = el("a"), u = URL.createObjectURL(made.blob); a.href = u; a.download = "ed-story.png"; box.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); say("Picture saved.");
    });
  }

  window.EDShare = { open: function (button) {
    var d = button.dataset; data = { url: d.shareUrl, title: d.shareTitle, text: d.shareText, story: d.shareStory, asking: /[?&]from=share/.test(d.shareUrl) }; back = button;
    if (!dlg) {
      dlg = el("dialog", "share-sheet"); dlg.setAttribute("aria-labelledby", "share-title"); box = el("div", "share-box"); dlg.appendChild(box);
      status = el("p", "share-say"); status.setAttribute("role", "status");
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
      dlg.addEventListener("close", function () { document.documentElement.classList.remove("share-lock"); box.textContent = ""; if (back && back.isConnected) back.focus({ preventScroll: true }); });
      document.body.appendChild(dlg);
    }
    status.textContent = ""; box.textContent = ""; main.kept = null; main(); document.documentElement.classList.add("share-lock"); dlg.showModal(); box.querySelector("#share-title").focus();
  } };
})();

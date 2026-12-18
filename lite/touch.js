/* Touch controls for Eaglercraft (Bedrock-style): joystick, look pad, icon buttons, settings.
   Activates only on touch devices (or with ?touch=1). Emulates mouse capture, which iPad Safari lacks. */
(function eagTouchMain() {
  "use strict";
  var forced = /[?&]touch=1/.test(location.search) || !!window.__eagTouchForce;
  var nav = navigator;
  var self = eagTouchMain;
  var touchDev = forced || (nav.maxTouchPoints || 0) > 0 || "ontouchstart" in window ||
    /iPad|iPhone|iPod|Android|Mobile/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1);
  if (!touchDev) {
    /* detection failed (e.g. a Bluetooth mouse is connected): switch on at the first finger touch */
    window.addEventListener("touchstart", function f() { window.removeEventListener("touchstart", f, true); window.__eagTouchForce = true; self(); }, true);
    return;
  }

  /* render at 1x instead of retina: the canvas/GPU memory drops ~4x on an iPad (add ?dpr=1.5 etc. to change) */
  try {
    var dm = /[?&]dpr=([0-9.]+)/.exec(location.search), want = dm ? parseFloat(dm[1]) : 1;
    if (want > 0 && !forced_dpr_done()) Object.defineProperty(window, "devicePixelRatio", { get: function () { return want; }, configurable: true });
  } catch (e) {}
  function forced_dpr_done() { return false; }

  /* ---------- emulated pointer lock (the game grabs the mouse in-world, releases it in menus) ---------- */
  var lockEl = null, locked = false;
  function lockEvent() { document.dispatchEvent(new Event("pointerlockchange")); setMode(lockEl ? "play" : "gui"); }
  try {
    Object.defineProperty(document, "pointerLockElement", { get: function () { return lockEl; }, configurable: true });
    Element.prototype.requestPointerLock = function () { lockEl = this; setTimeout(lockEvent, 0); };
    document.exitPointerLock = function () { if (lockEl) { lockEl = null; setTimeout(lockEvent, 0); } };
  } catch (e) { console.error("touch: pointer lock emulation failed", e); }

  /* ---------- settings ---------- */
  var DEF = { sens: 1.2, size: 100, opacity: 65, stick: "dynamic", left: false, tap: "place", hold: 350, autosprint: true, gui: 0, zones: false };
  var cfg = {};
  try { cfg = JSON.parse(localStorage.getItem("eagTouchCfg") || "{}"); } catch (e) {}
  for (var k in DEF) if (!(k in cfg)) cfg[k] = DEF[k];
  function save() { try { localStorage.setItem("eagTouchCfg", JSON.stringify(cfg)); } catch (e) {} }

  /* ---------- synthetic input ---------- */
  var KEYS = {
    W: ["KeyW", "w", 87], A: ["KeyA", "a", 65], S: ["KeyS", "s", 83], D: ["KeyD", "d", 68],
    jump: ["Space", " ", 32], sneak: ["ShiftLeft", "Shift", 16], sprint: ["ControlLeft", "Control", 17],
    inv: ["KeyE", "e", 69], chat: ["KeyT", "t", 84], drop: ["KeyQ", "q", 81], esc: ["Escape", "Escape", 27], f5: ["F5", "F5", 116],
    pgup: ["PageUp", "PageUp", 33], pgdn: ["PageDown", "PageDown", 34], enter: ["Enter", "Enter", 13], bksp: ["Backspace", "Backspace", 8],
    tab: ["Tab", "Tab", 9], left: ["ArrowLeft", "ArrowLeft", 37], right: ["ArrowRight", "ArrowRight", 39], up: ["ArrowUp", "ArrowUp", 38], down: ["ArrowDown", "ArrowDown", 40]
  };
  for (var n = 1; n <= 9; n++) KEYS["d" + n] = ["Digit" + n, "" + n, 48 + n];
  var down = {};
  function key(name, isDown) {
    if (!!down[name] === !!isDown) return;
    down[name] = !!isDown;
    var d = KEYS[name];
    var ev = new KeyboardEvent(isDown ? "keydown" : "keyup", {
      code: d[0], key: d[1], bubbles: true, cancelable: true, shiftKey: !!down.sneak || !!down.shiftgui, ctrlKey: !!down.sprint
    });
    Object.defineProperty(ev, "keyCode", { value: d[2] });
    Object.defineProperty(ev, "which", { value: d[2] });
    window.dispatchEvent(ev);
  }
  function tapKey(name) { key(name, true); setTimeout(function () { key(name, false); }, 60); }
  var canvas = null, btnMask = 0;
  function cv() { return canvas && canvas.isConnected ? canvas : (canvas = document.querySelector("canvas._eaglercraftX_canvas_element")); }
  function mouse(type, x, y, button, mx, my) {
    var c = cv(); if (!c) return;
    var r = c.getBoundingClientRect();
    if (type === "mousedown") btnMask |= (1 << button); else if (type === "mouseup") btnMask &= ~(1 << button);
    var ev = new MouseEvent(type, { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, button: button, buttons: btnMask });
    Object.defineProperties(ev, {
      offsetX: { value: x - r.left }, offsetY: { value: y - r.top },
      movementX: { value: mx || 0 }, movementY: { value: my || 0 }
    });
    c.dispatchEvent(ev);
  }
  function center() { return [innerWidth / 2, innerHeight / 2]; }
  function click(button) { var p = center(); mouse("mousedown", p[0], p[1], button); setTimeout(function () { mouse("mouseup", p[0], p[1], button); }, 50); }

  /* ---------- UI ---------- */
  var ICON = {
    jump: '<path d="M12 4l8 9h-5v7H9v-7H4z"/>',
    sneak: '<path d="M12 20l-8-9h5V4h6v7h5z"/>',
    attack: '<path d="M14.5 3l6.5 0 0 6.5-9 9-2.2-2.2-3.8 3.8-2-2 3.8-3.8L5.6 12.1z"/>',
    use: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 3v9m0 0l8-4.5M12 12L4 7.5M12 12v9" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    inv: '<path d="M4 9h16v10H4zM4 9l2-4h12l2 4M10 12h4" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    chat: '<path d="M4 4h16v12H9l-5 4z" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    pause: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>',
    drop: '<path d="M12 4v10m-4-4l4 4 4-4M5 19h14" fill="none" stroke="currentColor" stroke-width="2"/>',
    persp: '<path d="M4 8h4l2-3h4l2 3h4v11H4z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="13" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    fly: '<path d="M3 15c4 0 6-3 9-8 3 5 5 8 9 8-3 1-6 0-9-2-3 2-6 3-9 2z"/>',
    sprint: '<path d="M6 6l6 6-6 6M12 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2"/>',
    gear: '<path d="M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7zM11 2h2l.5 2.4 1.6.7 2.1-1.3 1.4 1.4-1.3 2.1.7 1.6L22 11v2l-2.4.5-.7 1.6 1.3 2.1-1.4 1.4-2.1-1.3-1.6.7L13 22h-2l-.5-2.4-1.6-.7-2.1 1.3-1.4-1.4 1.3-2.1-.7-1.6L2 13v-2l2.4-.5.7-1.6-1.3-2.1 1.4-1.4 2.1 1.3 1.6-.7z" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    close: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4"/>',
    shift: '<path d="M12 4l8 8h-5v8H9v-8H4z" fill="none" stroke="currentColor" stroke-width="2"/>',
    rmb: '<path d="M7 3h10v18H7zM12 3v8m0 0H7m5 0h5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 3h5v8h-5z"/>'
  };
  var css = document.createElement("style");
  css.textContent =
    "#eagtouch{position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147483000;pointer-events:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;font-family:sans-serif}" +
    "#eagtouch *{touch-action:none;-webkit-tap-highlight-color:transparent}" +
    "#eagtouch .b{position:absolute;pointer-events:auto;border-radius:50%;background:rgba(40,40,40,var(--op));color:#fff;border:2px solid rgba(255,255,255,calc(var(--op)*.8));display:flex;align-items:center;justify-content:center;box-sizing:border-box}" +
    "#eagtouch .b svg{width:56%;height:56%;fill:currentColor}" +
    "#eagtouch .b span{font:bold 0.38em/1 sans-serif;font-size:calc(var(--u)*0.17);text-align:center;pointer-events:none}" +
    "#eagtouch .b.on{background:rgba(90,160,255,.85)}" +
    "#eagtouch .b:active{background:rgba(255,255,255,.35)}" +
    "#eagtouch[data-mode=play] .g{display:none}#eagtouch[data-mode=gui] .p{display:none}" +
    "#eagtouch .z{position:absolute;pointer-events:auto;background:transparent}" +
    "#eagtouch.zones .z{outline:1px dashed rgba(255,255,0,.8)}" +
    "#eagtouch .st{position:absolute;pointer-events:none;border-radius:50%;display:none}" +
    "#eagtouch .st.base{background:rgba(255,255,255,.18);border:2px solid rgba(255,255,255,.45)}" +
    "#eagtouch .st.knob{background:rgba(255,255,255,.55)}" +
    "#eagpanel{position:absolute;pointer-events:auto;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,92vw);max-height:88vh;overflow:auto;background:rgba(20,20,20,.94);color:#fff;border:2px solid #888;border-radius:10px;padding:14px 18px;display:none;touch-action:manipulation!important}" +
    "#eagpanel *{touch-action:manipulation!important}" +
    "#eagpanel h3{margin:0 0 10px;font-size:18px}#eagpanel label{display:flex;justify-content:space-between;align-items:center;margin:9px 0;font-size:15px;gap:10px}" +
    "#eagpanel input[type=range]{width:55%}#eagpanel select{font-size:15px}#eagpanel button{font-size:16px;padding:8px 16px;margin:8px 8px 0 0;border-radius:6px;border:0}";
  document.head.appendChild(css);
  var ui = document.createElement("div"); ui.id = "eagtouch"; ui.dataset.mode = "gui";
  var held = {};          // toggle buttons state
  var buttons = [];       // {el, side, x, y, size, cls}
  function u() { return Math.min(innerWidth, innerHeight) * 0.11 * cfg.size / 100; }
  function mk(name, icon, cls, size, side, x, y, onDown, onUp) {
    var el = document.createElement("div"); el.className = "b " + cls;
    el.innerHTML = icon.indexOf("t:") === 0 ? "<span>" + icon.slice(2) + "</span>" : '<svg viewBox="0 0 24 24">' + ICON[icon] + "</svg>";
    function dn(e) { e.preventDefault(); e.stopPropagation(); onDown && onDown(el); }
    function up(e) { e.preventDefault(); e.stopPropagation(); onUp && onUp(el); }
    el.addEventListener("touchstart", dn, { passive: false });
    el.addEventListener("touchend", up, { passive: false });
    el.addEventListener("touchcancel", up, { passive: false });
    el.addEventListener("mousedown", dn); el.addEventListener("mouseup", up);
    ui.appendChild(el); buttons.push({ el: el, side: side, x: x, y: y, size: size });
    return el;
  }
  function holdKey(k) { return [function () { key(k, true); }, function () { key(k, false); }]; }
  function toggleKey(k) { return [function (el) { var on = !down[k]; key(k, on); el.classList.toggle("on", on); }, null]; }
  function holdMouse(b) { return [function () { var p = center(); mouse("mousedown", p[0], p[1], b); }, function () { var p = center(); mouse("mouseup", p[0], p[1], b); }]; }
  function tapBtn(fn) { return [fn, null]; }
  function add(name, icon, cls, size, side, x, y, h) { return mk(name, icon, cls, size, side, x, y, h[0], h[1]); }

  /* play-mode buttons */
  var jumpB = add("jump", "jump", "p", 1.25, "R", 0.5, 0.5, holdKey("jump"));
  var sneakB = add("sneak", "sneak", "p", 0.95, "R", 1.95, 0.55, toggleKey("sneak"));
  add("attack", "attack", "p", 1.05, "R", 0.55, 2.0, holdMouse(0));
  add("use", "use", "p", 1.05, "R", 1.85, 1.65, holdMouse(2));
  var flyB = add("fly", "fly", "p", 0.7, "L", 0.3, 3.6, tapBtn(function () { key("jump", true); setTimeout(function () { key("jump", false); setTimeout(function () { key("jump", true); setTimeout(function () { key("jump", false); }, 60); }, 80); }, 60); }));
  var sprintB = add("sprint", "sprint", "p", 0.7, "L", 0.3, 4.5, [function (el) { held.sprintBtn = !held.sprintBtn; key("sprint", held.sprintBtn); el.classList.toggle("on", held.sprintBtn); }, null]);
  add("pause", "pause", "p", 0.7, "R", 0.3, "T0", tapBtn(function () { tapKey("esc"); }));
  add("chat", "chat", "p", 0.7, "R", 1.15, "T0", tapBtn(function () { tapKey("chat"); }));
  add("inv", "inv", "p", 0.7, "R", 2.0, "T0", tapBtn(function () { tapKey("inv"); }));
  add("persp", "persp", "p", 0.7, "R", 2.85, "T0", tapBtn(function () { tapKey("f5"); }));
  add("drop", "drop", "p", 0.7, "R", 3.7, "T0", tapBtn(function () { tapKey("drop"); }));
  /* gui-mode buttons */
  add("close", "close", "g", 0.85, "R", 0.3, "T0", tapBtn(function () { tapKey("esc"); }));
  var shiftB = add("shift", "shift", "g", 0.85, "R", 1.35, "T0", [function (el) { var on = !down.shiftgui; key("shiftgui", on); el.classList.toggle("on", on); }, null]);
  var rmbB = add("rmb", "rmb", "g", 0.85, "R", 2.4, "T0", [function (el) { rmbMode = !rmbMode; el.classList.toggle("on", rmbMode); }, null]);
  /* extra gui-mode buttons: scrolling, keys for books / text fields / recipe lists */
  var scrollMode = false, lastX = 0, lastY = 0;
  function wheel(dy) {
    var c = cv(); if (!c) return;
    var ev = new WheelEvent("wheel", { bubbles: true, cancelable: true, view: window, clientX: lastX, clientY: lastY, deltaY: dy, deltaMode: 0 });
    c.dispatchEvent(ev);
  }
  add("wup", "t:▲", "g", 0.7, "R", 3.7, "T1.25", tapBtn(function () { wheel(-100); }));
  add("wdn", "t:▼", "g", 0.7, "R", 2.85, "T1.25", tapBtn(function () { wheel(100); }));
  var scrB = add("scr", "t:DRAG SCROLL", "g", 0.7, "R", 2.0, "T1.25", [function (el) { scrollMode = !scrollMode; el.classList.toggle("on", scrollMode); }, null]);
  add("pgup", "t:PG UP", "g", 0.7, "R", 1.15, "T1.25", tapBtn(function () { tapKey("pgup"); }));
  add("pgdn", "t:PG DN", "g", 0.7, "R", 0.3, "T1.25", tapBtn(function () { tapKey("pgdn"); }));
  add("enter", "t:ENTER", "g", 0.7, "R", 3.7, "T2.1", tapBtn(function () { tapKey("enter"); }));
  add("bksp", "t:BACK SPACE", "g", 0.7, "R", 2.85, "T2.1", tapBtn(function () { tapKey("bksp"); }));
  add("tab", "t:TAB", "g", 0.7, "R", 2.0, "T2.1", tapBtn(function () { tapKey("tab"); }));
  add("guiq", "t:DROP", "g", 0.7, "R", 1.15, "T2.1", tapBtn(function () { tapKey("drop"); }));
  add("guie", "t:E", "g", 0.7, "R", 0.3, "T2.1", tapBtn(function () { tapKey("inv"); }));
  add("arrl", "t:◀", "g", 0.7, "R", 3.7, "T2.95", tapBtn(function () { tapKey("left"); }));
  add("arrr", "t:▶", "g", 0.7, "R", 2.85, "T2.95", tapBtn(function () { tapKey("right"); }));
  add("arru", "t:↑", "g", 0.7, "R", 2.0, "T2.95", tapBtn(function () { tapKey("up"); }));
  add("arrd", "t:↓", "g", 0.7, "R", 1.15, "T2.95", tapBtn(function () { tapKey("down"); }));
  /* mode switch, always visible: use it if the buttons ever show the wrong set (e.g. a mod GUI) */
  add("swap", "t:SWAP", "", 0.6, "L", 0.3, "T2.5", tapBtn(function () { setMode(mode === "gui" ? "play" : "gui"); }));
  /* always */
  var gearB = add("gear", "gear", "", 0.6, "L", 0.3, "T1.6", tapBtn(function () { panel.style.display = panel.style.display === "block" ? "none" : "block"; }));
  var rmbMode = false;
  KEYS.shiftgui = KEYS.sneak;

  /* joystick visuals */
  var stBase = document.createElement("div"), stKnob = document.createElement("div");
  stBase.className = "st base"; stKnob.className = "st knob"; ui.appendChild(stBase); ui.appendChild(stKnob);

  /* hotbar zones */
  var zones = [];
  for (var i = 0; i < 9; i++) (function (idx) {
    var z = document.createElement("div"); z.className = "z p";
    function dn(e) { e.preventDefault(); e.stopPropagation(); tapKey("d" + (idx + 1)); }
    z.addEventListener("touchstart", dn, { passive: false }); z.addEventListener("mousedown", dn);
    ui.appendChild(z); zones.push(z);
  })(i);

  /* settings panel */
  var panel = document.createElement("div"); panel.id = "eagpanel";
  panel.innerHTML = "<h3>Touch controls</h3>" +
    '<label>Look sensitivity<input type="range" min="30" max="300" data-k="sens" data-m="100"></label>' +
    '<label>Button size<input type="range" min="60" max="150" data-k="size"></label>' +
    '<label>Button opacity<input type="range" min="20" max="100" data-k="opacity"></label>' +
    '<label>Hold to mine (ms)<input type="range" min="150" max="800" step="10" data-k="hold"></label>' +
    '<label>Joystick<select data-k="stick"><option value="dynamic">Floating</option><option value="fixed">Fixed</option></select></label>' +
    '<label>Tap on world<select data-k="tap"><option value="place">Place / use</option><option value="attack">Attack</option></select></label>' +
    '<label>Left-handed layout<input type="checkbox" data-k="left"></label>' +
    '<label>Auto-sprint (push stick fully)<input type="checkbox" data-k="autosprint"></label>' +
    '<label>Hotbar tap size (GUI scale)<select data-k="gui"><option value="0">Auto</option><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option></select></label>' +
    '<label>Show hotbar tap zones<input type="checkbox" data-k="zones"></label>' +
    '<div><button data-a="reset">Reset</button><button data-a="close">Done</button></div>';
  ui.appendChild(panel);
  function syncPanel() {
    panel.querySelectorAll("[data-k]").forEach(function (el) {
      var k = el.dataset.k, m = +el.dataset.m || 1;
      if (el.type === "checkbox") el.checked = !!cfg[k]; else el.value = el.type === "range" ? cfg[k] * m : cfg[k];
    });
  }
  panel.addEventListener("input", function (e) {
    var el = e.target, k = el.dataset.k; if (!k) return;
    var m = +el.dataset.m || 1;
    cfg[k] = el.type === "checkbox" ? el.checked : (el.type === "range" ? +el.value / m : (k === "gui" ? +el.value : el.value));
    save(); layout();
  });
  panel.addEventListener("click", function (e) {
    var a = e.target.dataset && e.target.dataset.a;
    if (a === "close") panel.style.display = "none";
    if (a === "reset") { for (var k in DEF) cfg[k] = DEF[k]; save(); syncPanel(); layout(); }
  });
  ["touchstart", "touchend", "touchmove"].forEach(function (t) { panel.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });

  function layout() {
    var U = u(), W = innerWidth, H = innerHeight;
    ui.style.setProperty("--op", cfg.opacity / 100); ui.style.setProperty("--u", U + "px");
    ui.classList.toggle("zones", !!cfg.zones);
    buttons.forEach(function (b) {
      var sz = b.size * U, side = b.side;
      if (cfg.left) side = side === "R" ? "L" : "R";
      var el = b.el.style;
      el.width = el.height = sz + "px";
      el.left = el.right = el.top = el.bottom = "auto";
      el[side === "R" ? "right" : "left"] = b.x * U + "px";
      if (typeof b.y === "string") el.top = ((0.25 + (parseFloat(b.y.slice(1)) || 0)) * U) + "px"; else el.bottom = b.y * U + "px";
    });
    /* hotbar zones (Minecraft GUI: 182x22 hotbar, 20px slots, bottom centre) */
    var cvs = cv(), sc;
    var cssW = cvs ? cvs.clientWidth : W, cssH = cvs ? cvs.clientHeight : H;
    var pxW = cvs ? cvs.width : W, pxH = cvs ? cvs.height : H, ratio = cvs && pxW ? cssW / pxW : 1;
    if (+cfg.gui > 0) sc = Math.min(+cfg.gui, 1000); else { sc = 1; while (pxW / (sc + 1) >= 320 && pxH / (sc + 1) >= 240) sc++; }
    var s = sc * ratio, x0 = (cssW - 182 * s) / 2 + (cvs ? cvs.getBoundingClientRect().left : 0), yb = cvs ? cvs.getBoundingClientRect().bottom : H;
    zones.forEach(function (z, i) {
      z.style.left = (x0 + 3 * s + i * 20 * s) + "px"; z.style.width = (20 * s) + "px";
      z.style.top = (yb - 22 * s) + "px"; z.style.height = (22 * s) + "px";
    });
  }
  var mode = "gui";
  function releaseAll() {
    for (var k in down) if (down[k]) { key(k, false); }
    held.sprintBtn = false; sprintB.classList.remove("on"); sneakB.classList.remove("on"); shiftB.classList.remove("on"); rmbMode = false; rmbB.classList.remove("on");
    if (btnMask) { var p = center(); [0, 1, 2].forEach(function (b) { if (btnMask & (1 << b)) mouse("mouseup", p[0], p[1], b); }); }
    for (var id in tr) endTouch(+id, tr[id]); tr = {};
    stBase.style.display = stKnob.style.display = "none";
  }
  function setMode(m) { if (m === mode) return; releaseAll(); mode = m; ui.dataset.mode = m; layout(); }
  var panelWasOpen = false;

  /* ---------- touch routing on the game area ---------- */
  var tr = {};            // touch id -> state
  var stick = null;       // active stick id
  var R = function () { return 1.1 * u(); };
  function inUI(t) {
    if (ui.contains(t)) return true;
    var c = cv();
    return !(t === c || (t.classList && t.classList.contains("_eaglercraftX_wrapper_element")));
  }
  function stickUpdate(st, x, y) {
    var dx = x - st.ox, dy = y - st.oy, r = R(), d = Math.hypot(dx, dy);
    if (d > r) { dx *= r / d; dy *= r / d; d = r; }
    var nx = dx / r, ny = dy / r, dead = 0.28;
    key("W", ny < -dead); key("S", ny > dead); key("A", nx < -dead); key("D", nx > dead);
    key("sprint", !!held.sprintBtn || (cfg.autosprint && ny < -0.96));
    stKnob.style.left = (st.ox + dx - 0.45 * u()) + "px"; stKnob.style.top = (st.oy + dy - 0.45 * u()) + "px";
  }
  function stickShow(st) {
    var r = R(), b = u() * 0.9;
    stBase.style.display = stKnob.style.display = "block";
    stBase.style.width = stBase.style.height = (2 * r) + "px";
    stBase.style.left = (st.ox - r) + "px"; stBase.style.top = (st.oy - r) + "px";
    stKnob.style.width = stKnob.style.height = b + "px";
  }
  function onStart(e) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (inUI(t.target)) continue;
      e.preventDefault();
      if (mode === "gui") {
        var n = Object.keys(tr).length;
        if (n === 0 && scrollMode) {
          tr[t.identifier] = { role: "scroll", ly: t.clientY, acc: 0 };
          lastX = t.clientX; lastY = t.clientY;
          mouse("mousemove", t.clientX, t.clientY, 0, 0, 0);
        } else if (n === 0) {
          lastX = t.clientX; lastY = t.clientY;
          tr[t.identifier] = { role: "gui", btn: rmbMode ? 2 : 0, lx: t.clientX, ly: t.clientY };
          mouse("mousemove", t.clientX, t.clientY, 0, 0, 0);
          mouse("mousedown", t.clientX, t.clientY, tr[t.identifier].btn);
        } else if (n === 1) {
          tr[t.identifier] = { role: "gui2" };
          mouse("mousemove", t.clientX, t.clientY, 0, 0, 0);
          mouse("mousedown", t.clientX, t.clientY, 2); mouse("mouseup", t.clientX, t.clientY, 2);
        }
      } else {
        var left = t.clientX < innerWidth * 0.42;
        if (left && stick === null && (cfg.stick === "dynamic" || Math.hypot(t.clientX - (cfg.left ? innerWidth - 2.2 * u() : 2.2 * u()), t.clientY - (innerHeight - 2.6 * u())) < 1.6 * u())) {
          var st = { role: "stick", ox: t.clientX, oy: t.clientY };
          if (cfg.stick === "fixed") { st.ox = cfg.left ? innerWidth - 2.2 * u() : 2.2 * u(); st.oy = innerHeight - 2.6 * u(); }
          tr[t.identifier] = st; stick = t.identifier; stickShow(st); stickUpdate(st, t.clientX, t.clientY);
        } else if (!left || cfg.stick === "fixed" || stick !== null) {
          var lk = { role: "look", x: t.clientX, y: t.clientY, sx: t.clientX, sy: t.clientY, t0: performance.now(), moved: false, mining: false };
          lk.timer = setTimeout(function (s) { return function () { if (!s.moved) { s.mining = true; var p = center(); mouse("mousedown", p[0], p[1], 0); } }; }(lk), cfg.hold);
          tr[t.identifier] = lk;
        }
      }
    }
  }
  function onMove(e) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i], s = tr[t.identifier]; if (!s) continue;
      e.preventDefault();
      lastX = t.clientX; lastY = t.clientY;
      if (s.role === "scroll") { s.acc += s.ly - t.clientY; s.ly = t.clientY; while (Math.abs(s.acc) >= 30) { wheel(s.acc > 0 ? 100 : -100); s.acc -= s.acc > 0 ? 30 : -30; } }
      else if (s.role === "gui") { s.lx = t.clientX; s.ly = t.clientY; mouse("mousemove", t.clientX, t.clientY, 0, 0, 0); }
      else if (s.role === "stick") stickUpdate(s, t.clientX, t.clientY);
      else if (s.role === "look") {
        var dx = t.clientX - s.x, dy = t.clientY - s.y; s.x = t.clientX; s.y = t.clientY;
        if (!s.moved && Math.hypot(t.clientX - s.sx, t.clientY - s.sy) > 12) { s.moved = true; if (!s.mining) clearTimeout(s.timer); }
        var p = center();
        mouse("mousemove", p[0], p[1], 0, dx * cfg.sens, dy * cfg.sens);
      }
    }
  }
  function endTouch(id, s) {
    if (!s) return;
    if (s.role === "gui") { mouse("mouseup", s.lx || 0, s.ly || 0, s.btn); }
    else if (s.role === "stick") { key("W", false); key("A", false); key("S", false); key("D", false); key("sprint", !!held.sprintBtn); stick = null; stBase.style.display = stKnob.style.display = "none"; }
    else if (s.role === "look") {
      clearTimeout(s.timer);
      var c = center();
      if (s.mining) mouse("mouseup", c[0], c[1], 0);
      else if (!s.moved && performance.now() - s.t0 < 300) click(cfg.tap === "attack" ? 0 : 2);
    }
  }
  function onEnd(e) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i], s = tr[t.identifier]; if (!s) continue;
      e.preventDefault();
      if (s.role === "gui") { s.lx = t.clientX; s.ly = t.clientY; }
      endTouch(t.identifier, s); delete tr[t.identifier];
    }
  }
  var opt = { capture: true, passive: false };
  window.addEventListener("touchstart", onStart, opt);
  window.addEventListener("touchmove", onMove, opt);
  window.addEventListener("touchend", onEnd, opt);
  window.addEventListener("touchcancel", onEnd, opt);
  ["gesturestart", "gesturechange", "gestureend"].forEach(function (g) { document.addEventListener(g, function (e) { e.preventDefault(); }); });
  window.addEventListener("resize", layout); window.addEventListener("orientationchange", function () { setTimeout(layout, 300); });
  /* the game's canvas appears after load; re-layout when it does */
  var tries = 0, iv = setInterval(function () { if (cv() || ++tries > 120) { clearInterval(iv); layout(); } }, 500);
  setInterval(layout, 2000);

  function attach() { if (!ui.isConnected) document.documentElement.appendChild(ui); }
  attach(); syncPanel(); layout();
  setInterval(attach, 1000);
  window.__eagTouch = { cfg: cfg, get mode() { return mode; }, layout: layout, down: down };
})();

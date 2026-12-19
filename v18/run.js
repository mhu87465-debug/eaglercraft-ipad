// Loads EaglercraftX 1.8 from wherever this script is hosted (jsDelivr, GitHub Pages, ...), with visible progress.
(function () {
  var s = document.currentScript;
  var base = (s && s.src) ? s.src.replace(/[^\/?#]*([?#].*)?$/, "") : "";
  var box = document.createElement("div");
  box.style.cssText = "position:fixed;left:0;top:0;right:0;padding:16px;color:#fff;background:#000;font:16px sans-serif;z-index:99999";
  (document.body || document.documentElement).appendChild(box);
  function say(t) { box.textContent = t; }
  say("Starting…");
  var gl = document.createElement("canvas").getContext("webgl2");
  if (!gl) { say("This browser has no WebGL 2, so Eaglercraft 1.8 cannot run here (needs iPadOS 15 or newer)."); return; }
  function get(u, label) {
    return fetch(base + u).then(function (r) {
      if (!r.ok) throw new Error(u + " HTTP " + r.status);
      var total = +r.headers.get("content-length") || 0, got = 0, parts = [], dec = new TextDecoder();
      if (!r.body || !r.body.getReader) return r.text();
      var rd = r.body.getReader();
      return (function pump() {
        return rd.read().then(function (x) {
          if (x.done) { parts.push(dec.decode()); return parts.join(""); }
          got += x.value.length; parts.push(dec.decode(x.value, { stream: true }));
          say("Downloading " + label + "… " + (got / 1048576).toFixed(1) + (total ? " / " + (total / 1048576).toFixed(1) : "") + " MB");
          return pump();
        });
      })();
    });
  }
  get("index.html", "page").then(function (h) {
    return get("bundle.b64", "game").then(function (b) { return [h, b]; });
  }).then(function (a) {
    say("Starting game… (this can take a minute)");
    var html = a[0].split("@@BUNDLE@@").join(a[1]); a[1] = null;
    setTimeout(function () { document.open(); document.write(html); document.close(); }, 50);
  }).catch(function (e) { say("Could not load game: " + e); });
})();

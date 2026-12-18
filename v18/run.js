// Loads EaglercraftX 1.8 from wherever this script is hosted (jsDelivr, GitHub Pages, ...).
(function () {
  var s = document.currentScript;
  var base = (s && s.src) ? s.src.replace(/[^\/?#]*([?#].*)?$/, "") : "";
  function get(u) { return fetch(base + u).then(function (r) { if (!r.ok) throw new Error(u + " HTTP " + r.status); return r.text(); }); }
  Promise.all([get("index.html"), get("bundle.b64")]).then(function (a) {
    var html = a[0].split("@@BUNDLE@@").join(a[1]); a[1] = null;
    document.open(); document.write(html); document.close();
  }).catch(function (e) { document.body.textContent = "Could not load game: " + e; });
})();

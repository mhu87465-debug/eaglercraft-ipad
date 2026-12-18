// Loads the lite game from wherever this script is hosted (jsDelivr, GitHub Pages, ...).
// The game package is stored as two parts (each small enough for jsDelivr) and joined here.
(function () {
  var s = document.currentScript;
  var base = (s && s.src) ? s.src.replace(/[^\/?#]*([?#].*)?$/, "")
    : "https://cdn.jsdelivr.net/gh/mhu87465-debug/eaglercraft-ipad@main/lite/";
  function get(u, t) { return fetch(base + u).then(function (r) { if (!r.ok) throw new Error(u + " HTTP " + r.status); return r[t](); }); }
  Promise.all([get("index.html", "text"), get("lite.epw.part1", "arrayBuffer"), get("lite.epw.part2", "arrayBuffer")]).then(function (a) {
    var url = URL.createObjectURL(new Blob([a[1], a[2]], { type: "application/octet-stream" }));
    var html = a[0].replace('assetsURI = "lite.epw"', 'assetsURI = "' + url + '"');
    document.open(); document.write(html); document.close();
  }).catch(function (e) { document.body.textContent = "Could not load game: " + e; });
})();

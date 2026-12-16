// Loads the game from wherever this script is hosted (e.g. jsDelivr), since
// jsDelivr serves .html as plain text and can't run the page directly.
(function () {
  var s = document.currentScript;
  var base = (s && s.src) ? s.src.replace(/[^\/?#]*([?#].*)?$/, "")
    : "https://cdn.jsdelivr.net/gh/mhu87465-debug/eaglercraft-ipad@main/";
  fetch(base + "index.html").then(function (r) {
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.text();
  }).then(function (html) {
    html = html.replace("<head>", '<head><base href="' + base + '">');
    document.open(); document.write(html); document.close();
  }).catch(function (e) { document.body.textContent = "Could not load game: " + e; });
})();

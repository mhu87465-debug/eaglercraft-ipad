# Eaglercraft 26.2 (split build)

Run it with **GitHub Pages**: repo Settings -> Pages -> Deploy from branch -> `main` / root.
Then open `https://<your-user>.github.io/<repo>/`.

`index.html` is the page (about 8 MB, textures inline). The game code and sounds are in `payload/`,
each file under 20 MB. It must be served over http(s), not opened from disk.

Note: jsDelivr serves HTML as plain text, so it can host `payload/` but cannot run `index.html`.

## Run from jsDelivr
jsDelivr serves `.html` as plain text, so use the loader. Save `play.html` anywhere and open it, or on any page run:

    var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/gh/mhu87465-debug/eaglercraft-ipad@main/run.js';document.body.appendChild(s)

The repo must be public for jsDelivr to serve it.

## Lite version (Minecraft 1.6.4 modpack, much lighter)
`lite/` holds the lite build. Use `lite/play.html` (loads it from jsDelivr), or on any page:

    var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/gh/mhu87465-debug/eaglercraft-ipad@main/lite/run.js';document.body.appendChild(s)

The full 26.2 build is on the `full-26.2` branch (kept off `main` because jsDelivr refuses packages over 50 MB).

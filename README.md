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

## Touch controls (lite)
`lite/` now has built-in iPad/phone controls (`lite/touch.js`, inlined in `lite/index.html`): tap-to-click menus and inventory/crafting, left-side joystick, drag-to-look, tap to place / hold to mine, jump/sneak/sprint/fly/attack/use buttons, pause/chat/inventory/perspective/drop, shift-click and right-click toggles, hotbar taps, and a Bedrock-style settings panel (gear button: sensitivity, size, opacity, joystick style, left-handed, auto-sprint). Tested in emulated Chromium only. Add `?touch=1` to force on.

**Note:** the large 26.2 build was moved to the `full-26.2` branch, because jsDelivr refuses packages over 50 MB and it blocked the lite files. `main` is lite only.

## Plain EaglercraftX 1.8 (no mods) — `v18/`
Unmodded EaglercraftX 1.8 (u37 offline build, from a third-party mirror), much lighter than the modpack. Same touch controls, rendered at 1x. Embed `v18/run.js`.

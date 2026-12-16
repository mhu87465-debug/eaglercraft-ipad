# Eaglercraft 26.2 (split build)

Run it with **GitHub Pages**: repo Settings -> Pages -> Deploy from branch -> `main` / root.
Then open `https://<your-user>.github.io/<repo>/`.

`index.html` is the page (about 8 MB, textures inline). The game code and sounds are in `payload/`,
each file under 20 MB. It must be served over http(s), not opened from disk.

Note: jsDelivr serves HTML as plain text, so it can host `payload/` but cannot run `index.html`.

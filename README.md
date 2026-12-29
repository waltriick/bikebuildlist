# BikeBuildList

An overview of bike parts, builds and tools as an installable web app: https://waltriick.github.io/bikebuildlist/

The parts are stored only in the browser of the device. They are not in this repository.

Only "Search web" for a photo goes online: it sends the words in the search field to the public product search of four bike shops (`SHOPS` and `BLUE_LUG` in `source/ios.js`).

## Files

| File | What it is |
|---|---|
| `base.css` | what computer and app have in common |
| `web.css` | the reduced look on a computer |
| `ios.css` | the Apple look on phones and tablets |
| `icons/` | all symbols and logos. `icon-app.svg` is the original of the app icon, `icon-tab.svg` the logo in the browser tab |
| `icon-*.png` | the same two as pictures, because iOS does not take SVG for the app icon |
| `source/template.html` | the page and its basic functions |
| `source/ios.js` | gestures, tab bar and animations of the app |
| `test/` | trial: the app behind the status bar, with its own storage. `python3 source/build.py` builds only this, with `source/ios.css`. `--release` builds the app itself, too |
| `source/sw.js` | makes the app work offline |
| `source/build.py` | puts everything together |
| `source/xlsx.mini.min.js` | reads Excel files (SheetJS Community Edition, Apache 2.0) |

`index.html`, `sw.js` and `manifest.webmanifest` in the main folder are built. Do not edit them, change the files above and run:

    python3 source/build.py

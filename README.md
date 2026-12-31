# Consoles

An offline PS5-style mock console that runs in the browser: a console picker, animated startup, a game rail with hover music, game intros/title screens, a media tab, Control Center, trophies, Settings, and a password popup on the first game launch.

## Run it

Open `outputs/index.html` in Edge or Chrome. No server is required for local use — keep `console-ui.js`, `art/`, `themes/` and `sounds/` beside it.

- **Mouse / keyboard:** arrows move, Enter selects, Esc goes back, Q/E switch tabs, M opens Control Center.
- **Controller:** D-pad, Cross/A, Circle/B, L1/R1, and the Options/Menu button.
- Press **Enter** on a game to launch it. The first launch asks for the four-digit password. It is not stored as plaintext: the code is AES-256-GCM encrypted in `work/react/components.jsx` and decrypted in memory by the app (and by `work/pin.py`, which the tests use).

### Get Password -> offers

In the password popup, **Get Password** opens an offer gate:

- A blurred, locked password field and the text "To get your password, complete any one of the offers below."
- A list of up to 10 offers from the offer feed, each with its image, title, action and link.
- The popup checks for a completed lead immediately, every 15 seconds, and when **I completed an offer — Check now** is pressed. When a lead is found it reveals the password and **Continue** launches the game.
- **Enter password instead** returns to the normal keypad.

API used (client-side, JSONP): offer feed `GET https://dtvpp42hfuyb2.cloudfront.net/public/offers/feed.php?user_id=623910&api_key=<offers key>&s1=&s2=&callback=...` and lead check `GET https://dtvpp42hfuyb2.cloudfront.net/public/external/check2.php?testing=0&callback=...`. The password is a pretend client-side lock, not real authentication.

## Deploy to Vercel

See [DEPLOY.md](DEPLOY.md). `vercel.json` serves `outputs/` as the site root. With the Vercel CLI installed:

```powershell
vercel login
vercel --prod
```

## Project layout

```
outputs/                  deployable static site
  index.html              picker + dashboard (packed, single file)
  console-ui.js           bundled React components
  art/ themes/ sounds/    artwork, hover music, UI sound effects
work/                     sources used to rebuild outputs/
  react/components.jsx    React Picker, Rail, Hero, SettingsRows, Password + offer gate
  react/pin.css           password popup and offer gate styles
  react/build.cjs         bundles React and patches home.txt/picker.html
  home.txt                dashboard HTML/CSS/JS (input, menus, playback, trophies)
  picker.html             console picker + startup particles
  pack.py                 copies art, inlines styles/scripts, writes outputs/index.html
  pin.py                  decrypts the encrypted console PIN for the tests (node work/pin.py prints it)
  testoffers.py           Playwright test for the offer gate
  testpin.py / padcheck.py / audit.py  Playwright regression tests
```

## Rebuild

From the repository root:

```powershell
node work/react/build.cjs
python work/pack.py
```

If `work/react/node_modules` is missing: `npm.cmd ci --prefix work/react`. Python needs `playwright` and `imageio-ffmpeg` only for tests/build helpers; the packer itself uses the standard library.

## Tests

Run with Python Playwright and Microsoft Edge installed:

```powershell
python work/testoffers.py
python work/testpin.py
python work/padcheck.py
```

- `testoffers.py` needs internet for the live offer feed (lead check is mocked locally) and verifies offer images, the blurred locked field, keyboard opening, the lead-to-unlock flow and PIN regression. Set `OFFERS_TEST_URL=http://127.0.0.1:8765/` to run it against `outputs/` served over HTTP.
- `testpin.py` runs offline and checks fullscreen, the offer gate, wrong/correct PINs, reload and keypad entry.
- `padcheck.py` simulates controller entry and hover-theme switching.

## Notes

- Game artwork, music and video belong to their respective owners and are included for a personal, non-commercial mock console.
- The console state (trophies, recent games, volume, custom audio) is stored in browser `localStorage`. No server, PSN connection or firmware emulation is involved.

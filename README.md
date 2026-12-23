# Dawnblades

[Play Dawnblades](https://girianshiido.github.io/dawnblades/)

An incremental game about collecting Light in a sky full of spirits. The battles are a visual measure of your production. No health management, defeat or mandatory quests.

* Tap the landscape, choose **Strike** or press Space to earn Light. Hire Kael at 8 Light.
* Invest in three heroes, buy levels in bulk and forge eight upgrades. Output doubles at each 15-level milestone.
* Collect six spirit companions and change your three-note refrain to specialize in taps, passive production or chest rewards.
* Activate **Overdrive** for a temporary fourfold multiplier.
* Earn 85,000 Light in one run to unlock **Rebirth**. Crystals permanently increase production and buy six types of gifts. Your best ten-second tap rate becomes an automatic echo in later runs.
* Visit four islands across sixteen stages before looping through a harder sky.

Progress is saved in this browser. Use Settings to export or import a JSON save, adjust music and effects or reduce motion. Offline production is capped at eight hours. After a successful first load the service worker caches the game for offline use.

## Development

Serve this directory over HTTP using `python3 -m http.server 8000`. Run `node --test engine.test.js` with Node 20 or later. No build step or external runtime dependencies. Change the cache version in sw.js with each release.

The original theme was sequenced for harp, piano, flute and strings and rendered using FluidSynth and TimGM6mb. Original character and landscape art was generated for this game. Nunito and Lora are bundled with their SIL Open Font Licenses in art/.

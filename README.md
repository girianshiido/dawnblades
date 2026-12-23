# Dawnblades

[Play Dawnblades](https://girianshiido.github.io/dawnblades/)

An incremental sky adventure about earning Light, forging stronger heroes, and carrying the echoes of previous runs into a new dawn.

## Combat and growth

* Kael starts at level 1. Spend 8 Light to upgrade him. Hire Mira and Syl and buy levels individually or in bulk. Production doubles at every 15th level.
* Your team generates Light continuously. Its power builds up until **Focus** fills, when the field leader strikes for everyone. Only impacts remove HP. Levels accelerate Focus, and excess damage carries over to the next spirit.
* Tap the landscape, choose **Strike** or press Space. A manual hit grants Light and 10 Focus. During the last 1.25 seconds of a spirit’s windup, **Counter** interrupts it, triples the direct damage and grants 30 Focus instead. Enemy hits delay the next auto attack. Stored power and Light are safe.
* Each level raises maximum HP. Tap the Focus display to switch leaders. Reserves recover 2% of their maximum HP each second, and a counter heals the leader for 20%. At zero HP, a teammate takes over. A hero recovers in 1, 2, 4 and then 8 minutes after successive KOs. Rebirth resets the penalty. A KO hero produces no Light. If a team of one or two falls, each **Rally** tap removes five seconds from the nearest recovery. Three simultaneous KOs trigger **Game Over** and stop all progress, including offline play. Unsaved progress is lost.
* Arrange three recruited heroes’ notes in **Echoes**, including repeats. The last note of each three-tap phrase triggers Sunbreak, Moonwell or Starfall. The order also determines your continuous bonus. Activate **Overdrive** for a temporary fourfold production multiplier.
* Defeat dragons for Drake scales. Use them in **Forge** for stronger taps, better income or richer chests. Reclaim and reassign them freely during a run. Bond with one of six spirits to channel its specialty.
* Earn 85,000 Light and defeat three dragons for the first **Rebirth**. Later runs raise the targets and grant more crystals. Spending Light leaves the run total intact. Crystals raise production permanently and buy six types of gifts. Your best ten seconds of tapping power an automatic echo in later runs. Explore four islands across sixteen stages before looping through a harder sky.

## Saving and loading

* **New Game** starts over with Kael. It asks before replacing an autosave.
* **Quick Save** writes to a separate slot immediately. That slot survives New Game, rebirth, defeat and automatic saves. Each manual Quick Save replaces the previous one.
* Tap the wing emblem to save and return to the title. **Load Game** shows both slots and supports JSON import. Autosave applies elapsed offline time. Quick Save resumes at the saved moment. Loading either slot makes it the active autosave.
* After **Game Over**, choose **Load Game** to restore the last playable autosave, your Quick Save or an exported file. Defeat leaves the saved HP, KO timers and enemy damage intact. The autosave resumes at its saved moment without repeating the elapsed time that led to defeat. If the last hero is about to take a lethal hit, tap **Counter** to resume. Older saves already containing three KOs cannot be resumed.

## Play offline

Progress is saved in this browser. Use Settings to export or import a JSON save, adjust music and effects or reduce motion. Version 1 saves migrate automatically. Offline progress is capped at eight hours.

After the first successful load the game is cached. Choose **Install** to add it to your device. **Update** checks for new releases and glows when one is ready to apply.

## Development

Serve this directory over HTTP using `python3 -m http.server 8000`. Run `node --test engine.test.js` with Node 20 or later. No build step or external runtime dependencies. Change the cache version in sw.js with each release.

The original score *Skyward* is an orchestral loop in 6/8 rendered with FluidSynth and MuseScore General HQ. The SoundFont is not distributed with this game. Original character poses, spirits and landscape art were generated for Dawnblades. Nunito and Lora are bundled with their SIL Open Font Licenses in art/.

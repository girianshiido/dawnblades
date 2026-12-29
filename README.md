# Dawnblades 3.1

[Play Dawnblades](https://girianshiido.github.io/dawnblades/)

An incremental sky adventure about earning Light, forging stronger heroes, and carrying the echoes of previous runs into a new dawn.

## Combat and growth

- Kael starts at level 1. Spend 8 Light to upgrade him. Hire Mira and Syl and buy levels individually or in bulk. Production doubles at every 15th level. Hiring keeps the current leader unless that leader is KO. Tap a portrait or the Focus display to choose the leader.
- Conscious heroes generate Light continuously. Its power builds up until **Focus** fills, when the field leader strikes for everyone. Only impacts remove enemy HP. Levels accelerate Focus, and excess damage carries over with the new enemy's modifiers.
- Tap the landscape, choose **Strike** or press Space. A manual hit grants Light and Focus. **Guard** (G) has a four-second cooldown. Use it during the warning to halve the next hit, or in the last 0.60 seconds for a perfect parry, which cancels the blow, heals 12% of the leader's maximum HP and deals a retaliation. An early Guard wastes its cooldown. Strike never parries.
- Each level raises maximum HP. Reserves recover 2.5% of maximum HP each second. At zero HP, a teammate takes over. A hero recovers in 1, 2, 4 and then 8 minutes after successive KOs. A KO hero produces no Light and cannot buy levels, including via auto-buy. Head Start levels are deferred until recovery.
- During the first stage, a downed solo or duo can use **Rally** to shorten recovery by five seconds. Afterwards a wipe of any recruited party triggers **Game Over** in active combat. Menus pause combat and production. Offline and after 20 seconds without input, the party retreats to camp before the last lethal blow. Camp preserves earnings, enemy HP, wounds and remaining KO time and suspends the expedition until you resume. The enemy starts a new windup when you return to battle.
- Enemy damage is reduced and the Guard warning is wider. Each conscious hero earns battle XP when a spirit falls (more XP in deeper stages and for dragons). Mastery rank is the integer part of sqrt(XP / 12). Each rank adds 4% to that hero's maximum HP and production; XP and purchased levels are kept on retreat and reset on Rebirth.
- **Retreat & train** is an explicit choice after Game Over, from the atlas or from a save slot. Lose 25% of current unspent Light and restart one stage back with a recovered party. All hero levels, XP, Forge purchases, goals, gifts, recorded scales, crystals and KO history stay. No minimum payment is needed.
- Practice loops the destination stage without inflicting HP damage or advancing the map. Enemy blows still delay Focus at half strength. Practice keeps normal passive Light and XP and awards half-value chests. Repeat dragons cannot grant extra scales or rebirth crystal bonuses. Open the atlas and choose **Resume expedition** to start the practice stage in normal combat. Training can continue offline for up to eight hours. 
- Arrange three notes in **Echoes**, including repeats. First note: Kael adds Focus, Mira mends the leader, Syl charges Overdrive. Second note: Kael wards against the next blow, Mira heals reserves, Syl marks the finisher for 35% additional Light and damage. Third note triggers Sunbreak, Moonwell or Starfall. The order also determines the continuous bonus.
- Each spirit has a speciality. The Fox has a narrow warning, the Owl drains more Focus, the Guardian absorbs normal damage but finishers and parries pierce its armour, the Titan attacks heavily with a longer warning, and the Drake becomes more dangerous below half HP.
- Each region changes tactics. Blossom Shrine grants a ward when you rotate leaders and improves reserve healing. Emberfall Keep discounts Forge items but increases enemy damage. Palace of Stars amplifies finishers and echoes.
- Defeat dragons for Drake scales. Use them in **Forge** for stronger taps, better income or richer chests. Reclaim and reassign scales during a run. Forge upgrades unlock with records. Bond with one of six spirits to channel its specialty. Aether Drake's Rebirth multiplier accrues in proportion to damage actually dealt while bonded and is banked on each dragon's defeat.
- Earn 85,000 Light and defeat three dragons for the first **Rebirth**. Later runs raise the targets and grant more crystals. Spending Light leaves the run total intact. Crystals raise production permanently and buy six types of gifts. Your best ten seconds of tapping power an automatic echo in later runs.
- Dawn paths unlock at Rebirths 1, 3 and 6. Choose one before defeating the first dragon of each run (also accessible from the Crystal shop). Vanguard improves guard, Wayfarer supports passive output and recovery, Artificer favours the economy, and Starcaller strengthens echoes and Overdrive. From the sixth Rebirth, road memory accelerates familiar stages well behind the record set in earlier runs. After one full circuit (96 kills), configurable **Forge automation** unlocks. It spends up to a quarter of the wallet per second, respecting the chosen priority and unlock gates.

## Saving and loading

- **New Game** starts over with Kael. It asks before replacing an autosave.
- **Quick Save** writes to a separate slot immediately. That slot survives New Game, rebirth, defeat and automatic saves. Each manual Quick Save replaces the previous one.
- Tap the wing emblem to save and return to the title. **Load Game** shows both slots and supports JSON import. Autosave applies elapsed offline time. Quick Save resumes at the saved moment. Loading either slot makes it the active autosave.
- After **Game Over**, choose **Retreat & train** to recover the actual fallen party with a setback, or **Load Game** to restore the last playable autosave, Quick Save or an export. The fallen party is kept separately until you choose a new game, recovery or a load. An autosave before the final blow remains intact, and the Load Game menu also offers retreat directly from either save slot. If the last hero is about to take a lethal hit, time waits for Guard or Strike; the atlas remains available for retreat.
- Version 1, 2 and 3 saves migrate while retaining their progress. Previously defeated saves can be recovered with the same retreat penalty. Older defeats marked by the preceding autosave are recoverable from that save.

## Play offline

Progress is saved in this browser. Use Settings to export or import a JSON save, adjust music and effects or reduce motion. Offline expeditions are capped at eight hours and stop at camp before fatal defeat. After the first successful load the game is cached. Choose **Install** to add it to your device. **Update** checks for new releases and glows when one is ready to apply.

## Development

Serve this directory over HTTP using `python3 -m http.server 8000`. Run `node --test engine.test.js` with Node 20 or later. No build step or external runtime dependencies. Change the cache version in sw.js with each release.

The original score _Skyward_ is an orchestral loop in 6/8 rendered with FluidSynth and MuseScore General HQ. The SoundFont is not distributed with this game. Original character poses, spirits and landscape art were generated for Dawnblades. Nunito and Lora are bundled with their SIL Open Font Licenses in art/.

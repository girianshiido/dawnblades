# Dawnblades 3.3.0

[Play Dawnblades](https://girianshiido.github.io/dawnblades/)

An incremental sky adventure about earning Light, forging stronger heroes, and carrying the echoes of previous runs into a new dawn.

## Combat and growth

- Kael starts at level 1. Spend 8 Light to upgrade him. Hire Mira and Syl and buy levels individually or in bulk. Production doubles at every 15th level. Hiring keeps the current leader unless that leader is KO. Every recruited hero is visible in a stable formation; the actual attacker steps forward and returns, and KO allies remain visible in an exhausted pose. Enemy hits and damage markers target the actual victim. Tap a portrait or the Focus display to choose the leader.
- Conscious heroes generate Light continuously. Its power builds up until **Focus** fills, when the field leader strikes for everyone. Only impacts remove enemy HP. Levels accelerate Focus, and excess damage carries over with the new enemy's modifiers.
- Tap the landscape, choose **Strike** or press Space. A manual hit grants Light and Focus. **Guard** (G) has a four-second cooldown. Use it during the warning to halve the next hit, or in the last 0.60 seconds for a perfect parry, which cancels the blow, heals 12% of the leader's maximum HP and deals a retaliation. An early Guard wastes its cooldown. Strike never parries.
- Each level raises maximum HP. Reserves recover 2.5% of maximum HP each second. At zero HP, a teammate takes over. A hero recovers in 1, 2, 4 and then 8 minutes after successive KOs. A KO hero produces no Light and cannot buy levels, including via auto-buy. Head Start levels are deferred until recovery.
- During the first stage, a downed solo or duo can use **Rally** to shorten recovery by five seconds. Afterwards a wipe of any recruited party triggers **Game Over** in active combat. Menus pause combat and production. Offline and after 20 seconds without input, the party retreats to camp before the last lethal blow. Camp preserves earnings, enemy HP, wounds and remaining KO time and suspends the expedition until you resume. The enemy starts a new windup when you return to battle.
- Enemy damage is reduced and the Guard warning is wider. Each conscious hero earns battle XP when a spirit falls (more XP in deeper stages and for dragons). Mastery rank is the integer part of sqrt(XP / 12). Each rank adds 4% to that hero's maximum HP and production; XP and purchased levels are kept on retreat and reset on Rebirth.
- After Game Over only, **Accept Defeat** returns one stage, spends 25% of current unspent Light, and revives all recruited heroes. Keep purchased levels, XP, Forge purchases, goals, gifts, recorded scales, crystals and KO history. No minimum payment. Combat resumes normally and earlier encounters yield normal Light and XP. Previously earned scales and Drake crystal bonus cannot be earned twice. No safe practice mode.
- Overdrive grants ×4 production for 12 seconds plus unlocked duration bonuses. Charging is completely disabled while it is active. A separate 15-second cooldown starts on expiry; upgrades accelerate charging but cannot bypass that lock.
- Twelve unique regions, each spanning two stages, cycle after stage 24. Thirty species with three evolutionary forms, distinct timings and power, rare gilded encounters with +40% chest rewards, and varied bosses. Six spirit archetypes still define bonds and tactical behavior. The first six encounters keep their original core balance.
- The battlefield uses a fixed camera scale for all 30 species, sized once against the complete bestiary and viewport. Twelve terrain-specific floor anchors and contact shadows ground terrestrial creatures and the entire party. Only true flying enemies hover. The 30 species all use four illustrated states (idle, anticipation, attack and recoil), independently tuned trajectories, impact and dissolving defeat effects. Attack preparation aligns with the guard warning. Enemy name, HP and tactical warning have a reserved HUD above the maximum creature height.

- Arrange three notes in **Echoes**, including repeats. First note: Kael adds Focus, Mira mends the leader, Syl charges Overdrive. Second note: Kael wards against the next blow, Mira heals reserves, Syl marks the finisher for 35% additional Light and damage. Third note triggers Sunbreak, Moonwell or Starfall. The order also determines the continuous bonus.
- Each spirit has a speciality. The Fox has a narrow warning, the Owl drains more Focus, the Guardian absorbs normal damage but finishers and parries pierce its armour, the Titan attacks heavily with a longer warning, and the Drake becomes more dangerous below half HP.
- Each region changes tactics. Blossom Shrine grants a ward when you rotate leaders and improves reserve healing. Emberfall Keep discounts Forge items but increases enemy damage. Palace of Stars amplifies finishers and echoes.
- Defeat dragons for Drake scales. Use them in **Forge** for stronger taps, better income or richer chests. Reclaim and reassign scales during a run. Forge upgrades unlock with records. Bond with one of six spirits to channel its specialty. Aether Drake's Rebirth multiplier accrues in proportion to damage actually dealt while bonded and is banked on each dragon's defeat.
- Earn 85,000 Light and defeat three dragons for the first **Rebirth**. Later runs raise the targets and grant more crystals. Spending Light leaves the run total intact. Crystals raise production permanently and buy six types of gifts. Your best ten seconds of tapping power an automatic echo in later runs.
- Dawn paths unlock at Rebirths 1, 3 and 6. Choose one before defeating the first dragon of each run (also accessible from the Crystal shop). Vanguard improves guard, Wayfarer supports passive output and recovery, Artificer favours the economy, and Starcaller strengthens echoes and Overdrive. From the sixth Rebirth, road memory accelerates familiar stages well behind the record set in earlier runs. At stage 17 (96 kills), configurable **Forge automation** unlocks. It spends up to a quarter of the wallet per second, respecting the chosen priority and unlock gates.

## Saving and loading

- **New Game** starts over with Kael. It asks before replacing an autosave.
- **Quick Save** writes to a separate slot immediately. That slot survives New Game, rebirth, defeat and automatic saves. Each manual Quick Save replaces the previous one.
- Tap the wing emblem to save and return to the title. **Load Game** shows both slots and supports JSON import. Autosave applies elapsed offline time. Quick Save resumes at the saved moment. Loading either slot makes it the active autosave.
- The title offers New Game and Load Game. After **Game Over**, choose **Load Game** or **Accept Defeat**. Loading is exact; a lethal saved encounter may immediately kill the party. The fallen expedition is stored separately so the progress made before death remains available in Load Game after refresh. Quick Save is never overwritten by the penalty.
- Saves from versions 1–4 migrate to schema 5 without losing purchases, XP or recorded progression. Old safe-practice saves resume ordinary combat at their saved encounter with no second penalty. The attack clock is rescaled for the new enemy timing.


## Play offline

Progress is saved in this browser. Use Settings to export or import a JSON save, adjust music and effects or reduce motion. Double-tap and pinch zoom are disabled within the game; ordinary scrolling and rapid strikes remain available. Offline expeditions are capped at eight hours and stop at camp before fatal defeat. After the first successful load the game is cached. Choose **Install** to add it to your device. **Update** checks for new releases and glows when one is ready to apply.

## Development

Serve this directory over HTTP using `python3 -m http.server 8000`. Run `npm test` with Node 20 or later for engine and battlefield geometry checks. No build step or external runtime dependencies. Change the cache version in sw.js with each release.

Four original directly generated instrumental audio tracks (title, journey, boss, rebirth) replace the former FluidSynth loop. Eight original generated sound-effect clips cover sword strikes, magic, impacts, parries, defeat, purchase, Overdrive and dragon roars. Mira uses a filtered and slowed magic cue. Playback has variation and a polyphony limit; brief boss encounters do not interrupt the soundtrack. Original character poses, spirits and landscape art were generated for Dawnblades. Each of the 30 enemies has a packed 2×2 WebP atlas; all 30 atlases and three KO poses are cached for offline play. Nunito and Lora are bundled with their SIL Open Font Licenses in art/.

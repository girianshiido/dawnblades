# Dawnblades 3.4.2

[Play Dawnblades](https://girianshiido.github.io/dawnblades/)

An incremental sky adventure about earning Light, forging stronger heroes, and carrying the echoes of previous runs into a new dawn.

## Combat and growth

- Kael starts at level 1; recruit Mira and Syl and buy levels individually or in bulk. Production doubles at every 15th level. All recruited heroes are visible in a fixed formation. Automatic strikes rotate among conscious heroes; the defensive leader remains in charge of incoming hits. A hired hero joins the automatic refrain unless the player has customized it.
- Conscious heroes generate Light continuously, but only actual impacts remove HP. Strike (or Space) adds Light and damage; a measured strike grants extra Focus and Overdrive at most once per 0.85 seconds. Refrains grant a bonus (Solo: +50% focused output, or +100% with just one recruited hero; Duet: +25% taps; Harmony: +75% hero output; Rhapsody: +30% output and +60% chests). Kael protects, Mira heals and Syl marks or charges; ward and reserve healing share a 3s technique cooldown. Auto Arrange restores the default formation.
- Guard (G) has a four-second cooldown. Guard during a warning to halve the next hit; a perfect parry in the final 0.6s cancels the blow, heals the leader, retaliates, charges Overdrive and exposes armoured foes for four seconds. Strike never parries. Overdrive multiplies production by four, cannot charge while active and locks for at least 15s or its full duration, whichever is greater.
- HP rises with levels; reserves recover 2.5% max HP/sec. KOs last 1, 2, 4 and then 8 minutes. KO heroes neither produce nor upgrade; deferred Head Start levels apply on recovery. Solo/duo can Rally during stage 1. Thereafter a wipe of the recruited party causes Game Over.
- **No absent progression.** Hidden or closed games pause battle, Light, upgrades, XP, enemy timers, pending contacts and ordinary HP recovery. Existing KO countdowns alone use elapsed time when the game returns. A defeated party stays defeated regardless of time away. Menus pause combat. PWA cached assets still allow active play without an internet connection.
- Accept Defeat after Game Over returns one stage, spends 25% of current Light and revives the party. Keep levels, mastery, earned Light, Forge items, recorded seals, crystals and KO history. Each conscious hero earns battle XP when a foe falls; mastery rank is floor(sqrt(XP / 12)), boosting max HP and output by 4% per rank. Earlier fights yield XP and Light without repeating seals or bonded crystal rewards.
- 12 realms × 2 stages × 6 fights, 30 species, three evolution forms and occasional Gilded foes (+60% loot, stronger/faster). Species now have actual combat mechanics: regeneration after a break in contact, swift blows, Focus drain, armour exposure, enraged heavy blows, venom reducing the victim's output, spectres resisting repeated attackers, alternating dragon sweep/breath, Phoenix phase II and astral Overdrive drain. Evolved forms intensify their mechanics.
- Rebirth requires earned Light and the **furthest boss count reached in that run**, even after setback. Extra bosses increase crystal reward by 20% each. The first ten targets advance to stages 3, 5, 7, 9, 11, 13, 15, 18, 21 and 24. Growth softens beyond stage 15; later targets grow progressively. The old 1850-fight hard stop is removed. Older saves preserve earned rewards and convert late enemy HP damage proportionally; veteran target indices are aligned to their highest region. From Rebirth 2, road memory accelerates familiar early stages. Permanent gifts, path, bonds and custom refrain survive Rebirth; acquired levels, mastery, Forge and seals reset.
- Forge seals can be redistributed freely. Spirit bonding grants different bonuses and retains ranks across runs. Guiding Star now supports Balanced, ROI, Milestones, Survival and Recruit Team with 0/20/40% wallet reserve. Forge automation unlocks at 96 clears and ranks affordable purchases by benefit and chosen priority.
- The fixed camera, grounded heroes, illustrated 30-monster attack atlases, and battle effects are preserved. The next realm is preloaded; a decoded image replaces the old landscape with a short crossfade. The current and next realm’s monster atlases are downloaded and decoded in encounter order, with bounded parallelism and a 12-atlas LRU. Initial entry waits for the landscape and first enemy; if an unexpected sprite load is slow, combat waits with the previous image visible until the decoded replacement is ready. Failed requests retry automatically. Game language: English.

## Saving and loading

- **New Game** starts over with Kael. It asks before replacing an autosave.
- **Quick Save** writes to a separate slot immediately. That slot survives New Game, rebirth, defeat and automatic saves. Each manual Quick Save replaces the previous one.
- Tap the wing emblem to save and return to the title. **Load Game** shows both slots and supports JSON import. Both slots resume precisely at the saved combat state; only existing KO countdowns have elapsed. Queued contacts retain their remaining active time. Loading either slot makes it the active autosave.
- The title offers New Game and Load Game. After **Game Over**, choose **Load Game** or **Accept Defeat**. Loading is exact; a lethal saved encounter may immediately kill the party. The fallen expedition is stored separately so the progress made before death remains available in Load Game after refresh. Quick Save is never overwritten by the penalty.
- Older saves migrate to schema 6 without losing purchases, XP or recorded progression. Old safe-practice saves resume ordinary combat at their saved encounter with no second penalty. The attack clock is rescaled for the new enemy timing.


## Install and play without a connection

Progress is saved in this browser. Use Settings to export or import a JSON save, adjust music and effects or reduce motion. Double-tap and pinch zoom are disabled within the game; ordinary scrolling and rapid strikes remain available. No combat or economic progression happens while the game is hidden or closed; KO countdowns alone elapse. After the first successful load the game is cached. Choose **Install** to add it to your device. **Update** checks for new releases and glows when one is ready to apply.

## Development

Serve this directory over HTTP using `python3 -m http.server 8000`. Run `npm test` with Node 20 or later for engine, battlefield geometry and landscape and creature image loading checks. No build step or external runtime dependencies. Change the cache version in sw.js with each release.

Four original directly generated instrumental audio tracks (title, journey, boss, rebirth) replace the former FluidSynth loop. Eight original generated sound-effect clips cover sword strikes, magic, impacts, parries, defeat, purchase, Overdrive and dragon roars. Mira uses a filtered and slowed magic cue. Playback has variation and a polyphony limit; brief boss encounters do not interrupt the soundtrack. Original character poses, spirits and landscape art were generated for Dawnblades. Each of the 30 enemies has a packed 2×2 WebP atlas; all 30 atlases and three KO poses are cached for offline play. Nunito and Lora are bundled with their SIL Open Font Licenses in art/.

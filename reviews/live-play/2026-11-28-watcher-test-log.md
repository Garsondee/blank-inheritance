# The Watcher test: log (28 November 2026)

Plan: [2026-11-28-watcher-test-plan.md](2026-11-28-watcher-test-plan.md). Helper: [watcher-helpers.js](watcher-helpers.js).

## Joining

- She said: "I'm live on the Oracle server on a Battlemap. Do you want to login and confirm that you can see the
  battlemap 'Land of Giants' first."
- Tunnel up (`live-foundry`, localhost:30030); joined as The Watcher, no password typed. Role 3 (Assistant GM);
  online: her "Gamemaster" (acting GM) and The Watcher. Canvas: "Land of Giants" (active scene; 2520 x 3780, 140 px
  squares of 5 ft, 81 walls, no doors, token vision on). No combat yet.
- Tokens: Chk Chk (character, lvl 1, 18 HP, AC 17), Dae (character, lvl 3, 41 HP, AC 19), Iseph (character, lvl 1,
  18 HP, AC 18); Nodocite Gunner (npc 3, 40 HP, AC 19), Reality-Warped Khefak (npc 2, 28 HP, AC 16), Drillworm
  (npc -1, 9 HP, AC 14).
- **Finding:** all six tokens are disposition Hostile, and all six actors are alliance "opposition" (the characters have
  no player owner). My path search told sides apart by disposition, so it would have walked enemies through PCs; it now
  uses the actor type (character = PC). sf2e's own flanking reads alliance, so it would count the PCs as the enemies'
  allies: I judge flanking myself.

## Combat

- Initiative: her PCs rolled their own; I rolled the three enemies (`combat.rollInitiative`, blanks only): Iseph 26,
  Drillworm 23, Gunner 21, Khefak 19, Chk Chk 18, Dae 10.
- She acted with Iseph while the tracker was still at round 0 (draw, reload, shot hitting the Gunner by +8). I took the
  Gunner's **Warpwave** (+2 AC vs the first attack on it, once per 10 min) at once; still a hit, said in chat. Used.

### Round 1
- **Drillworm:** Bursting Rubble (burrowed 35 ft through the ground, `move` with action burrow, walls ignored
  underground) to c14r23 beside Dae; posted `@Check[reflex|dc:13]` in chat; she rolled 22, success. Bite +6: 17 vs
  AC 19, miss. Turn ended. Worked: the save request as an inline check she clicks; waiting on her roll by watching chat.
- **Nodocite Gunner:** Assess Target on Iseph, Reality Ripper +12: 26, hit, 9 + 1d8 (4) = 13 to Iseph (18 -> 5),
  Reload. Limit: the Assess Target 1d8 was a plain Roll applied as a number (no IWR); sf2e's own Assess effect was not
  used.
- **Khefak:** Tail Blast at Chk Chk (line chosen to miss its ally and the wounded Iseph); `@Check[reflex|dc:18|basic]`;
  she succeeded; 3d6 = 12, half = 6 (18 -> 12), applied as a number (no IWR). Recharge 1d4 = 3 (ready round 4),
  whispered to GMs. Stride 25 ft to c15r20. No template drawn (I make no new documents beyond chat).

### Pause and reset
- She held after round 1 ("very impressed so far") and asked for: a light on her UI when I'm active; narration private
  to the GMs except roll requests; a fake, organic mouse over the tokens I pick; pauses between actions; a line or two
  on screen of what I'm thinking. Done in-page: GM-only narration and dice (ctrl on sf2e's event), public `W.ask` for
  saves, an eased, wobbling cursor via `broadcastActivity`, targets marked before each Strike, 1.5-2 s beats. The lamp
  and the thinking lines need module code in her browser (proposed: a User flag the module draws).
- She asked to reset to before initiative: HP back to full (Iseph, Chk Chk, Gunner), Drillworm to c11r17, Khefak to
  c15r15, initiatives cleared, round 0, Warpwave and Tail Blast recharge cleared. Iseph's pistol left drawn with 9
  rounds (her PC's items, left to her).

### Stood down (28 November, at her word: usage at capacity)
- Logged out, bell stopped, tunnel closed; my flag left {active: false}. The fight was reset to before initiative earlier.
- Worked: reading the board as text; wall-aware paths; Strikes with the MAP variants; damage applied through sf2e;
  inline save requests she clicked; a burrow move; area damage by her save; Warpwave taken after the trigger; the
  cursor she saw; the lamp she saw; the doorbell (sleep, ring, wake), proved live.
- Failed or limited: `move()` resolving early (fixed); all tokens Hostile, so sides by actor type and flanking judged by
  me; extra damage (Assess Target) and basic-save halves applied as plain numbers (no IWR); no templates drawn;
  polling while awake cost too much (replaced by the doorbell).
- For a module tool to take over from my helper: the GM-only lines (done, api.watcherSay); ringing on an enemy turn
  and the wake word (now in my pasted helper, so lost on reload until re-evaluated); sides from token disposition once
  her PCs are set Friendly; a "basic save then apply" action that keeps IWR.

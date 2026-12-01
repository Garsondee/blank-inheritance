/**
 * Blank Inheritance — module entry point.
 *
 * Thin on purpose: this file only wires Foundry's hook lifecycle to the
 * real logic, which lives in ./core/ (pure, Foundry-free, unit-tested in
 * plain Node — see test/) and ./foundry/ (the Foundry-touching adapter).
 * See design/testing-strategy.md for why the split exists and what each
 * side is and isn't allowed to do.
 *
 * It also applies the campaign's visual identity (design/visual-identity.md):
 * module.json loads the stylesheets declaratively, and foundry/theme.mjs adds
 * the body classes that gate them plus the SVG filter definitions the
 * redaction bars need. Both are switchable per client from module settings.
 *
 * Run the diagnostic test sync from the "Blank Inheritance: Run Test Sync"
 * macro this script creates on first load (GM only), or from the console:
 *   await game.modules.get("blank-inheritance").api.runDiagnosticTestSync()
 */

import { deriveFoundryId, contentHash } from "./core/ids.mjs";
import {
  runDiagnosticTestSync,
  runRealContentSync,
  createTestSyncMacroIfMissing,
  createRealSyncMacroIfMissing
} from "./foundry/sync.mjs";
import { registerThemeSettings, applyTheme } from "./foundry/theme.mjs";
import { registerDossierBand } from "./foundry/dossier-band.mjs";
import { mountCommandBar, refreshCommandBar } from "./foundry/command-bar.mjs";
import { PlayerBar } from "./foundry/player-bar.mjs";
import { DirectorBar } from "./foundry/director-bar.mjs";
import { installDeckFitting, noteRoll, resetActionPips, spendActionsFor } from "./foundry/deck.mjs";
import { registerRollEcho } from "./foundry/roll-echo.mjs";
import { registerWatcherLamp, watcherPlan, watcherSay } from "./foundry/watcher-lamp.mjs";
import { registerDisplay } from "./foundry/display.mjs";
import { useDeckAction } from "./foundry/rolls.mjs";
import { commsDraft, commsQueue, commsReply, commsThread, commsTyping, registerComms, startComms } from "./foundry/comms.mjs";
import { registerReactionWindow, watcherFlash, watcherOffer } from "./foundry/reaction-window.mjs";
import { loadSessionLog } from "./foundry/session-log.mjs";
import { checkStorageRoot } from "./foundry/storage-check.mjs";
import { ensureIntelVault, writeAuthoredProfile } from "./foundry/social-store.mjs";
import { ensureStageVault, summonToStage, syncStage, writeAuthoredCast } from "./foundry/stage.mjs";
import { syncCameraToScene } from "./foundry/stage-camera.mjs";
import { buildStageDemoScenes, createStageDemoMacroIfMissing } from "./foundry/stage-demo.mjs";
import { buildSceneSet, quarantineStrayScenes, retireDuplicateScenes, retireOrphanedScenes, retireTemporaryScenes } from "./foundry/scene-build.mjs";
import { ensureWorldSyncMacro, registerWorldSyncSettings, runWorldSync, startWorldSync } from "./foundry/world-sync.mjs";
import { registerPaletteKeybinding, registerPaletteSettings, toggleDirectorPalette } from "./foundry/director-palette.mjs";
import { announceCastChange, primeStingCache } from "./foundry/sting.mjs";
import { checkForSplash, forceDismissSplash, primeSplashCache, registerSplashSettings } from "./foundry/splash.mjs";
import { mountBook, openBook, refreshBook, registerBookSettings, resetBookCache, toggleBook } from "./foundry/book.mjs";
import { drawTrackers, registerTrackerSettings } from "./foundry/improv-kit.mjs";
import { openStorySoFar } from "./foundry/story-so-far.mjs";
import {
  cancelCityDeparture,
  cityState,
  goCityDeparture,
  openCityDeparture,
  reassignCityPlayer,
  registerCityConversation,
  registerCitySettings
} from "./foundry/city-state.mjs";
import { registerChoicePromptConversation, registerChoicePromptSettings, syncChoicePromptWindow } from "./foundry/choice-prompt.mjs";
import { registerCheckConsoleConversation, registerCheckConsoleSettings, syncCheckConsoleWindows } from "./foundry/check-console.mjs";
import { registerPawnGuards } from "./foundry/city-pawns.mjs";
import { repairActorOwnership } from "./foundry/ownership-repair.mjs";
import { mountCityLayer, onCityPan, onCityTokenMoved, refreshCityLayer } from "./foundry/city-layer.mjs";
import { openInductionTerminal, createInductionTerminalMacroIfMissing, registerInductionSettings } from "./foundry/induction-terminal.mjs";
import { arriveAtSoundLevels, registerSoundLevels } from "./foundry/sound-levels.mjs";
import { registerInductionSocket } from "./foundry/induction-relay.mjs";
import { suppressFirstLoginUserConfig } from "./foundry/first-login.mjs";
import { ensureLandingScene } from "./foundry/landing-scene.mjs";
import {
  advanceSegment,
  ensureDowntimeVault,
  registerCampaignSettings,
  registerCampaignSocket,
  writePrivateCommitment
} from "./foundry/campaign-state.mjs";
import {
  createEquipmentPanelMacroIfMissing,
  registerEquipmentSettings,
  registerEquipmentSocket
} from "./foundry/equipment-state.mjs";
import { openEquipmentPanel, refreshEquipmentPanel } from "./foundry/equipment-panel.mjs";
import { mountPhone, refreshPhoneLog } from "./foundry/phone.mjs";
import { createDemoMacroIfMissing, mountDemoRunner, toggleDemoRunner } from "./foundry/demo-runner.mjs";
import { createTravelTestMacroIfMissing, placeTestFixturesOnWesternEdge } from "./foundry/travel-test-fixtures.mjs";
import { mountConsoleWindow, refreshConsoleWindow } from "./foundry/console-window.mjs";
import { createDirectorPanelMacroIfMissing, openDirectorPanel, refreshDirectorPanel } from "./foundry/director-panel.mjs";
import { createApprovalsDeskMacroIfMissing, openApprovalsDesk } from "./foundry/approvals-desk.mjs";
import { registerAdminSettings } from "./foundry/admin-actions.mjs";
import { registerAutopilotHooks, registerAutopilotSettings } from "./foundry/admin-autopilot.mjs";
import { createAdminMacroIfMissing, openAdminPanel, refreshAdminPanel } from "./foundry/admin-panel.mjs";
import { watchAdminPanel } from "./foundry/admin-button.mjs";
import { registerSceneCloseSettings, openSceneCloseDialogue } from "./foundry/scene-close.mjs";
import { registerChatExportHooks } from "./foundry/chat-export.mjs";
import { installAudioEngine, registerAudioSettings, registerAudioSocket } from "./foundry/audio-engine.mjs";
import { onCastRevealed, onSegmentChanged, registerAudioDirectorSettings, registerAudioTriggers, runCue } from "./foundry/audio-director.mjs";
import { installMusicEngine, registerMusicEngineSettings } from "./foundry/music-engine.mjs";
import { syncAudioPlaylists } from "./foundry/audio-playlists.mjs";
import { loadAudio, refreshAudio } from "./foundry/audio-store.mjs";
import { mountSoundDesk, refreshSoundDesk, toggleSoundDesk } from "./foundry/sound-desk.mjs";
import { registerAudioEnricher } from "./foundry/audio-enricher.mjs";
import { ensureBronzeTokenRingStyle } from "./foundry/token-ring-style.mjs";
import { healStuckTiles } from "./foundry/tile-resilience.mjs";
import { registerTravelCameraHook } from "./foundry/travel-camera.mjs";
import { registerSceneRetry } from "./foundry/scene-retry.mjs";
import { registerTravelTrailHook } from "./foundry/travel-trail.mjs";
import { mountSessionRail, noteSceneActivated, refreshSessionRail, registerSessionRailSettings } from "./foundry/session-rail.mjs";
import { playOpeningForTable, registerOpeningSocket, registerOpeningTitleSettings } from "./foundry/opening-titles.mjs";
import { registerSceneCurtain } from "./foundry/scene-curtain.mjs";
import { playersWhoCanBrowseFiles } from "./core/file-exposure.mjs";
import { registerNotebook, startNotebook } from "./foundry/notebook.mjs";
import { registerObjectives, remountObjectives, startObjectives } from "./foundry/objectives.mjs";
import { createLocationEditorMacroIfMissing, openLocationEditor, registerLocationEditorHooks } from "./foundry/location-editor.mjs";
import { registerLocationDrawKeybindings, registerLocationDrawLayer } from "./foundry/location-draw-layer.mjs";
import { reloadStages, startMusicPresenceSync, startStagecraftBridge } from "./foundry/stagecraft-bridge.mjs";
import { registerRoomsSettings } from "./foundry/rooms/live.mjs";
import { registerRoomsPlaces } from "./foundry/rooms/places.mjs";
import { redrawRooms, startRooms, showRooms, backToStage, openRound as openRoomsRound, go as roomsGo, deskNow } from "./foundry/rooms/table.mjs";
import { openRoomsDesk } from "./foundry/rooms/desk.mjs";
import { characterOf } from "./foundry/player-character.mjs";

const MODULE_ID = "blank-inheritance";

Hooks.once("init", () => {
  // Must happen during init, before canvas.mjs builds the layer stack from
  // CONFIG.Canvas.layers -- registering later would build the Campaign Map
  // scene's canvas with no locationDraw layer in it at all.
  registerLocationDrawLayer();
  registerLocationDrawKeybindings();
  registerLocationEditorHooks();
  const mod = game.modules.get(MODULE_ID);
  // writeAuthoredProfile is exposed rather than only called from a pipeline
  // because nothing yet carries an authored socialProfile from data/npcs into
  // the vault. The store is finished and so, now, is the first tranche of
  // content: nine recurring NPCs across Episodes One and Two have real Facts
  // and Attitudes (data/npcs/*.json, guarded by
  // test/tier2-npc-social-profiles.test.mjs). This is how one gets seeded by
  // hand until a sync step carries them automatically.
  if (mod) {
    mod.api = {
      // The display's F keys run a deck action through this, from the macro SET makes (foundry/display.mjs, 2026-11-30).
      useDeckAction,
      // The comms device's messages, for the Watcher Live Play Agent (agreed 30 Nov 2026, the notes folder's
      // interface-agent/casio/PHASE-3-COMMS.md): its queue, a thread's history, a reply as the thread's character
      // (the keeper decides whether it may), the replying mark and the draft the GMs see.
      commsQueue,
      commsThread,
      commsReply,
      commsTyping,
      commsDraft,
      // The live-play agent publishes its lamp through this (foundry/watcher-lamp.mjs): lines to the GMs only.
      watcherSay,
      // ... its plan log (GMs only), the reaction flash (everyone) and the React or Pass window (the PC's owners and the
      // GMs): foundry/watcher-lamp.mjs and foundry/reaction-window.mjs, Ingram 2026-11-28.
      watcherPlan,
      watcherFlash,
      watcherOffer,
      runDiagnosticTestSync,
      runRealContentSync,
      deriveFoundryId,
      contentHash,
      applyTheme,
      ensureIntelVault,
      writeAuthoredProfile,
      // No control writes a private commitment yet -- the vault and the socket
      // delivery are finished, the GM-side authoring UI is not. Exposed the
      // same way and for the same reason as writeAuthoredProfile above.
      writePrivateCommitment,
      advanceSegment,
      // Staging is GM-authored content with no authoring UI yet, exactly like
      // writeAuthoredProfile above. buildStageDemoScenes also has its own
      // macro; this is the console-friendly way in.
      buildStageDemoScenes,
      writeAuthoredCast,
      summonToStage,
      // Six temporary, clearly-marked test PCs for verifying map travel end
      // to end (#175) — a diagnostic aid, not a production feature. Has its
      // own macro too; exposed here the same way buildStageDemoScenes is.
      placeTestFixturesOnWesternEdge,
      // The GM Book (design/gm-book.md): the GM's script, Episodes One and Two and the night's rests. It replaced the
      // Scene Runner (D097, bd bi-jrj). openBook(episodeId, sceneId) is the once-per-session action.
      openBook,
      toggleBook,
      openStorySoFar,
      // Session-zero character creation (design/induction-terminal.md).
      // Deliberately not auto-mounted on ready -- the "opens automatically
      // for a characterless user" trigger isn't built yet, so this is the
      // manual, once-per-player way in until it is. No isGM gate: any user,
      // including the GM previewing it, may open this.
      openInductionTerminal,
      // Kit Issue's inventory UI (GitHub #139). Opened from the macro
      // foundry/equipment-state.mjs creates and from a content link on the
      // Kit Issue journal page -- see that file's MACRO_SOURCE_ID comment.
      // No isGM gate: every player opens the same panel, acting as themselves.
      openEquipmentPanel,
      // Scene cueing (design/foundry-module-design.md §7). GM-only, enforced
      // inside openDirectorPanel itself.
      openDirectorPanel,
      // The Approvals Desk (design/approvals-desk.md, issue #170). GM-only,
      // enforced inside openApprovalsDesk itself.
      openApprovalsDesk,
      // The admin panel: reset to the start, stand-in players, and the other
      // unusual things a GM testing alone needs (foundry/admin-panel.mjs).
      openAdminPanel,
      // Rooms mode (design/stagecraft/rooms.md), the prototype: the GM's desk and its keys, for the console and the rig, until
      // the Book Agent's page carries them. Nothing shows while the world's rooms setting is off.
      rooms: { openDesk: openRoomsDesk, show: showRooms, back: backToStage, round: openRoomsRound, go: roomsGo, desk: deskNow, redraw: redrawRooms },
      // The GM's notepad (design/session-notes.md): the "Session notes" macro calls this.
      openSessionNotes: async () => (await import("./foundry/book.mjs")).openBook().then((book) => book?.showNotes()),
      // The Location Editor (design/location-editor.md): drawing and
      // authoring data/locations/*.json inside Foundry. GM-only, enforced
      // inside openLocationEditor itself.
      openLocationEditor,
      // The scene-close dialogue (design/ux-doctrine.md §10.3a). Reachable
      // from the Director's panel's own button; exposed here too for the
      // same "console access alongside the UI trigger" reason every other
      // panel on this API already is.
      openSceneCloseDialogue,
      // The Sound Desk (design/audio-system.md). `syncAudioPlaylists` is the
      // once-per-library-change build step, exposed the same way the sync
      // macros are; the rest is the console-friendly way into what the desk's
      // own controls do, and what a macro or a journal link calls.
      toggleSoundDesk,
      syncAudioPlaylists,
      loadAudio,
      refreshAudio,
      runCue,
      // The real Scene set (data/campaign/scene-set.json): the landing scene,
      // one per beat of the story, the rooms inside them, and the campaign map
      // they are reached from. Idempotent -- running it twice changes nothing.
      buildSceneSet,
      retireTemporaryScenes,
      retireOrphanedScenes,
      retireDuplicateScenes,
      quarantineStrayScenes,
      // Everything above and the content sync, in order, reported once: what
      // the world does by itself at GM login and whenever a new deploy lands
      // (foundry/world-sync.mjs). This is the "Update the World" macro's own
      // call, and the way to force it from the console.
      runWorldSync,
      // One search box for everything a GM can do, Ctrl+K. Half of it is our
      // own machinery, half is Foundry's own; the group that sorts first is
      // the one for when the table went somewhere nobody wrote down.
      toggleDirectorPalette,
      // The opening titles on every screen (foundry/opening-titles.mjs). The
      // session rail's Opening key and the Palette call this; GM-only, and it
      // asks first unless called with { confirm: false }.
      playOpeningForTable,
      // The demo/walkthrough runner's own macro calls this directly
      // (ideas/entries/ui-demo-walkthrough-system.json) -- the console-
      // friendly way in, same reason every other panel is on this API too.
      toggleDemoRunner,
      // Departures on The City (design/world-map-destinations.md). The
      // GM Book opens and resolves them itself; these are the console
      // way in, for a departure nobody authored.
      openCityDeparture,
      goCityDeparture,
      cancelCityDeparture,
      reassignCityPlayer,
      cityState
    };
  }

  // Settings must be registered during init. The stylesheets themselves are
  // loaded declaratively from module.json's `styles`; this only controls the
  // body classes that gate them.
  registerThemeSettings();
  registerPaletteSettings();
  registerPaletteKeybinding();
  // The party notebook: the N key, and the hooks that keep it (and its harvest
  // export) current. Every client, because every player writes in it.
  registerNotebook();
  // Objectives (design/objectives.md, D057): the tracker's own settings, the O and J keys, and the hooks that keep
  // the tracker, the Journal and the harvest export current. Every client.
  registerObjectives();

  // The campaign clock is a world setting, so its onChange fires on EVERY
  // client -- which is what makes a segment transition arrive at the whole
  // table at once instead of only where it was clicked. The day ring turning
  // is also one of the audio director's own trigger events (the segment
  // ceremony's sound cue, ux-doctrine §7a) -- fired from here rather than
  // from inside campaign-state.mjs, which knows nothing about audio.
  registerCampaignSettings((moment) => {
    refreshCommandBar();
    onSegmentChanged(moment).catch((err) => console.error("Blank Inheritance | Could not fire the segment audio cue:", err));
  });

  // The mix every client shares (world) and the mixer's own kill switch
  // (client). Registered in init like every other setting; the nodes
  // themselves cannot exist until the audio contexts do -- see ready below.
  registerAudioSettings(() => refreshSoundDesk());
  registerAudioDirectorSettings(() => refreshSoundDesk());
  // The dynamic-music engine (design/dynamic-music.md): off by default (its own
  // dynamicMusic setting manages install/uninstall itself on change), so nothing
  // here makes a sound until a GM turns it on.
  registerMusicEngineSettings();

  // `@Cue[...]` links in journals and chat. Registered in init because
  // enrichers have to exist before any content is enriched.
  registerAudioEnricher();

  // The travel camera (design note: foundry/travel-camera.mjs's own
  // header) — every connected client's own view follows the crossing,
  // driven by the SAME updateToken event Foundry already sends everyone
  // for the marker's own movement, not a second, parallel broadcast.
  registerTravelCameraHook();

  // The Directorate band over every sf2e character sheet (foundry/dossier-band.mjs; Ingram, 2026-11-26).
  registerDossierBand();

  // Every check rolled anywhere goes into the session log, once, from the acting GM (foundry/roll-echo.mjs).
  registerRollEcho();

  // The live-play agent's lamp and its line or two of thought, on GM screens only (foundry/watcher-lamp.mjs;
  // Ingram, 2026-11-28).
  registerWatcherLamp();
  registerReactionWindow();

  // The deck's display, the glass panel where the hotbar was: its per-person mode and its lamps' pictures
  // (foundry/display.mjs; Ingram, 2026-11-30).
  registerDisplay();
  registerComms();

  // A scene switch a slow screen dropped while still drawing the last scene gets one retry when it is ready
  // (foundry/scene-retry.mjs; QA Q1, 2026-11-24).
  registerSceneRetry();

  // The travel trail (foundry/travel-trail.mjs) — same updateToken event,
  // same reasoning: a real line behind and ahead of every in-motion token,
  // coloured by its own real mode per hop.
  registerTravelTrailHook();

  // No onChange here on purpose -- see foundry/splash.mjs#registerSplashSettings's
  // own comment for why this one world setting doesn't need one.
  registerSplashSettings();

  // Which episode is open, which scene inside it, and which beats have
  // happened. All GM-written, all world-scoped: what the table did is a fact
  // about the campaign, not about one browser.
  // The GM Book's run state and its one visible per-browser preference, its width (design/gm-book.md §3, §6).
  registerBookSettings();
  // Trackers (design/improv-kit.md §3): one world setting the GM writes and every screen draws as a strip.
  registerTrackerSettings();

  // Departures on The City: the one GM-written world setting every screen
  // redraws from, and the guards that stop a player moving a pawn by hand
  // (Ingram, 2026-09-28: "the only way to move their tokens is via our
  // system"). Guards are client-side hooks, so every client registers them.
  registerCitySettings(() => {
    refreshCityLayer().catch((err) => console.error("Blank Inheritance | City layer refresh failed:", err));
    refreshBook();
  });
  registerPawnGuards();

  // A choicePoint put to the table (Ingram, 2026-10-04): the open question and
  // each player's pick, one GM-written world setting. A player's window follows
  // it on every client; the GM Book shows the GM the live picks.
  registerChoicePromptSettings(() => {
    syncChoicePromptWindow();
    refreshBook();
  });

  // Rooms mode (design/stagecraft/rooms.md): the world's switch (off by default) and the live record of the building on
  // the screen, both GM-written; every screen redraws its own view when either changes (and when a rooms round's picks
  // arrive in the choice prompt's setting: foundry/rooms/table.mjs listens for that itself).
  registerRoomsSettings({ onMode: () => redrawRooms(), onLive: () => redrawRooms() });
  registerRoomsPlaces();

  // The check console (2026-10-05): the check put to the table, the ways it can
  // be met, the DC and each player's result. A player's window follows it; the
  // GM's window and the Runner's pills repaint from it.
  registerCheckConsoleSettings(() => {
    syncCheckConsoleWindows();
    refreshBook();
  });

  // The admin panel: its record of the last reset and of the test party
  // (world), and the GM's own autopilot switches (client).
  registerAdminSettings(() => refreshAdminPanel());
  registerAutopilotSettings(() => refreshAdminPanel());

  // Which deployed build this world was last brought up to
  // (foundry/world-sync.mjs). World-scoped for the same reason.
  registerWorldSyncSettings();

  // Every equipment grant so far. Not secret -- the whole party can see who
  // took what, same as the downtime board -- so onChange repaints any open
  // Equipment Locker on every client the instant one lands, from whichever
  // client actually caused it.
  registerEquipmentSettings(() => refreshEquipmentPanel());

  // The scene-close review counter -- how many scenes are waiting to be gone
  // through in the session review. World-scoped and GM-only to write, same as
  // everything else here. It replaced the two MOCKED counters (casualties,
  // Anchor violations) in the 2026-09-22 dialogue rebuild, since the only
  // things that fed those were cost options naming CUT systems.
  registerSceneCloseSettings();

  // Whether the induction terminal shows FORM 1-B, the Service Agreement, as its
  // second page. World-scoped, off by default: the text is drafted and stays
  // hidden from players until Ingram has graded it (design/induction-agreement.md).
  registerInductionSettings();
  // each player's own sound levels, and the menu that reopens them (foundry/sound-levels.mjs)
  registerSoundLevels();

  // Foundry opens its own User Configuration window over a characterless player's
  // screen at login, the very moment the induction terminal opens for the same
  // player; it lay across the terminal's list (core/first-login.mjs).
  suppressFirstLoginUserConfig();

  // The phone's Pet app. Client-scoped on purpose -- "purely textural, zero
  // mechanical weight" per the idea entry, so it is genuinely each player's
  // (and the GM's) own, never a world setting the whole table watches change.

  // The session rail's evening (start, end, and whether to show it at all).
  // Client-scoped: the GM's own clock on the GM's own machine.
  registerSessionRailSettings(() => refreshSessionRail());

  // The opening titles: each player's remembered cut (client scope, in Game
  // Settings, so they can change or clear it) and the folder the two videos
  // are served from (world scope, which Foundry shows only to a GM).
  registerOpeningTitleSettings();
});

Hooks.once("ready", async () => {
  // Every client, not just the GM: the theme is what the players look at.
  // Failing here must never block the sync macros below, so it is its own try.
  try {
    applyTheme();
  } catch (err) {
    console.error("Blank Inheritance | Could not apply the interface theme:", err);
  }

  // A GM who reloads mid-evening continues the same session file rather than
  // starting a second one that would overwrite the first.
  if (game.user.isGM) {
    // Can the module still save at its storage root? A refusal is said out loud (bi-a67.20, foundry/storage-check.mjs).
    try {
      await checkStorageRoot();
    } catch (err) {
      console.error("Blank Inheritance | Could not check the storage folder:", err);
    }
    try {
      await loadSessionLog(new Date().toISOString());
    } catch (err) {
      console.error("Blank Inheritance | Could not load today's session log:", err);
    }
    try {
      await ensureDowntimeVault();
    } catch (err) {
      console.error("Blank Inheritance | Could not open the private downtime vault:", err);
    }
    try {
      await ensureStageVault();
    } catch (err) {
      console.error("Blank Inheritance | Could not open the staged-cast vault:", err);
    }
    // The party notebook: make sure it exists and still lets every player
    // write in it, and that everyone already on a stage has a page. Its own
    // try: a notebook problem must never stop the rest of ready.
    try {
      await startNotebook();
    } catch (err) {
      console.error("Blank Inheritance | Could not open the party notebook:", err);
    }
    // Objectives: the GM makes sure the entry exists (and repairs page ownership); every client mounts the tracker.
    try {
      await startObjectives();
    } catch (err) {
      console.error("Blank Inheritance | Could not start the objectives:", err);
    }
    // Name protection cannot reach the server's file browser (see
    // core/file-exposure.mjs), so a GM is told once per login if anyone at the
    // table can open it. Cosmetic to everything else: its own try.
    try {
      const names = playersWhoCanBrowseFiles(
        game.users.map((u) => ({ name: u.name, role: u.role })),
        game.permissions?.FILES_BROWSE ?? []
      );
      if (names.length) {
        ui.notifications.warn(game.i18n.format("BLANKINHERITANCE.Stage.FilesExposed", { names: names.join(", ") }), { permanent: true });
      }
    } catch (err) {
      console.error("Blank Inheritance | Could not check who can browse files:", err);
    }
    // The idle "home base" scene (design/foundry-module-design.md §7) a
    // freshly-created character's token lands on. Check-then-create, same as
    // the vaults above -- a second ready hook (reload, second GM client) must
    // never touch a scene that's already accumulating real player tokens.
    try {
      await ensureLandingScene();
    } catch (err) {
      console.error("Blank Inheritance | Could not create the landing scene:", err);
    }
    // design/harvest-inference.md: nothing exported the chat log for
    // sync-harvest.mjs to pull down until now. Its own internal GM check
    // makes this redundant with the surrounding `if`, kept anyway so this
    // block reads as a complete, self-contained list of what a GM's ready
    // hook sets up.
    try {
      registerChatExportHooks();
    } catch (err) {
      console.error("Blank Inheritance | Could not register the chat export:", err);
    }
    // An Actor whose ownership holds INHERIT makes every unlinked token of it
    // recurse until the stack is gone (core/ownership.mjs has the whole story),
    // which blanks the Director's bar and breaks sf2e's data preparation. The
    // admin panel used to leave that behind; this takes it out, and is silent
    // when there is nothing to do. Its own try: never worth blocking ready on.
    try {
      await repairActorOwnership();
    } catch (err) {
      console.error("Blank Inheritance | Could not repair actor ownership:", err);
    }
    // Every Actor this pipeline creates carries a Dynamic Ring (token-ring.mjs)
    // — this is the one-time world-level move that makes it render in bronze
    // rather than core's own default steel. Its own try: a style mismatch is
    // cosmetic, never worth blocking the rest of ready on.
    try {
      await ensureBronzeTokenRingStyle();
    } catch (err) {
      console.error("Blank Inheritance | Could not set the bronze token ring style:", err);
    }
  }

  // Both directions: a GM listening for players asking to spend a slice, and a
  // player receiving their own private commitments. Registered on every client
  // because each end of that conversation is one of the two.
  try {
    // The downtime selector lives on the deck's right shoulder.
    registerCampaignSocket(() => refreshCommandBar(["right"]));
  } catch (err) {
    console.error("Blank Inheritance | Could not open the campaign socket:", err);
  }

  // A player's take/return request travels to the GM's client over this same
  // socket mechanism -- world settings are GM-writable only, so it cannot
  // land any other way. Registered on every client for the same reason as
  // the campaign socket above: each side of the conversation is one of the two.
  try {
    registerEquipmentSocket();
  } catch (err) {
    console.error("Blank Inheritance | Could not open the equipment locker socket:", err);
  }

  // A player's Page 9 confirm needs an Actor created on their behalf by the
  // GM's client (Foundry's default ACTOR_CREATE permission excludes plain
  // Players -- see foundry/induction-relay.mjs's header). Same registration
  // shape as the two sockets just above, for the same reason: every client
  // is one of the two possible sides of this conversation.
  try {
    registerInductionSocket();
  } catch (err) {
    console.error("Blank Inheritance | Could not open the induction terminal socket:", err);
  }

  // The opening titles: every client hears the GM start them (and chooses
  // its own cut), and a GM's client hears a player's screen report a file
  // that would not play. Same every-client registration as the three above.
  try {
    registerOpeningSocket();
  } catch (err) {
    console.error("Blank Inheritance | Could not open the opening-titles socket:", err);
  }

  // The black curtain a change of scene passes through (C158, bi-92s.4): every client hears the GM begin one.
  try {
    registerSceneCurtain();
  } catch (err) {
    console.error("Blank Inheritance | Could not open the scene curtain's socket:", err);
  }

  // Departures: players send their picks to the active GM (CONFIG.queries),
  // and every screen hears who is looking at the map right now.
  try {
    registerCityConversation(() => refreshCityLayer());
  } catch (err) {
    console.error("Blank Inheritance | Could not open the departures conversation:", err);
  }

  // Choice prompts: players send their picks to the active GM (CONFIG.queries),
  // and a player who reloads mid-question gets the window back.
  try {
    registerChoicePromptConversation();
  } catch (err) {
    console.error("Blank Inheritance | Could not open the choice-prompt conversation:", err);
  }

  // Rooms mode: the GM's judge of a round's picks, a press on the plan, and every screen's drawing kept in step. Its own
  // try: a rooms problem must never stop the rest of ready.
  try {
    startRooms();
  } catch (err) {
    console.error("Blank Inheritance | Could not start rooms mode:", err);
  }

  // The check console: the active GM lights each gem as its roll lands, and a
  // player who reloads mid-check gets their window back.
  try {
    registerCheckConsoleConversation();
  } catch (err) {
    console.error("Blank Inheritance | Could not open the check console's conversation:", err);
  }

  // The admin panel's stand-in players act only on the active GM's client
  // (they check for themselves), and its window follows any setting of ours.
  try {
    registerAutopilotHooks();
    Hooks.on("updateSetting", (setting) => {
      if (setting?.key?.startsWith("blank-inheritance.")) refreshAdminPanel();
    });
  } catch (err) {
    console.error("Blank Inheritance | Could not start the admin autopilot:", err);
  }

  // The console. Every client, both seats -- the class is picked here once and
  // never switched, so a player's browser never constructs the Director's
  // board at all. Its own try: a bar that fails to mount must not stop the
  // sync macros below from being created.
  try {
    mountCommandBar(game.user.isGM ? DirectorBar : PlayerBar);
  } catch (err) {
    console.error("Blank Inheritance | Could not mount the command bar:", err);
  }

  // The deck is drawn at one authored size and scaled to fit between whatever
  // Foundry has claimed at the bottom corners, so it has to hear about window
  // resizes and the sidebar opening. Its own try: a fit that fails leaves a
  // deck at scale 1, which is still usable.
  try {
    installDeckFitting();
  } catch (err) {
    console.error("Blank Inheritance | Could not install the deck's fitting:", err);
  }

  // The session rail across the top of the GM's screen (2026-09-23). GM-only
  // is enforced inside mountSessionRail, same as the GM Book below. The
  // scene that is live as the GM arrives opens tonight's timeline.
  try {
    if (game.user.isGM) noteSceneActivated(game.scenes?.active?.name ?? null);
    mountSessionRail();
  } catch (err) {
    console.error("Blank Inheritance | Could not mount the session rail:", err);
  }

  // The admin key is on the GM Book's top line (2026-11-21; it stood on its own by the macro bar from 2026-10-01): it lights
  // while the panel is open. GM-only is enforced inside watchAdminPanel.
  try {
    watchAdminPanel();
  } catch (err) {
    console.error("Blank Inheritance | Could not watch the admin panel:", err);
  }

  // The GM Book, the GM's script (it replaced the Scene Runner). Its own try: a panel that fails to mount must not stop
  // the bar or the sync macros. GM-only is enforced inside mountBook rather than here, so a player's client never
  // constructs the class at all.
  try {
    mountBook();
  } catch (err) {
    console.error("Blank Inheritance | Could not mount the GM Book:", err);
  }

  // The trackers' strip, on every client (players see what the GM is keeping score of). Its own try, like every mount here.
  try {
    drawTrackers();
  } catch (err) {
    console.error("Blank Inheritance | Could not draw the trackers:", err);
  }

  // The personal comm device. Every client -- unlike the GM Book, both
  // seats carry a phone, just with a different app list (foundry/phone.mjs's
  // own GM_APPS/PLAYER_APPS). Its own try, same reasoning as every other
  // persistent-chrome mount here.
  try {
    mountPhone();
  } catch (err) {
    console.error("Blank Inheritance | Could not mount the phone:", err);
  }

  // The comms device's messages (phase 3b): the keeper reads its store, any other screen asks it for its threads and
  // sends what waited for a GM (foundry/comms.mjs).
  try {
    await startComms();
  } catch (err) {
    console.error("Blank Inheritance | Could not start comms:", err);
  }

  // The audio chain, on every client. Splicing our buses into Foundry's own
  // three contexts can only happen after they exist, which is after the first
  // user gesture -- installAudioEngine awaits game.audio.unlock itself. Its
  // own try: if the mixer fails to install, Foundry's plain routing is still
  // in place and the table still hears everything.
  try {
    registerAudioSocket();
    installAudioEngine().catch((err) => console.error("Blank Inheritance | Could not install the audio mixer:", err));
    registerAudioTriggers();
    // Only actually starts if a GM has already turned dynamicMusic on; installMusicEngine awaits game.audio.unlock
    // itself, same reasoning as installAudioEngine above.
    installMusicEngine().catch((err) => console.error("Blank Inheritance | Could not install the dynamic-music engine:", err));
  } catch (err) {
    console.error("Blank Inheritance | Could not set up audio:", err);
  }

  // The GM's mixing console, and the library behind it. GM-only (its own
  // isGM guard); the library load is deliberately not awaited, so a missing
  // or half-synced audio library delays nothing else on the way in.
  if (game.user.isGM) {
    try {
      loadAudio().catch((err) => console.error("Blank Inheritance | Could not load the audio library:", err));
      mountSoundDesk();
    } catch (err) {
      console.error("Blank Inheritance | Could not mount the sound desk:", err);
    }
  }

  // The Console -- the full mimetic sheet/dashboard. Every client, same
  // toggleable-panel shape as the phone; foundry/console-window.mjs's own
  // seat check picks Overview/Skills/Strikes/Spells/Gear for everyone plus
  // Party/Hub/Log for a GM, so there is nothing to branch on here.
  try {
    mountConsoleWindow();
  } catch (err) {
    console.error("Blank Inheritance | Could not mount the console:", err);
  }

  // The demo/walkthrough runner (ideas/entries/ui-demo-walkthrough-system.json,
  // greenlit 2026-09-18) -- GM-only (mountDemoRunner's own isGM guard), same
  // toggleable-panel shape as the phone.
  try {
    mountDemoRunner();
  } catch (err) {
    console.error("Blank Inheritance | Could not mount the demo runner:", err);
  }

  // A characterless Player is a real player who hasn't finished session
  // zero yet -- the whole point of the terminal. Found live 2026-09-16,
  // running a full walkthrough as a genuine new player: without this,
  // nothing at all told them how to reach it (see induction-terminal.mjs's
  // own header). GM-excluded on purpose -- a GM doing prep work with no
  // character of their own must never have this forced open on every reload.
  // Before that, the first time a player comes in on this browser: their own sound levels (foundry/sound-levels.mjs,
  // Ingram 2026-11-29: "before that we should show them a different dialogue that lets them adjust on a per player basis
  // their volume levels"), and the terminal once they are done.
  if (!game.user.isGM) {
    const induction = () => {
      if (characterOf(game.user)) return;
      try {
        openInductionTerminal();
      } catch (err) {
        console.error("Blank Inheritance | Could not auto-open the induction terminal:", err);
      }
    };
    let asked = false;
    try {
      asked = arriveAtSoundLevels(induction);
    } catch (err) {
      console.error("Blank Inheritance | Could not open the sound levels:", err);
    }
    if (!asked) induction();
  }

  if (!game.user.isGM) return;
  try {
    await createTestSyncMacroIfMissing();
    await createRealSyncMacroIfMissing();
    await createStageDemoMacroIfMissing();
    await ensureWorldSyncMacro();
    await createEquipmentPanelMacroIfMissing();
    await createDirectorPanelMacroIfMissing();
    await createApprovalsDeskMacroIfMissing();
    await createAdminMacroIfMissing();
    await (await import("./foundry/session-notes.mjs")).createSessionNotesMacroIfMissing();
    await createLocationEditorMacroIfMissing();
    await createInductionTerminalMacroIfMissing();
    await createDemoMacroIfMissing();
    await createTravelTestMacroIfMissing();
  } catch (err) {
    console.error("Blank Inheritance | Could not create a sync macro (you can still run it from the console):", err);
  }

  // The world keeps itself in step with the content on the server
  // (foundry/world-sync.mjs): brought up to date now if a newer deploy has
  // landed since it was last updated, then watched for as long as this page is
  // open. Ingram, 2026-09-19: "every time I load Foundry it just updates, adds
  // or removes scenes to get us to the current state of the adventure"; and
  // 2026-09-27: "a system which keeps the Foundry server updated
  // automatically". Here in `ready` rather than on the first canvasReady, where
  // it used to be: Foundry never fires canvasReady when no scene is active.
  // Not awaited -- the page must not wait on a rebuild to finish loading.
  // The puppet-show stage (foundry/stagecraft-bridge.mjs): switched on, given its scenes and its cast, by itself.
  startStagecraftBridge().catch((err) => console.error("Blank Inheritance | Could not start the Stagecraft bridge:", err));
  // Leitmotifs (design/dynamic-music.md): every client, GM or player, keeps the dynamic-music engine's idea of who
  // is on the stage current — unlike the bridge above, this is not GM-gated.
  try {
    startMusicPresenceSync();
  } catch (err) {
    console.error("Blank Inheritance | Could not start the music presence sync:", err);
  }
  // a deploy also changes the stages file: the bridge reads it afresh, so the open stage is drawn and laid out anew
  startWorldSync({
    beforeApply: async () => {
      resetBookCache();
      await reloadStages().catch((err) => console.warn("Blank Inheritance | Could not reload the stages:", err));
    }
  }).catch((err) =>
    console.error("Blank Inheritance | Could not keep the world up to date:", err)
  );
});

// NOT GM-gated, unlike the world sync above -- see tile-resilience.mjs's own
// header for why. Hooks.on, not once: canvasReady fires per scene activation,
// and any scene's own tiles can independently hit the race in any client.
Hooks.on("canvasReady", () => {
  healStuckTiles().catch((err) => console.error("Blank Inheritance | Tile self-heal pass failed:", err));
});

// The departures layer on The City: markers, the board, the dashed lines.
// Mounting on any other scene clears it. Braces for the same Hooks.call
// reason as the command bar below.
Hooks.on("canvasReady", () => {
  mountCityLayer().catch((err) => console.error("Blank Inheritance | Could not mount the city layer:", err));
});
Hooks.on("canvasPan", () => {
  onCityPan();
});
Hooks.on("updateToken", (tokenDoc) => {
  onCityTokenMoved(tokenDoc);
});

// Re-assert the bar on every scene change. Cheap, and idempotent by way of
// CommandBar#_insertElement replacing a same-id node rather than stacking a
// second one. Hooks.on, not once: canvasReady fires per scene activation, and
// it fires BEFORE ready on first load, so this is usually the first mount and
// the ready hook above is the safety net for a world with no canvas.
//
// Braces on purpose: canvasReady is dispatched with Hooks.call, so returning
// false from any listener silently suppresses every other one. Returning
// undefined can never do that.
Hooks.on("canvasReady", () => {
  try {
    mountCommandBar(game.user.isGM ? DirectorBar : PlayerBar);
  } catch (err) {
    console.error("Blank Inheritance | Could not re-assert the command bar:", err);
  }

  try {
    mountPhone();
  } catch (err) {
    console.error("Blank Inheritance | Could not re-assert the phone:", err);
  }

  try {
    mountConsoleWindow();
  } catch (err) {
    console.error("Blank Inheritance | Could not re-assert the console:", err);
  }

  try {
    mountDemoRunner();
  } catch (err) {
    console.error("Blank Inheritance | Could not re-assert the demo runner:", err);
  }

  try {
    mountSoundDesk();
  } catch (err) {
    console.error("Blank Inheritance | Could not re-assert the sound desk:", err);
  }

  try {
    mountSessionRail();
  } catch (err) {
    console.error("Blank Inheritance | Could not re-assert the session rail:", err);
  }

  try {
    remountObjectives();
  } catch (err) {
    console.error("Blank Inheritance | Could not re-assert the objectives tracker:", err);
  }


  // The stage, and where a staged scene's camera starts (framed beside the
  // GM Book if it is open). Both are no-ops on an ordinary scene. The
  // camera is never pinned (2026-10-04): everyone pans and zooms freely.
  try {
    syncStage();
    syncCameraToScene();
  } catch (err) {
    console.error("Blank Inheritance | Could not sync the stage to this scene:", err);
  }

  // Seed THIS client's memory of who is already on stage, before any diff is
  // possible -- so opening a scene never reads as everyone in it arriving at
  // once. See foundry/sting.mjs's file header for why priming and diffing
  // are deliberately two different entry points rather than one.
  try {
    primeStingCache(canvas?.scene);
  } catch (err) {
    console.error("Blank Inheritance | Could not prime the arrival-sting cache:", err);
  }

  // Splash's own cache, same priming discipline -- and dismissed BEFORE it
  // is primed: a GM switching scenes mid-splash must never leave one
  // orphaned on any client's screen with nothing left to end it.
  try {
    forceDismissSplash();
    primeSplashCache(canvas?.scene);
  } catch (err) {
    console.error("Blank Inheritance | Could not prime the splash cache:", err);
  }
});

// The stage's cast lives on the Scene, so any change to it -- a reveal, a
// re-stage -- has to repaint every client. updateScene fires everywhere.
Hooks.on("updateScene", (scene, changed) => {
  if (scene?.id !== canvas?.scene?.id) return;
  if (!foundry.utils.hasProperty(changed, `flags.${MODULE_ID}.stage`)) return;
  try {
    // syncStage() ALONE, not also refreshStage(). Both used to be called
    // here, back to back -- harmless when every render was stateless, but
    // syncStage() already does a forced render()  whenever the overlay
    // exists, so refreshStage()'s own render() right after was a pure
    // duplicate the whole time, just an invisible one. FOUND LIVE once it
    // stopped being invisible: core/engage.mjs's arrival diff is stateful
    // (StageOverlay#_lastVisibleCast), so the second, redundant render
    // correctly saw the arrival its own predecessor had just recorded and
    // just as correctly decided it was no longer new -- silently eating
    // every entrance animation, one render later than anyone was checking.
    syncStage();
  } catch (err) {
    console.error("Blank Inheritance | Could not refresh the stage:", err);
  }

  // Same event, a second consumer: whether to also sound the banner. Must
  // run off this SAME hook rather than a separate signal, so every client
  // decides from the identical document update landing at the identical
  // moment (design/theatre-of-the-mind-staging.md §5's timing rule).
  try {
    announceCastChange(scene);
  } catch (err) {
    console.error("Blank Inheritance | Could not process the arrival sting:", err);
  }

  // A third consumer of the same event: whether to play a Splash. Its own
  // try, deliberately separate from the banner's above -- a throw in one
  // must never silently swallow the other.
  try {
    checkForSplash(scene);
  } catch (err) {
    console.error("Blank Inheritance | Could not process a splash trigger:", err);
  }

  // A fourth consumer: the Deck's own "Staged" chip (2026-09-18 unification)
  // reads this same cast, and without this it only ever showed whatever was
  // true at its OWN last render -- found live the moment a demo staged
  // someone and the Deck kept reporting zero until something ELSE happened
  // to repaint it. GM-only zone, same scoped refresh the segment/log writers
  // already use, not a full-panel re-render for a two-word chip.
  try {
    refreshCommandBar(["right"]);
  } catch (err) {
    console.error("Blank Inheritance | Could not refresh the deck's staged count:", err);
  }
});

// The Deck's "Playing" chip has the identical staleness problem as the
// "Staged" one just above, for the identical reason -- audio-director.mjs's
// own trigger for a scene bringing its own soundscape with it is a document
// update (applySoundscape's playlist writes), not a setting, so nothing told
// the Deck to look again. Scoped to the one case that actually matters here
// (a NEW scene activating, which is what SCENE -> MAP -> SCENE's own
// destination cut fires): a mid-scene cue changing the music without any
// scene or stage change is a known, accepted gap, not chased here.
Hooks.on("updateScene", (scene, changed) => {
  if (changed?.active !== true) return;
  try {
    refreshCommandBar(["right"]);
  } catch (err) {
    console.error("Blank Inheritance | Could not refresh the deck's now-playing chip:", err);
  }
  // The same activation starts a new band on the GM's session rail. Kept in
  // the GM's own browser, not the log (foundry/session-rail.mjs says why).
  try {
    if (game.user?.isGM) {
      noteSceneActivated(scene?.name ?? null);
      refreshSessionRail();
    }
  } catch (err) {
    console.error("Blank Inheritance | Could not mark the scene change on the session rail:", err);
  }
});

// Any log entry, from anywhere — the deck's own field, the GM Book, the
// Palette, the rail's Mark key — repaints the two things that draw the log:
// the Director's log shoulder and the session rail's pins. Found live
// 2026-09-23: before this, the deck showed only what was typed on the deck.
Hooks.on("blank-inheritance.logEntry", () => {
  if (!game.user?.isGM) return;
  try {
    refreshCommandBar(["right"]);
    refreshSessionRail();
    // The two other places the whole log is readable: the Comms handset's
    // Session Log and the Console's Log tab — each a no-op unless it is the
    // thing actually on screen.
    refreshPhoneLog();
    refreshConsoleWindow();
  } catch (err) {
    console.error("Blank Inheritance | Could not repaint the log displays:", err);
  }
});

// A character taking the stage is an audio trigger too: a villain can have a
// theme that plays when they appear (Ingram, 2026-09-17). foundry/splash.mjs
// announces the moment; the director decides whether any cue answers it.
Hooks.on("blank-inheritance.splash", (event) => {
  onCastRevealed(event).catch((err) => console.error("Blank Inheritance | Could not fire an arrival's audio cue:", err));
});

// The Director's deck belongs to whatever is selected — both key banks, the
// defences and the instrument's needle — so a selection change repaints all
// of it. Debounced because switching selection fires this twice (release the
// old token, control the new one), and two renders of the whole deck for one
// click is waste the GM would see as a flicker.
const refreshForSelection = foundry.utils.debounce(() => {
  refreshCommandBar();
  // The console's own sheet tabs read the same actorForSeat(DIRECTOR)
  // selection-or-fallback, so a GM's console needs the same nudge.
  refreshConsoleWindow();
}, 40);
Hooks.on("controlToken", () => {
  if (!game.user?.isGM) return;
  refreshForSelection();
});

// The deck and every console sheet tab read the live actor fresh on every
// render (never cached), so the correct fix for "something on the sheet
// changed" is just "render again" -- no diffing needed. The whole deck, not
// just the side tracks: the instrument's needle reads hit points. This fires
// far more often than strictly necessary, but a missed refresh reads as a
// stale, wrong number on a console whose whole point is Law 1 -- the safer
// failure direction is "renders once too often".
for (const hook of ["updateActor", "createItem", "updateItem", "deleteItem"]) {
  Hooks.on(hook, () => {
    refreshCommandBar();
    refreshConsoleWindow();
  });
}

// The instrument reads out the last check rolled for whoever the deck is
// showing. createChatMessage fires on every client that receives the message,
// and noteRoll ignores anything this viewer cannot see.
Hooks.on("createChatMessage", (message) => {
  try {
    noteRoll(message);
    // A card posted on a creature's turn spends the action pips it cost (foundry/deck.mjs#spendActionsFor).
    if (spendActionsFor(message)) refreshCommandBar();
  } catch (err) {
    console.error("Blank Inheritance | Could not read a roll onto the deck:", err);
  }
});

// The action pips on the instrument's bezel are a finger on a list: when a
// creature's turn comes round, its three actions and reaction are all back.
Hooks.on("combatTurnChange", (combat, _prior, current) => {
  resetActionPips(combat?.combatants?.get(current?.combatantId)?.actor ?? null);
});
Hooks.on("combatStart", (combat) => {
  resetActionPips(combat?.combatant?.actor ?? null);
});

// A player's own character gets assigned well after the bar first mounts --
// the induction terminal self-assigns user.character once creation
// succeeds (foundry/induction-terminal.mjs), long after Page 1's opening
// render. Found live 2026-09-16: the checks panel kept showing "no
// character assigned" for a freshly-created player until a manual reload,
// because nothing told the bar this had changed. Every client gets this
// update (updateUser fires everywhere a User document changes), but only
// the affected user's own `character` field is worth a repaint here.
Hooks.on("updateUser", (user, changes) => {
  if (!("character" in changes)) return;
  // The GM's Runner lists whose characters a rest covers, and the admin panel
  // the roster: both follow ANY player's character changing.
  if (game.user.isGM) {
    refreshBook();
    refreshAdminPanel();
  }
  if (user.id !== game.user.id) return;
  refreshCommandBar();
  refreshConsoleWindow();
});

// The mode is derived from combat state rather than stored, so these are
// exactly the moments it can change underneath us.
// createCombat/createCombatant/updateCombatant/deleteCombatant joined the list
// 2026-09-23: the flank keys (Initiative, Turn) and the board's turn order
// read the encounter itself, so an encounter being built or an initiative
// being rolled changes the deck too.
for (const hook of [
  "combatStart", "combatRound", "combatTurn", "combatTurnChange", "deleteCombat",
  "createCombat", "createCombatant", "updateCombatant", "deleteCombatant"
]) {
  Hooks.on(hook, () => {
    refreshCommandBar();
  });
}

// An open Director's panel needs to know when a scene is cued from ANOTHER
// client (its own "now active" marker), or when a Scene is created/deleted
// entirely -- both cheap, both no-ops if the panel isn't open.
for (const hook of ["createScene", "deleteScene", "updateScene"]) {
  Hooks.on(hook, () => {
    refreshDirectorPanel();
  });
}

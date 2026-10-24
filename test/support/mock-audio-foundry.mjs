/**
 * A small, honest simulation of the Foundry surface the AUDIO adapters touch:
 * Playlist/PlaylistSound documents, Folder, world settings, the module socket,
 * and just enough Web Audio to build a node graph.
 *
 * Deliberately a separate file from test/support/mock-foundry.mjs rather than
 * an extension of it: that mock is about file I/O and Actor/Scene creation and
 * is shared with other in-progress work, and nothing here needs it.
 *
 * Every behaviour below is either read out of the real Foundry source in
 * foundryvtt/ (cited inline) or a clearly-labelled simplification. Where the
 * real thing does something we do not model, the comment says so — a mock that
 * overclaims is worse than no mock (design/testing-strategy.md §3, tier 4).
 */

const noop = () => {};

/** An AudioParam that records what was scheduled on it, so ramps can be asserted. */
class MockParam {
  constructor(value = 1) {
    this.value = value;
    this.events = [];
  }
  setValueAtTime(v, t) {
    this.value = v;
    this.events.push({ type: "set", value: v, time: t });
    return this;
  }
  setTargetAtTime(v, t, tc) {
    this.value = v;
    this.events.push({ type: "target", value: v, time: t, timeConstant: tc });
    return this;
  }
  linearRampToValueAtTime(v, t) {
    this.value = v;
    this.events.push({ type: "ramp", value: v, time: t });
    return this;
  }
  cancelScheduledValues(t) {
    this.events.push({ type: "cancel", time: t });
    return this;
  }
}

class MockNode {
  constructor(kind, ctx) {
    this.kind = kind;
    this.context = ctx;
    this.outputs = [];
    this.gain = new MockParam(1);
  }
  connect(target) {
    this.outputs.push(target);
    return target;
  }
  disconnect(target) {
    if (target === undefined) this.outputs.length = 0;
    else this.outputs = this.outputs.filter((o) => o !== target);
  }
}

class MockAnalyser extends MockNode {
  constructor(ctx) {
    super("analyser", ctx);
    this.fftSize = 2048;
    this.smoothingTimeConstant = 0;
    /** Test hook: the samples the next getFloatTimeDomainData call should hand back. */
    this.samples = null;
  }
  getFloatTimeDomainData(target) {
    for (let i = 0; i < target.length; i++) target[i] = this.samples ? this.samples[i % this.samples.length] : 0;
  }
}

class MockCompressor extends MockNode {
  constructor(ctx) {
    super("compressor", ctx);
    for (const p of ["threshold", "knee", "ratio", "attack", "release"]) this[p] = new MockParam(0);
  }
}

/** Just enough of a BiquadFilterNode for the dynamic-music engine's memory voice (foundry/music-engine.mjs): the type and cutoff a test can read back, no actual filtering. */
class MockBiquadFilter extends MockNode {
  constructor(ctx) {
    super("biquad", ctx);
    this.type = "lowpass";
    this.frequency = new MockParam(350);
    this.Q = new MockParam(1);
  }
}

/** Just enough of a ConvolverNode to hold the impulse response buildMemoryChain() builds and connects it. */
class MockConvolver extends MockNode {
  constructor(ctx) {
    super("convolver", ctx);
    this.buffer = null;
  }
}

/** A fabricated AudioBuffer good enough for copyToChannel()'s own simplest contract: store what was written, per channel. */
class MockAudioBuffer {
  constructor(numberOfChannels, length, sampleRate) {
    this.numberOfChannels = numberOfChannels;
    this.length = length;
    this.sampleRate = sampleRate;
    this.channels = Array.from({ length: numberOfChannels }, () => new Float32Array(length));
  }
  copyToChannel(source, channel) {
    this.channels[channel].set(source);
  }
}

/**
 * A BufferSourceNode good enough for the dynamic-music engine's own scheduling logic (foundry/music-engine.mjs): it
 * records every `start`/`stop` call (when, offset, duration) rather than actually producing sound, which is what a
 * scheduling test needs to assert against. `onended` fires (synchronously, via the test's own clock advance) only if
 * the caller drives it — nothing here runs on a real timer, matching this mock's own "simulate the API shape, not
 * real time" doctrine (test/support/mock-audio-foundry.mjs's header).
 */
class MockBufferSource extends MockNode {
  constructor(ctx) {
    super("buffer-source", ctx);
    this.buffer = null;
    this.loop = false;
    this.calls = [];
    this.onended = null;
    this.stopped = false;
  }
  start(when = 0, offset = 0, duration) {
    this.calls.push({ type: "start", when, offset, duration });
  }
  stop(when = 0) {
    this.stopped = true;
    this.calls.push({ type: "stop", when });
  }
}

/** Mirrors AudioHelper.#createContext: a context with a gainNode wired to its destination. */
class MockAudioContext {
  constructor(name, volume = 0.5) {
    this.name = name;
    this.currentTime = 0;
    this.sampleRate = 44100;   // matches decodeAudioData's own assumption below
    this.destination = new MockNode("destination", this);
    this.gainNode = new MockNode("master", this);
    this.gainNode.gain.value = volume;
    this.gainNode.connect(this.destination);
    // Every node this context has ever created, source-ward and bus-ward alike — connect() only ever records a
    // node's own downstream targets (this.outputs.push(target)), so there is no way to walk UP from a shared bus to
    // find what feeds it; a test that needs "every buffer-source node on this context" reads this list instead.
    this.nodes = [];
  }
  createGain() {
    const node = new MockNode("gain", this);
    this.nodes.push(node);
    return node;
  }
  createAnalyser() {
    const node = new MockAnalyser(this);
    this.nodes.push(node);
    return node;
  }
  createDynamicsCompressor() {
    const node = new MockCompressor(this);
    this.nodes.push(node);
    return node;
  }
  createBufferSource() {
    const node = new MockBufferSource(this);
    this.nodes.push(node);
    return node;
  }
  createBiquadFilter() {
    const node = new MockBiquadFilter(this);
    this.nodes.push(node);
    return node;
  }
  createConvolver() {
    const node = new MockConvolver(this);
    this.nodes.push(node);
    return node;
  }
  createBuffer(numberOfChannels, length, sampleRate) {
    return new MockAudioBuffer(numberOfChannels, length, sampleRate);
  }
  /** A fabricated AudioBuffer-shaped object; real byte decoding is never exercised here (adapters/ffmpeg.mjs's own test convention: a browser-only API gets a live/bench check, not a Node mock of its actual decoding). */
  async decodeAudioData(arrayBuffer) {
    const bytes = arrayBuffer?.byteLength ?? 0;
    return { duration: bytes / (44100 * 2 * 4), length: Math.round(bytes / 8), numberOfChannels: 2, sampleRate: 44100 };
  }
}

/** A PlaylistSound, with the fields our code actually reads or writes. */
class MockPlaylistSound {
  constructor(data, parent) {
    Object.assign(this, { volume: 0.5, repeat: false, playing: false, pausedTime: null, fade: null, flags: {}, ...data });
    this.id = data._id ?? data.id;
    this.parent = parent;
  }
  getFlag(scope, key) {
    return this.flags?.[scope]?.[key];
  }
}

class MockPlaylist {
  static collection = null;
  static async create(data, options = {}) {
    const playlist = new MockPlaylist(data);
    MockPlaylist.collection.set(playlist.id, playlist);
    return playlist;
  }
  constructor(data) {
    this.id = data._id ?? data.id ?? `pl${Math.random().toString(36).slice(2, 10)}`;
    this.name = data.name;
    this.folder = data.folder ? { id: data.folder } : null;
    this.mode = data.mode ?? 0;
    this.channel = data.channel ?? "music";
    this.fade = data.fade ?? null;
    this.sorting = data.sorting ?? "a";
    this.playing = data.playing ?? false;
    this.flags = data.flags ?? {};
    this.sounds = new Map();
    for (const s of data.sounds ?? []) {
      const sound = new MockPlaylistSound(s, this);
      this.sounds.set(sound.id, sound);
    }
    // Foundry's real EmbeddedCollection (common/utils/collection.mjs) extends
    // Map but OVERRIDES Symbol.iterator to yield values, not [k, v] pairs --
    // "when iterating over a Collection, we should iterate over its values
    // instead of over its entries" (confirmed directly against that source).
    // A plain `new Map()` does not do this, and code that does a bare
    // `for (const sound of playlist.sounds)` -- which audio-playlists.mjs's
    // own playingGeneratedSounds() does -- would silently iterate [id, sound]
    // pairs instead and call .getFlag on an array. Found live by this exact
    // failure, 2026-09-17, writing the scene-runner audio test.
    const soundsMap = this.sounds;
    Object.defineProperty(soundsMap, Symbol.iterator, { value: () => soundsMap.values() });
    Object.defineProperty(soundsMap, "map", { value: (fn) => [...soundsMap.values()].map(fn) });
    Object.defineProperty(soundsMap, "filter", { value: (fn) => [...soundsMap.values()].filter(fn) });
    Object.defineProperty(soundsMap, "find", { value: (fn) => [...soundsMap.values()].find(fn) });
    Object.defineProperty(soundsMap, "some", { value: (fn) => [...soundsMap.values()].some(fn) });
    Object.defineProperty(soundsMap, "contents", { get: () => [...soundsMap.values()] });
  }

  getFlag(scope, key) {
    return this.flags?.[scope]?.[key];
  }

  async update(changes) {
    const { sounds, ...rest } = changes;
    Object.assign(this, rest);
    for (const change of sounds ?? []) {
      const sound = this.sounds.get(change._id);
      if (sound) Object.assign(sound, change);
    }
    this.updates = (this.updates ?? 0) + 1;
    return this;
  }

  async createEmbeddedDocuments(type, data) {
    const created = [];
    for (const d of data) {
      const sound = new MockPlaylistSound(d, this);
      this.sounds.set(sound.id, sound);
      created.push(sound);
    }
    return created;
  }

  async updateEmbeddedDocuments(type, updates) {
    for (const u of updates) Object.assign(this.sounds.get(u._id) ?? {}, u);
    return updates;
  }

  async deleteEmbeddedDocuments(type, ids) {
    for (const id of ids) this.sounds.delete(id);
    return ids;
  }

  async playAll() {
    this.playing = true;
    const first = [...this.sounds.values()][0];
    if (first) first.playing = true;
    return this;
  }

  async playSound(sound) {
    this.playing = true;
    for (const s of this.sounds.values()) if (s !== sound && this.mode !== -1) s.playing = false;
    sound.playing = true;
    return this;
  }

  async stopAll() {
    this.playing = false;
    for (const s of this.sounds.values()) s.playing = false;
    return this;
  }

  async delete() {
    MockPlaylist.collection.delete(this.id);
    return this;
  }
}

class MockFolder {
  static collection = null;
  static async create(data) {
    const folder = new MockFolder(data);
    MockFolder.collection.set(folder.id, folder);
    return folder;
  }
  constructor(data) {
    this.id = data._id ?? data.id;
    this.name = data.name;
    this.type = data.type;
    this.flags = data.flags ?? {};
  }
}

/**
 * Install the globals. Returns the world, plus helpers for driving it.
 * Call `restore()` in a `finally` — leaving mock globals installed leaks into
 * every later test file in the same process.
 */
export function installAudioMock({ settings = {}, isGM = true, moduleFiles = {} } = {}) {
  const previous = {
    game: globalThis.game,
    ui: globalThis.ui,
    Hooks: globalThis.Hooks,
    Playlist: globalThis.Playlist,
    Folder: globalThis.Folder,
    CONST: globalThis.CONST,
    fetch: globalThis.fetch,
    foundry: globalThis.foundry,
    requestAnimationFrame: globalThis.requestAnimationFrame
  };

  const playlists = new Map();
  const folders = new Map();
  MockPlaylist.collection = playlists;
  MockFolder.collection = folders;

  const store = new Map(Object.entries(settings));
  const emitted = [];
  const hooks = new Map();
  const contexts = {
    music: new MockAudioContext("music"),
    environment: new MockAudioContext("environment"),
    interface: new MockAudioContext("interface")
  };
  const played = [];

  globalThis.Playlist = MockPlaylist;
  globalThis.Folder = MockFolder;
  globalThis.CONST = { DOCUMENT_OWNERSHIP_LEVELS: { NONE: 0, LIMITED: 1, OBSERVER: 2, OWNER: 3 } };
  globalThis.Hooks = {
    on: (name, fn) => {
      hooks.set(name, [...(hooks.get(name) ?? []), fn]);
    },
    once: (name, fn) => globalThis.Hooks.on(name, fn),
    callAll: (name, ...args) => {
      for (const fn of hooks.get(name) ?? []) fn(...args);
    },
    call: (name, ...args) => globalThis.Hooks.callAll(name, ...args)
  };
  globalThis.ui = { notifications: { info: noop, warn: noop, error: noop } };
  globalThis.requestAnimationFrame = () => 0;

  const playlistsCollection = Object.assign([], {
    get: (id) => playlists.get(id),
    get size() {
      return playlists.size;
    },
    [Symbol.iterator]: () => playlists.values(),
    filter: (fn) => [...playlists.values()].filter(fn),
    map: (fn) => [...playlists.values()].map(fn),
    find: (fn) => [...playlists.values()].find(fn),
    reduce: (fn, init) => [...playlists.values()].reduce(fn, init)
  });

  globalThis.game = {
    user: { id: "mock-gm", isGM },
    i18n: { localize: (k) => k, format: (k, d) => `${k} ${JSON.stringify(d)}` },
    settings: {
      // Real Foundry's register() only establishes a default for a setting nobody has stored yet
      // (client/helpers/client-settings.mjs); it never clobbers an existing value on a second register()
      // call, which happens for real whenever two adapters both declare the same setting (e.g.
      // music-engine.mjs's registerMusicEngineSettings() calling music-director.mjs's own registerMusicDirectorSettings()).
      register: (scope, key, config) => {
        const k = `${scope}.${key}`;
        if (!store.has(k)) store.set(k, config.default);
      },
      get: (scope, key) => store.get(`${scope}.${key}`),
      set: async (scope, key, value) => {
        store.set(`${scope}.${key}`, value);
        return value;
      }
    },
    socket: { emit: (channel, payload) => emitted.push({ channel, payload }), on: noop },
    playlists: playlistsCollection,
    folders: { get: (id) => folders.get(id), filter: (fn) => [...folders.values()].filter(fn) },
    macros: { getName: () => null },
    audio: {
      locked: false,
      unlock: Promise.resolve(),
      music: contexts.music,
      environment: contexts.environment,
      interface: contexts.interface,
      playing: new Map(),
      // Mirrors AudioBufferCache's own interface (client/audio/cache.mjs): a dynamic-music stem is locked here so it
      // survives being least-recently-used out while a scene is still using it (foundry/music-engine.mjs).
      buffers: (() => {
        const store = new Map();
        const locked = new Set();
        const self = {
          getBuffer: (src) => store.get(src),
          setBuffer: (src, buffer) => { store.set(src, buffer); return self; },
          lock: (src, isLocked = true) => { if (isLocked) locked.add(src); else locked.delete(src); },
          has: (src) => store.has(src),
          isLocked: (src) => locked.has(src)
        };
        return self;
      })(),
      create: ({ src, context }) => {
        const sound = {
          src,
          context,
          destination: undefined,
          gainNode: null,
          duration: 2,
          playing: false,
          async load() {
            return this;
          },
          play(options) {
            this.playing = true;
            played.push({ src, destination: this.destination, options });
            return this;
          },
          stop() {
            this.playing = false;
          }
        };
        return sound;
      }
    },
    modules: new Map()
  };

  globalThis.fetch = async (url) => {
    const key = String(url).replace(/^.*modules\/blank-inheritance\//, "");
    if (!(key in moduleFiles)) return { ok: false, status: 404, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => moduleFiles[key] };
  };

  // The parts of the `foundry` global the audio adapters reach through
  // foundry/io.mjs: a route builder and the file browser that finds authored
  // soundscape/cue files. browse() answers from `moduleFiles`, so a test
  // declaring `data/campaign/audio/cues/x.json` gets exactly that file listed.
  globalThis.foundry = {
    utils: {
      getRoute: (path) => `/${String(path).replace(/^\/+/, "")}`,
      debounce: (fn) => fn,
      escapeHTML: (s) => String(s),
      hasProperty: (obj, path) => path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj) !== undefined
    },
    applications: {
      apps: {
        FilePicker: {
          implementation: {
            async browse(source, target) {
              const prefix = `${String(target).replace(/^modules\/blank-inheritance\//, "")}/`;
              const files = Object.keys(moduleFiles)
                .filter((k) => k.startsWith(prefix) && k.slice(prefix.length).indexOf("/") === -1)
                .map((k) => `modules/blank-inheritance/${k}`);
              return { files, dirs: [] };
            }
          }
        }
      }
    }
  };

  // A minimal ApplicationV2 stand-in, just enough that a module which does
  // `class X extends HandlebarsApplicationMixin(ApplicationV2) { ... }` at
  // its own top level (scene-runner.mjs, sound-desk.mjs, phone.mjs, ...) can
  // be IMPORTED under this mock without throwing before a single test runs.
  // Nothing about ApplicationV2's real render/lifecycle behaviour is modelled
  // -- this project's own convention for those classes is live verification
  // in the real app (see reference_local_foundry_test_environment), not a
  // full mock. This exists only to unblock testing the plain exported
  // functions such files also carry alongside the class.
  class MockApplicationV2 {
    static DEFAULT_OPTIONS = {};
    static PARTS = {};
  }
  globalThis.foundry.applications.api = {
    ApplicationV2: MockApplicationV2,
    HandlebarsApplicationMixin: (Base) => class extends Base {}
  };
  globalThis.foundry.applications.handlebars = { renderTemplate: async () => "" };

  return {
    playlists,
    folders,
    contexts,
    emitted,
    played,
    settings: store,
    hooks,
    restore() {
      for (const [k, v] of Object.entries(previous)) {
        if (v === undefined) delete globalThis[k];
        else globalThis[k] = v;
      }
      MockPlaylist.collection = null;
      MockFolder.collection = null;
    }
  };
}

export { MockAudioContext, MockPlaylist };

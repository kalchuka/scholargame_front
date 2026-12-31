import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

test('lifting sound plays once per pickup and does not play on release', async () => {
  if (!globalThis.navigator) globalThis.navigator = { language: 'en' };
  const server = await createServer({
    configFile: false,
    logLevel: 'silent',
    ssr: { noExternal: ['phaser'] },
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    plugins: [{
      name: 'mock-phaser',
      enforce: 'pre',
      resolveId: id => id === 'phaser' ? '\0mock-phaser' : null,
      load: id => id === '\0mock-phaser' ? 'export default {}' : null
    }]
  });
  try {
    const { pickFood, dropFood, updateSorting } = await server.ssrLoadModule('/src/game/activities/sorting.ts');
    const { updateBridge } = await server.ssrLoadModule('/src/game/activities/bridge.ts');
    const { createAudioControls } = await server.ssrLoadModule('/src/game/systems/audio.ts');
    const options = new Map();
    const button = {
      setOrigin() { return this; }, setScrollFactor() { return this; },
      setDepth() { return this; }, setInteractive() { return this; }, on() { return this; }
    };
    const previousPhaser = globalThis.Phaser;
    globalThis.Phaser = { Scenes: { Events: { SHUTDOWN: 'shutdown' } } };
    try {
      createAudioControls.call({
        add: { text: () => button },
        scale: { width: 960 },
        sound: {
          context: {},
          add(key, config) {
            options.set(key, config);
            return { play: () => true, destroy() {} };
          }
        },
        cache: { audio: { exists: () => true } },
        events: { once() {} },
        updateSoundButton() {}
      });
    } finally {
      globalThis.Phaser = previousPhaser;
    }
    assert.ok(options.has('bag-lift'));
    assert.notEqual(options.get('bag-lift').loop, true);

    let starts = 0, stops = 0;
    const food = {
      id: 'q/1', questionId: 'q', name: 'bag', group: 'yes', explanation: 'ok',
      view: { setVisible() { return this; }, setPosition() { return this; } },
      message: { setText() {} }
    };
    const scene = {
      p: { x: 100, y: 460 },
      carrySound: {
        isPlaying: false,
        play() { starts++; this.isPlaying = true; return true; },
        stop() { stops++; this.isPlaying = false; }
      },
      findNearbyFood: () => food,
      chests: [], bridges: [],
      completeActivity() {}, recordMistake() {}, tone() {}
    };

    pickFood.call(scene);
    pickFood.call(scene);
    assert.equal(starts, 1);
    dropFood.call(scene);
    dropFood.call(scene);
    assert.equal(stops, 0);

    pickFood.call(scene);
    assert.equal(starts, 2);
    assert.equal(stops, 1);
    scene.chests = [{ questionId: 'q', x: 100, label: 'yes', sprite: { frame: { name: 1 }, setFrame() {} } }];
    updateSorting.call(scene);
    assert.equal(stops, 1);
    assert.equal(scene.carriedFood, undefined);

    scene.carrySound.isPlaying = false;
    pickFood.call(scene);
    scene.chests[0].label = 'no';
    updateSorting.call(scene);
    assert.equal(starts, 3);
    assert.equal(stops, 1);

    scene.carrySound.isPlaying = false;
    pickFood.call(scene);
    scene.bridges = [{ questionId: 'q', plateX: 100, done: false, onDeliver() {} }];
    updateBridge.call(scene);
    assert.equal(starts, 4);
    assert.equal(stops, 1);
    assert.equal(scene.carriedFood, undefined);
  } finally {
    await server.close();
  }
});

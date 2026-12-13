'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('../vendor/three.min.js');

// Run the browser's unmodified track and physics scripts in one shared scope.
const source = ['track.js', 'physics.js']
  .map(file => fs.readFileSync(path.join(__dirname, '../src', file), 'utf8'))
  .join('\n');
const { courses, makeTrack, createRun } = new Function(
  'THREE', source + '\nreturn { courses, makeTrack, createRun };'
)(THREE);

const dt = 1 / 120;
const throttle = { gas: 1, brake: 0, steer: 0, hand: false, boost: false };
function drive(run, steps, overrides = {}) {
  const input = { ...throttle, ...overrides };
  for (let i = 0; i < steps; i++) run.tick(dt, input);
}

assert.equal(courses.length, 3);
const tracks = courses.map((_, i) => makeTrack(i));
const test = createRun(tracks[0], true, false, () => {});
drive(test, 240);
const speed = test.p.v;
assert.ok(speed > 15, 'Acceleration');
drive(test, 24, { gas: 0, brake: 1 });
assert.ok(test.p.v < speed, 'Braking');
const energy = test.p.energy;
drive(test, 30, { boost: true });
assert.ok(test.p.boost && test.p.energy < energy && test.p.v > speed, 'Nitro');
const remaining = test.p.energy;
drive(test, 36, { hand: true, steer: 1 });
assert.ok(test.p.drifting && test.p.totalDrift > 0 && test.p.energy > remaining, 'Drift charge');

for (const track of tracks) {
  assert.ok(Number.isFinite(track.length) && track.length > 0);
  assert.ok(track.pt(0).distanceTo(track.pt(track.length)) < 1e-5, 'Closed circuit');
  for (const trial of [false, true]) {
    const events = [];
    const run = createRun(track, trial, false, name => {
      if (name !== 'lap' && name !== 'finish') return;
      events.push(name);
      if (trial) {
        const samples = run.ghostData;
        assert.ok(samples.length > 100, 'Recorded ghost samples');
        assert.ok(samples.every(s => s.length === 3 && s.every(Number.isFinite)));
        assert.ok(samples[0][0] < 200 && samples.at(-1)[0] > track.length * 99);
      }
    });
    assert.equal(run.rivals.length, trial ? 0 : 5);
    const input = { ...throttle };
    for (let i = 0; i < 240 / dt && !run.done; i++) {
      const { d, v, x, heading } = run.p;
      const curve = track.sample(d + 0.3 * v).k;
      input.steer = Math.max(-1, Math.min(1, v * curve - 0.15 * (x + v * heading * 0.4)));
      run.tick(dt, input);
    }
    assert.ok(run.done, 'Race completed');
    assert.deepEqual(events, ['lap', 'finish']);
    assert.equal(run.times.length, 2);
    assert.ok(run.times.every(t => Number.isFinite(t) && t > 0));
    assert.ok(Math.abs(run.times[0] + run.times[1] - run.clock) < 1e-6);
  }
  console.log('PASS', courses[track.idx].en);
}

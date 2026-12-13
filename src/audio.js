// SUNSHIFT: the engine, effects and score are synthesized locally.
function makeSound() {
  let ac, motor, score, effects, noise, mode = 2, paused = true, broken = false;
  let exhaust, body, road, wind, turbo, air, slipAir, slipTone, slipTone2;
  let bass, keys, lead, echoes, step = 0, next = 0, lastHit = -1;
  const unit = v => Math.max(0, Math.min(1, +v || 0));
  const note = n => 440 * Math.pow(2, (n - 69) / 12);
  const pulse = 60 / 124 / 4;
  function gain(dest, value = 0) {
    const g = ac.createGain();
    g.gain.value = value;
    g.connect(dest);
    return g;
  }
  function tone(type, f, q) {
    const b = ac.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    return b;
  }
  function wave(harmonics) {
    const s = new Float32Array(harmonics.length + 1);
    s.set(harmonics, 1);
    return ac.createPeriodicWave(new Float32Array(s.length), s);
  }
  function osc(type, hz) {
    const o = ac.createOscillator();
    if (typeof type === 'string') o.type = type;
    else o.setPeriodicWave(type);
    o.frequency.value = hz;
    return o;
  }
  function hiss() {
    const s = ac.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    return s;
  }
  function layer(type, filter, hz, q) {
    const src = type ? osc(type, 40) : hiss();
    const g = gain(motor), b = tone(filter, hz, q);
    src.connect(b);
    b.connect(g);
    if (type) src.start();
    else src.start(0, Math.random() * noise.duration);
    return {f: src.frequency, cutoff: b.frequency, amp: g.gain};
  }
  function mix() {
    if (!ac || broken) return;
    const t = ac.currentTime;
    effects.gain.setTargetAtTime(mode ? .85 : 0, t, .009);
    motor.gain.setTargetAtTime(mode && !paused ? .89 : 0, t, .028);
    score.gain.setTargetAtTime(mode === 2 && !paused ? .48 : 0, t, .024);
  }
  function unlock() {
    if (broken) return;
    try {
      if (!ac) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) { broken = true; return; }
        ac = new Audio({latencyHint: 'interactive'});
        const limiter = ac.createDynamicsCompressor();
        limiter.threshold.value = -9;
        limiter.knee.value = 6;
        limiter.ratio.value = 9;
        limiter.attack.value = .003;
        limiter.release.value = .16;
        limiter.connect(gain(ac.destination, .9));
        score = gain(limiter);
        motor = gain(limiter);
        effects = gain(limiter);
        noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = 2 * Math.random() - 1;

        // Unequal firing pulses and their resonances over two crank revolutions.
        const harmonics = Array.from({length: 60}, (_, i) => {
          const n = i + 1;
          return (.12 + (n % 3 === 0 ? .32 : 0) + (n % 6 === 0 ? .88 : 0))
            * (1 - .34 * Math.cos(n * 1.73)) * Math.exp(-.044 * n);
        });
        exhaust = layer(wave(harmonics), 'lowpass', 550, .38);
        body = layer(wave([.15, .18, 1, .05, .1, .55, 0, 0, .23]), 'lowpass', 340, .35);
        road = layer(null, 'bandpass', 150, .66);
        wind = layer(null, 'lowpass', 750, .3);
        turbo = layer('sine', 'lowpass', 2400, .3);
        air = layer(null, 'bandpass', 1800, .95);
        slipAir = layer(null, 'bandpass', 1200, 2.4);
        slipTone = layer('triangle', 'lowpass', 1650, .3);
        slipTone2 = layer('sine', 'lowpass', 1700, .3);
        bass = wave([1, .44, .3, .17, .08, .035]);
        keys = wave([1, .18, .27, .08, .06, .04]);
        lead = wave([1, .34, -.23, .12, -.095, .05, -.035]);
        echoes = gain(score, 1);
        const delay = ac.createDelay(.5);
        delay.delayTime.value = pulse * 3;
        echoes.connect(delay);
        delay.connect(gain(score, .24));
        delay.connect(gain(delay, .26));
        mix();
      }
      if (ac.state === 'suspended' || ac.state === 'interrupted') ac.resume().catch(() => {});
    } catch (_) { broken = true; }
  }
  function set(value) {
    mode = value === 0 ? 0 : value === 1 ? 1 : 2;
    mix();
  }
  function pause(flag) {
    if (paused === !!flag) return;
    paused = !!flag;
    if (paused) next = 0;
    mix();
  }

  // Short envelope with a soft attack. Stopped one-shot nodes are garbage collected.
  function fire(dest, src, t, len, volume, attack = .004, filter = null) {
    const g = gain(dest);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(volume, t + attack);
    g.gain.exponentialRampToValueAtTime(.00008, t + len);
    if (filter) { src.connect(filter); filter.connect(g); }
    else src.connect(g);
    src.start(t, filter ? Math.random() : 0);
    src.stop(t + len + .012);
  }
  function beep(dest, type, hz, t, len, vol, end = 0, attack = .004) {
    const src = osc(type, hz);
    src.frequency.setValueAtTime(hz, t);
    if (end) src.frequency.exponentialRampToValueAtTime(end, t + len * .8);
    fire(dest, src, t, len, vol, attack);
  }
  function burst(dest, type, hz, t, len, vol, end = 0, q = .65, attack = .003) {
    const b = tone(type, hz, q);
    b.frequency.setValueAtTime(hz, t);
    if (end) b.frequency.exponentialRampToValueAtTime(end, t + len * .88);
    fire(dest, hiss(), t, len, vol, attack, b);
  }
  function fx(name) {
    if (!ac || broken || !mode) return;
    const t = ac.currentTime + .004;
    const ping = (hz, delay, len, vol, end, type = 'triangle') =>
      beep(effects, type, hz, t + delay, len, vol, end);
    switch (name) {
      case 'tick': ping(660, 0, .27, .25); ping(1320, 0, .13, .066); break;
      case 'go': ping(988, 0, .49, .23); ping(1318, .072, .69, .19);
        burst(effects, 'bandpass', 520, t, .42, .38, 3800); break;
      case 'click': ping(645, 0, .08, .135, 820); ping(1245, .035, .11, .081); break;
      case 'hit':
        if (t - lastHit < .14) return;
        lastHit = t;
        ping(135, 0, .28, .47, 36, 'sine');
        burst(effects, 'lowpass', 3100, t, .35, .86, 160);
        burst(effects, 'bandpass', 2350, t + .049, .24, .29, 810);
        break;
      case 'nitro':
        burst(effects, 'bandpass', 540, t, .9, .54, 4200, .8, .07);
        ping(74, 0, .54, .32, 37, 'sine'); ping(260, .03, .47, .11, 1000); break;
      case 'pass':
        burst(effects, 'bandpass', 1550, t, .39, .32, 240, .56, .076);
        ping(320, .062, .25, .046, 179); break;
      case 'shift':
        burst(effects, 'bandpass', 3100, t, .185, .17, 700);
        ping(103, .022, .105, .112, 55); break;
      case 'lap': case 'finish':
        (name === 'lap' ? [76, 79, 83] : [64, 71, 76, 79, 81, 83, 88]).forEach((n, i) => {
          ping(note(n), i * .096, .71, .178, 0, keys);
          ping(note(n - 12), i * .096, .48, .123);
        });
        if (name === 'finish') burst(effects, 'highpass', 5900, t + .57, 1.42, .125);
        break;
    }
  }

  // 32-bar loop in E minor, with an answering phrase and a half-time break.
  const chords = [
    [40, 55, 59, 62, 66], [36, 55, 59, 64, 67], [31, 55, 59, 62, 69],
    [38, 54, 57, 62, 64], [33, 55, 60, 64, 69], [35, 54, 57, 63, 66]
  ];
  const changes = [0,1,2,3,0,1,4,3, 0,1,2,3,4,1,3,5, 1,3,0,2,1,4,3,5, 0,1,2,3,4,1,3,5];
  const phrases = [
    [71,0,74,0,0,76,0,0, 0,74,0,71,0,67,0,0],
    [0,0,67,0,0,71,0,72, 0,0,71,0,0,67,0,0],
    [71,0,0,74,0,0,79,0, 0,0,78,0,0,74,0,0],
    [69,0,0,0,0,66,0,0, 69,0,74,0,0,69,0,0],
    [72,0,0,0,71,0,0,69, 0,0,67,0,0,64,0,0],
    [66,0,69,0,0,71,0,0, 0,75,0,0,71,0,0,0]
  ];
  function beat(index, t) {
    const bar = (index >> 4) % 32, s = index & 15;
    const c = changes[bar], chord = chords[c], rest = bar >= 16 && bar < 20;
    if (s % (rest ? 8 : 4) === 0 || (bar % 8 === 7 && s === 14)) {
      beep(score, 'sine', 151, t, .247, .39, 41, .002);
      burst(score, 'lowpass', 2000, t, .047, .14);
    }
    if (s === (rest ? 8 : 4) || (!rest && s === 12)) {
      burst(score, 'bandpass', 2210, t, .28, .26, 950);
      burst(score, 'highpass', 3200, t + .016, .19, .1);
      beep(score, 'triangle', 194, t, .105, .105, 141);
    }
    if (s % 2 === 0 || (bar % 4 === 3 && s > 11)) {
      burst(score, 'highpass', 7200, t, s % 4 === 2 ? .13 : .057, s % 4 === 2 ? .066 : .035);
    }
    if (!rest && (s % 4 === 2 || s === 0 || s === 7 || s === 11 || s === 15)) {
      const octave = s === 7 || s === 11 ? 12 : 0;
      beep(score, bass, note(chord[0] + octave), t, .31, octave ? .11 : .2);
    }
    if (s === 0 || s === 8 || (!rest && s === 14)) {
      for (let i = 1; i < 5; i++) {
        beep(score, keys, note(chord[i]), t + i * .004, rest ? 1.65 : .73, .055, 0, .055);
      }
    }
    if ((bar < 4 || rest || bar >= 24) && s % 2 === 0) {
      const arp = chord[[1,2,3,4,3,2,4,2][s >> 1]];
      beep(echoes, keys, note(arp + 12), t, .28, .049);
    }
    if (bar >= 4 && !rest && phrases[c][s]) {
      const n = phrases[c][s], f = note(n);
      beep(echoes, lead, f, t, .57, .112, 0, .016);
      beep(echoes, keys, f * 1.005, t + .006, .44, .041, 0, .024);
    }
  }
  function update(dt, rpm, throttle, slip, boost, speed) {
    if (!ac || broken || paused || !mode) return;
    const t = ac.currentTime;
    const r = unit(rpm), gas = unit(throttle), sk = unit(slip), v = unit(speed / 290);
    const crank = 7.6 + 63 * r + .12 * Math.sin(t * 12) + .051 * Math.sin(t * 37);
    const drive = (node, hz, cutoff, level, tau = .038) => {
      if (node.f) node.f.setTargetAtTime(hz, t, tau);
      if (cutoff) node.cutoff.setTargetAtTime(cutoff, t, tau);
      node.amp.setTargetAtTime(level, t, tau);
    };
    drive(body, crank * .997, 260 + 260 * r, .099 + .072 * gas);
    drive(exhaust, crank, 480 + 870 * r + 760 * gas, .122 + .128 * gas + .035 * r);
    drive(road, 0, 170 + 230 * v, .013 + .19 * v);
    drive(wind, 0, 590 + 850 * v, .27 * v * v);
    drive(turbo, 490 + 940 * r, 0, .009 * gas * r + (boost ? .014 : 0), .125);
    drive(air, 0, 840 + 1460 * r, .029 * gas * r + (boost ? .166 : 0), .067);
    const squeal = 755 + 195 * sk + 135 * v + 36 * Math.sin(33 * t) + 15 * Math.sin(71 * t);
    drive(slipAir, 0, squeal * 1.54, .31 * sk);
    drive(slipTone, squeal, 0, .043 * sk, .024);
    drive(slipTone2, squeal * 1.114 + 19 * Math.sin(28 * t), 0, .021 * sk, .028);
    if (mode === 2) {
      if (next < t) next = t + .012;
      while (next < t + .143) {
        beat(step, next);
        step = (step + 1) % 512;
        next += pulse;
      }
    }
  }
  return {unlock, set, update, fx, pause};
}

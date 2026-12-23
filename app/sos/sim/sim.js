// Sensor-trace simulator: physics-based synthetic traces with noise for every scenario in
// portfolio #133. Same format classify() reads. Deterministic per seed. Node or browser.
//
// Physics used:
//   impact pulse   half-sine of length T that removes speed dv: peak a = dv * pi / (2T)
//   free fall      reads ~0 g for t seconds; impact speed v = g t, drop height h = 1/2 g t^2
//   braking        at most ~1 g (tyre grip); hard braking from 40 km/h takes ~2-3 s at 0.4-0.5 g
//   phone sensor   clips at +-8 g per axis (common for phone accelerometers)

const G = 9.81;
const CLIP = 8;
export const HAND = [0, 0.7, 0.71];   // phone held upright-ish (gravity reading, g)
export const MOUNT = [0, 0.5, 0.87];  // phone in a car mount or pocket
export const FLAT = [0, 0, 1];        // lying screen up
const ONSIDE = [1, 0, 0.05];   // turned over on its side

function rng(seed) {
  let a = seed >>> 0;
  const u = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const n = () => Math.sqrt(-2 * Math.log(u() || 1e-9)) * Math.cos(2 * Math.PI * u());
  return { u, n };
}
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
export const halfSine = (t, t0, len, peak) => (t >= t0 && t < t0 + len ? peak * Math.sin((Math.PI * (t - t0)) / len) : 0);
export const impactPeakG = (dvMs, lenS) => (dvMs * Math.PI) / (2 * lenS) / G;

// segments: functions of t returning { g: gravity-direction reading, extra: [x,y,z] in g, kmh, freeFall, vib }
export function build(seed, dur, frame, touches = []) {
  const r = rng(seed);
  const hz = 60, acc = [], gps = [], rot = [], turn = rng(seed + 90001); // its own noise, so the other readings stay as they were
  let was = null;
  for (let i = 0; i < dur * hz; i++) {
    const t = i / hz, f = frame(t, r);
    const base = f.freeFall ? [0, 0, 0] : norm(f.g);
    const v = f.vib ?? 0.01;
    acc.push(base.map((b, k) => {
      const x = b + (f.extra?.[k] ?? 0) + r.n() * (0.02 + v);
      return Math.max(-CLIP, Math.min(CLIP, x));
    }));
    // The rotation sensor: how far the phone turned since the last reading, plus any spin, in degrees per second.
    const dir = f.freeFall ? was : base, c = was && dir ? [was[1] * dir[2] - was[2] * dir[1], was[2] * dir[0] - was[0] * dir[2], was[0] * dir[1] - was[1] * dir[0]] : [0, 0, 0];
    rot.push(c.map((x, k) => Math.max(-2000, Math.min(2000, x * hz * 57.3 + (f.spin?.[k] ?? 0) + turn.n() * (0.3 + (f.shake ?? 0))))));
    was = dir;
  }
  for (let t = 0; t < dur; t++) gps.push({ t, kmh: Math.max(0, frame(t, r).kmh + r.n() * 0.5) });
  return { hz, acc, rot, gps, touches };
}

export const walk = (t) => [0, 0.08 * Math.sin(2 * Math.PI * 1.8 * t), 0.25 * Math.sin(2 * Math.PI * 1.8 * t)];
export const lerp = (a, b, x) => a + (b - a) * Math.max(0, Math.min(1, x));

// Each scenario: (seed) => trace. `expect` is the label classify() should give.
export const scenarios = {
  carCrash: {
    expect: "ACCIDENT",
    make: (s) => {
      const t0 = 10, len = 0.08 + (s % 5) * 0.01, dv = 40 / 3.6; // 40 km/h to 0
      const pk = impactPeakG(dv, len), turn = s % 2 ? ONSIDE : MOUNT;
      return build(s, 30, (t) => t < t0
        ? { g: MOUNT, kmh: 40, vib: 0.04 }
        : { g: t < t0 + 1 ? MOUNT : turn, extra: [0, -halfSine(t, t0, len, pk), 0], kmh: lerp(40, 0, (t - t0) / len), vib: 0.01 });
    },
  },
  hardBraking: {
    expect: null,
    make: (s) => {
      const t0 = 10, d = 2 + (s % 3) * 0.5, a = 40 / 3.6 / d / G; // 0.4-0.57 g
      return build(s, 32, (t) => {
        if (t < t0) return { g: MOUNT, kmh: 40, vib: 0.04 };
        if (t < t0 + d) return { g: MOUNT, extra: [0, -a, 0], kmh: lerp(40, 0, (t - t0) / d), vib: 0.04 };
        if (t < t0 + d + 3) return { g: MOUNT, kmh: 0, vib: 0.02 };
        return { g: MOUNT, extra: [0, 0.2, 0], kmh: lerp(0, 30, (t - t0 - d - 3) / 6), vib: 0.04 };
      });
    },
  },
  speedBump: {
    expect: null,
    make: (s) => {
      const t0 = 10, up = 2 + (s % 4) * 0.4; // 2-3.2 g, then a short dip
      return build(s, 30, (t) => ({ g: MOUNT, extra: [0, 0, halfSine(t, t0, 0.12, up) - halfSine(t, t0 + 0.12, 0.15, 0.8)], kmh: 30, vib: 0.05 }));
    },
  },
  potholeSevere: { // a false-positive check: a 5 g spike, but speed carries on
    expect: null,
    make: (s) => build(s, 30, (t) => ({ g: MOUNT, extra: [0, 0, halfSine(t, 10, 0.05, 5 + (s % 3))], kmh: 30, vib: 0.06 })),
  },
  phoneDropped: {
    expect: null,
    make: (s) => {
      const t0 = 8, ff = 0.28 + (s % 3) * 0.02, pk = impactPeakG(G * ff, 0.02); // ~0.4 m
      const t1 = t0 + ff, up = t1 + 3 + (s % 3);
      return build(s, 30, (t) => {
        if (t < t0) return { g: HAND, extra: walk(t), kmh: 5 };
        if (t < t1) return { freeFall: true, kmh: 5 };
        if (t < up) return { g: FLAT, extra: [0, 0, halfSine(t, t1, 0.02, pk)], kmh: 0 };
        return { g: HAND, extra: walk(t), kmh: 5 };
      }, [up]);
    },
  },
  phoneDroppedLeft: { // dropped and left on the floor: short free fall, so still nothing
    expect: null,
    make: (s) => {
      const t0 = 8, ff = 0.3, pk = impactPeakG(G * ff, 0.02);
      return build(s, 30, (t) => (t < t0 ? { g: HAND, extra: walk(t), kmh: 5 } : t < t0 + ff ? { freeFall: true, kmh: 0 } : { g: FLAT, extra: [0, 0, halfSine(t, t0 + ff, 0.02, pk)], kmh: 0 }));
    },
  },
  personFalls: {
    expect: "FALL",
    make: (s) => {
      const t0 = 8, ff = 0.5 + (s % 4) * 0.05, t1 = t0 + ff; // 1.2-2 m
      const pk = impactPeakG(G * ff, 0.06);
      return build(s, 32, (t) => {
        if (t < t0) return { g: HAND, extra: walk(t), kmh: s % 2 ? 5 : 0 };
        if (t < t1) return { freeFall: true, kmh: 0 };
        return { g: FLAT, extra: [0, 0, halfSine(t, t1, 0.06, pk) + halfSine(t, t1 + 0.2, 0.1, 1.5)], kmh: 0 };
      });
    },
  },
  twoWheelerCrash: {
    expect: "ACCIDENT",
    make: (s) => {
      const r = rng(s * 7 + 1), t0 = 10, v = 30 + (s % 4) * 5;
      const hits = [{ t: t0, v: [r.n(), -5 - r.u() * 3, r.n()] }];
      for (let k = 1; k < 7; k++) hits.push({ t: t0 + 0.2 * k + r.u() * 0.05, v: [r.n() * 4, r.n() * 4, r.n() * 4] });
      return build(s, 32, (t) => {
        if (t < t0) return { g: MOUNT, kmh: v, vib: 0.05 };
        const ex = [0, 0, 0];
        for (const h of hits) for (let k = 0; k < 3; k++) ex[k] += halfSine(t, h.t, 0.06, h.v[k]);
        const tumbling = t < t0 + 1.5;
        return { g: tumbling ? [Math.sin(5 * t), Math.cos(5 * t), 0.3] : ONSIDE, extra: ex, kmh: lerp(v, 0, (t - t0) / 1.5), vib: tumbling ? 0.3 : 0.01 };
      });
    },
  },
  pedestrianHit: {
    expect: "ACCIDENT",
    make: (s) => {
      const t0 = 8, pk = impactPeakG(6 + (s % 3), 0.08);
      return build(s, 32, (t) => {
        if (t < t0) return { g: HAND, extra: walk(t), kmh: 5 };
        if (t < t0 + 1.2) return { g: [Math.sin(4 * t), 0.3, Math.cos(4 * t)], extra: [halfSine(t, t0, 0.08, pk), 0, halfSine(t, t0 + 0.8, 0.08, 3)], kmh: lerp(5, 0, t - t0), vib: 0.2 };
        return { g: ONSIDE, kmh: 0 };
      });
    },
  },
  crashPersonFine: { // a real crash, but the person picks up the phone at once: no guess
    expect: null,
    make: (s) => {
      const tr = scenarios.carCrash.make(s);
      tr.touches = [14];
      return tr;
    },
  },
  sitDownHard: { // big-ish bump (~2.5 g) then still and untouched: no spike, nothing
    expect: null,
    make: (s) => build(s, 30, (t) => (t < 8 ? { g: HAND, extra: walk(t), kmh: 4 } : { g: MOUNT, extra: [0, 0, halfSine(t, 8, 0.1, 1.5)], kmh: 0 })),
  },
};

// Harder cases from reverse-engineering real incidents (13 Dec). `want` is what SOS should do; `gap: true` marks
// cases the engine misses today. They are measured, not hidden: see the gap issue. Kept apart from `scenarios`
// so the passing set stays a strict regression test.
export const gapScenarios = {
  slowTwoWheelerCrash: { // 20 km/h crash into a car or a kerb: common in city traffic, softer peak (2.7 to 4.4 g)
    want: "ACCIDENT", gap: true,
    make: (s) => {
      const t0 = 10, len = 0.1 + (s % 5) * 0.02, pk = impactPeakG(20 / 3.6, len);
      return build(s, 30, (t) => t < t0 ? { g: MOUNT, kmh: 20, vib: 0.05 }
        : { g: t < t0 + 1 ? MOUNT : ONSIDE, extra: [0, -halfSine(t, t0, len, pk), 0], kmh: lerp(20, 0, (t - t0) / len), vib: 0.01 });
    },
  },
  faintCollapse: { // a person slumps while holding the phone: no clean free fall, a soft end at about 2 g, then still
    want: "FALL", gap: true,
    make: (s) => build(s, 32, (t) => {
      if (t < 8) return { g: HAND, extra: walk(t), kmh: s % 2 ? 4 : 0 };
      if (t < 8.7) return { g: [0, 0.7 - 0.7 * lerp(0, 1, (t - 8) / 0.7), 0.71 + 0.29 * lerp(0, 1, (t - 8) / 0.7)], extra: [0, 0, 0], kmh: 0, vib: 0.05 };
      return { g: FLAT, extra: [0, 0, halfSine(t, 8.7, 0.12, 1.8 + (s % 3) * 0.3)], kmh: 0 };
    }),
  },
  tossedOnBed: { // false-positive check: a 0.5 s toss, soft landing at 2.5 g, left there
    want: null,
    make: (s) => build(s, 30, (t) => t < 8 ? { g: HAND, extra: walk(t), kmh: 0 } : t < 8.5 ? { freeFall: true, kmh: 0 } : { g: FLAT, extra: [0, 0, halfSine(t, 8.5, 0.15, 2.5)], kmh: 0 }),
  },
  panicRun: { // sudden run from a walk: 3 Hz, big steps, speed 12 to 15 km/h. No label exists for it yet
    want: "RUN", gap: true,
    make: (s) => build(s, 30, (t) => t < 10
      ? { g: HAND, extra: walk(t), kmh: 5 }
      : { g: HAND, extra: [0.2 * Math.sin(2 * Math.PI * 3 * t), 0.5 * Math.sin(2 * Math.PI * 3 * t), 1.2 * Math.sin(2 * Math.PI * 3 * t)], kmh: 12 + (s % 4), vib: 0.1 }),
  },
  crashPhoneInBackpack: { // crash at 40 km/h, phone cushioned in a bag: longer pulse (0.18 s), lower peak
    want: "ACCIDENT", gap: false,
    make: (s) => { const t0 = 10, len = 0.18, pk = impactPeakG(40 / 3.6, len); return build(s, 30, (t) => t < t0 ? { g: MOUNT, kmh: 40, vib: 0.04 } : { g: ONSIDE, extra: [0, -halfSine(t, t0, len, pk), 0], kmh: lerp(40, 0, (t - t0) / len), vib: 0.01 }); },
  },
};

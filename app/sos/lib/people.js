// People the camera sees. Pure functions; the detector itself (vision/human.esm.js) runs only on this phone.
// It counts people in view. It never recognises a face and nothing leaves the phone. A hint, never confirmed.

export const PEOPLE = { minScore: 0.3, everyS: 1, max: 10, holdS: 3, selfArea: 0.12 }; // "in view" = most seen in the last 3 looks, so one missed look does not drop a person

// objects: [{ label, score }] from the detector. Returns how many people are in view now.
// On the front camera the person holding the phone fills most of the picture: that one is you, not someone nearby.
export function countPeople(objects, front) {
  const seen = (objects || []).filter((o) => o && o.label === "person" && o.score >= PEOPLE.minScore);
  const self = front && seen.some((o) => o.boxRaw && o.boxRaw[2] * o.boxRaw[3] >= PEOPLE.selfArea) ? 1 : 0;
  return seen.length - self;
}

// Keeps the most seen at once and when, so the message and the evidence note can say it.
export function stepPeople(st, n, clock) {
  const s = st || { now: 0, most: 0, at: null, last: [] };
  const last = [...(s.last || []), n].slice(-PEOPLE.holdS), now = Math.max(...last);
  return now > s.most ? { now, most: now, at: clock, last } : { ...s, now, last };
}

// The detector's settings: object detection only, models from Haq itself, nothing stored or fetched elsewhere.
export const DETECTOR = {
  backend: "humangl", modelBasePath: "./vision/models/", cacheModels: false, warmup: "none", debug: false,
  filter: { enabled: false }, face: { enabled: false }, body: { enabled: false }, hand: { enabled: false },
  gesture: { enabled: false }, segmentation: { enabled: false },
  object: { enabled: true, modelPath: "centernet.json", minConfidence: PEOPLE.minScore, maxDetected: PEOPLE.max },
};

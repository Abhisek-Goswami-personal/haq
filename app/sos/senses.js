// Camera, sound and evidence. Everything is opt in, in memory, and stays on this phone.
// Flow: person taps Allow -> the phone asks -> light and sound are read only while this page is open
// -> person taps Start recording (never automatic) -> Save puts a file on the phone -> Clear drops it.
// Nothing is uploaded. The evidence note holds a SHA-256 fingerprint so the file can be shown unchanged.
import { brightness, lightLevel, lightClue, shadowStep, gainFor, lift } from "./lib/light.js";
import { levelDb, frameOn, alarmHeard } from "./lib/sound.js";
import { countPeople, stepPeople, DETECTOR, PEOPLE } from "./lib/people.js";

const MAX_S = 300; // 5 minutes of recording, then it stops by itself
const pick = (list) => list.find((m) => globalThis.MediaRecorder?.isTypeSupported?.(m)) || "";

export function initSenses({ $, t, lang, ctx }) {
  const st = { stream: null, audio: null, timer: null, rec: null, chunks: [], t0: 0, mime: "", blob: null, hash: null, name: null, stats: null, light: null, frames: [], alarm: false, sh: {}, shadows: 0, shadowAt: null, people: null, det: null, busy: false, recs: [] };
  const say = (id, text) => { $(id).textContent = text; $(id).hidden = !text; };
  // The status line remembers its key (data-t), so it follows a language change like every other label.
  const tell = (key) => { say("senseMsg", key ? t(lang(), key) : ""); if (key) $("senseMsg").dataset.t = key; else delete $("senseMsg").dataset.t; };
  const fresh = () => ({ max: -Infinity, sum: 0, n: 0 });
  const buttons = () => {
    const on = !!st.stream, rec = st.rec?.state === "recording", has = !!st.blob;
    $("senseAllow").hidden = on; $("senseLive").hidden = !on;
    $("recStart").hidden = !on || rec; $("recStop").hidden = !rec;
    $("saveRec").hidden = !has; $("saveNote").hidden = !has && !on; $("clearRec").hidden = !has && !on;
    $("recHint").hidden = !has;
    $("camflip").hidden = !on || st.mode === "sound"; $("camflip").disabled = rec; $("senseMode").disabled = rec; // switching would cut the file
    if (rec) tell("cam.recording"); else if ($("senseMsg").dataset.t === "cam.recording") tell(""); // the notice goes when the recording stops
  };

  const cam = (mode) => (mode === "sound" ? false : { facingMode: mode === "front" ? "user" : "environment", width: { ideal: 640 }, height: { ideal: 480 } }); // big enough to see a second person further away
  const hasVideo = () => !!st.stream && st.stream.getVideoTracks().length > 0;
  // Camera and sound off, recordings kept (used when the person changes from Followed or Hurt to something else).
  function pause() {
    if (!st.stream || st.rec?.state === "recording") return;
    clearInterval(st.timer); st.timer = null;
    st.stream.getTracks().forEach((x) => x.stop()); st.stream = null;
    st.audio?.close?.().catch(() => {}); st.audio = null; st.an = null;
    $("senseVideo").srcObject = null; $("senseVideo").hidden = true;
    for (const id of ["senseLight", "senseSound", "sensePeople"]) say(id, "");
    tell("senses.off"); buttons();
  }
  // Show the camera (or hide it) and, if the phone takes the camera away, keep the sound going.
  const showVideo = () => {
    const v = hasVideo(); $("senseVideo").hidden = !v; st.light = v ? st.light : null; if (!v) say("senseLight", "");
    if (v) { $("senseVideo").srcObject = st.stream; $("senseVideo").play?.().catch(() => {}); }
    for (const tr of st.stream?.getVideoTracks() || []) tr.onended = () => { st.stream?.removeTrack(tr); st.mode = $("senseMode").value = "sound"; showVideo(); tell("senses.camgone"); };
  };
  // Switch camera (back, front, or off) while sound keeps running. Not while recording: that would cut the file.
  async function switchCam() {
    const mode = $("senseMode").value;
    if (!st.stream) return;
    if (st.rec?.state === "recording") { $("senseMode").value = st.mode; tell("senses.switchrec"); return; }
    for (const tr of st.stream.getVideoTracks()) { tr.onended = null; tr.stop(); st.stream.removeTrack(tr); }
    if (mode !== "sound") {
      try { const v = await navigator.mediaDevices.getUserMedia({ video: cam(mode) }); st.stream.addTrack(v.getVideoTracks()[0]); }
      catch { $("senseMode").value = "sound"; tell("senses.denied"); }
    }
    st.lit = false; $("lamp").hidden = true; $("camlight").textContent = t(lang(), "cam.light");
    st.mode = $("senseMode").value; if (st.mode === mode) tell(""); showVideo();
  }

  async function allow() {
    const mode = $("senseMode").value;
    try {
      st.stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: cam(mode) });
    } catch { tell("senses.denied"); st.stream = null; buttons(); return; }
    tell("");
    st.stats = fresh(); st.frames = []; st.alarm = false; st.light = null; st.mode = mode; st.sh = {}; st.shadows = 0; st.shadowAt = null; st.people = null;
    showVideo();
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (AC) {
      st.audio = new AC(); const src = st.audio.createMediaStreamSource(st.stream), an = st.audio.createAnalyser(); an.fftSize = 2048; src.connect(an); // analysed only; never played back
      st.an = an; st.buf = new Float32Array(an.fftSize);
    }
    let tick = 0;
    st.timer = setInterval(() => {
      const now = performance.now() / 1000;
      if (st.an) {
        st.an.getFloatTimeDomainData(st.buf);
        const db = levelDb(st.buf);
        if (Number.isFinite(db)) { const q = Math.max(db, -90); st.stats.max = Math.max(st.stats.max, q); st.stats.sum += q; st.stats.n++; } // below -90 dB is silence
        st.frames.push({ t: now, on: frameOn(st.buf, st.audio.sampleRate) });
        while (st.frames.length && now - st.frames[0].t > 6) st.frames.shift();
        st.alarm = alarmHeard(st.frames, now);
        say("senseSound", `${t(lang(), "sound.level", { l: Number.isFinite(db) && db >= -90 ? `${Math.round(db)} dB` : t(lang(), "sound.quiet") })}${st.alarm ? " " + t(lang(), "sound.alarm") : ""}`);
      }
      if (hasVideo()) { ++tick; sampleLight(); } // 10 times a second, so a quick shadow is seen
      if (hasVideo() && tick % (PEOPLE.everyS * 10) === 0) seePeople(); // once a second
      if (st.rec?.state === "recording") {
        const s = Math.round(now - st.t0);
        say("recInfo", t(lang(), "rec.on", { s }));
        if (s >= MAX_S) { stopRec(); say("recInfo", t(lang(), "rec.max")); }
      }
    }, 100);
    buttons();
  }

  // Low light: ask the camera itself for a brighter picture (longer exposure, exposure boost) where the phone allows it,
  // and offer the back light. Each is tried once per camera; a phone that cannot simply carries on.
  function night() {
    const tr = st.stream?.getVideoTracks()[0], dark = st.light && st.light.level !== "bright";
    const caps = tr?.getCapabilities?.() || {};
    $("camlight").hidden = !(tr && (st.mode === "front" || caps.torch) && (dark || st.lit));
    if (!tr || !dark || st.nightId === tr.id) return;
    st.nightId = tr.id;
    const adv = {};
    if (caps.exposureCompensation) adv.exposureCompensation = caps.exposureCompensation.max;
    if (caps.exposureMode?.includes("continuous")) adv.exposureMode = "continuous";
    tr.applyConstraints({ ...tr.getConstraints(), frameRate: { max: 10 }, advanced: [adv] }).catch(() => {});
  }
  function light() {
    const tr = st.stream?.getVideoTracks()[0]; if (!tr) return;
    st.lit = !st.lit;
    if (st.mode === "front") $("lamp").hidden = !st.lit;
    else tr.applyConstraints({ advanced: [{ torch: st.lit }] }).catch(() => { st.lit = false; });
    $("camlight").textContent = t(lang(), st.lit ? "cam.lightoff" : "cam.light");
  }
  function sampleLight() {
    const v = $("senseVideo"); if (!v.videoWidth) return;
    const c = st.cv || (st.cv = document.createElement("canvas")); c.width = c.height = 16;
    const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(v, 0, 0, 16, 16);
    const d = g.getImageData(0, 0, 16, 16).data; let r = 0, gg = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
    const n = d.length / 4, y = brightness({ r: r / n, g: gg / n, b: b / n });
    st.light = { y, level: lightLevel(y) };
    night();
    const r2 = shadowStep(st.sh, y, performance.now() / 1000); st.sh = r2.s;
    if (r2.passed) { st.shadows++; const d = new Date(); st.shadowAt = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; }
    const c2 = ctx(), clue = lightClue(c2.phase, st.light.level);
    say("senseLight", `${t(lang(), `light.${st.light.level}`)}${clue ? " " + t(lang(), `clue.${clue}`) : ""}${st.shadows ? " " + t(lang(), "light.shadow", { n: st.shadows, at: st.shadowAt }) : ""}`);
  }

  // People in view: the detector loads the first time the camera is on (about 6 MB, from Haq itself), then
  // looks once a second. If the phone can't run it, SOS carries on without a count.
  // People in view: the detector loads the first time the camera is on (about 6 MB, from Haq itself), then
  // looks once a second. Phones differ: try the fast graphics path, then plain WebGL, then the processor.
  // If none works, say so plainly; SOS carries on without a count.
  const BACKENDS = ["humangl", "webgl", "cpu"];
  async function seePeople() {
    if (st.busy || st.det === false) return;
    st.busy = true;
    try {
      if (!st.det) {
        say("sensePeople", t(lang(), "people.wait"));
        const { Human } = await import("./vision/human.esm.js");
        st.bi = st.bi || 0; st.det = new Human({ ...DETECTOR, backend: BACKENDS[st.bi] }); await st.det.load();
      }
      const v = $("senseVideo"); if (!v.videoWidth) return;
      const gain = gainFor(st.light?.y); let src = v;
      if (gain > 1) { // low light: look at a brightened copy; the recording itself is not changed
        const c = st.pc || (st.pc = document.createElement("canvas")); c.width = v.videoWidth; c.height = v.videoHeight;
        const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(v, 0, 0);
        const im = g.getImageData(0, 0, c.width, c.height); lift(im.data, gain); g.putImageData(im, 0, 0); src = c;
      }
      const r = await st.det.detect(src), d = new Date();
      if (r.error) throw new Error(r.error);
      st.people = stepPeople(st.people, countPeople(r.object, st.mode === "front"), `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
      if (!st.people.now && st.light?.level === "dark") say("sensePeople", t(lang(), "people.dark")); else
        say("sensePeople", t(lang(), st.mode === "front" ? "people.seenfront" : "people.seen", { n: st.people.now, m: st.people.most }) + (gain > 1 ? " " + t(lang(), "people.low") : ""));
    } catch {
      if (!st.det && !(await fetch("./vision/human.esm.js", { method: "HEAD" }).then((r) => r.ok && !r.redirected, () => false))) { say("sensePeople", t(lang(), "people.net")); return; } // the counter could not be fetched: not the phone's fault, try again on the next look
      st.bi = (st.bi || 0) + 1; st.det = st.bi < BACKENDS.length ? null : false; // next path on the next look
      if (st.det === false) say("sensePeople", t(lang(), "people.off"));
    } finally { st.busy = false; }
  }

  function startRec() {
    if (!st.stream || st.rec?.state === "recording") return;
    st.chunks = []; st.blob = null; st.hash = null;
    const video = st.stream.getVideoTracks().length > 0;
    st.mime = pick(video ? ["video/webm;codecs=vp9,opus", "video/webm", "video/mp4"] : ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"]);
    try { st.rec = new MediaRecorder(st.stream, { ...(st.mime ? { mimeType: st.mime } : {}), videoBitsPerSecond: 600000, audioBitsPerSecond: 32000 }); } catch { tell("senses.denied"); return; }
    st.rec.ondataavailable = (e) => { if (e.data?.size) st.chunks.push(e.data); };
    st.rec.onstop = finish;
    st.t0 = performance.now() / 1000; st.rec.start(1000); buttons();
  }
  const stopRec = () => { if (st.rec?.state === "recording") st.rec.stop(); };
  async function finish() {
    const type = st.rec.mimeType || st.mime || "video/webm";
    st.blob = new Blob(st.chunks, { type }); st.chunks = [];
    const secs = Math.max(1, Math.round(performance.now() / 1000 - st.t0));
    const buf = await st.blob.arrayBuffer();
    st.hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", buf))].map((x) => x.toString(16).padStart(2, "0")).join("");
    const d = new Date(), p = (n) => String(n).padStart(2, "0");
    const cam = st.rec.stream?.getVideoTracks().length ? st.mode : "sound"; // which camera made it, so two files never share a name
    st.name = `haq-sos-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}-${cam}.${type.includes("mp4") ? "mp4" : type.startsWith("audio") ? "weba" : "webm"}`;
    st.secs = secs;
    st.recs.push({ name: st.name, secs, size: st.blob.size, hash: st.hash, cam, at: `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}` });
    say("recInfo", t(lang(), "rec.done", { s: secs, h: st.hash.slice(0, 12) }));
    buttons();
  }

  function download(blob, name) {
    const u = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 10000);
  }
  function note() {
    const c = ctx(), f = c.fix, d = new Date(), p = (n) => String(n).padStart(2, "0");
    const L = ["Haq SOS evidence note. Made on this phone. Not uploaded.",
      `Made: ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())} (phone time)`,
      f ? `Place: ${f.lat.toFixed(5)}, ${f.lon.toFixed(5)}, accurate to about ${Math.round(f.acc)} m (last position the phone had)` : "Place: not found",
      `Typed by the person: ${c.use || "nothing"}`,
      `Phone guess: ${c.guess ? c.guess.label + ", " + c.guess.ageS + " s ago, not confirmed" : "none"}`,
      `Time of day: ${c.tod || "unknown"} (phone clock)`,
      `Sky: ${c.phase && Number.isFinite(c.elev) ? `${c.phase} (sun ${Math.abs(Math.round(c.elev))} degrees ${c.elev >= 0 ? "above" : "below"} the horizon)` : "not known (no location yet)"}`,
      `Camera light: ${st.light ? `${st.light.level} (average ${Math.round(st.light.y)} of 255)` : "not read"}`,
      st.stats?.n ? `Sound: loudest ${Math.round(st.stats.max)} dB, average ${Math.round(st.stats.sum / st.stats.n)} dB, relative to the microphone (not real loudness)` : "Sound: not read",
      `Shadows passing the camera: ${st.shadows ? `${st.shadows} (last at ${st.shadowAt}), a hint only` : "none seen"}`,
      `People seen by the camera: ${st.people?.most ? `at most ${st.people.most} at once (at ${st.people.at}), counted on this phone, no faces recognised, a hint only` : st.light?.level === "dark" ? "too dark to count" : "none counted"}`,
      `Alarm-like beeping heard: ${st.alarm ? "yes (not a fire check)" : "no"}`,
      ...(st.recs.length ? st.recs.map((r, i) => `Recording ${i + 1}: ${r.name}, ${r.cam === "sound" ? "sound only" : r.cam + " camera"}, ${r.secs} s, ended ${r.at}, ${r.size} bytes, SHA-256 ${r.hash}`) : ["Recording file: none"]),
      "Reported as per this device's data. Information, not legal advice."];
    return L.join("\n") + "\n";
  }

  function clear() {
    stopRec(); clearInterval(st.timer); st.timer = null;
    st.stream?.getTracks().forEach((x) => x.stop()); st.stream = null;
    st.audio?.close?.().catch(() => {}); st.audio = null; st.an = null;
    st.chunks = []; st.blob = null; st.hash = null; st.rec = null; st.recs = []; st.stats = null; st.light = null; st.frames = []; st.alarm = false; st.sh = {}; st.shadows = 0; st.shadowAt = null; st.people = null;
    $("senseVideo").srcObject = null; $("senseVideo").hidden = true;
    for (const id of ["senseLight", "senseSound", "sensePeople", "recInfo"]) say(id, "");
    tell("rec.cleared"); buttons();
  }

  $("senseAllow").onclick = allow;
  $("recStart").onclick = startRec; $("recStop").onclick = stopRec;
  $("saveRec").onclick = () => st.blob && download(st.blob, st.name);
  $("saveNote").onclick = () => download(new Blob([note()], { type: "text/plain" }), `haq-sos-note-${(st.name || "").replace(/^haq-sos-|\.\w+$/g, "") || Date.now()}.txt`);
  $("clearRec").onclick = clear;
  $("senseMode").onchange = switchCam;
  $("camlight").onclick = light;
  $("lamp").onclick = light;
  $("camflip").onclick = () => { $("senseMode").value = st.mode === "front" ? "back" : "front"; switchCam(); };
  globalThis.addEventListener("pagehide", () => { st.stream?.getTracks().forEach((x) => x.stop()); });
  tell("senses.off"); buttons();
  return { clear, noteText: note, state: st, start: () => (st.stream ? null : allow()), pause, recCount: () => st.recs.length, peopleMost: () => (!st.people ? null : !st.people.most && st.light?.level === "dark" ? "dark" : st.people.most), camInUse: hasVideo, backTrack: () => (hasVideo() && st.mode === "back" ? st.stream.getVideoTracks()[0] : null), refreshText: () => { if (!st.stream && !st.blob) tell("senses.off"); } };
}

// GENERATED from Subterraneum-v0.1 f056cab by tools/composed-music/build.mjs - do not edit by hand.
// Lumen sub terra and Vox abyssi (music tracks IV and V).
var ComposedMusic = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __esm = (fn, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // ../../subterraneum-v0.1/src/game/audio/musicaScore.ts
  function decode(token) {
    const [name, length] = token.split(":");
    const beats = Number(length);
    if (name === "r") return { pitch: null, beats };
    const m = /^([A-G][#b]?)(\d)$/.exec(name);
    if (!m || noteIndex[m[1]] === void 0 || !Number.isFinite(beats)) throw new Error("Bad authored note " + token);
    return { pitch: (Number(m[2]) + 1) * 12 + noteIndex[m[1]], beats };
  }
  function arrange() {
    const notes = [];
    let serial = 0;
    const add = (instrument, beat, length, pitch, velocity, pan, express = true) => {
      const n = serial++, j = express ? (hash(n) - 0.5) * 0.032 : 0;
      const time = Math.max(0, beat * BEAT + j);
      if (time >= MUSICA_DURATION) return;
      notes.push({ instrument, time, duration: Math.min(length * BEAT, MUSICA_DURATION - time), pitch, velocity: velocity * (0.94 + 0.12 * hash(n + 1301)), pan });
    };
    blocks.forEach((block, bi) => {
      for (let pi = 0; pi < 2; pi++) {
        const phrase = phrases[block.phrases[pi]];
        for (let b = 0; b < 8; b++) {
          const bar = bi * 16 + pi * 8 + b, t = bar * 4, h = harmonies[phrase.chords[b]];
          const intens = 1 + 0.09 * Math.sin((b + pi * 8) / 15 * Math.PI);
          const closing = bi === 11 && pi === 1 && b >= 5;
          const rise = bi === 0 && bar < 4 ? 0.7 + 0.09 * bar : closing ? 1 - (b - 5) * 0.15 : 1;
          const v = intens * rise, upper = h.voicing;
          add("cello", t, 3.8, h.bass, 0.09 * v, -0.24, false);
          if (block.density >= 2 && !closing) {
            add("cello", t + 2.55, 1.1, h.bass + 12, 0.054 * v, -0.25);
          }
          for (let i = 0; i < 3; i++) {
            add("choir", t + i * 0.025, 3.95, upper[i], 0.043 * block.pad * v, [-0.34, 0.08, 0.36][i], false);
          }
          if (block.counter && b % 2 === 0) add("viol", t + 0.75, 2.9, upper[3], 0.038 * v, 0.27);
          const patterns2 = block.density === 0 ? [0, 1.5, 2.75] : block.density === 1 ? [0, 0.75, 1.5, 2.5, 3.25] : block.density === 2 ? [0, 0.5, 1.5, 2, 2.75, 3.5] : [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5];
          const indexes = block.density === 0 ? [0, 2, 1] : [0, 2, 1, 3, 1, 2, 0, 3];
          for (let k = 0; k < patterns2.length; k++) {
            if (closing && k > 1) continue;
            const pitch = upper[indexes[(k + b % 2) % indexes.length] % upper.length] + (block.pluck === "harp" ? 12 : 0);
            add(block.pluck, t + patterns2[k], block.pluck === "harp" ? 1.5 : 0.85, pitch, (k === 0 ? 0.08 : 0.054) * v, -0.38);
          }
          let cursor = 0;
          for (const token of phrase.melody[b].split(" ")) {
            const { pitch, beats } = decode(token);
            if (pitch !== null) {
              const lead = bi === 0 && b < 2 && pi === 0 ? "viol" : block.lead;
              const p = lead === "cello" && pitch > 64 ? pitch - 12 : pitch;
              const expressive = 1 + 0.12 * Math.sin((cursor + 1) * 0.7);
              add(lead, t + cursor, beats * (beats >= 2 ? 0.96 : 0.92), p, (lead === "flute" ? 0.125 : lead === "viol" ? 0.136 : 0.121) * v * expressive, 0.1);
              if ((bi === 8 || bi === 9) && beats >= 1.5 && p >= 65) {
                add("flute", t + cursor + 0.045, beats * 0.86, p + 12, 0.041 * v, 0.38);
              }
            }
            cursor += beats;
          }
          if (Math.abs(cursor - 4) > 1e-8) throw new Error("Authored phrase is not a four-beat bar");
          if (block.drums && !closing) {
            add("drum", t, 1, 36, 0.045 * v, 0.02, false);
            if (b % 2 === 1 && block.density >= 2) add("drum", t + 2.5, 0.65, 36, 0.026 * v, 0.02);
          }
          if (b === 0 && pi === 1 || bi === 4 && b === 6 && pi === 0 || bi === 9 && b === 7 && pi === 0) {
            add("bell", t + 0.04, 3.4, upper[2] + 12, 0.028 * v, 0.39);
          }
        }
      }
    });
    return notes.sort((a, b) => a.time - b.time);
  }
  var MUSICA_TITLE, BEAT, BAR, MUSICA_BARS, MUSICA_DURATION, MOVEMENTS, harmonies, phrases, blocks, noteIndex, hash, MUSICA_NOTES, musicMovement, musicPosition;
  var init_musicaScore = __esm({
    "../../subterraneum-v0.1/src/game/audio/musicaScore.ts"() {
      MUSICA_TITLE = "Lumen sub terra";
      BEAT = 60 / 72;
      BAR = 4 * BEAT;
      MUSICA_BARS = 192;
      MUSICA_DURATION = MUSICA_BARS * BAR;
      MOVEMENTS = [
        "I · Praeambulum — Světlo v kameni",
        "II · Memoria — Ztracené kroky",
        "III · Foculus — Teplo ohně",
        "IV · Umbra — Pod kořeny",
        "V · Lux — Světlo v dálce",
        "VI · Requies — Návrat"
      ];
      harmonies = {
        Dm: { bass: 38, voicing: [53, 57, 62, 65] },
        "Dm/F": { bass: 41, voicing: [50, 57, 62, 65] },
        "Dm/A": { bass: 45, voicing: [50, 53, 62, 69] },
        "Gm/D": { bass: 38, voicing: [55, 58, 62, 67] },
        Bb: { bass: 34, voicing: [53, 58, 62, 65] },
        BbM7: { bass: 34, voicing: [53, 57, 62, 65] },
        F: { bass: 41, voicing: [53, 57, 60, 65] },
        "F/A": { bass: 45, voicing: [53, 60, 65, 69] },
        C: { bass: 36, voicing: [52, 55, 60, 64] },
        "C/G": { bass: 43, voicing: [52, 60, 64, 67] },
        "C/E": { bass: 40, voicing: [48, 55, 60, 64] },
        Gm: { bass: 43, voicing: [50, 55, 58, 62] },
        "Gm/Bb": { bass: 46, voicing: [50, 55, 62, 67] },
        Eb: { bass: 39, voicing: [51, 55, 58, 63] },
        "Bb/D": { bass: 38, voicing: [53, 58, 62, 65] },
        Cm: { bass: 36, voicing: [51, 55, 60, 63] },
        Am: { bass: 45, voicing: [52, 57, 60, 64] },
        Asus: { bass: 45, voicing: [52, 57, 62, 69] },
        A7: { bass: 45, voicing: [52, 55, 61, 69] },
        Dopen: { bass: 38, voicing: [50, 57, 62, 69] }
      };
      phrases = {
        A: { chords: ["Dm", "BbM7", "F/A", "C/G", "Gm", "Dm/F", "Asus", "A7"], melody: [
          "F4:1.5 A4:.5 Bb4:1 A4:1",
          "G4:1 F4:1 D4:2",
          "C5:1.5 A4:.5 G4:1 F4:1",
          "E4:2 G4:1 A4:1",
          "Bb4:1.5 A4:.5 G4:2",
          "F4:1 A4:1 D5:1.5 C5:.5",
          "A4:2 G4:1 E4:1",
          "C#4:1.5 E4:.5 G4:1 A4:1"
        ] },
        B: { chords: ["Dm", "Gm/D", "Bb", "F/A", "Gm", "C", "Dm/A", "Dm"], melody: [
          "D5:2 C5:1 A4:1",
          "Bb4:1 G4:1 A4:1 Bb4:1",
          "F5:1.5 D5:.5 C5:1 Bb4:1",
          "A4:3 G4:.5 F4:.5",
          "G4:1.5 Bb4:.5 D5:1 A4:1",
          "G4:2 E4:1 G4:1",
          "F4:1.5 E4:.5 D4:2",
          "D4:3 r:1"
        ] },
        A2: { chords: ["Dm", "Bb", "F/A", "C", "Gm", "Dm/F", "Asus", "A7"], melody: [
          "r:.5 F4:1 A4:.5 D5:1 C5:1",
          "Bb4:2 A4:.5 G4:.5 F4:1",
          "A4:1 C5:2 D5:1",
          "E5:1.5 D5:.5 C5:1 G4:1",
          "Bb4:1 D5:1 F5:1.5 D5:.5",
          "C5:1 A4:1 F4:2",
          "E4:1 A4:1 D5:1 C5:1",
          "C#5:2 Bb4:.5 A4:1 r:.5"
        ] },
        M: { chords: ["Dm", "C/E", "Bb", "F", "Gm", "Eb", "A7", "Dm"], melody: [
          "D4:1.5 E4:.5 F4:1 A4:1",
          "G4:2 E4:1 C4:1",
          "D4:1 F4:1 Bb4:1 A4:1",
          "C5:3 A4:1",
          "Bb4:1.5 G4:.5 D4:2",
          "Eb4:1 G4:1 Bb4:2",
          "A4:1.5 G4:.5 E4:1 C#4:1",
          "D4:2 F4:1 r:1"
        ] },
        M2: { chords: ["Gm", "Dm/F", "Eb", "Bb/D", "Cm", "Gm/Bb", "A7", "Dm"], melody: [
          "G4:1 A4:1 Bb4:2",
          "A4:1 F4:1 D4:2",
          "G4:1.5 Bb4:.5 Eb5:1 D5:1",
          "Bb4:2 F4:1 D4:1",
          "C4:1 Eb4:1 G4:1 Bb4:1",
          "D5:2 C5:1 Bb4:1",
          "C#5:1.5 A4:.5 E4:1 G4:1",
          "F4:1 E4:1 D4:2"
        ] },
        F: { chords: ["F", "C/E", "Dm", "Bb", "Gm", "F/A", "C", "F"], melody: [
          "A4:1.5 C5:.5 D5:1 C5:1",
          "G4:2 E4:1 G4:1",
          "F4:1 A4:1 D5:2",
          "C5:1 Bb4:2 A4:1",
          "Bb4:1.5 A4:.5 G4:1 D5:1",
          "C5:2 A4:1 F4:1",
          "G4:1 E4:1 G4:1 Bb4:1",
          "A4:2 F4:1 r:1"
        ] },
        F2: { chords: ["Bb", "F/A", "Gm", "Dm/F", "C/E", "Bb", "Asus", "A7"], melody: [
          "D5:2 F5:1 E5:1",
          "C5:1 A4:1 C5:2",
          "Bb4:1.5 D5:.5 G5:1 F5:1",
          "E5:1 D5:1 A4:2",
          "G4:1 C5:1 E5:1 D5:1",
          "C5:2 Bb4:1 F4:1",
          "A4:1 D5:2 E5:1",
          "C#5:2 A4:1 r:1"
        ] },
        U: { chords: ["Gm", "Dm/F", "Eb", "Bb/D", "Cm", "Gm/Bb", "A7", "Dm"], melody: [
          "G3:2 D4:1 Eb4:1",
          "F4:1 D4:1 A3:2",
          "Bb3:1 Eb4:2 D4:1",
          "Bb3:3 r:1",
          "C4:1 D4:1 Eb4:1 G4:1",
          "F4:1 D4:2 Bb3:1",
          "A3:1 C#4:1 E4:1 G4:1",
          "F4:2 D4:2"
        ] },
        U2: { chords: ["Dm", "Eb", "Gm", "Dm/F", "Bb", "Gm", "Asus", "A7"], melody: [
          "A3:1 D4:1 E4:.5 F4:1.5",
          "G4:1 Eb4:2 Bb3:1",
          "D4:1 G4:1 Bb4:1 A4:1",
          "F4:2 A4:1 D5:1",
          "Bb4:1.5 F4:.5 D4:2",
          "G4:1 Bb4:1 D5:1 C5:1",
          "A4:1 D5:1 E5:2",
          "C#5:1 Bb4:1 A4:2"
        ] },
        L: { chords: ["F", "Gm", "Dm", "Bb", "F/A", "C", "Gm", "A7"], melody: [
          "C5:1.5 A4:.5 F4:1 A4:1",
          "Bb4:1 D5:2 C5:1",
          "A4:1 F4:1 D5:2",
          "F5:2 E5:.5 D5:.5 C5:1",
          "C5:1 A4:1 F5:2",
          "G5:1 E5:1 D5:1 C5:1",
          "Bb4:1 D5:1 F5:2",
          "E5:1.5 C#5:.5 A4:2"
        ] },
        L2: { chords: ["Dm", "Bb", "F", "C", "Gm", "Eb", "A7", "Dm"], melody: [
          "D5:2 A4:1 F4:1",
          "Bb4:1 D5:1 F5:2",
          "E5:1 C5:1 A4:1 C5:1",
          "G5:1.5 E5:.5 D5:1 C5:1",
          "D5:2 Bb4:1 G4:1",
          "Bb4:1 Eb5:1 G5:1 F5:1",
          "E5:2 C#5:1 A4:1",
          "D5:3 A4:1"
        ] },
        R: { chords: ["Dm", "BbM7", "F/A", "Gm", "Dm/F", "C/E", "Asus", "A7"], melody: [
          "F4:2 A4:1 Bb4:1",
          "A4:1 F4:1 D4:2",
          "A4:2 C5:1 A4:1",
          "Bb4:1 G4:1 D4:2",
          "F4:1.5 A4:.5 D5:2",
          "C5:2 G4:1 E4:1",
          "A4:1 G4:1 E4:2",
          "C#4:1.5 E4:.5 A4:2"
        ] },
        Z: { chords: ["Dm", "Gm/D", "Bb", "F/A", "Gm", "Dm/F", "Dm/A", "Dopen"], melody: [
          "D5:2 C5:1 A4:1",
          "Bb4:1 G4:1 D4:2",
          "F4:2 D4:1 F4:1",
          "A4:2 F4:1 r:1",
          "G4:2 Bb4:1 A4:1",
          "F4:2 E4:1 D4:1",
          "A3:2 D4:2",
          "D4:3 r:1"
        ] }
      };
      blocks = [
        { phrases: ["A", "B"], lead: "flute", pluck: "harp", density: 0, pad: 0.46, counter: false, drums: false },
        { phrases: ["A2", "B"], lead: "viol", pluck: "lute", density: 1, pad: 0.65, counter: true, drums: false },
        { phrases: ["M", "M2"], lead: "cello", pluck: "lute", density: 1, pad: 0.52, counter: true, drums: false },
        { phrases: ["M2", "A2"], lead: "flute", pluck: "lute", density: 2, pad: 0.64, counter: true, drums: true },
        { phrases: ["F", "F2"], lead: "flute", pluck: "harp", density: 1, pad: 0.6, counter: false, drums: false },
        { phrases: ["F", "A2"], lead: "viol", pluck: "harp", density: 2, pad: 0.72, counter: true, drums: false },
        { phrases: ["U", "U2"], lead: "cello", pluck: "lute", density: 1, pad: 0.65, counter: true, drums: true },
        { phrases: ["U2", "M2"], lead: "viol", pluck: "lute", density: 3, pad: 0.82, counter: true, drums: true },
        { phrases: ["L", "L2"], lead: "viol", pluck: "harp", density: 2, pad: 0.85, counter: true, drums: false },
        { phrases: ["L2", "B"], lead: "viol", pluck: "harp", density: 3, pad: 0.95, counter: true, drums: true },
        { phrases: ["A", "R"], lead: "flute", pluck: "lute", density: 1, pad: 0.54, counter: true, drums: false },
        { phrases: ["R", "Z"], lead: "flute", pluck: "harp", density: 0, pad: 0.4, counter: false, drums: false }
      ];
      noteIndex = { C: 0, "C#": 1, D: 2, Eb: 3, E: 4, F: 5, G: 7, A: 9, Bb: 10, B: 11 };
      hash = (n) => {
        let x = Math.imul(n + 97, 2654435761) >>> 0;
        x ^= x >>> 15;
        x = Math.imul(x, 2246822519) >>> 0;
        return x / 4294967296;
      };
      MUSICA_NOTES = arrange();
      musicMovement = (seconds) => MOVEMENTS[Math.min(5, Math.max(0, Math.floor(seconds / (MUSICA_DURATION / 6))))];
      musicPosition = (seconds) => Number.isFinite(seconds) ? (seconds % MUSICA_DURATION + MUSICA_DURATION) % MUSICA_DURATION : 0;
    }
  });

  // ../../subterraneum-v0.1/src/game/audio/abyssiScore.ts
  function decode2(s) {
    const [name, value] = s.split(":");
    const beats = Number(value);
    if (name === "r") return { pitch: null, beats };
    const m = /^([A-G][#b]?)(\d)$/.exec(name);
    if (!m || noteNumber[m[1]] === void 0 || !Number.isFinite(beats) || beats <= 0) throw new Error("Bad Opus II note " + s);
    return { pitch: (Number(m[2]) + 1) * 12 + noteNumber[m[1]], beats };
  }
  function arrange2() {
    const notes = [];
    let serial = 0;
    const add = (instrument, beat, length, pitch, velocity, pan, strict = false) => {
      const n = serial++, time = Math.max(0, beat * ABYSSI_BEAT + (strict ? 0 : (jitter(n) - 0.5) * 0.021));
      if (time >= ABYSSI_DURATION) return;
      notes.push({ instrument, time, duration: Math.min(length * ABYSSI_BEAT, ABYSSI_DURATION - time), pitch, velocity: velocity * (0.95 + 0.1 * jitter(n + 572)), pan });
    };
    blocks2.forEach((block, bi) => {
      block.phrases.forEach((id, pi) => {
        const phrase = P[id];
        for (let b = 0; b < 8; b++) {
          const bar = bi * 16 + pi * 8 + b, t = bar * 4, h = H[phrase.chords[b]], u = h.tones;
          const ending = bi === 13 && pi === 1 && b >= 5;
          const lift = (bar < 4 ? 0.7 + bar * 0.1 : ending ? 1 - (b - 5) * 0.19 : 1) * block.intensity * (1 + 0.07 * Math.sin((b + pi * 8) / 15 * Math.PI));
          const active = block.pattern === "pulse" || block.pattern === "march" || block.pattern === "ascend";
          const bass = h.bass - (h.bass >= 45 ? 12 : 0);
          if (active && !ending) {
            add("pulseBass", t, 1.46, bass, 0.1 * lift, -0.06, true);
            add("pulseBass", t + 2, 1.05, bass + (b % 2 === 0 ? 12 : 0), 0.075 * lift, -0.06, true);
            if (block.pattern === "pulse") add("pulseBass", t + 3.45, 0.43, bass + 12, 0.044 * lift, -0.06, true);
          } else {
            add("pulseBass", t, 3.54, bass, 0.084 * lift, -0.06, true);
          }
          for (let i = 0; i < 3; i++) {
            if (block.pattern === "pulse" && i === 1) continue;
            const pitch = u[i] + (i === 2 ? 12 : 0);
            add("mist", t + i * 0.085, ending ? 3.5 : 3.72, pitch, 0.034 * block.pad * lift, [-0.37, 0.19, 0.38][i], true);
          }
          const p = patterns[block.pattern][(b + pi) % 2];
          for (let k = 0; k < p.length; k++) {
            if (ending && k >= 1) break;
            const [offset, tone, duration, gain] = p[k];
            const inst = block.pattern === "march" || block.pattern === "pulse" ? "pizz" : "fmKeys";
            const pitch = u[tone] + (inst === "fmKeys" && block.pattern === "water" ? 12 : 0);
            add(inst, t + offset, duration, pitch, 0.073 * gain * lift, -0.4);
          }
          const lead = pi === 1 ? block.answer : block.lead;
          let c = 0;
          for (const token of phrase.line[b].split(" ")) {
            const { pitch, beats } = decode2(token);
            if (pitch !== null) {
              const adjusted = lead === "horn" && pitch > 79 ? pitch - 12 : pitch;
              const vel = lead === "glass" ? 0.147 : lead === "fmKeys" ? 0.14 : lead === "reed" ? 0.144 : lead === "horn" ? 0.132 : 0.137;
              const len = beats * (lead === "glass" || lead === "fmKeys" ? 0.88 : beats < 0.75 ? 0.84 : 0.93);
              add(lead, t + c, len, adjusted, vel * lift * (1 + 0.075 * Math.cos(c * 0.8)), 0.1);
              if (bi >= 10 && bi <= 11 && beats >= 1.5 && c + beats <= 4 && adjusted >= 65)
                add("glass", t + c + beats * 0.65, 0.75, adjusted + 12, 0.034 * lift, 0.42);
            }
            c += beats;
          }
          if (Math.abs(c - 4) > 1e-8) throw new Error("Opus II: authored bar length " + id + "/" + b + " = " + c);
          if (!ending && (b % 4 === 3 || block.pattern === "hymn" && b % 2 === 0)) {
            add("reed", t + 1.5, 2.1, u[(b + 1) % 3], 0.043 * lift, 0.31);
          }
          if ((b === 0 || b === 4) && !ending) {
            add("glass", t + 0.16, 2.2, u[2] + 12, 0.043 * lift, 0.42);
          }
          if (active && !ending) {
            if (bi >= 4 && bi <= 5 || bi >= 8 && bi <= 11) {
              add("drum", t, 0.83, 36, 0.036 * lift, 0.01, true);
              if (b % 2 === 1) add("drum", t + 2.55, 0.65, 36, 0.026 * lift, 0.01, true);
              if (block.pattern !== "march") {
                add("shaker", t + 1.5, 0.35, 60, 0.03 * lift, 0.43);
                add("shaker", t + 3.5, 0.28, 60, 0.023 * lift, 0.43);
              }
            }
          }
        }
      });
    });
    return notes.sort((a, b) => a.time - b.time);
  }
  var ABYSSI_TITLE, ABYSSI_BEAT, ABYSSI_BAR, ABYSSI_BARS, ABYSSI_DURATION, ABYSSI_MOVEMENTS, H, P, blocks2, noteNumber, jitter, patterns, ABYSSI_NOTES;
  var init_abyssiScore = __esm({
    "../../subterraneum-v0.1/src/game/audio/abyssiScore.ts"() {
      ABYSSI_TITLE = "Vox abyssi";
      ABYSSI_BEAT = 0.75;
      ABYSSI_BAR = 4 * ABYSSI_BEAT;
      ABYSSI_BARS = 224;
      ABYSSI_DURATION = ABYSSI_BAR * ABYSSI_BARS;
      ABYSSI_MOVEMENTS = [
        "I · Vestigium — První stopy",
        "II · Aqua — Podzemní řeka",
        "III · Specus — Síně ozvěn",
        "IV · Sacellum — Zapomenutá svatyně",
        "V · Nox — Za hranou světla",
        "VI · Astra — Záře v hlubinách",
        "VII · Reditus — Cesta zpět"
      ];
      H = {
        Em: { bass: 40, tones: [55, 59, 64, 67] },
        Em9: { bass: 40, tones: [55, 59, 66, 71] },
        Eopen: { bass: 40, tones: [52, 59, 64, 71] },
        "Em/G": { bass: 43, tones: [52, 59, 64, 67] },
        "Em/B": { bass: 47, tones: [52, 55, 64, 71] },
        C: { bass: 36, tones: [55, 60, 64, 67] },
        CM7: { bass: 36, tones: [55, 59, 64, 67] },
        "C/G": { bass: 43, tones: [52, 60, 64, 67] },
        D: { bass: 38, tones: [54, 57, 62, 69] },
        Dsus: { bass: 38, tones: [55, 57, 62, 67] },
        "D/F#": { bass: 42, tones: [57, 62, 66, 69] },
        G: { bass: 43, tones: [55, 59, 62, 67] },
        GM7: { bass: 43, tones: [54, 59, 62, 67] },
        "G/B": { bass: 47, tones: [55, 59, 62, 67] },
        F: { bass: 41, tones: [53, 57, 60, 65] },
        FM7: { bass: 41, tones: [52, 57, 60, 65] },
        Am: { bass: 45, tones: [52, 57, 60, 64] },
        Am9: { bass: 45, tones: [55, 59, 60, 64] },
        "Am/C": { bass: 36, tones: [52, 57, 60, 69] },
        A: { bass: 45, tones: [52, 57, 61, 64] },
        A7: { bass: 45, tones: [55, 57, 61, 64] },
        Bm: { bass: 47, tones: [54, 59, 62, 66] },
        "Bm/D": { bass: 38, tones: [54, 59, 62, 71] },
        Bsus: { bass: 47, tones: [54, 59, 64, 71] },
        B7: { bass: 47, tones: [54, 57, 63, 71] },
        "B7/D#": { bass: 39, tones: [54, 57, 59, 63] },
        Fsm: { bass: 42, tones: [54, 57, 61, 66] },
        Fsdim: { bass: 42, tones: [54, 57, 60, 66] },
        Fsharp7: { bass: 42, tones: [54, 58, 61, 64] },
        Bb: { bass: 46, tones: [53, 58, 62, 65] },
        Eb: { bass: 39, tones: [55, 58, 63, 67] },
        "Gm/D": { bass: 38, tones: [55, 58, 62, 67] }
      };
      P = {
        a: { chords: ["Em9", "C", "F", "Em", "Am", "Dsus", "CM7", "B7"], line: [
          "r:.5 B4:.5 E5:1 F#5:.5 G5:1 F#5:.5",
          "E5:1.5 B4:.5 C5:1 r:1",
          "A4:1 F5:1 E5:.5 C5:1.5",
          "B4:2 G4:1 E4:1",
          "r:1 A4:.5 C5:.5 B4:1 E5:1",
          "D5:2 A4:1 G4:1",
          "B4:1 C5:.5 E5:1.5 G5:1",
          "F#5:1.5 D#5:.5 B4:1 r:1"
        ] },
        b: { chords: ["Em", "G/B", "Am9", "CM7", "Bm", "Am", "B7", "Eopen"], line: [
          "E5:1 B4:1 G4:1 B4:1",
          "D5:1.5 E5:.5 F#5:2",
          "E5:1 C5:.5 B4:.5 A4:1 E5:1",
          "G5:2 E5:1 B4:1",
          "D5:.5 F#5:1.5 B4:1 A4:1",
          "C5:1 B4:.5 A4:.5 E4:2",
          "F#4:1 A4:1 D#5:1 B4:1",
          "E5:2 B4:1 r:1"
        ] },
        a2: { chords: ["Em", "CM7", "FM7", "Em/G", "Am9", "D", "C", "B7"], line: [
          "E4:1.5 G4:.5 B4:1 F#4:1",
          "G4:1 E4:.5 C4:.5 G4:2",
          "A4:1 E5:1 C5:1 F4:1",
          "B4:3 G4:.5 F#4:.5",
          "E4:1 A4:.5 C5:.5 E5:1 B4:1",
          "F#5:1 E5:1 D5:1 A4:1",
          "G4:.5 C5:1.5 E5:1 G5:1",
          "F#5:1 D#5:2 r:1"
        ] },
        c: { chords: ["Am", "Em/G", "D", "Am/C", "F", "CM7", "B7", "Em"], line: [
          "C5:.75 E5:.75 A5:.5 G5:1 E5:1",
          "B4:1.5 E5:.5 G5:1 F#5:1",
          "D5:1 F#5:.5 A5:.5 E5:2",
          "E5:1 C5:1 A4:1 E5:1",
          "F5:1.5 C5:.5 A4:1 C5:1",
          "G5:1 E5:1 C5:.5 B4:1.5",
          "D#5:.75 F#5:.75 B4:.5 A4:1 F#4:1",
          "E4:2 G4:1 B4:1"
        ] },
        d: { chords: ["Em9", "D/F#", "G", "Am", "C/G", "Fsdim", "B7/D#", "Em"], line: [
          "r:.5 G4:1 B4:.5 F#5:1 E5:1",
          "D5:1 A4:1 F#4:1 A4:1",
          "B4:1.5 D5:.5 G5:2",
          "E5:2 C5:.75 B4:.75 A4:.5",
          "G4:1 C5:1 B4:1 E5:1",
          "F#5:.5 E5:.5 C5:1 A4:2",
          "B4:1 D#5:1 F#5:1 A5:1",
          "G5:1 E5:1 B4:1 r:1"
        ] },
        c2: { chords: ["Am9", "Em/B", "CM7", "G/B", "FM7", "Am/C", "Bsus", "B7"], line: [
          "r:1 E4:.75 A4:.75 C5:.5 B4:1",
          "G4:1 B4:1 E5:1 G5:1",
          "E5:2 G5:.5 A5:.5 B5:1",
          "D5:1.5 B4:.5 G4:2",
          "A4:.75 C5:.75 E5:.5 F5:1 E5:1",
          "C5:2 A4:1 E4:1",
          "F#4:.5 B4:1.5 E5:1 F#5:1",
          "D#5:2 B4:1 r:1"
        ] },
        e: { chords: ["Bm", "Fsm", "A", "Em", "G", "D/F#", "Fsharp7", "Bm"], line: [
          "B3:2 D4:.5 F#4:.5 B4:1",
          "A4:1 F#4:1 C#4:2",
          "E4:1.5 C#4:.5 A3:1 E4:1",
          "G4:2 B4:1 r:1",
          "D5:1.5 B4:.5 G4:1 B4:1",
          "A4:1 F#4:.5 E4:.5 D4:2",
          "C#4:1 E4:1 A#4:1 F#4:1",
          "B4:2 F#4:1 D4:1"
        ] },
        f: { chords: ["Bm", "G", "Em", "A7", "D", "G/B", "Fsharp7", "Bm"], line: [
          "F#4:1 B4:1 C#5:.5 D5:1.5",
          "B4:2 G4:1 D4:1",
          "E4:1 B4:1 G5:1 F#5:1",
          "E5:1.5 C#5:.5 G4:1 A4:1",
          "F#4:1 A4:1 D5:2",
          "B4:1 D5:.5 E5:.5 G5:1 B4:1",
          "A#4:1.5 C#5:.5 F#5:1 E5:1",
          "D5:2 B4:1 r:1"
        ] },
        e2: { chords: ["Bm/D", "Em", "Bb", "Gm/D", "D", "Em", "Fsharp7", "Bsus"], line: [
          "r:1 F#4:.5 B4:.5 D5:1 F#5:1",
          "G5:1.5 E5:.5 B4:2",
          "Bb4:1 D5:1 F5:1 E5:1",
          "D5:2 Bb4:1 G4:1",
          "A4:1 D5:1 F#5:2",
          "E5:.5 G5:1.5 B4:2",
          "A#4:1 F#4:1 C#5:1 E5:1",
          "B4:3 r:1"
        ] },
        g: { chords: ["G", "GM7", "Em9", "C", "Am", "D", "G/B", "G"], line: [
          "D5:1 B4:.5 A4:.5 G4:1 D5:1",
          "F#5:2 E5:1 B4:1",
          "G4:1 B4:1 E5:2",
          "E5:1 D5:.5 C5:.5 G4:2",
          "A4:1 C5:1 E5:1 G5:1",
          "F#5:1.5 D5:.5 A4:1 C5:1",
          "B4:.5 D5:1.5 G5:1 A5:1",
          "G5:3 r:1"
        ] },
        h: { chords: ["CM7", "G/B", "Am9", "Em/G", "D/F#", "G", "Am", "B7"], line: [
          "E5:2 B4:1 G4:1",
          "D5:1 B4:1 G4:.5 A4:1.5",
          "C5:1 E5:1 A5:1 G5:1",
          "E5:2 B4:1 G4:1",
          "A4:1 F#4:1 D5:1 A4:1",
          "B4:2 D5:1 G5:1",
          "C5:1.5 E5:.5 A4:2",
          "D#5:1 F#5:1 B4:1 r:1"
        ] },
        g2: { chords: ["G", "Em9", "C", "Am", "D", "G/B", "CM7", "Dsus"], line: [
          "G4:1.5 B4:.5 D5:1 A4:1",
          "B4:2 E5:1 F#5:1",
          "G5:1 E5:1 D5:1 B4:1",
          "A4:1 C5:1 E5:2",
          "F#5:1 A5:1 D5:1 E5:1",
          "B4:1.5 D5:.5 G5:2",
          "E5:1 C5:.5 B4:.5 G4:2",
          "D5:2 A4:1 r:1"
        ] },
        n: { chords: ["Em", "F", "Em/B", "Bb", "Am", "Eb", "B7", "Em"], line: [
          "E4:1 r:.5 B4:.5 F5:1 E5:1",
          "C5:1 F4:1 A4:1 C5:1",
          "B4:2 G4:1 F#4:1",
          "F4:1 Bb4:1 D5:1 F5:1",
          "E5:.5 C5:1.5 A4:2",
          "Eb5:1 G4:1 Bb4:1 Eb4:1",
          "F#4:1 A4:.5 B4:.5 D#5:2",
          "E5:2 B4:1 r:1"
        ] },
        o: { chords: ["Em9", "CM7", "Fsdim", "B7", "Am", "Bb", "Bsus", "B7"], line: [
          "G4:.75 B4:.75 E5:.5 F#5:1 E5:1",
          "C5:1 G4:.5 E4:1.5 G4:1",
          "A4:1 C5:1 F#5:2",
          "D#5:1 F#5:.5 A5:.5 B4:2",
          "C5:1 A4:1 E5:1 C5:1",
          "Bb4:1.5 F5:.5 D5:1 Bb4:1",
          "E5:1 B4:1 F#4:1 B4:1",
          "D#5:2 A4:1 r:1"
        ] },
        n2: { chords: ["Em", "Gm/D", "F", "Em/G", "Am", "Eb", "B7/D#", "Eopen"], line: [
          "r:.5 B3:.5 E4:1 G4:1 B4:1",
          "Bb4:1 G4:1 D4:2",
          "F4:1 A4:.5 C5:.5 F5:2",
          "E5:1 B4:1 G4:1 E4:1",
          "A4:1 C5:1 B4:1 A4:1",
          "G4:2 Bb4:1 Eb5:1",
          "D#5:1 B4:1 F#4:1 D#4:1",
          "E4:3 r:1"
        ] },
        s: { chords: ["D", "A", "Bm", "G", "Em", "A7", "D/F#", "G"], line: [
          "A4:.5 D5:1.5 E5:.5 F#5:1.5",
          "E5:1 C#5:1 A4:1 E5:1",
          "F#5:1.5 D5:.5 B4:1 F#5:1",
          "G5:2 D5:1 B4:1",
          "G4:1 B4:1 E5:1 G5:1",
          "A5:1.5 G5:.5 E5:1 C#5:1",
          "D5:2 A4:1 F#4:1",
          "B4:1 D5:1 G5:2"
        ] },
        t: { chords: ["G", "D/F#", "Em9", "A", "Bm", "G", "A7", "D"], line: [
          "D5:1 G5:1 A5:1 B5:1",
          "A5:2 F#5:1 D5:1",
          "G5:1 E5:.5 F#5:.5 B4:2",
          "C#5:1.5 E5:.5 A5:1 G5:1",
          "F#5:1 D5:1 B4:1 D5:1",
          "G5:2 E5:1 D5:1",
          "C#5:.5 E5:1.5 G5:1 A5:1",
          "F#5:2 D5:1 r:1"
        ] },
        s2: { chords: ["D", "Fsm", "G", "Em", "A", "G/B", "Am", "B7"], line: [
          "r:.5 F#4:.5 A4:1 D5:2",
          "C#5:1 A4:1 F#4:1 A4:1",
          "B4:1 D5:1 G5:1 E5:1",
          "E5:1 B4:1 G4:1 B4:1",
          "C#5:2 A5:1 E5:1",
          "D5:1 B4:.5 G4:.5 D5:2",
          "C5:1 E5:1 A5:1 G5:1",
          "F#5:1.5 D#5:.5 B4:2"
        ] },
        r: { chords: ["Em9", "CM7", "F", "Em/B", "Am9", "D", "CM7", "B7"], line: [
          "B4:2 E5:1 G5:.5 F#5:.5",
          "E5:2 B4:1 r:1",
          "A4:1 C5:1 F5:1 E5:1",
          "B4:2 G4:1 E4:1",
          "A4:1.5 C5:.5 E5:1 B4:1",
          "D5:1 A4:1 F#4:2",
          "G4:1 B4:1 E5:2",
          "D#5:1 B4:2 r:1"
        ] },
        z: { chords: ["Em", "G/B", "Am", "CM7", "F", "B7", "Em", "Eopen"], line: [
          "E5:2 B4:1 G4:1",
          "D5:1 B4:1 G4:2",
          "A4:1 C5:1 E5:2",
          "G5:1.5 E5:.5 C5:1 B4:1",
          "A4:2 F4:1 C5:1",
          "B4:1 D#5:1 F#5:1 A4:1",
          "G4:1.5 F#4:.5 E4:2",
          "B3:1 E4:2 r:1"
        ] }
      };
      blocks2 = [
        { phrases: ["a", "b"], lead: "glass", answer: "reed", pattern: "sparse", intensity: 0.89, pad: 0.65 },
        { phrases: ["a2", "b"], lead: "reed", answer: "fmKeys", pattern: "water", intensity: 0.94, pad: 0.8 },
        { phrases: ["c", "d"], lead: "flute", answer: "glass", pattern: "water", intensity: 0.89, pad: 0.55 },
        { phrases: ["c2", "d"], lead: "reed", answer: "fmKeys", pattern: "water", intensity: 1, pad: 0.69 },
        { phrases: ["e", "f"], lead: "horn", answer: "reed", pattern: "march", intensity: 1, pad: 0.7 },
        { phrases: ["e2", "f"], lead: "reed", answer: "horn", pattern: "march", intensity: 1.07, pad: 0.85 },
        { phrases: ["g", "h"], lead: "fmKeys", answer: "flute", pattern: "hymn", intensity: 0.93, pad: 0.85 },
        { phrases: ["g2", "h"], lead: "viol", answer: "reed", pattern: "hymn", intensity: 1.02, pad: 0.9 },
        { phrases: ["n", "o"], lead: "reed", answer: "glass", pattern: "pulse", intensity: 0.94, pad: 0.5 },
        { phrases: ["n2", "o"], lead: "horn", answer: "reed", pattern: "pulse", intensity: 1.1, pad: 0.64 },
        { phrases: ["s", "t"], lead: "horn", answer: "flute", pattern: "ascend", intensity: 1.02, pad: 0.84 },
        { phrases: ["s2", "t"], lead: "viol", answer: "horn", pattern: "ascend", intensity: 1.1, pad: 1 },
        { phrases: ["r", "b"], lead: "reed", answer: "glass", pattern: "water", intensity: 0.87, pad: 0.65 },
        { phrases: ["r", "z"], lead: "fmKeys", answer: "reed", pattern: "sparse", intensity: 0.8, pad: 0.55 }
      ];
      noteNumber = { C: 0, "C#": 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, Bb: 10, B: 11 };
      jitter = (n) => {
        let x = Math.imul(n + 312, 1597334677) >>> 0;
        x ^= x >>> 15;
        x = Math.imul(x, 2246822519) >>> 0;
        return x / 4294967296;
      };
      patterns = {
        sparse: [[[0, 0, 1.3, 1], [1.5, 2, 1.1, 0.7], [3, 1, 0.75, 0.66]], [[0.5, 1, 1.4, 0.9], [2, 3, 1.4, 0.8]]],
        water: [[[0, 0, 0.9, 1], [0.75, 2, 0.75, 0.76], [1.5, 1, 0.9, 0.81], [2.25, 3, 0.75, 0.72], [3, 2, 0.9, 0.83]], [[0, 1, 0.8, 0.93], [0.5, 2, 0.65, 0.68], [1.5, 3, 0.9, 0.94], [2.25, 1, 0.7, 0.76], [3, 0, 0.9, 0.78]]],
        march: [[[0, 0, 0.6, 1], [1, 2, 0.6, 0.87], [2.5, 1, 0.5, 0.75], [3.25, 3, 0.7, 0.87]], [[0.5, 0, 0.5, 0.9], [1.5, 1, 0.6, 0.8], [2, 3, 0.7, 1], [3, 2, 0.6, 0.76]]],
        hymn: [[[0, 0, 1.75, 1], [2, 2, 1.65, 0.85]], [[0, 1, 1.5, 0.9], [2, 3, 1.45, 0.8], [3.5, 2, 0.5, 0.5]]],
        pulse: [[[0, 0, 0.42, 1], [0.75, 1, 0.42, 0.66], [1.5, 2, 0.44, 0.74], [2, 0, 0.43, 0.88], [2.75, 3, 0.5, 0.73], [3.5, 1, 0.4, 0.58]], [[0, 1, 0.5, 1], [1, 2, 0.44, 0.72], [1.5, 0, 0.42, 0.78], [2.25, 3, 0.52, 0.86], [3, 2, 0.5, 0.68]]],
        ascend: [[[0, 0, 0.7, 1], [0.5, 1, 0.65, 0.74], [1.5, 2, 0.8, 0.93], [2, 3, 0.7, 0.78], [3, 1, 0.65, 0.82], [3.5, 2, 0.45, 0.65]], [[0, 1, 0.65, 1], [0.75, 2, 0.78, 0.85], [1.5, 3, 0.6, 0.84], [2.5, 2, 0.65, 0.78], [3, 0, 0.8, 0.87]]]
      };
      ABYSSI_NOTES = arrange2();
    }
  });

  // ../../subterraneum-v0.1/src/game/audio/musicaPlaylist.ts
  var musicaPlaylist_exports = {};
  __export(musicaPlaylist_exports, {
    TRACKS: () => TRACKS,
    locate: () => locate,
    makeQueue: () => makeQueue,
    movementAt: () => movementAt,
    queueOffset: () => queueOffset,
    trackById: () => trackById,
    wrap: () => wrap
  });
  function makeQueue(mode, id) {
    const tracks = mode === "one" ? [trackById(id)] : TRACKS;
    let duration = 0;
    const notes = [];
    for (const track of tracks) {
      for (const note of track.notes) notes.push(duration === 0 ? note : { ...note, time: note.time + duration });
      duration += track.duration;
    }
    return { tracks, duration, notes };
  }
  function locate(queue, seconds) {
    let position = wrap(seconds, queue.duration);
    for (const track of queue.tracks) {
      if (position < track.duration) return { track, position };
      position -= track.duration;
    }
    return { track: queue.tracks[0], position: 0 };
  }
  function queueOffset(queue, id, seconds) {
    let offset = 0;
    for (const track of queue.tracks) {
      if (track.id === id) return offset + wrap(seconds, track.duration);
      offset += track.duration;
    }
    return 0;
  }
  var TRACKS, trackById, wrap, movementAt;
  var init_musicaPlaylist = __esm({
    "../../subterraneum-v0.1/src/game/audio/musicaPlaylist.ts"() {
      init_musicaScore();
      init_abyssiScore();
      TRACKS = [
        { id: "lumen", title: MUSICA_TITLE, duration: MUSICA_DURATION, movements: MOVEMENTS, notes: MUSICA_NOTES },
        { id: "abyssi", title: ABYSSI_TITLE, duration: ABYSSI_DURATION, movements: ABYSSI_MOVEMENTS, notes: ABYSSI_NOTES }
      ];
      trackById = (id) => TRACKS.find((t) => t.id === id) ?? TRACKS[0];
      wrap = (seconds, duration) => Number.isFinite(seconds) ? (seconds % duration + duration) % duration : 0;
      movementAt = (track, position) => track.movements[Math.min(track.movements.length - 1, Math.floor(wrap(position, track.duration) / (track.duration / track.movements.length)))];
    }
  });

  // ../../subterraneum-v0.1/src/game/audio/musicaSynth.ts
  var musicaSynth_exports = {};
  __export(musicaSynth_exports, {
    MusicaSynth: () => MusicaSynth,
    MusicaTransport: () => MusicaTransport,
    playlistSnapshot: () => playlistSnapshot,
    scoreSnapshot: () => scoreSnapshot
  });
  function chapelImpulse(ctx) {
    const rate = ctx.sampleRate, n = Math.max(1, Math.floor(rate * 2.7)), b = ctx.createBuffer(2, n, rate);
    let seed = 873421;
    const random = () => {
      seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
      return seed / 4294967296 * 2 - 1;
    };
    for (let ch = 0; ch < 2; ch++) {
      const a = b.getChannelData(ch);
      let low = 0;
      for (let i = 0; i < n; i++) {
        const t = i / rate;
        low = 0.76 * low + 0.24 * random();
        a[i] = t < 0.023 ? 0 : low * Math.min(1, (t - 0.023) * 23) * Math.exp(-t * 3.2) * 0.24;
      }
      for (const [i, t] of [0.029, 0.046, 0.071, 0.104, 0.139, 0.191].entries()) {
        const k = Math.round((t + ch * 3e-3) * rate);
        if (k < n) a[k] += (i % 2 ? -1 : 1) * 0.27 * Math.pow(0.74, i);
      }
    }
    return b;
  }
  function scoreSnapshot(enabled, playing, position, unlocked) {
    return { enabled, playing, position: musicPosition(position), duration: MUSICA_DURATION, movement: musicMovement(musicPosition(position)), unlocked };
  }
  function playlistSnapshot(enabled, playing, id, position, repeat, unlocked) {
    const track = trackById(id), p = wrap(position, track.duration);
    return { enabled, playing, id: track.id, title: track.title, position: p, duration: track.duration, movement: movementAt(track, p), repeat, unlocked };
  }
  var hz, waveHarmonics, isTonal, MusicaSynth, MusicaTransport;
  var init_musicaSynth = __esm({
    "../../subterraneum-v0.1/src/game/audio/musicaSynth.ts"() {
      init_musicaScore();
      init_musicaPlaylist();
      hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
      waveHarmonics = {
        lute: [1, 0.62, 0.34, 0.15, 0.07, 0.17, 0.08, 0.04, 0.055, 0.022, 0.035, 0.02],
        harp: [1, 0.38, 0.2, 0.095, 0.075, 0.04, 0.033, 0.019, 0.012],
        viol: [1, 0.36, 0.25, 0.19, 0.12, 0.08, 0.095, 0.042, 0.044, 0.024, 0.021, 0.015],
        cello: [1, 0.64, 0.34, 0.19, 0.16, 0.095, 0.065, 0.045, 0.02, 0.018, 0.012],
        flute: [1, 0.16, 0.18, 0.065, 0.033, 0.021, 9e-3],
        choir: [1, 0.23, 0.09, 0.19, 0.17, 0.051, 0.035, 0.016, 0.01, 8e-3, 4e-3],
        // A small original wavetable/FM-style palette, mellow instead of harsh bit-crushing.
        reed: [1, 0.1, 0.46, 0.07, 0.17, 0.04, 0.055, 0.018, 0.025],
        horn: [1, 0.43, 0.2, 0.1, 0.045, 0.02, 0.01],
        mist: [1, 0.12, 0.19, 0.065, 0.09, 0.022, 0.035, 0.01],
        pulseBass: [1, 0.24, 0.14, 0.075, 0.035, 0.016],
        pizz: [1, 0.52, 0.33, 0.16, 0.12, 0.055, 0.04, 0.02, 0.015]
      };
      isTonal = (i) => Object.prototype.hasOwnProperty.call(waveHarmonics, i);
      MusicaSynth = class {
        constructor(ctx, destination) {
          __publicField(this, "ctx", ctx);
          __publicField(this, "input");
          __publicField(this, "exit");
          __publicField(this, "nodes");
          __publicField(this, "reverb");
          __publicField(this, "wet");
          __publicField(this, "waves", /* @__PURE__ */ new Map());
          __publicField(this, "voices", /* @__PURE__ */ new Set());
          __publicField(this, "noise");
          this.input = ctx.createGain();
          this.exit = ctx.createGain();
          const eq = ctx.createBiquadFilter();
          eq.type = "highpass";
          eq.frequency.value = 40;
          eq.Q.value = 0.55;
          const tone = ctx.createBiquadFilter();
          tone.type = "highshelf";
          tone.frequency.value = 4600;
          tone.gain.value = -2.5;
          this.reverb = ctx.createConvolver();
          this.reverb.buffer = chapelImpulse(ctx);
          this.wet = ctx.createGain();
          this.wet.gain.value = 0.29;
          const dry = ctx.createGain();
          dry.gain.value = 0.85;
          this.input.connect(eq);
          eq.connect(tone);
          tone.connect(dry);
          dry.connect(this.exit);
          tone.connect(this.reverb);
          this.reverb.connect(this.wet);
          this.wet.connect(this.exit);
          this.exit.connect(destination);
          this.exit.gain.value = 0.9;
          this.nodes = [this.input, this.exit, eq, tone, this.reverb, this.wet, dry];
          const n = Math.floor(ctx.sampleRate * 0.7);
          this.noise = ctx.createBuffer(1, n, ctx.sampleRate);
          const a = this.noise.getChannelData(0);
          let r = 9185, low = 0;
          for (let i = 0; i < n; i++) {
            r = Math.imul(r, 1664525) + 1013904223 >>> 0;
            low = 0.38 * low + 0.62 * (r / 4294967296 * 2 - 1);
            a[i] = low;
          }
          for (const key of Object.keys(waveHarmonics)) {
            const imag = new Float32Array(waveHarmonics[key].length + 1);
            imag.set(waveHarmonics[key], 1);
            this.waves.set(key, ctx.createPeriodicWave(new Float32Array(imag.length), imag));
          }
        }
        setLevel(level, seconds = 0.25) {
          const t = this.ctx.currentTime;
          this.exit.gain.cancelScheduledValues(t);
          this.exit.gain.setTargetAtTime(level, t, Math.max(9e-3, seconds / 3));
        }
        get voiceCount() {
          return this.voices.size;
        }
        play(note, when, elapsed = 0) {
          const ctx = this.ctx, inst = note.instrument, duration = note.duration - elapsed;
          if (duration <= 0.02) return;
          const t = Math.max(when, ctx.currentTime), f = hz(note.pitch), velocity = note.velocity;
          const gain = ctx.createGain(), pan = ctx.createStereoPanner(), filter = ctx.createBiquadFilter();
          pan.pan.value = note.pan;
          filter.type = "lowpass";
          filter.Q.value = 0.55;
          gain.connect(filter);
          filter.connect(pan);
          pan.connect(this.input);
          const nodes = [gain, filter, pan], sources = [];
          const osc = (freq, amplitude, type = "sine", periodic, detune = 0) => {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = type;
            if (periodic) o.setPeriodicWave(periodic);
            o.frequency.value = freq;
            o.detune.value = detune;
            g.gain.value = amplitude;
            o.connect(g);
            g.connect(gain);
            nodes.push(o, g);
            sources.push(o);
            return { o, g };
          };
          const amp = gain.gain;
          const peak = Math.max(1e-4, velocity);
          amp.value = 0;
          let release = 0.4;
          if (inst === "fmKeys" || inst === "glass") {
            const glass = inst === "glass";
            const car = osc(f, glass ? 0.78 : 0.86);
            const mod = ctx.createOscillator(), index = ctx.createGain();
            const ratio = glass ? 3.002 : 2;
            mod.frequency.value = f * ratio;
            const deviation = Math.min(glass ? 980 : 1300, f * ratio * (glass ? 0.64 : 0.8));
            index.gain.setValueAtTime(deviation, t);
            index.gain.exponentialRampToValueAtTime(Math.max(0.01, f * (glass ? 0.018 : 0.075)), t + (glass ? 0.45 : 0.31));
            mod.connect(index);
            index.connect(car.o.frequency);
            nodes.push(mod, index);
            sources.push(mod);
            const partial = osc(f * (glass ? 2.004 : 1), glass ? 0.13 : 0.1, "sine", void 0, glass ? 0 : -4);
            partial.g.gain.setValueAtTime(glass ? 0.13 : 0.1, t);
            partial.g.gain.exponentialRampToValueAtTime(1e-3, t + (glass ? 0.85 : 0.22));
            release = glass ? 0.68 : 0.33;
            filter.frequency.setValueAtTime(Math.min(6600, f * (glass ? 8 : 7) + 1250), t);
            filter.frequency.exponentialRampToValueAtTime(Math.min(4300, f * 3 + 1050), t + 0.21);
            amp.setValueAtTime(1e-4, t);
            amp.exponentialRampToValueAtTime(peak, t + 8e-3);
            const decay = Math.min(duration + 0.1, glass ? 1.4 : 1.04);
            amp.exponentialRampToValueAtTime(Math.max(1e-4, peak * (glass ? 0.15 : 0.19)), t + Math.max(0.018, decay));
            amp.exponentialRampToValueAtTime(1e-4, t + Math.max(decay + 0.025, duration + release));
          } else if (inst === "reed" || inst === "horn" || inst === "mist" || inst === "pulseBass" || inst === "pizz") {
            const wav = this.waves.get(inst);
            const bass = inst === "pulseBass", pizz = inst === "pizz", mist = inst === "mist", reed = inst === "reed";
            const a = osc(f, mist ? 0.59 : reed ? 0.87 : 0.87, "sine", wav, mist ? -3 : 0);
            if (mist) osc(f, 0.41, "sine", wav, 4.2);
            else if (inst === "horn") osc(f, 0.13, "sine", wav, 3);
            else if (pizz) {
              const attack2 = osc(f * 2, 0.1);
              attack2.g.gain.setValueAtTime(0.1, t);
              attack2.g.gain.exponentialRampToValueAtTime(1e-3, t + 0.11);
            }
            if (reed || inst === "horn") {
              const lfo = ctx.createOscillator(), depth = ctx.createGain();
              lfo.frequency.value = reed ? 4.8 : 4.15;
              depth.gain.setValueAtTime(0, t);
              depth.gain.setTargetAtTime(reed ? 6.6 : 4.5, t + 0.15, 0.17);
              lfo.connect(depth);
              depth.connect(a.o.detune);
              nodes.push(lfo, depth);
              sources.push(lfo);
            }
            filter.frequency.value = bass ? 620 : mist ? 1950 : reed ? Math.min(3900, 1050 + f * 4) : pizz ? 3200 : Math.min(3200, 850 + f * 3.1);
            if (pizz) filter.frequency.exponentialRampToValueAtTime(950, t + 0.2);
            release = mist ? 0.63 : bass ? 0.16 : pizz ? 0.24 : reed ? 0.2 : 0.36;
            const attack = Math.max(6e-3, Math.min(duration * 0.35, mist ? 0.32 : bass ? 0.035 : pizz ? 9e-3 : reed ? 0.055 : 0.12));
            amp.setValueAtTime(1e-4, t);
            amp.exponentialRampToValueAtTime(peak, t + attack);
            if (pizz) {
              const decay = Math.max(attack + 1e-3, Math.min(duration, 0.35));
              amp.exponentialRampToValueAtTime(Math.max(1e-4, peak * 0.16), t + decay);
            } else {
              amp.linearRampToValueAtTime(peak * (mist ? 0.81 : bass ? 0.72 : 0.8), t + Math.max(attack + 2e-3, duration * 0.66));
              amp.linearRampToValueAtTime(peak * (mist ? 0.7 : bass ? 0.63 : 0.73), t + duration);
            }
            amp.exponentialRampToValueAtTime(1e-4, t + duration + release);
          } else if (inst === "shaker") {
            release = 0.12;
            filter.frequency.value = 8e3;
            const n = ctx.createBufferSource(), bp = ctx.createBiquadFilter();
            n.buffer = this.noise;
            n.loop = true;
            bp.type = "bandpass";
            bp.frequency.value = 4600;
            bp.Q.value = 0.8;
            n.connect(bp);
            bp.connect(gain);
            nodes.push(n, bp);
            sources.push(n);
            amp.setValueAtTime(1e-4, t);
            amp.exponentialRampToValueAtTime(peak, t + 0.012);
            amp.exponentialRampToValueAtTime(1e-4, t + Math.max(0.024, Math.min(0.24, duration + release)));
          } else if (isTonal(inst)) {
            const wav = this.waves.get(inst);
            if (inst === "lute" || inst === "harp") {
              const harp = inst === "harp";
              osc(f, 0.89, "sine", wav, -2);
              osc(f, 0.12, "sine", wav, 4);
              const bod = osc(f * 2, 0.09, "sine");
              bod.g.gain.setValueAtTime(0.09, t);
              bod.g.gain.exponentialRampToValueAtTime(1e-3, t + 0.09);
              filter.frequency.setValueAtTime(Math.min(7e3, f * (harp ? 9 : 10) + 800), t);
              filter.frequency.exponentialRampToValueAtTime(Math.min(4200, f * (harp ? 5.1 : 3.1) + 350), t + 0.25);
              release = harp ? 0.55 : 0.26;
              amp.setValueAtTime(1e-4, t);
              amp.exponentialRampToValueAtTime(peak, t + 8e-3);
              const decay = Math.min(duration + 0.1, harp ? 1.6 : 0.85);
              amp.exponentialRampToValueAtTime(Math.max(1e-4, peak * 0.08), t + Math.max(0.018, decay));
              amp.exponentialRampToValueAtTime(1e-4, t + Math.max(decay + 0.025, duration + release));
            } else {
              const flute = inst === "flute", choir = inst === "choir", cello = inst === "cello";
              const a = osc(f, flute ? 1 : 0.73, "sine", wav, -1.7);
              if (!flute) osc(f, 0.3, "sine", wav, choir ? 6.2 : 3.9);
              const vibrato = ctx.createOscillator(), depth = ctx.createGain();
              vibrato.frequency.value = flute ? 4.7 : choir ? 3.8 : 5.15;
              depth.gain.setValueAtTime(0, t);
              depth.gain.setTargetAtTime(flute ? 7 : choir ? 2.5 : 9, t + 0.18, 0.22);
              vibrato.connect(depth);
              depth.connect(a.o.detune);
              nodes.push(vibrato, depth);
              sources.push(vibrato);
              if (flute || cello) {
                const n = ctx.createBufferSource(), bg = ctx.createGain(), bp = ctx.createBiquadFilter();
                n.buffer = this.noise;
                n.loop = true;
                bp.type = "bandpass";
                bp.frequency.value = flute ? 1550 : 570;
                bp.Q.value = 1.1;
                bg.gain.value = flute ? 0.035 : 0.016;
                n.connect(bp);
                bp.connect(bg);
                bg.connect(gain);
                nodes.push(n, bp, bg);
                sources.push(n);
              }
              const attack = Math.min(duration * 0.43, flute ? 0.075 : choir ? 0.28 : cello ? 0.2 : 0.13);
              release = flute ? 0.24 : choir ? 0.66 : cello ? 0.5 : 0.48;
              filter.frequency.value = flute ? Math.min(3900, f * 5 + 480) : choir ? 1850 : cello ? 1650 : 2850;
              amp.setValueAtTime(1e-4, t);
              amp.exponentialRampToValueAtTime(peak, t + Math.max(0.012, attack));
              amp.linearRampToValueAtTime(peak * (choir ? 0.84 : 0.74), t + Math.max(attack + 1e-3, duration * 0.66));
              amp.linearRampToValueAtTime(peak * 0.7, t + duration);
              amp.exponentialRampToValueAtTime(1e-4, t + duration + release);
            }
          } else if (inst === "bell") {
            filter.frequency.value = 4200;
            release = 0.9;
            for (const [i, [ratio, weight]] of [[1, 0.66], [2.005, 0.19], [2.77, 0.075], [4.12, 0.05], [5.41, 0.026]].entries()) {
              const s = osc(f * ratio, weight);
              s.g.gain.setValueAtTime(weight, t);
              s.g.gain.exponentialRampToValueAtTime(1e-4, t + Math.min(duration + release, 3.8 / (1 + i * 0.7)));
            }
            amp.setValueAtTime(1e-4, t);
            amp.exponentialRampToValueAtTime(peak, t + 0.013);
            amp.exponentialRampToValueAtTime(1e-4, t + duration + release);
          } else {
            filter.frequency.value = 650;
            release = 0.12;
            const beat = osc(110, 0.85);
            beat.o.frequency.setValueAtTime(110, t);
            beat.o.frequency.exponentialRampToValueAtTime(45, t + 0.16);
            const n = ctx.createBufferSource(), ng = ctx.createGain();
            n.buffer = this.noise;
            n.loop = true;
            ng.gain.setValueAtTime(0.16, t);
            ng.gain.exponentialRampToValueAtTime(1e-3, t + 0.095);
            n.connect(ng);
            ng.connect(gain);
            nodes.push(n, ng);
            sources.push(n);
            amp.setValueAtTime(1e-4, t);
            amp.exponentialRampToValueAtTime(peak, t + 8e-3);
            amp.exponentialRampToValueAtTime(1e-4, t + Math.min(duration + release, 0.49));
          }
          const end = t + duration + release + 0.05;
          let ended = false;
          const cleanup = () => {
            if (ended) return;
            ended = true;
            this.voices.delete(voice);
            for (const n of nodes) {
              try {
                n.disconnect();
              } catch {
              }
            }
          };
          const voice = { stop: () => {
            if (ended) return;
            const now = ctx.currentTime;
            try {
              amp.cancelScheduledValues(now);
              amp.setTargetAtTime(1e-4, now, 0.018);
            } catch {
            }
            for (const s of sources) {
              try {
                s.stop(now + 0.08);
              } catch {
              }
            }
            this.voices.delete(voice);
          } };
          this.voices.add(voice);
          sources[0].onended = cleanup;
          for (const s of sources) {
            try {
              s.start(t);
              s.stop(end);
            } catch {
              cleanup();
            }
          }
        }
        stopAll() {
          for (const v of [...this.voices]) v.stop();
        }
        dispose() {
          this.stopAll();
          for (const n of this.nodes) {
            try {
              n.disconnect();
            } catch {
            }
          }
        }
      };
      MusicaTransport = class {
        constructor(ctx, destination, id = "lumen", repeat = "all") {
          __publicField(this, "ctx", ctx);
          __publicField(this, "synth");
          __publicField(this, "queue");
          __publicField(this, "repeatMode");
          __publicField(this, "timer", null);
          __publicField(this, "anchor", 0);
          __publicField(this, "offset", 0);
          __publicField(this, "index", 0);
          __publicField(this, "cycle", 0);
          __publicField(this, "active", false);
          __publicField(this, "level", 0.9);
          this.synth = new MusicaSynth(ctx, destination);
          this.repeatMode = repeat;
          this.queue = makeQueue(repeat, id);
          this.offset = queueOffset(this.queue, id, 0);
        }
        get playing() {
          return this.active && this.ctx.state === "running";
        }
        get clock() {
          return this.active ? wrap(Math.max(this.offset, this.ctx.currentTime - this.anchor), this.queue.duration) : this.offset;
        }
        get current() {
          return locate(this.queue, this.clock);
        }
        get position() {
          return this.current.position;
        }
        get voices() {
          return this.synth.voiceCount;
        }
        setLevel(level) {
          if (level === this.level) return;
          this.level = level;
          if (this.active) this.synth.setLevel(level);
        }
        setActive(active) {
          if (active === this.active) return;
          if (active) {
            if (this.ctx.state !== "running") return;
            this.active = true;
            this.begin();
          } else {
            this.offset = this.clock;
            this.active = false;
            this.clear();
          }
        }
        select(id, position = 0) {
          if (this.active) this.clear();
          if (this.repeatMode === "one") this.queue = makeQueue("one", id);
          this.offset = queueOffset(this.queue, id, position);
          if (this.active) this.begin();
        }
        seek(position) {
          this.select(this.current.track.id, position);
        }
        setRepeat(mode) {
          if (mode === this.repeatMode) return;
          const { track, position } = this.current;
          if (this.active) this.clear();
          this.repeatMode = mode;
          this.queue = makeQueue(mode, track.id);
          this.offset = queueOffset(this.queue, track.id, position);
          if (this.active) this.begin();
        }
        clear() {
          if (this.timer !== null) clearInterval(this.timer);
          this.timer = null;
          this.synth.setLevel(0, 0.06);
          this.synth.stopAll();
        }
        begin() {
          const p = this.offset, lead = 0.08;
          this.anchor = this.ctx.currentTime + lead - p;
          this.cycle = 0;
          let lo = 0, hi = this.queue.notes.length;
          while (lo < hi) {
            const mid = lo + hi >> 1;
            if (this.queue.notes[mid].time < p) lo = mid + 1;
            else hi = mid;
          }
          this.index = lo;
          this.synth.setLevel(this.level, 0.15);
          for (let i = lo - 1; i >= 0 && this.queue.notes[i].time > p - 4; i--) {
            const n = this.queue.notes[i];
            if (n.time + n.duration > p && n.instrument !== "drum" && n.instrument !== "shaker") this.synth.play(n, this.ctx.currentTime + lead, p - n.time);
          }
          this.schedule();
          this.timer = setInterval(() => this.schedule(), 55);
        }
        schedule() {
          if (!this.active || this.ctx.state !== "running") return;
          const now = this.ctx.currentTime, horizon = now + (typeof document !== "undefined" && document.hidden ? 1.5 : 0.22);
          const { duration, notes } = this.queue;
          if (now - this.anchor - this.cycle * duration > duration + 1.5) {
            this.offset = wrap(now - this.anchor, duration);
            this.clear();
            this.begin();
            return;
          }
          for (let guard = 0; guard < 256; guard++) {
            if (this.index >= notes.length) {
              this.index = 0;
              this.cycle++;
            }
            const n = notes[this.index], at = this.anchor + this.cycle * duration + n.time;
            if (at > horizon) break;
            this.index++;
            const late = Math.max(0, now - at);
            if (late < 0.28) this.synth.play(n, Math.max(at, now + 4e-3), late);
          }
        }
        dispose() {
          this.setActive(false);
          this.synth.dispose();
        }
      };
    }
  });

  // tools/composed-music/entry.js
  var entry_exports = {};
  __export(entry_exports, {
    create: () => create,
    trackInfo: () => trackInfo
  });
  var synth = () => (init_musicaSynth(), __toCommonJS(musicaSynth_exports));
  var playlist = () => (init_musicaPlaylist(), __toCommonJS(musicaPlaylist_exports));
  function trackInfo(id) {
    const track = playlist().trackById(id);
    return { duration: track.duration, movements: track.movements.length };
  }
  var LEVEL = 3.5;
  function create(ctx, destination, id, repeat = "one") {
    const { MusicaTransport: MusicaTransport2 } = synth();
    const out = ctx.createGain();
    out.gain.value = LEVEL;
    out.connect(destination);
    const transport = new MusicaTransport2(ctx, out, id, repeat);
    let disposed = false;
    let paused = false;
    const activate = () => {
      if (engine._started && !paused && ctx.state === "running") transport.setActive(true);
    };
    const engine = {
      _started: false,
      start() {
        if (this._started || disposed) return;
        this._started = true;
        ctx.addEventListener("statechange", activate);
        activate();
      },
      stop() {
        if (disposed) return;
        disposed = true;
        this._started = false;
        ctx.removeEventListener("statechange", activate);
        transport.dispose();
        out.disconnect();
      },
      // Pause keeps the position; stop() discards the engine.
      pause() {
        if (disposed) return;
        paused = true;
        transport.setActive(false);
      },
      resume() {
        if (disposed) return;
        paused = false;
        activate();
      },
      seek(seconds) {
        transport.seek(seconds);
      },
      setRepeat(mode) {
        transport.setRepeat(mode);
      },
      // movement is 1-based, for the translated names (music.movement.<id><n>).
      info() {
        const { track, position } = transport.current;
        const count = track.movements.length;
        const movement = Math.min(count - 1, Math.floor(position / (track.duration / count))) + 1;
        return { id: track.id, position, duration: track.duration, movement };
      }
    };
    return engine;
  }
  return __toCommonJS(entry_exports);
})();

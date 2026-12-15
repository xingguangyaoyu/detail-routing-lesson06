// Page entry: loads both narration packs, reads the saved audio language and
// subtitle language independently, mounts the player once, and keeps page
// chrome, lab and quiz on the narration language. Subtitles can be switched
// to the other language (or off) without touching the audio.

import { mountInteractive } from "./engine.mjs";
import { adapter, locateTo } from "./stage.mjs";
import { initLab, setLabLang } from "./lab.mjs";
import { initQuiz, setQuizLang } from "./quiz.mjs";
import { S } from "./i18n.mjs";

const ID = "detail-routing-lesson06";
const qs = new URLSearchParams(location.search);
const QA = qs.get("qa") === "1";
const prefix = QA ? "qa:" : "";
const audioKey = prefix + "lesson-audio-lang:" + ID;
const subKey = prefix + "lesson-sub-lang:" + ID;
const oldKey = prefix + "lesson-lang:" + ID;

function pick(saved, allowed, fallback) {
  return allowed.includes(saved) ? saved : fallback;
}

const savedOld = localStorage.getItem(oldKey);
let audioLang = pick(qs.get("audio") || localStorage.getItem(audioKey) || savedOld, ["zh", "en"], "zh");
let subLang = pick(qs.get("sub") || localStorage.getItem(subKey), ["zh", "en", "off"], "zh");

function applyPage(l) {
  const P = S(l).page;
  const PL = S(l).player;
  document.documentElement.lang = l === "en" ? "en" : "zh-CN";
  document.title = l === "en"
    ? "Detailed Routing Lesson 06 · Track Usage and Capacity"
    : "Detailed Routing 第 6 课 · 轨道用量与容量";
  const set = (id, text) => { const e = document.getElementById(id); if (e) e.textContent = text; };
  set("brand-text", P.brand);
  set("nav-watch", P.nav.watch);
  set("nav-lab", P.nav.lab);
  set("nav-quiz", P.nav.quiz);
  set("page-eyebrow", P.eyebrow);
  set("page-h1", P.h1);
  set("page-subtitle", P.subtitle);
  set("page-colophon", P.colophon);
  set("watch-eyebrow", P.watchEyebrow);
  set("watch-title", P.watchTitle);
  set("watch-meta", P.watchMeta);
  const chips = document.getElementById("hero-chips");
  if (chips) chips.innerHTML = P.chips.map((c) => `<li>${c}</li>`).join("");
  const facts = document.getElementById("fact-list");
  if (facts) facts.innerHTML = P.facts.map((f) => `<dt>${f.k}</dt><dd>${f.v}</dd>`).join("");
  set("lbl-speed", PL.speed);
  set("lbl-audio", PL.audio);
  set("lbl-sub", PL.sub);
  const offOpt = document.querySelector('#sub-lang option[value="off"]');
  if (offOpt) offOpt.textContent = PL.subOff;
  set("fullscreen", PL.fullscreen);
  set("ckpt-label", PL.checkpoint);
  set("continue", PL.continue);
  set("hold", PL.hold);
  set("return", PL.return);
  const audioEl = document.getElementById("interactive-audio");
  set("mute", audioEl?.muted ? PL.unmute : PL.mute);
  setLabLang(l);
  setQuizLang(l);
}

async function loadPack(l) {
  try { return (await import(`./data-${l}.mjs?v=9`)).default; }
  catch { try { return (await import(`./data-${l}.mjs?v=9-r`)).default; } catch { return null; } }
}

async function boot() {
  try {
    const packs = {};
    for (const l of ["zh", "en"]) {
      const p = await loadPack(l);
      if (p) packs[l] = p;
    }
    if (!packs.zh) {
      document.getElementById("play").textContent = "音频数据未找到";
      return;
    }
    if (!packs[audioLang]) audioLang = "zh";

    // Lab/quiz follow the narration language; init first, then let applyPage
    // refresh them in the right language.
    initLab(document.getElementById("lab"), audioLang);
    initQuiz(document.getElementById("quiz-section"), audioLang);
    applyPage(audioLang);

    const initial = packs[audioLang];
    const player = mountInteractive({
      data: initial,
      lang: audioLang,
      audioUrl: `media/${audioLang}.m4a?v=${initial.audioSha256.slice(0, 10)}`,
      packs,
      audioLang,
      subLang,
      adapter: { ...adapter, applyI18n: (d) => applyPage(d.lang) },
    });

    // Authoring hooks: ?t=SECONDS parks on one exact frame; ?audio/?sub pick
    // languages without touching localStorage.
    const tParam = Number(qs.get("t"));
    if (Number.isFinite(tParam) && tParam > 0) {
      const park = () => locateTo(Math.min(tParam, initial.duration - 0.1));
      const audio = document.getElementById("interactive-audio");
      audio?.addEventListener("loadedmetadata", () => setTimeout(park, 40), { once: true });
      setTimeout(park, 500);
    }

    // Touching the lab or quiz freezes the narration: two clocks at once is one
    // too many.
    const freeze = () => player.pauseForPractice();
    for (const id of ["lab", "quiz-section"]) {
      const el = document.getElementById(id);
      el.addEventListener("pointerdown", freeze, { passive: true });
      el.addEventListener("focusin", freeze);
    }
  } catch (err) {
    console.error(err);
    const p = document.getElementById("play");
    if (p) p.textContent = "初始化失败：" + err.message;
  }
}

boot();

// Page entry: mounts the player once, keeps the lab and quiz on the same single
// language as the narration. No transcript block and no objectives block — the
// film already says it, and the page should not repeat the film in large type.

import { mountInteractive } from "./engine.mjs";
import { adapter, locateTo } from "./stage.mjs";
import { initLab } from "./lab.mjs";
import { initQuiz } from "./quiz.mjs";
import { S } from "./i18n.mjs";

const lang = "zh";
const P = S(lang).page;
const PL = S(lang).player;

function applyPage() {
  document.documentElement.lang = "zh-CN";
  document.title = "Detailed Routing 第 6 课 · 轨道用量与容量";
  document.getElementById("page-eyebrow").textContent = P.eyebrow;
  document.getElementById("page-h1").textContent = P.h1;
  document.getElementById("page-subtitle").textContent = P.subtitle;
  document.getElementById("page-footer").textContent = P.footer;
  document.getElementById("page-colophon").textContent = P.colophon;
  document.getElementById("lbl-speed").textContent = PL.speed;
  const audioEl = document.getElementById("interactive-audio");
  document.getElementById("mute").textContent = audioEl?.muted ? PL.unmute : PL.mute;
  document.getElementById("cc").textContent = PL.cc;
  document.getElementById("fullscreen").textContent = PL.full;
  document.getElementById("ckpt-label").textContent = PL.checkpoint;
  document.getElementById("continue").textContent = PL.continue;
  document.getElementById("hold").textContent = PL.hold;
  document.getElementById("return").textContent = PL.return;
}

async function boot() {
  try {
    let data;
    try {
      data = (await import("./data-zh.mjs?v=8")).default;
    } catch (err) {
      document.getElementById("play").textContent = "音频数据未找到";
      return;
    }

    applyPage();
    initLab(document.getElementById("lab"), lang);
    initQuiz(document.getElementById("quiz-section"), lang);

    const player = mountInteractive({
      data,
      lang: data.lang,
      audioUrl: `media/${data.lang}.m4a?v=${data.audioSha256.slice(0, 10)}`,
      adapter: { ...adapter, applyI18n: () => applyPage() },
    });

    // Authoring hook: ?t=SECONDS parks the page on one exact frame.
    const tParam = Number(new URLSearchParams(location.search).get("t"));
    if (Number.isFinite(tParam) && tParam > 0) {
      const park = () => locateTo(Math.min(tParam, data.duration - 0.1));
      const audio = document.getElementById("interactive-audio");
      audio?.addEventListener("loadedmetadata", () => setTimeout(park, 40), { once: true });
      setTimeout(park, 500);
    }

    // A checkpoint card covers the caption; leaving the subtitle up would let
    // the student read the answer off the strip behind it.
    const qCard = document.getElementById("question");
    const cap = document.getElementById("caption");
    const syncCaption = () => {
      if (!qCard || !cap) return;
      cap.style.visibility = qCard.hidden ? "" : "hidden";
    };
    new MutationObserver(syncCaption).observe(qCard, { attributes: true, attributeFilter: ["hidden"] });
    syncCaption();

    // Touching the lab freezes the narration: two clocks at once is one too many.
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

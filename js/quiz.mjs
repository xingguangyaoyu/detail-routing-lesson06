// Seven checks. Each option replies with a reason, not just a tick; a wrong
// pick says which letter was right and then explains why.

import { S, tpl } from "./i18n.mjs";

let root = null;
let lang = "zh";
const answers = new Map(); // question index → chosen option
const LETTER = "ABCD";

export function initQuiz(container, language = "zh") {
  lang = language;
  root = container;
  render();
}

export function setQuizLang(language) {
  lang = language;
  if (root) render();
}

function update(li, qi, t) {
  const q = t.questions[qi];
  const pick = answers.get(qi);
  const buttons = li.querySelectorAll(".opts button");
  buttons.forEach((b, oi) => b.setAttribute("aria-pressed", String(pick === oi)));
  li.classList.toggle("ok", pick != null && pick === q.answer);
  li.classList.toggle("bad", pick != null && pick !== q.answer);
  const reply = li.querySelector(".reply");
  if (pick == null) { reply.textContent = ""; return; }
  reply.textContent = pick === q.answer
    ? q.reply
    : tpl(t.wrongPrefix, { o: `${LETTER[q.answer]}. ${q.options[q.answer]}` }) + q.reply;
}

function render() {
  const t = S(lang).quiz;
  const correct = [...answers.entries()].filter(([qi, oi]) => t.questions[qi].answer === oi).length;
  root.innerHTML = `
    <div class="section-head quiz-head">
      <div>
        <p class="eyebrow">${t.eyebrow}</p>
        <h2>${t.title}</h2>
        <p class="lab-intro">${t.intro}</p>
      </div>
      <p class="quiz-score head-side" aria-live="polite"></p>
    </div>
    <ol class="quiz"></ol>`;
  const score = root.querySelector(".quiz-score");
  score.innerHTML = tpl(t.score, { a: `<b>${correct}</b>` });

  const ol = root.querySelector("ol.quiz");
  t.questions.forEach((q, qi) => {
    const li = document.createElement("li");
    li.className = "q";
    const stem = document.createElement("p");
    stem.className = "stem";
    const n = document.createElement("span");
    n.className = "n";
    n.textContent = String(qi + 1).padStart(2, "0");
    stem.append(n, document.createTextNode(q.stem));
    const opts = document.createElement("div");
    opts.className = "opts";
    const reply = document.createElement("p");
    reply.className = "reply";
    reply.setAttribute("aria-live", "polite");
    q.options.forEach((text, oi) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.onclick = () => {
        answers.set(qi, oi);
        update(li, qi, t);
        const ok = [...answers.entries()].filter(([k, v]) => S(lang).quiz.questions[k].answer === v).length;
        score.innerHTML = tpl(S(lang).quiz.score, { a: `<b>${ok}</b>` });
      };
      opts.append(b);
    });
    li.append(stem, opts, reply);
    ol.append(li);
    update(li, qi, t);
  });
}

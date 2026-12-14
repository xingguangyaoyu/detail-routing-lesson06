// Five checks. Each option replies with a reason, not just a tick.

import { S } from "./i18n.mjs";

let root = null;
let lang = "zh";

export function initQuiz(container, language = "zh") {
  lang = language;
  root = container;
  const t = S(lang).quiz;
  container.innerHTML = `
    <p class="eyebrow">${t.eyebrow}</p>
    <h2>${t.title}</h2>
    <p class="lab-intro">${t.intro}</p>
    <ol class="quiz"></ol>`;

  const ol = container.querySelector("ol.quiz");
  t.questions.forEach((q, qi) => {
    const li = document.createElement("li");
    li.className = "q";
    const stem = document.createElement("p");
    stem.className = "stem";
    stem.textContent = `${qi + 1}. ${q.stem}`;
    const opts = document.createElement("div");
    opts.className = "opts";
    const reply = document.createElement("p");
    reply.className = "reply";
    q.options.forEach((text, oi) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = text;
      b.onclick = () => {
        for (const other of opts.children) other.setAttribute("aria-pressed", String(other === b));
        const ok = oi === q.answer;
        li.classList.toggle("ok", ok);
        li.classList.toggle("bad", !ok);
        reply.textContent = q.reply;
      };
      opts.append(b);
    });
    li.append(stem, opts, reply);
    ol.append(li);
  });
}

export function setQuizLang(language) {
  lang = language;
  if (!root) return;
  initQuiz(root, language);
}

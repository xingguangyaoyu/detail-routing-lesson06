// Page / lab / quiz copy in one place. The film's own UI strings ride inside
// js/data-<lang>.mjs (emitted by build_audio.py), so they stay next to the
// narration they belong to. Page chrome, lab and quiz follow the narration
// language; the caption language is chosen separately in the player bar.

export const STRINGS = {
  zh: {
    page: {
      brand: "Detailed Routing · 第 6 课",
      nav: { watch: "01 讲解", lab: "02 实验", quiz: "03 自测" },
      eyebrow: "DETAILED ROUTING · LESSON 06 · 轨道用量",
      h1: "轨道用量与容量",
      subtitle:
        "全局布线决定一条 net 走哪几个 GCell；详细布线还要决定它压在每一层的哪一根轨道上。这一课从一个数开始：一根轨道被压了几条 net，容量从哪来，超了之后布线器怎么自己把它压回去。",
      chips: ["8 幕 · 中英双语", "音轨与字幕分开选", "片内检查点 + 拖拽实验", "支持全屏"],
      facts: [
        { k: "对象", v: "每层、每根轨道（相邻格点之间的一段）" },
        { k: "规则", v: "M1 只走水平，M2 只走垂直，拐弯打 via" },
        { k: "要算", v: "一段上压了几条 net；溢出怎么记" }
      ],
      watchEyebrow: "01 / 讲解",
      watchTitle: "从格子到轨道：八幕动画讲解",
      watchMeta: "8 幕 · 中文约 5:07 · 英文约 6:30 · 字幕可在播放条单独选",
      colophon:
        "本课算例由 authoring/model-check.py 独立复算；画面、片内练习与实验共用 js/dr-model.mjs。"
    },
    player: {
      speed: "速度", audio: "音轨", sub: "字幕", subOff: "关闭",
      mute: "静音", unmute: "开启声音", fullscreen: "全屏",
      checkpoint: "停一下 · 先算再走", continue: "继续", hold: "留在这里", return: "回到讲解"
    },
    lab: {
      eyebrow: "02 / 实验",
      title: "拐点列由你定",
      headNote: "同一套规则，换一组端子：A→E、B→F、C→D，一开始三条都拐在第 6 列。三步做完：找出堵的段、拖竖线、说清为什么。",
      intro: "端点不能动，能改的只有每条 net 在第几列拐弯。跟着右边三步走，图上的竖段和竖线都能直接点。",
      metricTotal: "总溢出",
      metricMax: "最大溢出",
      metricCount: "超标轨道",
      usageTitle: "第 6 列逐段 usage",
      statusNow: "正在做",
      statusDone: "已完成",
      statusLocked: "未解锁",
      step1Title: "第 1 步 · 找出堵的段",
      step1Hint: "在图上点第 6 列里 usage 超过 2 的竖段，把它们标出来。",
      step1Count: "已选 {n} / 2 段",
      step2Title: "第 2 步 · 拖竖线，把总溢出压到 0",
      step2Hint: "三条竖线都能拖（聚焦后用左右方向键也行）。竖线拖到第几列，拐点就在第几列。",
      step2Locked: "先完成第 1 步，这里才解锁。",
      step2Done: "总溢出已经是 0。接着做第 3 步。",
      step3Title: "第 3 步 · 说清为什么只挪一条就够",
      step3Hint: "总溢出压到 0 之后，下面哪句话对？",
      step3Locked: "先把总溢出压到 0，这里才解锁。",
      optA: "容量从 2 变成了 3",
      optB: "被挪的那条 net 总长没变，只是换了一行横走，第 6 列少了一条",
      optC: "三条 net 都被剪短了",
      submit: "提交结论",
      reset: "重来",
      nowStep1: "现在做：在图上点第 6 列里 usage 超过 2 的竖段（已选 {n} / 2 段）。",
      nowStep2: "现在做：拖动图上任意一条竖线，把总溢出压到 0（当前 {n}）。",
      nowStep3: "现在做：在第 3 步选一句话，再点「提交结论」。",
      nowDone: "三步都做完了，结论在下面。",
      msgStart: "先看第 6 列：在图上点 usage 超过 2 的竖段。",
      msgPickMore: "已选 {n} / 2 段。第 6 列还有超标的竖段，继续找。",
      msgSpanOk: "对，这一段 usage 3，超了 1。继续找另一段。",
      msgSpanDone: "两段都找到了：第 3–4 行和第 4–5 行，usage 都是 3。接着做第 2 步：拖竖线。",
      msgSpanAtCap: "这一段 usage 2，正好等于容量，不算溢出。",
      msgSpanUnder: "这一段 usage {n}，还在容量以内。",
      msgSpanWrongCol: "这是第 {x} 列的竖段。要找的是第 6 列。",
      msgSpanHorizontal: "这是水平段。第 6 列堵的是竖段（M2），在竖线上点。",
      msgBlank1: "要点的是图上第 6 列的竖段，不是空白。",
      msgBlank2: "要点的是图上的竖线本身（带箭头的那一条）。",
      msgBlank3: "先在上面选一句话，再点「提交结论」。",
      msgMove: "总溢出 {total}，还没到 0。",
      msgZero: "总溢出 0 了！第 6 列最高 usage 2，正好用满。去第 3 步说清为什么。",
      msgNeedZero: "还没到 0：总溢出是 {total}。先在第 2 步把竖线拖好。",
      msgPickOption: "先选一句话，再点「提交结论」。",
      msgWrong: "不对。容量还是 2；三条 net 的端点都没动，也没有一条被剪短。再想想：被挪的那条 net 只是把一段横线换了行。",
      msgGood: "对。容量没变，变的只是拐点列：被挪的 net 把一段横线从第 5 行换到第 1 行，总长不变，第 6 列少了一条。",
      legendOver: "溢出段",
      legendPin: "端子",
      col6: "第 6 列",
      resultTitle: "结论",
      resultHead: ["第 6 列竖段", "原来", "现在", "原来溢出", "现在溢出"],
      resultSum: "总溢出 {a} → {b}",
      resultMaxOk: "第 6 列最高 usage 2，正好用满，不溢出。",
      resultMaxBad: "第 6 列最高 usage {m}，还溢 {o}。",
      resultNote: "你只挪了拐点列，端点一个都没动。",
      followTag: "追问 · 想一想",
      followQ: "如果把这组端子的容量从 2 提到 3，原来三条都拐在第 6 列的摆法还溢出吗？总溢出是多少？",
      followBtn: "看答案",
      followA: "不溢出了，总溢出 0。原来两段 usage 3，现在 max(0, 3 − 3) = 0。但容量由工艺决定，不能想调就调——所以更常见的做法还是错开拐点。",
      ariaBoard: "详细布线实验：第 6 列逐段 usage 与三条可拖动的竖线",
      ariaNet: "{a} 到 {b}：拐点在第 {bend} 列，左右方向键可调",
      ariaSpan: "第 6 列第 {y} 到 {y1} 行的竖段"
    },
    quiz: {
      eyebrow: "03 / 自测",
      title: "七道检查",
      intro: "每题点一个选项，答完立刻给出理由。",
      score: "答对 {a} / 7",
      wrongPrefix: "不对。正确答案是 {o}。",
      questions: [
        {
          stem: "在详细布线里，一根「轨道」指的是什么？",
          options: ["两个相邻格点之间的一段连线", "一整行格点", "两个 GCell 之间共享的边界", "一条 net 的整条路径"],
          answer: 0,
          reply: "对。轨道是格点之间的一段：横的那段归 M1，竖的那段归 M2。GCell 边界是上一课的对象，粒度和它不一样。"
        },
        {
          stem: "第 6 列有五段竖轨，从下往上 usage 是 2、3、3、3、1，cap = 2。总溢出是多少？",
          options: ["0", "1", "3", "9"],
          answer: 2,
          reply: "对。三段各溢 1，另外两段不溢出，合计 3。把五个 usage 直接相加得到 12 是另一种量，不是溢出。"
        },
        {
          stem: "两个方案的总溢出都是 3。A 的 max 是 3，B 的 max 是 1。哪个更容易改好？",
          options: ["A：一处堵，集中处理就行", "B：三处各堵一点，挪一条就能摊开", "一样，总溢出相同", "看不出来，还要 count 才能判断"],
          answer: 1,
          reply: "对。max 3 说明有一根轨道被压到 5 条，得把其中两条一起改线；max 1 说明只是三处各超一条，动一条 net 往往就能消掉。总溢出相同不代表难度相同。"
        },
        {
          stem: "同样三条 net，如果轨道容量从 2 提到 3，原来 usage 为 3 的那三段会怎样？",
          options: ["仍然溢 1", "不再溢出", "溢出变成 3", "要看 net 的长度"],
          answer: 1,
          reply: "对。ov = max(0, 3 − 3) = 0。容量提高确实能消溢出，但容量由工艺的线宽、间距、层数决定，不是布线器想改就能改的——这就是为什么实际做法通常是错开拐点，而不是加容量。"
        },
        {
          stem: "一条 30 µm 长的边，线宽 20 nm、最小间距 20 nm。它的容量按 ⌊(L+s)/(w+s)⌋ 算，大约是多少？",
          options: ["75 根", "375 根", "750 根", "1500 根"],
          answer: 2,
          reply: "对。30 µm = 30000 nm，(30000+20)/40 = 750.5，向下取整 750。这也是为什么真实 GCell 不会切这么大——通常只切 10 到 20 根轨道。"
        },
        {
          stem: "四条 net 都拐在第 6 列，总溢出 3。挪开一条之后总溢出是 1，还不是 0。这说明什么？",
          options: ["挪错了，应该一次挪到 0", "一次只拆一条重布，剩下的还要再迭代", "容量算错了"],
          answer: 1,
          reply: "对。真实布线器是逐条拆、逐条重布，靠代价一轮轮把溢出压下去，不是一次到位。"
        },
        {
          stem: "把一条 net 的拐点挪开，总溢出从 3 降到 0，但这条 net 多走了 3 段线。这个改动值不值？",
          options: ["不值，线变长了", "值：溢出是主代价，多几段线通常远比堵住便宜", "值不值只看总溢出", "必须先把容量提上去再判断"],
          answer: 1,
          reply: "对。溢出会逼着后面的 net 绕远甚至改布局，代价远大于一条 net 多走几段；但也不是无条件——如果多走的距离已经超过溢出带来的损失，就该换别的 net 错开。判断要两个数一起看。"
        }
      ]
    }
  },

  en: {
    page: {
      brand: "Detailed Routing · Lesson 06",
      nav: { watch: "01 Film", lab: "02 Lab", quiz: "03 Quiz" },
      eyebrow: "DETAILED ROUTING · LESSON 06 · TRACK USAGE",
      h1: "Track Usage and Capacity",
      subtitle:
        "Global routing decides which GCells a net crosses; detailed routing decides which track on which layer carries it. This lesson starts from one number: how many nets sit on a track, where capacity comes from, and how the router drives the excess back to zero.",
      chips: ["8 scenes · Chinese & English", "Audio and subtitles chosen separately", "In-film checkpoint + drag lab", "Fullscreen ready"],
      facts: [
        { k: "Object", v: "every layer, every track (one stretch between adjacent grid points)" },
        { k: "Rule", v: "M1 horizontal, M2 vertical; a turn needs a via" },
        { k: "Work out", v: "how many nets share a track; how overflow is recorded" }
      ],
      watchEyebrow: "01 / Film",
      watchTitle: "From tiles to tracks: eight animated scenes",
      watchMeta: "8 scenes · 5:07 in Chinese · about 6:30 in English · subtitles chosen in the bar",
      colophon:
        "The numbers are recomputed independently by authoring/model-check.py; the film, the in-frame trial and the lab all share js/dr-model.mjs."
    },
    player: {
      speed: "Speed", audio: "Audio", sub: "Subtitles", subOff: "Off",
      mute: "Mute", unmute: "Unmute", fullscreen: "Fullscreen",
      checkpoint: "Pause · work it out first", continue: "Continue", hold: "Stay here", return: "Back to the lesson"
    },
    lab: {
      eyebrow: "02 / Lab",
      title: "The bend column is yours",
      headNote: "Same rules, new terminals: A→E, B→F, C→D, all three bending at column 6 at first. Three steps: find the crowded spans, drag a vertical line, then say why one move is enough.",
      intro: "Endpoints are fixed; the only choice is which column each net bends in. Follow the three steps on the right — spans and lines on the drawing are clickable.",
      metricTotal: "total overflow",
      metricMax: "max overflow",
      metricCount: "tracks over",
      usageTitle: "Column 6 usage, per span",
      statusNow: "Now",
      statusDone: "Done",
      statusLocked: "Locked",
      step1Title: "Step 1 · Find the crowded spans",
      step1Hint: "Click the vertical spans of column 6 whose usage is above 2, and mark them.",
      step1Count: "{n} / 2 spans selected",
      step2Title: "Step 2 · Drag a vertical line to zero overflow",
      step2Hint: "All three verticals drag (arrow keys work once focused). The bend sits wherever you drop the line.",
      step2Locked: "Finish Step 1 first; this unlocks next.",
      step2Done: "Total overflow is 0. Move on to Step 3.",
      step3Title: "Step 3 · Say why one move is enough",
      step3Hint: "Once total overflow is 0, which sentence below is right?",
      step3Locked: "Drive total overflow to 0 first; this unlocks next.",
      optA: "Capacity rose from 2 to 3",
      optB: "The moved net keeps its length: one horizontal run changes row, and column 6 loses one wire",
      optC: "All three nets got shorter",
      submit: "Submit",
      reset: "Restart",
      nowStep1: "Now: click the vertical spans of column 6 whose usage is above 2 ({n} / 2 selected).",
      nowStep2: "Now: drag any vertical line on the drawing to drive total overflow to 0 (now {n}).",
      nowStep3: "Now: pick a sentence in Step 3, then press Submit.",
      nowDone: "All three steps are done. The result is below.",
      msgStart: "Start with column 6: click the vertical spans whose usage is above 2.",
      msgPickMore: "{n} / 2 spans selected. Column 6 still has a span above capacity.",
      msgSpanOk: "Right — this span has usage 3, one over. Find the other one.",
      msgSpanDone: "Both found: rows 3–4 and 4–5, each with usage 3. Next, Step 2: drag a vertical line.",
      msgSpanAtCap: "This span has usage 2 — exactly full, not overflow.",
      msgSpanUnder: "This span has usage {n}, still within capacity.",
      msgSpanWrongCol: "That is a vertical span in column {x}. Look at column 6.",
      msgSpanHorizontal: "That is a horizontal span. The jam in column 6 is on vertical (M2) spans.",
      msgBlank1: "Click a vertical span in column 6, not blank space.",
      msgBlank2: "Click one of the vertical lines themselves (the one with the arrow handle).",
      msgBlank3: "Pick a sentence above first, then press Submit.",
      msgMove: "Total overflow {total} — not zero yet.",
      msgZero: "Total overflow is 0! Column 6 peaks at usage 2, exactly full. Go to Step 3 and say why.",
      msgNeedZero: "Not zero yet: total overflow is {total}. Finish the drag in Step 2 first.",
      msgPickOption: "Pick a sentence first, then press Submit.",
      msgWrong: "Not quite. Capacity is still 2; no endpoint moved, and no net got shorter. Hint: the moved net only changes the row of one horizontal run.",
      msgGood: "Right. Capacity did not change; only the bend column did. The moved net takes a horizontal run from row 5 to row 1, keeps its length, and column 6 loses one wire.",
      legendOver: "over capacity",
      legendPin: "terminal",
      col6: "column 6",
      resultTitle: "Result",
      resultHead: ["column 6 span", "before", "after", "ov before", "ov after"],
      resultSum: "total overflow {a} → {b}",
      resultMaxOk: "Column 6 peaks at usage 2: exactly full, not overflowing.",
      resultMaxBad: "Column 6 peaks at usage {m}; still {o} over.",
      resultNote: "You moved one bend column; no endpoint moved.",
      followTag: "Follow-up · think",
      followQ: "If capacity rose from 2 to 3, would the original layout (all bends at column 6) still overflow? What would total overflow be?",
      followBtn: "Show answer",
      followA: "No: total overflow is 0. The two spans at usage 3 now give max(0, 3 − 3) = 0. But capacity is set by the process, not by a knob — which is why shifting bends is the usual fix.",
      ariaBoard: "Detailed routing lab: column 6 usage per span and three draggable vertical lines",
      ariaNet: "{a} to {b}: bend at column {bend}; arrow keys adjust it",
      ariaSpan: "Column 6 vertical span, rows {y} to {y1}"
    },
    quiz: {
      eyebrow: "03 / Quiz",
      title: "Seven checks",
      intro: "Pick an option; each reply explains why.",
      score: "correct {a} / 7",
      wrongPrefix: "Not quite — the answer is {o}. ",
      questions: [
        {
          stem: "In detailed routing, what exactly is a track?",
          options: ["One stretch of wire between two adjacent grid points", "A whole row of grid points", "The shared boundary between two GCells", "A net's complete path"],
          answer: 0,
          reply: "Right. A track is one stretch between grid points: horizontal stretches are M1, vertical ones are M2. The GCell boundary was the object of the last lesson; its granularity is different."
        },
        {
          stem: "Column 6 has five vertical tracks with usage, from bottom to top, of 2, 3, 3, 3, 1, and cap = 2. What is the total overflow?",
          options: ["0", "1", "3", "9"],
          answer: 2,
          reply: "Right. Three spans overflow by 1 each; the other two stay within capacity, so the total is 3. Adding the five usages to get 12 is a different quantity, not overflow."
        },
        {
          stem: "Two layouts both have total overflow 3. A has max 3; B has max 1. Which is easier to fix?",
          options: ["A: one hotspot, fix it in one place", "B: three small spills; moving one net can spread them out", "The same, since the total matches", "Cannot tell without count"],
          answer: 1,
          reply: "Right. Max 3 means one track carries 5 nets and two of them must move together; max 1 means three separate spills of one, often cleared by moving one net. Equal totals do not mean equal difficulty."
        },
        {
          stem: "Same three nets, but track capacity rises from 2 to 3. What happens to the three spans that had usage 3?",
          options: ["Still overflow by 1", "No longer overflow", "Overflow becomes 3", "Depends on net length"],
          answer: 1,
          reply: "Right. ov = max(0, 3 − 3) = 0. Raising capacity does clear overflow, but capacity comes from wire width, spacing and layer count — the router cannot simply change it. That is why real fixes move bends rather than add capacity."
        },
        {
          stem: "An edge 30 µm long, wire width 20 nm, minimum spacing 20 nm. With cap = ⌊(L+s)/(w+s)⌋, roughly how many tracks fit?",
          options: ["75", "375", "750", "1500"],
          answer: 2,
          reply: "Right. 30 µm = 30,000 nm; (30,000 + 20) / 40 = 750.5, rounded down to 750. That is also why real GCells are not cut this large — usually just 10 to 20 tracks."
        },
        {
          stem: "Four nets all bend at column 6 with total overflow 3. After moving one net, total overflow is 1, not 0 yet. What does that show?",
          options: ["The move was wrong; it should reach 0 in one go", "One net is ripped up and rerouted at a time; the rest takes more rounds", "Capacity was miscalculated"],
          answer: 1,
          reply: "Right. A real router rips up and reroutes one net at a time, grinding overflow down through cost over several rounds — not in one move."
        },
        {
          stem: "Moving a bend clears total overflow from 3 to 0, but the net now runs 3 extra segments. Is the change worth it?",
          options: ["No, the wire got longer", "Yes: overflow is the main cost; a few extra segments are usually far cheaper than a jam", "Worth it or not depends only on total overflow", "Raise capacity first, then judge"],
          answer: 1,
          reply: "Right. Overflow forces later nets to detour or even pushes placement changes, costing far more than a few extra segments on one net — though not unconditionally: if the added length outweighs the overflow damage, shift another net instead. Judge with both numbers."
        }
      ]
    }
  }
};

export const S = (lang) => STRINGS[lang] || STRINGS.zh;

/** Tiny template helper: tpl("已选 {n} / 2 段", {n: 1}) */
export const tpl = (s, vars = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? vars[k] : ""));

// Page / lab / quiz copy. The film's own UI strings ride inside js/data-zh.mjs
// (emitted by build_audio.py), so they stay next to the narration they belong to.

export const STRINGS = {
  zh: {
    page: {
      eyebrow: "DETAILED ROUTING · MODULE 02-05 · 轨道用量",
      h1: "轨道用量与容量",
      subtitle:
        "全局布线决定一条 net 走哪几个 GCell；详细布线还要决定它压在每一层的哪一根轨道上。这一课从一个数开始：一根轨道被压了几条 net，容量从哪来，超了之后布线器怎么自己把它压回去。",
      footer: "Detailed Routing · 第 6 课 · 12×8 网格 / M1 水平 / M2 垂直 / 轨道容量 2",
      colophon: "本课算例由 authoring/model-check.py 独立复算；画面与实验共用 js/dr-model.mjs。"
    },
    player: {
      speed: "速度", cc: "字幕", full: "全屏", mute: "静音", unmute: "开启声音",
      checkpoint: "停一下 · 先算再走", continue: "继续", hold: "留在这里", return: "回到讲解"
    },
    lab: {
      eyebrow: "02 / 实验",
      title: "拐点列由你定",
      intro:
        "同一套规则，换一组端子。配对是交叉的：A→E、B→F、C→D。端点不能动，能改的只有每条 net 在第几列拐弯——直接拖图里那三条竖线。把总溢出降到 0。",
      metricTotal: "总溢出",
      metricMax: "最大溢出",
      metricCount: "超标轨道",
      hints: "拖动任意一条竖线，三个数立刻跟着变；聚焦后用左右方向键也能一列一列挪。",
      reset: "全部回到第 6 列",
      check: "检查",
      follow: "追问",
      followTag: "追问 · 想一想",
      followQ: "你把一条 net 拖开之后，第 6 列最高 usage 变成 2，总溢出归零。为什么 2 不算溢出？",
      followBtn: "看答案",
      followA: "usage 2 正好等于 cap 2，溢出只算超出部分：max(0, 2 − 2) = 0。用满不等于溢出——上一课在 GCell 边上也是这条规则。",
      legend: ["M1 水平段", "M2 垂直段", "溢出段"],
      msgStart: "三条都拐在第 6 列，总溢出 2。拖那三条竖线，先看总溢出掉到几。",
      msgZero: "三个数都归零了。点「检查」确认，再说清为什么只错开一条就够。",
      msgBad: (d) => `还差 ${d}。第 6 列还有 usage 超过 2 的段，把其中一条拖到别的列。`,
      msgSame: "还没动过。图上那三条竖线都能拖，先拖一条到别的列。",
      msgGood: "通过。第 6 列最高 usage 是 2，正好用满，不算溢出；总溢出归零，端点一个都没动。"
    },
    quiz: {
      eyebrow: "03 / 自测",
      title: "五道检查",
      intro: "每题点一个选项，答完立刻给出理由。",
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
          reply: "对。30 µm = 30000 nm，(30000+20)/40 = 750.5，向下取整 750。这也是为什么真实 GCell 不会切这么大——通常只切 10 到 20 根轨道。",
          why: "同一层的容量只由边长、线宽、间距决定；换一层 pitch 变了，容量就跟着变（M4 的 pitch 80 nm，只有 375 根）。"
        },
        {
          stem: "四条 net 都拐在第 6 列，总溢出 3。挪开一条之后总溢出是 1，还不是 0。这说明什么？",
          options: ["挪错了，应该一次挪到 0", "一次只拆一条重布，剩下的还要再迭代", "容量算错了"],
          answer: 1,
          reply: "对。真实布线器是逐条拆、逐条重布，靠代价一轮轮把溢出压下去，不是一次到位。",
          why: "之所以能逐轮下降，是因为每条边的代价会随历史累加：老堵的边越来越贵，后面的重布自然绕开它。"
        },
        {
          stem: "把一条 net 的拐点挪开，总溢出从 3 降到 0，但这条 net 多走了 3 段线。这个改动值不值？",
          options: ["不值，线变长了", "值：溢出是主代价，多几段线通常远比堵住便宜", "值不值只看总溢出", "必须先把容量提上去再判断"],
          answer: 1,
          reply: "对。溢出会逼着后面的 net 绕远甚至改布局，代价远大于一条 net 多走几段；但也不是无条件——如果多走的距离已经超过溢出带来的损失，就该换别的 net 错开。判断要两个数一起看。"
        }
      ]
    }
  }
};

export const S = (lang) => STRINGS[lang] || STRINGS.zh;

# 轨道用量与容量 · Detailed Routing Lesson 06

上节课的 GCell 图里，两个格子之间只有一条边。落到真实的详细布线，那一段边要并排走好几根线：能走几根就是容量，走了几根就是用度。这一课把 usage 与 cap 数清楚，再看布线器怎么用拆线重布把溢出磨到 0。

**8 幕 · 5:07 · 中文 · 片中有可拖的地方，片后有画布实验和 7 道题。**

## 这一课讲什么

| 幕 | 内容 |
|---|---|
| 1 | 从 GCell 边界往下走一步：那段边到底是几根线 |
| 2 | 轨道是相邻格点之间的一段，必须按单位切分，否则两条 net 永远不重叠 |
| 3 | usage 逐条累加，cap = 2 时第三条就压不进去 |
| 4 | 溢出的定义：`ov = max(0, usage − cap)`，用满不算溢出 |
| 5 | 容量公式 `cap = ⌊(L + s) / (w + s)⌋`：30 µm、20 nm、20 nm → 750；GCell 实切 10–20 根 |
| 6 | 让路：把一条 net 挪到相邻轨道，溢出归零 |
| 7 | 拆线重布：代价 `(b + h) × p`，迭代把总溢出 3 → 1 → 0 |
| 8 | 换到真实版图，尺寸与 pitch 都变，数字要重算 |

第 2 幕可以自己把线从一列拖到另一列；第 6 幕的「试一试」能直接拖。

## 目录

```
index.html              站点入口，打开就是这个页面
css/  js/               运行层
media/zh.m4a            旁白音轨，片长以它为准
evidence/               评审截图（关键帧、实验、检查点、拖拽）
authoring/              scenes.json（文案与锚点）、lesson-design.json（设计索引）
                        model-check.py（独立复算）、timing-zh.json（时间轴）
build_audio.py          重新合成旁白
serve.py                本地预览（带 Range，音频才能拖进度）
```

## 本地打开

```bash
python -X utf8 serve.py          # 默认 8123
# 打开 http://127.0.0.1:8123/
```

必须走 http：页面用 ES module，还要跳到音频中间某一秒。直接双击 `index.html` 会白屏或没有声音。

## 部署到 GitHub Pages

1. 新建仓库，把本目录里的**内容**拖到仓库根目录。
2. Settings → Pages → Source 选 `Deploy from a branch`，分支 `main`，目录 `/ (root)`。
3. 一两分钟后访问 `https://<用户名>.github.io/<仓库名>/`。

网页拖拽会跳过以点开头的文件，`.nojekyll` 可能要在网页上手建（Add file → Create new file，文件名 `.nojekyll`，内容留空）。它关掉 Jekyll 默认构建，站点才会原样输出；`.gitignore` 漏了不影响浏览。

## 数字怎么来的

```bash
python -X utf8 authoring/model-check.py      # 打印 json，并对自洽性做断言
```

模型：12×8 网格、M1 横 / M2 竖、每条边 cap 2；四线拆线重布的算例总溢出 3 → 1 → 0。改文案或改数字后先跑它，跑不过说明画面与说法对不上。

## 重新生成旁白

```bash
python -X utf8 build_audio.py --only zh      # 只重做中文
python -X utf8 build_audio.py --no-net       # 不联网，按已有切片重算时间轴
```

需要 `edge-tts` 与 `imageio-ffmpeg`，且能连到微软语音服务；断网用 `--no-net`。重跑会重建 `authoring/clips/`、`authoring/assembled/`（中间件，不入库），产物是 `media/zh.m4a` 与 `js/data-zh.mjs`。

## 已知限制

- 本课只有中文轨，没有英文版。
- 第 5 幕右侧的大 750 与画面上的「≈750 根」略重复。
- 第 7 幕的代价面板里 `h` 为示意值，不是真实历史频次。
- 第 7 幕未演示换层（via）重布，只讲同层改道。
- 旁白为 TTS 合成，个别术语读法按音轨现状保留。

## 出处与许可

讲解结构、实验设定改编自 eda-learning《Detailed Routing》Lab 06 · track usage（CC BY 4.0）；旁白文稿、动效、实验与题目为本人重写。代码见 `LICENSE`（MIT），教学文字与音视频沿用 CC BY 4.0，再改编请保留出处与本段说明。

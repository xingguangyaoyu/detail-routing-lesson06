# 轨道用量与容量 · Detailed Routing Lesson 06

上节课的 GCell 图里，两个格子之间只有一条边。落到真实的详细布线，那一段边要并排走好几根线：能走几根就是容量，走了几根就是用度。这一课把 usage 与 cap 数清楚，再看布线器怎么用拆线重布把溢出磨到 0。

**8 幕 · 中文 5:07 / 英文 6:23 · 中英双语，音轨与字幕可在播放条分开选 · 片中有检查点和可拖的竖线，片后有三步实验和 7 道自测。**

## 这一课讲什么

| 幕 | 内容 |
|---|---|
| 1 | 从上一课的 GCell 边往下切一层：切到每一层、每一根轨道 |
| 2 | 轨道是相邻格点之间的一段：M1 只走水平，M2 只走垂直，拐弯打 via |
| 3 | 三条 net 依次落线，usage 逐段累加；一根轨道只有两个位置，第三条没地方放 → 记成「溢出」 |
| 4 | 溢出 = usage − cap；为什么 cap 是 2；三个统计量 total / max / count 各说什么 |
| 5 | 容量是算出来的：`cap = ⌊(L + s) / (w + s)⌋`，30 µm、20 nm、20 nm → 750；GCell 实际只切 10–20 根；M4 剩 375 |
| 6 | 把 C→D 的拐点从第 6 列滑到第 5 列：只换了一行横走，第 6 列少一条，总溢出 3 → 0 |
| 7 | 拆线重布 + 代价 `(b + h) × p`：四条 net 两轮把总溢出 3 → 1 → 0 |
| 8 | 换一组端子，三个拐点列留给你，进下面的实验 |

## 播放条与字幕

- **音轨**：中文 / English，切换后整段讲解（音频、画面文字、页面、实验、自测）一起换，停在当前这一幕的同一进度。
- **字幕**：中文 / English / 关闭，**与音轨独立**。中文音轨配英文字幕、英文音轨配中文字幕都行——字幕按句编号从另一语种取同一句，不会和口播错位。
- **字幕在画面里**：字幕带是 960×640 画布底部预留的区域；全屏时整幅画面（含字幕）按 3:2 缩放适配在控制条上方，不会再被挤出屏幕。
- 中文轨里有两处互动：usage 幕末（约 1:57）停住问「y 1–2 那一段 usage 是几」；「错开」幕（约 3:26 起）出现「拖动或点此尝试」，可以自己拖三条竖线，底部实时给「总溢出 · 超标段数」，拖到 0 就是答案。

## 实验：拐点列由你定

换一组端子（A→E、B→F、C→D），默认三条都拐在第 6 列，总溢出 2。跟着右边三步走：

1. **找出堵的段**：在图上点第 6 列里 usage 超过 2 的竖段（第 3–4 行、第 4–5 行）。点空白、水平段、别的列、恰好用满的段，都会告诉你为什么不对。
2. **把总溢出压到 0**：拖任意一条竖线（聚焦后方向键也行）；三个指标和画板下方「第 6 列逐段 usage」条实时更新。
3. **说清为什么只挪一条就够**：三句话选一句（B 对），提交后按**你自己的拐点列**给出第 6 列前后 usage 对照表和结论，再展开追问。

## 目录

```
index.html              站点入口，打开就是这个页面
css/  js/               页面样式与播放器 / 画面 / 实验 / 自测
media/zh.m4a, en.m4a    旁白音轨（中 5:07 / 英 6:23）
evidence/r7-*.png       评审截图：关键帧、hero、中音英字、英文幕、检查点、trial、实验四态、自测、全屏、390 px
authoring/              scenes.json（双语文案与锚点）、lesson-design.json、model-check.py/.json、
                        lecture-case.json、lab-case.json、provenance.json、timing-*.json、quality-review.md
build_audio.py          重新合成旁白（edge-tts → 拼接 → 字幕与锚点重算）
serve.py                本地预览（带 Range，音频才能拖进度）
```

## 本地打开

```bash
python -X utf8 serve.py          # 默认 8123
# 打开 http://127.0.0.1:8123/
```

必须走 http：页面用 ES module，还要跳到音频中间某一秒。直接双击 `index.html` 会白屏或没有声音。

调试用参数：`?qa=1`（独立 localStorage 命名空间）、`?audio=zh|en&sub=zh|en|off`（直接指定音轨/字幕）、`?t=秒数`（停在某一帧）。

## 部署到 GitHub Pages

1. 新建仓库，把本目录里的**内容**拖到仓库根目录。
2. Settings → Pages → Source 选 `Deploy from a branch`，分支 `main`，目录 `/ (root)`。
3. 一两分钟后访问 `https://<用户名>.github.io/<仓库名>/`。

网页拖拽会跳过以点开头的文件，`.nojekyll` 可能要在网页上手建（Add file → Create new file，文件名 `.nojekyll`，内容留空）。它关掉 Jekyll 默认构建，站点才会原样输出；`.gitignore` 漏了不影响浏览。

## 数字怎么来的

```bash
python -X utf8 authoring/model-check.py      # 打印 json，并对自洽性做断言
```

模型：12×8 网格、M1 横 / M2 竖、每段轨道 cap 2。影片用 A(1,1)…F(6,5) 交叉配对，第 6 列五段 usage 自下而上 2/3/3/3/1，总溢出 3；实验用 A→E、B→F、C→D，默认总溢出 2，挪开任意一条（第 2–5、7–8 列）归零。画面、片内试做与实验共用 `js/dr-model.mjs`，改文案或改数字后先跑 `model-check.py`。

## 重新生成旁白

```bash
python -X utf8 build_audio.py --only zh          # 只重做中文
python -X utf8 build_audio.py --only en          # 只重做英文
python -X utf8 build_audio.py --only en --no-net # 不联网，按已有切片重算时间轴/字幕/锚点
```

需要 `edge-tts` 与 `imageio-ffmpeg`（本机装在 anaconda 的 python 里），且能连到微软语音服务；断网用 `--no-net`。重跑会重建 `authoring/clips/`、`authoring/assembled/`（中间件，不入库），产物是 `media/*.m4a`、`js/data-*.mjs` 与 `authoring/timing-*.json`。字幕取 `speechText`（口播原句），不是压缩改写版。

## 已知限制

- 英文旁白由 TTS 合成，只做了词边界对齐与字幕跨度检查，没有人耳逐句试听；中文音轨沿用上一轮缓存。
- 第 7 幕「当前这一版」的计数在竖线滑动途中会提前显示 0（模型按整数列计），属于过渡期的显示瑕疵。
- 片内试做的竖线按整数列吸附，没有半列状态。
- 容量剖面里 0.5 的间距是示意，不是真实 DRC 叠层。
- 实验只有一个自由度（拐点列），没做「拉直」「多打 via」等形状变化。
- 390 px 下画布内字号偏小；只验收了不横向溢出与实验可读。

## 出处与许可

讲解结构、实验设定改编自 eda-learning《Detailed Routing》Lab 06 · track usage（CC BY 4.0）；旁白文稿（中/英）、动效、实验与题目为本人重写。代码见 `LICENSE`（MIT），教学文字与音视频沿用 CC BY 4.0，再改编请保留出处与本段说明。

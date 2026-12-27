# 第一幕预览（试片）

打开 `index.html` 就能看：可以播放、暂停、拖动进度、重播、全屏。
线上预览：https://sandbox.luciacosmos.com/static/storybook/ep01-destiny/act01/index.html

## 怎么做的

- 画面是网页里的一张 SVG，**每一帧都是时间 t 的函数**（`js/scenes.js` 的 `SB.render(t)`），所以进度条可以随便拖。
- 时间表 `js/timeline.js` 是按旁白录音的真实长度排的（`build/build.py` 生成），画面跟着旁白走；字幕在句中停顿处换条。
- 开场原画直接用 `images/01-starry-book.png`（转成 `img/starry.jpg`）：画面 01 全幅，画面 03–05 取夜空一角当底。
  其余画面（书页上的路、星图纸、日期格、桌上的书、齿轮和笔、手稿、苹果树铜版画）都是另画的 SVG，颜色沿用靛蓝、赭红、暖金、米色纸。
- 旁白一字未改：`build/build.py` 会核对字幕拼起来和 `storyboard-act01.md` 的旁白原文是否一致，不一致就报错。

## 文件

| 文件 | 内容 |
|---|---|
| `js/engine.js` | 画图小工具 + 播放器 |
| `js/art.js` | 人物、桥、工作室、行星符号、书页内容、苹果树铜版画 |
| `js/scenes.js` | 十二个画面的编排和镜头（四套景：A 原画 / B 纸上的路 / C 星图纸 / D 桌上的书） |
| `js/timeline.js` | 时间表和字幕（自动生成，不要手改） |
| `build/build.py` | 生成时间表、拼旁白 mp3、转原画、切字体 |
| `build/narration*.json` | 送去配音的旁白句子 |
| `build/publish.sh` | 把预览拷到沙盒站 |

## 改了以后

    python build/build.py build/voice      # 有旁白 wav（n01.wav…n12.wav）时；没有就不带参数，出按字数估的暂定时间
    build/publish.sh

`?t=47` 加在网址后面可以直接停在第 47 秒（自查截图用）。
旁白 wav 放在 `build/voice/`，不进仓库。

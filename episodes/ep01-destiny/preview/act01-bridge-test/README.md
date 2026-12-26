# 第一幕 · 桥上相遇测试版（act01-bridge-test）

原版 `../act01` 的副本，只把画面 02 里「什么时候会遇到爱情？」这一句（15.22–17.82 秒）换成原画
`images/02-bridge-meeting.png`，照 `animation-02-bridge.md` 做。配音、字幕、播放器、全片时长都没动。

- `build/bridge.py`：从原画做出 `img/bridge.png`（流苏末梢、发尾处补成夜空的底图）、`img/bridge-*.png`（抠出来的末梢）、
  `js/bridge-data.js`（水面亮纹、天上细弧、各块的支点）。要装 pillow numpy opencv-python-headless。
- `js/scenes.js` 里的 `buildBR / drawBR` 是这个镜头；别的没改。
- `build/publish.sh` 发布到沙盒 `static/storybook/ep01-destiny/act01-bridge-test/`。

# 第一幕 · 桥上相遇测试版（act01-bridge-test）

原版 `../act01` 的副本，只把画面 02 里「什么时候会遇到爱情？」这一句（15.22–17.82 秒）换成原画
`images/02-bridge-meeting.png`，照 `animation-02-bridge.md` 做。配音、字幕、播放器没动。2026-12-27 Lucia 说「太短了，几乎一闪就过」：`build/hold.py` 在这句说完后加了 3 秒不说话的停顿（全片 2:11 → 2:14），桥景从 14.94 秒停到 21.22 秒。

- `build/bridge.py`：从原画做出 `img/bridge.png`（流苏末梢、发尾处补成夜空的底图）、`img/bridge-*.png`（抠出来的末梢）、
  `js/bridge-data.js`（水面亮纹、天上细弧、各块的支点）。要装 pillow numpy opencv-python-headless。
- `js/scenes.js` 里的 `buildBR / drawBR` 是这个镜头；别的没改。
- `build/publish.sh` 发布到沙盒 `static/storybook/ep01-destiny/act01-bridge-test/`。

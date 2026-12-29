# 第一幕第二版 · 英文版试片（2026-12-29）

Lucia 想给《占星世界观》做英文版。这是第一份试片：只做第一集第一幕，画面完全沿用 `../act01-v2`。

- 线上：https://sandbox.luciacosmos.com/static/storybook/ep01-destiny/act01-v2-en/index.html
- 翻译：GPT 两步，都走翻译站的接口、各一次调用：gpt-6.1-terra 初译（留在 `build/narration-en-v1.json`），Lucia 要求「用更高一点的模型重新润色，让英文更地道去掉翻译腔」后由 gpt-6.1-sol 润色，现用稿是 `build/narration-en.json`。每句英文的分段数和中文字幕的分条一一对应（画面是跟着「第几句第几条字幕」走的）。要改译文就改这个文件里的 `segments`，不要改分段的数目。
- 配音：服务器上的 Kokoro 英文女声 `af_heart`（免费），一句一个文件，在 `build/voice/af_heart/`。
- 时间：英文十二句共约 89 秒，中文约 104 秒。每句录音在标点的停顿处切开，每一段放到中文版同一条字幕出现的时刻。所以每幅画出现的时刻和全片长度（131.85 秒）都和中文版一样，英文句子中间的停顿比原录音长一点。
- 画面里的字：片头标题、「十年后 / 二十年后 / 示意」、画笔页的「规律 / 未来」、播放器按钮都换成英文。`js/scenes.js`、`js/engine.js`、`js/paper-data.js` 是 build 从 `../act01-v2/js` 生成的，别手改；`css`、`img` 和其余 js 是指向 `../act01-v2` 的链接。

## 重做

    # 改了英文句子：先重配音（约一分钟）
    python3 -c "import json;d=json.load(open('build/narration-en.json'));json.dump([[f\"n{l['n']:02d}\",' '.join(l['segments'])] for l in d['lines']],open('build/voice/captions.json','w'))"
    ~/.local/opt/kokoro/venv/bin/python ~/.claude/skills/narrated-animation/scripts/kokoro_say.py build/voice/captions.json build/voice --voice af_heart
    # 再出时间表、音轨、脚本、字体，然后发布
    ~/.venvs/storybook/bin/python build/build.py
    bash build/publish.sh

## 已测 / 未测

- 已测：三十多个时刻的截图（桌面、手机横屏），没有脚本报错；点播放后声音在走、字幕在换、能暂停。
- 未测：声音好不好听、读音对不对（我听不到，要 Lucia 听）；真机；整段连续观感。
- 还是中文的：页面下方没有中文了；幕与幕接成整集的播放器没有英文版。

# 英文版（2026-12-29 起）

Lucia 定的做法：文稿用 GPT 翻译（gpt-6.1-terra 初译 + gpt-6.1-sol 润色，去掉翻译腔），配音用服务器上的 Kokoro 英文女声 af_heart（免费），画面沿用中文版。
她定的用词：占星里的星体一律说 **planets**，不说 stars。

一幕的英文版 = `<中文版目录>-en/`，里面只有 `build/`（配置、英文稿、配音）是手写 / 生成的源头，其余由 build.py 生成或链接到中文版。中文版的文件不动。

1. 英文稿（花钱，几美分一幕）：`translate.py`，用法见文件开头。出 `build/narration-en.json`（`lines` 是现用稿，`draft` 是初译）。每句的 `segments` 数目必须和中文字幕条数一样；改词可以直接改这个文件。
2. 配音：把 `segments` 接成句子写进 `build/voice/captions.json`（`[["n01","…"],…]`），再
   `~/.local/opt/kokoro/venv/bin/python ~/.claude/skills/narrated-animation/scripts/kokoro_say.py build/voice/captions.json build/voice --voice af_heart`
   （约 5 秒一句）。
3. `build/en.json`：中文版目录、音轨名、页面标题和说明、画面里要换的中文字（`swaps`，每条必须在中文版脚本里正好出现一次）。英文标签比中文长，换的时候常要一起改字号、字距或换短词，生成后要截图看有没有出框。
4. `~/.venvs/storybook/bin/python tools/en_version/build.py <英文版目录> --publish`

英文一般比中文短 10%–25%。每句录音在标点的停顿处切开，每块放在中文版同一条字幕的时刻，所以画面时刻、全长和中文版一样，整集播放器（`preview/episode-en`）里裁剪和取景对位的数字可以照抄中文版。

新集《通过星图，重新观看生命》（2027-01-02）：Lucia 要「GPT 的最高能力的模型」，文稿改用 `translate_episode.py`（gpt-6.3-astra 一步，前面各幕的英文带着往下翻；影片介绍和术语在 `context-archetypal-eye.txt`）。八份 `episodes/archetypal-eye/preview/<幕>-en/build/narration-en.json` + `titles-en.json`；对照稿 `script-en.md` 和沙盒对照页由 `review_page_archetypal_eye.py` 生成。只有文稿，还没配音、没做英文版画面。

第一集：`act01-v2-en`（第一幕试片，Lucia 2026-12-29 看过说可以）、`act01-v2-ending-en`（整集里用的第一幕）、`act02-red-shawl-clock-en` … `act07-red-shawl-en`、`episode-en`。
第五幕第 3 句在中文版里是把英文原句再念一遍，英文版这一句不出声、不出字幕。

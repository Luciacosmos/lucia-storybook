# 序幕 + 第一幕 至 第五幕　连成一段的试片

- 看：https://sandbox.luciacosmos.com/static/storybook/archetypal-eye/act00-05/index.html （网址加 `?t=秒` 跳到某一刻，加 `?amb=0` 只听旁白）
- 总长 12 分 19 秒（2027-01-02）。第五幕从 8 分 14 秒接上，旁白从 8 分 15 秒起。
- 这里不定镜头：五段各自的镜头表和时间表原样拷来（`../act00-01/`、`../act02/`、`../act03/`、`../act04/`、`../act05/`），只把后四段的时间往后挪。要改镜头或停顿，去那几段改、跑它们的 build，再回来跑 `~/.venvs/storybook/bin/python build/build.py` 和 `bash build/publish.sh`。
- 每一段的开头都是前一段的末帧，在那一帧上换手（`js/join.js`）；第四幕换到第五幕那一刻两边画面逐像素相同。
- 环境声：第四幕那段多做 5 秒，上班路的鸟和暖音带进第五幕开头再收掉。
- `../act00-03/`、`../act00-04/` 留着没动。

# 序幕 + 第一幕 至 第七幕　连成一段的试片

- 看：https://sandbox.luciacosmos.com/static/storybook/archetypal-eye/act00-07/index.html （网址加 `?t=秒` 跳到某一刻，加 `?amb=0` 只听旁白）
- 总长 17 分 54 秒（2027-01-02）。第七幕从 15 分 13 秒接上，旁白从 15 分 14 秒起。
- 这里不定镜头：七段各自的镜头表和时间表原样拷来（`../act00-01/`、`../act02/` … `../act07/`），只把后六段的时间往后挪。要改镜头或停顿，去那几段改、跑它们的 build，再回来跑 `~/.venvs/storybook/bin/python build/build.py` 和 `bash build/publish.sh`。
- 每一段的开头都是前一段的末帧，在那一帧上换手（`js/join.js`）；第六幕换到第七幕那一刻两边画面逐像素相同。
- 环境声：第六幕那段多做 5 秒，纸面上的两个长音带进第七幕开头再收掉（前面几处交界照旧）。
- `../act00-03/` 到 `../act00-06/` 留着没动。

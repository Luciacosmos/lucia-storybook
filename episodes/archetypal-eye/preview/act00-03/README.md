# 序幕 + 第一幕 + 第二幕 + 第三幕 连成一段的试片

- 看：https://sandbox.luciacosmos.com/static/storybook/archetypal-eye/act00-03/index.html （总长 6 分 38 秒；第三幕从 4:48 起，网址加 `?t=280` 直接看第二幕接第三幕）
- 这里不定任何镜头和时刻，全照 `../act00-01/`、`../act02/`、`../act03/`。要改去那三边改、各自 build，再回来 `~/.venvs/storybook/bin/python build/build.py` 和 `bash build/publish.sh`。
- 换手：每一段的开头都是前一段的末帧（雾里的楼；空办公室），在那一帧上换（`js/join.js`）。
- `../act00-02/` 是接第三幕之前的版本，留着没动。

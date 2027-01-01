# 第三幕「父亲的钥匙」整幕试片

- 看：https://sandbox.luciacosmos.com/static/storybook/archetypal-eye/act03/index.html （网址加 `?t=秒` 跳到某一刻，加 `?amb=0` 只听旁白）
- 连着前面几幕看：`../act00-03/`
- 改：镜头在 `js/scenes.js`，停顿、切点和换画的时刻在 `build/build.py`（`GAPS`、`CUTS`、`marks()`）。改完 `~/.venvs/storybook/bin/python build/build.py`，再 `bash build/publish.sh`；然后去 `../act00-03/` 也跑一遍这两条。
- 总长 1 分 50 秒（2027-01-01）。13 句旁白是家里 Qwen3-TTS 的录音，一字没动。
- 原画原样使用。程序做的：开头空桌上的树影（接第二幕，同一套同一个时间）和漫开的大树影；童年牵手那张整幅挪 1 像素、门灯熄掉（只落在 `img/sp.jpg`）；回忆三个镜头四周一圈暖色纸边；结尾天色转暗、门灯亮起。
- 开头 4.4 秒是第二幕的末帧，接成一段时和第二幕结尾重叠 4 秒（`OVER`）：第二幕最后一句说完到第三幕开口约 6 秒。
- 等 Lucia 看的：见 `../../storyboard-act03-art-check.md` 末尾「试片」一节。

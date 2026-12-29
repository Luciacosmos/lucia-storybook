# 第二集 · 第三幕｜心灵与身体 · 整幕试片

2026-12-29 第一版。**4 分 28 秒**（268.08 秒），35 个画面，26 段原录音（没有重配），70 条字幕。

- 线上：https://sandbox.luciacosmos.com/static/storybook/ep02-yogacara-world/act03/index.html （网址加 `?t=秒` 停在那一秒）
- 前三幕连续：https://sandbox.luciacosmos.com/static/storybook/ep02-yogacara-world/episode/index.html （第三幕从 6:44 开始；`?t=394` 是第二幕最后 10 秒）
- 分镜、要图单是 ChatGPT 的手写源稿（[分镜](../../storyboard-act03.md)、[要图单](../../art-requests/act03.md)、[补充](../../art-requests/act03-addendum.md)），原画验收和节奏调整见[制作检查](../../storyboard-act03-check.md)。

## 怎么改

- 字幕分条、句间停顿：`build/build.py` 的 CUES / GAPS → `~/.venvs/storybook/bin/python build/build.py`（出 audio/act03.mp3、js/timeline.js、img/n01–n14.jpg、字体子集）。
- 镜头、换画时刻、程序加的东西：`js/scenes.js`（SHOTS 是镜头表，时刻都挂在旁白上）。
- 书页 P01：`build/p01.py` 画（出 p01/p01.svg），`~/luciacosmos-translation/venv/bin/python build/p01_raster.py` 栅格成 img/p01.jpg；标线在 scenes.js 的 buildMarks 里，坐标要和 p01.py 一致。
- 发布：`bash build/publish.sh`；接进整集：`python3 ../episode/build/build.py && bash ../episode/build/publish.sh`。
- 换了原画：删掉 img/ 里对应的 jpg 再跑 build，并把 scenes.js 的 V 和 index.html 的 ?v= 加一。

## 和分镜不同的地方

1. **09、10 提前半句换画**（制作检查定的）：枝头的苹果在「依然可以在心中」出现，陌生的果园在「我们甚至可以想象」出现，各约 4 秒；照分镜果园只有 1.8 秒。
2. **18 在「不小心割伤了手指」换画**（分镜写的是「割伤」切入）：N03、N04 同机位，先退到整幅再直接换，像一个动作。
3. **07 拉开到整幅**（分镜是「停在脸和肩」）：N01 连着用 16 秒，中间拉开一次看见窗和河湾，08 再慢慢回到脸上。
4. **想象和记忆的画面（09–12、16、19）四周加了一圈暖色薄雾**，回到窗边就散掉。照第二幕里 Lucia 对梦的意见：心里的画面要有看得见的边。15 量树高那一幅没有加（那是「可以测量」的一边）。
5. **34 的 N13 → N08 是一次对位换画**，不是连续的拉远：两幅里苹果大小差三倍（N13 果径约 450，N08 约 149），按果心对在屏幕同一点、0.6 秒化过去；之后 N08 → N11 是真正连续的退镜（N08 原样叠在 N11 里它自己的位置上）。
6. 21 夜路只停两处（按胸口的手 → 掌心），「心跳会加快」时镜头有极轻的一下一下。

## 程序加的东西

书页上的三组标线、树高标线、薄雾、窗光很慢的明暗、泪光、掌心的湿光、提灯和炉火的跳动。原画像素都没有改。

## 已测 / 未测

已测：全幕 80 个时刻的截图联系表；电脑和手机横屏下点播放、跳到结尾播完自动停；整集里第二、三幕交界前后两帧实测重合；整集里播放、暂停。
未测：真机上的流畅度和声音；从头到尾不间断地看一遍的观感。

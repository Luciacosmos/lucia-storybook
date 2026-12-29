# 第二集第一幕试片

线上：https://sandbox.luciacosmos.com/static/storybook/ep02-yogacara-world/act01/index.html

做法和第一集第七幕一样：一张 SVG，每一帧都是时间 t 的函数，进度条可以随便拖；`?t=47` 直接停在第 47 秒。

| 文件 | 内容 |
|---|---|
| `js/scenes.js` | 三十个画面的镜头表，和程序加的东西（星星、灯火、涟漪、倒影、那只手、纸上的星图） |
| `js/chart.js` | 照网站星图样式画星图 |
| `js/clock-scene.js`、`clock/` | 第一集的钟表宇宙（`clock` 是指向第一集的链接） |
| `js/apple-scene.js`、`img/apple/` | 第一集的苹果树分层和风（也是链接） |
| `js/timeline.js` | 时间表和字幕，自动生成，别手改 |
| `build/build.py` | 生成时间表、拼旁白 mp3、转原画、切字体 |
| `build/voice/` | 家里配的十六句旁白 |
| `build/publish.sh` | 拷到沙盒站 |

改了以后：

    ~/.venvs/storybook/bin/python build/build.py     # 要 pillow fonttools brotli 和 ffmpeg
    build/publish.sh

验收和镜头调整的记录在 `../../art-review-act01.md`。

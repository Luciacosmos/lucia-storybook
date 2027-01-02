# 序幕 + 第一幕 至 第八幕：全片连成一段的试片

- 看：https://sandbox.luciacosmos.com/static/storybook/archetypal-eye/act00-08/index.html （加 `?t=秒` 跳到某一刻，加 `?amb=0` 只听旁白）
- 总长 20 分 45 秒（2027-01-02）。第八幕接在 1065.24 秒（17 分 45 秒），和第七幕结尾的夜窗重叠 0.7 秒。
- 这里不定任何镜头和时刻，全部照各幕自己的目录。`build/build.py` 是从 `../act00-07/build/build.py` 加上第八幕改来的；`js/scenes-*.js`、`img/`、`css/`、`js/engine.js` 都是 build 拷来的，别改这里。
- 改了哪一幕：先在那一幕的目录里跑 build，再回来 `~/.venvs/storybook/bin/python build/build.py && bash build/publish.sh`。
- 做这一版时第六、七幕用的是工作区里旁白修订后的版本（另一个会话在做，当时还没提交）。那边收尾以后这里要重跑一次。

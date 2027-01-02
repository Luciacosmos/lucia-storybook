# 序幕 + 第一幕 至 第八幕：全片连成一段的试片

- 看：https://sandbox.luciacosmos.com/static/storybook/archetypal-eye/act00-08/index.html （加 `?t=秒` 跳到某一刻，加 `?amb=0` 只听旁白）
- 总长 18 分 03 秒（2027-01-02 照 Lucia 的停顿标准 0.9 / 1.4 秒改过；改之前 20 分 45 秒，旧版在沙盒 act00-08-v1/）。第八幕接在 924.15 秒（15 分 24 秒），和第七幕结尾的夜窗重叠 0.7 秒。
- 这里不定任何镜头和时刻，全部照各幕自己的目录。`build/build.py` 是从 `../act00-07/build/build.py` 加上第八幕改来的；`js/scenes-*.js`、`img/`、`css/`、`js/engine.js` 都是 build 拷来的，别改这里。
- 改了哪一幕：先在那一幕的目录里跑 build，再回来 `~/.venvs/storybook/bin/python build/build.py && bash build/publish.sh`。
- 第六、七幕用的是 2027-01-02 旁白修订后的版本（c8c1b0f）。

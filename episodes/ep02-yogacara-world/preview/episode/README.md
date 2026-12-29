# 第二集整集试片（做完一幕接一幕）

线上：https://sandbox.luciacosmos.com/static/storybook/ep02-yogacara-world/episode/index.html

目前接到第二幕，全长 6 分 43 秒。播放器是第一集 `ep01-destiny/preview/episode/` 的副本，做法见那边的 README；这里只改了 `build/build.py` 的 ACTS 和发布目录。

| 幕 | 目录 | 起点 | 时长 |
|---|---|---|---|
| 第一幕 星图究竟在描述什么？ | act01 | 0:00 | 3:03（整集里结尾少停 2 秒） |
| 第二幕 我思，故我在 | act02 | 3:03 | 3:40 |

加一幕：在 `build/build.py` 的 ACTS 里加一行 → `python3 build/build.py` → `build/publish.sh`（那一幕自己要先发布）。

一、二幕交界：第一幕最后一帧和第二幕第一帧都是苹果树分层合成、1.00 倍、中心 (836,470)，不暗场，2.2 秒化入。两边芒草和树叶被风吹到的位置不完全一样，化入时可能有很轻的重影。交界处没有旁白的时间约 10 秒（第一幕最后的镜头从玻璃窗找到苹果、拉开到整棵树约 7.5 秒，第二幕开口前 2.5 秒）。

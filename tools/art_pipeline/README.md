# 原画自动生产工具（Storybook Art Pipeline）

把一部分简单、重复的画图工作从 ChatGPT 挪到 GPT Image 接口上做。这套工具管的是：照任务清单拼提示词、带上指定的参考图、调接口、把结果存成**候选图**、做技术检查、记次数和费用、出一页静态审图页。

画得好不好仍然要人看。技术检查通过只说明文件完整、尺寸对；候选图不是正式原画，只有 Lucia 明确批准后用 `adopt` 命令才会进 `images/`。

第一版（2027-01-01）。是能实际运行的最小可用版，没有网页后台、数据库和登录。

## 先记住三条

1. **默认不花钱。** `run` 不加 `--generate` 就是模拟运行，一个请求都不发。
2. **真实调用要有授权。** 本集 `art-jobs/budget.yaml` 里要有一条已批准、没过期的授权，写明谁批的、几次、多少钱、哪几张图、哪个模型。以前别的项目批过的次数不能挪到这里用。
3. **候选图和正式原画分开放。** 候选图在 `art-candidates/`，正式原画在 `images/`；只有 `adopt` 会写 `images/`，而且默认不覆盖已有的文件。

## 怎么跑

在仓库根目录：

```bash
tools/art-pipeline list act03                     # 看任务、状态、前置依赖
tools/art-pipeline inspect act03 N15              # 看完整提示词、参考图、参数
tools/art-pipeline run act03 N15                  # 模拟运行（= --dry-run），不花钱
tools/art-pipeline run act03 N15 --mock           # 用模拟返回走完整流程，不花钱
tools/art-pipeline run act03 N15 --generate       # 真实画图，要有授权和预算
tools/art-pipeline check act03 N15                # 重新做候选图的技术检查
tools/art-pipeline review act03 --publish         # 出审图页，并拷到沙盒站
tools/art-pipeline mark act03 N15 v001 approved --by Lucia --note "她的原话"
tools/art-pipeline adopt act03 N15 v001 --approved-by Lucia
tools/art-pipeline usage act03                    # 次数、用量、费用、剩余额度
tools/art-pipeline doctor --models                # 密钥读不读得到、能用哪些图片模型（免费）
tools/art-pipeline resolve --by 谁 --note "核对结果" [--call 调用号 --not-charged | --usd 0.12]
```

别的集加 `--episode 集目录名`，例如 `tools/art-pipeline --episode ep02-yogacara-world list act06-replay`。

`tools/art-pipeline` 用的是 `~/luciacosmos/venv` 里的 Python（Pillow、numpy、PyYAML、openai 都已经有），不用另装。换环境时设 `ART_PIPELINE_PYTHON`，依赖见 `requirements.txt`。

## 文件都在哪

```
tools/art_pipeline/
  cli.py            命令行
  jobs.py           读配置、任务清单、候选状态
  prompting.py      拼提示词
  runner.py         跑一张图、标状态、采用
  api.py            接口调用（真实的只有一处）和模拟客户端
  budget.py         授权、次数、费用账本
  imaging.py        技术检查、原子写入、等比转尺寸
  composite.py      局部修改：取块、蒙版、贴回、差分验收
  review.py / .css  静态审图页
  prompts/          style.md 系列画风；generation.md 新画的通用构图要求；editing.md 局部修改的通用要求
  config.example.yaml  默认配置（直接生效；要改另存 config.yaml，不进仓库）
  tests/            本地测试，全部不联网

episodes/<集>/
  art-jobs/
    actNN.yaml        这一幕的任务清单（人写，程序只读）
    characters.yaml   本集人物设定登记
    budget.yaml       付费授权
    ledger.jsonl      调用账本（只追加；第一次真实调用时才出现）
  art-candidates/actNN/<图号>/
    v001.png          候选图（已转成正式尺寸）
    v001.raw.png      接口原始返回，原样保存（不进仓库）
    v001.json         这一版的全部记录
    v001.prompt.md    这一版用的提示词全文、参考图清单和哈希、参数
    v001.mask.png / .diff.png / .zoom.jpg   局部修改才有：区域、像素差异图、放大对照
    job.json          这张图现在的状态、各版本状态、采用记录
    dryrun/           模拟运行存的提示词和请求草稿（不进仓库）
  art-candidates/actNN/review/   审图页（不进仓库，用 --publish 发到沙盒站）
```

## 任务清单怎么写

一幕一个 YAML。`defaults` 是这一幕各张图共用的参数，`jobs` 里每张图可以单独改。完整例子看 `episodes/archetypal-eye/art-jobs/act03.yaml`。

| 字段 | 意思 |
|---|---|
| `episode` `act` | 集目录名、幕号（文件最上面写一次） |
| `id` | 图号，如 N15 |
| `shot` | 对应的分镜镜号 |
| `type` | `new` 新画；`edit` 局部修改；`diff` 差分图（做法和 edit 一样） |
| `title` `brief` `narration` | 画名、给人看的中文说明、对应旁白。只显示在审图页上，**不送给模型** |
| `characters` | 画里出现的人，用 `characters.yaml` 里的名字。设定没定稿的人物会把任务挡住 |
| `scene` | 画面描述（英文，送给模型） |
| `composition` | 构图要求 |
| `continuity` | 道具和场景的连续性要求 |
| `avoid` | 不许出现的内容（列表） |
| `refs` | 参考图。每张写 `path`（相对本集目录）、`role`（用途）、`take`（继承什么）、`ignore`（不要照搬什么）、`take_zh`（审图页上给人看的中文）。`required: false` 表示缺了也能画 |
| `api_size` | 接口尺寸。自定义尺寸要满足：边长是 16 的倍数、不超过 3840，总像素不少于 655,360，长宽比在 1:3 到 3:1 之间 |
| `output` | 正式尺寸和格式，本集是 1672 × 941 PNG |
| `model` `quality` `complexity` | 模型、质量档、复杂度 |
| `base` `region` `feather` `pad` | 局部修改用：母图、允许修改的区域、软边像素、取块时四周多留的上下文 |
| `crop` | 局部修改用，可选：手工指定取块 `[x, y, 宽, 高]`，配合 `api_size` |
| `depends_on` | 前置任务的图号。前置任务通过或采用之前，这张不能画 |
| `max_calls` | 这张图最多调几次（含重画） |
| `status` | 只写 `pending` 或 `blocked`（配 `blocked_reason`）。运行中的状态程序记在 `job.json` |
| `adopt_as` | 采用后的正式文件名，如 `images/15.png` |

参考图的六种用途，提示词里会分别说明只取什么：

| `role` | 用途 | 只取 |
|---|---|---|
| `style` | 画风参考 | 线条、纸纹、配色 |
| `character` | 人物参考 | 点到的那个人的脸、头发、身形、衣着 |
| `environment` | 建筑和场景参考 | 建筑、家具、材质、光色，**不带里面的人** |
| `prop` | 道具参考 | 点到的那件东西 |
| `composition` | 构图参考 | 机位和大块的摆法 |
| `base` | 必须保留的母图 | 局部修改的底图，没点名的都不许变 |

例如拿第二幕的办公室做环境参考时，`ignore` 里写明「不要那两位坐着的人」，提示词会把这句话放在那张图的说明后面。

区域的三种写法（可以写成列表取并集）：

```yaml
region:
  - rect: [300, 200, 620, 520]                 # 左上含、右下不含
  - polygon: [[352, 12], [660, 12], [660, 228], [288, 278]]
  - mask: art-jobs/masks/n17-hand.png          # 和母图同尺寸的灰度图，白 = 可以改
```

### 状态

| 状态 | 意思 |
|---|---|
| 待生成 `pending` | 还没有候选图 |
| 待审阅 `review` | 有候选图，技术检查通过，等人看 |
| 待修改 `revise` | 看过，要改 |
| 已通过 `approved` | 这一版可以用，等采用 |
| 已采用 `adopted` | 已经进了 `images/` |
| 已淘汰 `rejected` | 不用这一版（技术检查没过的自动记成这个） |
| 阻塞 `blocked` | 现在不能画：缺人物设定、缺参考图、前置任务没通过，或清单里写了阻塞。`list` 会列出原因 |

## 提示词怎么拼

每张图的提示词固定七段：① 系列画风（`prompts/style.md`）② 这张图里的人物（只带点到的）③ 场景 ④ 每张参考图各继承什么、不要照搬什么 ⑤ 构图和手机横屏字幕安全区 ⑥ 禁止项（这张图的 + 每张都带的）⑦ 输出要求。

只送这一张图直接用得上的东西：整集旁白、别的镜头、没点名的原画都不送。参考图送出前缩到最长边 1280 像素（原文件不动），省输入用量。

提示词、参数、任何一张参考图有一样变了，任务的「指纹」就变，再跑会记成新版本；都没变就不会重复调用。

## 尺寸怎么处理

接口不支持 1672 × 941（边长要是 16 的倍数）。新画用 1792 × 1008（正好 16:9），拿到后等比缩放到刚好盖满 1672 × 941，再居中裁掉多出来的 1 个像素。不拉伸。接口原始返回和转换后的图都保存。

局部修改不缩放母图：只取出包含修改区域的一块（四周留上下文，够大就原尺寸送，太小才整数倍放大），画完缩回原大小，贴回原坐标。

## 局部修改和差分图

接口带蒙版时，会把送去的那一整块重新生成，蒙版外并不保证不变。所以**「区域外逐像素不变」由程序保证**：只把区域里的像素按软边贴回母图，软边只往区域里面收，区域外直接取母图的像素。贴完再实测一遍，区域外只要有一个像素不同，这一版就判不通过。

每个差分版本自动出：修改前原图、修改后候选图、区域蒙版、像素差异图、修改区域放大对照，以及实际变化范围、包围盒、区域外不同的像素数（必须是 0）。

不花钱的演示：`tools/art-pipeline --episode ep02-yogacara-world run act06-replay M-rain --mock tools/act06-red-umbrella/raw-4.png` 把 2026-12-29 红伞那次接口的真实返回图，用新模块重新贴了一遍。

## 钱和密钥

- 密钥只从环境变量 `LC_OPENAI_IMAGE_API_KEY` 读，没有就从 `~/luciacosmos/.env` 里只读这一个变量。不打印、不写进任何文件、不进仓库。不用别的密钥、别的账号、别的模型顶替。
- 授权写在 `art-jobs/budget.yaml`。`status: approved` 且写了 `approved_by` 才算数；还要没过期、幕和图号在范围里、模型和质量档是批的那个。
- 账本 `art-jobs/ledger.jsonl` 只追加。每次调用**先**记一行「要调了」，调完再记结果，所以重启程序额度不会清零；程序在调用中途断掉，下次会看到一笔没有结果的调用，自动停住。
- 调用前检查：总次数、这张图的次数、已花的钱加上这一次的预留额有没有超上限。
- 调用后按接口返回的实际用量估价（价目在配置里，2027-01-01 核对过官方价目页）。
- **任何失败都停住，不自动重试**：接口报错、超时、结果不明、没返回用量、单张超过上限。SDK 自带的自动重试也关掉了。人核对后用 `resolve` 解开。
- 接口返回的图是坏的（截断、打不开）：这次调用照样记账，坏文件另存为 `.raw.bad` 备查，不生成候选图，不自动重调。

**预算控制不等于账单。** 账本只知道本工具发出的调用，费用是按用量估的；单次调用最高会花多少事先无法精确知道，预留额只是保守估计。所以本地上限能挡住「多调」，但不能保证最终账单金额，真实数字以 OpenAI 后台为准。OpenAI 项目自己的每月硬上限是另一道闸。

## 审图页

`tools/art-pipeline review act03` 出一页静态网页（没有脚本），每张图有：对应旁白和镜号、任务说明、参考图、提示词链接；每个候选版本有大图、手机横屏字幕安全区预览、版本对比、技术检查结果、调用次数和估算费用；差分图另有修改前后、区域、像素差异图和放大对照。

加 `--publish` 会把整页拷到沙盒站（`~/luciacosmos/static/storybook/<集>/art-review/<幕>/review/`），供 Lucia 和 ChatGPT 集中看一批。沙盒站是公网能打开的。

## 采用

```bash
tools/art-pipeline mark act03 N15 v001 approved --by Lucia --note "她的原话"
tools/art-pipeline adopt act03 N15 v001 --approved-by Lucia
```

要先标成已通过才能采用；必须写明谁批准的；模拟图和没过技术检查的图不能采用。正式文件已经存在时拒绝覆盖；确实要替换，先得到明确批准再加 `--replace`，旧版会另存到 `images/replaced/`。

## 测试

```bash
~/luciacosmos/venv/bin/python -m pytest tools/art_pipeline/tests -q
```

30 个测试，全部不联网、不花钱（约一分半钟）。覆盖：模拟运行不发请求；没授权、授权只是拟议、过期、模型不对都拒绝；缺参考图挡住任务；模拟正常图、截断图、坏图；尺寸转换和原图保留；局部合成区域外逐像素不变（含用真原画测）；请求失败、结果不明、单张超价后停住；次数和预算上限；调用中途断掉后重启；重跑不重复提交；候选图不碰正式原画；审图页。

## 和旧脚本的关系

`tools/act06_red_umbrella.py` 原样保留，还能照原来的办法跑。这套工具沿用了它验证过的做法（取块、蒙版、软边贴回、每次调用记一行、从应用配置读密钥），并补了它的几处不足：

| 旧脚本 | 现在 |
|---|---|
| 次数写死在代码里（`APPROVED_CALLS`） | 授权写在 `budget.yaml`，有批准人、依据、期限、范围 |
| 单张超价只打印一句提醒，下一次照样能调 | 超价、失败、结果不明都会停住，要人解开 |
| 只按行数算次数，没有钱的上限 | 次数和钱两道上限，调用前预留、调用后按实记 |
| 调用发出后程序断掉，不留痕迹 | 先记账再调用，断掉后下次自动停住 |
| SDK 默认会自动重试 | 关掉自动重试 |
| 路径、区域、提示词都写死 | 任务清单 |
| 直接写进 `images/` 目录（另起文件名） | 只写候选目录，采用要单独的命令和批准人 |
| 区域外不变靠贴回保证，但没有实测过 | 每一版贴完都实测，区域外不同像素不是 0 就判不通过 |
| 没有技术检查 | 逐块校验 PNG、整幅解码、尺寸、透明、重复文件 |

## 以后可以加的

- Batch 接口（价钱减半，不赶时间的整批图）：账本和候选目录的结构已经能放下，差一个提交和取回的命令。
- 连续修改：官方接口可以用上一次请求的编号接着改，现在没用。
- 一次跑一整幕（现在一张一张跑，是有意的：第一轮每张都要人看）。

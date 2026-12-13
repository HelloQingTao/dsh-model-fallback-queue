# 更新日志

本项目更新日志按 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 组织，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [0.3.11] - 2026-12-13

### Fixed

- **Model catalog failed on dsh 0.3.0-rc.1** — dsh 0.3.0 moved the model catalog from the session namespace to the models namespace: `remote.session.modelCatalog()` was removed and replaced by `remote.models.catalog()` (see the host upgrade guide `docs/upgrade-guide/v0.2.3-alpha.3/models-remote`). The model picker kept calling the removed endpoint, so 「添加模型」 failed with 「模型目录加载失败：modelCatalog failed」. The picker now calls `remote.models.catalog()` and falls back to the old endpoint on hosts that still expose it; the returned `ModelCatalog` shape (`{ok, value:{groups}}`) is unchanged, so nothing downstream moved.
- **Version range blocked 0.3.x** — `engines.dsh` now declares only the lower bound (`>=0.2.0-rc.2`) instead of an upper bound at `<0.3.0`, and `0.3.0-rc.1` is listed in `dsh.compatibility.dshReleases`. The previous upper bound made the host refuse to load the plugin outright.
- **Usage badge stuck on "waiting for first request"** — hardened the stream handoff so the upstream substream is always driven to completion before `finish` is handed out. When an outer middleware stopped reading right after `finish`, the adapter's post-finish bookkeeping was cut off and the badge stayed on "waiting for first request".

### 修复

- **dsh 0.3.0-rc.1 下模型目录加载失败** — dsh 0.3.0 把模型目录从 session 命名空间迁到 models：`remote.session.modelCatalog()` 已被移除，官方升级指南要求改用 `remote.models.catalog()`（见宿主 `docs/upgrade-guide/v0.2.3-alpha.3/models-remote`）。模型选择器仍在调已删除的端点，点「添加模型」即报「模型目录加载失败：modelCatalog failed」。现在改为调 `remote.models.catalog()`，在仍提供旧端点的主机上自动回退；返回结构 `ModelCatalog`（`{ok, value:{groups}}`）与旧版一致，下游渲染层零改动。
- **版本范围卡住 0.3.x** — `engines.dsh` 改为只声明下界（`>=0.2.0-rc.2`），去掉 `<0.3.0` 上界；并在 `dsh.compatibility.dshReleases` 中登记 `0.3.0-rc.1`。旧上界会让宿主直接拒绝加载本插件。
- **用量徽标卡在「待首次请求」** — 加固了流的交接：一定先把上游子流驱到结束、再交出 `finish`。之前外层中间件拿到 `finish` 就停止读取时，适配器在 `finish` 之后的记账被截断，徽标就一直停在「待首次请求」。

## [0.3.10] - 2026-12-04

### Fixed

- **Crash with virtual/aggregate models** — sending a message with a virtual/aggregate-style model provided by some third-party provider plugins could crash the host process and force a restart.
- **Usage badge stuck on "waiting for first request"** — a successful request with a virtual/aggregate-style model sometimes left the badge showing "waiting for first request" instead of the actual provider used.

### 修复

- **虚拟/聚合模型导致崩溃** — 与部分第三方渠道插件同时使用时，选择其虚拟/聚合类模型发消息可能导致宿主进程崩溃、只能强制重启。
- **用量徽标卡在「待首次请求」** — 虚拟/聚合类模型请求成功后，徽标有时仍停在「待首次请求」，不显示实际所走渠道。

## [0.3.9] - 2026-12-01

### Added

- **Per-route reasoning effort** — each fallback route can now declare its own reasoning effort, picked when adding a model or changed later from the settings queue rows. The session chip panel shows a badge on every row: solid for an effort you picked, a dashed `Default · <id>` for an unconfigured route (the model's own default applies), and `No efforts` for models without reasoning support. Leaving it on "Default" keeps the previous behavior exactly.
- **Live effort list** — the effort dropdown fetches the target model's current options every time it opens, so newly added or renamed efforts appear immediately.

### Fixed

- **Picked effort lost on switch** — an effort chosen for a fallback route was dropped when the queue switched to it, so that route always ran on the model's default.
- **Previous model's effort carried over** — switching used to send the previous model's effort, which the target could reject outright, making a working model look skipped.

### Improved

- **Effort dropdown** — follows the current theme in both light and dark mode, supports arrow keys, Home/End and Esc, and returns focus to the button after picking.
- **Unsupported effort no longer fails a route** — if the target model does not offer the configured effort, the request is retried without it instead of failing, and later attempts go straight to the default.

### 新增

- **每条路由独立推理档位** — 后备队列的每一条都可以单独设置推理档位：添加模型时可选，设置页队列行随时可改。会话芯片面板每一行都显示档位——自己选的显示为实心徽标；没配置的显示虚线「Default · <id>」（切过去时用模型自己的默认档）；不支持推理的模型显示「No efforts」。留在「Default」则行为与改动前完全一致。
- **档位列表实时** — 每次打开档位下拉都会重新获取目标模型当前支持的档位，新增或改名的档位立刻可见。

### 修复

- **切换时档位被丢弃** — 为某条后备路由选的档位在切过去时被丢掉，该路由总是走模型默认档。
- **沿用上一模型的档位** — 换路时会发出上一台模型的档位，目标模型可能直接拒绝，看起来像「好好的模型被跳过」。

### 优化

- **档位下拉** — 深浅主题下都跟随当前主题；支持方向键、Home/End 与 Esc，选完自动回到按钮。
- **配了不支持的档位不再白失败一次** — 目标模型不提供该档位时自动去掉档位重发，之后直接走默认档。

## [0.3.8] - 2026-11-25

### Added

- **Route silence timeout settings** — new options in Settings let you choose how long a model may stay silent before the queue switches to the next one; set to 0 to turn it off.

### Fixed

- **Stuck after failover** — when a model accepted the request but never returned any output, the conversation could spin forever; it now ends the turn or switches instead of hanging.
- **Chip popover clipped** — in narrow windows the model chip popover could be cut off; it now stays fully visible.

### Improved

- **Chip popover look** — frosted-glass surface that follows the current theme, more compact layout, and it expands on hover and collapses when you move away.

### 新增

- **路由静默超时设置** — 设置页新增两个选项，可自定义模型静默多久后自动换路；设为 0 即关闭。

### 修复

- **切换后卡死** — 当模型已接受请求却迟迟不返回内容时，对话可能一直转圈；现在会自动结束本轮或换路，不再卡住。
- **芯片弹层被裁剪** — 窄窗口下模型芯片弹层会被裁掉，现在能完整显示。

### 优化

- **芯片弹层外观** — 磨砂玻璃质感、跟随当前主题，布局更紧凑，悬停自动展开、移开自动收起。

## [0.3.7] - 2026-11-12

### Fixes

- **Fallback switchover** — When failover kicks in and a fallback model takes over, the turn used to occasionally abort with an error; switching is now smooth and no longer interrupts the conversation.
- **Cross-provider history** — After switching between different providers or models, the conversation history was occasionally rejected by the fallback model as incompatible; it is now adapted automatically and the conversation continues normally.

### 修复

- **故障转移切换** — 开启「模型故障转移」后，主模型临时失败、自动切换到备用模型的那一刻，偶尔会整轮对话报错中断；现在切换更顺滑，不再中断。
- **跨厂商历史兼容** — 在不同厂商或模型之间切换后，之前的对话历史偶尔会被备用模型判为格式不兼容而拒收；现在会自动做兼容处理，对话正常继续。

## [0.3.6] — 会话各看各的：显示隔离 + 「当前」跟随真实作答 + 恢复策略

### 修复

**① 新会话不再继承其他会话的故障转移状态**

之前会话 A 故障切到 P3 后，新开会话的芯片会误显示 P3 而非 P1。现在芯片、
面板事实行、切换记录都只反映当前会话；实际路由本就按会话隔离，新会话
始终从首选模型起跑。本次修复让显示与行为一致。

**② 「当前」标记统一指向真正作答的模型**

故障转移时，芯片标签、面板高亮与行标记一律跟随实际完成回复的路由，
并注明本轮跳过了几条队列路由，不再出现「回复来自 P6、面板却标当前 P1」
的自相矛盾。

**③ 恢复策略按会话锚点起跑**

粘滞模式每轮从「上一轮真正作答成功的那条路由」起跑（按会话隔离），
不再每条消息都重撞首选模型；探测模式在首选模型恢复后自动回试；
手动模式永不自动回切。

**④ 全部路由熔断时不再反复撞链**

所有路由都在冷却时，每条消息只按「最早可能恢复」的一条发出，
不再把整条链重打一遍——冷却倒计时不会被无意义重试反复刷新。


## [0.3.5] — 探测不该冒充模型坏了：探测体可配 + 形状被拒的归类 + 真实请求验证

### 修复

**① 探测体的形状问题冒充满模型的问题（用户真机现象的直接成因）**

探测一直发的是 `maxTokens: 1`，注释里写的是"省到极致"。但一部分网关/推理模型
对 1-token 请求直接 400（`max_tokens must be >= N`、`reasoning budget exceeds
max_tokens`）——于是一条**完全能正常对话**的模型（典型：本地 780k 长上下文网关）
在面板上长期挂着"探测失败/探测被拒"，用户以为模型不可用。

- 新增设置 `pingMaxTokens`，默认 **8**（多花 7 个 token，约 ¥0.00001/次），设置页可改（1–512）。
- 探测/验证共用同一个请求构造函数，区别只在 maxTokens 与超时。

**② 「形状被拒」的判定太窄，4xx 大半落进"真实故障"**

旧规则只认 `INVALID_REQUEST` / `BAD_REQUEST` / `INVALID_ARGS` / 400 / 422。
现在：除 鉴权(401/403) / 额度(402) / 模型不存在(404) / 限流(429) 之外的 4xx，
一律归 `PROBE_UNSUPPORTED`（灰色「未测」，不冒充黄色风险）——
因为探测体是**刻意精简**的请求，被拒的往往是形状而不是模型。

**③ 新增「用真实请求验证」（每条队列行一个按钮）**

探测体再怎么调，仍然是"一条刻意精简的请求"。网关按形状挑剔时，只有发一条
**和真实对话同形的请求**才算证据：

- `mode: 'real'`：普通问话 + `maxTokens: 32` + 30s 超时（探测是 15s）
- 回执带 `code / latencyMs / usage / sample`，设置页显示「✓ P2 真实请求通过 · 820ms · 输出 9 token」
- **real 模式不做"形状被拒"豁免**：真实请求被 400 就是 400，不洗成「未测」
- 只手动触发，不参与周期扫描（它真的花 token）

### 验证

- 源码断言扩到 **159 项**，执行验证 **56 项**，全绿（`npm test`）
- 新增假上游 `tiny`（要求 `max_tokens >= 8` 才放行），直接复现用户的网关
- **反向对照**两处，确认断言抓得住：
  - 默认值改回 1 → `✗ 默认探测体 maxTokens=8`、`✗ 挑剔网关下的模型能被判活`
  - 去掉 real 模式守卫 → `✗ real 模式不会被"形状被拒"豁免`

## [0.3.4] — 崩溃防护：异常不许逃到宿主

### 修复

插件跑在宿主进程里，所以「一个没人接的 promise」或「一个同步监听器直接抛」
不是局部故障，是**整个 DSH 退出**。这条链上有三处漏洞，全部收口：

**① 路由预检的 promise 没人接（最严重）**

```js
ctx.on('llm/adapters-updated', () => runPreflight('adapters-updated')); // 无 await / 无 catch
setTimeout(() => runPreflight('boot'), 3000);
```

`runPreflight` 只对 `llm.listProviders()` 做了 try/catch，之后的 health 表读写、
`sessionModelFor` 一旦抛错就变成未捕获 rejection。Node 24（Electron 44 自带）默认
`--unhandled-rejections=throw`——宿主进程直接退出，用户看到的是「DSH 突然没了」。
两个调用点统一改走 `preflightSafe()`，只记 warn。

**② 同步监听器没有兜底**

`session/event`、`session/disposed` 的 `throw` 会穿过宿主的事件派发链。包一层
`safeListener()`：异常只记 warn，不回头炸 emit。

**③ 半开扫描把 promise 丢了**

```js
if (stale.length) void probeRoute(stale[0].route);
```

`probeRoute` 只有 `finally`、没有 `catch`，`probeOne` 的异常会 rethrow —— `void` 一丢
就是上面同一种未捕获 rejection。现在显式 `.catch()`，并给 `probeTimer` 补 `unref()`。

### 测试

`scripts/verify-execution.mjs` 新增 6 项断言，其中两项是**真喂畸形数据**（`data`/`id`
的 getter 抛出）而不是读源码。做了反向对照：摘掉 `safeListener` 包层后，
`✗ session/event 监听器异常不穿透到宿主 — boom-data` 立刻变红。

总计 44/44 通过。

## [0.3.3] — 探测失败必须说清「为什么失败」

### 修复

**① 面板把六种不同的失败折叠成同一个词「探测失败」**

用户看到的是一排同名失败：`P2 探测失败`、`P4 探测失败`、`P5 探测失败`、`P7 探测失败`。
真实原因各不相同——qodercn 两个模型是账号限流（免费额度耗尽，00:00 重置）、
our-free-model 是上游 `Free usage limit reached`、ZJU 网关那条连不上。
面板只给一个「探测失败」，错误码还藏在悬浮提示的尾巴里，于是最合理的猜测只剩
「模型是不是没了」——这是最伤的一种猜错。

现在 `healthOf()` 按 `probeError.code/message` 归因，主标签直接写原因：

| 真实原因 | 主标签 |
|---|---|
| 账号额度耗尽（channel-pack `QUOTA_EXCEEDED`） | 额度用尽 · **1h36m后恢复** |
| 上游免费池超额（`Free usage limit reached`） | 免费额度用尽 |
| 429 / 限流 / 排队 | 被限流 |
| `ECONNREFUSED` / 网关不可达 | 连不上 |
| 探测超时 / abort | 探测超时 |
| 密钥失效 / 401 / 403 | 鉴权失败 |
| 其他 | 探测失败（原样保留） |

**② 解锁时刻落地成倒计时**

channel-pack 的原话里带着重置时间（`…最近一个将于 2026/10/30 00:00:00 解锁`）。
宿主 `stampFailure()` 现在解析它并写入 `probeResetAt`，快照下发；客户端据此在右耳
显示「1h36m后恢复」，不用让用户守到零点才发现已经好了。探测成功后该标记清除。
解析不出时间就留 `null`，绝不猜一个时长。

### 验证

`npm test` 全通过：颜色/归因断言 **159/159**、执行链路断言 **38/38**。

## [0.3.2] — 合并 PR #2 的收口：默认值口径统一 + 熔断只认真实请求

本版本合入 [#2](https://github.com/HelloQingTao/dsh-model-fallback-queue/pull/2)（厂商勾选批量入队 / 大保底置顶 / 免费付费标记 / 快速 ping 探测），
并在合并时修掉四处**与 PR 描述不一致**或**会动用户数据**的问题。

### 新增（来自 PR #2）

- **厂商勾选批量入队**：模型选择器按厂商分组、复选框批量加入队列（先厂商、后组内序），已入队条目整行置灰防重复。
- **大保底置顶（📌）**：标记的模型在**候选序**里恒排最后，永远最后兜底；不动物理下标，其余行的相对顺序不变（P1 槽 `-1` 不受影响）。
- **免费/付费标记**：手动标注 `free`/`paid`，芯片与设置页同步显示（中性文字标签，不占颜色通道），纯展示、不参与排序。
- **快速 ping 探测**：一键探测全队列可用性 + 可选周期探测；探测逐 chunk 判终态（`llm.stream` 从不抛错，失败是终态 `finish` chunk），不会把死路由刷绿；探测失败只记证据、不动熔断器。
- **队列状态文件升级 v1 → v2**：新增 `pinned`/`paid`/`tier` 字段，读到旧文件自动补默认并写回一次（幂等）。
- **换路由时剥离 `reasoningEffort`**（0.3.1 已述，本版一并收口）：配套新增 `capability` 失败分类——能力不匹配不熔断，但允许换路由救这一轮。

### 修复

**① 周期探测的默认值与迁移逻辑（与 PR 正文/规格/README 全部相反）**

PR 描述写的是「周期探测默认关闭、默认跳过付费模型」，实际代码是「默认 60 秒一轮 + 默认全探（含付费）」，
并且带一次性迁移 `migratePingDefaults()`，会把**用户显式写的 `pingIntervalMs: 0` 强制改成 60000**——
等于替用户打开一个会持续消耗配额的开关。现已统一为：

- `pingIntervalMs` 默认 `0`（关闭），要前瞻健康视图就在设置页填 `60000`；
- `pingSkipPaid` 默认 `true`（跳过付费条目）；
- **删除强制翻转存量设置的迁移**：`pingDefaultsMigrated` / `pingSkipPaidMigrated` 两个内部闸门一并移除，存量用户的设置保持原样。

**② 探测成功会复活已熔断的路由（熔断只认真实请求）**

探测是一条刻意精简的异形请求（`maxTokens` 默认 8）：厂商可能不计费、不校验余额。它成功不代表真实请求能成。
原先探测成功直接调 `recordSuccess` → 无条件 `state = closed`，实测后果：

- 已熔断（`open`）的路由被一次 ping 洗回闭合 → 冷却期形同虚设；
- `failures` 被清零 → 连续失败永远攒不到阈值 → **熔断永远不触发**，插件的核心功能（自动故障转移）被削弱；
- `lastCode`/`lastMessage` 被抹掉 → 排障证据丢失。

现在探测成功只写健康证据（`lastProbeAt`/`probeOk`/`probeLatencyMs`/`lastOkAt`），
**只有「半开」态才推进回闭合**（半开的定义就是"等一条成功证据"，半开扫描 timer 靠它救活路由，这条能力保留）；
`open` 不动（冷却期保留），`closed` 不清 `failures`（探测不是真实请求，无权重置熔断计数）。
面板上"刚探测成功却还是红色熔断"的困惑，悬浮提示里补了一句说明。

区分标准按**请求形状**而不是按"是不是探测动作"：

| 模式 | 请求 | 成功时如何记账 |
|---|---|---|
| `ping`（微型探测，周期扫描/半开扫描用） | 刻意精简的异形请求 | 只写证据；最多把「半开」推进回闭合 |
| `real`（用真实请求验证，手动点「验证」） | 和真实对话同形的常规请求 | 与真实请求成功同等对待，允许复位熔断 |

这样"只有真实形状的请求才算数"这条原则在代码里是显式的，而不是靠"探测都别动熔断"一刀切。

**③ `npm test` 是红的，而且关键断言被静默跳过**

`scripts/verify-execution.mjs` 的假 ctx 缺 `ctx.reflect.provide` → cordis `Service` 基类构造抛错 →
`ctx.__service` 恒为 `undefined` → 依赖它的断言（正是「必修 1 / 必修 2 的运行时验证」）被 `if (svc)` 整块跳过，
脚本却只报「7/9 项通过」，看上去有绿灯。补上这一行后，执行验证的断言**一条不落地全跑**：
合并后共 **168 项源码断言 + 126 项队列顺序断言 + 62 项执行断言**，全绿。

**④ 测试脚本会覆盖用户真实的队列文件**

`verify-execution.mjs` 会调 `setQueue` → 插件把队列写到 `$DSH_HOME/fallback-queue-state.json`，
而 `dsh-home-paths` 默认把 `DSH_HOME` 解析成真实的 `~/.dsh` → **跑一次测试就覆盖一次用户自己的后备队列**（无备份、无法从磁盘恢复）。
现在脚本启动时把 `DSH_HOME` 指向一次性临时目录，测试只脏临时目录。

### 其他

- `package.json` 的 `files` 补上 `docs/feature-spec.md`（此前 PR 正文引用的规格文档不会进 npm 包）。
- 移除 `.gitignore` 里与插件无关的 `.agent-teams/`（贡献者的 agent 状态），改为忽略本地安装留下的 `pnpm-lock.yaml`。
- 下列 `0.2.10 / 0.2.11 / 0.2.12` 是 PR #2 合并前的**迭代记录，从未发布过**（npm 上的最新正式版是 0.2.6），
  其中 0.2.10 描述的 `lastVerify` 验证回执已被后续「面板只给事实」的改动作废——保留仅为记录，不代表任何已发布版本。


## [0.3.1] — 换路由时剥离推理档位（修 `UNSUPPORTED_REASONING_EFFORT`）

### 修复

**① 切换到不认推理档位的模型 → 请求 100% 失败（本轮核心）**

会话模型（支持 `balanced`）经队列切到另一个 provider 时，插件用 `{ ...cfg, provider, model }`
原样透传了 `cfg.reasoningEffort`。宿主的 `LlmService.resolveCallWithInfo` 会在**发请求之前**
拿它校验目标模型的能力清单，不匹配就本地抛错：

```
provider "qodercn" model "qfmodel" does not support reasoning effort "balanced"
UNSUPPORTED_REASONING_EFFORT
```

这是 0 毫秒的本地拒绝，一条网络请求都没发出去。后果是最难查的一类状态：

- **探测**（`llm.stream` 不带档位）判它健康 → 面板刷绿；
- **真实请求**（带档位）永远失败 → 用户看到的是"切过去了但用不了"；
- 失败还被记成路由的锅（`UNKNOWN` → 累计熔断）。

修法有两层：

- **覆盖路由时剥掉 `reasoningEffort`**（`withRouteOverride`）。语义与宿主自己的
  `dsh-tool-subagent` 一致（`requestedAgentOptions` / `preflightChildLlmRoute`：
  路由变了就不继承父级档位，让目标模型用自己的默认档）。路由没变（P1 放行）时
  原样保留，不动用户的选择。
- **新增 `capability` 失败分类**：`UNSUPPORTED_REASONING_EFFORT` /
  `INVALID_MODEL_REASONING` 不再当作路由故障——不熔断（模型本身没坏），
  但**允许切换**并显式跳过失败位置一次（换一条路由能救这一轮请求）。
  适配层把同一件事降级成 `PI_AI_ERROR`/`UNKNOWN` 时，靠报文措辞也能认出来。

界面同步：错误码表新增「该模型不支持当前的推理档位（切换路由时会自动剥离）」中英文案。

### 验证

- 新增 `scripts/verify-execution.mjs` 场景 F/G：真跑 `agent/request` 与
  `agent/request-error` 两个瀑布，断言「档位被剥离 / 原对象未被改 / P1 放行时保留档位 /
  不熔断但切换」。
- 反向对照：还原 `withRouteOverride` → 剥档位断言变红；删掉 capability 分类 →
  分类与切换断言双双变红（证明断言有区分力，不是摆设）。
- `137 源码断言 + 126 队列顺序断言 + 31 执行断言` 全绿。

## [0.3.0] — 厂商勾选 / 大保底 / 免费付费 / 快速探测（含维护者评审修复）

维护者 [@HelloQingTao](https://github.com/HelloQingTao) 在 PR #2 上做了一轮真机评审
（web profile + playwright），指出 2 个必修 + 4 个建议。本版本全部收口。

### 修复（必修）

**① 「探测全部」从来没真正跑过 —— RPC 参数声明与调用不一致**

`client.js` 把 `pingAll` 声明成要 1 个 `opts` 参数，但三个调用点（设置页、芯片面板、
`rpcFace`）全都不传参；而 host 端 `async pingAll()` 本来就不收参。网关按声明校验实参个数，
于是**每一次点击都被拒绝**：

```
client api: dsh-model-fallback-queue/pingAll expected 1 argument(s), got 0
```

更糟的是失败只进 `console.warn`，界面毫无动静 —— 用户会以为「探测完成、一切正常」，
而实际上一条都没探。修法：声明改成 `parameters: []` 与实现对齐，**并且把失败摆到界面上**
（设置页顶部错误条 / 芯片面板 flash 条），附带可读原因（探测忙 / 宿主无 llm / 服务未挂载）。

**② 配置里预置的周期探测间隔永远不生效**

`schedulePing()` 在 `apply` 前半区执行，早于 `loadSettings()`（后者在异步 IIFE 里）。
那一刻 `config.pingIntervalMs` 还是 Config 默认值；而 `settings/document-updated` 只在
UI 保存时触发。于是「配置文件写着 `pingIntervalMs: 60000`、从没在界面上保存过、然后重启」
这条路径永远排不上周期探测（维护者实测 70 秒无任何探测）。`migratePingDefaults()` 只在
首次迁移时调 `schedulePing`，已迁移用户直接 return，兜不住。现在 `loadSettings` +
`loadQueue` + 迁移全部完成后**无条件再排一次**。

### 改进（维护者建议）

- **探测进度是真的 n/N**：旧实现只有 `probingAll` 布尔，前端文案「探测中… 0/N」里的
  n 硬编码为 0（宣称的进度从未实现）。现在 host 端按「本轮真正要探的条数」记账
  `{done,total}`，每探完一条推进一次快照，跳过付费时 total 不含被跳过项；结束即清空。
- **免费/付费按钮的 title 改成「点击后会发生什么」**：旧实现拿当前态取键，导致
  free 行显示「标为免费」（点下去却变付费）、unknown 行显示「清除标记」（点下去其实是标免费）——
  恰好全反。现在统一为「点击后：标为免费 / 标为付费 / 清除标记」。
- **补单元测试**：PR 描述曾宣称「pinned 已实测」，但仓库里既无 test script 也无测试文件。
  新增 `scripts/test-queue-order.mjs`，把 `nextPositions` / `reorderPinnedLast` 的真实源码
  截出来直接执行，覆盖大保底恒最后、多个 pinned 顺延、全 pinned 退化、空队列、单条队列，
  以及两条跨模式不变量（pinned 全在非 pinned 之后、候选恰好覆盖整圈且无重复）。
- **补执行验证**：新增 `scripts/verify-execution.mjs`，用真实 `index.js` + 假宿主真的跑
  `apply()` 和 `pingAll()`。这一层专门用来抓「源码看起来完全正常、运行时却静默失效」的 bug
  （上面两条必修都不会让源码断言失败）。已做双向反向对照：把任一修复还原，对应断言必失败。
- **版本与脚本**：`package.json` 从 `0.2.5`（PR 基线）升到 `0.3.0`，与 CHANGELOG 计划版本一致；
  新增 `npm test`（源码断言 + 纯函数单测 + 执行验证）与 `npm run prepare:test`。

### 验证

```bash
npm test        # 137 源码断言 + 126 队列顺序断言 + 21 执行验证，全绿
node --check index.js && node --check client.js && node --check state.js
```

---

## [0.2.12]（未发布 · PR #2 迭代记录）— 面板只说话不解释：切换真的生效没有，看真实请求

### 修复

**① 自相矛盾的「P1 验证失败 · NO_SESSION_MODEL」**

上一版手动切换后会立刻发一条 `maxTokens=1` 的探测来「验证」。切回 P1 时拿不到会话模型，于是写出一条红色回执：`✕ P1 · 验证失败 · NO_SESSION_MODEL（尚未获得会话模型，无法验证 P1）`——而同一屏里 P1 那行写着「正常」，图例还占一行。用户在截图里同时看到三种互相矛盾的结论。

根因是把「切换」和「这条模型能不能回话」混成了一件事。切换只决定**下一个请求用哪条**，它本身不产生任何可用性证据。现在：
- 切换只记一个等待位（`pendingConfirm`），不探测、不写回执、不下结论；
- 面板顶部那一行改说**事实**：`上一轮：P3 · 成功 · 12s前` / `上一轮：P3 · 失败 · QUOTA` / `上一轮：还没发过消息` / `已切到 P3，下一条消息会用它`；
- 真实请求的证据由 `agent/request` 记录、`agent/request-error` 改判失败、`agent/assistant-stream (committed)` 改判成功——这是「切换生效没有」唯一可信的答案。

**② 面板去掉三行噪音**

- 删掉颜色图例行（`●绿 可用 · ●黄 风险 …`）：颜色语义已经写在每行的状态词里，图例只是占高度。
- 删掉验证横幅、删掉「本轮还没有宿主确认」占位行。
- 队列行健康徽章从 6 个字的「未验证」改成 2 个字的「未测」；没有 P1 视图时不再回退成灰字「正常」（那是在替一条从未验证过的路由打包票）。

**③ 周期探测「默认跳过付费」= 全付费队列永远没有前瞻数据**

用户的后备队列整条都是付费模型，而旧默认 `pingSkipPaid: true` 让周期探测把它们全跳过——面板上一片「未验证」，所谓「提前检测」根本不存在。
- 默认改为 `pingSkipPaid: false`（全探），并加一次性迁移 `pingSkipPaidMigrated`，把存量的 `true` 翻一次；之后用户自己关回去就永久尊重。
- 探测体去掉扩展字段 `name`（`{role:'user',content:'ping'}`），部分厂商会因扩展字段直接 400。
- ⚠️ 勘误（见 0.3.2）：本条描述的「默认改为全探 + 一次性迁移 `pingSkipPaidMigrated`」已**全部撤回**——
  现行默认是「周期探测关闭 + 默认跳过付费」，且不再有任何强制翻转存量设置的迁移。
- 探测被厂商以 400/参数错误拒绝时记 `PROBE_UNSUPPORTED`，UI 显示灰色「未测」并注明「该厂商拒绝了探测请求，不代表模型不可用」——不再画成黄色风险。

**④ 设置页**

- 移除重复的验证回执行（结论统一在面板顶部那一行给）。
- 「周期探测会向模型发送真实请求」的说明改成与默认值一致的措辞（默认全探）。

### 验证

- `node scripts/verify-health-colors.mjs`：105 项断言全过，其中 `requestLineText` 的 6 个状态与 `healthOf` 的 15 个状态是真跑代码，不是正则匹配。

## [0.2.11]（未发布 · PR #2 迭代记录）— 面板回归克制 · 探测不再自己熔断路由

### 修复

**① 面板被文案撑爆**

- 队列行/设置页的健康徽章以前把整段解释画在主标签上（`未验证 · 还没有探测或真实请求的结果，不能假定它可用`），一行被撑成一句话。现在主标签只有状态词（`可用` / `未验证` / `探测失败` / `熔断`）加一个很短的"多久以前"（`12s前`），完整证据（延迟、失败码、原因）全部进悬浮提示。
- 芯片面板里「本轮还没有宿主确认（发一条消息后…）」这一行删掉：没有实证就**什么都不画**，不再白占一行。
- 面板图例压缩成一行：`●绿 可用 · ●黄 风险 · ●红 熔断 · ●灰 未验证`。
- 设置页页脚还留着旧的熔断三态图例（`🟢 正常 · 🟡 半开探测恢复中 · ⚪ 未启用`），与新颜色语义打架——已换成健康语义。

**② 周期探测会把路由自己"熔断"（严重）**

- 探测请求是一条 `maxTokens=1` 的异形请求，某些厂商会以 400/429/超时拒绝它。旧实现让探测失败走 `recordFailure`，而默认开启的 60s 周期探测**两轮就能把每条路由打进熔断**——监控把自己监控死，用户看到的是"一片红、切过去也没用、显示和实际对不上"。
- 现在探测失败**只记证据，不动熔断器**：`lastProbeAt / probeOk / probeLatencyMs / probeError` 照常下发，真实请求仍然负责记账。探测成功依旧 `recordSuccess`（能把熔断的路由恢复回来）。

**③ 设置页细节**

- 「周期健康探测」这一节的标题原来复用了按钮文案「探测全部」，页面上出现两个同名条目；已改为独立标题。
- 探测间隔输入框以前**每敲一个字符就写一次配置**，服务端回写把输入顶回旧值，等于输不进去。现在用本地草稿，失焦/回车才提交一次。
- 队列行里价格标签和轮转按钮都写着同一句 付费/免费，去掉重复的那个。

### 验证

- 离线渲染脚本把设置页在 Node 里渲染成文本树逐项断言（无长句、状态词正确、节标题唯一、三行队列齐全）。
- `node scripts/verify-health-colors.mjs`：80 项断言全过。

## [0.2.10]（未发布 · PR #2 迭代记录）— 切换可验证 · 设置页不再静默失败

### 修复

**① 切换模型「无法确认是否真的切成功」**

- 旧实现 `manualFailback` 改完游标就返回 `{ok:true}`，验证靠 `void` 丢出去的探测；而探测在锁被占用时**静默 return**。于是切到一条死模型，UI 照样打勾。
- 现在切换会写入验证回执 `lastVerify: {state:'pending'|'ok'|'fail', latencyMs, code, message, source}`，并**等锁**真去探一次（超时给 `BUSY` 而不是空白）。芯片面板与设置页都显示一行结论：`⏳ 验证中…` / `✓ 验证通过 · 820ms 内回话` / `✕ 验证失败 · QUOTA（额度不足）`。
- 真实请求失败会推翻探测的"通过"结论（`source:'request'`），已验证的路由不会挂着假结论。
- 新增「宿主确认」回执：宿主把实际路由回写进会话时记录 `hostConfirmed`，面板显示「宿主确认本轮实际使用：provider/model」——这是不依赖插件自记账的独立证据。

**② 手动意图残留**

- 手动切到的那条路由失败后 `manualIndex` 不清除，新会话（或游标被清空后）会继续回落到这条已判死的路由。现在失败即清除。

**③ 设置页问题**

- settings 命名空间还没有文档时 `getSettings()` 返回 null，旧代码不更新配置 → 页面**永久卡在「加载中」**。现在退回默认值渲染，并在顶部说明原因。
- `updateSettings` / `setQueue` 的失败被吞进 `console.warn`，开关和队列改动失败时页面静默回滚，表现就是"点了没用"。现在返回值带回 `{ok,error}`，设置页顶部显示失败原因。
- 设置页的「切换」按钮同样接入验证回执，切完有结论。
- 验证回执处于 pending 时前端加快轮询（1s），结论不再拖到下一个 5s 周期。

## [0.2.6] - 2026-10-24

### 性能优化

- 移除状态点常驻呼吸动画，降低 GPU 占用；圆点改为常亮静止，颜色语义不变。

### 交互

- 图标悬停时显示状态色光环。

[0.2.6]: https://github.com/HelloQingTao/dsh-model-fallback-queue/compare/v0.2.5...v0.2.6

## [0.3.0 功能详录] — 四大功能的完整说明

### 新增

**① 厂商勾选批量添加（F1）**

- 模型选择器按厂商分组（分组取自 DSH 内置模型目录的 `group.id`），每组内为复选框列表，可跨厂商一次勾选多个模型。
- 底部「添加 N 个到队列」批量入队，追加顺序＝**先厂商、后组内展示序**。
- 已在队列中的行整行置灰并被跳过，天然防重复。
- 原有「单击一行立即添加」保留为兼容退化路径。

**② 大保底置顶（F2）**

- 队列每行新增 📌 按钮，可标记 / 取消「大保底」。
- 被标记的行在故障转移候选序中**恒排最后**（最后兜底），不受其余行 ↑/↓ 调整的影响。
- P1 槽（当前会话模型）不受影响，也不允许被标记为大保底。
- 允许多个大保底，彼此按物理序顺延；全部标记时安全退化为原顺序。

**③ 免费 / 付费标记（F3）**

- 行内按钮轮转：未标注 → 免费 → 付费 → 未标注。
- 标签为**中性文字**（v0.2.9 起不再着色，颜色通道专供健康状态）；芯片面板同步显示。
- 纯展示辅助：**不参与排序，也不做自动判定**（没有可靠数据源，插件不猜）。
- 唯一的行为用途：周期健康探测默认跳过标记为「付费」的条目（见 F4，可关闭）。

**④ 快速探测 ping（F4）**

- 设置页队列按钮旁与芯片面板新增「探测全部」：串行探测队列中每个模型的可用性，结束提示「可用 N / 不可用 M」。
- 新增周期健康探测配置：
  - `周期探测间隔`（`pingIntervalMs`，毫秒，`0` = 关闭，**v0.2.9 起默认 60000 = 每 60 秒确认一次**）；
  - `周期探测跳过付费模型`（`pingSkipPaid`，**默认开启**，省配额）。

**⑤ 面板直接点选切换**

- 芯片面板里的 P1 行与队列行改为可点击：点任意一行，立即把生效路由切到该模型（`manualFailback`），不必等它故障。
- 已生效的普通队列行不响应点击（避免无意义的空切换）；关闭插件时整面板不响应。
- P1 行在「已在 P1」时点击，会打开宿主内置的模型选择器——因为 p1Follow 下 P1 就是当前会话模型，**它能是谁只有宿主知道**，插件不代管。
- 键盘可达：行获得焦点后按 Enter / 空格同样可切换。
- 增强可访问性：行带 `role="button"`，鼠标悬停显示「点击切换到 Px」。
- 切换后**显式反馈**：面板顶部出现一条提示条 —— 成功 `✓ 已切换到 P2`，失败 `✕ 切换失败：P2 当前不可用`，2.6 秒后自动收起。旧实现里 `manualFailback` 失败返回 null 会被静默吞掉，点完完全看不出结果。
- 设置页队列每行也新增「切换」按钮，与面板点选等价（原先设置页只能排序，点行没有反应）。

### 修复（v0.2.8）

- **手动切换只改显示、不改路由（严重）**：`manualFailback` 会清空所有会话游标，而 `cursorFor()` 对「没有记录的会话」一律回落 P1 槽。于是「切到 P4」之后，下一条 `agent/request` 的 `resolveIndex()` 仍然返回 -1（P1），请求实际还是发给 P1——切换从未真正生效。现在手动目标记入 `runtime.manualIndex`：该会话没有游标记录时优先跟随它，用户重新手选会话模型（`retryFromP1`）时清除该意图。
- **切换后芯片仍写 P1、目标行不高亮**：清空 `sessionInFlight` 后快照里的映射为空，客户端读到「本会话无条目」就按 -1（P1）显示。快照新增 `manualIndex`，客户端在该会话尚无请求记录时用它作为生效路由。

### 修复（v0.2.9）

- **颜色语义分裂（严重）**：界面上有两套互不相干的颜色，而且都不是健康状态——队列行/面板行的琥珀色表示「付费」，芯片与呼吸点表示「你在不在 P1」（`tone = p1Active ? 'ok' : 'warn'`）。于是「切到 P3」必然变黄，用户把黄读成「P3 有问题」，而 P3 的健康实际上一个像素都没被显示。现在**颜色只表示一件事：健康**——绿＝刚确认可用、黄＝风险/待确认、红＝熔断/配置失效、灰＝未验证。
- **免费/付费不再占用颜色**：改为中性文字标签（`免费` / `付费`），与健康色彻底解耦。
- **健康有了前瞻性**：新增健康证据时间戳并随快照下发——`lastOkAt`（最近一次确认能回话，真实请求成功或探测成功都算）、`lastProbeAt` / `probeLatencyMs` / `probeOk`（最近一次探测的时刻、耗时、结果）。行尾显示「可用 · 探测820ms · 12s前」，超过证据有效期自动降级为灰色「证据过期」，不再拿「上次熔断是三小时前」冒充「现在健康」。
- **默认开启周期探测**：`pingIntervalMs` 默认从 `0`（关闭）改为 `60000`。只改默认值不够——settings 文档会把 schema 默认值一并落盘，存量用户文档里已经写着 `0`。因此增加一次性迁移（`pingDefaultsMigrated` 标记）：升级时若间隔不是正数则升到 60s 并记录标记，此后用户改回 `0` 永久尊重。
- **手动切换后立刻探测目标路由**：切过去马上拿一次新鲜证据，不必等下一个 60s 周期才从灰色变绿。
- 面板新增颜色图例；「未验证」的付费条目会解释原因（周期探测跳过付费，可点「探测全部」随时测一次）。
- 回归脚本：`node scripts/verify-health-colors.mjs`（63 项断言，含 `healthOf()` 的状态矩阵直接执行）。

### 变更

- 队列 state schema 由 v1 升级到 v2：条目新增 `pinned`（布尔，v2 中恒存在）、`paid`（`'free' | 'paid' | 'unknown'`）与可选 `tier`。文件位置不变，仍为 `$DSH_HOME/fallback-queue-state.json`。
- 新增两个配置项 `pingIntervalMs`、`pingSkipPaid`（均为 volatile，不进 settings 持久化快照）。原有 7 个配置键（`enabled` / `p1Follow` / `immediateCodes` / `failureThreshold` / `cooldownMs` / `failbackMode` / `failbackDelayMs`）保持不变。

### 兼容性

- **老 state 自动迁移**：读到 v1（或无 `version` 字段但可解析为 `{queue:[…]}`）时，为每条补 `pinned:false`、`paid:'unknown'` 后一次性写回 v2，**幂等、零手动**；用户已有队列顺序不受影响。
- `[]`（显式空队列，不回退）与 `null` / 无文件（回退到 settings 历史队列）语义保持不变。
- 前端对缺失的 `pinned` / `paid` 字段按默认值兜底，新老前后端混用不崩。
- schema 版本高于 v2 时拒绝读取，不做猜测性 downgrade。

### 注意

- 周期性探测会向模型发出真实请求，**可能消耗配额与费用**：v0.2.9 起默认每 60 秒一次，但默认跳过标记为「付费」的条目；不想要就到设置页把间隔改回 `0`（改过之后不会被升级逻辑改回来）。
- 手动「探测全部」会探测队列中所有条目（含付费），按需使用。
- 不要与其他故障转移插件同时启用——两者争抢同一错误事件没有意义。
- **P1 不是一个队列条目**：`p1Follow` 开启（默认）时，P1 = 当前会话模型，由宿主的模型选择器决定，插件只能切回它、不能改它；关闭 `p1Follow`（静态模式）时，P1 = 队列第一条，靠排序/追加顺序决定。

### 相关文档

- 面向用户的功能说明：README.md 的「四大新功能」一节（英文版见 README.en.md）。
- 内部施工规格与验收标准：docs/feature-spec.md。

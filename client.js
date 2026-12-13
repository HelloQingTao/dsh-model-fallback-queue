/**
 * dsh-model-fallback-queue — Client half (Web UI).
 *
 * 两个 slot：
 * - settings.section：故障转移设置页（开关 / 队列管理 / 参数 / 回切策略）
 * - conversation.input.right：输入框工具行的状态芯片
 *
 * 规范：只用 --dsw-alias-* 主题 token；不 require @deepseek-ai/dsh-client-ui-*；
 * 组件内样式用 React style/style 标签，卸载即清理。
 */
window.__ModuleLoader__.load({
  id: 'dsh-model-fallback-queue',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    // react-dom 由宿主提供；拿不到时浮层退回原地渲染（不 portal），功能不丢。
    let ReactDOM = null;
    try { ReactDOM = require('react-dom'); } catch (e) { ReactDOM = null; }

    // ---------- 双语文案表（跟随宿主语言：<html lang> / navigator.language） ----------

    // 每次取词实时读语言，不在模块加载时缓存（切换语言后下一次渲染即跟随）
    function localeId() {
      const raw = (typeof document !== 'undefined' && document.documentElement && document.documentElement.lang)
        || (typeof navigator !== 'undefined' && navigator.language) || 'en';
      return String(raw).toLowerCase().startsWith('zh') ? 'zh' : 'en';
    }

    const TEXT = {
      zh: {
        addFallbackModel: '添加后备模型',
        close: '关闭',
        catalogLoadFailed: '模型目录加载失败：{err}',
        catalogLoading: '加载模型目录…',
        catalogEmpty: '没有可用模型目录',
        added: ' · 已添加',
        // 熔断三态
        stateOk: '正常',
        stateProbing: '探测中',
        stateTripped: '熔断',
        stateInvalid: '配置失效',
        // 探测通过、但仍在熔断冷却里：红色会误导成"彻底不能用"，这里是可操作的出口
        stateRevivable: '可恢复',
        healthRevivableHint: '探测已通过 · {age} 后自动放行，点「恢复」立即启用',
        reviveAction: '恢复',
        reviveTitle: '探测已通过，立即放出这条路由（下一条真实请求验证）',
        flashRevived: '已放出 {label}，下一条请求会验证它',
        flashReviveFailed: '恢复 {label} 失败：没有「熔断后探测成功」的证据',
        // 错误码释义：机器码是 key（不进表），这里只放释义文案
        hintQuota: '额度或频率受限',
        hintAccountQuota: '账号额度用尽',
        hintRateLimit: '请求频率超限',
        hintAuth: '鉴权失败（API Key 无效或过期）',
        hintInvalidCredential: '鉴权失败（凭据无效）',
        hintNoAdapter: '没有可用适配器（provider 未注册或模型不存在）',
        hintUpstream: '上游错误（适配层未能识别）',
        hintUnknown: '未知错误',
        hintInvalidArgs: '请求参数不合法',
        hintInvalidRequest: '请求不合法',
        hintBadRequest: '请求不合法',
        hintTimeout: '请求超时',
        hintTransport: '链路中断',
        hintUnsupportedReasoning: '该模型不支持当前的推理档位（切换路由时会自动剥离）',
        unknown: '未知',
        // 时长
        durSeconds: '{n} 秒',
        durMinutes: '{n} 分钟',
        durMinSec: '{min} 分 {sec} 秒',
        // 熔断 / 配置失效提示
        infoInvalidConfig: '配置失效：这个 provider 没有注册适配器，或模型已不存在。\n重试不会恢复，请到设置页把这条换成可用的模型。',
        infoNotSwitched: '本次未切换：{code}{hint}',
        infoTrippedReason: '熔断原因：{code}{hint}',
        infoCallerSide: '来源判定：请求本身或插件自身的问题，换模型也不会好，所以没有切换路由。',
        infoRawError: '错误原文：{msg}',
        infoModelReturned: '模型返回：{msg}',
        infoHalfOpen: '当前状态：半开探测中，下一次请求会再试这条路由',
        infoRecoverAt: '预计恢复：{time}（冷却 {cooldown} 后转半开探测）',
        infoRecoverCooldown: '预计恢复：冷却 {cooldown} 后转半开探测',
        infoProbeNotRelease: '探测成功不提前解除熔断：探测只是一条精简的异形请求，熔断只认真实请求的成败（用「验证」按钮发真实请求才作数）。',
        infoRetryAfter: '上游建议：等待 {wait} 再试',
        parenWrap: '（{text}）',
        // 设置页
        loading: '加载中…',
        modeSticky: '粘滞（推荐）',
        modeStickyDesc: '切到 P2 后 P2 可用就一直用，即使 P1 恢复也不切回；P2 也挂时才按邻近可用原则（含绕回 P1）',
        modeProbe: '探测回切',
        modeProbeDesc: 'P1 冷却到期后由下一个真实请求探测回 P1，成功留下失败回 P2（防抖 5 分钟）',
        modeManual: '手动回切',
        modeManualDesc: '切走后永不自动回 P1，需在芯片面板手动切回',
        enableFailover: '启用故障转移',
        saving: '保存中…',
        queueTitle: '队列（P1 → Pn）',
        queueEmpty: '队列为空：添加 P2/P3… 作为 P1（当前会话模型）的后备',
        failuresSuffix: ' · 失败{n}',
        confirmRemove: '确认移除？',
        remove: '移除',
        cancel: '取消',
        addModel: '+ 添加模型',
        failbackStrategy: 'P1 恢复策略',
        aboutDesc: '当队列中某个模型故障（限流、限额、不可用）时，自动切换到下一个可用模型继续会话。P1 始终是当前会话模型，队列中添加的是后备模型（P2、P3…）。',
        legend: '可用 · 风险（探测失败/偏慢） · 熔断 · 未测（还没检测过）',
        legendOk: '可用',
        legendWarn: '风险（探测失败/偏慢）',
        legendError: '熔断',
        legendMuted: '未测（还没检测过）',
        aboutInfoHint: 'ⓘ 悬浮可看到探测耗时、多久前测过、失败原因（模型返回的原文）与预计恢复时间',
        // 输入框芯片
        currentTag: '当前',
        sessionModelUnknown: '当前会话模型',
        sessionModelSuffix: '{name}（会话模型）',
        failoverTitle: '模型故障转移',
        badgeDisabled: '已关闭',
        badgeAllTripped: '全部熔断',
        badgeTrippedRevivable: '全部熔断 · 可恢复',
        badgeCurrent: '当前 {label}',
        badgeSwitchedAway: '{label} 已失效，已切走',
        noteNotQueued: '本轮请求未经过队列（放行原配置）',
        noFallbacks: '暂无后备——到设置页添加 P2/P3…',
        recentSwitch: '最近切换 {from} → {to}',
        noSwitchRecord: '无切换记录',
        startTag: '起点',
        reqServed: '上一轮 {label} 作答 · 跳过 {n} 条 · {ago}',
        reqServedDirect: '上一轮 {label} 作答 · {ago}',
        failbackTitle: '把生效路由切回 P1（p1Follow 下即当前会话模型）',
        failbackAction: '切回 P1',
        clickToSwitch: '点击切换到 {label}',
        flashSwitched: '已切换到 {label}',
        flashSwitchFailed: '切换失败：{label} 当前不可用',
        // 切换验证回执：切换成功 ≠ 这条模型能回话，必须分开说
        flashSwitching: '已切到 {label}，正在验证这条模型能否回话…',
        verifyOk: '验证通过 · {ms}ms 内回话',
        verifyFail: '验证失败 · {code}',
        verifyFailMsg: '验证失败 · {code}（{msg}）',
        verifyPending: '验证中…',
        verifyRequestFailed: '真实请求失败 · {code}',
        verifyBusy: '未获验证（探测锁被占用）',
        saveFailed: '保存失败：{err}',
        settingsDefault: '配置暂时读不到，下面显示的是默认值',
        hostConfirmed: '宿主确认本轮实际使用：{name} · {ago}前',
        hostNotConfirmed: '本轮还没有宿主确认（发一条消息后这里会变成实证）',
        p1PickModel: '点击更换当前会话模型（即 P1）',
        settings: '设置…',
        slotLabel: '故障转移',
        // 仅用于识别宿主内置「选择模型」按钮（DOM 匹配，不参与渲染）
        selectModelAria: '选择模型',
        // F3 免费付费标记 / F5 拖动排序 / F4 探测 —— 双语键
        paidFree: '免费',
        paidPaid: '付费',
        paidUnknown: '未标注',
        // 轮转顺序 unknown → free → paid → unknown；title 一律写「点击后」的结果。
        paidNextFree: '点击设为免费',
        paidNextPaid: '点击设为付费',
        paidNextUnknown: '点击清除标注',
        paidCycle: '点击切换标注：未标注 → 免费 → 付费',
        paidHint: '免费/付费只是给你自己看的备注，不参与排序、不影响故障转移、也不自动判断；点胶囊本身即可切换。',
        dragHandle: '按住拖动可调整顺序',
        probeAll: '探测全部',
        probingAll: '探测中… {done}/{total}',
        // 统计口径必须带上「总条数」并说明含 P1：队列里只显示 P2..Pn，但探测会把
        // P1（当前会话模型，不在队列行里）一起探。旧文案只说「X 可用 / Y 不可用」，
        // 用户数了队列 4 条、看到 3+2=5 会以为算错了（实测质疑）。
        probeAllDone: '探测完成：共 {total} 条 · {ok} 可用 / {fail} 不可用{p1}',
        probeAllDoneSkipped: '探测完成：共 {total} 条 · {ok} 可用 / {fail} 不可用 / {skipped} 跳过{p1}',
        // 「能回话，但被熔断锁着」单独计数：否则汇总说"2 可用"、面板却两行黄/红，对不上。
        probeAllRevivable: '{n} 条可用但仍在冷却，点行内「恢复」立即启用',
        probeP1Note: '（含 P1 当前模型）',
        probeRowProbing: '探测中',
        probeRowDone: '探测完成',
        probeRowBusy: '探测中（已跳过）',
        probeAllFailed: '探测没有进行：{reason}',
        probeBusy: '上一轮探测还没结束，稍等再点',
        probeNoLlm: '宿主没有提供 llm 服务，插件无法发探测请求',
        probeUnavailable: '插件服务还没挂载完成，稍后重试',
        probeError: '探测过程出错',
        pickerAddN: '添加 {n} 个到队列',
        pickerTierHeader: '厂商：{name}',
        pickerNoneSelected: '请先勾选至少一个模型',
        // ---- 推理档位（reasoning effort）----
        // 「默认」= 不指定，切换到这条路由时让目标模型走它自己声明的默认档。
        // 不写死任何档位名（'high'/'max' 都是厂商声明出来的），文案一律中性。
        effortLabel: '档位',
        effortDefault: 'Default',
        effortDefaultTitle: '不指定档位：切到这条模型时用它自己的默认档',
        effortLoading: '查档位…',
        effortFailed: '档位查询失败',
        effortFailedTitle: '没能从适配器读到这条模型的档位；保存的是「默认」（不指定）',
        effortNone: 'No efforts',
        effortNoneTitle: '这条模型没有声明推理档位，发不出档位参数',
        effortStale: '已不在列表',
        effortStaleTitle: '存着的档位已不在该模型当前的档位列表里；派发时会自动回退成它的默认档',
        // 会话面板：没显式配置、但模型自带默认档时的写法（虚线边框，区别于用户手选的实心）。
        // 前面加「默认·」是为了让用户一眼分清"这是我选的"还是"模型自己会用的"。
        effortAuto: 'Default · {id}',
        effortAutoTitle: '未指定档位：切到这条模型时用它自己的默认档 {id}',
        effortHint: '档位只作用于这一条路由：切换到这里时按所选档位发请求，「默认」= 不指定、用模型自己的默认档。',
        effortColumn: '档位',
        effortPickTitle: '选择这条路由的推理档位',
        effortPanelTitle: '推理档位：{name}',
        probeSection: '周期健康探测',
        probeAdvanced: '高级：周期健康探测',
        pingInterval: '间隔（毫秒，0=关闭；60000=每分钟）',
        pingSkipPaid: '跳过付费模型（省配额）',
        pingMaxTokens: '探测 maxTokens（默认 8，过小部分网关会拒）',
        routeIdleTimeout: '首帧静默超时（毫秒，0=关闭；默认 300000=5分钟）',
        routeStalledTimeout: '帧间静默超时（毫秒，0=关闭；默认 180000=3分钟）',
        routeTimeoutSection: '路由静默超时（迟迟不来帧就换路）',
        pingCostWarn: '⚠ 会发送真实请求、产生少量调用',
        // 健康证据（前瞻性）：颜色只表示"多久以前确认过它能回话"，不再表示价格、
        // 也不再表示"你在不在 P1"。免费/付费降级成灰色文字标签。
        healthOk: '可用',
        healthSlow: '偏慢',
        healthProbeFailed: '探测失败',
        healthUnprobed: '未测',
        healthUnprobedHint: '还没有探测或真实请求的结果',
        healthSkipPaidHint: '周期探测跳过了付费模型；点「探测全部」可立刻测一次',
        healthStale: '证据过期',
        healthAgo: '{age}前',
        healthProbeMs: '探测{ms}ms',
        healthRealOk: '真实请求成功',
        healthVerifying: '已过冷却，等一次探测确认',
        healthRecoverIn: '{age}后恢复',
        healthUnknown: '未知',
        healthProbeUnsupported: '探测被拒',
        healthProbeUnsupportedHint: '该厂商拒绝了探测请求，不代表模型不可用（真实请求才是证据）',
        // 探测失败的「原因」必须能落到主标签上：额度用尽、免费池超额、网关连不上、
        // 钥匙失效在面板上长得一模一样时，用户只能猜"模型被删了"——那是最伤的一种猜错。
        healthQuota: '额度用尽',
        healthFreeQuota: '免费额度用尽',
        healthRateLimited: '被限流',
        healthUnreachable: '连不上',
        healthProbeTimeout: '探测超时',
        healthAuthFail: '鉴权失败',
        // 面板唯一的事实行：上一轮真实请求走了哪条、结果如何。
        // 这是「切换到底生效没有」的答案——不是探测，也不是游标。
        reqSent: '上一轮：{label} · 已发出',
        reqOk: '上一轮：{label} · 成功 · {ago}前',
        reqFail: '上一轮：{label} · 失败 · {code}',
        reqNone: '上一轮：还没发过消息',
        pendingConfirm: '已切到 {label}，下一条消息会用它',
        legendHealth: '●绿 可用 · ●黄 风险 · ●红 熔断 · ●灰 未测',
      },
      en: {
        addFallbackModel: 'Add fallback model',
        close: 'Close',
        catalogLoadFailed: 'Failed to load model catalog: {err}',
        catalogLoading: 'Loading model catalog…',
        catalogEmpty: 'No model catalog available',
        added: ' · Added',
        stateOk: 'OK',
        stateProbing: 'Probing',
        stateTripped: 'Tripped',
        stateInvalid: 'Invalid config',
        // Probe passed but the circuit is still cooling down: red reads as "dead";
        // this is the actionable middle state.
        stateRevivable: 'Recoverable',
        healthRevivableHint: 'Probe passed · auto-release in {age}, click "Revive" to enable now',
        reviveAction: 'Revive',
        reviveTitle: 'Probe passed — release this route now (next real request verifies it)',
        flashRevived: '{label} released — the next request will verify it',
        flashReviveFailed: 'Could not revive {label}: no "probe passed after trip" evidence',
        hintQuota: 'Rate or quota limited',
        hintAccountQuota: 'Quota exhausted',
        hintRateLimit: 'Rate limited',
        hintAuth: 'Auth failed (invalid or expired API key)',
        hintInvalidCredential: 'Auth failed (invalid credential)',
        hintNoAdapter: 'No adapter available (provider not registered or model missing)',
        hintUpstream: 'Upstream error (adapter could not classify)',
        hintUnknown: 'Unknown error',
        hintInvalidArgs: 'Invalid request arguments',
        hintInvalidRequest: 'Invalid request',
        hintBadRequest: 'Invalid request',
        hintTimeout: 'Request timed out',
        hintTransport: 'Connection interrupted',
        hintUnsupportedReasoning: 'This model rejects the current reasoning effort (dropped when the route changes)',
        unknown: 'Unknown',
        durSeconds: '{n} s',
        durMinutes: '{n} min',
        durMinSec: '{min} min {sec} s',
        infoInvalidConfig: 'Invalid config: this provider has no registered adapter, or the model no longer exists.\nRetrying will not help — replace this entry with a working model in settings.',
        infoNotSwitched: 'Not switched: {code}{hint}',
        infoTrippedReason: 'Circuit tripped: {code}{hint}',
        infoCallerSide: 'Caller-side: the problem is in the request itself or in the plugin, so switching models would not help — the route was not changed.',
        infoRawError: 'Raw error: {msg}',
        infoModelReturned: 'Model returned: {msg}',
        infoHalfOpen: 'Status: half-open probe — the next request will retry this route',
        infoRecoverAt: 'Recovers at: {time} (half-open probe after {cooldown} cooldown)',
        infoRecoverCooldown: 'Recovers after {cooldown} cooldown, then a half-open probe',
        infoProbeNotRelease: 'A successful probe does not release the trip early: a probe is still a trimmed-down request — only a real request decides the circuit (use the “Verify” button for that).',
        infoRetryAfter: 'Upstream advice: retry after {wait}',
        parenWrap: ' ({text})',
        loading: 'Loading…',
        modeSticky: 'Sticky (recommended)',
        modeStickyDesc: 'Once switched to P2, keep using P2 while it works — no failback even if P1 recovers; only when P2 also fails, fall back to the nearest available route (wrapping back to P1)',
        modeProbe: 'Probe failback',
        modeProbeDesc: 'After P1 cooldown expires, the next real request probes back to P1; stay on success, return to P2 on failure (5-minute debounce)',
        modeManual: 'Manual failback',
        modeManualDesc: 'Never fail back to P1 automatically; switch back manually from the chip panel',
        enableFailover: 'Enable failover',
        saving: 'Saving…',
        queueTitle: 'Queue (P1 → Pn)',
        queueEmpty: 'Queue is empty: add P2/P3… as fallbacks for P1 (the current session model)',
        failuresSuffix: ' · {n} failures',
        confirmRemove: 'Remove this route?',
        remove: 'Remove',
        cancel: 'Cancel',
        addModel: '+ Add model',
        failbackStrategy: 'P1 recovery strategy',
        aboutDesc: 'When a model in the queue fails (rate limited, quota exhausted, unavailable), the session automatically continues on the next available model. P1 is always the current session model; entries added to the queue are fallbacks (P2, P3…).',
        legend: 'Usable · Risk (probe failed/slow) · Tripped · Untested (not probed yet)',
        legendOk: 'Usable',
        legendWarn: 'Risk (probe failed/slow)',
        legendError: 'Tripped',
        legendMuted: 'Untested (not probed yet)',
        aboutInfoHint: 'ⓘ Hover for probe latency, how long ago it was checked, the failure reason (raw model output) and the estimated recovery time',
        currentTag: 'Current',
        sessionModelUnknown: 'Current session model',
        sessionModelSuffix: '{name} (session model)',
        failoverTitle: 'Model failover',
        badgeDisabled: 'Disabled',
        badgeAllTripped: 'All tripped',
        badgeTrippedRevivable: 'All tripped · recoverable',
        badgeCurrent: 'Current {label}',
        badgeSwitchedAway: '{label} failed, switched away',
        noteNotQueued: 'This request did not go through the queue (original config passed through)',
        noFallbacks: 'No fallbacks yet — add P2/P3… in settings',
        recentSwitch: 'Last switch {from} → {to}',
        noSwitchRecord: 'No switch history',
        startTag: 'Start',
        reqServed: 'Answered by {label} · {n} skipped · {ago}',
        reqServedDirect: 'Answered by {label} · {ago}',
        failbackTitle: 'Switch the active route back to P1 (the current session model under p1Follow)',
        failbackAction: 'Switch back to P1',
        clickToSwitch: 'Click to switch to {label}',
        flashSwitched: 'Switched to {label}',
        flashSwitchFailed: 'Switch failed: {label} unavailable',
        flashSwitching: 'Switched to {label} — checking whether this model answers…',
        verifyOk: 'Verified · answered in {ms}ms',
        verifyFail: 'Not verified · {code}',
        verifyFailMsg: 'Not verified · {code} ({msg})',
        verifyPending: 'Checking…',
        verifyRequestFailed: 'Real request failed · {code}',
        verifyBusy: 'Not verified (probe lock busy)',
        saveFailed: 'Save failed: {err}',
        settingsDefault: 'Config not readable right now — defaults shown below',
        hostConfirmed: 'Host confirmed this turn ran on: {name} · {ago} ago',
        hostNotConfirmed: 'No host confirmation yet — send one message and this turns into evidence',
        p1PickModel: 'Click to change the session model (P1)',
        settings: 'Settings…',
        slotLabel: 'Failover',
        selectModelAria: 'Select model',
        // F3 free/paid badge / F5 drag-to-reorder / F4 probe — bilingual keys
        paidFree: 'Free',
        paidPaid: 'Paid',
        paidUnknown: 'Unmarked',
        // Titles describe the CLICK RESULT, not the current state.
        paidNextFree: 'Click to set free',
        paidNextPaid: 'Click to set paid',
        paidNextUnknown: 'Click to clear',
        paidCycle: 'Click to cycle label: unmarked → free → paid',
        paidHint: 'Free/paid is just a note for you — it does not affect ordering, failover, or auto-detection. Click the badge itself to cycle it.',
        dragHandle: 'Drag to reorder',
        probeAll: 'Probe all',
        probingAll: 'Probing… {done}/{total}',
        probeAllDone: 'Probe done: {total} total · {ok} ok / {fail} unavailable{p1}',
        probeAllDoneSkipped: 'Probe done: {total} total · {ok} ok / {fail} unavailable / {skipped} skipped{p1}',
        probeAllRevivable: '{n} reachable but still cooling down — click "Revive" on the row',
        probeP1Note: ' (incl. P1 session model)',
        probeRowProbing: 'Probing',
        probeRowDone: 'Probe done',
        probeRowBusy: 'Probing (skipped)',
        probeAllFailed: 'Probe did not run: {reason}',
        probeBusy: 'previous probe still running, retry in a moment',
        probeNoLlm: 'the host exposes no llm service, so probes cannot be sent',
        probeUnavailable: 'plugin service not mounted yet, retry shortly',
        probeError: 'the probe run itself threw',
        pickerAddN: 'Add {n} to queue',
        pickerTierHeader: 'Vendor: {name}',
        pickerNoneSelected: 'Check at least one model first',
        // ---- reasoning effort ----
        // "Default" means "unspecified": the target model uses its own declared default.
        // Never hardcode effort names — 'high'/'max' are whatever the vendor declares.
        effortLabel: 'Effort',
        effortDefault: 'Default',
        effortDefaultTitle: 'Unspecified: this route uses the model\'s own default effort',
        effortLoading: 'Loading…',
        effortFailed: 'Effort lookup failed',
        effortFailedTitle: 'Could not read this model\'s efforts from the adapter; "Default" (unspecified) is stored',
        effortNone: 'No efforts',
        effortNoneTitle: 'This model declares no reasoning efforts, so no effort can be sent',
        effortStale: 'not listed',
        effortStaleTitle: 'The stored effort is no longer offered by this model; dispatch falls back to its default effort',
        // Shown when nothing is configured but the model declares its own default effort
        // (dashed border distinguishes it from a user-picked value).
        effortAuto: 'Default · {id}',
        effortAutoTitle: 'Unspecified: this route uses the model\'s own default effort {id}',
        effortHint: 'Effort applies per route: switching to this route sends the selected effort. "Default" = unspecified, use the model\'s own default.',
        effortColumn: 'Effort',
        effortPickTitle: 'Choose the reasoning effort for this route',
        effortPanelTitle: 'Reasoning effort: {name}',
        probeSection: 'Periodic health probe',
        probeAdvanced: 'Advanced: periodic health probe',
        pingInterval: 'Interval (ms, 0 = off; 60000 = every minute)',
        pingSkipPaid: 'Skip paid models (saves quota)',
        pingMaxTokens: 'Probe maxTokens (default 8; too small may be rejected)',
        routeIdleTimeout: 'First-frame idle timeout (ms, 0=off; default 300000=5min)',
        routeStalledTimeout: 'Between-frames idle timeout (ms, 0=off; default 180000=3min)',
        routeTimeoutSection: 'Route silence timeout (failover when no frames arrive)',
        pingCostWarn: '⚠ Periodic probing sends real requests (maxTokens per above, default 8) and may consume a little quota; it stays off until you set an interval above',
        healthOk: 'Healthy',
        healthSlow: 'Slow',
        healthProbeFailed: 'Probe failed',
        healthUnprobed: 'Untested',
        healthUnprobedHint: 'No probe or real request result yet',
        healthSkipPaidHint: 'periodic probe skips paid models; press "probe all" to test it now',
        healthStale: 'Stale evidence',
        healthAgo: '{age} ago',
        healthProbeMs: 'probe {ms}ms',
        healthRealOk: 'real request ok',
        healthVerifying: 'cooled down, waiting for a probe',
        healthRecoverIn: 'recovers in {age}',
        healthUnknown: 'unknown',
        healthProbeUnsupported: 'Probe rejected',
        healthProbeUnsupportedHint: 'This provider rejects probe requests; that does not mean the model is unusable (only real requests prove it)',
        healthQuota: 'Quota used up',
        healthFreeQuota: 'Free quota used up',
        healthRateLimited: 'Rate limited',
        healthUnreachable: 'Unreachable',
        healthProbeTimeout: 'Probe timeout',
        healthAuthFail: 'Auth failed',
        reqSent: 'Last request: {label} · sent',
        reqOk: 'Last request: {label} · ok · {ago} ago',
        reqFail: 'Last request: {label} · failed · {code}',
        reqNone: 'Last request: none yet',
        pendingConfirm: 'Switched to {label} — the next message will use it',
        legendHealth: '●green usable · ●amber risk · ●red tripped · ●grey untested',
      },
    };

    function t(key, params) {
      const table = TEXT[localeId()] || TEXT.en;
      const template = table[key] ?? TEXT.en[key] ?? key;
      if (!params) return template;
      return template.replace(/\{(\w+)\}/g, (m, name) => (name in params ? String(params[name]) : m));
    }

    // DOM 匹配专用：一次拿到两种语言的写法（宿主语言未必等于当前渲染语言）
    function tAll(key) {
      return [TEXT.zh[key], TEXT.en[key]].filter((s) => typeof s === 'string' && s !== '');
    }

    // 把文案当字面量拼进正则时用
    function escRe(s) {
      return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    const STICKY = 'sticky';
    const PROBE = 'probe';
    const MANUAL = 'manual';

    /**
     * host 端 probeAllRoutes 的失败原因 → 文案键。
     * 探测失败必须能说清「为什么没探成」，否则界面只剩一句"失败"，用户没法判断
     * 是自己没配 llm、还是上一轮还在跑、还是探测被厂商拒了。
     */
    const PROBE_REASON_KEYS = {
      busy: 'probeBusy',
      'no-stream': 'probeNoLlm',
      unavailable: 'probeUnavailable',
      error: 'probeError',
    };

    // ---------- 共享小部件 ----------

    function Badge({ tone, children }) {
      const colors = {
        ok: 'var(--dsw-alias-state-success-primary, #3a9e5f)',
        warn: 'var(--dsw-alias-state-warn-primary, #c98a1b)',
        error: 'var(--dsw-alias-state-error-primary, #c94141)',
        muted: 'var(--dsw-alias-label-secondary, #888)',
      };
      return h(
        'span',
        {
          style: {
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            padding: '1px 8px',
            borderRadius: 999,
            fontSize: 11,
            lineHeight: '18px',
            color: colors[tone] || colors.muted,
            border: `1px solid ${colors[tone] || colors.muted}44`,
            background: `${colors[tone] || colors.muted}14`,
          },
        },
        children,
      );
    }

    function Switch({ checked, onChange, label }) {
      return h(
        'button',
        {
          role: 'switch',
          'aria-checked': checked,
          'aria-label': label,
          onClick: () => onChange(!checked),
          style: {
            position: 'relative',
            width: 36,
            height: 20,
            borderRadius: 10,
            border: 'none',
            cursor: 'pointer',
            background: checked
              ? 'var(--dsw-alias-brand-primary, #4f7cf7)'
              : 'var(--dsw-elevation-stroke-color, var(--dsw-alias-label-secondary, #ccc))',
            transition: 'background .15s',
          },
        },
        h('span', {
          style: {
            position: 'absolute',
            top: 2,
            left: checked ? 18 : 2,
            width: 16,
            height: 16,
            borderRadius: '50%',
            background: '#fff',
            transition: 'left .15s',
          },
        }),
      );
    }

    // ---------- 模型选择器（数据来自 remote.models.catalog，同内置模型选择器；旧宿主回退 session.modelCatalog） ----------

    function ModelPicker({ onClose, onConfirm, existing = [], host }) {
      const [groups, setGroups] = React.useState(null);
      const [err, setErr] = React.useState(null);
      const [openProvider, setOpenProvider] = React.useState(null);
      // F1 勾选集合：key = `${group.id}/${model.id}` → true/false（批量提交）
      const [checked, setChecked] = React.useState({});
      // 档位选择：key = `${group.id}/${model.id}` → effort id（'' / 缺省 = 默认/未指定）。
      // 与 checked 分开存：取消勾选再勾回来时，用户选的档位还在。
      const [efforts, setEfforts] = React.useState({});
      const [submitErr, setSubmitErr] = React.useState(null);
      const rootRef = React.useRef(null);

      React.useEffect(() => {
        let alive = true;
        (async () => {
          try {
            // DSH >= 0.3.0-rc.1：remote.models.catalog()；旧版回退到 remote.session.modelCatalog()。
            // 每次打开都重新解析：宿主可能在插件 apply 之后才挂上 models 命名空间。
            const models = window.__fallbackQueueResolveModels?.() ?? window.__fallbackQueueModels;
            const catalogFn = models?.catalog || window.__fallbackQueueSession?.modelCatalog;
            if (typeof catalogFn !== 'function') throw new Error('模型目录接口不可用：宿主既无 remote.models.catalog 也无 remote.session.modelCatalog');
            const r = await catalogFn();
            if (!alive) return;
            if (!r?.ok) throw new Error(r?.error?.message || 'models.catalog failed');
            setGroups(r.value?.groups || []);
          } catch (e) {
            if (alive) setErr(e.message || String(e));
          }
        })();
        return () => { alive = false; };
      }, []);

      // 点外部 / Esc 关闭
      React.useEffect(() => {
        const onDown = (e) => {
          // 档位弹层 portal 在 body、不在对话框 DOM 内——点它不算「点外部」
          if (e.target && e.target.closest && e.target.closest('.fq-selpop')) return;
          if (rootRef.current && !rootRef.current.contains(e.target)) onClose();
        };
        const onKey = (e) => { if (e.key === 'Escape') onClose(); };
        document.addEventListener('mousedown', onDown, true);
        document.addEventListener('keydown', onKey, true);
        return () => {
          document.removeEventListener('mousedown', onDown, true);
          document.removeEventListener('keydown', onKey, true);
        };
      }, [onClose]);

      // 勾选/取消勾选一个模型行（已入队的不可取消）
      const toggle = (gid, mid) => {
        setChecked((prev) => {
          const key = `${gid}/${mid}`;
          const next = { ...prev };
          if (next[key]) delete next[key];
          else next[key] = true;
          return next;
        });
      };

      // 设置某行的档位（'' = 默认/不指定）
      const setEffort = (gid, mid, value) => {
        setEfforts((prev) => {
          const key = `${gid}/${mid}`;
          const next = { ...prev };
          if (!value) delete next[key];
          else next[key] = value;
          return next;
        });
      };

      // 提交勾选集合：按「先厂商、后组内序」展开成 entries 交给父级追加进队列。
      // 档位只在真正选过时带上：'' / 缺省一律不写字段 = 「默认」＝不指定，
      // 这样没碰过档位的用户行为与改动前完全一致。
      const confirm = () => {
        const selected = [];
        for (const g of groups || []) {
          for (const m of g.models || []) {
            if (!m) continue;
            const key = `${g.id}/${m.id}`;
            if (!checked[key]) continue;
            const effort = efforts[key];
            selected.push({
              provider: g.id,
              model: m.id,
              tier: g.id,
              ...(typeof effort === 'string' && effort ? { reasoningEffort: effort } : {}),
            });
          }
        }
        if (selected.length === 0) {
          setSubmitErr(t('pickerNoneSelected'));
          return;
        }
        onConfirm(selected);
      };

      const selectedCount = Object.keys(checked).length;

      return h(
        'div',
        {
          ref: rootRef,
          style: {
            position: 'fixed', inset: 0, zIndex: 10000,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'rgba(0,0,0,.35)',
          },
        },
        h(
          'div',
          {
            style: {
              width: 460, maxHeight: '70vh', overflow: 'hidden',
              display: 'flex', flexDirection: 'column',
              borderRadius: 12,
              background: 'var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-base, #fff))',
              border: '1px solid var(--dsw-elevation-stroke-color, var(--dsw-alias-label-secondary, #ddd))',
              boxShadow: '0 8px 32px rgba(0,0,0,.18)',
              color: 'var(--dsw-alias-label-primary, inherit)',
            },
          },
          h(
            'div',
            {
              style: {
                padding: '12px 16px', fontWeight: 600, fontSize: 14,
                borderBottom: '1px solid var(--dsw-elevation-stroke-color, var(--dsw-alias-label-secondary, #eee))',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              },
            },
            t('addFallbackModel'),
            h('button', { onClick: onClose, style: btnSmall }, t('close')),
          ),
          h(
            'div',
            { style: { overflowY: 'auto', overflowX: 'hidden', padding: '6px 8px' } },
            err
              ? h('div', { style: { padding: 12, fontSize: 12, color: 'var(--dsw-alias-state-error-primary)' } }, t('catalogLoadFailed', { err }))
              : !groups
                ? h('div', { style: { padding: 12, fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } }, t('catalogLoading'))
                : groups.length === 0
                  ? h('div', { style: { padding: 12, fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } }, t('catalogEmpty'))
                  : groups.map((g) =>
                      h(
                        'div',
                        { key: g.id },
                        h(
                          'button',
                          {
                            onClick: () => setOpenProvider(openProvider === g.id ? null : g.id),
                            style: {
                              width: '100%', textAlign: 'left', padding: '8px 10px',
                              boxSizing: 'border-box',
                              background: 'transparent', border: 'none', color: 'inherit',
                              cursor: 'pointer', fontSize: 13, fontWeight: 600,
                              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                              borderRadius: 8,
                            },
                          },
                          t('pickerTierHeader', { name: g.name || g.id }),
                          h('span', { style: { fontSize: 11, color: 'var(--dsw-alias-label-secondary)' } }, openProvider === g.id ? '▾' : '▸'),
                        ),
                        openProvider === g.id
                          ? h(
                              'div',
                              { style: { paddingBottom: 6 } },
                              (g.models || []).map((m) => {
                                const key = `${g.id}/${m.id}`;
                                const inQueue = existing.includes(key);
                                const isChecked = !inQueue && checked[key] === true;
                                // 行根节点必须是 div 而不是 label：label 会把内部整块点击
                                // 都转成"切换复选框"，点档位下拉会顺手把勾选取消。勾选交给
                                // 内层的 label（checkbox + 名字），档位下拉留在 label 外面。
                                return h(
                                  'div',
                                  {
                                    key: m.id,
                                    style: {
                                      // boxSizing:'border-box' 很关键：宽度 100% + 左右 padding，
                                      // 不加它每行会比容器宽出 ~28px → 列表里横向溢出 → 漏出横向滚动条。
                                      display: 'flex', alignItems: 'center', gap: 6,
                                      boxSizing: 'border-box',
                                      width: '100%', padding: '7px 14px 7px 14px',
                                      fontSize: 13, borderRadius: 6,
                                      opacity: inQueue ? 0.45 : 1,
                                    },
                                    onMouseEnter: (e) => { if (!inQueue) e.currentTarget.style.background = 'var(--dsw-alias-brand-primary, #4f7cf7)' + '14'; },
                                    onMouseLeave: (e) => { e.currentTarget.style.background = 'transparent'; },
                                  },
                                  h(
                                    'label',
                                    {
                                      style: {
                                        flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 8,
                                        cursor: inQueue ? 'not-allowed' : 'pointer',
                                      },
                                    },
                                    h('input', {
                                      type: 'checkbox',
                                      className: 'fq-cb',
                                      checked: isChecked,
                                      disabled: inQueue,
                                      onChange: () => { if (!inQueue) toggle(g.id, m.id); },
                                      'aria-label': (m.name || m.id),
                                      style: { flex: 'none' },
                                    }),
                                    h('span', { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, (m.name || m.id) + (inQueue ? t('added') : '')),
                                  ),
                                  // 档位下拉只在勾选后出现：一打开对话框就去查几十个模型的档位
                                  // 会把模型目录打成串行请求（每个都可能触发远端目录拉取）。
                                  !inQueue && isChecked
                                    ? h(EffortSelect, {
                                        host,
                                        provider: g.id,
                                        model: m.id,
                                        value: efforts[key] || '',
                                        onChange: (v) => setEffort(g.id, m.id, v),
                                        compact: true,
                                      })
                                    : null,
                                );
                              }),
                            )
                          : null,
                      ),
                    ),
          ),
          // 底部：批量提交 / 取消
          h(
            'div',
            {
              style: {
                padding: '10px 14px',
                borderTop: '1px solid var(--dsw-elevation-stroke-color, var(--dsw-alias-label-secondary, #eee))',
                display: 'flex', alignItems: 'center', gap: 8,
              },
            },
            h(
              'button',
              {
                onClick: confirm,
                disabled: selectedCount === 0,
                style: {
                  flex: 1,
                  fontSize: 13, padding: '8px 12px', borderRadius: 8,
                  border: '1px solid var(--dsw-alias-brand-primary, #4f7cf7)',
                  background: 'var(--dsw-alias-brand-primary, #4f7cf7)',
                  color: '#fff', cursor: selectedCount === 0 ? 'not-allowed' : 'pointer',
                  opacity: selectedCount === 0 ? 0.5 : 1,
                },
              },
              selectedCount ? t('pickerAddN', { n: selectedCount }) : t('close'),
            ),
            h('button', { onClick: onClose, style: btnSmall }, t('cancel')),
          ),
          submitErr
            ? h('div', { style: { padding: '0 14px 8px', fontSize: 12, color: 'var(--dsw-alias-state-error-primary)' } }, submitErr)
            : null,
        ),
      );
    }

    // ---------- 设置页 ----------

    // 熔断三态 → 文案键（'closed'/'half_open'/'open' 是机器码，不翻译）。
    // 颜色不从这里取：颜色统一由 healthOf() 决定（熔断状态 + 证据新鲜度），
    // 否则"closed 但十分钟没测过"会被画成健康绿。
    const STATE_KEY = { closed: 'stateOk', half_open: 'stateProbing', open: 'stateTripped' };

    /** 熔断错误码 → 释义文案键（key 保持机器码，释义文案在 TEXT 表里） */
    const CODE_KEY = {
      QUOTA: 'hintQuota',
      ACCOUNT_QUOTA: 'hintAccountQuota',
      RATE_LIMIT: 'hintRateLimit',
      AUTH: 'hintAuth',
      INVALID_CREDENTIAL: 'hintInvalidCredential',
      NO_ADAPTER: 'hintNoAdapter',
      PI_AI_ERROR: 'hintUpstream',
      UNKNOWN: 'hintUnknown',
      INVALID_ARGS: 'hintInvalidArgs',
      INVALID_REQUEST: 'hintInvalidRequest',
      BAD_REQUEST: 'hintBadRequest',
      TIMEOUT: 'hintTimeout',
      TRANSPORT: 'hintTransport',
      UNSUPPORTED_REASONING_EFFORT: 'hintUnsupportedReasoning',
      INVALID_MODEL_REASONING: 'hintUnsupportedReasoning',
    };

    /**
     * 毫秒 → 本地化短时长（zh「45 秒」「2 分 30 秒」/ en「45 s」「2 min 30 s」）。
     * @param {number} ms 毫秒
     * @returns {string}
     */
    function shortDuration(ms) {
      const total = Math.max(0, Math.round(Number(ms) / 1000));
      if (total < 60) return t('durSeconds', { n: total });
      const min = Math.floor(total / 60);
      const sec = total % 60;
      return sec === 0 ? t('durMinutes', { n: min }) : t('durMinSec', { min, sec });
    }

    /**
     * 时间戳 → HH:mm:ss（本地时区）。
     * @param {number} ts 毫秒时间戳
     * @returns {string}
     */
    function clockText(ts) {
      const d = new Date(ts);
      const p = (n) => String(n).padStart(2, '0');
      return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
    }

    /**
     * 拼熔断行的 ⓘ 悬浮提示：直接展示上游报错原文 + 预计恢复时刻。
     * 没有可讲的就返回 null（不渲染 ⓘ）。
     * @param {object} entry snapshot 里的队列条目
     * @param {object} snap 运行时快照（取 cooldownMs）
     * @returns {string|null}
     */
    function circuitInfoText(entry, snap) {
      if (!entry) return null;
      if (entry.invalid) {
        return t('infoInvalidConfig');
      }
      const err = entry.lastError || {};
      // 调用侧失败不熔断，但用户需要知道"为什么没切"：closed 状态下也给它提示。
      const callerSide = err.source === 'caller';
      if (entry.state === 'closed' && !callerSide) return null;
      const hintKey = err.code ? CODE_KEY[err.code] : null;
      const hint = hintKey ? t(hintKey) : null;
      const hintSuffix = hint ? t('parenWrap', { text: hint }) : '';
      const code = err.code || t('unknown');
      const lines = callerSide
        ? [t('infoNotSwitched', { code, hint: hintSuffix })]
        : [t('infoTrippedReason', { code, hint: hintSuffix })];
      if (callerSide) {
        lines.push(t('infoCallerSide'));
      }
      if (err.message) {
        lines.push(callerSide ? t('infoRawError', { msg: err.message }) : t('infoModelReturned', { msg: err.message }));
      }
      if (callerSide && entry.state === 'closed') {
        // 没进熔断，没有恢复时间可谈
      } else if (entry.state === 'half_open') {
        lines.push(t('infoHalfOpen'));
      } else {
        const cooldown = Number(snap?.cooldownMs) > 0 ? Number(snap.cooldownMs) : 60000;
        lines.push(entry.recoverAt
          ? t('infoRecoverAt', { time: clockText(entry.recoverAt), cooldown: shortDuration(cooldown) })
          : t('infoRecoverCooldown', { cooldown: shortDuration(cooldown) }));
        if (Number(entry.retryAfterMs) > 0) {
          lines.push(t('infoRetryAfter', { wait: shortDuration(entry.retryAfterMs) }));
        }
        // 探测成功不解除熔断（只认真实请求）→ 用户看到"刚测过是好的，却还是红的"
        // 时，这里说清楚为什么不冲突。
        if (entry.probeOk === true) {
          lines.push(t('infoProbeNotRelease'));
        }
      }
      return lines.join('\n');
    }

    /**
     * 熔断 / 配置失效行末尾的 ⓘ 图标（悬浮显示原因与恢复时间）。
     * @param {object} entry snapshot 里的队列条目
     * @param {object} snap 运行时快照
     * @returns {object|null} React 元素；无需提示时为 null
     */
    function circuitInfoIcon(entry, snap) {
      const text = circuitInfoText(entry, snap);
      if (!text) return null;
      return h('span', {
        title: text,
        'aria-label': text,
        style: { cursor: 'help', opacity: 0.65, fontSize: 11, lineHeight: 1, flex: 'none' },
      }, 'ⓘ');
    }

    /**
     * 免费/付费 小标记（价格，与健康无关）——像输入框里的 chip 那样的小胶囊。
     * 始终渲染（含「未标注」），这样每行都有稳定的「标记」按钮，用户在
     * 未标注→免费→付费→未标注 之间循环切换。
     * 刻意保持**中性色**（label-secondary）：绿色/琥珀色是健康状态的专属色通道，
     * 价格若复用会把"付费"误读成"这条模型有问题"（历史教训）。价格差异靠文字区分。
     * @param {'free'|'paid'|'unknown'} paid
     * @returns {object}
     */
    function paidBadge(paid, onClick, title) {
      const v = paid === 'free' || paid === 'paid' ? paid : 'unknown';
      const label = v === 'free' ? t('paidFree') : v === 'paid' ? t('paidPaid') : t('paidUnknown');
      const c = 'var(--dsw-alias-label-secondary, #888)';
      const base = {
        fontSize: 10,
        lineHeight: '14px',
        padding: '0 4px',
        borderRadius: 4,
        flex: 'none',
        color: c,
        border: '1px solid color-mix(in srgb, ' + c + ' 40%, transparent)',
      };
      // 标准功能就做在 chip 本身上：有 onClick 时整块 chip 可点，点一次在
      // 未标注 → 免费 → 付费 → 未标注 之间切换；没有 onClick（如只读面板）就是纯展示。
      if (!onClick) return h('span', { style: base }, label);
      // 注意：不要用 font 简写属性（inherit）——它会把 base 里的 fontSize(10)/lineHeight(14)
      // 一并重置成父级继承值，胶囊立刻变成大字号（踩过的坑）。只继承字体族/字重。
      return h('button', {
        onClick,
        title: title || t('paidCycle'),
        'aria-label': title || t('paidCycle'),
        style: {
          ...base,
          fontFamily: 'inherit',
          fontWeight: 'inherit',
          background: 'transparent',
          cursor: 'pointer',
        },
      }, label);
    }

    // ---------- 推理档位（reasoning effort）----------
    //
    // 三处共用同一套数据与控件：
    //   1. 「添加模型」对话框：勾选某模型后，该行右侧出现档位下拉（选完随 entry 一起入队）；
    //   2. 设置页队列行：每行一个档位下拉，可事后改（不必删了重加）；
    //   3. 会话面板：P1 行与 P2..Pn 行在模型名后显示档位胶囊（未指定则不显示）。
    //
    // 档位名一律来自适配器声明（host 侧 llm.resolveModelInfo 的 reasoning.efforts），
    // 插件不猜、不写死。查询不到的三种情况分开表达，绝不混成一个"默认"：
    //   查询中 → 「查档位…」；查询失败 → 「档位查询失败」；模型无档位 → 「无档位」（禁用）。

    /** 档位查询结果缓存：`provider\0model` -> { at, data:{state,efforts,defaultEffort} }。
     *  带 5min TTL：与 host 侧 effortsCache 对齐，避免页面长开时档位列表永不更新；
     *  下拉点开时还会强制刷新一次（见 EffortSelect），所以用户看到的总是最新档位。 */
    const EFFORT_TTL_MS = 5 * 60_000;
    const effortCache = new Map();
    /** 同一模型的并发查询只发一次（添加对话框一开会勾很多行）。 */
    const effortInflight = new Map();

    /**
     * 取一个 provider/model 的档位元数据（带缓存）。
     * @param {object} host client 侧桥
     * @param {string} provider
     * @param {string} model
     * @returns {Promise<{state:'ok'|'fail', efforts:Array<{id:string,name:string}>, defaultEffort:string|null}>}
     */
    function fetchEfforts(host, provider, model, force = false) {
      const key = `${provider}\u0000${model}`;
      const hit = effortCache.get(key);
      if (!force && hit && Date.now() - hit.at < EFFORT_TTL_MS) return Promise.resolve(hit.data);
      const running = effortInflight.get(key);
      if (!force && running) return running;
      const p = (async () => {
        let out;
        try {
          const r = await host.modelEfforts(provider, model);
          out = r && r.ok !== false
            ? {
                state: 'ok',
                efforts: Array.isArray(r.efforts) ? r.efforts.filter((e) => e && typeof e.id === 'string' && e.id) : [],
                defaultEffort: typeof r.defaultEffort === 'string' && r.defaultEffort ? r.defaultEffort : null,
              }
            : { state: 'fail', efforts: [], defaultEffort: null };
        } catch {
          out = { state: 'fail', efforts: [], defaultEffort: null };
        }
        // 只缓存成功结果：一次查询失败不该把下拉永久钉在"查询失败"上，
        // 下次展开还会重试（网络/目录刚启动时查不到是常态）。
        if (out.state === 'ok') effortCache.set(key, { at: Date.now(), data: out });
        return out;
      })();
      effortInflight.set(key, p);
      p.finally(() => effortInflight.delete(key));
      return p;
    }

    /** 队列行的档位值（缺省 = 未指定 = ''）。 */
    function qValEffort(row) {
      return row && typeof row.reasoningEffort === 'string' ? row.reasoningEffort : '';
    }

    /**
     * 档位显示名：优先用适配器给的 name（"高"/"最高"这类词），没有再退回 id。
     * @param {Array<{id:string,name:string}>} efforts
     * @param {string} id
     * @returns {string}
     */
    function effortName(efforts, id) {
      if (!id) return t('effortDefault');
      const hit = (efforts || []).find((e) => e.id === id);
      return hit ? (hit.name || hit.id) : id;
    }

    /**
     * 读取某条路由档位的 hook（给 useEfforts 用）。
     * 组件外定义，避免每次渲染都换引用把 useEffect 打成死循环。
     */
    function useEfforts(host, provider, model) {
      const [state, setState] = React.useState(() => {
        const key = `${provider}\u0000${model}`;
        const hit = effortCache.get(key);
        return (hit && Date.now() - hit.at < EFFORT_TTL_MS)
          ? hit.data
          : { state: 'loading', efforts: [], defaultEffort: null };
      });
      React.useEffect(() => {
        let alive = true;
        const key = `${provider}\u0000${model}`;
        const hit = effortCache.get(key);
        if (hit && Date.now() - hit.at < EFFORT_TTL_MS) { setState(hit.data); return () => { alive = false; }; }
        setState({ state: 'loading', efforts: [], defaultEffort: null });
        fetchEfforts(host, provider, model).then((r) => {
          if (alive) setState(r);
        });
        return () => { alive = false; };
      }, [host, provider, model]);
      // 强制刷新：下拉点开时调用，保证看到的是目标模型**此刻**的档位；
      // 刷新失败保留旧列表（不把下拉打成"查询失败"），静默等下次。
      const refresh = React.useCallback(() => {
        fetchEfforts(host, provider, model, true).then((r) => {
          if (r && r.state === 'ok') setState(r);
        }).catch(() => {});
      }, [host, provider, model]);
      return { ...state, refresh };
    }

    /**
     * 档位下拉（设置页队列行 / 添加对话框共用）。
     *
     * 自绘实现（铁律6：原生 <select> 的展开列表由系统渲染、不吃主题 CSS）：
     * 触发按钮 = 普通 button（主题 token 描边/文字），弹层 = fq-select-pop（portal 到
     * body、宿主菜单同款三层表面，见下）。react-dom 不可用时整体退回原生 select 保底
     * ——功能不丢，只是那一处不吃主题（与面板 portal 降级同一策略）。
     *
     * @param {object} props
     * @param {object} props.host client 侧桥
     * @param {string} props.provider
     * @param {string} props.model
     * @param {string} props.value 当前档位 id（'' = 默认/未指定）
     * @param {(v:string)=>void} props.onChange
     * @param {boolean} [props.compact] 紧凑模式（添加对话框行内用）
     */
    function EffortSelect({ host, provider, model, value, onChange, compact = false }) {
      const info = useEfforts(host, provider, model);
      const [open, setOpen] = React.useState(false);
      const rootRef = React.useRef(null);
      const anchorRef = React.useRef(null);
      const popRef = React.useRef(null);
      const itemRefs = React.useRef([]);
      const [activeIdx, setActiveIdx] = React.useState(0);
      // Esc / 点外部（含 portal 弹层外的任何区域）/ 滚动时收起；关闭后焦点归位触发按钮
      React.useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => {
          if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setOpen(false); anchorRef.current?.focus?.(); }
        };
        const onDown = (e) => {
          const t = e.target;
          if (rootRef.current?.contains?.(t) || popRef.current?.contains?.(t)) return;
          setOpen(false);
        };
        const onScroll = (e) => { if (!popRef.current?.contains?.(e.target)) setOpen(false); };
        window.addEventListener('keydown', onKey, true);
        document.addEventListener('mousedown', onDown, true);
        window.addEventListener('scroll', onScroll, true);
        return () => {
          window.removeEventListener('keydown', onKey, true);
          document.removeEventListener('mousedown', onDown, true);
          window.removeEventListener('scroll', onScroll, true);
        };
      }, [open]);
      const cur = typeof value === 'string' ? value : '';
      // 三条降级路径都必须**看得见**：查询中/失败/无档位时不给一个能点却发不出去的假菜单。
      const pending = info.state === 'loading';
      const failed = info.state === 'fail';
      const noEfforts = info.state === 'ok' && info.efforts.length === 0;
      // 存着的档位已不在模型当前列表里 → 仍然列出来并标注，绝不悄悄换成默认。
      const stale = cur !== '' && info.state === 'ok' && !info.efforts.some((e) => e.id === cur);

      const disabled = pending || failed || noEfforts;
      const label = pending ? t('effortLoading') : failed ? t('effortFailed') : noEfforts ? t('effortNone') : '';
      const title = pending ? t('effortLabel') : failed ? t('effortFailedTitle') : noEfforts ? t('effortNoneTitle') : t('effortPickTitle');

      // 候选项：默认 + 各档位 +（stale 时）存着的旧档位
      const items = React.useMemo(() => {
        if (disabled) return [];
        const list = [{ value: '', label: t('effortDefault'), hint: t('effortDefaultTitle') }];
        info.efforts.forEach((e) => list.push({ value: e.id, label: e.name || e.id }));
        if (stale) list.push({ value: cur, label: `${cur} · ${t('effortStale')}`, hint: t('effortStaleTitle') });
        return list;
      }, [disabled, stale, cur, info.efforts]);

      // 当前选中项的展示名（触发按钮文案）——复用 effortName，别在这里重复一遍解析逻辑
      const curLabel = cur === '' ? t('effortDefault')
        : stale ? `${cur} · ${t('effortStale')}`
        : effortName(info.efforts, cur);

      // 点开下拉时强制刷新该模型**此刻**的档位（不做定时轮询，用户不看就不查）
      React.useEffect(() => { if (open && info.state !== 'loading') info.refresh?.(); }, [open]);
      // 打开时把键盘焦点放到当前选中项，方向键即可上下挑
      React.useEffect(() => {
        if (!open) return undefined;
        const idx = Math.max(0, items.findIndex((it) => it.value === cur));
        setActiveIdx(idx);
        const timer = setTimeout(() => itemRefs.current[idx]?.focus?.(), 0);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [open]);

      // 弹层定位：贴触发按钮下方，放不下翻上方，左/上 clamp 进可视边界（对齐 keeper 范式）。
      const computePop = React.useCallback(() => {
        const anchor = anchorRef.current;
        if (!anchor) return null;
        const rect = anchor.getBoundingClientRect();
        // 视界边界：找最近的可裁剪祖先（面板 overflow:hidden 会裁掉溢出弹层），找不到用视口
        let bounds = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
        let n = anchor.parentElement;
        while (n && n !== document.documentElement) {
          const cs = getComputedStyle(n);
          if ((cs.overflowX && cs.overflowX !== 'visible') || (cs.overflowY && cs.overflowY !== 'visible')) {
            const r = n.getBoundingClientRect();
            bounds = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
            break;
          }
          n = n.parentElement;
        }
        const popW = Math.max(rect.width + 16, 150);
        // 每项实际 30px（.fq-selpop-item min-height:30px），且列表有 max-height:320px 上限，
        // 估算必须一起夹住，否则档位很多时会误判"下面放不下"提前翻到上面。
        const popH = Math.min(items.length * 30 + 8, 320);
        const left = Math.max(bounds.left + 8, Math.min(rect.left, bounds.right - popW - 8));
        const below = rect.bottom + 6;
        const top = below + popH > bounds.bottom - 8 ? Math.max(bounds.top + 8, rect.top - popH - 6) : below;
        return { left, top, width: popW };
      }, [items.length]);

      if (disabled) {
        return h('span', {
          ref: anchorRef,
          title,
          className: 'fq-eselect' + (compact ? ' fq-eselect-compact' : '') + ' is-disabled',
          style: { cursor: 'default' },
        }, label);
      }

      const canPortal = Boolean(ReactDOM) && typeof document !== 'undefined';
      // 兜底：万一拿不到 react-dom（Web 端基本不可能），退回原生 select——功能不丢，
      // 只是那一处展开列表不吃主题。注释承诺的降级必须真的有实现。
      if (!canPortal) {
        return h('select', {
          value: cur,
          title: t('effortPickTitle'),
          'aria-label': t('effortPickTitle'),
          className: 'fq-eselect' + (compact ? ' fq-eselect-compact' : ''),
          onChange: (e) => onChange(e.target.value || ''),
          onClick: (e) => e.stopPropagation(),
          style: { maxWidth: compact ? 96 : 120, flex: 'none' },
        }, items.map((it) => h('option', { key: it.value, value: it.value }, it.label)));
      }
      const pop = open ? computePop() : null;
      // 方向键/Home/End 在菜单内移动焦点（原生 select 白送的能力，自绘要自己补）
      const onMenuKeyDown = (e) => {
        const n = items.length;
        if (n === 0) return;
        const moveTo = (i) => { e.preventDefault(); setActiveIdx(i); itemRefs.current[i]?.focus?.(); };
        if (e.key === 'ArrowDown') return moveTo((activeIdx + 1) % n);
        if (e.key === 'ArrowUp') return moveTo((activeIdx - 1 + n) % n);
        if (e.key === 'Home') return moveTo(0);
        if (e.key === 'End') return moveTo(n - 1);
      };
      const selectItem = (v) => { setOpen(false); onChange(v); anchorRef.current?.focus?.(); };

      return h('span', { ref: rootRef, style: { position: 'relative', display: 'inline-flex', flex: 'none' } },
        h('button', {
          ref: anchorRef,
          type: 'button',
          className: 'fq-eselect' + (compact ? ' fq-eselect-compact' : '') + (open ? ' is-open' : ''),
          title,
          'aria-haspopup': 'menu',
          'aria-expanded': open ? 'true' : 'false',
          'aria-label': title,
          onClick: (e) => { e.stopPropagation(); setOpen((v) => !v); },
          onKeyDown: (e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); setOpen(true); }
          },
        },
          h('span', { className: 'fq-eselect-label' }, curLabel),
          h('span', { className: 'fq-eselect-chev' + (open ? ' is-open' : ''), 'aria-hidden': 'true' }, '▾'),
        ),
        // 菜单表面：宿主菜单同款三层（backing → material → list），portal 到 body 防裁剪
        open && pop
          ? ReactDOM.createPortal(h(
              'div',
              {
                ref: popRef,
                className: 'fq-selpop',
                role: 'menu',
                style: { left: pop.left, top: pop.top, width: pop.width },
                onMouseDown: (e) => e.stopPropagation(),
                onClick: (e) => e.stopPropagation(),
                onKeyDown: onMenuKeyDown,
              },
              h('div', { className: 'fq-selpop-layer fq-selpop-backing' }),
              h('div', { className: 'fq-selpop-layer fq-selpop-material' }),
              h('div', { className: 'fq-selpop-list' },
                items.map((it, idx) => {
                  const on = cur === it.value;
                  return h('button', {
                    key: it.value === '' ? '__default' : it.value,
                    ref: (el) => { itemRefs.current[idx] = el; },
                    type: 'button',
                    tabIndex: -1,
                    className: 'fq-selpop-item' + (on ? ' is-on' : ''),
                    role: 'menuitemradio',
                    'aria-checked': on ? 'true' : 'false',
                    title: it.hint || undefined,
                    onFocus: () => setActiveIdx(idx),
                    onClick: () => selectItem(it.value),
                  },
                    h('span', null, (on ? '✓ ' : '') + it.label),
                  );
                }),
              ),
            ), document.body)
          : null,
      );
    }

    /**
     * 只读档位胶囊（会话面板 / 添加对话框摘要用）。
     * 未指定档位时返回 null —— 不替模型断言"默认"是哪个档，那属于编造。
     * @param {string} effort 档位 id
     * @param {string} [title] 悬浮说明
     */
    function effortBadge(effort, title) {
      const id = typeof effort === 'string' ? effort : '';
      if (!id) return null;
      const c = 'var(--dsw-alias-label-secondary, #888)';
      return h('span', {
        title: title || t('effortLabel') + ': ' + id,
        style: {
          flex: 'none',
          fontSize: 9.5,
          lineHeight: '13px',
          padding: '0 4px',
          borderRadius: 4,
          color: c,
          border: '1px solid color-mix(in srgb, ' + c + ' 40%, transparent)',
          background: 'transparent',
          whiteSpace: 'nowrap',
        },
      }, id);
    }

    /**
     * 会话面板用的「实际生效档位」胶囊：**每一行都显示**，哪怕用户没显式配置。
     *
     * 为什么不能只显示 reasoningEffort：队列里大多数条目是"没指定档位"的，
     * 而没指定 ≠ 这条路由没有档位 —— 宿主会按目标模型自己声明的 defaultEffort 物化。
     * 只显示显式值时，用户看到的是"这些模型都没有档位"，恰恰是错的。
     *
     * 展示优先级（都要能一眼看出"这值是不是我选的"）：
     *   1. 用户显式配置 → 直接显示档位 id（实心边框，就是你的选择）；
     *   2. 没配置、但模型声明了默认档 → 「默认·<id>」（虚线边框 = 不是你选的那个）；
     *   3. 模型根本没声明推理能力 → 「无档位」；
     *   4. 还在查询 / 查询失败 → 不渲染（宁可不显示，也不编一个值）。
     *
     * @param {object} props
     * @param {object} props.host client 侧桥
     * @param {string} props.provider
     * @param {string} props.model
     * @param {string} [props.effort] 该路由显式声明的档位（'' / 缺省 = 未指定）
     * @param {string} [props.name] 悬浮说明里用的模型名
     */
    function EffortBadgeLive({ host, provider, model, effort, name }) {
      const declared = typeof effort === 'string' ? effort.trim() : '';
      // hooks 必须在任何提前返回之前调用（rules of hooks）
      const info = useEfforts(host, provider, model);
      const label = name || `${provider} / ${model}`;
      if (declared) return effortBadge(declared, t('effortPanelTitle', { name: label }));
      if (info.state !== 'ok') return null; // 查询中/失败：不猜
      const def = info.defaultEffort;
      if (def) {
        const c = 'var(--dsw-alias-label-secondary, #888)';
        return h('span', {
          title: t('effortAutoTitle', { id: def }),
          style: {
            flex: 'none',
            fontSize: 9.5,
            lineHeight: '13px',
            padding: '0 4px',
            borderRadius: 4,
            color: c,
            opacity: 0.85,
            border: '1px dashed color-mix(in srgb, ' + c + ' 45%, transparent)',
            background: 'transparent',
            whiteSpace: 'nowrap',
          },
        }, t('effortAuto', { id: def }));
      }
      if (info.efforts.length === 0) {
        // 确实没有推理能力的模型：说出来，别留个空格让人以为漏渲染了。
        return h('span', {
          title: t('effortNoneTitle'),
          style: {
            flex: 'none', fontSize: 9.5, lineHeight: '13px', padding: '0 4px',
            borderRadius: 4, color: 'var(--dsw-alias-label-secondary, #888)', opacity: 0.6,
            whiteSpace: 'nowrap',
          },
        }, t('effortNone'));
      }
      return null;
    }

    /** 把毫秒数折成 "12s" / "8m" / "3h" 这种短标签。 */
    function fmtAge(ms) {
      const s = Math.max(0, Math.round(ms / 1000));
      if (s < 60) return `${s}s`;
      if (s < 3600) return `${Math.round(s / 60)}m`;
      return `${Math.round(s / 3600)}h`;
    }

    /** 探测周期超过这个倍数没拿到任何证据，就不算"已确认"，降级成灰色。 */
    const HEALTH_STALE_MS = 15 * 60_000;
    /** 探测延迟超过这个值算"响应偏慢"（有风险但仍可用）。 */
    const HEALTH_SLOW_MS = 5_000;

    /**
     * 一条路由的健康判定：熔断三态 **加上证据新鲜度**。
     * 这是本插件唯一该用颜色的地方——绿=刚确认可用、黄=风险/待确认、红=熔断、灰=未验证。
     * 熔断状态本身是"事后记账"（失败之后才变），单凭它 UI 没有任何前瞻性：
     * 一条 20 分钟前就已经死了、但一直没被选中的路由会显示成"正常"。
     * @param {object|null} e snapshot 条目（或 p1 视图）
     * @param {object|null} snap 整个快照（取 pingIntervalMs 用）
     * @param {number} now 当前时刻
     * @returns {{tone:string,text:string,detail:string}}
     */
    function healthOf(e, snap, now) {
      if (!e) return { tone: 'muted', text: t('healthUnknown'), detail: '', short: '' };
      if (e.invalid) return { tone: 'error', text: t('stateInvalid'), detail: '', short: '' };
      if (e.state === 'open') {
        const left = e.recoverAt ? Math.max(0, e.recoverAt - now) : 0;
        // 探测通过、但仍锁在冷却里：这时画纯红是误导——它其实已经能回话，只是本地
        // 熔断锁还没到期。改画黄 + 「可恢复」，行内「恢复」按钮才是可操作的出口。
        // （旧实现只有红色，于是"探测 2 个可用"与"全红"同屏，用户只能怀疑插件坏了。）
        if (e.revivable) {
          return {
            tone: 'warn',
            text: t('stateRevivable'),
            detail: t('healthRevivableHint', { age: fmtAge(left) }),
            short: e.recoverAt ? fmtAge(left) : '',
          };
        }
        return {
          tone: 'error',
          text: t('stateTripped'),
          detail: e.recoverAt ? t('healthRecoverIn', { age: fmtAge(left) }) : '',
          short: e.recoverAt ? fmtAge(left) : '',
        };
      }
      if (e.state === 'half_open') {
        return { tone: 'warn', text: t('stateProbing'), detail: t('healthVerifying'), short: '' };
      }
      // closed：只有"确凿且新鲜"的证据才给绿色，否则宁可是灰的
      // 老宿主快照没有证据字段（undefined）：退回旧语义（closed = 正常），
      // 不能让新客户端配老宿主时整片变灰——那看起来像插件坏了。
      const hasEvidenceFields = e.lastOkAt !== undefined || e.lastProbeAt !== undefined;
      if (!hasEvidenceFields) return { tone: 'ok', text: t('stateOk'), detail: '', short: '' };
      const probedAt = e.lastProbeAt || 0;
      const okAt = e.lastOkAt || 0;
      const evidence = Math.max(probedAt, okAt);
      if (!evidence) {
        // 没有证据就是没证据：徽章只说「未验证」，原因（付费被跳过/还没跑过探测）
        // 全部留在悬浮提示里——面板一行塞一整句解释，会把表撑成散文。
        const skipPaid = snap?.pingSkipPaid === true && e.paid === 'paid';
        return {
          tone: 'muted',
          text: t('healthUnprobed'),
          detail: skipPaid ? t('healthSkipPaidHint') : t('healthUnprobedHint'),
          short: '',
        };
      }
      const age = Math.max(0, now - evidence);
      // 探测被厂商拒绝（400 类）：这是"没测成"，不是"不可用"，所以是灰的。
      // 把它画成黄风险会让一条完全正常的模型长期背着"探测失败"的锅。
      if (e.probeError?.code === 'PROBE_UNSUPPORTED' && probedAt >= okAt) {
        return {
          tone: 'muted',
          text: t('healthUnprobed'),
          detail: t('healthProbeUnsupportedHint'),
          short: t('healthAgo', { age: fmtAge(age) }),
        };
      }
      // 最近一次证据是"探测失败"（还没到熔断阈值）→ 黄：有风险，但还没被判死
      if (e.probeOk === false && probedAt >= okAt) {
        const code = String(e.probeError?.code || '');
        const msg = String(e.probeError?.message || '');
        // 只写「探测失败」等于什么都没说：额度用尽（等到点自己恢复）、免费池超额、
        // 密钥失效、网关连不上，在这格上是同一个词。用户看到一排同名失败，只能猜
        // "模型被删了"。按 code/message 分类成可行动的原因，完整原话进悬浮提示。
        const blob = `${code} ${msg}`;
        let reasonKey = 'healthProbeFailed';
        if (/free usage limit|free models work in opencode|free quota/i.test(msg)) reasonKey = 'healthFreeQuota';
        else if (/quota|额度|余额|积分/i.test(blob)) reasonKey = 'healthQuota';
        else if (/rate.?limit|too many requests|429|限流|限速|排队/i.test(blob)) reasonKey = 'healthRateLimited';
        else if (/econnrefused|enotfound|eai_again|econnreset|etimedout|fetch failed|network|connection|连不上/i.test(blob)) reasonKey = 'healthUnreachable';
        else if (/timeout|aborted/i.test(code)) reasonKey = 'healthProbeTimeout';
        else if (/auth|api.?key|unauth|forbidden|401|403|鉴权|认证/i.test(blob)) reasonKey = 'healthAuthFail';
        // 上游给了明确解锁时刻（channel-pack 原话：…将于 2026/10/30 00:00:00 解锁）
        // → 右耳直接给倒计时，不用让用户守到零点才发现已经恢复。
        const hit = /(\d{4})[/-](\d{1,2})[/-](\d{1,2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(msg);
        let resetShort = '';
        if (hit) {
          const at = new Date(+hit[1], +hit[2] - 1, +hit[3], +hit[4], +hit[5], +(hit[6] || 0)).getTime();
          if (Number.isFinite(at) && at > now) resetShort = t('healthRecoverIn', { age: fmtAge(at - now) });
        }
        return {
          tone: 'warn',
          text: t(reasonKey),
          detail: [t('healthAgo', { age: fmtAge(age) }), code, msg.length > 160 ? `${msg.slice(0, 160)}…` : msg]
            .filter(Boolean)
            .join(' · '),
          short: resetShort || t('healthAgo', { age: fmtAge(age) }),
        };
      }
      // 用户要求：不要「证据过期」这种降级。只要没有新一轮检测或状态更新，
      // 就一直显示上次的结果（绿/黄都保留），新鲜度用「多久以前」提示即可。
      const parts = [];
      if (probedAt && e.probeLatencyMs) parts.push(t('healthProbeMs', { ms: e.probeLatencyMs }));
      parts.push(t('healthAgo', { age: fmtAge(age) }));
      const slow = Number(e.probeLatencyMs) > HEALTH_SLOW_MS;
      // 行内只留「多久以前确认过」，延迟进悬浮提示：这一格要窄到不挤掉右侧按钮。
      return {
        tone: slow ? 'warn' : 'ok',
        text: slow ? t('healthSlow') : t('healthOk'),
        detail: parts.join(' · '),
        short: t('healthAgo', { age: fmtAge(age) }),
      };
    }

    /**
     * 各 tone 对应的状态点配色（用户嫌 emoji 圆点「好复古」——emoji 渲染出来是带高光的
     * 3D 小圆球，很旧。改成现代设计系统（Linear/Vercel 那类）的标准做法：**纯色扁平小圆点**，
     * 8px、无渐变无高光、取宿主静态色板的 500 号主色，和宿主自己的语义色同一套）。
     */
    const HEALTH_DOT = {
      ok: 'var(--dsw-static-green-500, #22c55e)',
      warn: 'var(--dsw-static-amber-500, #f59e0b)',
      error: 'var(--dsw-static-red-500, #ef4444)',
      muted: 'var(--dsw-static-neutral-300, #d4d4d4)',
    };

    /**
     * 图例项：一个和队列行同款的扁平小圆点 + 状态词。
     * 颜色与 healthBadge 共用 HEALTH_DOT，保证图例和真身颜色一致。
     */
    function legendItem(tone, labelKey) {
      return h(
        'span',
        { style: { display: 'inline-flex', alignItems: 'center', marginRight: 10, whiteSpace: 'nowrap' } },
        h('span', {
          style: {
            flex: 'none',
            display: 'inline-block',
            width: 8,
            height: 8,
            borderRadius: '50%',
            marginRight: 5,
            background: HEALTH_DOT[tone] || HEALTH_DOT.muted,
          },
        }),
        t(labelKey),
      );
    }

    /**
     * 健康徽章：一个扁平的实心小圆点（纯色、无高光），颜色=tone；
     * 完整状态词与证据放在悬浮提示里。队列行与面板行共用。——用户要在窄行里给模型名让出空间。
     */
    function healthBadge(e, snap, now) {
      if (!e) return null;
      const hs = healthOf(e, snap, now);
      if (!hs.text) return null;
      // 软熔断计数（连续失败 n/阈值）不上主标签，但别丢：进悬浮提示。
      const failures = Number(e.failures) > 0 ? t('failuresSuffix', { n: e.failures }) : '';
      // 悬浮提示 = 状态词（如「额度用尽」）+ 证据（多久以前 / 延迟 / 错误码）+ 失败计数
      const tip = [hs.text, hs.detail, failures].filter(Boolean).join(' · ');
      const tone = hs.tone in HEALTH_DOT ? hs.tone : 'muted';
      return h(
        'span',
        {
          title: tip,
          'aria-label': tip,
          style: {
            flex: 'none',
            cursor: 'help',
            display: 'block',
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: HEALTH_DOT[tone],
          },
        },
      );
    }

    /**
     * 探测进行/完成的逐条小徽章：一条很轻的胶囊，出现在模型名后。
     * - state='probing'：蓝色描边 + 「探测中」，带一个转圈的提示（dots 动画用 CSS keyframes 会在
     *   反复重渲染时抖动，这里用简洁的静态描边，重点在"字在、色在"）。
     * - state='done' ok=true ：「探测完成」淡绿；ok=false ：「探测完成·不可用」淡红；
     *   ok=null（本轮被跳过）：「探测中（已跳过）」灰。
     * 用户要的是"点了探测全部，每条开始探测的加一个探测中，完成后显示探测完成，过会消失"。
     * 后端 probeStatus 有 TTL，到点自动从快照里消失，前端这里自然不再渲染。
     */
    function probeBadge(status) {
      if (!status || !status.state) return null;
      const probing = status.state === 'probing';
      const failed = status.state === 'done' && status.ok === false;
      const busy = status.state === 'done' && status.ok === null;
      const label = probing
        ? t('probeRowProbing')
        : busy ? t('probeRowBusy') : t('probeRowDone');
      const tone = probing
        ? { fg: 'var(--dsw-alias-brand-primary, #4f7cf7)', bg: 'transparent', bd: 'var(--dsw-alias-brand-primary, #4f7cf7)' }
        : failed
          ? { fg: 'var(--dsw-alias-state-error-primary, #c94141)', bg: 'color-mix(in srgb, var(--dsw-alias-state-error-primary, #c94141) 10%, transparent)', bd: 'transparent' }
          : busy
            ? { fg: 'var(--dsw-alias-label-secondary)', bg: 'color-mix(in srgb, var(--dsw-alias-label-secondary) 12%, transparent)', bd: 'transparent' }
            : { fg: 'var(--dsw-static-green-600, #16a34a)', bg: 'color-mix(in srgb, var(--dsw-static-green-500, #22c55e) 14%, transparent)', bd: 'transparent' };
      return h(
        'span',
        {
          style: {
            flex: 'none',
            fontSize: 10,
            lineHeight: '14px',
            padding: '0 5px',
            borderRadius: 4,
            border: `1px solid ${tone.bd}`,
            background: tone.bg,
            color: tone.fg,
            whiteSpace: 'nowrap',
          },
        },
        label,
      );
    }

    /**
     * 「探测全部」结果汇总文案。results 里除了队列各条，还可能有 P1 槽
     * （p1Follow 下 = 当前会话模型，index=-1，不在队列行里展示）。
     * 所以必须按实际条数 total 报，并在含 P1 时点明「含 P1 当前模型」，
     * 否则用户会对不上队列行数（实测：队列 4 条却看到 3+2=5）。
     * @param {Array} results 后端 pingAll 返回的 results
     * @returns {string}
     */
    function probeSummary(results) {
      const list = Array.isArray(results) ? results : [];
      const ok = list.filter((x) => x.ok === true).length;
      const fail = list.filter((x) => x.ok === false).length;
      const skipped = list.filter((x) => x.skipped === true).length;
      const hasP1 = list.some((x) => x.index === -1);
      const p1 = hasP1 ? t('probeP1Note') : '';
      const total = list.length;
      // 「可用但被熔断锁着」必须单独说：行内是黄的「可恢复」，汇总只写"2 可用"的话
      // 两边对不上，又绕回"为什么可用还是红的"。
      const revivable = list.filter((x) => x.revivable === true).length;
      const base = t(skipped ? 'probeAllDoneSkipped' : 'probeAllDone', { total, ok, fail, skipped, p1 });
      return revivable ? `${base} · ${t('probeAllRevivable', { n: revivable })}` : base;
    }

    /**
     * 面板顶部唯一的事实行：上一轮真实请求走了哪条、成没成。
     *
     * 「切换到底生效没有」只有这一个答案——游标是意图，探测是旁证，真实请求才是事实。
     * 没发过消息就如实说没有；刚切换就说到等下一条；绝不编一个"验证通过"。
     * @param {object|null} snap 运行态快照
     * @param {number} now 当前时刻（算"多久以前"）
     * @returns {{text:string, color:string}}
     */
    function requestLineText(snap, now, sessionId) {
      // 会话隔离：优先本会话的证据（sessionLastRequest/sessionPendingConfirm）。
      // 新会话隔离修复（2026-11-09）：有 sessionId 且宿主下发了 per-session 映射时，
      // 本会话未命中 = 本会话还没发过请求 → 显示 reqNone，绝不回退全局镜像
      // snap.lastRequest/snap.pendingConfirm——那是"最近任意会话"的证据，
      // 会话A的请求记录会污染新会话的面板事实行。只有旧宿主（无映射字段）
      // 或无会话上下文（探测/设置页）才回退全局镜像。
      const sid = typeof sessionId === 'string' && sessionId ? sessionId : null;
      const hasLRMap = sid !== null
        && snap?.sessionLastRequest
        && typeof snap.sessionLastRequest === 'object';
      const hasPCMap = sid !== null
        && snap?.sessionPendingConfirm
        && typeof snap.sessionPendingConfirm === 'object';
      const scopedLR = sid ? snap?.sessionLastRequest?.[sid] : null;
      const scopedPC = sid ? snap?.sessionPendingConfirm?.[sid] : null;
      const lr = scopedLR || (!hasLRMap ? snap?.lastRequest : null);
      const pc = scopedPC || (!hasPCMap ? snap?.pendingConfirm : null);
      const pcNewer = Boolean(pc) && (!lr || pc.at >= lr.at);
      const label = (i) => (i < 0 ? 'P1' : (snap?.p1Follow ? `P${i + 2}` : `P${i + 1}`));
      const muted = 'var(--dsw-alias-label-secondary)';
      if (pcNewer) return { text: t('pendingConfirm', { label: label(pc.index) }), color: muted };
      if (lr && lr.state === 'ok') {
        return { text: t('reqOk', { label: label(lr.index), ago: fmtAge(Math.max(0, now - (lr.settledAt || lr.at))) }), color: muted };
      }
      if (lr && lr.state === 'fail') {
        return {
          text: t('reqFail', { label: label(lr.index), code: lr.code || 'UNKNOWN' }),
          color: 'var(--dsw-alias-state-error-primary, #c94141)',
        };
      }
      if (lr && lr.state === 'sent') return { text: t('reqSent', { label: label(lr.index) }), color: muted };
      return { text: t('reqNone'), color: muted };
    }


    /** 队列行的 paid 值（缺省归 'unknown'）。 */
    function qValPaid(row) {
      return row && (row.paid === 'free' || row.paid === 'paid') ? row.paid : 'unknown';
    }

    function SettingsPage({ host }) {
      const [cfg, setCfg] = React.useState(null);
      const [busy, setBusy] = React.useState(false);
      const [snap, setSnap] = React.useState(null);
      // 保存/切换的动作结果：设置页以前把失败吞进 console，用户看到的只是"点了没反应"。
      const [err, setErr] = React.useState(null);
      const [pickerOpen, setPickerOpen] = React.useState(false);
      const [confirmRemove, setConfirmRemove] = React.useState(null); // 移除确认中的行索引
      // F4 探测全部：进行中 + 结果提示
      const [probing, setProbing] = React.useState(false);
      const [probeNote, setProbeNote] = React.useState(null);
      // 相对时间刷新器：设置页不轮询快照，不 tick 的话"12s前"会冻住不更新。
      const [, setClockTick] = React.useState(0);
      React.useEffect(() => {
        const id = setInterval(() => setClockTick((n) => n + 1), 10_000);
        return () => clearInterval(id);
      }, []);
      // 周期探测间隔的本地草稿（null = 跟随服务端值）
      const [pingDraft, setPingDraft] = React.useState(null);
      // 探测体 maxTokens 的本地草稿（同样的理由：每敲一下就落盘会把输入顶回旧值）
      const [pingTokensDraft, setPingTokensDraft] = React.useState(null);
      // 路由静默超时的本地草稿（首帧空闲 / 帧间停滞，同样失焦才落盘）
      const [idleTimeoutDraft, setIdleTimeoutDraft] = React.useState(null);
      const [stalledTimeoutDraft, setStalledTimeoutDraft] = React.useState(null);
      // 周期探测（高级）：默认折叠，把设置项藏起来、让主界面更简洁；后端能力完整保留。
      const [showProbeAdv, setShowProbeAdv] = React.useState(false);
      // F5 拖动排序状态：dragFrom = 正在拖的行下标，dragOver = 当前悬停的目标行下标。
      const [dragFrom, setDragFrom] = React.useState(null);
      const [dragOver, setDragOver] = React.useState(null);

      const refresh = React.useCallback(async () => {
        // settings 只出配置；队列来自 state 文件（host.getQueue），两个来源不重叠
        const [s, q] = await Promise.all([host.getSettings(), host.getQueue()]);
        // settings 命名空间还没有文档时 getSettings() 返回 null。旧实现在这里直接
        // 不 setCfg，页面就永久停在"加载中"——用户报的"设置页打不开/一片空白"。
        // 现在退回默认值渲染并把原因写在顶部，至少能操作。
        setCfg({ enabled: false, queue: [], failbackMode: STICKY, ...(s || {}), queue: q || s?.queue || [] });
        if (!s) setErr(t('settingsDefault'));
        const st = await host.getRuntimeSnapshot();
        if (st) setSnap(st);
      }, [host]);

      React.useEffect(() => {
        refresh();
      }, [refresh]);

      // 探测进行中（或「探测完成」还没淡出）时，设置页需要跟着轮询快照，
      // 否则逐条「探测中 → 探测完成 → 消失」根本不会动（页面平时只在操作后刷新一次）。
      const probeLive = probing || snap?.probingAll === true
        || Boolean(snap?.probeStatus && Object.keys(snap.probeStatus).length > 0);
      React.useEffect(() => {
        if (!probeLive) return undefined;
        const id = setInterval(async () => {
          try {
            const st = await host.getRuntimeSnapshot();
            if (st) setSnap(st);
          } catch { /* 忽略：下一拍再试 */ }
        }, 700);
        return () => clearInterval(id);
      }, [probeLive, host]);

      if (!cfg) return h('div', { style: { padding: 16 } }, t('loading'));

      const patch = async (p) => {
        setBusy(true);
        const r = await host.updateSettings(p);
        await refresh();
        // 错误必须在 refresh 之后设置：refresh 会重写 cfg（失败时回到磁盘上的真实值），
        // 顺带可能写入"配置读不到"的提示，动作失败的原因优先级更高。
        if (!r?.ok) setErr(t('saveFailed', { err: r?.error || 'unknown' }));
        else setErr(null);
        setBusy(false);
      };

      const setMode = (m) => patch({ failbackMode: m });

      // 周期探测间隔：失焦/回车才提交（见输入框注释）
      const commitPingInterval = () => {
        const raw = pingDraft;
        setPingDraft(null);
        if (raw === null) return;
        const v = Math.max(0, Math.floor(Number(raw) || 0));
        if (v !== (Number(cfg.pingIntervalMs) || 0)) void patch({ pingIntervalMs: v });
      };

      // 探测体 maxTokens：1..512 之外的值没有意义（1 是历史默认，部分网关会拒）
      const commitPingTokens = () => {
        const raw = pingTokensDraft;
        setPingTokensDraft(null);
        if (raw === null) return;
        const v = Math.max(1, Math.min(512, Math.floor(Number(raw) || 8)));
        if (v !== (Number(cfg.pingMaxTokens) || 8)) void patch({ pingMaxTokens: v });
      };

      // 路由静默超时：毫秒，0=关闭；与 index.js 的 DEFAULT_CONFIG 默认值一致。
      // 失焦/回车才提交（每敲一下就落盘会被服务端回写顶回旧值）。
      // 空/非法输入视为「不修改」——避免用户清空输入框后失焦，悄悄把安全网 0=关闭。
      // 上限 1 小时，防手滑填成天文数字。
      const ROUTE_TIMEOUT_MAX = 3600000;
      // cfg 数值兜底：缺失/非数值时用默认值（显示与提交比较用同一口径，避免 0 与 300000 打架）
      const cfgNum = (v, dflt) => (Number.isFinite(Number(v)) ? Number(v) : dflt);
      const commitIdleTimeout = () => {
        const raw = idleTimeoutDraft;
        setIdleTimeoutDraft(null);
        if (raw === null) return;
        const text = String(raw).trim();
        if (text === '') return; // 清空 = 不修改
        const n = Math.floor(Number(text));
        if (!Number.isFinite(n) || n < 0) return; // 非法 = 不修改
        const v = Math.min(n, ROUTE_TIMEOUT_MAX);
        if (v !== cfgNum(cfg.routeIdleTimeoutMs, 300000)) void patch({ routeIdleTimeoutMs: v });
      };
      const commitStalledTimeout = () => {
        const raw = stalledTimeoutDraft;
        setStalledTimeoutDraft(null);
        if (raw === null) return;
        const text = String(raw).trim();
        if (text === '') return;
        const n = Math.floor(Number(text));
        if (!Number.isFinite(n) || n < 0) return;
        const v = Math.min(n, ROUTE_TIMEOUT_MAX);
        if (v !== cfgNum(cfg.routeStalledTimeoutMs, 180000)) void patch({ routeStalledTimeoutMs: v });
      };

      // 队列写路径：只落 state 文件，不碰 settings，因此不会触发宿主主题全量重算
      const writeQueue = async (q) => {
        setBusy(true);
        const r = await host.setQueue(q);
        await refresh();
        if (!r?.ok) setErr(t('saveFailed', { err: r?.error || 'unknown' }));
        else setErr(null);
        setBusy(false);
      };

      // F5 拖动排序：把 from 行移动到 to 行（HTML5 拖放）。移动后落盘，物理顺序即刻
      // 就是新的尝试顺序（队列采用纯物理序，没有隐藏的 pinned 参与）。
      const reorder = async (from, to) => {
        if (from === to || from < 0 || to < 0 || from >= cfg.queue.length || to >= cfg.queue.length) return;
        const q = [...cfg.queue];
        const [item] = q.splice(from, 1);
        q.splice(to, 0, item);
        await writeQueue(q);
      };

      const remove = async (i) => {
        await writeQueue(cfg.queue.filter((_, k) => k !== i));
      };

      const add = async () => {
        setPickerOpen(true);
      };

      // F3 行内写回：改 paid 然后落 state 文件。
      // paid 在 unknown→free→paid→unknown 之间轮转，一遍就够（三态小循环）。
      const cyclePaid = async (i) => {
        const order = ['unknown', 'free', 'paid'];
        const cur = qValPaid(cfg.queue[i]);
        const nextIdx = (order.indexOf(cur) + 1) % order.length;
        const q = [...cfg.queue];
        q[i] = { ...q[i], paid: order[nextIdx] };
        await writeQueue(q);
      };

      // 行内写回：改推理档位然后落 state 文件。
      // '' = 不指定（删掉字段），让这条路由切过去时走目标模型自己的默认档——
      // 这正是"没碰过档位"的老用户行为，不需要额外迁移。
      const setRowEffort = async (i, effort) => {
        const q = [...cfg.queue];
        const row = { ...q[i] };
        const v = typeof effort === 'string' ? effort.trim() : '';
        if (v) row.reasoningEffort = v;
        else delete row.reasoningEffort;
        q[i] = row;
        await writeQueue(q);
      };
      // 手动探测全部（不跳过 paid）
      const probeAll = async () => {
        setProbing(true);
        setProbeNote(null);
        setErr(null);
        const r = await host.pingQueue();
        await refresh();
        setProbing(false);
        if (r?.ok && Array.isArray(r.results)) {
          setProbeNote(probeSummary(r.results));
          return;
        }
        // 探测没跑成必须说出来。旧实现只在 r.ok 时写提示，失败/返回 null 时
        // 界面完全没动静 —— 用户会以为"探测完成、一切正常"，
        // 而实际上（必修 1 的参数不匹配）每次点击都被网关拒绝了。
        const reason = r?.reason || 'unknown';
        setErr(t('probeAllFailed', { reason: PROBE_REASON_KEYS[reason] ? t(PROBE_REASON_KEYS[reason]) : reason }));
      };

      const modes = [
        [STICKY, 'modeSticky', 'modeStickyDesc'],
        [PROBE, 'modeProbe', 'modeProbeDesc'],
        [MANUAL, 'modeManual', 'modeManualDesc'],
      ];

      return h(
        'div',
        { style: { padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 720 } },
        // 动作结果横幅：保存失败/切换失败/配置读不到都在这里说清楚。
        // 没有这条，设置页失败的表现就是"点了没反应"或"刷新后弹回去了"。
        err
          ? h(
              'div',
              {
                style: {
                  padding: '8px 10px',
                  fontSize: 12,
                  borderRadius: 8,
                  color: 'var(--dsw-alias-state-error-primary, #c94141)',
                  border: '1px solid var(--dsw-alias-state-error-primary, #c9414144)',
                  background: 'var(--dsw-alias-bg-layer-1, transparent)',
                },
              },
              err,
            )
          : null,
        // 总开关
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: 12 } },
          h('strong', null, t('enableFailover')),
          h(Switch, { checked: !!cfg.enabled, onChange: (v) => patch({ enabled: v }), label: t('enableFailover') }),
          busy ? h('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } }, t('saving')) : null,
        ),
        // 队列
        h(
          'div',
          null,
          // 标题行：左侧标题 + 右侧「探测全部」按钮（同一行，省掉下方独立按钮行）
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 } },
            h('div', { style: { fontWeight: 600 } }, t('queueTitle')),
            h('button', {
              onClick: probeAll,
              disabled: probing || !cfg.enabled || !cfg.queue.length,
              title: t('probeAll'),
              style: probing || !cfg.enabled || !cfg.queue.length ? btnSmallDisabled : btnSmall,
            },
              probing
                ? t('probingAll', { done: snap?.probingDone ?? 0, total: snap?.probingTotal || cfg.queue.length })
                : t('probeAll')),
          ),
          h(
            'div',
            { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
            cfg.queue.length === 0
              ? h('div', { style: { fontSize: 13, color: 'var(--dsw-alias-label-secondary)' } }, t('queueEmpty'))
              : cfg.queue.map((r, i) => {
                  const entry = snap?.entries?.[i];
                  const rowKey = `${r.provider}/${r.model}`;
                  const dragging = dragFrom === i;
                  const dropTarget = dragOver === i && dragFrom !== null && dragFrom !== i;
                  return h(
                    'div',
                    {
                      // key 不能带索引：拖动/删除后 index 变化会让 React 卸载重建整行，
                      // 重建那一帧背景是空的，深色模式下就是一次白闪。用 provider/model 做稳定标识。
                      key: rowKey,
                      // F5：整行可拖（HTML5 DnD）。拖动手柄只是视觉提示，拖哪都行。
                      draggable: true,
                      onDragStart: (e) => {
                        setDragFrom(i);
                        try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', rowKey); } catch { /* 老浏览器忽略 */ }
                      },
                      onDragOver: (e) => { e.preventDefault(); try { e.dataTransfer.dropEffect = 'move'; } catch { /* noop */ } if (dragOver !== i) setDragOver(i); },
                      onDrop: (e) => {
                        e.preventDefault();
                        const from = dragFrom;
                        setDragFrom(null);
                        setDragOver(null);
                        if (from !== null && from !== i) void reorder(from, i);
                      },
                      onDragEnd: () => { setDragFrom(null); setDragOver(null); },
                      style: {
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 10px',
                        borderRadius: 8,
                        border: dropTarget
                          ? '1px dashed var(--dsw-alias-brand-primary, #4f7cf7)'
                          : '1px solid var(--dsw-elevation-stroke-color, var(--dsw-alias-label-secondary, #ddd))',
                        opacity: dragging ? 0.5 : 1,
                        cursor: 'grab',
                      },
                    },
                    // 拖动手柄（视觉暗示，整行其实都能拖）
                    h('span', { title: t('dragHandle'), 'aria-label': t('dragHandle'), style: { flex: 'none', cursor: 'grab', opacity: 0.5, fontSize: 13, lineHeight: 1, userSelect: 'none' } }, '⠿'),
                    h('strong', { style: { width: 22, flex: 'none' } }, cfg.p1Follow ? `P${i + 2}` : `P${i + 1}`),
                    h('span', { style: { flex: 1, fontSize: 13, display: 'flex', alignItems: 'baseline', gap: 6, minWidth: 0 } },
                      // 模型名是主体：优先占宽、尽量完整显示；provider 作为次要小字跟在后面，空间不足时先压它。
                      h('span', { style: { flex: '1 1 auto', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, title: `${r.provider} / ${r.model}` }, r.model),
                      h('span', { style: { flex: '0 1 auto', minWidth: 0, maxWidth: '40%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 11, color: 'var(--dsw-alias-label-secondary, #888)' }, title: r.provider }, r.provider),
                    ),
                    entry
                      ? healthBadge(entry, snap, Date.now())
                      : null,
                    probeBadge(snap?.probeStatus?.[`${r.provider}\u0000${r.model}`]),
                    circuitInfoIcon(entry, snap),
                    // 推理档位：这条路由切过去时用哪个档位。
                    // 与 paid 徽章并排、同样中性色——它既不是健康状态也不是价格，
                    // 不能再抢健康颜色的通道（绿/黄/红只表示"还能不能用"）。
                    h(EffortSelect, {
                      host,
                      provider: r.provider,
                      model: r.model,
                      value: qValEffort(r),
                      onChange: (v) => setRowEffort(i, v),
                    }),
                    // F3：免费/付费 小标记（像输入框 chip）——点 chip 本身即可切换
                    // title 写"点击后会发生什么"，不是"当前是什么"。
                    paidBadge(
                      qValPaid(r),
                      () => cyclePaid(i),
                      qValPaid(r) === 'unknown'
                        ? t('paidNextFree')
                        : qValPaid(r) === 'free' ? t('paidNextPaid') : t('paidNextUnknown'),
                    ),
                    confirmRemove === i
                      ? h('span', { style: { display: 'flex', gap: 4, alignItems: 'center' } },
                          h('span', { style: { fontSize: 11, color: 'var(--dsw-alias-state-error-primary, #c94141)' } }, t('confirmRemove')),
                          h('button', { onClick: () => { setConfirmRemove(null); remove(i); }, style: { ...btnSmall, color: 'var(--dsw-alias-state-error-primary, #c94141)' } }, t('remove')),
                          h('button', { onClick: () => setConfirmRemove(null), style: btnSmall }, t('cancel')),
                        )
                      : h('button', { onClick: () => setConfirmRemove(i), style: { ...btnSmall, flex: 'none' } }, t('remove')),
                  );
                }),
          ),
          h('button', { onClick: add, style: { ...btnSmall, marginTop: 8 } }, t('addModel')),
          // 费用标注用途说明：它是给用户看的备注，不参与排序/故障转移/自动判定。
          h('div', { style: { marginTop: 6, fontSize: 11, lineHeight: '16px', color: 'var(--dsw-alias-label-secondary)' } }, t('paidHint')),
          // 档位说明：与费用标注分开写，因为两者语义完全不同（一个只是备注，
          // 一个真的会改变发出去的请求参数）。
          h('div', { style: { marginTop: 2, fontSize: 11, lineHeight: '16px', color: 'var(--dsw-alias-label-secondary)' } }, t('effortHint')),
          (probeNote || snap?.probingAll)
            ? h('div', { style: { fontSize: 11, color: 'var(--dsw-alias-label-secondary)' } },
                snap?.probingAll
                  ? t('probingAll', { done: snap?.probingDone ?? 0, total: snap?.probingTotal || cfg.queue.length })
                  : probeNote)
            : null,
          // 切换的真实性在面板里看（上一轮真实请求走了哪条），设置页不重复占位。
        ),
        // 回切策略
        h(
          'div',
          null,
          h('div', { style: { fontWeight: 600, marginBottom: 8 } }, t('failbackStrategy')),
          h(
            'div',
            { role: 'radiogroup', style: { display: 'flex', flexDirection: 'column', gap: 8 } },
            modes.map(([value, titleKey, descKey]) =>
              h(
                'label',
                {
                  key: value,
                  style: {
                    display: 'flex',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: `1px solid ${cfg.failbackMode === value ? 'var(--dsw-alias-brand-primary, #4f7cf7)' : 'var(--dsw-elevation-stroke-color, var(--dsw-alias-label-secondary, #ddd))'}`,
                    cursor: 'pointer',
                  },
                },
                h('input', {
                  type: 'radio',
                  className: 'fq-radio',
                  name: 'failbackMode',
                  checked: cfg.failbackMode === value,
                  onChange: () => setMode(value),
                  'aria-label': t(titleKey),
                }),
                h(
                  'span',
                  null,
                  h('div', { style: { fontSize: 13, fontWeight: 600 } }, t(titleKey)),
                  h('div', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)' } }, t(descKey)),
                ),
              ),
            ),
          ),
        ),
        // F4 周期健康探测：收进「高级」折叠区（默认收起），后端能力完整保留。
        // 点标题才展开，主界面保持简洁。
        h(
          'div',
          null,
          h('button', {
            onClick: () => setShowProbeAdv((v) => !v),
            style: {
              display: 'flex', alignItems: 'center', gap: 6, width: '100%',
              background: 'transparent', border: 'none', padding: 0, cursor: 'pointer',
              color: 'var(--dsw-alias-label-secondary, #888)', fontSize: 12, fontWeight: 600,
            },
          }, `${showProbeAdv ? '▾' : '▸'} ${t('probeAdvanced')}`),
          !showProbeAdv ? null : h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8, marginLeft: 16, paddingLeft: 12, borderLeft: '2px solid var(--dsw-elevation-stroke-color, var(--dsw-alias-label-secondary, #ddd))' } },
            h('label', { style: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' } },
              h('input', {
                type: 'number',
                min: 0,
                step: 1000,
                // 受控输入 + 本地草稿：每敲一下就落盘会把用户输入顶回旧值（服务端回写覆盖），
                // 结果是"输入框不听话"。失焦或回车才提交一次。
                value: pingDraft === null ? (Number(cfg.pingIntervalMs) || 0) : pingDraft,
                onChange: (e) => setPingDraft(e.target.value),
                onBlur: commitPingInterval,
                onKeyDown: (e) => { if (e.key === 'Enter') e.currentTarget.blur(); },
                style: { width: 120, padding: '4px 8px', borderRadius: 6, border: '1px solid var(--dsw-elevation-stroke-color, var(--dsw-alias-label-secondary, #ddd))', background: 'transparent', color: 'inherit' },
              }),
              t('pingInterval'),
            ),
            h('label', { style: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' } },
              h(Switch, { checked: cfg.pingSkipPaid !== false, onChange: (v) => patch({ pingSkipPaid: v }), label: '' }),
              t('pingSkipPaid'),
            ),
            // 探测体大小：太小（尤其是历史默认 1）会被一部分网关直接 400 拒绝，
            // 于是"能正常对话的模型"长期显示探测失败——这个值就是给那种情况留的旋钮。
            h('label', { style: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' } },
              h('input', {
                type: 'number',
                min: 1,
                max: 512,
                step: 1,
                value: pingTokensDraft === null ? (Number(cfg.pingMaxTokens) || 8) : pingTokensDraft,
                onChange: (e) => setPingTokensDraft(e.target.value),
                onBlur: commitPingTokens,
                onKeyDown: (e) => { if (e.key === 'Enter') e.currentTarget.blur(); },
                style: { width: 90, padding: '4px 8px', borderRadius: 6, border: '1px solid var(--dsw-elevation-stroke-color, var(--dsw-alias-label-secondary, #ddd))', background: 'transparent', color: 'inherit' },
              }),
              t('pingMaxTokens'),
            ),
            h('div', { style: { fontSize: 11, color: 'var(--dsw-alias-state-warn-primary, #c98a1b)' } }, t('pingCostWarn')),
            // 路由静默超时（issue #4）：跟周期探测是两回事，单独起一个小节，避免用户误以为
            // 是探测参数；且清空输入=不修改（不会静默把安全网关掉）。
            h('div', {
              style: {
                marginTop: 4, paddingTop: 8, fontSize: 12, fontWeight: 600,
                color: 'var(--dsw-alias-label-secondary, #888)',
                borderTop: '1px dashed var(--dsw-elevation-stroke-color, var(--dsw-alias-label-secondary, #ddd))',
              },
            }, t('routeTimeoutSection')),
            h('label', { style: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' } },
              h('input', {
                type: 'number',
                min: 0,
                max: ROUTE_TIMEOUT_MAX,
                step: 1000,
                value: idleTimeoutDraft === null ? cfgNum(cfg.routeIdleTimeoutMs, 300000) : idleTimeoutDraft,
                onChange: (e) => setIdleTimeoutDraft(e.target.value),
                onBlur: commitIdleTimeout,
                onKeyDown: (e) => { if (e.key === 'Enter') e.currentTarget.blur(); },
                style: { width: 120, padding: '4px 8px', borderRadius: 6, border: '1px solid var(--dsw-elevation-stroke-color, var(--dsw-alias-label-secondary, #ddd))', background: 'transparent', color: 'inherit' },
              }),
              t('routeIdleTimeout'),
            ),
            h('label', { style: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' } },
              h('input', {
                type: 'number',
                min: 0,
                max: ROUTE_TIMEOUT_MAX,
                step: 1000,
                value: stalledTimeoutDraft === null ? cfgNum(cfg.routeStalledTimeoutMs, 180000) : stalledTimeoutDraft,
                onChange: (e) => setStalledTimeoutDraft(e.target.value),
                onBlur: commitStalledTimeout,
                onKeyDown: (e) => { if (e.key === 'Enter') e.currentTarget.blur(); },
                style: { width: 120, padding: '4px 8px', borderRadius: 6, border: '1px solid var(--dsw-elevation-stroke-color, var(--dsw-alias-label-secondary, #ddd))', background: 'transparent', color: 'inherit' },
              }),
              t('routeStalledTimeout'),
            ),
          ),
        ),
        pickerOpen
          ? h(ModelPicker, {
              host,
              onClose: () => setPickerOpen(false),
              existing: cfg.queue.map((r) => `${r.provider}/${r.model}`),
              // F1 批量添加：勾选的条目按「先厂商、后组内序」追加; 已存在的防重复兜底
              onConfirm: async (selected) => {
                setPickerOpen(false);
                const clean = selected.filter((s) => !cfg.queue.some((r) => r.provider === s.provider && r.model === s.model));
                // reasoningEffort 原样落盘（'' / 缺省 = 不指定，见 state.js 的 normalizeQueue）
                if (clean.length) await writeQueue([...cfg.queue, ...clean]);
              },
            })
          : null,
        // 功能说明（淡化、与上方内容拉开距离）
        h(
          'div',
          {
            style: {
              marginTop: 20,
              paddingTop: 12,
              borderTop: '1px solid var(--dsw-elevation-stroke-color, transparent)',
              fontSize: 12,
              lineHeight: 1.7,
              color: 'var(--dsw-alias-label-secondary)',
              opacity: 0.65,
            },
          },
          h('div', null, t('aboutDesc')),
          h('div', { style: { marginTop: 2, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '2px 0' } },
            legendItem('ok', 'legendOk'),
            legendItem('warn', 'legendWarn'),
            legendItem('error', 'legendError'),
            legendItem('muted', 'legendMuted'),
          ),
          h('div', { style: { marginTop: 2 } }, t('aboutInfoHint')),
        ),
      );
    }

    const btnSmall = {
      fontSize: 12,
      padding: '2px 8px',
      borderRadius: 6,
      border: '1px solid var(--dsw-elevation-stroke-color, var(--dsw-alias-label-secondary, #ddd))',
      background: 'transparent',
      color: 'inherit',
      cursor: 'pointer',
    };

    // 禁用态必须显式置灰：Chromium 只在 default 外观下把 disabled 按钮渲染成灰色，
    // 这里 background/color 都是显式值，不手动降权的话箭头看起来仍是可点的。
    const btnSmallDisabled = {
      ...btnSmall,
      opacity: 0.4,
      cursor: 'not-allowed',
    };

    // ---------- 输入框芯片 ----------

    function Chip(props) {
      const host = props.host;
      const onOpenSettings = props.onOpenSettings;
      const [snap, setSnap] = React.useState(null);
      const [open, setOpen] = React.useState(false);
      // 相对时间（"12s前"）的刷新器：快照内容不变时 setSnap 会跳过更新，
      // 相对时间就会永久冻在某一次渲染上（显示"12s前"十分钟）。只在弹层打开时 tick：
      // 关闭时芯片只显示颜色，不需要刷新，也避免无谓重渲染触发宿主侧栏重算。
      const [, setClockTick] = React.useState(0);
      React.useEffect(() => {
        if (!open) return undefined;
        const id = setInterval(() => setClockTick((n) => n + 1), 5000);
        return () => clearInterval(id);
      }, [open]);
      // 点击切换后的即时反馈：成功与失败都必须可见。旧实现里 manualFailback 失败
      // 会返回 null 被静默吞掉，用户点完完全不知道发生了什么。
      const [flash, setFlash] = React.useState(null);
      // DOM 解析到的"当前模型名"与冻结后的"会话模型名"分开：
      // DOM 名跟着宿主按钮走——故障转移后宿主按钮（request/header 投影）会显示
      // 实际路由的模型，盲目跟随会把 P1 行（会话模型）显示成 P3 的模型。
      // lastUncoveredName 只在本会话未被覆盖（未切走）时更新 = 用户真正手选的名字；
      // 切走期间显示冻结值，切回 P1 后恢复跟随。
      const [sessionModelLabel, setSessionModelLabel] = React.useState(null); // null = 尚未从 DOM 解析到，语言无关的哨兵（不拿文案当哨兵）
      const [lastUncoveredName, setLastUncoveredName] = React.useState(null);
      const rootRef = React.useRef(null);
      // 弹层 portal 到 body 后的面板引用：外部点击判定要连它一起排除，
      // 否则点面板内部会被当成"外部点击"、面板还没响应就被关掉。
      const panelRef = React.useRef(null);
      // portal 模式下用 JS 量出来算的 fixed 坐标；null = 尚未测量（先隐藏避免闪位）。
      const [panelPos, setPanelPos] = React.useState(null);
      // react-dom 可用才 portal；否则退回原地 absolute 渲染（保底，不丢功能）。
      const canPortal = Boolean(ReactDOM) && typeof document !== 'undefined';
      // 悬浮自动展开：鼠标移到芯片上即展开，移开 180ms 后收起（移入面板会取消收起）；
      // 芯片与面板之间有 8px 间隙，用延时跨过，避免一路过缝隙就闪关。
      const hoverCloseTimer = React.useRef(null);
      const cancelHoverClose = () => { if (hoverCloseTimer.current) { clearTimeout(hoverCloseTimer.current); hoverCloseTimer.current = null; } };
      const scheduleHoverClose = () => { cancelHoverClose(); hoverCloseTimer.current = setTimeout(() => setOpen(false), 200); };
      React.useEffect(() => () => cancelHoverClose(), []);
      // 切换反馈的自动消失计时器（点完 2.6s 收掉提示条）
      const flashTimer = React.useRef(null);
      // DOM 取名函数存一份引用：点开弹层时要立刻重读一次，不能等 3s 轮询。
      const pullLabelRef = React.useRef(null);

      // 从内置模型选择按钮 title 解析当前会话模型名。识别要中英双兼容（大小写不敏感）：
      // 中文 title 形如「选择模型，当前 GLM-5.3-Flash · x0.06，推理等级 Default」，
      // 英文 aria-label 形如「Select model, current GLM-5.3-Flash」。
      React.useEffect(() => {
        const pull = () => {
          const pickNames = tAll('selectModelAria').map((s) => s.toLowerCase());
          const btn = Array.from(document.querySelectorAll('button')).find((x) => {
            // aria-label 是宿主稳定给出的「选择模型，当前 X」/「Select model, current X」，
            // 中英两套都认；title 只在有推理等级时才带「·」，不能只靠它，否则没有推理等级
            // 的模型（title 就是纯模型名）会被漏掉，DOM 兜底名一直取不到。
            const tip = String(x.title || '').toLowerCase();
            const aria = String(x.getAttribute('aria-label') || '').toLowerCase();
            return pickNames.some((s) => aria.includes(s) || tip.includes(s));
          });
          // aria-label 形如「选择模型，当前 X，推理等级 Y」/「Select model, current X」；title 形如「X · Y」
          const al = btn?.getAttribute('aria-label') || '';
          const ti = btn?.title || '';
          // 「当前/current」两种语言都试；中文分支的正则与原来逐字等价（全角逗号写成转义，避免表外中文）
          const curRe = new RegExp(`(?:${tAll('currentTag').map(escRe).join('|')}) ([^·,\uFF0C]+)`, 'i');
          const m = al.match(curRe) || ti.match(/^(.+?)\s*·/) || ti.match(/^([^·]+)/);
          if (!m) return;
          const next = m[1].trim();
          // 只在值真的变化时才写 state：无条件 setState 会让组件每 3 秒重渲染一次，
          // 而宿主侧栏（dsh-railist）订阅 DOM 变化后会把每次渲染当成一次新变更重算，导致重算不收敛刷屏。
          setSessionModelLabel((prev) => (prev === next ? prev : next));
        };
        pullLabelRef.current = pull;
        pull();
        const domTimer = setInterval(pull, 3000);
        return () => clearInterval(domTimer);
      }, []);

      const enabled = snap?.enabled;
      const entries = snap?.entries || [];
      // 位置口径（与宿主一致）：-1 = P1 槽（p1Follow 下 = 会话模型，不在队列里），
      // >=0 = config.queue 下标，UI 显示为 P{下标+2}。老宿主没有 -1 语义时按跟随兜底。
      const active = Number.isInteger(snap?.activeIndex)
        ? snap.activeIndex
        : ((snap?.p1Follow ?? true) ? -1 : 0);
      // 失效路由游标（activeIndex）表示"已经挂了、等下一级替换"，它会一直停在坏掉的那条；
      // 用户要看的却是"这一轮实际跑在哪条"。inFlightIndex 才是后者，缺省时退回旧字段。
      // 会话隔离：slot 组件由宿主按会话渲染（scope:'session'），props.sessionId 是当前
      // 会话。宿主下发了 per-session inFlight 映射时，就以它为准——映射里没有本会话
      // 意味着本会话尚未发过请求（未被覆盖），应显示 P1 跟随，绝不能退回全局
      // inFlightIndex：那是"最近任意会话"的值，别的会话切到过 P2 会污染这里的显示。
      // 只有旧宿主（没有 sessionInFlight 字段）才退回全局值。
      const hasSessionMap = props.sessionId !== undefined
        && snap?.sessionInFlight
        && typeof snap.sessionInFlight === 'object';
      const myInFlight = hasSessionMap
        && Number.isInteger(snap.sessionInFlight[props.sessionId])
        ? snap.sessionInFlight[props.sessionId]
        : undefined;
      // 手动切换目标：会话隔离后按本会话取（sessionManual），没有则回退全局镜像
      // （旧宿主/无会话上下文）。绝不让别的会话的手动目标污染本会话显示。
      const hasSessionManualMap = props.sessionId !== undefined
        && snap?.sessionManual
        && typeof snap.sessionManual === 'object';
      const myManual = hasSessionManualMap
        && Number.isInteger(snap.sessionManual[props.sessionId])
        ? snap.sessionManual[props.sessionId]
        : undefined;
      // 新会话隔离修复（2026-11-09）：宿主已按会话下发 sessionManual 映射时，
      // 本会话未命中就显示「无手动目标」，绝不回退全局镜像 snap.manualIndex——
      // 那是"最近任意会话"的手动切换，会话A手动切过 P3，新会话芯片就跟着跳 P3。
      // 只有旧宿主（没有 sessionManual 字段）才退回全局镜像。
      const manualTarget = myManual !== undefined
        ? myManual
        : !hasSessionManualMap && Number.isInteger(snap?.manualIndex) ? snap.manualIndex : undefined;
      const inFlight = myInFlight !== undefined ? myInFlight
        : manualTarget !== undefined ? manualTarget
        : hasSessionMap ? -1
        : Number.isInteger(snap?.inFlightIndex) ? snap.inFlightIndex : active;
      const effective = myInFlight !== undefined ? myInFlight
        : manualTarget !== undefined ? manualTarget
        : hasSessionMap ? -1
        : Number.isInteger(snap?.effectiveIndex) ? snap.effectiveIndex : inFlight;

      // P1 会话模型名的冻结与恢复：未覆盖（myInFlight<=0）时记下 DOM 名作为
      // "用户真正手选的会话模型"；被覆盖（切到 P2/P3）期间停更——此时 DOM 名
      // 已被宿主改写成实际路由模型，不能让它污染 P1 行显示。
      // 注意：必须放在 myInFlight 声明之后（const 暂时性死区，放前面会 ReferenceError
      // 导致整个芯片被错误边界摘掉）。
      React.useEffect(() => {
        const covered = Number.isInteger(myInFlight) && myInFlight > 0;
        if (!covered && sessionModelLabel) {
          setLastUncoveredName((prev) => (prev === sessionModelLabel ? prev : sessionModelLabel));
        }
      }, [myInFlight, sessionModelLabel]);
      // 宿主下发的会话模型（权威来源）：用户手选模型时宿主立即派发 session/event 更新，
      // 不依赖"下一次请求经过 P1"或 DOM 轮询，所以手动切换后 P1 行名立刻变。
      const hostSessionModel = snap?.sessionModelBySession && props.sessionId
        ? (snap.sessionModelBySession[props.sessionId] || null)
        : (snap?.sessionModel || null);
      const hostSessionModelName = hostSessionModel
        ? `${hostSessionModel.provider} / ${hostSessionModel.model}`
        : null;
      // 展示用的会话模型名：优先宿主快照，其次冻结的 DOM 名（老宿主回退）。
      const p1DisplayName = hostSessionModelName
        || ((Number.isInteger(myInFlight) && myInFlight > 0 && lastUncoveredName)
          ? lastUncoveredName
          : sessionModelLabel)
        || t('sessionModelUnknown');

      React.useEffect(() => {
        let alive = true;
        let timer = null;
        // 快轮询的"冷却预算"：活跃条件下每轮递减，快照有变化就重置。
        // 为什么需要这个上限：熔断/等待位这些"活跃"条件并不总会自己消解——
        // 粘滞模式下一次故障切换后 inFlightIndex 会**长期**停在 >=0（那是稳定态，
        // 不是进行中），半开的路由若没人去探也会一直挂着 half_open。旧实现把这些
        // 当成"永远 live"，于是芯片在稳态下永久 1 秒一次 RPC，而且用的是**全局**
        // inFlightIndex——任何一个会话切过一次，所有会话的芯片都跟着高频轮询。
        // 现在：活跃期最多快轮 20 次（约 20s），没新变化就回落到 5s。
        let fastBudget = 20;
        const tick = async () => {
          // 顺手重读一次 DOM 模型名（老宿主回退路径也靠它）
          if (pullLabelRef.current) pullLabelRef.current();
          let st = null;
          try {
            st = await host.getRuntimeSnapshot(props.sessionId);
          } catch (e) {
            console.warn('[fallback-queue] snapshot failed', e);
          }
          if (!alive) return;
          let changed = false;
          if (st) {
            setSnap((prev) => {
              changed = JSON.stringify(prev) !== JSON.stringify(st);
              return changed ? st : prev;
            });
          }
          if (changed) fastBudget = 20;
          // 本会话的实际路由（没有则退回 -1 = 未覆盖）。
          // 用全局 inFlightIndex 会把"别的会话切过"也算成本会话活跃。
          const myIdx = st && st.sessionInFlight && props.sessionId !== undefined
            && Number.isInteger(st.sessionInFlight[props.sessionId])
            ? st.sessionInFlight[props.sessionId]
            : -1;
          // 真正"还在动"的信号：请求已发出等结果、刚切换等确认、有路由非正常态。
          // 注意排除"稳在后备上"（myIdx>=0 但请求早已落账）——那是粘滞模式的常态。
          const active = Boolean(st) && (
            st.lastRequest?.state === 'sent'
            || Boolean(st.pendingConfirm)
            || st.probingAll === true
            || Boolean(st.probeStatus && Object.keys(st.probeStatus).length > 0)
            || st.entries?.some((e) => e.state === 'half_open' || e.state === 'open')
          );
          const fast = (active && fastBudget > 0) || open;
          if (fast && !changed) fastBudget -= 1;
          // 自适应轮询：活跃期 1s；稳态 5s。固定 5s 会让"切到 P2 了但指示器还显示 P1"
          // 最多僵 5 秒；固定 1s 则是稳态下无意义的 RPC 洪水。
          timer = setTimeout(tick, fast ? 1000 : 5000);
        };
        // open 进依赖 = 点开/收起弹层时立刻重跑一次 tick：
        // 用户手选模型后宿主早已更新状态，点开却要等下一次轮询才看到新名字（用户报"卡 3 秒以上"）。
        tick();
        return () => {
          alive = false;
          if (timer) clearTimeout(timer);
        };
      }, [host, open]);

      // 点击弹层外部自动关闭
      React.useEffect(() => {
        if (!open) return;
        const onDown = (e) => {
          // 面板 portal 到 body 后不再是 rootRef 的子节点，要单独放过 panelRef 内部点击。
          if (rootRef.current && rootRef.current.contains(e.target)) return;
          if (panelRef.current && panelRef.current.contains(e.target)) return;
          setOpen(false);
        };
        const onKey = (e) => {
          if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', onDown, true);
        document.addEventListener('keydown', onKey);
        return () => {
          document.removeEventListener('mousedown', onDown, true);
          document.removeEventListener('keydown', onKey);
        };
      }, [open]);

      // portal 模式定位：弹层被移到 body，脱离 composer 的裁剪/包含块（composer row 是
      // container-type:inline-size 容器，absolute/fixed 都会被它裁）。这里量徽章与面板实际
      // 尺寸算 fixed 坐标 + 视口夹取 + 上下翻转，窄窗口右侧/左侧都不会被切。
      React.useLayoutEffect(() => {
        if (!open || !canPortal) { setPanelPos(null); return undefined; }
        const compute = () => {
          const badge = rootRef.current;
          const panel = panelRef.current;
          if (!badge || !panel) return;
          const b = badge.getBoundingClientRect();
          const pw = panel.offsetWidth;
          const ph = panel.offsetHeight;
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const margin = 8; // 距视口边缘留白
          const gap = 8;    // 面板与徽章之间的呼吸间距
          // 水平：默认右对齐徽章右缘，越界再夹进视口
          let left = b.right - pw;
          if (left + pw > vw - margin) left = vw - margin - pw;
          if (left < margin) left = margin;
          // 垂直：默认放徽章上方（chip 在输入框底栏，上方空间更大）
          let top = b.top - gap - ph;
          if (top < margin) top = b.bottom + gap;                       // 上方放不下 → 翻到下方
          if (top + ph > vh - margin) top = Math.max(margin, vh - margin - ph); // 下方也放不下 → 贴底夹取
          setPanelPos((prev) => (prev && Math.abs(prev.left - left) < 0.5 && Math.abs(prev.top - top) < 0.5 ? prev : { left, top }));
        };
        compute();
        window.addEventListener('resize', compute);
        window.addEventListener('scroll', compute, true);
        return () => {
          window.removeEventListener('resize', compute);
          window.removeEventListener('scroll', compute, true);
        };
        // 面板内容变化（条数 / 探测进度 / flash 反馈）会改变高度，触发重算
      }, [open, canPortal, entries.length, snap?.probingAll, flash]);
      const p1Follow = snap?.p1Follow ?? true;
      const allTripped = entries.length > 0 && entries.every((e) => e.state === 'open');
      // 全熔断里只要有一条「探测已通过、只是冷却没到」，就不是死局：
      // 芯片/面板整片报红正是用户「2 个可用瞬间变全红」的来源，别把可恢复也画成死路。
      const anyRevivable = entries.some((e) => e.revivable === true);
      const halfOpen = entries.some((e) => e.state === 'half_open');
      // P1 的电路视图：新宿主下发 snap.p1（P1 = 会话模型，不在队列里，没有下标）；
      // 老宿主（p1Follow=false 或没这个字段）退回队列第一条。
      const p1Entry = (snap?.p1 && typeof snap.p1 === 'object')
        ? snap.p1
        : (p1Follow ? null : entries.find((x) => x.index === 0));
      // P1 是否就是当前生效位置（P1 槽 = -1；静态模式下 P1 = queue[0]）
      const activeIsP1 = p1Follow ? active < 0 : active === 0;
      const p1Active = p1Follow ? effective < 0 : effective === 0;
      // 「当前」应该指着**真正在服务的路由**，不是"下一轮会从哪起跑"（游标）。
      // 用户实测的困惑：P1–P5 全挂、P6 兜底答了话，面板却标着「当前 P1」、
      // 模型名还挂在大泡菜上，于是他以为 P1 在干活。这里用 lastRequest 的成功记录
      // 拿到真正接管的 P 位；没有证据（还没成功过）才退回游标口径。
      // 新会话隔离修复（2026-11-09）：宿主已按会话下发 sessionLastRequest 映射时，
      // 本会话未命中就代表本会话还没答过话——应显示 P1，绝不回退全局镜像
      // snap.lastRequest：那是"最近任意会话"的记录，会话A被切到 P3 后，新会话
      // 芯片就跟着显示 P3（但行为层没问题：发消息仍从 P1 起跑）。只有旧宿主
      // （没有 sessionLastRequest 字段）才退回全局镜像。
      const hasSessionLRMap = props.sessionId !== undefined
        && snap?.sessionLastRequest
        && typeof snap.sessionLastRequest === 'object';
      const scopedLR = hasSessionLRMap
        ? (snap.sessionLastRequest[props.sessionId] || null)
        : (props.sessionId && snap?.sessionLastRequest?.[props.sessionId]);
      const lastReq = scopedLR || (!hasSessionLRMap ? snap?.lastRequest : null) || null;
      const served = lastReq && lastReq.state === 'ok' && Number.isInteger(lastReq.index) ? lastReq : null;
      // P1 行对应的位置：p1Follow 下是 -1，静态模式下是队列 0（也画在 P1 行）。
      const p1Slot = p1Follow ? -1 : 0;
      const servedIdx = served ? served.index : null;
      const currentIdx = servedIdx !== null ? servedIdx : effective;
      const p1IsCurrent = servedIdx !== null ? servedIdx === p1Slot : p1Active;
      // 游标（下一轮从哪起跑）与"真正在服务的那条"不一致时，给起点行一个弱标记，
      // 让用户能同时看到两件事：现在谁在答、下一条会先找谁。
      const startHere = servedIdx !== null && servedIdx !== p1Slot && effective === p1Slot;
      // P1 已被顶掉（超时/限流失效）但仍在兜底——以 P1 自己的电路状态判定，
      // 而不是拿队列第一条（那是 P2）当 P1。
      const p1Leaning = Boolean(p1Entry && p1Entry.state !== 'closed');
      // 位置 → 显示名：-1 = P1 槽（p1Follow 下 = 会话模型，不在队列里）；
      // 队列下标 i 在 p1Follow 下显示为 P{i+2}（P2 起），静态模式下为 P{i+1}（P1 起）。
      // 曾把 p1Follow 下的下标 0 也当成 P1（迁就宿主一个下标两种身份的老 bug），
      // 结果标题把 P2 喊成 P1、行内却标在 P2——用户截图里"当前 P2、P1 行也亮"的分裂。
      const lbl = (idx) => (idx < 0 ? 'P1' : p1Follow ? `P${idx + 2}` : `P${idx + 1}`);
      // 芯片颜色 = **当前生效路由自己的健康**，不再是"你在不在 P1"。
      // 旧逻辑 tone = p1Active ? ok : warn，导致"切到 P3"必然变黄——用户把黄读成
      // "P3 有问题"，其实黄只说明"你离开了 P1"。一个颜色只能表达一件事，而用户要的是
      // 健康与前瞻："这条模型现在还靠谱吗、多久前确认过"。
      const now = Date.now();
      // 芯片颜色要跟"现在谁在答"走：P1 熔断但 P6 在兜底时，芯片不该是红的
      // （那正是用户看到的自相矛盾：回复正常、芯片却报警）。没有成功记录才退回游标。
      const effEntry = currentIdx < 0 ? p1Entry : entries.find((x) => x.index === currentIdx);
      const effHealth = healthOf(effEntry, snap, now);
      let label;
      let tone;
      if (!enabled) {
        label = 'P';
        tone = 'muted';
      } else if (allTripped) {
        label = 'P!';
        tone = anyRevivable ? 'warn' : 'error';
      } else {
        label = lbl(currentIdx);
        tone = effHealth.tone;
      }

      const routeOf = (idx) => {
        // P1 槽（p1Follow 下 = -1）就是会话模型；静态模式下 P1 = 队列第一条
        if (p1Follow ? idx < 0 : idx === 0) return t('sessionModelSuffix', { name: p1DisplayName });
        const e = entries.find((x) => x.index === idx);
        return e ? `${e.provider} / ${e.model}` : '—';
      };

      const toneColor = {
        ok: 'var(--dsw-alias-state-success-primary, #3a9e5f)',
        warn: 'var(--dsw-alias-state-warn-primary, #c98a1b)',
        error: 'var(--dsw-alias-state-error-primary, #c94141)',
        muted: 'var(--dsw-alias-label-secondary, #888)',
      }[tone];

      // 手动回切：把生效路由拉回 P1（p1Follow 下 = 当前会话模型）。
      // 「手动回切」模式下这是唯一的回去方式；其它模式也可用它提前结束粘滞。
      // 手动切换：把生效路由直接拉到指定位置（-1 = P1 槽，p1Follow 下即当前会话模型）。
      // 面板行点击走的就是这里；「手动回切」模式下这也是唯一的回去方式。
      const switchTo = async (idx) => {
        // 会话隔离：把当前会话 id 一并传给宿主，切换只在本会话生效。
        const r = await host.manualFailback(idx, props.sessionId);
        const st = await host.getRuntimeSnapshot(props.sessionId);
        if (st) setSnap(st);
        const name = lbl(idx);
        // manualFailback 的失败形态：返回 null（信封 ok:false）或裸值 {ok:false}
        const ok = r ? (r.ok === undefined ? true : Boolean(r.ok)) : false;
        // 切换成功只代表「游标动了」；能不能回话由 host 侧验证回执给出。
        // 所以成功不打勾：紧接着出现的验证行（验证中→结论）才是答案。
        // 失败要立刻说，因为它连游标都没动。
        setFlash(ok ? null : { tone: 'error', text: t('flashSwitchFailed', { label: name }) });
        if (flashTimer.current) clearTimeout(flashTimer.current);
        if (!ok) flashTimer.current = setTimeout(() => setFlash(null), 5000);
      };
      const failback = () => switchTo(-1);
      // P1 在 p1Follow 下就是「当前会话模型」——它的身份只能由宿主改。
      // 这里给一个捷径：定位宿主内置的「选择模型」按钮并替用户点开它。
      const openHostModelPicker = () => {
        const names = tAll('selectModelAria').map((x) => x.toLowerCase());
        const btn = Array.from(document.querySelectorAll('button')).find((x) => {
          const aria = String(x.getAttribute('aria-label') || '').toLowerCase();
          const tip = String(x.title || '').toLowerCase();
          return names.some((n) => aria.includes(n) || tip.includes(n));
        });
        btn?.click();
      };
      // 行内点击切换的通用 props（禁用 / 已在用时不响应；键盘可达）
      const rowSwitchProps = (active, idx, label) => {
        if (!enabled || active || typeof idx !== 'number') return {};
        return {
          role: 'button',
          tabIndex: 0,
          title: t('clickToSwitch', { label }),
          onClick: () => { void switchTo(idx); },
          onKeyDown: (ev) => {
            if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); void switchTo(idx); }
          },
        };
      };
      // 「恢复」：探测已经证明这条能回话，但熔断锁还锁着 → 用户点一下把它放出来。
      // 只在 revivable 时出现：其它情况给按钮等于把熔断变成摆设。
      const revive = async (idx, e) => {
        const r = await host.reviveRoute(idx, props.sessionId);
        const st = await host.getRuntimeSnapshot(props.sessionId);
        if (st) setSnap(st);
        const ok = r ? (r.ok === undefined ? true : Boolean(r.ok)) : false;
        setFlash({
          tone: ok ? 'ok' : 'error',
          text: ok
            ? t('flashRevived', { label: lbl(idx) })
            : t('flashReviveFailed', { label: lbl(idx) }),
        });
        if (flashTimer.current) clearTimeout(flashTimer.current);
        flashTimer.current = setTimeout(() => setFlash(null), ok ? 5000 : 6000);
      };
      const reviveButton = (e, idx) => (enabled && e?.revivable)
        ? h(
            'button',
            {
              // 行本身是"点击切换路由"，恢复按钮必须拦住冒泡，否则点恢复会顺手切过去。
              onClick: (ev) => { ev.stopPropagation(); void revive(idx, e); },
              onKeyDown: (ev) => { ev.stopPropagation(); },
              title: t('reviveTitle'),
              style: {
                flex: 'none',
                fontSize: 10,
                lineHeight: '14px',
                padding: '0 6px',
                borderRadius: 4,
                border: '1px solid var(--dsw-alias-state-warn-primary, #c98a1b)',
                background: 'transparent',
                color: 'var(--dsw-alias-state-warn-primary, #c98a1b)',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              },
            },
            t('reviveAction'),
          )
        : null;

      // ---------- 设计令牌（版本 A · 收敛版：跟随主题色 / 无背景染色 / 整体缩小） ----------
      // 强调色跟随当前主题品牌色；面板与行表面改用宿主不透明层色（更白、不发灰），深色主题自动适配。
      const ACC = 'var(--dsw-alias-brand-primary, #4f7cf7)';
      const ACC_G = ACC; // 纯色，不再用渐变
      const ACC_TINT = (pct) => `color-mix(in srgb, ${ACC} ${pct}%, transparent)`;
      // 折中派 B：贴合宿主弹层配色 token（半透明 specific-menu 底 + 毛玻璃 + 极轻阴影 + radius16 + 中性激活），保留当前紧凑尺寸与字号
      const SURFACE = 'linear-gradient(var(--dsw-specific-menu, rgba(248,249,250,.94)), var(--dsw-specific-menu, rgba(248,249,250,.94))), var(--dsw-alias-bg-layer-1, #ffffff)'; // 取宿主菜单同色，但不透明地铺在层色上：像宿主又不会透出底下的字/泛色
      const STROKE = 'var(--dsw-alias-border-l1, rgba(0,0,0,.06))';
      const NEUTRAL_ACTIVE = 'var(--dsw-alias-interactive-bg-hover, rgba(0,0,0,.05))';
      const mutedFg = 'var(--dsw-alias-label-secondary, #8a8798)';
      const idxChipStyle = (active) => ({
        flex: '0 0 auto', fontSize: 8.5, fontWeight: 750, letterSpacing: '.3px',
        padding: '1px 5px', borderRadius: 4, lineHeight: '11px',
        ...(active
          ? { background: ACC_G, color: '#fff' }
          : { background: NEUTRAL_ACTIVE, color: mutedFg }),
      });
      const currentPillStyle = () => ({
        flex: '0 0 auto', fontSize: 8.5, fontWeight: 650,
        color: 'var(--dsw-alias-label-primary, #1f2430)',
        background: NEUTRAL_ACTIVE, border: `1px solid ${STROKE}`,
        padding: '1px 6px', borderRadius: 999, lineHeight: '11px',
        whiteSpace: 'nowrap',
      });
      const rowCardStyle = (active) => ({
        display: 'flex', alignItems: 'center', gap: 6, padding: '6px 8px',
        borderRadius: 9, fontSize: 10.5, marginBottom: 4,
        border: `1px solid ${STROKE}`,
        background: active ? NEUTRAL_ACTIVE : 'transparent',
        transition: 'background .15s, border-color .15s',
      });
      // 面板底=宿主菜单同款「磨砂玻璃」材质：半透明 specific-menu 底 + 毛玻璃模糊 + panel 级阴影（与模型选择器下拉一致）
      const PANEL_BG = 'var(--dsw-menu-surface-fill, rgba(252,253,254,.7))';

      // 面板样式：portal 模式用 fixed + 量算坐标（面板在 body 顶层，不受 composer 裁剪）；
      // 拿不到 react-dom 时退回原位置 absolute，行为与原版一致。
      const panelStyle = canPortal
        ? {
            position: 'fixed',
            left: panelPos ? panelPos.left : 0,
            top: panelPos ? panelPos.top : 0,
            visibility: panelPos ? 'visible' : 'hidden',
            minWidth: 'min(280px, calc(100vw - 16px))',
            maxWidth: 'calc(100vw - 16px)',
            borderRadius: 16,
            border: 0,
            background: PANEL_BG,
            backdropFilter: 'var(--dsw-menu-backdrop-filter, blur(40px) saturate(150%))',
            WebkitBackdropFilter: 'var(--dsw-menu-backdrop-filter, blur(40px) saturate(150%))',
            boxShadow: 'var(--dsw-elevation-panel, 0 0 0 .5px rgba(0,0,0,.04),0 3px 8px 0 rgba(0,0,0,.04),0 0 20px 0 rgba(0,0,0,.05))',
            zIndex: 9999,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }
        : {
            position: 'absolute',
            bottom: 'calc(100% + 10px)',
            right: 0,
            minWidth: 'min(280px, calc(100vw - 16px))',
            maxWidth: 'calc(100vw - 16px)',
            borderRadius: 16,
            border: 0,
            background: PANEL_BG,
            backdropFilter: 'var(--dsw-menu-backdrop-filter, blur(40px) saturate(150%))',
            WebkitBackdropFilter: 'var(--dsw-menu-backdrop-filter, blur(40px) saturate(150%))',
            boxShadow: 'var(--dsw-elevation-panel, 0 0 0 .5px rgba(0,0,0,.04),0 3px 8px 0 rgba(0,0,0,.04),0 0 20px 0 rgba(0,0,0,.05))',
            zIndex: 30,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          };
      const portalPanel = (node) => (canPortal ? ReactDOM.createPortal(node, document.body) : node);

      return h(
        'div',
        { ref: rootRef, style: { position: 'relative', display: 'inline-flex' } },
        h(
          'button',
          {
            className: 'fq-badge',
            onClick: () => setOpen((v) => !v),
            onMouseEnter: () => { cancelHoverClose(); setOpen(true); },
            onMouseLeave: () => { if (open) scheduleHoverClose(); },
            title: `${t('failoverTitle')} · ${lbl(currentIdx)} ${effHealth.text}${effHealth.detail ? ` · ${effHealth.detail}` : ''}`,
            'aria-label': t('failoverTitle'),
            style: {
              position: 'relative',
              width: 26,
              height: 26,
              borderRadius: 8,
              border: '1px solid var(--dsw-elevation-stroke-color, var(--dsw-alias-label-secondary, #ddd))',
              background: 'var(--dsw-alias-bg-base, transparent)',
              color: 'inherit',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
              lineHeight: '24px',
              padding: 0,
              transition: 'border-color .15s, box-shadow .15s',
              // 悬停/点开光环（瞬态，对齐 icon-styles.md）：非 open 时不写内联 boxShadow，交由 .fq-badge:hover CSS 生效
              // 注意：不能用 `${toneColor}33` 拼 8 位 hex——toneColor 是 var() 表达式，token 替换后与 33 相邻是非法声明，整条 box-shadow 会被丢弃
              '--fq-dot-color': toneColor,
              boxShadow: open ? `0 0 0 2px color-mix(in srgb, ${toneColor} 20%, transparent)` : undefined,
            },
          },
          label,
          // 右上角健康状态小圆点（常亮静止；禁用态半透明）
          h('span', {
            className: enabled === false ? 'fq-dot fq-dot-off' : 'fq-dot',
          }),
        ),
        open
          ? portalPanel(h(
              'div',
              {
                ref: panelRef,
                style: panelStyle,
                onMouseEnter: cancelHoverClose,
                onMouseLeave: scheduleHoverClose,
              },
              // 标题行（版本 A：紫色闪电图标 + 标题 + 状态胶囊）
              h(
                'div',
                {
                  style: {
                    padding: '6px 11px 4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  },
                },
                h(
                  'div',
                  { style: { display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 } },
                  h(
                    'span',
                    {
                      style: {
                        width: 16, height: 16, borderRadius: 5, background: NEUTRAL_ACTIVE, flex: 'none',
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      },
                    },
                    h('svg', { width: 9, height: 9, viewBox: '0 0 24 24', fill: 'none' },
                      h('path', { d: 'M13 2L4.5 13.5H11L10 22L19.5 9.5H12.5L13 2Z', fill: 'var(--dsw-alias-brand-primary, #4f7cf7)' })),
                  ),
                  h('span', { style: { fontSize: 11.5, fontWeight: 600, letterSpacing: '.2px', whiteSpace: 'nowrap' } }, t('failoverTitle')),
                ),
                !enabled
                  ? h('span', {
                      style: {
                        fontSize: 9.5, fontWeight: 600, color: mutedFg, whiteSpace: 'nowrap',
                        background: 'var(--dsw-elevation-stroke-color, #f1f0f5)',
                        padding: '2px 7px', borderRadius: 999,
                      },
                    }, t('badgeDisabled'))
                  : allTripped
                    ? h(Badge, { tone: anyRevivable ? 'warn' : 'error' },
                        anyRevivable ? t('badgeTrippedRevivable') : t('badgeAllTripped'))
                    : h(Badge, { tone: effHealth.tone }, t('badgeCurrent', { label: lbl(currentIdx) })),
              ),
              // 紫色渐变细分隔线
              h('div', { style: { height: 1, margin: '0 9px', background: 'var(--dsw-alias-border-l1)' } }),
              // 面板顶部不再放独立提示行：探测结果 / 切换失败都并到底部工具条左侧，
              // 「上一轮真实请求」那行用户明确说没必要，已删除（面板空间留给路由本身）。
              // 队列条目
              h(
                'div',
                { style: { padding: '5px 7px 2px', display: 'flex', flexDirection: 'column' } },
                h('div', {
                    key: 'p1-row',
                    ...(enabled && !p1IsCurrent
                      ? rowSwitchProps(false, p1Follow ? -1 : 0, 'P1')
                      : enabled && p1Follow
                        ? {
                            role: 'button',
                            tabIndex: 0,
                            title: t('p1PickModel'),
                            onClick: () => openHostModelPicker(),
                            onKeyDown: (ev) => {
                              if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openHostModelPicker(); }
                            },
                          }
                        : {}),
                    style: {
                      ...rowCardStyle(p1IsCurrent),
                      cursor: enabled && (p1Follow || !p1IsCurrent) ? 'pointer' : 'default',
                    },
                  },
                  h('span', { style: idxChipStyle(p1IsCurrent) }, 'P1'),
                  h('span', { style: { flex: 1, minWidth: 0, display: 'flex', alignItems: 'baseline', gap: 5 } },
                    h('span', { style: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 520, opacity: p1IsCurrent ? 1 : 0.75 } },
                      p1DisplayName),
                    p1Follow
                      ? h('span', { style: { flex: '0 0 auto', fontSize: 9, color: mutedFg } }, t('sessionModelSuffix', { name: '' }))
                      : null,
                    // P1 的档位优先用**宿主物化的真实值**（snap.p1.effort）——那是这一轮
                    // 真正发出去的档位，最可信。宿主还没跑过请求时退回"该模型声明的默认档"
                    // （虚线胶囊），让每一行都有档位可看，而不是 P1 孤零零没有档位。
                    p1Entry && p1Entry.effort
                      ? effortBadge(p1Entry.effort, t('effortPanelTitle', { name: p1DisplayName }))
                      : (hostSessionModel
                          ? h(EffortBadgeLive, {
                              host,
                              provider: hostSessionModel.provider,
                              model: hostSessionModel.model,
                              effort: '',
                              name: p1DisplayName,
                            })
                          : null)),
                  p1IsCurrent
                    ? h('span', { style: currentPillStyle() }, t('currentTag'))
                    : (startHere ? h('span', { style: { fontSize: 8, color: mutedFg, opacity: 0.8 } }, t('startTag')) : null),
                  // 没有 P1 视图（还没发过消息、拿不到会话模型）时不能写"正常"：
                  // 那是在替一条从未验证过的路由打包票。
                  healthBadge(p1Entry, snap, now) || h(Badge, { tone: 'muted' }, t('healthUnprobed')),
                  reviveButton(p1Entry, p1Follow ? -1 : 0),
                  probeBadge(hostSessionModel ? snap?.probeStatus?.[`${hostSessionModel.provider}\u0000${hostSessionModel.model}`] : null),
                  circuitInfoIcon(p1Entry, snap),
                  ),
                ...(entries.length === 0
                  ? [h('div', { key: 'empty', style: { padding: '6px 4px', fontSize: 10, color: 'var(--dsw-alias-label-secondary)' } }, t('noFallbacks'))]
                  : entries.map((e) => {
                      // 队列下标就是生效位置，直接比（p1Follow 下 e.index===0 是 P2，不再排除）
                      const isActive = servedIdx !== null ? servedIdx === e.index : effective === e.index;
                      const startHereRow = servedIdx !== null && servedIdx !== e.index && effective === e.index;
                      return h(
                        'div',
                        {
                          key: e.index,
                          ...rowSwitchProps(isActive, e.index, lbl(e.index)),
                          style: {
                            ...rowCardStyle(isActive),
                            cursor: enabled && !isActive ? 'pointer' : 'default',
                          },
                        },
                        h('span', { style: idxChipStyle(isActive) }, `P${e.index + (p1Follow ? 1 : 0) + 1}`),
                        h('span', { style: { flex: 1, minWidth: 0, opacity: isActive ? 1 : 0.8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 4 } },
                          h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 520 } }, `${e.provider} / ${e.model}`),
                          // 档位胶囊：**每条路由都显示**。显式配置→实心胶囊（你选的），
                          // 没配置但模型有默认档→虚线「默认·xxx」，没推理能力→「无档位」。
                          // 只显示显式值的话，用户看到的是"这些模型都没有档位"，那是错的。
                          h(EffortBadgeLive, {
                            host,
                            provider: e.provider,
                            model: e.model,
                            effort: e.reasoningEffort,
                            name: `${e.provider} / ${e.model}`,
                          }),
                          paidBadge(e.paid),
                        ),
                        isActive
                          ? h('span', { style: currentPillStyle() }, t('currentTag'))
                          : (startHereRow ? h('span', { style: { fontSize: 8, color: mutedFg, opacity: 0.8 } }, t('startTag')) : null),
                        probeBadge(snap?.probeStatus?.[`${e.provider}\u0000${e.model}`]),
                        healthBadge(e, snap, Date.now()),
                        reviveButton(e, e.index),
                        circuitInfoIcon(e, snap),
                      );
                    })),
              ),
              // 底部工具条：左侧放探测结果/切换反馈（同一行、紧挨按钮左侧，不再单开一行），
              // 无反馈时退回「最近切换」；右侧是切回 P1 / 探测全部 / 设置。
              h(
                'div',
                {
                  style: {
                    padding: '4px 11px 6px',
                    borderTop: '1px solid var(--dsw-alias-border-l1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    fontSize: 9.5,
                    color: 'var(--dsw-alias-label-secondary)',
                  },
                },
                // 左槽：优先显示探测/切换反馈（就地反馈），否则显示最近切换。
                flash
                  ? h(
                      'span',
                      {
                        style: {
                          flex: '1 1 auto',
                          minWidth: 0,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          fontWeight: 600,
                          color: flash.tone === 'ok'
                            ? 'var(--dsw-alias-state-success-primary, #3a9e5f)'
                            : 'var(--dsw-alias-state-error-primary, #c94141)',
                        },
                        title: (flash.tone === 'ok' ? '✓ ' : '✕ ') + flash.text,
                      },
                      (flash.tone === 'ok' ? '✓ ' : '✕ ') + flash.text,
                    )
                  : (served
                    // 有真实成功记录时，这一行先说"上一轮到底谁答的"——用户实测的困惑：
                    // P1–P5 全挂、P6 兜底答了话，底部却只写"无切换记录"，于是他以为
                    // 是 P1 在干活（连模型自述都是 P1 的名字，因为它看到的就是 P1 的模型名）。
                    ? h('span', {
                        style: { flex: '1 1 auto', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 500 },
                        title: t(served.skipped ? 'reqServed' : 'reqServedDirect', {
                          label: lbl(servedIdx), n: served.skipped || 0,
                          ago: fmtAge(Math.max(0, now - (served.settledAt || served.at))),
                        }),
                      }, t(served.skipped ? 'reqServed' : 'reqServedDirect', {
                        label: lbl(servedIdx), n: served.skipped || 0,
                        ago: fmtAge(Math.max(0, now - (served.settledAt || served.at))),
                      }))
                    : (() => {
                      // from===to 是空操作（老宿主会记），不显示成"P2 → P2"
                      // 会话隔离：优先本会话的最近切换（sessionLastSwitch）。
                      // 新会话隔离修复（2026-11-09）：宿主已下发映射时本会话未命中
                      // 就显示「无切换记录」，不回退全局镜像 snap.lastSwitch——
                      // 那是别的会话的切换，只有旧宿主才回退全局。
                      const hasSwMap = props.sessionId !== undefined
                        && snap?.sessionLastSwitch
                        && typeof snap.sessionLastSwitch === 'object';
                      const sw = hasSwMap
                        ? (snap.sessionLastSwitch[props.sessionId] || null)
                        : ((props.sessionId && snap?.sessionLastSwitch?.[props.sessionId])
                          || snap?.lastSwitch);
                      return h('span', { style: { flex: '1 1 auto', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } },
                        sw && sw.from !== sw.to
                          ? t('recentSwitch', { from: lbl(sw.from), to: lbl(sw.to) })
                          : t('noSwitchRecord'));
                    })()),
                h(
                  'div',
                  { style: { display: 'flex', alignItems: 'center', gap: 6, flex: 'none' } },
                  // 已经在 P1 就不给"切回 P1"按钮（-1/静态 0 都算在 P1）
                  enabled && !p1IsCurrent
                    ? h(
                        'button',
                        {
                          onClick: failback,
                          title: t('failbackTitle'),
                          style: {
                            fontSize: 11,
                            padding: '3px 10px',
                            borderRadius: 6,
                            border: '1px solid var(--dsw-alias-brand-primary, #4f7cf7)',
                            background: 'transparent',
                            color: 'var(--dsw-alias-brand-primary, #4f7cf7)',
                            cursor: 'pointer',
                          },
                        },
                        // 只有不在 P1 时才显示按钮：已在 P1 跟随再给"切回"就自相矛盾
                        t('failbackAction'),
                      )
                    : null,
                  // F4：chip 面板手动探测全部
                  (enabled && entries.length > 0)
                    ? h(
                        'button',
                        {
                          // 旧实现 void host.pingAll().then(空)：探测失败（例如必修 1 的
                          // 参数不匹配被网关拒绝）整条链被 void 吞掉，面板毫无反应，
                          // 用户以为"探过了、没事"。现在把失败摆到面板的 flash 条上。
                          // 再一版：成功也必须有回执。旧注释说"徽章会自己刷新"，
                          // 但徽章色不变时用户无法区分"没反应"和"反应了但没变化"
                          // （用户实测：「有反应，但好像也没去测试，完全确定不了」）。
                          onClick: () => {
                            void host.pingAll(props.sessionId).then(async (r) => {
                              if (r?.ok && Array.isArray(r.results)) {
                                setFlash({
                                  tone: 'ok',
                                  text: probeSummary(r.results),
                                });
                                if (flashTimer.current) clearTimeout(flashTimer.current);
                                flashTimer.current = setTimeout(() => setFlash(null), 5000);
                                // 立刻拉一次快照：探测会把「可恢复」证据写进电路，
                                // 不刷新的话行颜色和「恢复」按钮要等下一拍轮询（最长 5s），
                                // 看起来就像"探测完了但什么都没变"。
                                const st = await host.getRuntimeSnapshot(props.sessionId);
                                if (st) setSnap(st);
                                return;
                              }
                              const reason = r?.reason || 'unknown';
                              setFlash({
                                tone: 'error',
                                text: t('probeAllFailed', {
                                  reason: PROBE_REASON_KEYS[reason] ? t(PROBE_REASON_KEYS[reason]) : reason,
                                }),
                              });
                              if (flashTimer.current) clearTimeout(flashTimer.current);
                              flashTimer.current = setTimeout(() => setFlash(null), 6000);
                            });
                          },
                          disabled: snap?.probingAll === true,
                          title: snap?.probingAll === true
                            ? t('probingAll', { done: snap?.probingDone ?? 0, total: snap?.probingTotal || entries.length })
                            : t('probeAll'),
                          style: {
                            fontSize: 11,
                            padding: '3px 10px',
                            borderRadius: 6,
                            border: '1px solid var(--dsw-elevation-stroke-color, var(--dsw-alias-label-secondary, #ddd))',
                            background: 'transparent',
                            color: 'inherit',
                            cursor: snap?.probingAll === true ? 'not-allowed' : 'pointer',
                            opacity: snap?.probingAll === true ? 0.5 : 1,
                          },
                        },
                        snap?.probingAll === true
                          ? t('probingAll', { done: snap?.probingDone ?? 0, total: snap?.probingTotal || entries.length })
                          : t('probeAll'),
                      )
                    : null,
                  onOpenSettings
                    ? h(
                        'button',
                        {
                          onClick: onOpenSettings,
                          style: {
                            fontSize: 11,
                            padding: '3px 10px',
                            borderRadius: 6,
                            border: '1px solid var(--dsw-elevation-stroke-color, var(--dsw-alias-label-secondary, #ddd))',
                            background: 'transparent',
                            color: 'inherit',
                            cursor: 'pointer',
                          },
                        },
                        t('settings'),
                      )
                    : null,
                ),
              ),
            ))
          : null,
      );
    }

    // ---------- 装配 ----------

    // ---------- Typert Remote 契约（SRC fallback：host 侧 Service 无 strict schema，client 描述符走最小 strict codec） ----------

    const jsonCodec = (sym) => ({ mode: 'strict', typeSymbol: sym, create: () => ({}) });

    const TYPERT_REMOTE = {
      package: 'dsh-model-fallback-queue',
      descriptors: [
        {
          id: 'dsh-model-fallback-queue#dsh-model-fallback-queue/snapshot',
          service: 'FallbackQueueService',
          namespace: 'dsh-model-fallback-queue',
          method: 'snapshot',
          invocation: { kind: 'direct' },
          // sessionId：P1 槽按调用方会话取（不传 = 无会话上下文，宿主退回全局镜像）。
          // 参数表必须与实现/调用点**同时**有这一个可选实参：旧 bug 是声明成 1 个
          // 而调用点传 0 个，网关按声明校验实参个数，每次调用都被拒。
          parameters: [
            { name: 'sessionId', wire: 'sessionId', source: 'json', codec: jsonCodec('dsh-model-fallback-queue#SessionId') },
          ],
          result: { mode: 'src-json' },
        },
        {
          id: 'dsh-model-fallback-queue#dsh-model-fallback-queue/probe',
          service: 'FallbackQueueService',
          namespace: 'dsh-model-fallback-queue',
          method: 'probe',
          invocation: { kind: 'direct' },
          parameters: [{ name: 'index', wire: 'index', source: 'json', codec: jsonCodec('dsh-model-fallback-queue#Index') }],
          result: { mode: 'src-json' },
        },
        {
          id: 'dsh-model-fallback-queue#dsh-model-fallback-queue/manualFailback',
          service: 'FallbackQueueService',
          namespace: 'dsh-model-fallback-queue',
          method: 'manualFailback',
          invocation: { kind: 'direct' },
          parameters: [
            { name: 'index', wire: 'index', source: 'json', codec: jsonCodec('dsh-model-fallback-queue#Index') },
            { name: 'sessionId', wire: 'sessionId', source: 'json', codec: jsonCodec('dsh-model-fallback-queue#SessionId') },
          ],
          result: { mode: 'src-json' },
        },
        {
          id: 'dsh-model-fallback-queue#dsh-model-fallback-queue/getQueue',
          service: 'FallbackQueueService',
          namespace: 'dsh-model-fallback-queue',
          method: 'getQueue',
          invocation: { kind: 'direct' },
          parameters: [],
          result: { mode: 'src-json' },
        },
        {
          id: 'dsh-model-fallback-queue#dsh-model-fallback-queue/setQueue',
          service: 'FallbackQueueService',
          namespace: 'dsh-model-fallback-queue',
          method: 'setQueue',
          invocation: { kind: 'direct' },
          parameters: [{ name: 'queue', wire: 'queue', source: 'json', codec: jsonCodec('dsh-model-fallback-queue#Queue') }],
          result: { mode: 'src-json' },
        },
        // F4：探测全部（6th method）
        {
          id: 'dsh-model-fallback-queue#dsh-model-fallback-queue/pingAll',
          service: 'FallbackQueueService',
          namespace: 'dsh-model-fallback-queue',
          method: 'pingAll',
          invocation: { kind: 'direct' },
          // ⚠️ 声明与实现、调用点三者必须同时是"一个可选实参"。曾声明成
          // [{name:'opts',...}] 而三个调用点全都不传参，网关按声明校验实参个数，
          // 于是每次点「探测全部」都被拒：
          //   client api: ...expected 1 argument(s), got 0
          // 现在参数是 sessionId（P1 槽按发起方会话取），调用点一律显式传
          // （无会话上下文时传 undefined），个数始终对齐。
          parameters: [
            { name: 'sessionId', wire: 'sessionId', source: 'json', codec: jsonCodec('dsh-model-fallback-queue#SessionId') },
          ],
          result: { mode: 'src-json' },
        },
        // F4'：设置页探测全部（只探队列、排除 P1）。与 pingAll 拆成两个方法，
        // 避免设置页与芯片面板共用同一 RPC 时口径互相污染。
        // sessionId 形参与 pingAll 同签名（设置页没有会话上下文，传 undefined 即可）。
        {
          id: 'dsh-model-fallback-queue#dsh-model-fallback-queue/pingQueue',
          service: 'FallbackQueueService',
          namespace: 'dsh-model-fallback-queue',
          method: 'pingQueue',
          invocation: { kind: 'direct' },
          parameters: [
            { name: 'sessionId', wire: 'sessionId', source: 'json', codec: jsonCodec('dsh-model-fallback-queue#SessionId') },
          ],
          result: { mode: 'src-json' },
        },
        // 「立即恢复」：探测已通过、却仍锁在熔断冷却里的路由 → 降为半开放出来。
        // 由面板行内的「恢复」按钮触发；安全性由后端 reviveRoute 校验证据。
        {
          id: 'dsh-model-fallback-queue#dsh-model-fallback-queue/reviveRoute',
          service: 'FallbackQueueService',
          namespace: 'dsh-model-fallback-queue',
          method: 'reviveRoute',
          invocation: { kind: 'direct' },
          parameters: [
            { name: 'index', wire: 'index', source: 'json', codec: jsonCodec('dsh-model-fallback-queue#Index') },
            { name: 'sessionId', wire: 'sessionId', source: 'json', codec: jsonCodec('dsh-model-fallback-queue#SessionId') },
          ],
          result: { mode: 'src-json' },
        },
        // 推理档位查询：给设置页/添加对话框的档位下拉用。
        // ⚠️ 参数表必须与实现签名严格一致（provider, model 两个实参、都是 string）：
        // 网关按声明校验实参个数，历史上 pingAll 就因为声明 1 个而调用点传 0 个被全拒。
        {
          id: 'dsh-model-fallback-queue#dsh-model-fallback-queue/modelEfforts',
          service: 'FallbackQueueService',
          namespace: 'dsh-model-fallback-queue',
          method: 'modelEfforts',
          invocation: { kind: 'direct' },
          parameters: [
            { name: 'provider', wire: 'provider', source: 'json', codec: jsonCodec('dsh-model-fallback-queue#Provider') },
            { name: 'model', wire: 'model', source: 'json', codec: jsonCodec('dsh-model-fallback-queue#Model') },
          ],
          result: { mode: 'src-json' },
        },
      ],
    };

    return {
      // 注意：remote.models 不能写进 inject——inject 是「必需服务」，缺一个整插件不激活。
      // 0.2.x 宿主没有 models 命名空间（只有 session/settings/…），写死会让插件在旧宿主上直接消失。
      inject: ['slots', 'remote', 'remote.settings', 'remote.session'],
      async apply(ctx) {
        // 挂载自己的 Remote namespace，然后在内层 ctx.inject 里拿 remote.dsh-model-fallback-queue face
        const disposeRemote = await ctx.remote.$mount(TYPERT_REMOTE);
        ctx.effect(() => () => { void disposeRemote(); }, 'fallback-queue remote mount');
        // session face 供 ModelPicker 拉模型目录（旧宿主数据源）
        window.__fallbackQueueSession = ctx.remote.session;
        // DSH 0.3.0-rc.1 起模型目录从 session 命名空间迁到 models：remote.session.modelCatalog()
        // 已被移除，官方升级指南要求改用 remote.models.catalog()（返回结构 ModelCatalog 与旧的一致）。
        // 用 ctx.get 软取：没有就留 undefined，ModelPicker 自动回退到 session.modelCatalog。
        // 存成解析函数而不是快照——宿主可能在我们的 apply 之后才挂上 models 命名空间。
        window.__fallbackQueueResolveModels = () => { try { return ctx.get?.('remote.models'); } catch { return undefined; } };
        window.__fallbackQueueModels = window.__fallbackQueueResolveModels();
        await ctx.inject(
          ['slots', 'remote', 'remote.settings', 'remote.dsh-model-fallback-queue'],
          (rctx) => registerSlots(rctx, rctx.remote?.['dsh-model-fallback-queue']),
        );
      },
    };

    // typert face 的返回值可能是 {ok,value} 信封，也可能是裸值（取决于 result codec）。
    // 统一拆一次：成功取 value，失败/异常取 null。
    function unwrapEnvelope(r) {
      if (r && typeof r === 'object' && 'ok' in r) return r.ok ? (r.value ?? null) : null;
      return r ?? null;
    }

    function registerSlots(ctx, rpcFace) {
        // 健康圆点样式：常亮静止、零动画（幂等注入一次）。动画版实测 GPU 常驻 +12~27 点，已废弃。
        if (!document.getElementById('fq-dot-style')) {
          const st = document.createElement('style');
          st.id = 'fq-dot-style';
          st.textContent = `
            .fq-dot{position:absolute;top:-2px;right:-2px;width:5px;height:5px;border-radius:50%;
              background:var(--fq-dot-color,#22c55e);border:1.5px solid var(--dsw-alias-bg-overlay,#fff);}
            .fq-dot-off{opacity:.6;}
            .fq-badge:hover{box-shadow:0 0 0 2px color-mix(in srgb, var(--fq-dot-color) 20%, transparent);}
            /* ---- 自绘档位下拉（替代原生 select，展开列表由系统渲染不吃主题） ---- */
            /* 触发按钮：普通 button，全 token 派生；compact 档给添加对话框行内用 */
            .fq-eselect{display:inline-flex;align-items:center;gap:4px;max-width:120px;text-align:left;
              font-size:11px;line-height:16px;padding:1px 6px;border-radius:6px;
              border:1px solid var(--dsw-alias-border-l2,var(--dsw-elevation-stroke-color));
              background:transparent;color:var(--dsw-alias-label-secondary);
              cursor:pointer;transition:border-color .15s ease,color .15s ease,background .15s ease;}
            .fq-eselect:hover,.fq-eselect.is-open{border-color:var(--dsw-alias-brand-primary);
              color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-interactive-bg-hover,transparent);}
            .fq-eselect-compact{font-size:11px;line-height:16px;padding:1px 6px;max-width:96px;border-radius:6px;}
            /* disabled 提示（无档位/查询中/失败）更像行内小徽标：无框无底、跟随 label-secondary */
            .fq-eselect.is-disabled{font-size:10.5px;line-height:14px;padding:0;border:0;background:transparent;
              color:var(--dsw-alias-label-secondary);opacity:.75;cursor:default;}
            .fq-eselect.is-disabled:hover{border:0;}
            .fq-eselect-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;}
            .fq-eselect-chev{flex:none;font-size:10px;color:var(--dsw-alias-label-tertiary);transition:transform 160ms ease;}
            .fq-eselect-chev.is-open{transform:rotate(180deg);}
            /* 弹层：portal 到 body（z 高于面板 9999），宿主菜单同款三层表面 */
            .fq-selpop{position:fixed;z-index:10000;border-radius:12px;isolation:isolate;overflow:hidden;
              box-shadow:var(--dsw-elevation-panel,0 0 0 .5px rgba(0,0,0,.04),0 3px 8px 0 rgba(0,0,0,.04),0 0 20px 0 rgba(0,0,0,.05));}
            .fq-selpop-layer{position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none;}
            .fq-selpop-backing{background:transparent;}
            html[data-platform='darwin'] .fq-selpop-backing{background:var(--dsw-alias-bg-base);}
            .fq-selpop-material{background:var(--dsw-menu-surface-fill,var(--dsw-alias-bg-layer-1,rgba(252,253,254,.7)));
              backdrop-filter:var(--dsw-menu-backdrop-filter,blur(40px) saturate(150%));}
            .fq-selpop-list{position:relative;box-sizing:border-box;display:flex;flex-direction:column;gap:0;padding:4px;max-height:min(320px,calc(100vh - 16px));overflow:auto;}
            .fq-selpop-item{display:flex;align-items:center;min-height:30px;padding:5px 8px;border:0;border-radius:8px;
              background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:18px;
              text-align:left;cursor:pointer;white-space:nowrap;}
            .fq-selpop-item:hover{background:var(--dsw-alias-interactive-bg-hover);}
            .fq-selpop-item.is-on{color:var(--dsw-alias-brand-primary);font-weight:600;}
            .fq-selpop-item:focus-visible{outline:1px solid var(--dsw-alias-brand-primary);outline-offset:-1px;}
            /* ---- 自绘复选框/单选框（appearance:none 自绘外观，保留原生语义） ---- */
            .fq-cb,.fq-radio{appearance:none;-webkit-appearance:none;flex:none;width:16px;height:16px;
              margin:0;border-radius:5px;border:1.5px solid var(--dsw-alias-border-l3);
              background:var(--dsw-alias-bg-layer-1);cursor:pointer;position:relative;
              transition:border-color .15s ease,background .15s ease;}
            .fq-radio{border-radius:50%;}
            .fq-cb:hover:not(:disabled),.fq-radio:hover:not(:disabled){border-color:var(--dsw-alias-brand-primary);}
            .fq-cb:checked,.fq-radio:checked{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);}
            .fq-cb:checked::after{content:'';position:absolute;left:4.5px;top:1.5px;width:4px;height:8px;
              border:2px solid var(--dsw-alias-label-primary-foreground,#fff);border-width:0 2px 2px 0;
              transform:rotate(45deg);}
            .fq-radio:checked::after{content:'';position:absolute;left:4.5px;top:4.5px;width:5px;height:5px;
              border-radius:50%;background:var(--dsw-alias-label-primary-foreground,#fff);}
            .fq-cb:focus-visible,.fq-radio:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px;}
            .fq-cb:disabled,.fq-radio:disabled{opacity:.35;cursor:not-allowed;}`;
          document.head.appendChild(st);
        }
        // host 桥：经 ctx（client side）调用 host 侧设置与运行态。
        // rpcFace = 内层 inject 显式注入的 'remote.dsh-model-fallback-queue' face（ctx.remote 上未必有该键）。
        const host = {
          async getSettings() {
            try {
              // ctx.remote.settings.describe() 返回 {ok, value} 信封（原生 UI 同款处理）；
              // value = {writable, hasDocument, namespaces:[{ns, value, revision}...]}
              const doc = await ctx.remote?.settings?.describe?.();
              if (!doc?.ok) return null;
              const v = doc.value;
              const list = Array.isArray(v) ? v : v?.namespaces;
              const ns = (list || []).find((n) => n.ns === 'dsh-model-fallback-queue');
              return ns?.value ?? null;
            } catch (e) {
              console.warn('[fallback-queue] getSettings failed', e);
              return null;
            }
          },
          async updateSettings(patch) {
            try {
              const doc = await ctx.remote?.settings?.describe?.();
              const v = doc?.ok ? doc.value : doc;
              const list = Array.isArray(v) ? v : v?.namespaces;
              const ns = (list || []).find((n) => n.ns === 'dsh-model-fallback-queue');
              // update 返回 {ok, value} 信封：**必须把结果带回调用方**。
              // 旧实现只 console.warn，设置页于是把失败当成功——用户点开关，
              // 页面刷新后弹回原值，看起来就是"设置页坏了/点了没用"。
              const r = await ctx.remote?.settings?.update?.(
                'dsh-model-fallback-queue',
                patch,
                ns?.revision,
              );
              if (r && r.ok === false) {
                console.warn('[fallback-queue] update rejected', r.error?.message);
                return { ok: false, error: r.error?.message || 'update rejected' };
              }
              return { ok: true };
            } catch (e) {
              console.warn('[fallback-queue] update failed', e);
              return { ok: false, error: e?.message || String(e) };
            }
          },
          // 队列经 host 侧 RPC 读写 state 文件（不走 settings，避免主题全量重算）
          async getQueue() {
            try {
              const remote = rpcFace;
              if (!remote?.getQueue) return null;
              const r = await remote.getQueue();
              const v = r && typeof r === 'object' && 'ok' in r ? (r.ok ? r.value : null) : r;
              return Array.isArray(v?.queue) ? v.queue : null;
            } catch (e) {
              console.warn('[fallback-queue] getQueue failed', e);
              return null;
            }
          },
          async setQueue(queue) {
            try {
              const remote = rpcFace;
              if (!remote?.setQueue) return { ok: false, error: 'setQueue unavailable' };
              const r = await remote.setQueue(queue);
              if (r && typeof r === 'object' && 'ok' in r && r.ok === false) {
                console.warn('[fallback-queue] setQueue rejected', r.error?.message);
                return { ok: false, error: r.error?.message || 'setQueue rejected' };
              }
              // 信封里带 ok:false 之外，host 侧写盘失败会以 {ok:false} 返回
              return { ok: true };
            } catch (e) {
              console.warn('[fallback-queue] setQueue failed', e);
              return { ok: false, error: e?.message || String(e) };
            }
          },
          async getRuntimeSnapshot(sessionId) {
            try {
              const remote = rpcFace;
              if (!remote?.snapshot) return null;
              // 会话隔离：P1 槽按调用方会话取（面板/芯片都传自己的 sessionId）。
              // 不传 = 无会话上下文（设置页），宿主退回全局镜像。
              const r = await remote.snapshot(typeof sessionId === 'string' && sessionId ? sessionId : undefined);
              // typert face 可能返回 {ok,value} 信封或裸值，两种都兼容
              if (r && typeof r === 'object' && 'ok' in r) return r.ok ? (r.value ?? null) : null;
              return r ?? null;
            } catch (e) {
              console.warn('[fallback-queue] snapshot failed', e);
              return null;
            }
          },
          // typert face 返回值可能是 {ok,value} 信封（失败时 {ok:false,error}），也可能
          // 是裸值。统一在这里拆一次，调用方看到的永远是裸值/null，避免把 {ok:false}
          // 当成真值继续用（probe/manualFailback 以前直接透传信封，UI 判断会失真）。
          async probe(index) {
            try {
              const r = await rpcFace?.probe?.(index);
              return unwrapEnvelope(r);
            } catch (e) {
              console.warn('[fallback-queue] probe failed', e);
              return null;
            }
          },
          async manualFailback(index, sessionId) {
            try {
              const r = await rpcFace?.manualFailback?.(index, sessionId);
              return unwrapEnvelope(r);
            } catch (e) {
              console.warn('[fallback-queue] manualFailback failed', e);
              return null;
            }
          },
          // F4：探测全部（手动按钮优先，skipPaid=false 全探测；周期扫描由 host 端计时器驱动）
          async pingAll(sessionId) {
            try {
              const r = await rpcFace?.pingAll?.(typeof sessionId === 'string' && sessionId ? sessionId : undefined);
              return unwrapEnvelope(r);
            } catch (e) {
              console.warn('[fallback-queue] pingAll failed', e);
              return null;
            }
          },
          // 设置页「探测全部」：只探队列、排除 P1 槽
          async pingQueue(sessionId) {
            try {
              const r = await rpcFace?.pingQueue?.(typeof sessionId === 'string' && sessionId ? sessionId : undefined);
              return unwrapEnvelope(r);
            } catch (e) {
              console.warn('[fallback-queue] pingQueue failed', e);
              return null;
            }
          },
          // S1：用真实请求验证某一条（index=-1 为 P1 槽）。返回 {ok, route, receipt}，
          // 其中 ok 只表示"验证跑完了"，路由好坏看 receipt.ok。
          async probeReal(index, sessionId) {
            try {
              const r = await rpcFace?.probeReal?.(index, typeof sessionId === 'string' && sessionId ? sessionId : undefined);
              return unwrapEnvelope(r);
            } catch (e) {
              console.warn('[fallback-queue] probeReal failed', e);
              return null;
            }
          },
          // 「立即恢复」：探测已通过、但仍锁在熔断里的路由 → 降为半开，下一条真实请求验证。
          async reviveRoute(index, sessionId) {
            try {
              const r = await rpcFace?.reviveRoute?.(index, typeof sessionId === 'string' && sessionId ? sessionId : undefined);
              return unwrapEnvelope(r);
            } catch (e) {
              console.warn('[fallback-queue] reviveRoute failed', e);
              return null;
            }
          },
          /**
           * 查一条 provider/model 的推理档位（设置页下拉 / 添加对话框下拉共用）。
           * 返回裸值 {ok, efforts:[{id,name,description?}], defaultEffort, supported}；
           * 拿不到（旧 host / RPC 未挂载）时返回 null，由 UI 显示「档位查询失败」。
           */
          async modelEfforts(provider, model) {
            try {
              const r = await rpcFace?.modelEfforts?.(provider, model);
              return unwrapEnvelope(r);
            } catch (e) {
              console.warn('[fallback-queue] modelEfforts failed', e);
              return null;
            }
          },
        };

        ctx.slots.inject('settings.section', () =>
          ctx.slots.register(
            { name: 'settings.section', id: 'dsh-model-fallback-queue', order: 60, label: t('slotLabel') },
            () => SettingsPage({ host, onOpenSettings: null }),
          ),
        );

        ctx.slots.inject('conversation.input.right', () =>
          ctx.slots.register(
            { name: 'conversation.input.right', id: 'dsh-model-fallback-queue-chip', order: 20 },
            // slot 是 session scope：宿主渲染时把当前会话的 sessionId 等标准 props 传进来，
            // 原样透传给 Chip（Chip 里读 props.sessionId 取 per-session inFlight）。
            (slotProps) => Chip({ ...slotProps, host }),
          ),
        );
    }
  },
});

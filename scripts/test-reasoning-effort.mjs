/**
 * 推理档位（reasoning effort）单元测试：存储层清洗 + 换路由时的档位决策。
 *
 * 背景（真实坑）：
 *  1) `buildFallbackChain` 曾把每条路由瘦身成 `{provider, model}`，用户在设置页
 *     选的档位到不了派发层 —— 切到该路由时永远走模型默认档，而且毫无提示。
 *  2) 换路由时曾无条件 `delete next.reasoningEffort`，等于档位功能形同虚设。
 *  3) 宿主的 `resolveCallWithInfo` 对**没有声明推理能力**的模型收到显式 effort 时，
 *     会在发请求前 0ms 直接以 `UNSUPPORTED_REASONING_EFFORT` 拒绝。所以"确知它没有
 *     档位"必须删字段，只有"真的查不到"才信任用户的声明 —— 这两者不能混为一谈。
 *
 * 做法与 test-route-adaptation.mjs 一致：从 index.js / state.js 源码里按大括号配平
 * 截出纯函数，在 node 里直接跑**同一份实现**（不是复制实现、不是正则断言源码）。
 *
 * 用法：node scripts/test-reasoning-effort.mjs
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const indexSrc = readFileSync(join(root, 'index.js'), 'utf8');
const stateSrc = readFileSync(join(root, 'state.js'), 'utf8');

let pass = 0;
const failures = [];
function check(name, cond, extra = '') {
  if (cond) {
    pass += 1;
    return;
  }
  failures.push(`${name}${extra ? ` — ${extra}` : ''}`);
}
function eq(name, got, want) {
  const g = JSON.stringify(got);
  const w = JSON.stringify(want);
  check(name, g === w, `got ${g} want ${w}`);
}

/** 按大括号配平从源码里截出一个顶层函数声明（含默认参数里的 `{}`）。 */
function extractFunction(src, name) {
  const start = src.indexOf(`function ${name}(`);
  if (start < 0) throw new Error(`function ${name} not found`);
  let i = src.indexOf('(', start);
  let parens = 0;
  for (; i < src.length; i += 1) {
    if (src[i] === '(') parens += 1;
    else if (src[i] === ')') {
      parens -= 1;
      if (parens === 0) { i += 1; break; }
    }
  }
  const bodyStart = src.indexOf('{', i);
  if (bodyStart < 0) throw new Error(`no body for ${name}`);
  let depth = 0;
  for (i = bodyStart; i < src.length; i += 1) {
    if (src[i] === '{') depth += 1;
    else if (src[i] === '}') {
      depth -= 1;
      if (depth === 0) return src.slice(start, i + 1);
    }
  }
  throw new Error(`unbalanced braces for ${name}`);
}

// routeCallOptions 会调 adaptMessagesForRoute 做历史 thinking 适配；那是另一条关注点，
// 这里给一个"原样返回"的桩，测试只关心档位。
// state.js 顶层 import 了宿主包（@deepseek-ai/dsh-home-paths 等），直接 import 会
// ERR_MODULE_NOT_FOUND —— 所以 normalizeQueue 也从源码截取，和其他测试保持一致。
const sandbox = `(() => {
  ${extractFunction(indexSrc, 'routeEffort')}
  function adaptMessagesForRoute(messages) { return messages; }
  ${extractFunction(indexSrc, 'routeCallOptions')}
  ${extractFunction(stateSrc, 'normalizeQueue')}
  return { routeEffort, routeCallOptions, normalizeQueue };
})()`;
const { routeEffort, routeCallOptions, normalizeQueue } = eval(sandbox);

// ---------- 1. 存储层 ----------
{
  const out = normalizeQueue([{ provider: 'p', model: 'm', reasoningEffort: 'high' }]);
  eq('normalizeQueue 保留合法档位', out[0].reasoningEffort, 'high');
}
{
  for (const bad of ['', '   ', null, undefined, 42, {}, []]) {
    const out = normalizeQueue([{ provider: 'p', model: 'm', reasoningEffort: bad }]);
    check(`normalizeQueue 把 ${JSON.stringify(bad)} 视为未指定`, !('reasoningEffort' in out[0]));
  }
}
{
  const out = normalizeQueue([{ provider: 'p', model: 'm', reasoningEffort: '  max ' }]);
  eq('normalizeQueue 对档位 trim', out[0].reasoningEffort, 'max');
}
{
  const out = normalizeQueue([{ provider: 'raccoon', model: 'sn-x', paid: 'free', tier: 'raccoon' }]);
  eq('normalizeQueue 完全兼容旧文件（无档位字段）',
    out[0], { provider: 'raccoon', model: 'sn-x', paid: 'free', tier: 'raccoon' });
}
{
  const out = normalizeQueue([{ provider: 'p', model: 'm', evil: 'yes', reasoningEffort: 'low' }]);
  check('normalizeQueue 仍丢弃未知字段', !('evil' in out[0]));
  eq('normalizeQueue 同时保留档位', out[0].reasoningEffort, 'low');
}

// ---------- 2. 档位决策 ----------
const baseOptions = (over = {}) => ({
  provider: 'raccoon',
  model: 'sn-deepseek-v4-1-flash-1017',
  reasoningEffort: 'on',
  maxTokens: 256000,
  messages: [],
  ...over,
});

{
  const next = routeCallOptions(
    baseOptions(),
    { provider: 'qoder', model: 'dfmodel', reasoningEffort: 'low' },
    {},
    { effortsOf: () => new Set(['high', 'max', 'low']) },
  );
  eq('条目声明的档位：目标支持 → 用它', next.reasoningEffort, 'low');
  eq('换路由时剥掉 P1 的 maxTokens', next.maxTokens, undefined);
  eq('换路由时 provider 已替换', next.provider, 'qoder');
}
{
  const next = routeCallOptions(
    baseOptions(),
    { provider: 'qoder', model: 'dfmodel' },
    {},
    { effortsOf: () => new Set(['high', 'max']) },
  );
  check('条目未声明档位 → 不把 P1 的档位带过去', !('reasoningEffort' in next));
}
{
  const next = routeCallOptions(
    baseOptions(),
    { provider: 'qoder', model: 'dfmodel', reasoningEffort: 'medium' },
    {},
    { effortsOf: () => new Set(['high', 'max']) },
  );
  check('条目档位已不被支持 → 回退默认档（不发出会被拒的值）', !('reasoningEffort' in next));
}
{
  const next = routeCallOptions(
    baseOptions(),
    { provider: 'qoder', model: 'dfmodel', reasoningEffort: 'low' },
    {},
    { effortsOf: () => null },
  );
  eq('档位集合未知（null）→ 信任条目声明', next.reasoningEffort, 'low');
}
{
  const next = routeCallOptions(
    baseOptions(),
    { provider: 'qoder', model: 'dfmodel', reasoningEffort: 'low' },
    {},
    { effortsOf: () => undefined },
  );
  eq('档位集合未知（undefined）→ 信任条目声明', next.reasoningEffort, 'low');
}
{
  const next = routeCallOptions(
    baseOptions(),
    { provider: 'qoder', model: 'dfmodel', reasoningEffort: 'low' },
    {},
    { effortsOf: () => { throw new Error('boom'); } },
  );
  eq('查询抛错 → 仍信任条目声明（查询故障 ≠ 模型不支持）', next.reasoningEffort, 'low');
}
{
  // 关键回归：空 Set = "确知它没有档位"，不是"查不到"。
  const next = routeCallOptions(
    baseOptions(),
    { provider: 'qoder', model: 'dfmodel', reasoningEffort: 'low' },
    {},
    { effortsOf: () => new Set() },
  );
  check('目标确知没有任何档位 → 删字段（硬发会被宿主 0ms 拒绝）', !('reasoningEffort' in next));
}
{
  const opts = baseOptions();
  const next = routeCallOptions(
    opts,
    { provider: 'raccoon', model: 'sn-deepseek-v4-1-flash-1017', reasoningEffort: 'off' },
    {},
  );
  eq('不换路由 → P1 的档位原样保留（由宿主决定）', next.reasoningEffort, 'on');
  eq('不换路由 → P1 的 maxTokens 原样保留', next.maxTokens, 256000);
}

// ---------- 3. routeEffort 边界 ----------
eq('routeEffort：空白档位 = 未声明', routeEffort({ reasoningEffort: '   ' }, () => new Set(['low'])), undefined);
eq('routeEffort：缺字段 = 未声明', routeEffort({}, () => new Set(['low'])), undefined);
eq('routeEffort：null 路由不炸', routeEffort(null), undefined);
eq('routeEffort：没有 effortsOf 钩子 → 直接用声明值', routeEffort({ reasoningEffort: 'high' }), 'high');
eq('routeEffort：空 Set 与 null 语义必须不同（确知为空）',
  routeEffort({ reasoningEffort: 'low' }, () => new Set()), undefined);
eq('routeEffort：空 Set 与 null 语义必须不同（未知）',
  routeEffort({ reasoningEffort: 'low' }, () => null), 'low');

// ---------- 汇总 ----------
if (failures.length) {
  console.error(`\n✗ ${failures.length} failed, ${pass} passed`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exitCode = 1;
} else {
  console.log(`✓ reasoning effort: ${pass} checks passed`);
}

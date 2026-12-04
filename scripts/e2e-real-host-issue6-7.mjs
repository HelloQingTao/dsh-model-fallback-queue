/**
 * e2e-real-host-issue6-7.mjs —— 在**真实 dsh 进程**里端到端验证两个历史 bug：
 *   #6 与虚拟渠道插件（aggregate/* 那类）互递归 → 单请求进 llm/stream 监听器上千次 → OOM
 *   #7 拿到 finish 就 return，从不把上游子流驱动到 done ⇒ 适配器 finish 之后的收尾提交不执行
 *
 * 为什么需要这一层（与其它脚本的分工）：
 *   - verify-execution.mjs      : 用假 ctx 装配插件、跑纯流程（不启动 dsh 进程）
 *   - 本脚本                     : 起一个真实 `dsh --profile` 进程，用真实 llm/stream 瀑布驱动真请求
 *
 * 关键手法：本机一般没有 dsh-providers-hub（且它的渠道都要账号），所以这里写一个
 * **忠实复刻上游代码形状**的本地伪适配器插件：
 *   - fake-virtual  : 完全照抄 aggregate-adapter 的 `{ ...options, provider, model }`
 *                     再重入 `ctx.llm.stream`（#6 的触发形状）
 *   - fake-real     : 在 `yield finish` **之后**才写收尾提交（#7 的触发形状）
 * 修复生效时应看到：进入 fake-virtual 次数有界（个位数，1 次启动探针 + 1 次真实请求）、
 * 且 finish 之后的提交被执行（commits >= 1）、进程正常退出并输出 OK。
 * 回归（未修复）时应看到：进入次数暴涨 / 进程崩溃，commits 为 0。
 *
 * 前置：本机 PATH 上有 `dsh`（可用 DSH_BIN 指定），pnpm 可用（dsh plugin 会转发）。
 * 用法：
 *   node scripts/e2e-real-host-issue6-7.mjs            # 只验证当前（修复后）代码
 *   node scripts/e2e-real-host-issue6-7.mjs --baseline # 额外用 git HEAD 原代码跑一遍，证明本测试能抓到回归
 * 环境变量：DSH_BIN（dsh 路径）、E2E_KEEP=1（保留临时目录排查）
 */
import { spawnSync } from 'node:child_process';
import {
  mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, realpathSync, existsSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '..');
const WITH_BASELINE = process.argv.includes('--baseline');

const results = [];
function ok(name, cond, extra = '') {
  results.push({ name, pass: !!cond, extra });
  console.log(`${cond ? '✓' : '✗'} ${name}${extra ? ` — ${extra}` : ''}`);
}

function findDshBin() {
  if (process.env.DSH_BIN && existsSync(process.env.DSH_BIN)) return process.env.DSH_BIN;
  const which = process.platform === 'win32' ? 'where' : 'which';
  const r = spawnSync(which, ['dsh'], { encoding: 'utf8' });
  const p = (r.stdout || '').trim().split(/\r?\n/)[0];
  return p || null;
}

function findDshPackageDir(dshBin) {
  let d;
  try { d = dirname(realpathSync(dshBin)); } catch { d = dirname(dshBin); }
  for (let i = 0; i < 8; i += 1) {
    const pj = join(d, 'package.json');
    if (existsSync(pj)) {
      try {
        const j = JSON.parse(readFileSync(pj, 'utf8'));
        if (j.name === '@deepseek-ai/dsh') return d;
      } catch { /* ignore */ }
    }
    const up = dirname(d);
    if (up === d) break;
    d = up;
  }
  return null;
}

const FAKE_PLUGIN = String.raw`
import fs from 'node:fs';
const LOG = process.env.FAKE_LOG || '';
function log(o) { if (!LOG) return; try { fs.appendFileSync(LOG, JSON.stringify({ t: Date.now(), ...o }) + '\n'); } catch {} }
export const inject = ['llm'];
export function apply(ctx) {
  const meta = (p, name) => ({ id: p, name });
  const common = {
    providerRetryPolicy: () => undefined,
    listModels: async () => [],
    resolveModel: async (provider, model) => ({ provider, id: model, name: model }),
    imageRequestPricing: () => undefined,
    imageRequestTarget: () => ({ width: 0, height: 0, maxBytes: 0 }),
  };
  let virtualEntries = 0;
  let commits = 0;
  const fakeReal = {
    ...common,
    providerInfo: (p) => meta(p, 'Fake Real'),
    async prepareCall(provider, model) { return { model: { provider, id: model, name: model }, stream: (o) => fakeReal.stream(o) }; },
    async *stream(options) {
      log({ ev: 'real-enter', model: options.model });
      yield { type: 'block-start', index: 0, blockType: 'text' };
      yield { type: 'text-delta', index: 0, text: 'OK' };
      yield { type: 'block-end', index: 0, block: { type: 'text', text: 'OK' } };
      yield { type: 'finish', reason: { kind: 'stop' } };
      // #7 形状：finish 被 yield 之后才执行的收尾提交
      commits += 1;
      log({ ev: 'real-commit-after-finish', commits });
    },
  };
  const fakeVirtual = {
    ...common,
    providerInfo: (p) => meta(p, 'Fake Virtual (aggregate-like)'),
    async prepareCall(provider, model) { return { model: { provider, id: model, name: model }, stream: (o) => fakeVirtual.stream(o) }; },
    async *stream(options) {
      virtualEntries += 1;
      log({ ev: 'virtual-enter', provider: options.provider, model: options.model, entries: virtualEntries });
      // #6 形状：完全照抄 aggregate-adapter 的展开重入
      const base = { ...options, provider: 'fake-real', model: 'echo-1' };
      for await (const chunk of ctx.llm.stream(base)) yield chunk;
      log({ ev: 'virtual-exit', entries: virtualEntries });
    },
  };
  ctx.llm.registerAdapter(['fake-virtual'], fakeVirtual);
  ctx.llm.registerAdapter(['fake-real'], fakeReal);
}
`;

function parseEvents(logFile) {
  let lines = [];
  try {
    lines = readFileSync(logFile, 'utf8').trim().split('\n').filter(Boolean);
  } catch { /* none */ }
  let virtualEnter = 0; let maxEntries = 0; let realEnter = 0; let commits = 0;
  for (const line of lines) {
    let j; try { j = JSON.parse(line); } catch { continue; }
    if (j.ev === 'virtual-enter') { virtualEnter += 1; maxEntries = Math.max(maxEntries, j.entries || 0); }
    else if (j.ev === 'real-enter') realEnter += 1;
    else if (j.ev === 'real-commit-after-finish') commits += 1;
  }
  return { virtualEnter, maxEntries, realEnter, commits };
}

/** 在给定 DSH_HOME 的 e2e profile 上跑一次 headless，返回事件统计 + 进程结果 */
function runHeadless({ dshBin, home, logFile }) {
  try { rmSync(logFile, { force: true }); } catch { /* ignore */ }
  const r = spawnSync(dshBin, ['--profile', 'e2e', 'headless', '只回复两个字符：OK'], {
    encoding: 'utf8',
    timeout: 120_000,
    env: { ...process.env, DSH_HOME: home, FAKE_LOG: logFile },
  });
  return { status: r.status, signal: r.signal, stdout: r.stdout || '', stderr: r.stderr || '', ...parseEvents(logFile) };
}

function main() {
  const dshBin = findDshBin();
  if (!dshBin) {
    console.log('SKIP: 未找到 dsh（PATH 上没有，或未设置 DSH_BIN），跳过真实宿主 e2e。');
    process.exit(0);
  }
  const pkgDir = findDshPackageDir(dshBin);
  if (!pkgDir) {
    console.log(`SKIP: 无法从 ${dshBin} 定位 @deepseek-ai/dsh 包目录。`);
    process.exit(0);
  }
  const headlessDir = join(pkgDir, 'node_modules', '@deepseek-ai', 'dsh-headless');
  if (!existsSync(join(headlessDir, 'package.json'))) {
    console.log(`SKIP: 找不到 dsh-headless（${headlessDir}）。`);
    process.exit(0);
  }

  const work = mkdtempSync(join(tmpdir(), 'dsh-fq-e2e-'));
  const home = join(work, 'home');
  const fakeDir = join(work, 'fake-virtual');
  const logFile = join(work, 'events.log');
  mkdirSync(home, { recursive: true });
  mkdirSync(fakeDir, { recursive: true });
  const cleanup = () => { if (!process.env.E2E_KEEP) { try { rmSync(work, { recursive: true, force: true }); } catch { /* ignore */ } } else { console.log(`（已保留临时目录：${work}）`); } };
  process.on('exit', cleanup);

  // 1) 伪适配器插件（写文件）
  writeFileSync(join(fakeDir, 'index.js'), FAKE_PLUGIN);
  writeFileSync(join(fakeDir, 'package.json'), JSON.stringify({
    name: 'qa-fake-virtual', version: '0.0.0', private: true, type: 'module', main: 'index.js',
    dsh: { bundle: { patch: './cordis.patch.yml' } },
  }, null, 2));
  writeFileSync(join(fakeDir, 'cordis.patch.yml'), "- insert:\n    - id: qa-fake-virtual\n      name: 'qa-fake-virtual'\n");

  // 2) 队列写 state 文件（queue 存在 $DSH_HOME/fallback-queue-state.json，不在 Config）
  writeFileSync(join(home, 'fallback-queue-state.json'), JSON.stringify({
    version: 2, queue: [{ provider: 'fake-virtual', model: 'auto', paid: 'free', tier: 'fake' }],
  }, null, 2));

  // 3) 建 profile 并装：fake 插件 + 本插件 + headless
  const add = spawnSync(dshBin, ['plugin', '--profile', 'e2e', 'add',
    `link:${fakeDir}`, `link:${repoRoot}`, `link:${headlessDir}`,
  ], { encoding: 'utf8', timeout: 300_000, env: { ...process.env, DSH_HOME: home } });
  if (add.status !== 0) {
    console.error('✗ dsh plugin add 失败');
    console.error((add.stdout || '') + (add.stderr || ''));
    process.exit(1);
  }

  // 4) 重排 bundles：fake 必须在 fallback **之前**注册，否则 boot preflight 会把
  //    唯一候选判成「无适配器而死亡」。
  const profilePkgPath = join(home, 'profiles', 'e2e', 'package.json');
  const profilePkg = JSON.parse(readFileSync(profilePkgPath, 'utf8'));
  const bundles = profilePkg.dsh?.profile?.bundles || [];
  const head = bundles.filter((b) => b === '@deepseek-ai/dsh-base' || b === '@deepseek-ai/dsh-headless');
  const mid = ['qa-fake-virtual', 'dsh-model-fallback-queue'];
  const rest = bundles.filter((b) => !head.includes(b) && !mid.includes(b));
  profilePkg.dsh.profile.bundles = [...head, ...mid, ...rest];
  writeFileSync(profilePkgPath, JSON.stringify(profilePkg, null, 2));

  // 5) 让 agent 默认用 fake-virtual，并打开本插件、关探测
  writeFileSync(join(home, 'profiles', 'e2e', 'cordis.patch.yml'),
    '- id: agent-default-model\n  config:\n    provider: fake-virtual\n    model: auto\n'
    + '- id: dsh-model-fallback-queue\n  config:\n    enabled: true\n    p1Follow: false\n    pingIntervalMs: 0\n');

  // 6) —— 修复后代码验证 ——
  console.log('\n[fix] 当前代码（应为修复版）跑真实宿主 e2e …');
  const fix = runHeadless({ dshBin, home, logFile });
  ok('#6 进程正常退出（无递归崩溃）', fix.status === 0, `exit=${fix.status} signal=${fix.signal || '-'}`);
  ok('#7 正常产出回答 OK', fix.stdout.includes('OK'), JSON.stringify(fix.stdout.trim().slice(0, 60)));
  ok('#6 进入虚拟适配器次数有界（<= 8，非千次递归）', fix.maxEntries > 0 && fix.maxEntries <= 8, `maxEntries=${fix.maxEntries}`);
  ok('#7 finish 之后的收尾提交被执行（commits >= 1）', fix.commits >= 1, `commits=${fix.commits}`);

  // 7) —— 可选：用 git HEAD 原代码跑一遍，证明本测试确实能抓到回归 ——
  if (WITH_BASELINE) {
    console.log('\n[baseline] git HEAD 原代码（应复现 #6 递归/崩溃）跑真实宿主 e2e …');
    const indexJs = join(repoRoot, 'index.js');
    const originalBytes = readFileSync(indexJs);
    const show = spawnSync('git', ['show', 'HEAD:index.js'], { cwd: repoRoot, encoding: 'utf8', timeout: 30_000 });
    if (show.status !== 0) {
      ok('baseline：可取出 git HEAD:index.js', false, (show.stderr || '').trim());
    } else {
      try {
        writeFileSync(indexJs, show.stdout);
        const base = runHeadless({ dshBin, home, logFile });
        ok('baseline：进入虚拟适配器次数失控或进程崩溃（证明能抓回归）',
          base.maxEntries > 8 || base.status !== 0,
          `maxEntries=${base.maxEntries} exit=${base.status} signal=${base.signal || '-'}`);
        ok('baseline：finish 后收尾提交未执行（应为 0）', base.commits === 0, `commits=${base.commits}`);
      } finally {
        writeFileSync(indexJs, originalBytes); // 无论成败都还原修复版代码
      }
    }
  }

  const passed = results.every((r) => r.pass);
  console.log(`\n${passed ? '✓ 全部通过' : '✗ 存在失败'}（${results.filter((r) => r.pass).length}/${results.length}）`);
  process.exit(passed ? 0 : 1);
}

main();

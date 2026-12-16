// Lighthouse mobile audit (acceptance §8.10: performance ≥ 90).
//   npm run build && npm run lighthouse
// Starts a preview server, audits a few screens with Lighthouse's default
// mobile emulation (slow 4G, 4× CPU slowdown) in an installed Chrome (or
// Playwright's Chromium when there is none), runs each screen LH_RUNS times
// (default 5, the median Lighthouse's variability guide recommends), reports
// the median, writes HTML reports to lighthouse/ and exits 1 if a median
// Performance score is below 90.

import { chromium } from '@playwright/test';
import { execFileSync, execSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';

/** An installed Chrome if there is one (chrome-launcher finds it), else Playwright's Chromium. */
function chromePath(): string | undefined {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const installed = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
  ].find((p) => existsSync(p));
  return installed ? undefined : chromium.executablePath();
}

const PORT = 4174;
const PAGES = ['/', '/jelajahi', '/tersimpan'];
const LIGHTHOUSE = 'lighthouse@13.6.0';
const RUNS = Number(process.env.LH_RUNS ?? 5);
// Lighthouse's default 4× CPU slowdown is calibrated for a fast desktop
// (benchmarkIndex 1500–2000). Its throttling guide suggests a lower multiplier
// on slower machines, e.g. LH_CPU=2; the benchmarkIndex is printed below.
const CPU = process.env.LH_CPU;

async function waitForServer(url: string) {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`preview server did not start on ${url}`);
}

// A server already on the port would be audited instead of this build.
try {
  await fetch(`http://localhost:${PORT}/`);
  console.error(`Port ${PORT} is already in use (an old preview server?). Stop it and run again.`);
  process.exit(1);
} catch {
  // free, as it should be
}

// Its own process group on macOS/Linux, so the whole tree (shell → npx → vite) can be stopped.
const server = spawn(`npx vite preview --port ${PORT} --strictPort`, {
  shell: true,
  stdio: 'ignore',
  detached: process.platform !== 'win32',
});
let failed = false;
try {
  await waitForServer(`http://localhost:${PORT}/`);
  mkdirSync('lighthouse', { recursive: true });
  const chrome = chromePath();
  for (const path of PAGES) {
    const name = path === '/' ? 'beranda' : path.slice(1);
    // Lighthouse recommends the median of several runs; single runs are noisy.
    const runs: Array<{ file: string; perf: number; bench: number }> = [];
    for (let i = 1; i <= RUNS; i++) {
      const file = `lighthouse/${name}-${i}`;
      execSync(
        [
          `npx -y ${LIGHTHOUSE}`,
          `"http://localhost:${PORT}${path}"`,
          '--quiet',
          '"--chrome-flags=--headless=new"',
          '--only-categories=performance,accessibility,best-practices,seo',
          ...(CPU ? [`--throttling.cpuSlowdownMultiplier=${CPU}`] : []),
          '--output=json',
          '--output=html',
          `--output-path=${file}`,
        ].join(' '),
        { stdio: 'inherit', env: chrome ? { ...process.env, CHROME_PATH: chrome } : process.env },
      );
      const report = JSON.parse(readFileSync(`${file}.report.json`, 'utf8'));
      runs.push({
        file,
        perf: Math.round(report.categories.performance.score * 100),
        bench: Math.round(report.environment.benchmarkIndex),
      });
    }
    runs.sort((a, b) => a.perf - b.perf);
    const median = runs[Math.floor(runs.length / 2)];
    const report = JSON.parse(readFileSync(`${median.file}.report.json`, 'utf8'));
    const score = (k: string) => Math.round((report.categories[k]?.score ?? 0) * 100);
    const lcp = report.audits['largest-contentful-paint']?.displayValue;
    const tbt = report.audits['total-blocking-time']?.displayValue;
    const cls = report.audits['cumulative-layout-shift']?.displayValue;
    const benches = runs.map((r) => r.bench);
    console.log(
      `${path}: performance ${score('performance')} (runs ${runs.map((r) => r.perf).join('/')}) · accessibility ${score('accessibility')} · best practices ${score('best-practices')} · SEO ${score('seo')} (LCP ${lcp}, TBT ${tbt}, CLS ${cls}; CPU ${CPU ?? 4}×, benchmarkIndex ${Math.min(...benches)}–${Math.max(...benches)}) → ${median.file}.report.html`,
    );
    if (score('performance') < 90) failed = true;
  }
} finally {
  // Stop the whole tree. Killing the shell first would orphan vite (and keep
  // the port busy for the next run), so the tree goes in one step.
  try {
    if (process.platform === 'win32') {
      if (server.pid) execFileSync('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
    } else if (server.pid) {
      process.kill(-server.pid, 'SIGTERM');
    }
  } catch {
    // already gone
  }
}
process.exit(failed ? 1 : 0);

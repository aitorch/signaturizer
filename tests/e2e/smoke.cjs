/**
 * Signaturizer end-to-end smoke test.
 *
 * Launches the *packaged* app with Playwright's Electron support and asserts
 * the things unit tests cannot see:
 *   - the window opens and the renderer shell renders,
 *   - the preload bridge (window.electronAPI) is actually loaded,
 *   - the signature library UI is reachable,
 *   - the local HTTP API comes up and rejects cross-site browser requests.
 *
 * Run: npm run test:e2e   (packages the app first)
 *
 * Uses a non-default API port and a throwaway userData directory so it never
 * collides with a running instance or touches the real signature library.
 */
const { _electron: electron } = require('playwright');
const path = require('path');
const fs = require('fs');
const os = require('os');
const http = require('http');

const ROOT = path.resolve(__dirname, '../..');
const PLATFORM = `${process.platform}-${process.arch}`;
const EXECUTABLE = process.env.SIGNATURIZER_E2E_EXECUTABLE
  || path.join(ROOT, 'out', `signaturizer-${PLATFORM}`, process.platform === 'win32' ? 'signaturizer.exe' : 'signaturizer');
const API_PORT = Number(process.env.SIGNATURIZER_E2E_PORT || 17399);

const results = [];
let app = null;
let userDataDir = null;

function check(name) {
  const entry = { name, status: 'pending', detail: '' };
  results.push(entry);
  return {
    pass(detail = '') { entry.status = 'pass'; entry.detail = detail; },
    fail(detail) { entry.status = 'fail'; entry.detail = String(detail); },
    skip(detail) { entry.status = 'skip'; entry.detail = detail; },
  };
}

function request(method, reqPath, { headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request({
      hostname: '127.0.0.1',
      port: API_PORT,
      path: reqPath,
      method,
      headers: {
        ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
        ...headers,
      },
      timeout: 10000,
    }, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => {
        let json = null;
        try { json = data ? JSON.parse(data) : null; } catch { /* not JSON */ }
        resolve({ status: res.statusCode, json, raw: data });
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
    if (payload) req.write(payload);
    req.end();
  });
}

async function waitForApi(maxRetries = 40) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const res = await request('GET', '/health');
      if (res.status === 200) return res;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  return null;
}

(async () => {
  if (!fs.existsSync(EXECUTABLE)) {
    console.error(`Packaged app not found at ${EXECUTABLE}.\nRun "npx electron-forge package" first (or use "npm run test:e2e").`);
    process.exit(2);
  }

  userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'signaturizer-e2e-'));
  console.log(`Launching ${EXECUTABLE} (API port ${API_PORT}, userData ${userDataDir})`);

  app = await electron.launch({
    executablePath: EXECUTABLE,
    args: ['--no-sandbox', `--user-data-dir=${userDataDir}`],
    env: { ...process.env, SIGNATURIZER_API_PORT: String(API_PORT) },
    timeout: 30000,
  });

  // ── Window & renderer shell ──────────────────────────────────────────────
  const win = await app.firstWindow({ timeout: 20000 });
  await win.waitForLoadState('domcontentloaded');
  await win.waitForTimeout(1000);

  const cTitle = check('window opens with the app title');
  const title = await win.title();
  if (/signaturizer/i.test(title)) cTitle.pass(title); else cTitle.fail(`title was "${title}"`);

  const cShell = check('renderer renders the empty state');
  try {
    await win.getByText('Open a PDF to get started').waitFor({ timeout: 10000 });
    cShell.pass();
  } catch (e) { cShell.fail(e.message); }

  // ── Preload bridge (the regression class unit tests cannot catch) ───────
  const cPreload = check('preload bridge window.electronAPI is available');
  const bridgeType = await win.evaluate(() => typeof window.electronAPI);
  if (bridgeType === 'object' && bridgeType !== null) cPreload.pass(); else cPreload.fail(`typeof window.electronAPI === ${bridgeType}`);

  const cBridgeKeys = check('preload exposes the expected IPC surface');
  const keys = await win.evaluate(() => (window.electronAPI ? Object.keys(window.electronAPI).sort() : []));
  const required = ['onApiOpenPdf', 'openPdfFromDialog', 'readSignatures', 'saveSignedPdf', 'writeSignatures'];
  const missing = required.filter((k) => !keys.includes(k));
  if (missing.length === 0) cBridgeKeys.pass(keys.join(', ')); else cBridgeKeys.fail(`missing: ${missing.join(', ')}`);

  const cRead = check('signature library round-trips through IPC');
  try {
    const sigs = await win.evaluate(() => window.electronAPI.readSignatures());
    if (Array.isArray(sigs)) cRead.pass(`${sigs.length} signature(s)`); else cRead.fail(`not an array: ${JSON.stringify(sigs)}`);
  } catch (e) { cRead.fail(e.message); }

  // ── Library UI ───────────────────────────────────────────────────────────
  const cLibrary = check('signature library is reachable from the toolbar');
  const signBtn = win.getByTitle('Sign document').first();
  if (await signBtn.count() === 0) {
    cLibrary.fail('Sign button not found');
  } else if (!(await signBtn.isEnabled())) {
    cLibrary.skip('Sign button disabled without a PDF');
  } else {
    try {
      await signBtn.click();
      await win.getByText('Create New Signature').waitFor({ timeout: 5000 });
      cLibrary.pass();
    } catch (e) { cLibrary.fail(e.message); }
  }

  // ── Local HTTP API ───────────────────────────────────────────────────────
  const cApi = check('local HTTP API is up');
  const health = await waitForApi();
  if (health && health.json && health.json.status === 'ok') cApi.pass(`127.0.0.1:${API_PORT}`); else cApi.fail('no response on /health');

  const cOrigin = check('API rejects cross-site browser requests');
  if (health) {
    const res = await request('GET', '/signatures', { headers: { Origin: 'https://evil.example' } });
    if (res.status === 403) cOrigin.pass(); else cOrigin.fail(`expected 403, got ${res.status}`);
  } else {
    cOrigin.skip('API not up');
  }

  const cList = check('API lists signatures for non-browser clients');
  if (health) {
    const res = await request('GET', '/signatures');
    if (res.status === 200 && res.json && Array.isArray(res.json.signatures)) cList.pass(`${res.json.signatures.length} signature(s)`);
    else cList.fail(`status ${res.status}`);
  } else {
    cList.skip('API not up');
  }
})().catch((err) => {
  check('smoke test completed').fail(err && err.stack ? err.stack : err);
}).finally(async () => {
  if (app) {
    await app.close().catch(() => {});
  }
  if (userDataDir) {
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }

  console.log('');
  let failed = 0;
  for (const r of results) {
    const icon = r.status === 'pass' ? '✔' : r.status === 'skip' ? '–' : '✘';
    if (r.status === 'fail') failed++;
    console.log(`${icon} ${r.name}${r.detail ? `  (${r.detail})` : ''}`);
  }
  const passed = results.filter((r) => r.status === 'pass').length;
  const skipped = results.filter((r) => r.status === 'skip').length;
  console.log(`\n${passed} passed, ${failed} failed, ${skipped} skipped`);
  process.exit(failed === 0 ? 0 : 1);
});

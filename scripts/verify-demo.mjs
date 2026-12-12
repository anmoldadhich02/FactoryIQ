import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';

const [captureWidth, captureHeight] = process.env.FACTORYIQ_PROJECTOR === '720'
  ? [1280, 720] : process.env.FACTORYIQ_PROJECTOR === '1080' ? [1920, 1080] : [1440, 1080];
const chromePath = process.env.FACTORYIQ_CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const origin = 'http://127.0.0.1:4182';
const profile = await mkdtemp(resolve(tmpdir(), 'factoryiq-chrome-'));
const output = process.argv[2] ? resolve(process.argv[2]) : null;
const recorded = [];
const external = [];
const exceptions = [];
const loaded = new Set();
const server = spawn(process.execPath, ['scripts/serve.mjs'], { env: { ...process.env, FACTORYIQ_PORT: '4182' } });
const chrome = spawn(chromePath, [
  '--headless=new', '--no-first-run', '--disable-background-networking', '--no-default-browser-check',
  '--disable-extensions', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1',
  ...(process.platform === 'linux' ? ['--disable-dev-shm-usage', '--disable-gpu'] : []),
  '--user-data-dir=' + profile, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
let chromeOutput = '';
chrome.stderr.on('data', chunk => { chromeOutput = (chromeOutput + chunk).slice(-4000); });
let processError;
chrome.on('exit', (code, signal) => {
  processError = new Error('Chrome exited before verification (' + (signal ?? code) + '). ' + chromeOutput);
});
for (const child of [server, chrome]) child.on('error', error => { processError = error; });
let socket;

async function until(test, label, attempts = 100) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    if (processError) throw processError;
    if (await test()) return;
    await pause(100);
  }
  throw new Error('Timed out waiting for ' + label + (label === 'Chrome' ? '. ' + chromeOutput : ''));
}

try {
  await until(async () => (await fetch(origin).catch(() => null))?.ok, 'the loopback server');
  let target;
  await until(async () => {
    try {
      const port = (await readFile(resolve(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0];
      const tabs = await fetch('http://127.0.0.1:' + port + '/json/list').then(reply => reply.json());
      target = tabs.find(tab => tab.type === 'page');
      return Boolean(target);
    } catch { return false; }
  }, 'Chrome', 300);
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((done, reject) => {
    socket.addEventListener('open', done, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  let requestId = 0;
  const pending = new Map();
  function send(method, params = {}) {
    const id = ++requestId;
    return new Promise((done, reject) => {
      pending.set(id, { done, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (pending.has(message.id)) {
      const { done, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else done(message.result);
    }
    if (message.method === 'Runtime.exceptionThrown') exceptions.push(message.params.exceptionDetails);
    if (message.method === 'Fetch.requestPaused') {
      const { request, requestId } = message.params;
      if (new URL(request.url).origin === origin) {
        loaded.add(request.url);
        void send('Fetch.continueRequest', { requestId });
      } else {
        external.push(request.url);
        void send('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' });
      }
    }
  });
  async function evaluate(expression) {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  }
  const has = text => until(async () => await evaluate('document.body?.innerText.includes(' + JSON.stringify(text) + ')'), text);
  const click = (selector, label) => evaluate(`(() => {
    const element = [...document.querySelectorAll(${JSON.stringify(selector)})].find(node => node.textContent.trim() === ${JSON.stringify(label)});
    if (!element) throw Error('Missing control: ' + ${JSON.stringify(label)});
    element.click();
  })()`);
  const capture = async name => {
    if (!output) return;
    await pause(150);
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    await writeFile(resolve(output, name + '.png'), Buffer.from(data, 'base64'));
    recorded.push(data);
  };
  const viewport = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  if (output) await mkdir(output, { recursive: true });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Fetch.enable', { patterns: [{ urlPattern: 'http*://*' }] });
  await viewport(captureWidth, captureHeight);
  await send('Page.navigate', { url: origin + '/#baseline' });
  await has('4,390');
  await has('₹90.00 lakh');
  console.log('Baseline visible at ' + Math.round(await evaluate('performance.now()')) + ' ms (' + captureWidth + '×' + captureHeight + ').');
  await capture('01-production-baseline');

  await click('nav a', 'Investigate');
  await has('9.1%');
  await click('button', 'Complex');
  await has('12.0%');
  await has('The same-product comparison reverses the ranking');
  await click('button', 'Shared mix');
  await has('Both groups now use the same product mix');
  await has('5.5%');
  await has('7.0%');
  await capture('02-product-comparison');
  await click('nav a', 'Recommend');
  await has('Approve diagnosis and reserve a Line 2 pilot window');
  await has('₹17.76 lakh');
  await has('₹20.16 lakh');
  await has('₹32.48 lakh');
  await capture('03-recommended-action');

  await click('a', 'Compare and edit the scenarios');
  await click('button', 'Line 2 at 3%');
  await has('3.484%');
  await has('₹20.16 lakh');
  await click('button', 'Line 2 at 3.5%');
  await has('3.604%');
  await click('button', 'Four-line plan');
  await has('2.868%');
  await has('₹32.48 lakh');
  await capture('04-four-line-scenario');
  await evaluate(`(() => {
    const input = document.querySelector('fieldset input');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '0');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  assert.equal(await evaluate("document.querySelector('button[aria-pressed=true]').textContent"), 'Custom');

  await click('button', 'Compare budgets');
  await has('Target infeasible under these assumptions');
  await has('3.240%');
  const setBudget = value => evaluate(`(() => {
    const input = document.querySelector('.optimizer-inputs input');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, ${JSON.stringify(String(value))});
    input.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await setBudget(42);
  await has('2.998%');
  await has('3.01294%');
  await has('99.8661%');
  await evaluate("document.querySelector('.sensitivity-slider input').focus()");
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 });
  await until(() => evaluate("[...document.querySelectorAll('.metric')].some(node => node.innerText.includes('Stress-tested rate') && node.innerText.includes('3.01294%'))"), 'the 99% keyboard sensitivity result');
  await evaluate('window.scrollTo(0, 0)');
  await capture('08-portfolio-optimizer');
  await evaluate("document.querySelector('.sensitivity-slider input').focus()");
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'End', code: 'End', windowsVirtualKeyCode: 35 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'End', code: 'End', windowsVirtualKeyCode: 35 });
  await setBudget(52);
  await has('2.88424%');
  await evaluate("document.querySelector('.factory-overview').scrollIntoView()");
  await evaluate("document.querySelectorAll('.factory-line')[2].click()");
  await has('1,148 case-derived monthly failures versus 784 modeled failures');
  await capture('09-production-line-overview');
  await click('button', 'Include in decision brief');
  await has('Brief snapshot saved');
  await click('a', 'Pilot and decision brief');
  await click('nav a', 'Pilot');
  await has('9,100');
  await click('button', 'Jump to evaluation');
  assert.equal(await evaluate("document.activeElement?.querySelector('h2')?.textContent"), 'Evaluate illustrative outcomes');
  await evaluate('window.scrollTo(0, 0)');
  await has('SCALE');
  await click('summary', 'Edit illustrative batches, checks and costs');
  await evaluate(`(() => {
    const control = document.querySelector('.pilot-editor fieldset');
    const inspected = [...control.querySelectorAll('label')].find(label => label.textContent === 'First inspections').querySelector('input');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(inspected, '49');
    inspected.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await has('First-inspection coverage must be 100%');
  await click('button', 'Restore preset values');
  await has('SCALE');
  await click('summary', 'Edit illustrative batches, checks and costs');
  await click('button', 'Uncertain effect');
  await has('RETEST');
  await click('button', 'Throughput uncertain');
  await has('The throughput lower confidence bound must exceed 0.98');
  await click('button', 'Throughput loss');
  await has('STOP');
  await has('The observed total-units-per-hour loss exceeds');
  await click('button', 'Jump to evaluation');
  await capture('05-pilot-throughput-stop');
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: profile });
  await click('button', 'Download decision brief');
  await until(async () => {
    const report = await readFile(resolve(profile, 'FactoryIQ-executive-decision.html'), 'utf8').catch(() => '');
    return report.includes('<strong>STOP</strong>') && report.includes('Good output ratio') && report.includes('Pinned hypothetical portfolio') && report.includes('2.88424%');
  }, 'the actual downloaded executive brief');
  await evaluate("document.querySelector('nav a[href=\"#rollout\"]').focus()");
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await has('Twelve-month operating plan');
  await has('final three complete months at scheduled production');
  await until(async () => await evaluate("document.activeElement?.tagName === 'H1'"), 'the rollout heading focus');

  await click('button', 'Start guided demo');
  await has('Step 1 of 6 · Baseline');
  assert.equal(await evaluate("document.querySelector('.guide-back').disabled"), true);
  for (const [index, label] of ['Investigate', 'Recommend', 'Simulate', 'Pilot', 'Rollout'].entries()) {
    await click('.guide button', 'Next');
    await has('Step ' + (index + 2) + ' of 6 · ' + label);
  }
  await capture('06-guided-rollout');
  await click('.guide button', 'Back');
  await has('Step 5 of 6 · Pilot');
  await click('.guide button', 'Next');
  await has('Step 6 of 6 · Rollout');
  await click('.guide button', 'Finish');
  assert.equal(await evaluate("document.querySelector('.guide') === null"), true);
  await until(async () => await evaluate("document.activeElement.textContent.includes('Start guided demo')"), 'guided demo exit focus');

  await click('nav a', 'Model lab');
  await has('Explainable model lab');
  await has('29.25%');
  await evaluate(`[...document.querySelectorAll('label.check-field')].find(node => node.textContent.trim() === 'Setup exception').querySelector('input').click()`);
  await has('No setup exception or high sensor deviation');
  assert.equal(await evaluate("document.body.innerText.includes('29.25%')"), false);
  await click('button', 'Reset example');
  await has('29.25%');
  await capture('07-explainable-model');

  await click('button', 'Reset demo');
  await has('Production baseline');
  await click('nav a', 'Pilot');
  await has('SCALE');
  assert.equal(await evaluate("document.body.innerText.includes('pinned hypothetical portfolio')"), false);
  for (const [width, height] of [[1280, 720], [1920, 1080], [390, 844]]) {
    await viewport(width, height);
    await click('nav a', 'Simulate');
    await has('Scenario simulator');
    await click('button', 'Compare budgets');
    await has('3.240%');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= window.innerWidth'), true, 'Portfolio view fits at ' + width);
    await click('button', 'Back to scenario presets');
  }
  await viewport(390, 844);
  for (const [label, heading] of [
    ['Baseline', 'Production baseline'], ['Investigate', 'Investigate Line 2'],
    ['Recommend', 'Recommended action'], ['Simulate', 'Scenario simulator'],
    ['Pilot', 'Controlled pilot'], ['Rollout', 'Rollout and monitoring'], ['Model lab', 'Explainable model lab'],
  ]) {
    await click('nav a', label);
    await has(heading);
    await until(async () => !(await evaluate("document.querySelector('main [role=status]') !== null")), label + ' content');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= window.innerWidth'), true, label + ' fits the mobile viewport');
  }
  for (let start = 0; start < 2; start++) {
    await send('Page.navigate', { url: 'about:blank' });
    await until(async () => await evaluate("location.href === 'about:blank'"), 'the blank page');
    await send('Page.navigate', { url: origin + '/#baseline' });
    await has('₹90.00 lakh');
  }

  assert.deepEqual(external, [], 'FactoryIQ requested only loopback assets');
  assert.deepEqual(exceptions, [], 'No uncaught page exceptions');
  assert.ok(loaded.size >= 4, 'Chrome loaded the static build and its chunks');

  if (output) {
    const video = await evaluate(`(async () => {
      const canvas = document.createElement('canvas');
      canvas.width = ${captureWidth};
      canvas.height = ${captureHeight};
      document.body.replaceChildren(canvas);
      const context = canvas.getContext('2d');
      const frames = await Promise.all(${JSON.stringify(recorded)}.map(async data => {
        const image = new Image();
        image.src = 'data:image/png;base64,' + data;
        await image.decode();
        return image;
      }));
      const recorder = new MediaRecorder(canvas.captureStream(24), { mimeType: 'video/webm;codecs=vp8' });
      const chunks = [];
      const result = new Promise(resolve => { recorder.onstop = () => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.readAsDataURL(new Blob(chunks, { type: 'video/webm' }));
      }; });
      recorder.ondataavailable = event => chunks.push(event.data);
      recorder.start();
      for (const frame of frames) {
        context.drawImage(frame, 0, 0);
        await new Promise(resolve => setTimeout(resolve, 2400));
      }
      recorder.stop();
      return result;
    })()`);
    const videoSize = await evaluate(`(async () => {
      const playback = document.createElement('video');
      playback.src = 'data:video/webm;base64,' + ${JSON.stringify(video)};
      await new Promise((resolve, reject) => {
        playback.onloadeddata = resolve;
        playback.onerror = reject;
      });
      return [playback.videoWidth, playback.videoHeight];
    })()`);
    assert.deepEqual(videoSize, [captureWidth, captureHeight], 'Chrome can decode the fallback recording');
    await writeFile(resolve(output, 'factoryiq-walkthrough.webm'), Buffer.from(video, 'base64'));
  }
  console.log('Passed: three cold loads, baseline, stratification, scenario edits, budget and sensitivity, pilot gates and edits, offline brief download, synthetic model, guided demo, keyboard navigation, projector and mobile layouts, and loopback-only requests.');
} finally {
  socket?.close();
  for (const child of [chrome, server]) child.kill();
  await pause(500);
  await rm(profile, { recursive: true, force: true, maxRetries: 3 });
}

// R15 browser smoke: conferences-only search scope + workspace export/import/deletion UI.
// Uses the dev test user (testuser) via the dev login button and records from qa/r15/e2e_setup.py seed.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';

const BASE = 'http://localhost:3000';
const OUT = 'qa/r15';
const lines = [];
const errors = [];
const seed = JSON.parse(fs.readFileSync(`${OUT}/seed.json`, 'utf8'));
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
});
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
const page = await context.newPage();
page.on('dialog', (dialog) => dialog.accept());
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));

function pass(message) {
  lines.push(`PASS ${message}`);
  console.log(`PASS ${message}`);
}

try {
  // 1. Conferences-only search scope through the real filter panel.
  await page.goto(`${BASE}/fa/search?q=R15SearchToken`, { waitUntil: 'networkidle' });
  const scopeSelect = page.locator('aside.filter-aside select').first();
  await scopeSelect.selectOption('conferences');
  await page.waitForURL(/collection_type=conferences/);
  await page.getByText('R15SearchToken', { exact: false }).first().waitFor({ timeout: 15000 });
  const activeChips = await page.locator('.active-filters').innerText();
  if (!activeChips.includes('همایش')) throw new Error('conferences chip missing');
  const mainText = await page.locator('main').innerText();
  if (!mainText.includes('R15SearchToken')) throw new Error('conference result missing');
  pass('search: conferences-only scope filters results to the published conference');

  // 2. Sign in as the dev test user.
  await page.goto(`${BASE}/fa/login`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /توسعه: ورود به‌عنوان کاربر/ }).click();
  await page.waitForURL(new RegExp(`${BASE}/fa/?$`), { timeout: 20000 });

  // 3. Workspace settings shows the data and privacy panel; export JSON downloads a file.
  await page.goto(`${BASE}/fa/workspace/settings`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'خروجی گرفتن از داده‌ها' }).waitFor({ timeout: 20000 });
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 20000 }),
    page.getByRole('button', { name: 'خروجی JSON' }).click(),
  ]);
  const exportPath = await download.path();
  const exported = JSON.parse(fs.readFileSync(exportPath, 'utf8'));
  for (const key of ['notes', 'folders', 'saved_conferences', 'folder_items', 'calendar_events']) {
    if (!(key in exported)) throw new Error(`export missing ${key}`);
  }
  if (download.suggestedFilename() !== 'pajouhnama-export.json') {
    throw new Error(`unexpected export filename: ${download.suggestedFilename()}`);
  }
  pass('settings: JSON export downloads the personal data with saved conferences and folder items');

  // 4. Import a note linked to the seeded conference, preview then apply.
  const importPayload = {
    version: 1,
    exported_at: new Date().toISOString(),
    user: { username: 'ignored' },
    notes: [
      {
        id: randomUUID(),
        title: 'R15 Import Note',
        body: 'Imported from the R15 browser smoke',
        conference: seed.conference_id,
        created_at: '2026-12-27T00:00:00Z',
      },
    ],
    saved_conferences: [
      {
        conference: seed.conference_id,
        personal_status: 'preparing',
        personal_notes: 'R15 smoke',
        conference_title: 'ignored',
      },
    ],
    alerts: [],
  };
  await page.locator('input[type="file"]').setInputFiles({
    name: 'r15-import.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(importPayload)),
  });
  await page.getByRole('button', { name: 'پیش‌نمایش ورود' }).click();
  await page.getByText('پیش‌نمایش (هنوز چیزی ذخیره نشده)').waitFor({ timeout: 15000 });
  const previewText = await page.locator('.panel', { hasText: 'ورود داده' }).last().innerText();
  if (!previewText.includes('notes: would_create: 1') || !previewText.includes('saved_conferences: would_create: 1')) {
    throw new Error(`unexpected preview text: ${previewText.replace(/\n/g, ' | ')}`);
  }
  await page.getByRole('button', { name: 'اعمال ورود داده' }).click();
  await page.getByText('ورود داده انجام شد').waitFor({ timeout: 15000 });
  pass('settings: import preview shows counts and apply imports the note and saved conference');

  // 5. Confirm the imported note appears in the workspace notes page.
  await page.goto(`${BASE}/fa/workspace/notes`, { waitUntil: 'networkidle' });
  await page.getByText('R15 Import Note', { exact: false }).first().waitFor({ timeout: 20000 });
  pass('workspace: imported note is visible in the notes page');

  // 6. Data deletion request records a tracking code (does not delete data).
  await page.goto(`${BASE}/fa/workspace/settings`, { waitUntil: 'networkidle' });
  const deletePanel = page.locator('.panel', { hasText: 'حذف داده‌های من' }).last();
  await deletePanel.locator('textarea').fill('R15 smoke cleanup');
  await deletePanel.getByRole('button', { name: 'ثبت درخواست حذف داده‌ها' }).click();
  await deletePanel.getByText('کد پیگیری:').waitFor({ timeout: 15000 });
  pass('settings: data deletion request returns a tracking code');

  if (errors.length > 0) throw new Error(`browser errors: ${errors.join(' | ')}`);
} catch (error) {
  lines.push(`FAIL ${error instanceof Error ? error.message : String(error)}`);
  console.error(lines[lines.length - 1]);
  process.exitCode = 1;
} finally {
  fs.writeFileSync(`${OUT}/workspace-data.log`, `${lines.join('\n')}\n`);
  await browser.close();
}

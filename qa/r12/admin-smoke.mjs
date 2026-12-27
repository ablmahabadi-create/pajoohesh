// R10-R12 admin browser smoke test. Read-only: it does not save or delete records.
// Requires the Next dev server on :3000 and Django on :8000, plus local Chrome.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = 'qa/r12';
fs.mkdirSync(OUT, { recursive: true });

const routes = [
  ['/users', { fa: 'کاربران', en: 'Users' }],
  ['/content', { fa: 'مدیریت محتوا', en: 'Content' }],
  ['/queue', { fa: 'صف تحریریه', en: 'Review queue' }],
  ['/imports', { fa: 'ورود گروهی فرصت‌ها', en: 'Import opportunities' }],
  ['/inbox', { fa: 'پیشنهادها و اصلاحات', en: 'Inbox' }],
  ['/profile', { fa: 'پروفایل مدیر', en: 'Administrator profile' }],
  ['/sessions', { fa: 'نشست‌های فعال', en: 'Active sessions' }],
  ['/audit', { fa: 'تاریخچه فعالیت‌ها', en: 'Audit log' }],
];

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
const summary = [];
try {
  for (const [lang, width, height] of [['fa', 1280, 900], ['fa', 390, 844], ['en', 1280, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, acceptDownloads: true });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
    page.on('response', response => {
      const status = response.status();
      if (status >= 500) errors.push(`${status} ${response.url()}`);
    });

    const overflow = async () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    const bodyText = async () => (await page.locator('main').innerText()).slice(0, 4000);

    await page.goto(`${BASE}/${lang}/admin/login`, { waitUntil: 'networkidle' });
    assert.equal(await page.locator('html').getAttribute('dir'), lang === 'fa' ? 'rtl' : 'ltr');
    assert.ok(await page.getByRole('button', { name: lang === 'fa' ? /توسعه: ورود/ : /Dev: sign in/ }).isVisible());
    if (lang === 'fa' && width === 1280) await page.screenshot({ path: `${OUT}/login-fa-1280.png` });

    await page.getByRole('button', { name: lang === 'fa' ? /توسعه: ورود/ : /Dev: sign in/ }).click();
    await page.waitForURL(new RegExp(`/${lang}/admin/?$`), { timeout: 20000 });
    await page.getByRole('heading', { level: 1 }).waitFor({ timeout: 15000 });
    assert.ok((await bodyText()).includes(lang === 'fa' ? 'داشبورد مدیریت' : 'Dashboard'));
    assert.ok(await overflow(), 'dashboard overflow');
    assert.equal(await page.locator('#admin-nav').isVisible(), width >= 900);

    // Theme switch: system -> light -> dark -> system.
    const themeButton = page.locator('header button[title]').first();
    await themeButton.click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light');
    await themeButton.click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
    await themeButton.click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'system');

    for (const [route, heading] of routes) {
      if (!(await page.locator('#admin-nav').isVisible())) {
        await page.locator('header button[aria-controls="admin-nav"]').click();
        await page.locator('#admin-nav').waitFor({ state: 'visible' });
      }
      await page.locator(`#admin-nav a[href="/${lang}/admin${route}"]`).click();
      await page.waitForURL(new RegExp(`/${lang}/admin${route}/?$`), { timeout: 15000 });
      await page.waitForLoadState('networkidle');
      const expected = lang === 'fa' ? heading.fa : heading.en;
      await page.locator('main').getByText(expected, { exact: false }).first().waitFor({ timeout: 15000 });
      assert.ok(await overflow(), `overflow on ${lang}${route}`);
      const text = await bodyText();
      assert.ok(!/Application error|Unhandled Runtime Error|Internal Server Error/i.test(text), `runtime error on ${route}`);

      if (route === '/users') {
        await page.locator('main table tbody tr').first().waitFor({ timeout: 15000 });
        const addLabel = lang === 'fa' ? 'افزودن کاربر' : 'Add user';
        await page.getByRole('button', { name: addLabel, exact: true }).click();
        await page.locator('main form').waitFor();
        await page.getByRole('button', { name: lang === 'fa' ? 'بستن' : 'Cancel', exact: true }).click();
      }
      if (route === '/content') {
        const addLabel = lang === 'fa' ? 'افزودن' : 'Add';
        await page.getByRole('button', { name: addLabel, exact: true }).click();
        await page.locator('main form').waitFor({ timeout: 15000 });
        assert.ok(await page.locator('main form label').count() > 0, 'content form has no fields');
        await page.getByRole('button', { name: lang === 'fa' ? 'بازگشت به فهرست' : 'Back to list' }).click();
        await page.locator('main table').waitFor({ timeout: 15000 });
      }
      if (route === '/audit') {
        assert.equal(await page.locator('input[type="date"]').count(), 2, 'audit date filters missing');
        for (const format of ['csv', 'json']) {
          const responsePromise = page.waitForResponse(r => r.url().includes('/editorial/audit-logs/export/') && r.url().includes(`export_format=${format}`), { timeout: 15000 });
          await page.getByRole('button', { name: format.toUpperCase(), exact: true }).click();
          const response = await responsePromise;
          assert.equal(response.status(), 200, `export ${format} status`);
        }
      }
      if ((lang === 'fa' && width === 1280) || (route === '/content' && lang === 'en')) {
        await page.screenshot({ path: `${OUT}/admin-${lang}-${width}${route.replace('/', '-')}.png`, fullPage: false });
      }
    }

    assert.deepEqual(errors, [], `browser errors for ${lang}@${width}: ${errors.join('; ')}`);
    summary.push(`PASS ${lang} ${width}x${height} (login, dashboard, theme, ${routes.length} routes)`);
    await context.close();
  }
} finally {
  await browser.close();
}
fs.writeFileSync(`${OUT}/admin-smoke.log`, summary.join('\n') + '\n');
console.log(summary.join('\n'));

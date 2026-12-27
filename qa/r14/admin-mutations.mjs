// R14 browser E2E: role-aware admin access plus real mutations, with cleanup by qa/r14/e2e_setup.py.
// Requires Next dev server on :3000, Django on :8000 (local SQLite dev data), and Chrome.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = 'qa/r14';
const CREATED_FILE = `${OUT}/created.json`;
const CREATED = {};
const seed = JSON.parse(fs.readFileSync(`${OUT}/seed.json`, 'utf8'));
const RUN = Date.now().toString(36);
const NEW_USER = `e2e_user_${RUN}`;
const PASSWORD = seed.password;
const CONF_TITLE = `E2E-Admin Flow ${RUN}`;
const EDITOR_CONF_TITLE = `E2E-Editor Flow ${RUN}`;
const IMPORT_SLUG = `e2e-import-${RUN}`;
const lines = [];

function saveCreated() {
  fs.writeFileSync(CREATED_FILE, JSON.stringify(CREATED, null, 2));
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
try {
  async function newPage() {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
    page.on('response', response => {
      if (response.status() >= 500) errors.push(`${response.status()} ${response.url()}`);
    });
    page.on('dialog', dialog => dialog.accept());
    return { context, page, errors };
  }

  async function loginWithForm(page, email, expectPath) {
    await page.goto(`${BASE}/fa/admin/login`, { waitUntil: 'networkidle' });
    await page.locator('#admin-email').fill(email);
    await page.locator('#admin-password').fill(PASSWORD);
    await page.getByRole('button', { name: 'ورود به سیستم', exact: true }).click();
    await page.waitForURL(url => url.pathname.startsWith(expectPath), { timeout: 20000 });
    await page.getByRole('heading', { level: 1 }).waitFor({ timeout: 15000 });
  }

  async function navHrefs(page) {
    return page.locator('#admin-nav a').evaluateAll(links => links.map(link => link.getAttribute('href')));
  }

  async function openRow(page, text) {
    const row = page.locator('main table tbody tr').filter({ hasText: text }).first();
    await row.waitFor({ timeout: 15000 });
    await row.getByRole('button', { name: 'بررسی', exact: true }).click();
    await page.locator('main form').waitFor({ timeout: 15000 });
  }

  async function createConference(page, title) {
    await page.locator('main select').first().selectOption('conferences');
    await page.getByRole('button', { name: 'افزودن', exact: true }).click();
    await page.locator('main form').waitFor({ timeout: 15000 });
    await page.locator('main form input[name="title_fa"]').fill(title);
    await page.locator('main form input[name="title_en"]').fill('E2E conference');
    await page.locator('main form select[name="scope"]').selectOption('international');
    await page.locator('main form select[name="attendance_mode"]').selectOption('hybrid');
    await page.locator('main form button[type="submit"], main form button:not([type])').last().click();
    await page.locator('main table tbody tr').filter({ hasText: title }).first().waitFor({ timeout: 15000 });
  }

  // ---------- Admin workflow ----------
  {
    const { context, page, errors } = await newPage();
    await page.goto(`${BASE}/fa/admin/login`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /توسعه: ورود/ }).click();
    await page.waitForURL(/\/fa\/admin\/?$/, { timeout: 20000 });
    await page.getByRole('heading', { level: 1 }).waitFor();
    const adminNav = await navHrefs(page);
    for (const path of ['/users', '/content', '/queue', '/imports', '/inbox', '/audit', '/profile', '/sessions']) {
      assert.ok(adminNav.includes(`/fa/admin${path}`), `admin nav missing ${path}`);
    }

    // Users: create, edit, role, status.
    await page.locator('#admin-nav a[href="/fa/admin/users"]').click();
    await page.waitForURL(/\/fa\/admin\/users\/?$/);
    await page.getByRole('button', { name: 'افزودن کاربر', exact: true }).click();
    const userForm = page.locator('main form');
    await userForm.locator('label', { hasText: 'نام کاربری' }).locator('input').fill(NEW_USER);
    await userForm.locator('label', { hasText: 'ایمیل' }).locator('input').fill(`${NEW_USER}@example.org`);
    await userForm.locator('label', { hasText: /^نام$/ }).locator('input').fill('E2E');
    await userForm.locator('label', { hasText: 'نام خانوادگی' }).locator('input').fill('Tester');
    await userForm.locator('label', { hasText: 'رمز عبور' }).locator('input').fill(PASSWORD);
    await userForm.locator('label', { hasText: 'Editor' }).locator('input[type="checkbox"]').check();
    await userForm.getByRole('button', { name: 'ساخت کاربر', exact: true }).click();
    await page.getByText(`کاربر ${NEW_USER} ساخته شد`).waitFor({ timeout: 15000 });
    CREATED.usernames = [NEW_USER];
    saveCreated();

    await page.getByLabel('جستجوی کاربران').fill(NEW_USER);
    await page.waitForLoadState('networkidle');
    await page.locator('main table tbody tr').filter({ hasText: NEW_USER }).first().getByRole('link', { name: 'جزئیات' }).click();
    await page.waitForURL(/\/fa\/admin\/users\/\d+\/?$/);
    await page.locator('main form').waitFor();
    await page.locator('main form label', { hasText: /^نام$/ }).locator('input').fill('E2E ویرایش');
    await page.getByRole('button', { name: 'ذخیرهٔ اطلاعات', exact: true }).click();
    await page.getByText('اطلاعات کاربر ذخیره شد').waitFor({ timeout: 15000 });
    await page.locator('label', { hasText: 'Reviewer' }).locator('input[type="checkbox"]').click();
    await page.getByText('نقش‌ها بروزرسانی شد').waitFor({ timeout: 15000 });
    assert.ok(await page.locator('label', { hasText: 'Reviewer' }).locator('input[type="checkbox"]').isChecked(), 'Reviewer role checkbox should stay checked');
    await page.getByRole('button', { name: 'غیرفعال‌سازی', exact: true }).click();
    await page.getByText('وضعیت کاربر تغییر کرد').waitFor({ timeout: 15000 });
    await page.locator('main header p').filter({ hasText: 'غیرفعال' }).waitFor();
    await page.getByRole('button', { name: 'فعال‌سازی', exact: true }).click();
    await page.getByText('وضعیت کاربر تغییر کرد').waitFor({ timeout: 15000 });
    lines.push('PASS admin: create user, edit profile, change roles, deactivate/activate');

    // Content create -> queue review -> publish -> revision -> archive.
    await page.locator('#admin-nav a[href="/fa/admin/content"]').click();
    await page.waitForURL(/\/fa\/admin\/content\/?$/);
    await createConference(page, CONF_TITLE);
    CREATED.conferences = [CONF_TITLE];
    saveCreated();

    await page.locator('#admin-nav a[href="/fa/admin/queue"]').click();
    await page.waitForURL(/\/fa\/admin\/queue\/?$/);
    await page.locator('main select').first().selectOption('conferences');
    await openRow(page, CONF_TITLE);
    await page.getByRole('button', { name: 'تأیید', exact: true }).click();
    await page.getByText('انجام شد').waitFor({ timeout: 15000 });
    await openRow(page, CONF_TITLE);
    await page.getByRole('button', { name: 'انتشار', exact: true }).click();
    await page.getByText('انجام شد').waitFor({ timeout: 15000 });

    await page.locator('#admin-nav a[href="/fa/admin/content"]').click();
    await page.waitForURL(/\/fa\/admin\/content\/?$/);
    await page.locator('main select').first().selectOption('conferences');
    await openRow(page, CONF_TITLE);
    await page.locator('main form input[name="title_en"]').fill(`E2E Revised ${RUN}`);
    await page.getByRole('button', { name: 'ارسال تغییرات برای بررسی', exact: true }).click();
    await page.getByText('انجام شد').waitFor({ timeout: 15000 });

    await page.locator('#admin-nav a[href="/fa/admin/queue"]').click();
    await page.waitForURL(/\/fa\/admin\/queue\/?$/);
    await page.locator('main select').first().selectOption('conferences');
    await page.locator('main select').nth(1).selectOption('revisions');
    await openRow(page, CONF_TITLE);
    await page.getByRole('button', { name: 'تأیید نسخه', exact: true }).click();
    await page.getByText('انجام شد').waitFor({ timeout: 15000 });
    await openRow(page, CONF_TITLE);
    await page.getByRole('button', { name: 'انتشار نسخه', exact: true }).click();
    await page.getByText('انجام شد').waitFor({ timeout: 15000 });

    await page.locator('#admin-nav a[href="/fa/admin/content"]').click();
    await page.waitForURL(/\/fa\/admin\/content\/?$/);
    await page.locator('main select').first().selectOption('conferences');
    await openRow(page, CONF_TITLE);
    assert.equal(await page.locator('main form input[name="title_en"]').inputValue(), `E2E Revised ${RUN}`);
    await page.getByRole('button', { name: 'بایگانی', exact: true }).click();
    await page.getByText('انجام شد').waitFor({ timeout: 15000 });
    lines.push('PASS admin: create draft, approve, publish, revision approve + publish, archive');

    // Import preview -> apply -> rollback.
    await page.locator('#admin-nav a[href="/fa/admin/imports"]').click();
    await page.waitForURL(/\/fa\/admin\/imports\/?$/);
    const rows = [{ slug: IMPORT_SLUG, internal_id: IMPORT_SLUG, original_title: `E2E Imported Opportunity ${RUN}`, opportunity_type: 'open_grant' }];
    await page.locator('main textarea').fill(JSON.stringify(rows));
    await page.getByRole('button', { name: 'پیش‌نمایش', exact: true }).click();
    const previewPre = page.locator('main fieldset pre').first();
    await previewPre.waitFor({ timeout: 15000 });
    const preview = JSON.parse(await previewPre.innerText());
    assert.equal(preview.would_create, 1);
    await page.getByRole('button', { name: 'ثبت داده‌ها', exact: true }).click();
    await page.waitForFunction(() => {
      const pre = document.querySelector('main fieldset pre');
      return pre && pre.textContent.includes('"created"');
    }, { timeout: 15000 });
    const applied = JSON.parse(await previewPre.innerText());
    assert.equal(applied.created, 1);
    assert.ok(applied.batch_id);
    CREATED.batches = [applied.batch_id];
    saveCreated();
    await page.locator('main button', { hasText: /^بررسی$/ }).first().click();
    await page.getByRole('button', { name: 'بازگردانی', exact: true }).waitFor({ timeout: 15000 });
    await page.getByRole('button', { name: 'بازگردانی', exact: true }).click();
    await page.waitForFunction(() => [...document.querySelectorAll('main pre')].some(pre => pre.textContent.includes('rolled_back') || pre.textContent.includes('"ok"')), { timeout: 15000 });
    lines.push('PASS admin: import preview, apply and rollback');

    // Inbox: public correction -> triage approve.
    const correctionRes = await fetch(`${BASE}/api/v1/corrections/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        report_type: 'correction_request',
        suggested_value: `E2E correction ${RUN}`,
        description: 'The official page announces a new deadline for this call.',
        evidence_url: 'https://example.org/deadline',
        submitter_email: 'e2e@example.org',
      }),
    });
    assert.equal(correctionRes.status, 201);
    const correction = await correctionRes.json();
    CREATED.corrections = [correction.tracking_id];
    saveCreated();
    await page.locator('#admin-nav a[href="/fa/admin/inbox"]').click();
    await page.waitForURL(/\/fa\/admin\/inbox\/?$/);
    await page.locator('main select').first().selectOption('corrections');
    await page.locator('main table tbody tr').filter({ hasText: correction.tracking_id }).first().getByRole('button', { name: 'بررسی', exact: true }).click();
    await page.locator('main fieldset textarea').fill('E2E resolved');
    await page.getByRole('button', { name: 'تأیید', exact: true }).click();
    await page.getByText('انجام شد').waitFor({ timeout: 15000 });
    const statusRes = await fetch(`${BASE}/api/v1/corrections/${correction.tracking_id}/`);
    assert.equal(statusRes.status, 200);
    const statusBody = await statusRes.json();
    assert.equal(statusBody.status, 'approved');
    lines.push('PASS admin: inbox correction triage');

    // Audit: new events are visible.
    await page.locator('#admin-nav a[href="/fa/admin/audit"]').click();
    await page.waitForURL(/\/fa\/admin\/audit\/?$/);
    await page.getByLabel('فیلتر بر اساس عملیات').fill('admin:user_created');
    await page.locator('main table tbody tr').filter({ hasText: 'admin:user_created' }).first().waitFor({ timeout: 15000 });
    lines.push('PASS admin: audit log shows the new user event');

    assert.deepEqual(errors, [], `admin browser errors: ${errors.join('; ')}`);
    await context.close();
  }

  // ---------- Reviewer role ----------
  {
    const { context, page, errors } = await newPage();
    await loginWithForm(page, 'e2e_reviewer@example.org', '/fa/admin/queue');
    const nav = await navHrefs(page);
    assert.ok(nav.includes('/fa/admin/queue') && nav.includes('/fa/admin/inbox'));
    for (const hidden of ['', '/users', '/content', '/imports', '/audit']) {
      assert.ok(!nav.includes(`/fa/admin${hidden}`), `reviewer should not see /fa/admin${hidden}`);
    }
    await page.locator('main select').first().selectOption('conferences');
    await openRow(page, 'E2E-Reviewer Draft');
    await page.getByRole('button', { name: 'تأیید', exact: true }).click();
    await page.getByText('انجام شد').waitFor({ timeout: 15000 });
    await openRow(page, 'E2E-Reviewer Draft');
    assert.equal(await page.getByRole('button', { name: 'انتشار', exact: true }).count(), 0, 'reviewer must not see Publish');
    assert.equal(await page.getByRole('button', { name: 'حذف پیش‌نویس', exact: true }).count(), 0, 'reviewer must not see Delete draft');
    assert.ok(await page.getByRole('button', { name: 'تأیید', exact: true }).count() > 0);
    assert.deepEqual(errors, [], `reviewer browser errors: ${errors.join('; ')}`);
    lines.push('PASS reviewer: lands on queue, approves draft, no publish/delete controls');
    await context.close();
  }

  // ---------- Editor role ----------
  {
    const { context, page, errors } = await newPage();
    await loginWithForm(page, 'e2e_editor@example.org', '/fa/admin/content');
    const nav = await navHrefs(page);
    assert.ok(nav.includes('/fa/admin/content') && nav.includes('/fa/admin/queue') && nav.includes('/fa/admin/imports') && nav.includes('/fa/admin/inbox'));
    for (const hidden of ['', '/users', '/audit']) {
      assert.ok(!nav.includes(`/fa/admin${hidden}`), `editor should not see /fa/admin${hidden}`);
    }
    const options = await page.locator('main select').first().locator('option').evaluateAll(items => items.map(item => item.value));
    assert.ok(!options.includes('sources'), 'editor content selector must not offer sources');
    await createConference(page, EDITOR_CONF_TITLE);
    await openRow(page, EDITOR_CONF_TITLE);
    await page.getByRole('button', { name: 'تأیید', exact: true }).click();
    await page.getByText('انجام شد').waitFor({ timeout: 15000 });
    await openRow(page, EDITOR_CONF_TITLE);
    await page.getByRole('button', { name: 'انتشار', exact: true }).click();
    await page.getByText('انجام شد').waitFor({ timeout: 15000 });
    await openRow(page, EDITOR_CONF_TITLE);
    assert.ok(await page.getByRole('button', { name: 'ارسال تغییرات برای بررسی', exact: true }).count() > 0);
    assert.equal(await page.getByRole('button', { name: 'حذف پیش‌نویس', exact: true }).count(), 0, 'editor must not see Delete draft');
    assert.deepEqual(errors, [], `editor browser errors: ${errors.join('; ')}`);
    lines.push('PASS editor: lands on content, creates/reviews/publishes, no admin controls');
    await context.close();
  }

  // ---------- Source Manager role ----------
  {
    const { context, page, errors } = await newPage();
    await loginWithForm(page, 'e2e_source@example.org', '/fa/admin/content');
    const nav = await navHrefs(page);
    assert.ok(nav.includes('/fa/admin/content') && nav.includes('/fa/admin/profile'));
    for (const hidden of ['', '/users', '/queue', '/imports', '/inbox', '/audit']) {
      assert.ok(!nav.includes(`/fa/admin${hidden}`), `source manager should not see /fa/admin${hidden}`);
    }
    const options = await page.locator('main select').first().locator('option').evaluateAll(items => items.map(item => item.value));
    assert.deepEqual(options, ['sources']);
    assert.deepEqual(errors, [], `source manager browser errors: ${errors.join('; ')}`);
    lines.push('PASS source manager: lands on content with sources only');
    await context.close();
  }

  // ---------- Support role ----------
  {
    const { context, page, errors } = await newPage();
    await loginWithForm(page, 'e2e_support@example.org', '/fa/admin/profile');
    const nav = await navHrefs(page);
    assert.deepEqual(nav, ['/fa/admin/profile', '/fa/admin/sessions']);
    assert.deepEqual(errors, [], `support browser errors: ${errors.join('; ')}`);
    lines.push('PASS support: lands on profile with only profile and sessions');
    await context.close();
  }

  // ---------- Plain user denied ----------
  {
    const { context, page, errors } = await newPage();
    await page.goto(`${BASE}/fa/admin/login`, { waitUntil: 'networkidle' });
    await page.locator('#admin-email').fill('e2e_plain@example.org');
    await page.locator('#admin-password').fill(PASSWORD);
    await page.getByRole('button', { name: 'ورود به سیستم', exact: true }).click();
    await page.getByText('حساب شما به پنل مدیریت دسترسی ندارد').waitFor({ timeout: 15000 });
    assert.ok(page.url().endsWith('/fa/admin/login'));
    assert.equal(await page.locator('#admin-nav').count(), 0);
    assert.deepEqual(errors, [], `plain user browser errors: ${errors.join('; ')}`);
    lines.push('PASS plain user: denied admin panel login');
    await context.close();
  }
} finally {
  await browser.close();
}
fs.writeFileSync(`${OUT}/admin-mutations.log`, lines.join('\n') + '\n');
console.log(lines.join('\n'));

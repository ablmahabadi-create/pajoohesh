import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH, args:['--enable-unsafe-swiftshader']});
try {
  for (const [lang,width,height] of [['fa',1440,960],['en',390,844],['fa',390,844]]) {
    const page = await browser.newPage({viewport:{width,height}});
    const errors = [], requests = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => requests.push(r.url()));
    page.on('response', r => {if(r.status()>=400) errors.push(`${r.status()} ${r.url()}`)});
    await page.goto(`${process.env.BASE_URL || 'http://localhost:3000'}/${lang}`, {waitUntil:'networkidle'});
    assert.equal(await page.locator('html').getAttribute('dir'),lang==='fa'?'rtl':'ltr');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
    assert.match(await page.locator('meta[name=robots]').getAttribute('content'),/noindex/);
    const hero = page.locator('.planet canvas');
    await hero.waitFor({timeout:20000});
    await page.screenshot({path:'qa/hero-' + lang + '-' + width + '.png'});
    assert.ok(!requests.some(x=>x.includes('/map.webp')));
    const globe=page.locator('.planet button');
    if(await globe.isVisible()) {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const size = await hero.boundingBox();
      await hero.click({position:{x:size.width * .665,y:size.height * .57}});
      await page.locator('.destinations select').waitFor();
      assert.equal(await page.locator('.destinations select').inputValue(),'IND');
      await page.locator('.destinations .tags button').first().click();
      await page.locator('dialog canvas').waitFor({timeout:20000});
      const surface = page.locator('dialog canvas');
      const bounds = await surface.boundingBox();
      await surface.click({position:{x:bounds.width * .665,y:bounds.height * .57}});
      await page.locator('.destinations select').evaluate(select => select.value).then(value => assert.equal(value,'IND'));
      assert.ok(await page.locator('.destinations .primary').isDisabled());
      await page.locator('.destinations .tags button').nth(1).click();
      assert.equal(await page.locator('.destinations select').inputValue(),'DEU');
      await page.locator('.destinations select').selectOption('ISR');
      assert.match(await page.locator('.destinations h3').innerText(),lang==='fa'?/رژیم صهیونیستی/:/Zionist regime/);
      const text = await page.locator('body').innerText();
      assert.ok(!text.includes('اسرائیل') && !text.includes('Israel'));
      await page.keyboard.press('Escape');
      await page.locator('dialog[open]').waitFor({state:'hidden'});
    }
    await page.locator('.filters button').last().click();
    await page.locator('dialog .calendar button').first().click();
    await page.locator('.days button').first().click();
    await page.keyboard.press('Escape');
    assert.deepEqual(errors,[]);
    console.log('PASS',lang,width);
    await page.close();
  }
} finally { await browser.close(); }

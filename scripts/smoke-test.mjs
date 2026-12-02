// End-to-end smoke test (Playwright + Chrome). Start the server first: npm run build && npm run serve
// Then: node scripts/smoke-test.mjs [baseUrl]
import { chromium } from 'playwright';

const BASE = process.argv[2] || 'http://localhost:5173/sado-khona-audio/';
const results = [];
const ok = (name, cond, info = '') => {
  results.push({ name, pass: !!cond, info });
  console.log(`${cond ? '✓' : '✗'} ${name}${info ? '  — ' + info : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(e.message));
const go = async (route) => {
  await page.goto(BASE + '#' + route, { waitUntil: 'networkidle' });
  await sleep(300);
};
const progress = () => page.locator('section[aria-label] input[type=range]').first().inputValue().then(Number);

// 1. Every page opens with its own title and an h1
const routes = ['/', '/catalog', '/audiobooks', '/podcasts', '/lectures', '/collections', '/collections/persian-classics', '/search', '/work/1984', '/discover', '/library', '/about', '/profile', '/nope'];
const titles = new Set();
for (const r of routes) {
  await go(r);
  const h1 = await page.locator('h1').first().textContent();
  titles.add(await page.title());
  ok(`page ${r}`, h1 && h1.trim().length > 0, h1?.trim().slice(0, 40));
}
ok('unique page titles', titles.size >= routes.length - 1, `${titles.size} titles`);

// 2. Default language is Tajik; switching works and persists
await page.evaluate(() => localStorage.clear());
await go('/');
ok('default language tg', (await page.getAttribute('html', 'lang')) === 'tg');
await page.getByRole('button', { name: 'RU', exact: true }).first().click();
ok('switch to RU', (await page.locator('header nav').first().textContent()).includes('Каталог'));
await page.getByRole('button', { name: 'EN', exact: true }).first().click();
ok('switch to EN', (await page.locator('header nav').first().textContent()).includes('Catalogue'));
await page.reload({ waitUntil: 'networkidle' });
ok('language persists after reload', (await page.getAttribute('html', 'lang')) === 'en');
await page.getByRole('button', { name: 'TJ', exact: true }).first().click();
ok('Tajik letters on screen', /[ӣӯқғҳҷ]/.test(await page.locator('body').textContent()));

// 3. Player: play, keep playing across navigation
await go('/work/1984');
await page.getByRole('button', { name: 'Гӯш кардан' }).first().click();
await sleep(2200);
const t1 = await progress();
ok('audio plays', t1 > 0.5, `t=${t1.toFixed(1)}s`);
await page.locator('header nav a', { hasText: 'Феҳрист' }).click();
await sleep(1500);
await page.locator('header nav a', { hasText: 'Подкастҳо' }).click();
await sleep(1500);
const t2 = await progress();
ok('playback continues across pages', t2 > t1 + 1.5, `t=${t2.toFixed(1)}s on ${await page.evaluate(() => location.hash)}`);
ok('pause button shown while playing', (await page.locator('button[aria-label="Таваққуф"]:visible').count()) > 0);

// speed, sleep timer, bookmark, next chapter, expanded
await page.getByRole('button', { name: 'Суръат' }).click();
await page.getByRole('menuitemradio', { name: '1.5×' }).click();
ok('speed 1.5×', (await page.getByRole('button', { name: 'Суръат' }).textContent()).includes('1.5'));
await page.getByRole('button', { name: 'Таймери хоб' }).click();
await page.getByRole('menuitemradio', { name: '15 дақ' }).click();
ok('sleep timer set', (await page.getByRole('button', { name: 'Таймери хоб' }).locator('.text-red-soft').count()) > 0);
await page.getByRole('button', { name: 'Хатчӯб гузоштан' }).first().click();
await sleep(200);
ok('bookmark saved', (await page.evaluate(() => JSON.parse(localStorage.getItem('sado-khona:library')).bookmarks.length)) === 1);
await page.getByRole('button', { name: 'Боби навбатӣ' }).first().click();
await sleep(1200);
ok('next chapter', (await page.locator('section[aria-label] p', { hasText: 'Рӯзнома' }).count()) > 0);
await page.getByRole('button', { name: 'Кушодани плеер' }).first().click();
await sleep(500);
ok('expanded player opens', await page.getByRole('dialog').isVisible());
await page.getByRole('button', { name: 'Хурд кардани плеер' }).click();
await page.getByRole('button', { name: 'Суръат' }).click();
await page.getByRole('menuitemradio', { name: '1×' }).click();

// 4. Position saved and resumed
await sleep(3500);
await page.locator('button[aria-label="Таваққуф"]:visible').first().click();
const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('sado-khona:library')).positions['1984']);
ok('position saved', saved && saved.chapterIndex === 1 && saved.time > 1, JSON.stringify(saved));
await page.reload({ waitUntil: 'networkidle' });
await go('/work/1984');
await sleep(600);
ok('resume offered after reload', (await page.getByRole('button', { name: /Идома аз/ }).count()) > 0);
await page.getByRole('button', { name: /Идома аз/ }).click();
await sleep(1500);
const t3 = await progress();
ok('resumes from saved time', t3 >= saved.time - 0.5, `saved ${saved.time.toFixed(1)} → now ${t3.toFixed(1)}`);
await page.locator('button[aria-label="Таваққуф"]:visible').first().click();

// 5. Favourites + history + playlists
await page.getByRole('button', { name: /Ба интихобшудаҳо/ }).first().click();
await page.reload({ waitUntil: 'networkidle' });
await go('/library?tab=favorites');
ok('favourite persists', (await page.locator('[data-work="1984"]').count()) > 0);
await go('/library?tab=history');
ok('history recorded', (await page.locator('[role=tabpanel] li').count()) >= 2);
await go('/library?tab=playlists');
await page.getByPlaceholder('Номи маҷмӯа').fill('Барои роҳ');
await page.getByRole('button', { name: 'Сохтан' }).click();
ok('playlist created', (await page.locator('h3', { hasText: 'Барои роҳ' }).count()) === 1);

// 6. Unavailable audio shows a message, not a dead Play button
await go('/work/masnavi');
ok('soon: no listen button', (await page.getByRole('button', { name: 'Гӯш кардан' }).count()) === 0);
ok('soon: clear message', (await page.locator('[role=status]').textContent()).length > 20);

// 7. Search panel
await go('/');
await page.getByRole('button', { name: 'Ҷустуҷӯ' }).first().click();
await page.getByRole('dialog').locator('input').fill('хайям');
await sleep(200);
ok('search finds Khayyam (Russian query, Tajik title)', (await page.getByRole('dialog').textContent()).includes('Рубоиёт'));
await page.getByRole('dialog').locator('input').press('Enter');
await sleep(400);
ok('search page with query', (await page.evaluate(() => location.hash)).startsWith('#/search?q='));
await page.locator('header button[aria-label="Ҷустуҷӯ"]').click();
ok('search history shown', (await page.getByRole('dialog').textContent()).includes('хайям'));
await page.keyboard.press('Escape');

// 8. Catalogue filters without reload
await go('/catalog');
await page.evaluate(() => (window.__noReload = true));
await page.getByRole('button', { name: 'Подкастҳо', exact: true }).click();
await sleep(200);
const n1 = await page.locator('[data-work]').count();
ok('filter by type', n1 === 6, `${n1} podcasts`);
await page.getByRole('button', { name: 'Ҳама', exact: true }).first().click();
await page.getByRole('button', { name: 'Таърих', exact: true }).click();
await sleep(200);
ok('filter by category', (await page.locator('[data-work]').count()) === 4);
await page.getByRole('button', { name: 'То 1 соат', exact: true }).click();
await sleep(200);
ok('filter by duration', (await page.locator('[data-work]').count()) === 1);
ok('no page reload while filtering', await page.evaluate(() => window.__noReload === true));
await go('/catalog?q=Пушкин');
ok('search by author', (await page.locator('[data-work]').count()) === 1);

// 9. Discover — listen by time
await go('/discover');
await page.getByRole('radio', { name: '5 дақиқа', exact: true }).click();
await sleep(300);
ok('listen by time: 5 min', (await page.locator('[data-work]').count()) > 2);

// 10. Mobile
const m = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
await m.goto(BASE + '#/work/gulistan', { waitUntil: 'networkidle' });
const sw = await m.evaluate(() => document.documentElement.scrollWidth);
ok('mobile: no horizontal scroll', sw <= 390, `scrollWidth ${sw}`);
await m.getByRole('button', { name: 'Гӯш кардан' }).first().click();
await sleep(1200);
ok('mobile: mini player visible', await m.getByRole('button', { name: 'Кушодани плеер' }).first().isVisible());
await m.getByRole('button', { name: 'Кушодани плеер' }).first().click();
await sleep(500);
ok('mobile: full-screen player', await m.getByRole('dialog').isVisible());
ok('mobile: tab bar', await m.locator('nav[aria-label=Tabs]').isVisible());

ok('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);

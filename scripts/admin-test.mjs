// Admin panel smoke test (demo mode). Server must be running: npm run serve
import { chromium } from 'playwright';
const BASE = process.argv[2] || 'http://localhost:5173/sado-khona-audio/';
const SHOTS = process.argv[3] || '';
let pass = 0, fail = 0;
const ok = (n, c, i = '') => { c ? pass++ : fail++; console.log(`${c ? '✓' : '✗'} ${n}${i ? '  — ' + i : ''}`); };
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const shot = async (n) => SHOTS && p.screenshot({ path: `${SHOTS}/${n}.png` });
await p.goto(BASE + '#/', { waitUntil: 'networkidle' });
await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
await p.reload({ waitUntil: 'networkidle' });

ok('login icon in header', await p.locator('header a[href="#/admin"]').isVisible());
await p.locator('header a[href="#/admin"]').click();
await p.waitForTimeout(300);
await shot('a_login');
await p.getByLabel('Логин').fill('admin');
await p.getByLabel('Пароль', { exact: true }).fill('wrong');
await p.getByRole('button', { name: 'Войти' }).click();
await p.waitForTimeout(600);
ok('wrong password rejected', await p.getByRole('alert').isVisible());
await p.getByLabel('Пароль', { exact: true }).fill('sado2026');
await p.getByRole('button', { name: 'Войти' }).click();
await p.waitForTimeout(700);
ok('logged in → overview', await p.getByRole('heading', { name: 'Обзор' }).isVisible());
await shot('a_overview');

// create
await p.goto(BASE + '#/admin/works', { waitUntil: 'networkidle' });
await shot('a_works');
await p.getByRole('link', { name: 'Добавить материал' }).click();
await p.waitForTimeout(300);
await p.getByLabel('Название TJ').fill('Достони озмоишӣ');
await p.getByLabel('Название RU').fill('Тестовая повесть');
await p.getByLabel('Название EN').fill('Test Tale');
await p.getByLabel('Короткое описание RU').fill('Материал, добавленный из панели.');
await p.getByRole('button', { name: 'Луна' }).click();
await shot('a_editor');
await p.getByRole('button', { name: 'Сохранить' }).click();
await p.waitForTimeout(600);
ok('new work saved, url switched', (await p.evaluate(() => location.hash)) === '#/admin/works/test-tale');
await p.goto(BASE + '#/catalog?q=Test', { waitUntil: 'networkidle' });
ok('new work visible in catalogue', (await p.locator('[data-work="test-tale"]').count()) === 1);

// edit
await p.goto(BASE + '#/admin/works/1984', { waitUntil: 'networkidle' });
await p.getByLabel('Название TJ').fill('1984 (таҳрир шуд)');
await p.getByRole('button', { name: 'Сохранить' }).click();
await p.waitForTimeout(500);
await p.goto(BASE + '#/work/1984', { waitUntil: 'networkidle' });
ok('edit visible on site', (await p.locator('h1').textContent()).includes('таҳрир шуд'));

// delete with confirm
await p.goto(BASE + '#/admin/works', { waitUntil: 'networkidle' });
await p.getByRole('button', { name: 'Удалить: Достони озмоишӣ' }).click();
await shot('a_confirm');
await p.getByRole('alertdialog').getByRole('button', { name: 'Удалить' }).click();
await p.waitForTimeout(500);
ok('work deleted', (await p.getByRole('button', { name: 'Удалить: Достони озмоишӣ' }).count()) === 0);

// home settings: hide popular
await p.goto(BASE + '#/admin/home', { waitUntil: 'networkidle' });
await shot('a_home');
await p.locator('li', { hasText: 'Популярное' }).getByRole('switch').click();
await p.getByRole('button', { name: 'Сохранить' }).click();
await p.waitForTimeout(500);
await p.goto(BASE + '#/', { waitUntil: 'networkidle' });
ok('home block hidden', (await p.getByRole('heading', { name: 'Маъмул' }).count()) === 0);

// texts: change hero title (tg)
await p.goto(BASE + '#/admin/texts', { waitUntil: 'networkidle' });
await shot('a_texts');
await p.getByLabel('hero.title TJ').fill('Садоҳои нав');
await p.getByRole('button', { name: 'Сохранить тексты' }).click();
await p.waitForTimeout(500);
await p.goto(BASE + '#/', { waitUntil: 'networkidle' });
ok('text change on home', (await p.locator('h1').textContent()) === 'Садоҳои нав');

// collections + authors
await p.goto(BASE + '#/admin/collections/new', { waitUntil: 'networkidle' });
await p.getByLabel('Название TJ').fill('Барои шаб');
await p.getByLabel('Материал для добавления').selectOption('khayyam-rubaiyat');
await p.getByRole('button', { name: 'Добавить', exact: true }).click();
await p.getByRole('button', { name: 'Сохранить' }).click();
await p.waitForTimeout(500);
await p.goto(BASE + '#/collections', { waitUntil: 'networkidle' });
ok('new collection on site', (await p.getByText('Барои шаб').count()) > 0);
await p.goto(BASE + '#/admin/authors', { waitUntil: 'networkidle' });
await p.getByRole('button', { name: 'Удалить: Джордж Оруэлл' }).click();
ok('author with works protected', (await p.getByRole('alertdialog').textContent()).includes('Нельзя удалить'));
await p.getByRole('alertdialog').getByRole('button', { name: 'Понятно' }).click();

// persistence + reset
await p.reload({ waitUntil: 'networkidle' });
await p.goto(BASE + '#/work/1984', { waitUntil: 'networkidle' });
ok('changes persist after reload', (await p.locator('h1').textContent()).includes('таҳрир шуд'));
await p.goto(BASE + '#/admin', { waitUntil: 'networkidle' });
await p.getByRole('button', { name: 'Сбросить к демо-данным' }).click();
await p.getByRole('alertdialog').getByRole('button', { name: 'Сбросить всё' }).click();
await p.waitForTimeout(500);
await p.goto(BASE + '#/', { waitUntil: 'networkidle' });
ok('reset restores demo', (await p.locator('h1').textContent()) === 'Ҳикояҳое, ки бояд шунид');

// logout
await p.goto(BASE + '#/admin', { waitUntil: 'networkidle' });
await p.getByRole('button', { name: 'Выйти' }).last().click();
await p.goto(BASE + '#/admin/works', { waitUntil: 'networkidle' });
ok('logout requires login again', await p.getByRole('button', { name: 'Войти' }).isVisible());

// mobile
const m = await b.newPage({ viewport: { width: 390, height: 844 } });
await m.goto(BASE + '#/', { waitUntil: 'networkidle' });
ok('mobile: login icon visible', await m.locator('header a[href="#/admin"]').isVisible());
ok('no console errors', errors.length === 0, errors.slice(0, 2).join(' | '));
console.log(`\n${pass}/${pass + fail} passed`);
await b.close();
process.exit(fail ? 1 : 0);

import { useMemo, useState } from 'react';
import { LuExternalLink, LuGlobe, LuHeadphones, LuLock } from 'react-icons/lu';
import { useI18n } from '../context/I18nContext';
import { home } from '../data/store';
import { DEFAULT_SITE, PRESETS, type SiteMode, type SitePreset, type SiteSettings, siteMessage } from '../data/site';
import { Link } from '../lib/router';
import { useAdmin } from './AdminApp';
import { btnGhost, btnPrimary, L10nField, PageHead, useConfirm } from './ui';

const MODES: { id: SiteMode; title: string; text: string; icon: typeof LuGlobe }[] = [
  { id: 'open', title: 'Сайт открыт', text: 'Всё работает как обычно: каталог и прослушивание доступны всем.', icon: LuGlobe },
  { id: 'listening', title: 'Закрыть все книги', text: 'Каталог виден, но слушать нельзя. Вверху сайта и на кнопках — ваше сообщение.', icon: LuHeadphones },
  { id: 'closed', title: 'Закрыть сайт', text: 'Посетители видят только заставку с сообщением. Вы, войдя в панель, видите сайт как обычно.', icon: LuLock },
];

const PRESET_RU: Record<SitePreset, string> = {
  work: 'В работе',
  processing: 'Книги в обработке',
  editing: 'Идёт редактирование',
  update: 'Обновление',
  custom: 'Свой текст',
};

export function SiteAdmin() {
  useI18n();
  const { save } = useAdmin();
  const confirm = useConfirm();
  const saved: SiteSettings = { ...DEFAULT_SITE, ...(home.site ?? {}) };
  const [s, setS] = useState<SiteSettings>(() => structuredClone(saved));
  const dirty = useMemo(() => JSON.stringify(s) !== JSON.stringify(saved), [s, saved]);
  const preview = siteMessage('tg', s);

  const submit = async () => {
    if (s.mode !== 'open' && saved.mode === 'open') {
      const what = s.mode === 'closed' ? 'Закрыть сайт для всех посетителей?' : 'Закрыть прослушивание всех книг для посетителей?';
      if (!(await confirm(`${what} Открыть обратно можно здесь же в любой момент.`, 'Закрыть'))) return;
    }
    await save((d) => {
      d.home = { ...d.home, site: s };
    }, s.mode === 'open' ? 'Сайт открыт для всех' : s.mode === 'closed' ? 'Сайт закрыт для посетителей' : 'Прослушивание закрыто для посетителей');
  };

  return (
    <>
      <PageHead
        title="Доступ к сайту"
        sub="Закройте сайт или прослушивание на время работы — и откройте одной кнопкой."
        actions={
          <Link to="/" className={btnGhost}>
            <LuExternalLink size={16} /> Посмотреть сайт
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3" role="radiogroup" aria-label="Режим сайта">
        {MODES.map((m) => {
          const on = s.mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setS({ ...s, mode: m.id })}
              className={`rounded-xl border p-5 text-left transition-colors ${on ? (m.id === 'open' ? 'border-cream bg-cream/10' : 'border-red-soft bg-red/20') : 'border-cream/10 bg-graphite/60 hover:border-cream/30'}`}
            >
              <m.icon size={20} className={on ? (m.id === 'open' ? 'text-cream' : 'text-red-soft') : 'text-cream/50'} />
              <p className="mt-3 font-serif text-[1.25rem]">{m.title}</p>
              <p className="mt-1 text-[0.82rem] leading-relaxed text-cream/55">{m.text}</p>
              {saved.mode === m.id && <p className="mt-3 text-[0.72rem] text-cream/45">Сейчас на сайте</p>}
            </button>
          );
        })}
      </div>

      {s.mode !== 'open' && (
        <section className="mt-6 grid grid-cols-1 gap-6 rounded-xl border border-cream/10 bg-graphite/60 p-5 sm:p-6 lg:grid-cols-[1fr_1fr]">
          <div>
            <h2 className="font-serif text-[1.3rem]">Что увидят посетители</h2>
            <p className="mt-1 text-[0.8rem] text-cream/45">Готовые тексты переведены на таджикский, русский и английский.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {(Object.keys(PRESET_RU) as SitePreset[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setS({ ...s, preset: p })}
                  aria-pressed={s.preset === p}
                  className={`h-9 rounded-full border px-4 text-sm transition-colors ${s.preset === p ? 'border-cream bg-cream text-ink' : 'border-cream/20 text-cream/75 hover:border-cream/50'}`}
                >
                  {PRESET_RU[p]}
                </button>
              ))}
            </div>
            {s.preset === 'custom' && (
              <div className="mt-5 space-y-5">
                <L10nField label="Заголовок" value={s.title} onChange={(v) => setS({ ...s, title: v })} required />
                <L10nField label="Текст (необязательно)" value={s.text} onChange={(v) => setS({ ...s, text: v })} multiline />
              </div>
            )}
          </div>
          <div>
            <p className="mb-2 text-[0.8rem] text-cream/45">Предпросмотр (таджикский)</p>
            <div className="rounded-lg border border-cream/10 bg-ink p-6">
              <p className="font-serif text-[1.8rem] leading-tight">{preview.title || '—'}</p>
              {preview.text && <p className="mt-3 text-cream/65">{preview.text}</p>}
            </div>
            {s.preset !== 'custom' && (
              <p className="mt-3 text-[0.78rem] text-cream/45">
                RU: {PRESETS[s.preset].title.ru}. {PRESETS[s.preset].text.ru}
              </p>
            )}
          </div>
        </section>
      )}

      <div className="mt-6 flex items-center gap-3">
        <button type="button" className={btnPrimary} disabled={!dirty || (s.mode !== 'open' && s.preset === 'custom' && !s.title.tg && !s.title.ru)} onClick={submit}>
          {s.mode === 'open' ? 'Сохранить — сайт открыт' : s.mode === 'closed' ? 'Сохранить — закрыть сайт' : 'Сохранить — закрыть книги'}
        </button>
        {dirty && <span className="text-[0.8rem] text-cream/50">Есть несохранённые изменения</span>}
      </div>
    </>
  );
}

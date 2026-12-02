import { useI18n } from '../context/I18nContext';
import { languages } from '../locales';

export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div role="group" aria-label={t.nav.language} className={`flex items-center text-[0.78rem] font-medium ${className}`}>
      {languages.map((x, i) => (
        <span key={x.code} className="flex items-center">
          {i > 0 && <span aria-hidden="true" className="px-1.5 opacity-30">|</span>}
          <button
            type="button"
            onClick={() => setLang(x.code)}
            aria-pressed={lang === x.code}
            lang={x.code}
            title={x.code === 'tg' ? 'Тоҷикӣ' : x.code === 'ru' ? 'Русский' : 'English'}
            className={`rounded px-1 py-1 tracking-wide transition-opacity ${lang === x.code ? 'opacity-100 underline decoration-red-soft decoration-2 underline-offset-[6px]' : 'opacity-50 hover:opacity-100'}`}
          >
            {x.label}
          </button>
        </span>
      ))}
    </div>
  );
}

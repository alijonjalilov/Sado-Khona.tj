import { LuUser } from 'react-icons/lu';
import { EmptyState } from '../components/ui';
import { useI18n } from '../context/I18nContext';
import { useMeta } from '../hooks/useMeta';
import { Link } from '../lib/router';

export function ProfilePage() {
  const { t } = useI18n();
  useMeta(`${t.profile.title} — SADO-KHONA`, t.profile.text);
  return (
    <div className="wrap pt-28 sm:pt-32">
      <h1 className="display text-[clamp(3rem,8vw,6.5rem)]">{t.profile.title}</h1>
      <div className="mt-12 flex max-w-xl items-start gap-6 border-t border-cream/15 pt-8">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-graphite">
          <LuUser size={26} />
        </span>
        <div>
          <p className="font-serif text-2xl">{t.profile.guest}</p>
          <p className="mt-2 text-cream/65">{t.profile.text}</p>
          <Link to="/library" className="btn-primary mt-6">{t.profile.toLibrary}</Link>
        </div>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  const { t } = useI18n();
  useMeta(`${t.common.notFound} — SADO-KHONA`, t.common.notFoundText);
  return (
    <div className="wrap pt-32">
      <h1 className="display text-[clamp(3rem,8vw,6rem)]">{t.common.notFound}</h1>
      <div className="mt-8">
        <EmptyState text={t.common.notFoundText} action={<Link to="/" className="btn-primary">{t.common.toHome}</Link>} />
      </div>
    </div>
  );
}

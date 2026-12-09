import { EmptyState } from '../components/ui';
import { useI18n } from '../context/I18nContext';
import { useMeta } from '../hooks/useMeta';
import { Link } from '../lib/router';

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

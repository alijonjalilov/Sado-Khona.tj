import { LuShoppingBag } from 'react-icons/lu';
import { useI18n } from '../context/I18nContext';
import type { Work } from '../data/types';
import { lastPurchase, useAccount } from '../lib/account';

/** Small mark on a cover: this listener has bought the title before (even if access has ended). */
export function PurchasedBadge({ work }: { work: Work }) {
  const { t } = useI18n();
  useAccount();
  if (!lastPurchase(work.id)) return null;
  return (
    <span className="pointer-events-none absolute left-2.5 top-2.5 z-10 inline-flex items-center gap-1.5 rounded-full bg-ink/85 px-2.5 py-1 text-[0.7rem] text-cream ring-1 ring-cream/15">
      <LuShoppingBag size={12} className="text-red-soft" aria-hidden="true" />
      {t.profile.purchased}
    </span>
  );
}

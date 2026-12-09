import { useEffect, useRef, useState } from 'react';
import { LuCheck, LuListPlus, LuPlus } from 'react-icons/lu';
import { useI18n } from '../context/I18nContext';
import { useLibrary } from '../context/LibraryContext';
import { useToast } from '../context/ToastContext';
import type { Work } from '../data/types';
import { requireAccount } from '../lib/account';
import { navigate } from '../lib/router';

export function AddToPlaylist({ work, light }: { work: Work; light?: boolean }) {
  const { t } = useI18n();
  const lib = useLibrary();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: Event) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', off);
    return () => document.removeEventListener('pointerdown', off);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} onClick={() => requireAccount(() => (toast(t.profile.signInToSave), navigate('/profile'))) && setOpen((v) => !v)} className={light ? 'btn-ghost-dark' : 'btn-ghost'}>
        <LuListPlus size={17} /> {t.common.addToPlaylist}
      </button>
      {open && (
        <div className="absolute left-0 top-13 z-20 w-72 animate-rise rounded-xl border border-cream/10 bg-graphite p-2 text-cream shadow-2xl">
          <p className="px-2 pb-2 pt-1 text-xs text-cream/50">{t.library.choosePlaylist}</p>
          {lib.playlists.map((p) => {
            const on = p.workIds.includes(work.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  lib.togglePlaylistItem(p.id, work.id);
                  if (!on) toast(t.library.added);
                }}
                className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-sm hover:bg-cream/10"
              >
                <span className="truncate">{p.name}</span>
                {on && <LuCheck size={15} className="text-red-soft" />}
              </button>
            );
          })}
          <form
            className="mt-1 flex gap-2 border-t border-cream/10 pt-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              const p = lib.createPlaylist(name);
              lib.togglePlaylistItem(p.id, work.id);
              setName('');
              toast(t.library.added);
            }}
          >
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.library.namePlaceholder} className="h-9 min-w-0 flex-1 rounded-full border border-cream/20 bg-transparent px-3 text-sm outline-none focus:border-cream/60" />
            <button type="submit" aria-label={t.library.create} className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-cream text-ink">
              <LuPlus size={16} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

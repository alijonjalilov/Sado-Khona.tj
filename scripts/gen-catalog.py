#!/usr/bin/env python3
"""Build src/data/catalog.generated.ts from the R2 upload list.

Only files already uploaded to R2 (`uploaded: true`) are included, so the
site never links to audio that is not there yet. Re-run after more uploads:

    python3 scripts/gen-catalog.py /path/to/r2_catalog.json /path/to/catalog.json
"""
import html
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from catalog_meta import AUTHORS, BOOKS, PROGRAMS, BOOK_SOURCE, NARRATOR, COLLECTIONS, L  # noqa: E402

GUEST_SHOWS = {'press-klub'}
# Guests whose episodes must not appear on the site at all.
EXCLUDED_GUESTS: set = set()
# Guest name -> photo URL (fill in when photos are uploaded).
GUEST_PHOTOS = {}

OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'catalog.generated.ts')


def clean(t):
    t = html.unescape(t or '').replace('\xa0', ' ')
    return re.sub(r'\s+', ' ', t).strip()


LAT2CYR = str.maketrans({'C': 'С', 'c': 'с'})
ROLES = {
    'рӯзноманигор': {'tg': 'Рӯзноманигор', 'ru': 'Журналист', 'en': 'Journalist'},
    'коргардони садо': {'tg': 'Коргардони садо', 'ru': 'Звукорежиссёр', 'en': 'Sound director'},
}


def parse_guest(title):
    """'"Пресс Клуб"- бо ҳузури Ворис (қисми 1 ва 2)' -> {'name': 'Ворис', 'parts': [1, 2]}"""
    t = clean(title)
    parts = []
    m = re.search(r'қисми\s*([\d,\sва]+)', t, re.I)
    if m:
        parts = [int(n) for n in re.findall(r'\d+', m.group(1))]
    t = re.sub(r'\((?:[^()]*қисми[^()]*|[^()]*\d{4}[^()]*)\)', '', t, flags=re.I)  # (қисми 1 ва 2), (9-10-уми апрели 2022)
    t = re.sub(r'қисми\s*[\d,\sва]+', '', t, flags=re.I)
    t = re.sub(r'НАШРИ\s*№\s*\d+', '', t)
    m = re.search(r'\bбо\s+(?:ҳузури\s+)?(.+)$', t)
    name = (m.group(1) if m else t).strip(' -–"«»')
    role = None
    for k, v in ROLES.items():
        if name.lower().startswith(k + ' '):
            name, role = name[len(k) + 1:], v
    g = {'name': re.sub(r'\s+', ' ', name.translate(LAT2CYR)).strip()}
    if role:
        g['role'] = role
    if parts:
        g['parts'] = parts
    return g


def main(r2_path, cat_path):
    r2 = json.load(open(r2_path, encoding='utf-8'))['items']
    titles = {x['guid']: x for x in json.load(open(cat_path, encoding='utf-8'))['items']}
    by_folder = {}
    for x in r2:
        if x.get('uploaded'):
            by_folder.setdefault(x['folder'], []).append(x)

    works = []
    retired = []
    unknown = sorted(set(by_folder) - set(BOOKS) - set(PROGRAMS))
    if unknown:
        print('No metadata for (skipped):', *unknown, sep='\n  ')

    def build(folder, wid, author, title, cat, moods, cover, short, editors, kind):
        items = sorted(by_folder[folder], key=lambda x: (x['order'], x['date']))
        # The feed has a few files published twice (same size, same length): keep one.
        seen, unique = set(), []
        for x in items:
            meta = titles.get(x['guid'], {})
            sig = (meta.get('size_bytes'), x.get('duration_sec'), clean(meta.get('title') or x['title']))
            if meta.get('size_bytes') and sig in seen:
                retired.append(x['url'])
                continue
            if wid in GUEST_SHOWS and parse_guest(meta.get('title') or x['title'])['name'] in EXCLUDED_GUESTS:
                retired.append(x['url'])
                continue
            seen.add(sig)
            unique.append(x)
        items = unique
        chapters = []
        for i, x in enumerate(items, 1):
            if kind == 'audiobook':
                n = x.get('part') or i
                t = L(f'Қисми {n}', f'Часть {n}', f'Part {n}')
            else:
                raw = clean(titles.get(x['guid'], {}).get('title') or x['title'])
                t = L(raw, raw, raw)
            # programme episodes are bought one by one, so their id must not depend on list position
            cid = f"{wid}-{x['key'].rsplit('/', 1)[-1].rsplit('.', 1)[0]}" if kind == 'podcast' else f'{wid}-{i}'
            ch = {'id': cid, 'title': t, 'durationSec': int(x.get('duration_sec') or 0), 'audio': x['url']}
            if kind == 'podcast':
                ch['date'] = x['date']
            if wid in GUEST_SHOWS:
                g = parse_guest(titles.get(x['guid'], {}).get('title') or x['title'])
                if g['name'] in GUEST_PHOTOS:
                    g['photo'] = GUEST_PHOTOS[g['name']]
                ch['guest'] = g
                ch['title'] = L(g['name'], g['name'], g['name'])
            chapters.append(ch)
        total = sum(c['durationSec'] for c in chapters)
        w = {
            'id': wid, 'type': kind, 'title': title, 'coverTitle': title['tg'], 'authorId': author,
            'category': cat, 'language': 'tg', 'short': short,
            'about': {k: f"{short[k]} {BOOK_SOURCE[k]}" for k in short} if kind == 'audiobook' else short,
            'durationMin': max(1, round(total / 60)), 'sessionMin': max(1, round(total / 60 / len(chapters))),
            'chapters': chapters, 'rating': 0, 'plays': 0, 'addedAt': max(x['date'] for x in items),
            'cover': {'tone': cover[0], 'motif': cover[1]}, 'moods': moods, 'audioStatus': 'full',
        }
        if kind == 'audiobook':
            w['voice'] = NARRATOR
        if editors:
            w['editorsChoice'] = True
        works.append(w)

    for folder, (author, title, cat, moods, cover, short, editors) in BOOKS.items():
        if folder in by_folder:
            slug = by_folder[folder][0]['key'].split('/')[1]
            build(folder, slug, author, title, cat, moods, cover, short, editors, 'audiobook')
    for folder, (wid, title, cat, moods, cover, short, editors) in PROGRAMS.items():
        if folder in by_folder:
            build(folder, wid, 'sadokitob', title, cat, moods, cover, short, editors, 'podcast')

    used = {w['authorId'] for w in works}
    authors = [{'id': k, 'name': v[0], **({'years': v[1]} if v[1] else {}), 'bio': v[2]} for k, v in AUTHORS.items() if k in used]
    collections = []
    for cid, title, desc, auth, cover in COLLECTIONS:
        ids = [w['id'] for w in works if w['authorId'] in auth]
        if ids:
            collections.append({'id': cid, 'title': title, 'description': desc, 'workIds': ids, 'cover': {'tone': cover[0], 'motif': cover[1]}})

    dump = lambda v: json.dumps(v, ensure_ascii=False, indent=1)
    src = (
        "/* Generated by scripts/gen-catalog.py from the R2 upload list — do not edit by hand. */\n"
        "import type { Author, Collection, Work } from './types';\n\n"
        f"export const generatedWorks: Work[] = {dump(works)};\n\n"
        f"export const generatedAuthors: Author[] = {dump(authors)};\n\n"
        f"export const generatedCollections: Collection[] = {dump(collections)};\n\n"
        "/** Files left out (exact duplicates, excluded guests): a saved copy that still lists them gets the fresh list. */\n"
        f"export const generatedRetiredAudio: string[] = {dump(retired)};\n"
    )
    open(OUT, 'w', encoding='utf-8').write(src)
    eps = sum(len(w['chapters']) for w in works)
    print(f'{len(works)} titles, {eps} files, {round(sum(w["durationMin"] for w in works) / 60)} h → {os.path.relpath(OUT)}')


if __name__ == '__main__':
    main(*sys.argv[1:3])

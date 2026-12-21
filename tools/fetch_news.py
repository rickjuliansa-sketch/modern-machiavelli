"""Collect recent headlines from free-to-read outlets into data/autonews.json.

Run by .github/workflows/news.yml every 6 hours. The app searches this file for each reader's own topics,
so only outlets without a paywall belong in FEEDS. Headline, a two-line teaser from the feed, and a link: no article text.
Usage: python3 -I tools/fetch_news.py [out]
"""
import email.utils, html, json, re, sys, urllib.request, xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone

FEEDS = {
    'Al Jazeera': 'https://www.aljazeera.com/xml/rss/all.xml',
    'BBC': 'https://feeds.bbci.co.uk/news/world/rss.xml',
    'The Guardian': 'https://www.theguardian.com/world/rss',
    'DW': 'https://rss.dw.com/rdf/rss-en-all',
    'France 24': 'https://www.france24.com/en/rss',
    'NPR': 'https://feeds.npr.org/1004/rss.xml',
    'Euronews': 'https://www.euronews.com/rss?level=theme&name=news',
    'The Conversation': 'https://theconversation.com/global/articles.atom',
    'Eurasia Review': 'https://www.eurasiareview.com/feed/',
    'Middle East Eye': 'https://www.middleeasteye.net/rss',
    'The Record': 'https://therecord.media/feed/',
    'CoinDesk': 'https://www.coindesk.com/arc/outboundfeeds/rss/',
    '38 North': 'https://www.38north.org/feed/',
    'UN News': 'https://news.un.org/feed/subscribe/en/news/all/rss.xml',
    'Responsible Statecraft': 'https://responsiblestatecraft.org/feed/',
    'Crisis Group': 'https://www.crisisgroup.org/rss.xml',
}
DAYS, MAX_ITEMS = 14, 2500
TAG = re.compile(r'<[^>]+>')

def text(el, *names):
    for n in names:
        for child in el:
            if child.tag.split('}')[-1] == n:
                if n == 'link' and child.get('href'):
                    return child.get('href')
                if child.text and child.text.strip():
                    return child.text.strip()
    return ''

def when(s):
    if not s:
        return None
    try:
        d = email.utils.parsedate_to_datetime(s)
    except (TypeError, ValueError):
        try:
            d = datetime.fromisoformat(s.replace('Z', '+00:00'))
        except ValueError:
            return None
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)

def clean(s, n):
    s = re.sub(r'\s+', ' ', html.unescape(TAG.sub(' ', html.unescape(s or '')))).strip()
    return s if len(s) <= n else s[:n].rsplit(' ', 1)[0] + '…'

def main(out):
    cutoff = datetime.now(timezone.utc) - timedelta(days=DAYS)
    try:
        old = json.load(open(out, encoding='utf-8'))['items']
    except Exception:
        old = []
    items, seen = [], set()
    for src, url in FEEDS.items():
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'ModernMachiavelliNews/1.0'})
            root = ET.fromstring(urllib.request.urlopen(req, timeout=25).read())
        except Exception as e:
            print(f'{src}: failed ({type(e).__name__})')
            continue
        n = 0
        for el in root.iter():
            if el.tag.split('}')[-1] not in ('item', 'entry'):
                continue
            h, u = clean(text(el, 'title'), 200), text(el, 'link')
            d = when(text(el, 'pubDate', 'published', 'updated', 'date'))
            if not h or not u.startswith('https://') or not d or d < cutoff:
                continue
            items.append({'src': src, 'd': d.strftime('%Y-%m-%d'), 't': d.strftime('%Y-%m-%dT%H:%M'), 'h': h,
                          's': clean(text(el, 'description', 'summary'), 220), 'u': u})
            n += 1
        print(f'{src}: {n} items')
    for it in old:  # keep older items from earlier runs so the file covers the full DAYS window
        if it.get('d', '') >= cutoff.strftime('%Y-%m-%d'):
            items.append(it)
    out_items = []
    for it in sorted(items, key=lambda x: x.get('t', x['d']), reverse=True):
        k = it['u'].split('?')[0]
        if k in seen:
            continue
        seen.add(k)
        out_items.append(it)
    out_items = out_items[:MAX_ITEMS]
    json.dump({'updated': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%MZ'), 'items': out_items},
              open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(out_items), 'headlines written to', out)

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'data/autonews.json')

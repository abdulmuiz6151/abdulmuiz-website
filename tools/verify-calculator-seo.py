"""Check real Jekyll build output, not Liquid source."""
from pathlib import Path
from html.parser import HTMLParser
from xml.etree import ElementTree
import sys

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.h1 = 0
        self.canonicals = []
        self.links = []
        self.ids = []
        self.description = []
        self.scripts = []
        self.title = ''
        self.in_title = False
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'h1': self.h1 += 1
        if tag == 'title': self.in_title = True
        if tag == 'link' and a.get('rel') == 'canonical': self.canonicals.append(a.get('href'))
        if tag == 'a': self.links.append(a.get('href'))
        if tag == 'meta' and a.get('name') == 'description': self.description.append(a.get('content'))
        if tag == 'script' and 'src' in a: self.scripts.append(a['src'])
        if 'id' in a: self.ids.append(a['id'])
    def handle_endtag(self, tag):
        if tag == 'title': self.in_title = False
    def handle_data(self, data):
        if self.in_title: self.title += data

root = Path(sys.argv[1])
origin = 'https://abdulmuiz.my'
routes = {
    '/kalkulator/': None,
    '/kalkulator/persaraan/': 'retirement',
    '/kalkulator/pertumbuhan-pelaburan/': 'investment',
    '/kalkulator/pelaburan-kwsp/': 'kwsp-planner',
    '/kalkulator/perlindungan-kewangan/': 'protection',
}
sitemap = ElementTree.parse(root / 'sitemap.xml')
urls = {e.text for e in sitemap.iter() if e.tag.endswith('}loc') or e.tag == 'loc'}
titles, descriptions = set(), set()
for route, panel in routes.items():
    p = Page()
    p.feed((root / route.strip('/') / 'index.html').read_text())
    assert p.h1 == 1, (route,p.h1)
    assert p.canonicals == [origin+route], (route,p.canonicals)
    assert origin+route in urls, route
    assert len(p.description) == 1 and p.description[0], route
    assert p.title.strip(), route
    titles.add(p.title); descriptions.update(p.description)
    if panel:
        assert p.ids.count(panel) == 1, route
        assert p.ids.count('am-lead') == 1, route
        assert '/js/retirement-leads.js' in p.scripts, route
        assert '/js/penafian-popup.js' in p.scripts, route
        assert '/kalkulator/' in p.links, route
        assert sum(x in p.ids for x in routes.values() if x) == 1, route
    assert all(link in p.links for link in routes if link != '/kalkulator/'), route
assert len(titles) == len(descriptions) == 5
assert 'Sitemap: '+origin+'/sitemap.xml' in (root/'robots.txt').read_text()
print('PASS — 5 rendered pages, one H1 each, unique SEO metadata, canonicals, sitemap, robots, navigation and lead dialog.')

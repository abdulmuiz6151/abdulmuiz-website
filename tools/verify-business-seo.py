"""Check regional service SEO against the actual Jekyll build."""
import json, sys
from pathlib import Path
from html.parser import HTMLParser
from xml.etree import ElementTree

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.title, self.desc, self.canonical, self.visible, self.links, self.jsonld = [], [], [], [], [], []
        self.in_head = self.in_title = self.in_script = self.structured = False
        self.raw = ""
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "head": self.in_head = True
        if tag == "title": self.in_title = True
        if tag == "script":
            self.in_script = True
            self.structured = a.get("type") == "application/ld+json"
            self.raw = ""
        if tag == "meta" and a.get("name") == "description": self.desc.append(a.get("content"))
        if tag == "link" and a.get("rel") == "canonical": self.canonical.append(a.get("href"))
        if tag == "a": self.links.append(a.get("href"))
    def handle_data(self, data):
        if self.in_title: self.title.append(data)
        if self.structured: self.raw += data
        if not self.in_head and not self.in_script: self.visible.append(data)
    def handle_endtag(self, tag):
        if tag == "head": self.in_head = False
        if tag == "title": self.in_title = False
        if tag == "script":
            if self.structured: self.jsonld.append(json.loads(self.raw))
            self.structured = self.in_script = False

root = Path(sys.argv[1])
origin = "https://abdulmuiz.my"
areas = {"Pulau Pinang", "Perak", "Kedah", "Perlis", "Kuala Lumpur", "Putrajaya", "Selangor"}
routes = {
    "/": ["/perkhidmatan/grow/", "/perkhidmatan/secure/", "/perkhidmatan/protect/"],
    "/tentang-saya/": [],
    "/perkhidmatan/": ["/perkhidmatan/grow/", "/perkhidmatan/secure/", "/perkhidmatan/protect/"],
    "/perkhidmatan/grow/": ["/kalkulator/pertumbuhan-pelaburan/", "/kalkulator/persaraan/", "/kalkulator/pelaburan-kwsp/"],
    "/perkhidmatan/secure/": ["/ilmu-kewangan/apa-itu-i-lindung-kwsp/", "/kalkulator/perlindungan-kewangan/"],
    "/perkhidmatan/protect/": ["/kalkulator/perlindungan-kewangan/"],
}
urls = {e.text for e in ElementTree.parse(root / "sitemap.xml").iter() if e.tag.endswith("}loc") or e.tag == "loc"}
titles, descriptions = set(), set()
for route, links in routes.items():
    p = Page()
    p.feed((root / route.strip("/") / "index.html").read_text())
    assert p.canonical == [origin + route], (route, p.canonical)
    assert origin + route in urls, route
    assert len(p.desc) == 1 and p.desc[0], route
    titles.add("".join(p.title)); descriptions.update(p.desc)
    assert all(area in " ".join(p.visible) for area in areas), route
    assert all(link in p.links and (root / link.strip("/") / "index.html").is_file() for link in links), route
    services = [j for j in p.jsonld if j.get("@type") == "Service"]
    if route in ("/perkhidmatan/grow/", "/perkhidmatan/secure/", "/perkhidmatan/protect/"):
        assert len(services) == 1, route
        service = services[0]
        assert service["url"] == origin + route, route
        assert service["provider"]["@id"] == origin+"/#person", route
        assert {a["name"] for a in service["areaServed"]} == areas, route
    else:
        assert not services, route
assert len(titles) == len(descriptions) == 6
print("PASS — six business pages, seven service areas, canonical URLs, unique metadata, internal links and Service JSON-LD.")

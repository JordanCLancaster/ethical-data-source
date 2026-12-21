#!/usr/bin/env python3
"""Read-only public EDS route sweep. Fetches explicitly listed pages, never clicks or posts."""
import argparse, concurrent.futures, html.parser, json, subprocess, time
from collections import Counter
from urllib.parse import urlsplit

ROUTES = {
    "/": "question-first homepage", "/explore": "all topics",
    "/search?q=cat+ate+chicken+bones": "search results or no match", "/pets": "pets lane",
    "/supplements": "supplement lane", "/prescriptions": "medicine lane", "/cars": "car lane",
    "/appliances": "electronic and appliance lane", "/diy": "home lane", "/other": "other lane",
    "/public-records": "official evidence directory", "/public-records?q=anker": "filtered directory",
    "/how-we-check": "source review and legend", "/how-we-count": "report methodology",
    "/t/pets/dogs/single-grape": "urgent animal topic",
    "/t/other/delivery/porch-theft-camera-evidence": "short firsthand crime report",
    "/t/appliances/charger/power-bank-overheated": "official recall plus community section",
    "/t/appliances/washer/front-load-mold-smell": "non-urgent topic",
    "/guides": "guide index", "/guides/dog-swallowed-a-sock": "guide article",
    "/report": "general report", "/report?new=1": "new topic", "/anonymous": "anonymous route selector",
    "/witness": "witness chooser", "/my": "private code entry",
    "/account": "account sign-in", "/account/create": "account creation",
    "/accessibility": "display settings", "/feedback": "feedback form", "/support": "support options",
    "/terms": "terms", "/privacy": "privacy policy", "/consent": "consent and data policy",
    "/licenses": "credits and licenses", "/offline": "offline emergency fallback",
    "/audit-public-page-not-found": "404 recovery",
}

class Elements(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.section = "document"
        self.found = []
        self.active = []
        self.ids = []
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if tag in {"header","main","footer"}: self.section=tag
        if a.get("id"): self.ids.append(a["id"])
        if tag not in {"a","button","summary","h1","h2","input","select","textarea","img"}: return
        if tag=="input" and a.get("type")=="hidden": return
        item={"area":self.section,"type":tag,"label":a.get("aria-label") or a.get("alt") or "",
              "target":a.get("href") or a.get("name") or a.get("id") or ""}
        self.found.append(item)
        if tag not in {"input","img"}: self.active.append((tag,item))
    def handle_endtag(self, tag):
        for i in range(len(self.active)-1,-1,-1):
            if self.active[i][0]==tag:
                del self.active[i:];break
    def handle_data(self, data):
        for tag,item in self.active:
            if not item.get("_fixed"):
                item["label"] += " " + data.strip()

def measure(pair):
    path, purpose=pair
    r=subprocess.run(["curl","-sS","--compressed","--max-time","14","-A","EDS public UI audit (read-only)","-w","\n%{http_code}\t%{time_starttransfer}\t%{size_download}","https://ethicaldatasource.com"+path],text=True,capture_output=True)
    if r.returncode: return {"path":path,"purpose":purpose,"error":r.stderr.strip()}
    body,stats=r.stdout.rsplit("\n",1)
    status,ttfb,size=stats.split("\t")
    parser=Elements();parser.feed(body)
    for x in parser.found: x["label"]=" ".join(x["label"].split())
    byid=Counter(parser.ids)
    return {"path":path,"purpose":purpose,"status":int(status),"ttfb_seconds":float(ttfb),"transfer_bytes":int(size),
            "headings":[x["label"] for x in parser.found if x["type"]=="h1"],
            "duplicate_element_ids":[k for k,v in byid.items() if v>1],
            "missing_internal_fragments":sorted({x["target"] for x in parser.found if x["target"].startswith("#") and len(x["target"])>1 and x["target"][1:] not in byid}),
            "elements":parser.found}

if __name__=="__main__":
    args=argparse.ArgumentParser()
    args.add_argument("output")
    o=args.parse_args()
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        result=list(ex.map(measure,ROUTES.items()))
    with open(o.output,"w") as f: json.dump(result,f,indent=2,ensure_ascii=False)
    for item in result:
        print(item["path"],item.get("status",item.get("error")),len(item.get("elements",[])),item.get("headings"),item.get("missing_internal_fragments"))

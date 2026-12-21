// Shared public design layered on the original application controls and responsive forms.
export const SITE_DESIGN = `
.site-design{--paper:#f0efea;--surface:#fff;--ink:#142723;--muted:#435753;--line:#b6c3bb;--slate:#304b61;--slate-paper:#e2eaf1;--urgent:#8f261b;--urgent-paper:#faede7;background:var(--paper);color:var(--ink);letter-spacing:normal;word-spacing:normal;line-height:1.5}
.site-design .wrap{width:min(100%,1180px);margin-inline:auto;padding-inline:clamp(14px,4vw,34px)}
.site-design main{min-width:0}
.site-design header,.site-design footer{background:var(--surface);background-image:none;color:var(--ink);border:0;box-shadow:none}
.site-design header{border-bottom:1px solid var(--line)}
.site-design footer{border-top:1px solid var(--line);margin-top:34px;padding-bottom:76px}
.site-design footer a,.site-design footer p[style],.site-design footer span[style]{color:var(--muted)!important}
.site-design .logo{color:var(--ink);font-size:1.08rem;gap:8px}
.site-design .logoed{width:34px;height:36px;border:0;background:transparent}
.site-design .logoed .ed{width:34px;height:auto;margin:0}
.site-design .nav a{color:var(--ink);border-radius:5px;min-height:42px}
.site-design .nav a:hover{background:#e5ece7}
.site-design h1,.site-design h2,.site-design h3{background:none;padding-bottom:0;color:var(--ink);font-family:Georgia,serif;letter-spacing:-.025em}
.site-design h1{font-size:clamp(2.25rem,5vw,3.55rem);line-height:1.06;margin:0 0 .28em}
.site-design .sechead h2{margin-bottom:0}
.site-design .small,.site-design .muted{color:var(--muted)}
.site-design .card,.site-design .lcard{background:var(--surface);border:1px solid var(--line);border-radius:8px;box-shadow:none}
.site-design .lcard:hover{box-shadow:none;transform:none}
.site-design .tile,.site-design .trow{background:var(--surface);border:0;border-bottom:1px solid var(--line);border-radius:0;color:var(--ink);box-shadow:none}
.site-design .tile:hover,.site-design .trow:hover{background:#eaf0eb}
.site-design .lic,.site-design .tiles .lic,.site-design .trows .lic{background:#e5ece7;color:#244c42;border:1px solid #bdcbc1;border-radius:7px;box-shadow:none}
.site-design .tiles{grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:0 18px}
.site-design .btn{color:#fff;background:var(--slate);border:1px solid var(--slate);border-radius:6px;box-shadow:none;min-height:44px}
.site-design .btn.out{color:#243f52;background:#fff;border-color:#728691}
.site-design .btn.red{background:var(--urgent);border-color:var(--urgent)}
.site-design .btn:hover{filter:brightness(.93)}
.site-design :focus-visible{outline:3px solid #275d6b;outline-offset:3px}
.site-design .searchbox{background:#fff;border:1px solid #778e85;border-radius:8px;box-shadow:none}
.site-design .findlist{border-color:var(--line);box-shadow:0 5px 16px #173d3520}
.site-design .hero{background:#fff;border:1px solid var(--line);border-radius:8px;padding:clamp(16px,4vw,32px);box-shadow:none;margin-top:12px}
.site-design .hero .herogrid{display:block}.site-design .hero h1{max-width:23ch}.site-design .hero .find{max-width:680px}
.site-design .hero .chips{gap:6px;display:flex;flex-wrap:wrap}
.site-design .hero .chips a{background:var(--paper);color:var(--ink);border:1px solid var(--line);border-radius:5px;box-shadow:none}
.site-design .banner,.site-design .slimsos{background:var(--urgent-paper);color:#70271f;border:0;border-left:4px solid var(--urgent);border-radius:0;box-shadow:none}
.site-design .slimsos a,.site-design .banner h2{color:var(--urgent)}
.site-design .stat{background:var(--slate);border-radius:7px;box-shadow:none}
.site-design .fontopt{border-color:#738982;color:var(--ink);background:#fff}
.site-design .fontopt[aria-pressed=true]{background:#e5ece7;color:var(--ink)}
.site-design .edfab{min-height:46px;background:var(--slate);border:1px solid var(--slate);box-shadow:none}
.site-design .edfab img{height:32px;width:32px;border:0;background:#fff}
.site-design .edfab[hidden]{display:none}
html.lx .site-design h1,html.lx .site-design h2,html.lx .site-design h3{font-family:inherit}
.site-design .edpanel .edform .btn{background:#234e45;border-color:#234e45}
.site-design .site-topic{background:#fff;padding:clamp(12px,2.5vw,22px);border-top:1px solid var(--line)}
.site-design .site-topic .topic-tag,.site-design .topic-kicker{font:700 .75rem/1.4 system-ui;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);margin:0 0 5px}
.site-design .site-topic .topic-tag a{color:inherit}
.site-design .site-topic .topic-question{margin:0 0 10px;color:var(--muted);max-width:none}
.site-design .paths-help{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:9px 18px;margin:10px 0 9px;padding:10px 12px}
.site-design .paths-help h2{font-family:Georgia,serif;font-size:1.55rem;margin:0 0 4px}
.site-design .paths-help p{margin:3px 0;max-width:none}
.site-design .paths-call{border-left:1px solid #d8b4a8;padding-left:14px}
.site-design .paths-call a,.site-design .paths-map a{text-decoration:none}
.site-design .paths-primary{display:flex;flex-wrap:wrap;align-items:center;gap:5px 10px}
.site-design .paths-call .paths-label{display:block;font-weight:800;margin-bottom:4px}
.site-design .paths-call .paths-confirm,.site-design .paths-call .paths-terms,.site-design .paths-map .small{font-size:.86rem;line-height:1.3}
.site-design .paths-terms a{color:inherit;text-decoration:underline}
.site-design .paths-map{grid-column:1/-1;border-top:1px solid #dcc0b4;padding-top:8px;display:flex;align-items:center;gap:6px 10px;flex-wrap:wrap}
.site-design .paths-map .btn{display:inline-flex;align-items:center;gap:6px;padding:6px 10px}
.site-design .paths-map details:not([open]){display:inline-block}
.site-design .paths-map details[open]{width:100%}
.site-design .paths-map .zip-input{display:flex;align-items:end;flex-wrap:wrap;gap:7px;margin-top:6px;color:var(--ink)}
.site-design .paths-map .zip-input input{display:block;min-width:9ch;max-width:170px;padding:7px}
.site-design .paths-map summary{list-style:none}.site-design summary::-webkit-details-marker{display:none}
.site-design .topic-paths{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0}
.site-design .topic-path{padding:9px 12px;background:#eeede6;border:1px solid #dedfd6}
.site-design .topic-path.report{background:var(--slate-paper);border-color:#c9d4de}
.site-design .topic-path>div{display:flex;align-items:start;justify-content:space-between;gap:7px}
.site-design .topic-path h2{font-size:1.35rem;margin:0;line-height:1.05}
.site-design .topic-path p{margin:6px 0 0;max-width:none}
.site-design .topic-path .btn{display:inline-flex;align-items:center;gap:6px;flex:none;padding:6px 9px;font-size:.87rem}
.site-design .topic-tools{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0 12px;padding-top:5px;border-top:1px solid var(--line)}
.site-design .topic-tools .share-topic{font:inherit;color:var(--slate);background:transparent;border:0;text-decoration:underline;cursor:pointer;min-height:44px}
.site-design .topic-tools .share-status{font-size:.85rem;color:var(--muted)}
.site-design .report-accordion{border-top:1px solid var(--line);margin:12px 0 0}
.site-design .report-accordion>summary{color:var(--slate);cursor:pointer;padding:11px 0;font-weight:800;min-height:44px}
.site-design .report-accordion>summary::before{content:'›';display:inline-block;margin-right:8px}
.site-design .report-accordion[open]>summary::before{transform:rotate(90deg)}
.site-design #survey,.site-design #reported-outcomes{scroll-margin-top:12px}
.site-design .outcome-table{border-collapse:collapse;width:100%;margin-bottom:9px}
.site-design .outcome-table th,.site-design .outcome-table td{padding:5px 8px;border-bottom:1px solid var(--line);text-align:left}
@media(max-width:1050px){.site-design.eds-chat-open .topic-paths{grid-template-columns:1fr}}
@media(max-width:759px){.site-design .nav{grid-template-columns:repeat(5,minmax(0,1fr))}.site-design .nav .edfab{position:static;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:1px;padding:4px 2px;min-height:44px;width:100%;font-size:.78rem;border-radius:6px}.site-design .nav .edfab[hidden]{display:none}.site-design .nav .edfab img{width:21px;height:21px}.site-design .nav .edfab .edlbl{display:inline}.site-design .nav a{font-size:.75rem;margin:0}.site-design .nav a .ic{width:18px;height:18px}.site-design header .wrap{padding-block:7px}.site-design .hero{margin-top:5px}.site-design .topic-paths{grid-template-columns:1fr}}
@media(max-width:610px){.site-design .paths-help{grid-template-columns:1fr}.site-design .paths-call{border-left:0;border-top:1px solid #dcc0b4;padding:7px 0 0}.site-design .paths-map{gap:5px}.site-design .scope-optional{display:none}}
@media(max-width:360px){.site-design .topic-path .btn{font-size:.77rem;padding-inline:6px;white-space:normal}.site-design .topic-path h2{font-size:1.14rem}}
`;

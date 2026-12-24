import { iconMask } from "./icons";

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
.site-design h1{font-size:clamp(1.625rem,2.8vw,2.25rem);line-height:1.15;margin:0 0 .28em}
.site-design .sechead h2{margin-bottom:0}
.site-design .small,.site-design .muted{color:var(--muted)}
.site-design .card,.site-design .lcard{background:var(--surface);border:1px solid var(--line);border-radius:8px;box-shadow:none}
.site-design .lcard:hover{box-shadow:none;transform:none}
.site-design .tile,.site-design .trow{background:var(--surface);border:0;border-bottom:1px solid var(--line);border-radius:0;color:var(--ink);box-shadow:none}
.site-design .tile:hover,.site-design .trow:hover{background:#eaf0eb}
.site-design .lic,.site-design .tiles .lic,.site-design .trows .lic{background:transparent;color:#244c42;border:0;box-shadow:none}
.site-design .ic:not(.ic-sm):not(.ic-lg){width:1.12em;height:1.12em;flex-shrink:0}
.site-design .icon-heading{display:flex;gap:.42em;align-items:center}
.site-design .verif summary .ic,.site-design .vd .ic{width:15px;height:15px;margin:0}
.site-design .zip-input .btn{gap:.45em}
.site-design .edpanel .edx{font-size:0;display:grid;place-items:center}
.site-design .edpanel .edx::before,.site-design .edpanel .edform .btn::before{content:"";display:inline-block;width:18px;height:18px;background:currentColor;flex:none}
.site-design .edpanel .edx::before{mask:${iconMask("x")} center/contain no-repeat}
.site-design .edpanel .edform .btn{display:inline-flex;align-items:center;justify-content:center;gap:5px}
.site-design .edpanel .edform .btn::before{mask:${iconMask("send")} center/contain no-repeat}
.site-design .report-accordion>summary::before{width:.45em;height:.45em;border-right:2px solid;border-bottom:2px solid;transform:rotate(-45deg);vertical-align:.08em}
.site-design .report-accordion[open]>summary::before{transform:rotate(45deg)}

.site-design .tiles{grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:0 18px}
.site-design .btn{color:#fff;background:var(--slate);border:1px solid var(--slate);border-radius:6px;box-shadow:none;min-height:44px}
.site-design .btn.out{color:#243f52;background:#fff;border-color:#728691}
.site-design .btn.red{background:var(--urgent);border-color:var(--urgent)}
.site-design .btn:hover{filter:brightness(.93)}
.site-design :focus-visible{outline:3px solid #275d6b;outline-offset:3px}
.site-design .searchbox{background:#fff;border:1px solid #778e85;border-radius:8px;box-shadow:none}
.site-design .findlist{border-color:var(--line);box-shadow:0 5px 16px #173d3520}
.site-design .hero{background:#fff;border:1px solid var(--line);border-radius:8px;padding:clamp(14px,2.4vw,24px);box-shadow:none;margin-top:12px}
.site-design .hero .herogrid{display:block}.site-design .hero h1{max-width:28ch}.site-design .hero .find{max-width:680px}
.site-design .hero .chips{gap:6px;display:flex;flex-wrap:wrap}
.site-design .hero .chips a{background:var(--paper);color:var(--ink);border:1px solid var(--line);border-radius:5px;box-shadow:none}
.site-design .banner,.site-design .slimsos{background:var(--urgent-paper);color:#70271f;border:0;border-left:4px solid var(--urgent);border-radius:0;box-shadow:none}
.site-design .slimsos a,.site-design .banner h2{color:var(--urgent)}
.site-design .stat{background:var(--slate);border-radius:7px;box-shadow:none}
.site-design .fontopt{border-color:#738982;color:var(--ink);background:#fff}
.site-design .fontopt[aria-pressed=true]{background:#e5ece7;color:var(--ink)}
 .site-design .edfab{inset:auto max(14px,env(safe-area-inset-right)) max(14px,env(safe-area-inset-bottom)) auto;min-height:46px;padding:5px 12px 5px 5px;background:var(--slate);border:1px solid var(--slate);box-shadow:0 3px 12px #15292325;color:#fff;white-space:nowrap}
.site-design .edfab img{height:31px;width:31px;border:0;background:#fff}
.site-design .edfab .edlbl{display:inline}
.site-design .edfab[hidden]{display:none}
.site-design .reportfab{position:fixed;z-index:55;right:calc(max(14px,env(safe-area-inset-right)) + 54px);bottom:max(14px,env(safe-area-inset-bottom));display:inline-flex;align-items:center;gap:7px;min-height:46px;padding:8px 16px;border-radius:999px;background:var(--slate);border:1px solid var(--slate);color:#fff;font-weight:700;text-decoration:none;white-space:nowrap;box-shadow:0 3px 12px #15292325}
.site-design .reportfab[hidden],.site-design.eds-chat-open .reportfab{display:none}
.site-design.reading .edfab{padding:5px;min-width:46px;justify-content:center}.site-design.reading .edfab .edlbl{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media print{.reportfab,.edfab{display:none!important}}
html{scroll-padding-bottom:72px}
html.lx .site-design h1,html.lx .site-design h2,html.lx .site-design h3{font-family:inherit}
.site-design .edpanel .edform .btn{background:#234e45;border-color:#234e45}
 .site-design .site-topic{max-width:900px;margin-inline:auto;background:#fff;padding:clamp(12px,3vw,27px);border-top:1px solid var(--line)}
.site-design .site-topic .topic-tag,.site-design .care-eyebrow{font:750 .75rem/1.25 system-ui;letter-spacing:.11em;text-transform:uppercase;margin:0 0 5px;color:var(--muted)}
.site-design .site-topic .topic-tag a{color:inherit}
.site-design .editorial-answer{margin:0 0 13px;max-width:68ch;font-size:clamp(1rem,2.1vw,1.24rem);line-height:1.43}
.site-design .editorial-answer a{color:var(--muted);font-size:.88em;white-space:nowrap}
.site-design .care-contact{border:1px solid var(--line);border-top:3px solid var(--urgent);background:#fff;margin:0 0 14px}
.site-design .care-primary{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 12px;align-items:center;padding:10px 12px 2px}
.site-design .care-eyebrow{color:var(--urgent);margin-bottom:2px}
.site-design .care-primary h2{font:800 1.19rem/1.16 Atkinson,sans-serif;letter-spacing:0;margin:0}
.site-design .care-detail,.site-design .care-alternative{margin:3px 0;color:var(--muted);font-size:.86rem;line-height:1.25}
.site-design .care-primary .red{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:8px 13px;white-space:nowrap;border-radius:4px}
.site-design .care-alternative{display:flex;flex-wrap:wrap;align-items:center;gap:0 5px;padding:0 12px;margin:0}
.site-design .care-alternative a{display:inline-flex;align-items:center;min-height:44px}
.site-design .paths-map{display:flex;align-items:center;gap:0 12px;flex-wrap:wrap;padding:0 12px;border-top:1px solid #d3dbd4;background:#f5f7f4}
.site-design .paths-map .map-link{display:inline-flex;align-items:center;gap:5px;min-height:44px;color:#263e50;font-size:.89rem;font-weight:750;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.site-design .paths-map details[open]{width:100%}
.site-design .paths-map .zip-input{display:flex;align-items:end;flex-wrap:wrap;gap:7px;margin:3px 0 7px;color:var(--ink)}
.site-design .paths-map .zip-input input{display:block;min-width:9ch;max-width:170px;padding:7px}
.site-design .paths-map summary{list-style:none}.site-design summary::-webkit-details-marker{display:none}
.site-design .paths-map .small{font-size:.83rem}
.site-design .editorial-flow{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:0 20px;border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:9px 0 10px}
.site-design .editorial-flow h2{font-size:1.37rem;margin:0 0 4px;line-height:1.22}
.site-design .editorial-flow p{margin:0;max-width:52ch;color:var(--muted);font-size:.96rem}
.site-design .editorial-flow a{display:inline-flex;align-items:center;min-height:44px;color:var(--slate);text-underline-offset:3px}
.site-design .editorial-contribution{padding-left:16px;border-left:1px solid #d1d9d3}
.site-design .topic-tools{display:flex;align-items:center;margin:1px 0 7px}
.site-design .topic-tools .share-topic{font:inherit;color:var(--slate);background:transparent;border:0;text-decoration:underline;cursor:pointer;min-height:44px;padding-left:0}
.site-design .topic-tools .share-status{font-size:.85rem;color:var(--muted)}
.site-design .report-accordion{border-top:1px solid var(--line);margin:12px 0 0}
.site-design .report-accordion>summary{color:var(--slate);cursor:pointer;padding:11px 0;font-weight:800;min-height:44px}
.site-design .report-accordion>summary::before{content:"";display:inline-block;margin-right:10px}
.site-design #survey,.site-design #reported-outcomes{scroll-margin-top:12px}
.site-design .outcome-table{border-collapse:collapse;width:100%;margin-bottom:9px}
.site-design .outcome-table th,.site-design .outcome-table td{padding:5px 8px;border-bottom:1px solid var(--line);text-align:left}
@media(max-width:1050px){.site-design.eds-chat-open .editorial-flow{grid-template-columns:1fr}.site-design.eds-chat-open .editorial-contribution{border-left:0;border-top:1px solid #d1d9d3;padding:8px 0 0}}
@media(max-width:759px){
 .site-design{background:#fff}
 .site-design .nav{grid-template-columns:repeat(4,minmax(0,1fr))}
 .site-design .nav a{font-size:.76rem;margin:0}
 .site-design .nav a .ic{width:18px;height:18px}
 .site-design header .wrap{padding-block:7px}
 .site-design .hero{margin-top:5px}
 .site-design main.wrap:has(> .site-topic){padding-inline:0}
 .site-design .site-topic{width:100%;margin:0;padding-inline:16px;border:0}
 .site-design .editorial-flow{grid-template-columns:1fr;padding:0}
 .site-design .editorial-flow section{padding:8px 0 4px}
 .site-design .editorial-contribution{border-left:0;border-top:1px solid #d1d9d3}
 .site-design .care-primary{grid-template-columns:1fr}
 .site-design .care-primary .red{width:100%}
 .site-design .paths-map>span.small{flex-basis:100%;margin-bottom:6px}
}

.site-design .evidence-intro{padding:10px 0;margin:8px 0 14px;border-block:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:5px 16px;flex-wrap:wrap}
.site-design .evidence-intro h2{margin:0;font-size:1.4rem}
.site-design .evidence-intro p{margin:3px 0;color:var(--muted)}
.site-design .evidence-intro>a{display:inline-flex;align-items:center;gap:6px;min-height:44px;font-weight:750}
.site-design .evidence-page{max-width:900px;margin-inline:auto;padding-block:13px}
.site-design .evidence-example{background:var(--surface);border:1px solid var(--line);border-left:4px solid var(--slate);padding:10px 15px;margin:15px 0 20px}
.site-design .evidence-example h2{margin:4px 0}
.site-design .evidence-example .topic-tag{font-size:.83rem;color:var(--muted);font-weight:700;margin:0}
.site-design .evidence-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:11px 0;padding-block:7px;border-block:1px solid var(--line)}
.site-design .evidence-metrics>div{display:flex;flex-direction:column;min-width:0}
.site-design .evidence-metrics dt{font-size:.89rem;color:var(--muted);order:2}
.site-design .evidence-metrics dd{margin:0;font-weight:800;font-size:clamp(1.19rem,2.6vw,1.67rem);color:var(--ink)}
.site-design .evidence-find label{display:block;margin-bottom:4px}
.site-design .evidence-group>summary{padding:10px 3px;border-bottom:1px solid var(--line);cursor:pointer;font-weight:750;min-height:44px}
.site-design .evidence-group>summary>span{margin-left:9px}
.site-design .evidence-page .fontopt{min-height:44px;padding-inline:12px}

.site-design .question-finder{max-width:680px;margin:8px 0 0}
.site-design .question-finder>label{display:block;font-weight:750;margin-bottom:4px}
.site-design .question-entry{display:flex;align-items:center;gap:4px;border:1px solid #70857c;padding:4px;border-radius:7px;background:#fff}
.site-design .question-entry input{min-width:0;flex:1;border:0;padding:8px 7px;font:inherit;min-height:44px;background:#fff}
.site-design .question-entry input:focus-visible{outline:0}
.site-design .question-entry:focus-within{outline:2px solid #275d6b;outline-offset:2px}
.site-design .question-entry .btn{white-space:nowrap;padding-inline:11px}
.site-design .question-alternatives,.site-design .find-follow{display:flex;align-items:center;gap:2px 13px;flex-wrap:wrap}
.site-design .question-alternatives button,.site-design .find-refine{background:none;border:0;color:var(--slate);text-decoration:underline;text-underline-offset:3px;font:inherit;padding:2px 0;min-height:44px;cursor:pointer}
.site-design .question-alternatives .small{font-size:.85rem}
.site-design .question-help{border-left:3px solid var(--urgent);background:var(--urgent-paper);padding:7px 10px;margin:8px 0 15px}
.site-design .question-help summary{cursor:pointer;font-size:.88rem;min-height:26px}
.site-design .question-help summary strong{color:var(--urgent);text-decoration:underline;text-underline-offset:3px}
.site-design .question-help-links{display:flex;gap:2px 12px;align-items:center;flex-wrap:wrap}
.site-design .question-help-links a{display:inline-flex;min-height:44px;align-items:center}
/* Plum denotes contributing, not an urgency or outcome state. */
.site-design .start-topic-link,.site-design .start-topic-notice{--topic-ink:#493452;--topic-bg:#f5eef7;--topic-line:#a88eb0;border:1px solid var(--topic-line);border-left:4px solid var(--topic-ink);border-radius:5px;background:var(--topic-bg);color:var(--topic-ink);max-width:680px}
.site-design .start-topic-link{margin:8px 0 12px;padding:8px 12px;display:flex;min-height:48px;align-items:center;justify-content:space-between;gap:8px;text-decoration:none}
.site-design .start-topic-link>span{display:flex;flex-wrap:wrap;column-gap:12px;align-items:baseline}
.site-design .start-topic-link strong{font-weight:800;text-decoration:underline;text-underline-offset:3px}
.site-design .start-topic-link>span span{font-size:.88rem}
.site-design .start-topic-link:hover{background:#ebe0ef}
.site-design .start-topic-notice{padding:12px;margin:8px 0 14px;display:flex;gap:8px 16px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.site-design .start-topic-notice h2{font-size:1.34rem;margin:0 0 4px;color:inherit}
.site-design .start-topic-notice p{margin:0;color:inherit}
.site-design .start-topic-notice a{display:inline-flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px;padding:6px 11px;border-radius:4px;background:var(--topic-ink);color:#fff;font-weight:800;text-decoration:none}
.site-design .start-topic-notice a:hover{background:#36243d;text-decoration:underline;text-underline-offset:3px}
.site-design .start-topic-link:focus-visible,.site-design .start-topic-notice a:focus-visible{outline:2px solid var(--topic-ink);outline-offset:3px}
@media(max-width:520px){.site-design .start-topic-notice a{width:100%}}
.site-design .evidence-finder-page{max-width:800px;margin-inline:auto;padding:12px 0 62px}
.site-design .evidence-finder-page h1{max-width:28ch}
.site-design .question-results{border-top:1px solid var(--line);padding-top:10px}
.site-design .question-results h2{margin-top:0}
.site-design .evidence-match{margin:0 0 10px;padding:6px 0 8px;border-bottom:1px solid var(--line)}
.site-design .evidence-match .kicker,.site-design .match-source .kicker{font:750 .73rem/1.3 system-ui;letter-spacing:.11em;text-transform:uppercase;color:var(--muted)}
.site-design .evidence-match h3{margin:3px 0 6px;font-size:1.25rem}
.site-design .match-source{background:#f1f5f0;border-left:3px solid #70887d;padding:7px 10px}
.site-design .match-source p{margin:2px 0 4px}
.site-design .match-source a{display:inline-flex;align-items:center;min-height:44px}
.site-design .find-follow a{display:inline-flex;align-items:center;min-height:44px}
.site-design .care-primary .red{gap:7px}
@media(max-width:420px){.site-design .question-entry .btn{font-size:.86rem;padding-inline:8px}.site-design .question-alternatives{gap:1px 8px}.site-design .question-alternatives .small{font-size:.78rem}}
/* Share buttons (21 Dec 2026). The share sheet itself is styled in /share.css, loaded when it opens. */
.site-design .share-open{display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:6px 13px;border:1px solid var(--slate);border-radius:999px;background:var(--surface);color:var(--slate);font:750 .95rem/1.2 Atkinson,system-ui,sans-serif;cursor:pointer}
html.lx .site-design .share-open{font-family:inherit}
.site-design .share-open:hover{background:var(--slate-paper)}
.site-design .share-open .ic{width:18px;height:18px}
.site-design .share-open.share-main{background:var(--slate);color:#fff;min-height:48px;padding-inline:20px;font-size:1.03rem}
.site-design .share-open.share-main:hover{background:#22384a}
.site-design .share-open.share-icon{flex:none;justify-content:center;width:44px;height:44px;margin-right:-10px;padding:0;border-color:transparent;background:transparent}
.site-design .share-open.share-icon:hover{border-color:var(--slate);background:var(--slate-paper)}
.site-design .share-open.share-icon .ic{width:23px;height:23px}
.site-design .title-row{display:flex;align-items:flex-start;justify-content:space-between;flex:1;min-width:0}
.site-design .title-row h1{min-width:0}
.site-design .ask-line{margin:0 0 14px}
.site-design .ask-line a{font-weight:750;color:var(--slate);display:inline-block;padding:9px 0}
.site-design .topic-top{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:6px}
.site-design .topic-top p{margin:0}
.site-design .guide-top{max-width:760px}.site-design .quick p{font-size:1.0625rem}
.site-design .ask-others{margin:18px 0 4px;padding:14px 16px 6px;background:#eaf1ec;border:1px solid var(--line);border-left:4px solid #244c42;border-radius:5px}
.site-design .ask-others h2{font-size:1.37rem;margin:0 0 4px}
.site-design .ask-others p{margin:0 0 10px;max-width:60ch}
.site-design .asked{margin:0 0 16px;padding:14px 16px 8px;background:#eaf1ec;border:1px solid var(--line);border-left:4px solid #244c42;border-radius:5px}
.site-design .asked h2{font-size:1.37rem;margin:0 0 4px}
.site-design .asked p{margin:0 0 10px}
.site-design .asked-go{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center}
.site-design .asked-go .btn{min-height:48px;display:inline-flex;align-items:center}
.site-design .asked-go .share-open{border-radius:999px;min-height:48px}
@media print{.share-open,.ask-others,.ask-line{display:none!important}}
`;

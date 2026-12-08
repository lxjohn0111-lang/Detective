export const CSS = `
:root{--cy:#46d9ff;--cy2:#1aa7d6;--bg:rgba(10,16,28,.88);--bg2:rgba(18,28,46,.92);--gold:#ffcf4a;--red:#ff4f6a;--green:#5be08a;--txt:#e8f4ff;--dim:#8aa0b8;
--font:ui-rounded,"SF Pro Rounded","Nunito","Varela Round","Segoe UI",system-ui,-apple-system,sans-serif;--mono:"JetBrains Mono","SF Mono",Menlo,Consolas,monospace}
*{box-sizing:border-box}
html,body{margin:0;height:100%;overflow:hidden;background:#0b111c;font-family:var(--font);color:var(--txt);user-select:none;-webkit-user-select:none;touch-action:none}
#game-canvas{position:fixed;inset:0;width:100%;height:100%;display:block;outline:none}
#ui{position:fixed;inset:0;pointer-events:none;z-index:10}
#ui .pe{pointer-events:auto}
.hidden{display:none!important}
button{font-family:var(--font);cursor:pointer}
.btn{pointer-events:auto;border:0;border-radius:14px;padding:12px 22px;font-weight:800;font-size:17px;letter-spacing:.3px;color:#13202e;background:linear-gradient(180deg,#ffe07a,#ffbf2a);box-shadow:0 4px 0 #c58a10,0 8px 18px rgba(0,0,0,.35);transition:transform .08s,filter .15s}
.btn:hover{filter:brightness(1.08);transform:translateY(-1px)}
.btn:active{transform:translateY(3px);box-shadow:0 1px 0 #c58a10}
.btn.cy{background:linear-gradient(180deg,#7fe6ff,#2cc3f0);box-shadow:0 4px 0 #1484a8,0 8px 18px rgba(0,0,0,.35)}
.btn.ghost{background:rgba(255,255,255,.08);color:var(--txt);box-shadow:inset 0 0 0 2px rgba(255,255,255,.18)}
.btn.red{background:linear-gradient(180deg,#ff8a9a,#ff4f6a);box-shadow:0 4px 0 #b02840,0 8px 18px rgba(0,0,0,.35);color:#fff}
.btn.sm{padding:8px 14px;font-size:14px;border-radius:11px}
.btn[disabled]{filter:grayscale(1) brightness(.7);cursor:default}
.ad-tag{display:inline-block;font-size:11px;background:#13202e;color:var(--gold);border-radius:6px;padding:2px 6px;margin-left:6px;vertical-align:middle}
/* ---------------- HUD ---------------- */
#hud{position:absolute;inset:0}
#goal{position:absolute;left:50%;top:16px;transform:translateX(-50%);display:flex;align-items:center;gap:10px;background:var(--bg);padding:8px 18px 8px 12px;border-radius:30px;font-weight:900;font-size:19px;box-shadow:0 6px 18px rgba(0,0,0,.3);white-space:nowrap}
#goal .gi{font-size:26px;line-height:1}
#goal.new{animation:goalin .5s cubic-bezier(.2,1.6,.4,1)}
#goal.shake{animation:shake .4s}
@keyframes goalin{from{transform:translateX(-50%) scale(.7);opacity:0}to{transform:translateX(-50%) scale(1);opacity:1}}
@keyframes shake{25%{transform:translateX(calc(-50% - 8px))}50%{transform:translateX(calc(-50% + 8px))}75%{transform:translateX(calc(-50% - 4px))}}
.ev-dots{display:flex;gap:5px;margin-left:4px}.ev-dots i{width:12px;height:12px;border-radius:50%;background:rgba(255,255,255,.15);display:block}.ev-dots i.on{background:var(--cy);box-shadow:0 0 8px var(--cy)}
.ev-dots i.need{box-shadow:0 0 0 2px var(--gold)}
#tools{position:absolute;left:18px;bottom:18px;display:flex;gap:10px}
.tool{position:relative;pointer-events:auto;width:64px;height:64px;border-radius:18px;border:0;background:var(--bg);color:#fff;font-size:28px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(0,0,0,.3);transition:transform .1s}
.tool:hover{transform:translateY(-2px);box-shadow:0 0 0 2px var(--cy)}
.tool kbd{position:absolute;bottom:-8px;left:50%;transform:translateX(-50%);font-family:var(--mono);font-size:11px;background:#fff;color:#13202e;border-radius:6px;padding:1px 6px;box-shadow:0 2px 0 #9aa;font-weight:700}
.tool.on,.mbtn.on{background:#3a2a66;box-shadow:0 0 0 3px #b38bff,0 0 18px #b38bff}
.tool.off,.mbtn.off{opacity:.38}
.tool.pulse,.mbtn.pulse{animation:pulse 1.1s infinite}
@keyframes pulse{0%,100%{box-shadow:0 0 0 3px var(--gold),0 0 0 0 rgba(255,207,74,.7)}50%{box-shadow:0 0 0 3px var(--gold),0 0 0 14px rgba(255,207,74,0)}}
.dot{position:absolute;top:-4px;right:-4px;width:16px;height:16px;border-radius:50%;background:var(--red);box-shadow:0 0 0 3px rgba(10,16,28,.9)}
#exam-x{position:absolute;left:50%;bottom:24px;transform:translateX(-50%);width:70px;height:70px;font-size:30px}
#exam-x:hover{transform:translateX(-50%) translateY(-2px)}
#ctl{position:absolute;left:50%;top:58%;transform:translateX(-50%);display:flex;align-items:center;gap:18px;padding:16px 22px;background:rgba(10,16,28,.6);border-radius:22px;animation:pop .4s cubic-bezier(.2,1.5,.4,1)}
#ctl.out{transition:opacity .35s;opacity:0}
#ctl kbd{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;margin:3px;border-radius:10px;background:#fff;color:#13202e;font-family:var(--mono);font-weight:900;font-size:20px;box-shadow:0 4px 0 #9aa}
#ctl .wasd{text-align:center}#ctl .wasd div{display:flex}
#ctl .plus{font-size:30px;font-weight:900;color:var(--dim)}#ctl .mouse{font-size:54px;animation:wig 1.6s infinite}
@keyframes wig{0%,100%{transform:translateX(-6px)}50%{transform:translateX(6px)}}
#ctl.touch{animation:fin .4s;left:0;right:0;top:0;bottom:0;transform:none;background:none;padding:0;gap:0;border-radius:0}
#ctl.touch .zone{flex:1;height:100%;display:flex;align-items:center;justify-content:center}
#ctl.touch .zone span{font-size:58px;width:130px;height:130px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(10,16,28,.45);border:3px dashed rgba(255,255,255,.5)}
.hud-tr{position:absolute;right:16px;top:16px;display:flex;gap:8px;align-items:center}
.chip{background:var(--bg);border-radius:12px;padding:8px 12px;font-weight:800;font-size:15px;display:flex;gap:6px;align-items:center}
.icon-btn{pointer-events:auto;width:46px;height:46px;border-radius:13px;border:0;background:var(--bg);color:var(--txt);font-size:20px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(0,0,0,.3)}
.icon-btn:hover{background:var(--bg2);box-shadow:0 0 0 2px var(--cy)}
.icon-btn small{position:absolute;font-size:9px;font-family:var(--mono);transform:translateY(17px);color:var(--dim)}
#crosshair{position:absolute;left:50%;top:50%;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:#fff;box-shadow:0 0 0 2px rgba(0,0,0,.35);transition:all .12s}
#crosshair.on{width:26px;height:26px;margin:-13px 0 0 -13px;background:transparent;box-shadow:0 0 0 3px var(--gold),0 0 12px var(--gold)}
#crosshair.uv{box-shadow:0 0 0 2px #b38bff}
#prompt{position:absolute;left:50%;top:calc(50% + 34px);transform:translateX(-50%);background:var(--bg);padding:8px 14px;border-radius:11px;font-weight:800;font-size:15px;white-space:nowrap;border:2px solid rgba(255,207,74,.6)}
#prompt kbd,.kbd{font-family:var(--mono);background:#fff;color:#13202e;border-radius:6px;padding:1px 7px;margin-right:6px;font-size:13px;box-shadow:0 2px 0 #9aa}
/* labels projected from 3D */
.lbl{position:absolute;transform:translate(14px,-50%);font-family:var(--mono);font-size:12px;letter-spacing:1px;color:#fff;background:rgba(10,16,28,.78);padding:5px 9px;border-left:3px solid #b38bff;white-space:nowrap;border-radius:2px 8px 8px 2px}
.lbl::before{content:"";position:absolute;right:100%;top:50%;width:44px;height:2px;background:#b38bff;transform-origin:right;transform:rotate(-25deg)}
.lbl.found{border-left-color:var(--cy)}.lbl.found::before{background:var(--cy)}
/* toasts */
#toasts{position:absolute;right:18px;top:80px;display:flex;flex-direction:column;gap:10px;align-items:flex-end}
.toast{background:var(--bg2);border-radius:14px;padding:7px 14px 7px 8px;display:flex;gap:10px;align-items:center;max-width:300px;box-shadow:0 8px 24px rgba(0,0,0,.4);border:2px solid rgba(70,217,255,.35);animation:tin .35s cubic-bezier(.2,1.4,.4,1)}
.toast img{width:44px;height:44px;border-radius:9px;object-fit:cover;background:#111}
.toast .h{font-family:var(--mono);font-size:11px;color:var(--cy);letter-spacing:2px}
.toast .b{font-weight:800;font-size:16px}
.toast.out{animation:tout .3s forwards}
.toast.plain{min-width:0}
@keyframes tin{from{transform:translateX(120%);opacity:0}to{transform:none;opacity:1}}
@keyframes tout{to{transform:translateX(120%);opacity:0}}
#bigmsg{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);font-weight:900;font-size:56px;text-align:center;text-shadow:0 6px 0 rgba(0,0,0,.35);white-space:nowrap}
/* tip */
#tip{position:absolute;left:50%;bottom:110px;transform:translateX(-50%);background:linear-gradient(180deg,#fff6d8,#ffe7a0);color:#3a2a10;padding:12px 22px;border-radius:30px;font-weight:900;font-size:20px;white-space:nowrap;max-width:min(560px,90vw);box-shadow:0 8px 24px rgba(0,0,0,.35);animation:pop .35s cubic-bezier(.2,1.5,.4,1)}
#ui.modal #hud,#ui.modal #tip{opacity:0;pointer-events:none}
#hud{transition:opacity .2s}
#ui.court #tip{bottom:auto;top:100px}
@keyframes pop{from{transform:translateX(-50%) scale(.6);opacity:0}to{transform:translateX(-50%) scale(1);opacity:1}}
/* mobile */
#mob{position:absolute;inset:0}
#stick{position:absolute;width:110px;height:110px;border-radius:50%;background:rgba(255,255,255,.08);border:2px solid rgba(255,255,255,.25);transform:translate(-50%,-50%)}
#stick i{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.4)}
.mob-btns{position:absolute;right:16px;bottom:20px;display:grid;grid-template-columns:repeat(2,72px);gap:12px}
.mbtn{pointer-events:auto;width:72px;height:72px;border-radius:50%;border:0;background:rgba(10,16,28,.75);color:#fff;font-size:26px;box-shadow:0 0 0 3px rgba(255,255,255,.2);display:flex;flex-direction:column;align-items:center;justify-content:center}
.mbtn{position:relative}
.mbtn.use{background:rgba(255,191,42,.85);color:#13202e}
/* ---------------- overlays ---------------- */
.overlay{position:absolute;inset:0;pointer-events:auto;display:flex;align-items:center;justify-content:center;background:rgba(5,9,16,.55);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);animation:fin .2s}
@keyframes fin{from{opacity:0}to{opacity:1}}
.panel{background:var(--bg);border-radius:20px;box-shadow:0 20px 60px rgba(0,0,0,.5);border:1px solid rgba(255,255,255,.08)}
#fade{position:absolute;inset:0;background:#05080f;opacity:0;pointer-events:none;transition:opacity .45s}
#fade.on{opacity:1;pointer-events:auto}
/* ---------------- case file (tabs) ---------------- */
#casefile{position:absolute;inset:0;pointer-events:auto;background:radial-gradient(ellipse at 30% 20%,rgba(20,36,58,.96),rgba(6,10,18,.97));display:flex;flex-direction:column;padding:22px 34px 18px;animation:fin .15s}
.cf-head{display:flex;align-items:flex-end;gap:30px;border-bottom:1px solid rgba(70,217,255,.18);padding-bottom:10px}
.cf-id{font-family:var(--mono);line-height:1.25;min-width:220px}
.cf-id .a{font-size:22px;font-weight:800;color:#fff;letter-spacing:2px}
.cf-id .b{font-size:12px;color:var(--dim);letter-spacing:2px;text-transform:uppercase}
.cf-tabs{display:flex;gap:8px;flex:1;justify-content:space-around}
.cf-tab{position:relative;font-family:inherit;font-size:19px;color:#7f98b0;background:none;border:0;padding:8px 14px;border-bottom:3px solid transparent;font-weight:900}
.cf-tab:hover{color:#bfe9ff}.cf-tab.on{color:var(--cy);border-bottom-color:var(--cy);text-shadow:0 0 12px rgba(70,217,255,.6)}
.cf-tab .n{display:inline-block;background:var(--red);color:#fff;border-radius:8px;font-size:11px;padding:0 5px;margin-left:5px;letter-spacing:0}
.cf-body{flex:1;display:flex;gap:30px;padding-top:18px;min-height:0}
.cf-left{width:min(34%,380px);display:flex;flex-direction:column;gap:12px;overflow:auto;min-height:0}
.cf-prev{position:relative;aspect-ratio:1/1;flex-shrink:0;max-height:42vh;align-self:center;width:100%;max-width:42vh;border:2px solid rgba(70,217,255,.55);background:#0e1624;box-shadow:0 0 0 6px rgba(70,217,255,.06),inset 0 0 40px rgba(0,0,0,.5);overflow:hidden}
.cf-prev img{width:100%;height:100%;object-fit:cover;display:block}
.cf-prev .corner{position:absolute;width:16px;height:16px;border:3px solid var(--cy)}
.cf-title{font-family:var(--mono);font-size:20px;font-weight:800;letter-spacing:2px;text-transform:uppercase}
.cf-desc{font-size:15px;color:#b9cde0;line-height:1.4}
.cf-right{flex:1;display:flex;flex-direction:column;min-width:0}
.cf-filters{display:flex;gap:18px;font-family:var(--mono);font-size:13px;letter-spacing:2px;margin-bottom:12px;flex-wrap:wrap}
.cf-filters button{background:none;border:0;color:#5f7890;font-family:var(--mono);font-weight:700;letter-spacing:2px;padding:4px 2px;border-bottom:2px solid transparent}
.cf-filters button.on{color:#fff;border-bottom-color:#fff}
.cf-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:14px;overflow:auto;padding:4px 6px 20px 4px;align-content:start}
.cell{position:relative;aspect-ratio:1/1;background:#111a28;border:2px solid rgba(255,255,255,.07);cursor:pointer;transition:transform .1s,border-color .1s}
.cell:hover{border-color:rgba(70,217,255,.6);transform:translateY(-2px)}
.cell.sel{border-color:var(--cy);box-shadow:0 0 0 3px rgba(70,217,255,.25),0 0 22px rgba(70,217,255,.35)}
.cell img{width:100%;height:100%;object-fit:cover;display:block}
.cell .cap{position:absolute;left:0;right:0;bottom:0;font-family:var(--mono);font-size:10px;letter-spacing:1px;padding:4px 6px;background:linear-gradient(transparent,rgba(0,0,0,.85));text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cell .badge{position:absolute;right:-5px;top:-5px;width:22px;height:22px;background:var(--cy2);color:#fff;font-size:12px;display:flex;align-items:center;justify-content:center;font-weight:900;border-radius:3px}
.cell.unk{display:flex;align-items:center;justify-content:center;cursor:default;background:#0d1420}
.cell.unk span{font-size:64px;font-weight:900;color:#1f3550;font-family:var(--mono)}
.cell.unk .cap{color:#3f5670;background:none;font-size:18px;text-align:center}
.cell .stamp{position:absolute;left:6px;top:6px;font-family:var(--mono);font-size:10px;font-weight:900;padding:2px 5px;border-radius:3px}
.st-MATCH{background:var(--red);color:#fff}.st-PLAUSIBLE{background:var(--gold);color:#13202e}.st-UNLIKELY{background:#4a6a8a;color:#fff}.st-NO{background:#2a3a4a;color:#9ab}
.cf-foot{display:flex;justify-content:space-between;align-items:center;font-family:var(--mono);font-size:12px;color:#5f7890;letter-spacing:2px;padding-top:8px}
.prof{font-size:14px;display:grid;grid-template-columns:auto 1fr;gap:5px 12px;background:rgba(255,255,255,.03);padding:10px 12px;border-radius:10px}
.prof b{font-weight:800;font-size:16px;line-height:1.2}
.prof span.q{color:#5f7890;font-style:italic}
.note-btns{display:flex;gap:8px}
.lab-pick{display:flex;gap:8px;flex-wrap:wrap}
.lab-pick .mug{width:64px;height:64px;border:2px solid rgba(255,255,255,.1);cursor:pointer;position:relative;background:#111}
.lab-pick .mug img{width:100%;height:100%;object-fit:cover}
.lab-pick .mug.sel{border-color:var(--cy);box-shadow:0 0 12px rgba(70,217,255,.6)}
.lab-pick .mug .stamp{position:absolute;left:0;right:0;bottom:0;font-size:8px;text-align:center;font-family:var(--mono);font-weight:900}
.matchbtn{font-family:var(--mono);letter-spacing:2px;font-weight:800;background:linear-gradient(180deg,#38c8f0,#1a8ab8);color:#fff;border:0;padding:10px 18px;box-shadow:0 0 0 2px rgba(70,217,255,.4),0 0 20px rgba(70,217,255,.35);width:max-content}
.matchbtn[disabled]{filter:grayscale(1);opacity:.5}
/* lab animation */
#labanim{position:absolute;inset:0;pointer-events:auto;background:radial-gradient(ellipse at center,#121c2c,#04070d);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px}
#labanim .wm{position:absolute;width:520px;height:520px;border-radius:50%;border:2px solid rgba(70,217,255,.05);box-shadow:0 0 0 40px rgba(70,217,255,.02)}
.la-row{display:flex;gap:36px}
.la-card{width:min(32vw,300px);position:relative}
.la-img{aspect-ratio:1/1;border:2px solid rgba(70,217,255,.6);background:#0e1624;position:relative;overflow:hidden}
.la-img img.main{width:100%;height:100%;object-fit:cover}
.la-img img.mini{position:absolute;left:8px;bottom:8px;width:28%;border:2px solid rgba(255,255,255,.8);background:#cfd8e0}
.la-img .scan{position:absolute;left:0;right:0;height:3px;background:var(--cy);box-shadow:0 0 18px 6px rgba(70,217,255,.6);top:0}
.la-name{font-family:var(--mono);font-size:16px;font-weight:800;letter-spacing:2px;margin-top:8px;text-transform:uppercase}
.la-bar{width:min(68vw,640px);font-family:var(--mono)}
.la-bar .top{display:flex;justify-content:space-between;font-size:14px;letter-spacing:2px;color:var(--cy)}
.la-bar .top .r{color:#cfe7f7}
.la-bar .track{height:3px;background:rgba(255,255,255,.12);margin:6px 0}
.la-bar .fill{height:100%;background:var(--cy);box-shadow:0 0 10px var(--cy);width:0}
.la-bar .pct{font-size:22px;text-align:center;font-weight:800}
.la-verdict{font-family:var(--mono);font-size:34px;font-weight:900;letter-spacing:6px;height:44px}
/* ---------------- court dialogue ---------------- */
#plate{position:absolute;left:50%;top:14px;transform:translateX(-50%);background:var(--bg);border-radius:14px;padding:8px 18px;text-align:center;border-bottom:3px solid var(--gold)}
#plate .k{font-family:var(--mono);font-size:11px;letter-spacing:3px;color:var(--gold)}
#plate .t{font-size:20px;font-weight:900}
#plate .s{font-size:13px;color:var(--dim)}
#opts{position:absolute;left:22px;bottom:96px;display:flex;flex-direction:column;gap:7px;width:min(330px,46vw)}
.opt{pointer-events:auto;display:flex;align-items:center;gap:12px;background:rgba(14,26,44,.86);border:0;color:#fff;text-align:left;font-family:inherit;font-weight:800;font-size:17px;padding:0 14px 0 0;border-radius:10px;overflow:hidden;box-shadow:inset 0 0 0 1px rgba(70,217,255,.35);transition:all .1s}
.opt .num{width:36px;height:36px;display:flex;align-items:center;justify-content:center;background:rgba(70,217,255,.18);color:var(--cy);font-weight:900}
.opt:hover:not(.locked){background:rgba(26,90,130,.92);box-shadow:inset 0 0 0 2px var(--cy)}
.opt.used{opacity:.6}
.opt.nonum{padding:9px 14px}
.opt.locked{background:rgba(110,20,36,.86);box-shadow:inset 0 0 0 1px rgba(255,79,106,.6);cursor:not-allowed}
.opt.locked .num{background:rgba(255,79,106,.25);color:#ffb0bc}
.opt.stare:not(.locked){background:rgba(150,28,50,.9);box-shadow:inset 0 0 0 2px var(--red)}
.opt.stare:not(.locked) .num{background:var(--red);color:#fff}
.opt.guilty{margin-top:6px;background:linear-gradient(180deg,#ffd75e,#f0a92a);color:#3a2205;font-size:21px;font-weight:900;box-shadow:0 4px 0 #a06a10}
.opt.guilty .num{height:46px;width:46px;background:rgba(0,0,0,.15);color:#3a2205}
.opt.guilty:hover{background:linear-gradient(180deg,#ffe48a,#ffb83a)!important;box-shadow:0 4px 0 #a06a10,0 0 0 3px #fff!important}
#sub{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);width:min(860px,94vw);font-family:var(--mono);font-size:16px;line-height:1.45;text-align:center;text-shadow:0 2px 4px #000;background:rgba(5,9,16,.6);padding:10px 16px;border-radius:6px}
#sub b{color:var(--gold);letter-spacing:2px}
#bpm{position:absolute;left:18px;top:104px;width:200px;background:rgba(5,12,10,.85);border-radius:10px;padding:8px 10px;border:1px solid rgba(91,224,138,.4)}
#bpm .h{white-space:nowrap;align-items:center;display:flex;justify-content:space-between;font-family:var(--mono);font-size:12px;color:var(--green);letter-spacing:1px}
#bpm .v{font-size:17px;font-weight:900}
#bpm canvas{width:100%;height:46px;display:block}
#bpm.hi{border-color:var(--red)}#bpm.hi .h{color:var(--red)}
.court-side{position:absolute;right:16px;top:16px;display:flex;flex-direction:column;gap:8px;align-items:flex-end}
.picker{position:absolute;left:50%;bottom:90px;transform:translateX(-50%);background:var(--bg);padding:14px;border-radius:16px;pointer-events:auto;max-width:92vw}
.picker .g{display:grid;grid-template-columns:repeat(auto-fill,88px);gap:8px;max-width:620px;max-height:40vh;overflow:auto}
.picker .cell{width:88px}
/* verdict stamp */
#stamp{position:absolute;left:50%;top:42%;font-weight:900;font-size:min(16vw,140px);letter-spacing:6px;color:var(--red);border:10px solid var(--red);padding:0 30px;border-radius:18px;transform:translate(-50%,-50%) rotate(-8deg);text-shadow:0 0 30px rgba(255,79,106,.6);animation:stamp .35s cubic-bezier(.2,1.6,.4,1);background:rgba(10,4,8,.25);font-family:var(--mono)}
#stamp.good{color:var(--green);border-color:var(--green)}
@keyframes stamp{from{transform:translate(-50%,-50%) rotate(-8deg) scale(3);opacity:0}to{transform:translate(-50%,-50%) rotate(-8deg) scale(1);opacity:1}}
/* ---------------- cards / screens ---------------- */
.screen{position:absolute;inset:0;pointer-events:auto;display:flex;align-items:center;justify-content:center;padding:20px;animation:fin .25s}
.screen.dim{background:rgba(5,9,16,.65);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
.res{width:min(560px,94vw);padding:28px 30px;text-align:center;position:relative}
.res h1{margin:0;font-size:40px;font-weight:900;letter-spacing:1px}
.res .sub{color:var(--dim);margin:4px 0 14px}
.stars{display:flex;justify-content:center;gap:14px;margin:8px 0 14px}
.stars i{font-style:normal;font-size:54px;filter:grayscale(1) brightness(.35);transform:scale(.6);transition:all .35s cubic-bezier(.2,1.7,.4,1)}
.stars i.on{filter:none;transform:scale(1)}
.rewards{display:flex;justify-content:center;gap:12px;margin:10px 0}
.rw{background:rgba(255,255,255,.06);border-radius:14px;padding:10px 16px;min-width:120px}
.rw .v{font-size:26px;font-weight:900}.rw .l{font-size:12px;color:var(--dim);font-weight:700}
.xpbar{height:12px;background:rgba(255,255,255,.1);border-radius:8px;overflow:hidden;margin:6px 0}
.xpbar div{height:100%;background:linear-gradient(90deg,var(--cy),#9be8ff);width:0;transition:width 1s}
.mugrow{display:flex;gap:10px;align-items:center;background:rgba(255,255,255,.05);border-radius:14px;padding:10px;margin:12px 0;text-align:left}
.mugrow img{width:72px;height:72px;border-radius:10px;object-fit:cover}
.row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:14px}
.checklist{display:flex;gap:12px;justify-content:center;margin:6px auto 4px}
.checklist span{font-size:24px;width:48px;height:48px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.06);opacity:.3;filter:grayscale(1)}
.checklist span.ok{opacity:1;filter:none;box-shadow:0 0 0 3px var(--green)}
.mugrow .mk{font-weight:900;font-size:15px;letter-spacing:1px}
/* board */
.board{width:min(980px,96vw);display:grid;grid-template-columns:1.3fr 1fr;gap:18px}
.board .top{grid-column:1/3;display:flex;align-items:center;gap:16px;padding:14px 18px}
.logo{font-weight:900;font-size:30px;letter-spacing:.5px;line-height:1}
.logo span{color:var(--gold)}
.rankbox{flex:1;min-width:0}
.rankbox .n{font-weight:800}
.casecard{padding:20px;position:relative;overflow:hidden;background:linear-gradient(160deg,#f6e2b0,#e9c98a);color:#3a2a14;border-radius:18px;box-shadow:0 18px 40px rgba(0,0,0,.45)}
.casecard::after{content:"";position:absolute;right:-30px;top:-30px;width:120px;height:120px;background:radial-gradient(circle,#d24a4a 30%,transparent 31%);opacity:.12}
.casecard .k{font-family:var(--mono);letter-spacing:3px;font-size:13px;color:#8a5a2a}
.casecard h2{margin:2px 0 6px;font-size:30px}
.casecard .mugs{display:flex;gap:8px;margin:12px 0}
.casecard .mugs img,.casecard .mugs .q{width:70px;height:70px;border-radius:10px;background:#3a2a14;object-fit:cover;display:flex;align-items:center;justify-content:center;color:#f6e2b0;font-weight:900;font-size:30px}
.sidecol{display:flex;flex-direction:column;gap:12px}
.tile{padding:14px 16px;display:flex;gap:12px;align-items:center;cursor:pointer;pointer-events:auto;transition:transform .1s}
.tile:hover{transform:translateY(-2px);box-shadow:0 0 0 2px var(--cy)}
.tile .ic{font-size:30px}
.tile .t{font-weight:800;font-size:17px}.tile .d{color:var(--dim);font-size:13px}
.album{width:min(1000px,96vw);height:min(88vh,760px);display:flex;flex-direction:column;padding:18px}
.album .g{align-content:start;flex:1;display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:10px;overflow:auto;padding:4px}
.acard{position:relative;border-radius:12px;overflow:hidden;background:#141e2e;aspect-ratio:3/4;display:flex;flex-direction:column;cursor:pointer}
.acard img{width:100%;aspect-ratio:1/1;object-fit:cover;background:#cfd8e0}
.acard .nm{font-size:12px;font-weight:800;padding:5px 6px;line-height:1.15}
.acard .sp{font-size:11px;color:var(--dim);padding:0 6px}
.acard.lock{filter:brightness(.5)}
.acard.lock .q{aspect-ratio:1/1;display:flex;align-items:center;justify-content:center;font-size:48px;color:#2a3a52;font-weight:900;background:#0d1420}
.acard .bust{position:absolute;top:30%;left:50%;transform:translate(-50%,-50%) rotate(-14deg);color:var(--red);border:3px solid var(--red);font-weight:900;font-family:var(--mono);padding:1px 8px;border-radius:6px;background:rgba(255,255,255,.75);font-size:14px}
.shop{width:min(760px,96vw);max-height:88vh;overflow:auto;padding:20px}
.item{display:flex;gap:14px;align-items:center;padding:12px;border-radius:14px;background:rgba(255,255,255,.04);margin:8px 0}
.item .ic{font-size:34px;width:50px;text-align:center}
.item .t{font-weight:800}.item .d{font-size:13px;color:var(--dim)}
.item .sp{flex:1}
.set{width:min(520px,94vw);padding:22px}
.set label{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:12px 0;font-weight:700}
.set input[type=range]{width:55%;accent-color:var(--cy)}
.set select{background:#13202e;color:#fff;border-radius:8px;border:1px solid #345;padding:6px}
h2.h{margin:0 0 10px;font-size:26px}
.close-x{position:absolute;right:14px;top:12px}
/* intro card */
.intro{width:min(640px,94vw);padding:26px 30px;text-align:center;background:linear-gradient(160deg,#f6e2b0,#e9c98a);color:#3a2a14;border-radius:22px;box-shadow:0 30px 80px rgba(0,0,0,.6);animation:pop2 .5s cubic-bezier(.2,1.4,.4,1)}
@keyframes pop2{from{transform:scale(.7) rotate(-3deg);opacity:0}to{transform:none;opacity:1}}
.intro .k{font-family:var(--mono);letter-spacing:4px;color:#8a5a2a;font-size:13px}
.intro h1{margin:4px 0;font-size:38px;line-height:1.05}
.intro .vic{display:flex;gap:14px;align-items:center;justify-content:center;margin:14px 0;text-align:left}
.intro .vic img{width:96px;height:96px;border-radius:14px;background:#3a2a14;object-fit:cover;filter:grayscale(.3)}
.intro .vimg{position:relative}.intro .vimg span{position:absolute;right:-8px;top:-10px;font-size:30px}
.intro .vn{font-size:24px;font-weight:900}.intro .vl{font-size:17px;font-weight:700;opacity:.75}
.intro .steps{display:flex;align-items:center;justify-content:center;gap:8px;margin:14px 0 18px}
.intro .steps div{display:flex;flex-direction:column;align-items:center;font-size:34px;line-height:1;background:rgba(58,42,20,.1);border-radius:14px;padding:8px 10px;min-width:62px}
.intro .steps small{font-size:12px;font-weight:900;margin-top:5px}.intro .steps i{font-style:normal;font-size:24px;font-weight:900;opacity:.45}
.confirm .cimg{width:110px;height:110px;border-radius:18px;object-fit:cover;display:block;margin:0 auto 8px;background:#0e1828}
#loading{position:absolute;inset:0;background:radial-gradient(ellipse at center,#1d3150,#070b14);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;pointer-events:auto;z-index:50}
#loading .logo{font-size:58px;text-shadow:0 6px 0 rgba(0,0,0,.4)}
#loading .bar{width:min(360px,70vw);height:14px;border-radius:9px;background:rgba(255,255,255,.1);overflow:hidden}
#loading .bar div{height:100%;width:0;background:linear-gradient(90deg,var(--gold),#ffe9a0);transition:width .2s}
#loading .t{color:var(--dim);font-weight:700}
.paw-spin{font-size:44px;animation:spin 1.2s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
@media (max-width:760px){#opts{width:auto;left:10px;right:10px;bottom:92px}.opt{font-size:13px}#bpm{top:auto;bottom:250px;width:150px}#goal{font-size:16px;top:12px}#goal .gi{font-size:21px}#tip{font-size:16px;bottom:auto;top:70px}.cf-body{flex-direction:column;overflow:auto}.cf-left{width:100%;flex-direction:row}.cf-prev{width:40%;flex-shrink:0}#casefile{padding:12px}.cf-tab{font-size:12px;letter-spacing:1px;padding:6px}.cf-id{min-width:0}.cf-id .a{font-size:16px}.board{grid-template-columns:1fr}.board .top{grid-column:1}.la-card{width:40vw}#bigmsg{font-size:34px}}
@media (max-width:600px){
#goal{top:62px}#tip{top:110px}#toasts{top:160px}
#plate{left:10px;top:10px;transform:none;text-align:left}
.court-side{top:62px;right:10px}#c-defs button{width:44px!important;height:44px!important}
#bpm{top:62px;bottom:auto;left:10px;width:118px}#ui.court #tip{top:auto;bottom:330px}
#opts{display:grid;grid-template-columns:1fr 1fr;bottom:100px;gap:6px}.opt.guilty{grid-column:1/-1;margin-top:2px}.opt.nonum{padding:9px 10px}
.cf-left{flex-shrink:0;overflow:visible;flex-wrap:wrap;gap:10px}.cf-left>:nth-child(3){flex-basis:100%}.cf-title{font-size:16px}
}
@media (max-height:520px){
#goal{top:8px;font-size:15px;padding:5px 14px 5px 9px}#goal .gi{font-size:19px}.ev-dots i{width:10px;height:10px}
.tool{width:52px;height:52px;font-size:23px;border-radius:15px}#tools{left:10px;bottom:12px}#exam-x{bottom:12px;width:56px;height:56px}
#ctl kbd{width:36px;height:36px;font-size:16px}#ctl .mouse{font-size:42px}#ctl.touch .zone span{width:96px;height:96px;font-size:44px}
.hud-tr{right:10px;top:8px;gap:6px}.icon-btn{width:38px;height:38px;font-size:17px}.chip{padding:6px 9px;font-size:13px}
#tip{bottom:auto;top:52px;font-size:15px;padding:7px 16px}
#ui.court #tip{top:56px}
#toasts{top:54px;right:10px;gap:6px}.toast{min-width:0;max-width:250px;padding:6px 10px;gap:8px}.toast img{width:38px;height:38px}.toast .b{font-size:13px}
.mob-btns{grid-template-columns:repeat(2,58px);gap:8px;bottom:10px;right:10px}.mbtn{width:58px;height:58px;font-size:21px}
#prompt{font-size:13px;padding:5px 10px}
#casefile{padding:8px 14px 6px}.cf-head{gap:12px;padding-bottom:4px;align-items:center}.cf-id .a{font-size:15px}.cf-id .b{font-size:9px}.cf-id{min-width:0}
.cf-tab{font-size:14px;padding:5px 8px}.cf-body{gap:14px;padding-top:8px}.cf-left{width:min(30%,250px);overflow:auto;gap:6px}
.cf-title{font-size:14px}.cf-desc{font-size:12px}.cf-filters{gap:10px;font-size:11px;margin-bottom:6px}.cf-filters button{font-size:11px}
.cf-grid{grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:8px}.cf-foot{font-size:10px;padding-top:3px}.prof{font-size:12px;padding:6px 8px}
.lab-pick .mug{width:46px;height:46px}.matchbtn{padding:7px 12px}
#plate{top:6px;padding:4px 12px}#plate .k{font-size:9px}#plate .t{font-size:15px}#plate .s{display:none}
#opts{left:10px;bottom:56px;gap:4px;width:min(380px,46vw)}.opt{font-size:12px;gap:8px}.opt .num{width:27px;height:27px}
#sub{bottom:6px;font-size:12.5px;padding:5px 10px;width:min(700px,70vw)}
#bpm{top:62px;width:150px;padding:4px 8px}#bpm canvas{height:28px}#bpm .h{font-size:10px}#bpm .v{font-size:14px}
.court-side{top:8px;right:10px}.picker{bottom:48px;padding:8px}.picker .g{max-height:46vh}
.screen{padding:8px}.res{max-height:96vh;overflow:auto;padding:12px 18px}.res h1{font-size:25px}.res .sub{margin:2px 0 6px;font-size:13px}
.stars{margin:2px 0 6px}.stars i{font-size:34px}.rewards{margin:4px 0}.rw{padding:5px 12px}.rw .v{font-size:19px}
.mugrow{margin:6px 0;padding:6px}.mugrow img{width:46px;height:46px}.row{margin-top:8px}.checklist span{width:38px;height:38px;font-size:19px}
.intro{padding:12px 18px}.intro h1{font-size:25px}.intro .vic{margin:6px 0}.intro .vic img{width:62px;height:62px}.intro .steps{margin:6px 0 10px}.intro .steps div{font-size:24px;padding:5px 7px;min-width:48px}.intro .vn{font-size:19px}.intro .vl{font-size:14px}
.board{gap:10px;max-height:96vh;overflow:auto}.board .top{padding:8px 12px}.casecard{padding:12px}.casecard h2{font-size:21px}.casecard .mugs{margin:6px 0}
.casecard .mugs img,.casecard .mugs .q{width:46px;height:46px;font-size:22px}.tile{padding:8px 12px}.tile .ic{font-size:22px}.tile .t{font-size:14px}.tile .d{font-size:11px}
.logo{font-size:22px}#loading .logo{font-size:40px}.album{height:94vh;padding:10px}.shop{max-height:94vh;padding:12px}.set{max-height:94vh;overflow:auto;padding:14px}
.la-card{width:min(28vw,190px)}.la-row{gap:20px}.la-name{font-size:12px}.la-verdict{font-size:24px;height:30px}#labanim{gap:8px}.la-bar .pct{font-size:18px}
#stamp{font-size:min(14vw,90px)}#bigmsg{font-size:34px}
}
`;

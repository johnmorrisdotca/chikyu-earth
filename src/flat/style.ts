/** The styles in `<chikyu-flat>`'s shadow root. */
export const CSS = `
:host{display:flex;flex-direction:column;gap:8px;color:inherit;font:inherit;container-type:inline-size;min-width:0}
:host([hidden]){display:none}
*{box-sizing:border-box}
.bar{display:grid;gap:6px}
.bar:empty{display:none}
.row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:thin;padding-bottom:2px}
.chips>*{flex:none}
@container (min-width:600px){.chips{flex-wrap:wrap;overflow:visible}}
.gap{flex:1 1 0}
.pair{display:inline-flex;gap:0}
.pair button:first-child{border-radius:var(--chikyu-flat-button-radius,999px) 0 0 var(--chikyu-flat-button-radius,999px)}
.pair button:last-child{border-radius:0 var(--chikyu-flat-button-radius,999px) var(--chikyu-flat-button-radius,999px) 0;margin-left:-1px}
button{font:inherit;color:inherit;background:transparent;border:var(--chikyu-flat-button-border,1px solid color-mix(in srgb,currentColor 35%,transparent));border-radius:var(--chikyu-flat-button-radius,999px);padding:var(--chikyu-flat-button-padding,3px 12px);min-height:var(--chikyu-flat-button-min-height,32px);cursor:pointer;display:inline-flex;align-items:center;gap:6px}
button[aria-pressed="true"]{background:color-mix(in srgb,currentColor 14%,transparent);border-color:currentColor}
button:disabled{opacity:.45;cursor:default}
button:focus-visible{outline:3px solid #6cd0ff;outline-offset:2px}
@media (pointer:coarse){button{min-height:var(--chikyu-flat-button-min-height,44px);padding:var(--chikyu-flat-button-padding,6px 14px)}}
.chip .swatch{width:10px;height:10px;border-radius:50%;background:var(--c,#9aa5b1);flex:none}
.chip .n{opacity:.7;font-variant-numeric:tabular-nums;font-size:.85em}
.stage{position:relative;flex:1 1 auto;min-height:0;aspect-ratio:var(--chikyu-flat-aspect,2/1);overflow:hidden;border-radius:var(--chikyu-flat-radius,10px);background:var(--chikyu-flat-sea,#0b1830)}
@container (max-width:599px){.stage{aspect-ratio:var(--chikyu-flat-aspect-narrow,4/3)}}
canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.dots{outline:none;cursor:grab;touch-action:pan-y}
.dots[data-zoomed]{touch-action:none}
.dots:focus-visible{outline:3px solid #6cd0ff;outline-offset:-3px}
.ring{position:absolute;left:0;top:0;width:20px;height:20px;margin:-10px 0 0 -10px;border:2px solid #fff;border-radius:50%;pointer-events:none;box-shadow:0 0 0 1px #000,inset 0 0 0 1px #000}
.ring.hov{width:14px;height:14px;margin:-7px 0 0 -7px;border-width:1px}
.ring[hidden],.tip[hidden]{display:none}
.tip{position:absolute;left:0;top:0;pointer-events:none;background:rgba(8,14,28,.94);color:#fff;padding:4px 8px;border-radius:6px;font-size:var(--chikyu-flat-tip-font-size,.85em);line-height:1.3;white-space:nowrap;border:1px solid rgba(255,255,255,.3)}
.key{position:absolute;left:8px;bottom:8px;display:flex;flex-wrap:wrap;gap:4px 12px;margin:0;padding:3px 8px;border-radius:6px;background:rgba(8,14,28,.82);color:#fff;font-size:var(--chikyu-flat-key-font-size,.8em);line-height:1.3;pointer-events:none;max-width:calc(100% - 16px)}
.key[hidden]{display:none}
.key span{display:inline-flex;align-items:center;gap:6px}
.key i{display:inline-block;width:18px;height:0;border-top:3px solid var(--k,#fff);border-radius:2px;box-shadow:0 0 0 1px rgba(0,0,0,.55)}
button.mark{position:absolute;left:0;top:0;width:26px;height:26px;min-height:0;margin:-13px 0 0 -13px;padding:0;border:0;border-radius:50%;background:transparent;pointer-events:none}
button.mark[hidden]{display:none}
button.mark:focus-visible{outline:3px solid #6cd0ff;outline-offset:0}
.legend{font-size:var(--chikyu-flat-key-font-size,.85em);line-height:1.3;padding-left:var(--chikyu-flat-key-inset,0)}
.legend[hidden],.legend ul[hidden]{display:none}
.legend button{min-height:var(--chikyu-flat-button-min-height,28px);padding:var(--chikyu-flat-button-padding,1px 10px);font-size:inherit}
@media (pointer:coarse){.legend button{min-height:var(--chikyu-flat-button-min-height,40px)}}
.legend ul{list-style:none;margin:6px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px 16px}
.legend li{display:inline-flex;align-items:center;gap:6px}
.g{display:inline-flex;align-items:center;justify-content:center;gap:2px;flex:none;width:30px;height:20px;border-radius:4px;background:var(--chikyu-flat-sea,#0b1830)}
.g i{display:block;width:7px;height:7px;border-radius:50%;background:var(--c,#9aa5b1)}
.g.sun::before{content:"";width:10px;height:10px;border-radius:50%;background:#ffd54f;box-shadow:0 0 0 1px rgba(0,0,0,.55)}
.g.home::before{content:"";width:8px;height:8px;background:#fff;box-shadow:0 0 0 2px #0b1830;transform:rotate(45deg)}
.g.sat i{width:6px;height:6px}
.g.airport::before{content:"";width:8px;height:8px;box-sizing:border-box;border-radius:50%;background:#fff;box-shadow:0 0 0 1.5px #040812}
.g.faint::before{content:"";width:7px;height:7px;border-radius:50%;background:#9aa5b1;opacity:.45}
.g.chosen::before{content:"";width:12px;height:12px;box-sizing:border-box;border:2px solid #fff;border-radius:50%;box-shadow:0 0 0 1px #000}
.g.footprint::before{content:"";width:16px;height:16px;box-sizing:border-box;border:1px solid rgba(255,255,255,.8);border-radius:50%;background:rgba(255,255,255,.12)}
.g.line i{width:20px;height:0;border-radius:2px;background:none;border-top:3px solid var(--c)}
.g.nasa::before{content:"NASA";font-size:.6em;letter-spacing:.04em;color:#fff}
.g.day{background:linear-gradient(90deg,#4a73a8,#8fb4e6)}
.g.night{background:linear-gradient(90deg,#1b2f4d,#030812)}
.g.night-photo{background:radial-gradient(circle at 70% 55%,#ffd98a 0 1px,transparent 2px),radial-gradient(circle at 40% 40%,#ffe9b8 0 1px,transparent 2px),linear-gradient(90deg,#41648f,#02060f)}
button.credit{position:absolute;right:8px;bottom:8px;display:block;margin:0;padding:2px 8px;min-height:0;border:0;border-radius:6px;background:rgba(8,14,28,.72);color:#fff;font-size:.7em;line-height:1.3;max-width:calc(100% - 16px);text-align:right;cursor:pointer}
button.credit .full,button.credit[data-open] .short{display:none}
button.credit[data-open] .full{display:inline}
@container (min-width:600px){button.credit{cursor:default}button.credit .short{display:none}button.credit .full{display:inline}}
@media (pointer:coarse){button.credit{min-height:28px;padding:4px 10px}}
.credit[hidden]{display:none}
.msg{position:absolute;inset:0;display:grid;place-items:center;margin:0;padding:12px;text-align:center;color:#cfe0f5;pointer-events:none}
.msg:empty{display:none}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
:where(button,select,summary,label,input[type=range],input[type=checkbox],input[type=radio],[role=button],[role=tab]){-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
`;

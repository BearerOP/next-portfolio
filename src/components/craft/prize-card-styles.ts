// prize-card-styles.ts

/*
 * One sheet for the card and its nine prizes. `--p` is the hold, 0 to 1; `--w` is how wide the
 * amount is, in ems, so a long one is set smaller to fit where it goes; `--n` is its number of reels.
 */
export const css = `
.pz{--p:0;--w:2.42;--n:4;position:relative;width:100%;max-width:26rem;container-type:inline-size;font-family:var(--font-prize,ui-sans-serif),ui-sans-serif,system-ui,sans-serif;letter-spacing:-.01em;
  --card:linear-gradient(180deg,#12262b 0%,#131d24 28%,#10151c 58%,#0b0e14 100%);--glow:rgb(32 148 140 / .34);--rim:rgb(255 255 255 / .09);
  --ink:#fff;--muted:#8b949f;--ring:#2dd4bf;--key:#fafafa;--key-ink:#0b1512;--card-ink:#000;--fill:linear-gradient(90deg,#2ccfa0,#4ade9f);
  --drop:0 1.5rem 3rem -1rem rgb(0 0 0 / .5),0 .5rem 1.25rem rgb(0 0 0 / .22);--number:linear-gradient(180deg,#fff 12%,#d6dce5 48%,#8e99a9 92%)}
.pz[data-tone]:where([data-tone=light],[data-tone=auto]:not(.dark *)){--card:linear-gradient(180deg,#e3f6f0 0%,#f5fbfa 30%,#fff 60%,#f8fafb 100%);--glow:rgb(45 200 170 / .3);--rim:rgb(15 23 42 / .09);
  --ink:#0f172a;--muted:#64707f;--ring:#0b7564;--key:#18181b;--key-ink:#fff;--card-ink:#fff;--fill:linear-gradient(90deg,#0b7564,#0c8069);
  --drop:0 1.5rem 3rem -1rem rgb(15 23 42 / .22),0 .25rem 1rem rgb(15 23 42 / .07);--number:linear-gradient(180deg,#64748b 8%,#334155 50%,#0f172a 95%)}
.pz *{box-sizing:border-box}
.pz__card{position:relative;overflow:hidden;border-radius:1.75rem;padding:0 1.5rem 1.625rem;background:var(--card);box-shadow:inset 0 0 0 1px var(--rim),inset 0 1px 0 var(--rim),var(--drop);color:var(--ink);text-align:center}
.pz__card::before{content:"";position:absolute;inset:-40% -10% auto;height:75%;background:radial-gradient(closest-side,var(--glow),transparent);opacity:calc(.8 + var(--p)*.9);pointer-events:none}
.pz__stage{position:relative;height:11.25rem;margin:0 -1.5rem;user-select:none;-webkit-user-select:none}
/* Where the card has its full width, the prize is drawn larger in it */
@container (min-width:23.5rem){.pz__stage{zoom:1.16;margin:0 calc(-1.5rem/1.16)}}
.pz__words{position:relative;display:grid}
.pz__words>div{grid-area:1/1;transition:opacity .24s ease-out,filter .24s ease-out,transform .36s cubic-bezier(.22,1,.36,1)}
.pz__words>[data-shown=false]{opacity:0;filter:blur(3px);transform:translateY(6px);visibility:hidden;transition:opacity .16s ease-out,filter .16s ease-out,transform .16s ease-out,visibility 0s .16s}
.pz__title{margin:0;font-size:1.1875rem;line-height:1.3;font-weight:700;letter-spacing:-.025em}
.pz__note{margin:.375rem auto 0;max-width:17rem;min-height:2.75rem;font-size:.875rem;line-height:1.375rem;font-weight:500;color:var(--muted);text-wrap:balance}

/* The button is a raised key. Its surface is a layer of its own, so a press moves that and leaves the words sharp and still */
.pz__hold{all:unset;box-sizing:border-box;position:relative;isolation:isolate;display:block;width:min(100%,14rem);height:3rem;margin:1.25rem auto 0;border-radius:1rem;cursor:pointer;color:var(--key-ink);
  font-size:.9375rem;font-weight:700;letter-spacing:-.02em;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
.pz__hold:focus-visible{outline:2px solid var(--ring);outline-offset:3px}
.pz[data-phase=claimed] .pz__hold{cursor:default}
.pz__key{position:absolute;inset:0;z-index:-1;overflow:hidden;border-radius:inherit;background:var(--key);box-shadow:0 1px 2px rgb(0 0 0 / .3),0 4px 10px -2px rgb(0 0 0 / .3);transition:transform .15s ease-out,box-shadow .15s ease-out}
/* Over the fill too, so both are the same key: light at the top, darker below, a lit line inside the top edge */
.pz__key::after{content:"";position:absolute;inset:0;border-radius:inherit;border:1px solid rgb(0 0 0 / .2);background:linear-gradient(to bottom,rgb(255 255 255 / .16),rgb(255 255 255 / 0) 45%,rgb(0 0 0 / .2)) no-repeat;box-shadow:inset 0 1px 0 rgb(255 255 255 / .22)}
.pz__key::before{content:"";position:absolute;inset:0;background:var(--card-ink);opacity:0;transition:opacity .15s ease-out}
@media (hover:hover){.pz[data-phase=idle] .pz__hold:hover .pz__key::before{opacity:.1}}
.pz[data-phase=holding] .pz__key{transform:scale(.985,.965);box-shadow:0 1px 1px rgb(0 0 0 / .3),0 1px 3px -1px rgb(0 0 0 / .3)}
.pz__fill{position:absolute;inset:0;background:var(--fill);clip-path:inset(0 calc(100% - var(--p)*100%) 0 0)}
.pz__label{position:absolute;inset:0;display:grid;place-items:center}
.pz__label>span{grid-area:1/1;display:flex;align-items:center;gap:.4rem;transition:opacity .18s ease-out,filter .18s ease-out,transform .24s cubic-bezier(.22,1,.36,1)}
.pz__label>[data-shown=false]{opacity:0;filter:blur(3px);transform:scale(.94)}
.pz[data-hint] .pz__label{animation:pz-nudge .36s cubic-bezier(.3,.7,.4,1)}
@keyframes pz-nudge{25%{transform:translateX(-4px)}60%{transform:translateX(3px)}100%{transform:none}}
.pz__label svg{width:1.0625rem;height:1.0625rem;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1}
.pz[data-phase=claimed] .pz__label svg{stroke-dashoffset:0;transition:stroke-dashoffset .36s cubic-bezier(.65,0,.35,1) .12s}
.pz__confetti{position:absolute;inset:-80px;width:calc(100% + 160px);height:calc(100% + 160px);pointer-events:none;z-index:2}

/* The number, the plate, its screws and the bits in the air */
.pz-num{position:absolute;left:0;right:0;top:4.5rem;font-size:min(3.9rem,calc(15.5rem/var(--w)));white-space:nowrap;line-height:1;font-weight:800;letter-spacing:-.035em;background:var(--number);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 5px rgb(0 0 0 / .28))}
.pz[data-tone]:where([data-tone=light],[data-tone=auto]:not(.dark *)) .pz-num{filter:drop-shadow(0 1px 0 #fff) drop-shadow(0 3px 6px rgb(15 23 42 / .16))}
.pz-emoji{color:#000;-webkit-text-fill-color:initial;letter-spacing:0}
.pz-rupee{margin-right:.07em}
.pz-at-plate{position:absolute;left:50%;top:7.5rem;width:7rem;height:2.2rem;margin-left:-3.3rem}
.pz-plate{position:absolute;inset:0;display:grid;place-items:center;border-radius:.5rem;transform:rotate(-7deg);
  background:repeating-linear-gradient(94deg,rgb(255 255 255 / .1) 0 1px,transparent 1px 3px),linear-gradient(112deg,#c6d0df 0%,#eef2f8 26%,#cdd6e4 44%,#f3f6fb 58%,#c2ccdc 78%,#a9b5c8 100%);
  box-shadow:inset 0 1px 0 #fff,inset 0 -1px 1px rgb(71 85 105 / .45),inset 0 0 0 .5px rgb(255 255 255 / .6),0 .5rem 1rem rgb(0 0 0 / .42),0 1px 2px rgb(0 0 0 / .4)}
.pz[data-tone]:where([data-tone=light],[data-tone=auto]:not(.dark *)) .pz-plate{box-shadow:inset 0 1px 0 #fff,inset 0 -1px 1px rgb(71 85 105 / .45),0 .5rem .9rem rgb(15 23 42 / .24),0 1px 2px rgb(15 23 42 / .3)}
/* Now and then a light passes over metal that is waiting */
.pz-plate::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:linear-gradient(105deg,transparent 42%,rgb(255 255 255 / .8) 50%,transparent 58%) 130% 0/300% 100% no-repeat;opacity:0}
.pz[data-phase=idle] .pz-plate::after{opacity:1;animation:pz-sheen 5.5s 1.2s ease-in-out infinite}
@keyframes pz-sheen{0%{background-position:130% 0}22%,100%{background-position:-30% 0}}
.pz-plate b{font-size:.8125rem;font-weight:800;letter-spacing:.045em;color:#64748f;text-shadow:0 1px 0 rgb(255 255 255 / .85),0 -.5px 0 rgb(30 41 59 / .3)}
.pz-screw{--q:0;position:absolute;width:5px;height:5px;border-radius:50%;background:linear-gradient(calc(40deg + var(--q)*1080deg),transparent 42%,#3a4557 42% 58%,transparent 58%),radial-gradient(circle at 35% 30%,#b6c1d1,#6c7990);box-shadow:0 .5px 0 #fff,inset 0 0 0 .5px rgb(30 41 59 / .35)}
.pz-screw--tl{left:6px;top:5px}.pz-screw--tr{right:6px;top:5px}.pz-screw--bl{left:6px;bottom:5px}.pz-screw--br{right:6px;bottom:5px}
.pz-hang{position:absolute;inset:.9rem 0 -.6rem}
.pz-hang i{position:absolute;width:6px;height:10px;margin:-5px 0 0 -3px;border-radius:2.5px;
  translate:calc(var(--x)*var(--p)*1.4rem) calc(var(--y)*var(--p)*1.1rem);rotate:calc(var(--turn) + var(--p)*70deg);animation:pz-hang 4.6s ease-in-out calc(var(--i)*-.71s) infinite alternate}
.pz-hang i[data-dot]{width:6px;height:6px;border-radius:50%}
.pz[data-phase=claimed] .pz-hang i{opacity:0;translate:calc(var(--x)*-4.5rem) calc(var(--y)*-3rem);transition:translate .5s cubic-bezier(.16,1,.3,1),opacity .4s ease-out .08s}
@keyframes pz-hang{from{transform:translateY(-2px)}to{transform:translateY(3px) rotate(9deg)}}

/* Rattle */
.pz-flip{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .72s cubic-bezier(.3,1.45,.5,1)}
.pz-flip .pz-plate{backface-visibility:hidden;-webkit-backface-visibility:hidden}
.pz-flip .pz-plate:last-child{transform:rotateX(180deg) rotate(-7deg)}
.pz[data-phase=claimed] .pz-flip{transform:perspective(420px) rotateX(180deg)}
.pz[data-kind=rattle] .pz-flip{transform:perspective(420px)}
.pz[data-kind=rattle][data-phase=claimed] .pz-flip{transform:perspective(420px) rotateX(180deg)}

/* Unscrew: everything hangs from the top left screw, and falls in front of the words */
.pz[data-kind=unscrew] .pz__stage{z-index:1}
.pz[data-kind=unscrew] .pz-plate{transform-origin:8px 8px;transition:transform .3s cubic-bezier(.22,1,.36,1)}
[data-out="1"] .pz-plate{transform:rotate(-5deg)!important}
[data-out="2"] .pz-plate{transform:rotate(-2deg)!important}
[data-out="3"] .pz-plate{transform:rotate(17deg)!important;transition:transform .6s cubic-bezier(.36,1.9,.5,.85)!important}
[data-out="4"] .pz-plate{transform:translate(1.5rem,15rem) rotate(118deg)!important;opacity:0;transition:transform .62s cubic-bezier(.5,0,.85,.55),opacity .16s linear .42s!important}
.pz-screw{scale:calc(1 + var(--q)*.35)}
.pz[data-kind=unscrew] .pz-screw{width:7px;height:7px}
.pz-screw[data-out]{animation:pz-screw .46s cubic-bezier(.3,.1,.7,1) forwards}
@keyframes pz-screw{0%{transform:none}30%{transform:translate(4px,-12px) rotate(120deg)}100%{transform:translate(14px,64px) rotate(420deg);opacity:0}}

/* Slam */
.pz[data-kind=slam] .pz-plate{transform:translateY(calc(var(--p)*-2.6rem)) rotate(calc(-7deg - var(--p)*11deg)) scale(calc(1 + var(--p)*.5));box-shadow:inset 0 1px 0 #fff,inset 0 -1px 1px rgb(71 85 105 / .45),0 calc(.5rem + var(--p)*2.4rem) calc(1rem + var(--p)*1.4rem) rgb(0 0 0 / .4)}
.pz[data-kind=slam][data-phase=claimed] .pz-plate{animation:pz-slam .46s both;transform:rotate(-7deg);box-shadow:inset 0 1px 0 #fff,inset 0 -1px 1px rgb(71 85 105 / .45),0 .3rem .6rem rgb(0 0 0 / .5)}
@keyframes pz-slam{0%{box-shadow:inset 0 1px 0 #fff,inset 0 -1px 1px rgb(71 85 105 / .45),0 2.9rem 2.4rem rgb(0 0 0 / .4);transform:translateY(-2.6rem) rotate(-18deg) scale(1.5);animation-timing-function:cubic-bezier(.7,0,1,.6)}28%{box-shadow:inset 0 1px 0 #fff,inset 0 -1px 1px rgb(71 85 105 / .45),0 .3rem .6rem rgb(0 0 0 / .5);transform:rotate(-7deg) scale(.93);animation-timing-function:cubic-bezier(.2,.8,.4,1)}58%{transform:rotate(-8.5deg) scale(1.035)}100%{transform:rotate(-7deg) scale(1)}}
.pz[data-kind=slam][data-phase=claimed] .pz__card{animation:pz-jolt .4s .12s cubic-bezier(.3,.7,.4,1)}
@keyframes pz-jolt{0%{transform:none}18%{transform:translateY(7px) rotate(.5deg)}45%{transform:translateY(-3px) rotate(-.35deg)}72%{transform:translateY(1.5px)}100%{transform:none}}
.pz[data-kind=slam][data-phase=claimed] .pz-num{animation:pz-squash .4s .12s cubic-bezier(.3,.7,.4,1);transform-origin:50% 100%}
@keyframes pz-squash{18%{transform:scale(1.07,.84)}48%{transform:scale(.98,1.05)}100%{transform:none}}
.pz-ring{position:absolute;left:50%;top:8.6rem;width:9rem;height:3rem;margin:-1.5rem 0 0 -4.5rem;border-radius:50%;border:2px solid rgb(148 220 210 / .7);opacity:0;transform:rotate(-7deg) scale(.6)}
.pz[data-phase=claimed] .pz-ring{animation:pz-ring .55s .13s cubic-bezier(.16,1,.3,1)}
@keyframes pz-ring{0%{opacity:1;transform:rotate(-7deg) scale(.7)}100%{opacity:0;transform:rotate(-7deg) scale(1.9)}}

/* Reels */
.pz-machine{position:absolute;left:1.5rem;right:1.5rem;top:2rem;height:6.75rem;padding:.4rem;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:.3rem;border-radius:1.1rem;
  background:linear-gradient(160deg,#eef2f7,#a9b4c4 45%,#dde3ec 62%,#8b97a8);box-shadow:inset 0 1px 0 #fff,inset 0 -1px 1px rgb(51 65 85 / .6),0 .75rem 1.5rem rgb(0 0 0 / .35)}
.pz-reel{position:relative;overflow:hidden;border-radius:.65rem;background:#0b1016;box-shadow:inset 0 0 0 1px rgb(0 0 0 / .6)}
.pz-reel>span{position:absolute;inset:0;top:calc(50% - 36px);display:block;will-change:transform}
.pz-reel b{display:grid;place-items:center;height:72px;font-size:min(2.9rem,calc(13rem/var(--n)));font-weight:800;letter-spacing:-.03em;color:#66727f;transition:color .2s}
.pz-reel[data-landed] b:last-child{color:#fff;text-shadow:0 0 18px rgb(45 212 191 / .75)}
.pz-reel::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgb(0 0 0 / .82),transparent 34% 66%,rgb(0 0 0 / .82));border-radius:inherit}
.pz-reel[data-landed]{animation:pz-land .3s cubic-bezier(.3,1.5,.5,1)}
@keyframes pz-land{0%{transform:translateY(3px)}100%{transform:none}}
.pz-payline{position:absolute;left:-.15rem;right:-.15rem;top:50%;height:1.5px;background:linear-gradient(90deg,#2dd4bf 0 4%,transparent 4% 96%,#2dd4bf 96%);box-shadow:none}
.pz-at-plate.pz-pop{top:7.6rem;opacity:0;transform:translateY(.6rem) scale(.8)}
.pz[data-phase=claimed] .pz-pop{opacity:1;transform:none;transition:opacity .12s,transform .5s cubic-bezier(.34,1.8,.5,1)}

/* Vault */
.pz-safe{position:absolute;left:50%;top:.7rem;width:9.8rem;height:9.8rem;margin-left:-4.9rem;perspective:700px;filter:drop-shadow(0 .75rem 1rem rgb(0 0 0 / .35))}
.pz-safe svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.pz-safe__inside{position:absolute;inset:7%;border-radius:50%;overflow:hidden;background:radial-gradient(circle at 50% 55%,#1f7f70,#0c3a36 55%,#041413);box-shadow:inset 0 .6rem 1.4rem #000}
.pz-safe__inside .pz-num{top:50%;margin-top:-.5em;font-size:min(2.7rem,calc(7.1rem/var(--w)));background-image:linear-gradient(180deg,#fff,#c7f5e6 60%,#6fd8b8);transform:scale(.7);filter:drop-shadow(0 0 14px rgb(110 231 200 / .6))!important}
.pz[data-phase=claimed] .pz-safe__inside .pz-num{transform:none;transition:transform .7s cubic-bezier(.3,1.5,.5,1) .3s}
.pz-safe__door{position:absolute;inset:0;transform-origin:11% 50%;transform-style:preserve-3d}
.pz[data-phase=claimed] .pz-safe__door{transform:rotateY(-112deg);transition:transform .95s cubic-bezier(.5,0,.2,1) .08s}
.pz-safe__door>i{position:absolute;inset:10%;border-radius:50%;background:#66727f}
.pz-safe__front,.pz-safe__back{backface-visibility:hidden;-webkit-backface-visibility:hidden;transform:translateZ(5px)}
.pz-safe .pz-safe__back{transform:rotateY(180deg) translateZ(5px)}
.pz-wheel{transform-origin:100px 100px;transform:rotate(calc(var(--p)*420deg))}
.pz-bolt{transform:translateX(calc(var(--p)*-14px))}

/* Scratch */
.pz-scratch{position:absolute;left:1.5rem;right:1.5rem;top:1.2rem;height:9.25rem;border-radius:1rem;overflow:hidden;box-shadow:0 .75rem 1.5rem rgb(0 0 0 / .28)}
.pz-scratch__under{position:absolute;inset:0;background:repeating-radial-gradient(circle at 50% 50%,rgb(255 255 255 / .05) 0 1px,transparent 1px 9px),radial-gradient(circle at 50% 50%,#1b9a83,#0b4f49 78%)}
.pz-scratch__under .pz-num{top:50%;margin-top:-.5em;font-size:min(4.75rem,calc(14.5rem/var(--w)));background-image:linear-gradient(180deg,#fff,#d7fbef 55%,#8ae4c9);filter:drop-shadow(0 2px 6px rgb(0 0 0 / .35))!important}
.pz-scratch canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:none;transition:opacity .45s ease-out,transform .6s cubic-bezier(.22,1,.36,1)}
.pz-scratch canvas:active{cursor:grabbing}
.pz[data-phase=claimed] .pz-scratch canvas{opacity:0;transform:scale(1.06);pointer-events:none}
.pz[data-kind=scratch][data-phase=claimed] .pz-num{animation:pz-squash .5s cubic-bezier(.3,.7,.4,1)}

/* Ticket: two pieces of paper sharing a zigzag */
.pz-ticket{position:absolute;left:50%;top:2.1rem;width:16.25rem;height:7.5rem;margin-left:-8.125rem;color:#0c3b33;filter:drop-shadow(0 .6rem .9rem rgb(0 0 0 / .32));transform:rotate(-3deg)}
.pz-ticket>span{position:absolute;top:0;bottom:0;background:linear-gradient(180deg,#e9fbf2,#c9f2de)}
.pz-ticket__main{left:0;width:calc(12rem + 3px);padding:.95rem 1rem 0 1.4rem;text-align:left;border-radius:.6rem 0 0 .6rem;
  clip-path:polygon(0 0,calc(100% - 6px) 0,100% 5%,calc(100% - 6px) 10%,100% 15%,calc(100% - 6px) 20%,100% 25%,calc(100% - 6px) 30%,100% 35%,calc(100% - 6px) 40%,100% 45%,calc(100% - 6px) 50%,100% 55%,calc(100% - 6px) 60%,100% 65%,calc(100% - 6px) 70%,100% 75%,calc(100% - 6px) 80%,100% 85%,calc(100% - 6px) 90%,100% 95%,calc(100% - 6px) 100%,0 100%);transition:transform .6s cubic-bezier(.3,1.5,.5,1)}
.pz-ticket__stub{left:calc(12rem - 3.75px);right:0;border-radius:0 .6rem .6rem 0;transform-origin:0 100%;cursor:grab;touch-action:none;
  clip-path:polygon(0 0,100% 0,100% 100%,0 100%,6px 95%,0 90%,6px 85%,0 80%,6px 75%,0 70%,6px 65%,0 60%,6px 55%,0 50%,6px 45%,0 40%,6px 35%,0 30%,6px 25%,0 20%,6px 15%,0 10%,6px 5%);
  transform:translateX(calc(var(--p)*6px)) rotate(calc(var(--p)*14deg))}
.pz-ticket__stub>span{position:absolute;left:50%;top:50%;width:7rem;margin:-1.1rem 0 0 -3.4rem;transform:rotate(90deg);text-align:center;pointer-events:none}
.pz-ticket small{display:block;font-size:.625rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#3b8272}
.pz-ticket__main b{display:block;margin-top:.15rem;font-size:min(3.35rem,calc(9rem/var(--w)));white-space:nowrap;line-height:1;font-weight:800;letter-spacing:-.05em}
.pz-ticket em{display:block;margin-top:.45rem;font-style:normal;font-size:.625rem;font-weight:600;letter-spacing:.02em;color:#3b8272;font-variant-numeric:tabular-nums}
.pz-ticket__stub b{font-size:1.1875rem;font-weight:800;letter-spacing:.06em}
.pz-ticket__main::after{content:"";position:absolute;left:.55rem;top:1rem;bottom:1rem;width:2px;background:repeating-linear-gradient(180deg,#0c3b33 0 2px,transparent 2px 5px);opacity:.35}
.pz[data-phase=claimed] .pz-ticket__main{transform:translateX(2.4rem) rotate(-2deg)}
.pz[data-phase=claimed] .pz-ticket__stub{pointer-events:none;opacity:0;transform:translate(-1.75rem,11rem) rotate(40deg);transition:transform .7s cubic-bezier(.4,.1,.8,.7),opacity .2s linear .45s}

/* Envelope */
.pz-env{--seal:0;--flap:0;--rise:0;position:absolute;left:50%;top:4.4rem;width:11.5rem;height:6.3rem;margin-left:-5.75rem;perspective:800px;filter:drop-shadow(0 .75rem 1rem rgb(0 0 0 / .32))}
.pz-env>*{position:absolute}
.pz-env__back{inset:0;border-radius:.65rem;background:linear-gradient(180deg,#0a5a50,#0c6b5f)}
.pz-env__note{left:.7rem;right:.7rem;top:.5rem;height:5.4rem;padding-top:.6rem;border-radius:.45rem;color:#0c3b33;background:radial-gradient(circle at 50% 46%,rgb(255 255 255 / .75),transparent 58%),repeating-linear-gradient(115deg,rgb(13 148 136 / .1) 0 1px,transparent 1px 5px),#d2f3e4;box-shadow:inset 0 0 0 4px #d2f3e4,inset 0 0 0 5px rgb(13 116 100 / .35),0 2px 6px rgb(0 0 0 / .2);transform:translateY(calc(var(--rise)*-3.55rem));z-index:1}
.pz-env__note small{display:block;font-size:.5625rem;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#3b8272}
.pz-env__note b{display:block;font-size:min(2.15rem,calc(8.4rem/var(--w)));white-space:nowrap;line-height:1.1;font-weight:800;letter-spacing:-.05em}
.pz-env__pocket{inset:0;z-index:2;border-radius:.65rem;background:linear-gradient(180deg,#15a08c,#0f8171);clip-path:polygon(0 0,50% 56%,100% 0,100% 100%,0 100%)}
.pz-env__pocket::after{content:"";position:absolute;inset:0;border-radius:0 0 .65rem .65rem;background:linear-gradient(180deg,#19ad98,#118a79);clip-path:polygon(0 100%,50% 45%,100% 100%)}
.pz-env__flap{left:0;right:0;top:0;height:4rem;z-index:3;transform-origin:50% 0;transform-style:preserve-3d;transform:rotateX(calc(var(--flap)*180deg))}
.pz-env[data-open] .pz-env__flap{z-index:0}
.pz-env__flap i{position:absolute;inset:0;border-radius:.65rem .65rem 0 0;clip-path:polygon(0 0,100% 0,54% 94%,50% 98%,46% 94%);backface-visibility:hidden;-webkit-backface-visibility:hidden;background:linear-gradient(180deg,#1cb8a1,#15a390)}
.pz-env__flap i:last-child{transform:rotateX(180deg);border-radius:0 0 .65rem .65rem;clip-path:polygon(0 100%,100% 100%,54% 6%,50% 2%,46% 6%);background:linear-gradient(0deg,#0a5a50,#0d7a6b)}
.pz-env__seal{left:50%;top:2.7rem;width:2.3rem;height:2.3rem;margin-left:-1.15rem;z-index:4}
.pz-env__seal i{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 36% 30%,#f8fafc,#c5cfdd 52%,#8794a8);box-shadow:inset 0 0 0 4px rgb(255 255 255 / .22),inset 0 0 0 5px rgb(71 85 105 / .3);opacity:calc(1.4 - var(--seal)*1.4)}
.pz-env__seal i::after{content:attr(data-mark);position:absolute;inset:0;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:1.125rem;color:#5f6e85;text-shadow:0 1px 0 #fff}
.pz-env__seal i:first-child{clip-path:polygon(0 0,58% 0,44% 32%,57% 52%,43% 74%,54% 100%,0 100%);transform:translate(calc(var(--seal)*-.7rem),calc(var(--seal)*.5rem)) rotate(calc(var(--seal)*-32deg))}
.pz-env__seal i:last-child{clip-path:polygon(58% 0,100% 0,100% 100%,54% 100%,43% 74%,57% 52%,44% 32%);transform:translate(calc(var(--seal)*.7rem),calc(var(--seal)*.6rem)) rotate(calc(var(--seal)*28deg))}
.pz[data-phase=claimed] .pz-env__note{animation:pz-note .55s cubic-bezier(.3,1.5,.5,1)}
@keyframes pz-note{0%{transform:translateY(-3.55rem)}40%{transform:translateY(-4.1rem) rotate(-1.5deg)}100%{transform:translateY(-3.55rem)}}

/* Holo */
.pz-holo{position:absolute;left:50%;top:1.3rem;width:14.5rem;height:9rem;margin-left:-7.25rem;perspective:800px}
.pz-holo__card{position:absolute;inset:0;transform-style:preserve-3d;transform:rotateX(calc(var(--my)*-11deg)) rotateY(calc(var(--mx)*15deg)) scale(calc(1 + var(--p)*.04));transition:transform .16s ease-out}
/* The turn is on a box of its own, so the lean stays quick after it */
.pz-holo__turn{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .8s cubic-bezier(.3,1.3,.5,1)}
.pz[data-phase=claimed] .pz-holo__turn{transform:rotateY(180deg)}
.pz-holo__side{position:absolute;inset:0;overflow:hidden;border-radius:1rem;padding:1rem 1.125rem;text-align:left;color:#fff;backface-visibility:hidden;-webkit-backface-visibility:hidden;background:linear-gradient(135deg,#16343a,#0e1a24 55%,#1b2440);box-shadow:inset 0 0 0 1px rgb(255 255 255 / .18),0 1rem 1.75rem -.5rem rgb(0 0 0 / .5)}
.pz-holo__side--back{transform:rotateY(180deg)}
.pz-holo__side small{position:relative;display:block;font-size:.6875rem;font-weight:600;color:rgb(255 255 255 / .75)}
.pz-holo__side b{position:absolute;left:1.05rem;bottom:1.9rem;font-size:min(3.1rem,calc(11.4rem/var(--w)));white-space:nowrap;line-height:1;font-weight:800;letter-spacing:-.05em;text-shadow:0 1px 6px rgb(0 0 0 / .35)}
.pz-holo__side em{position:absolute;left:1.125rem;bottom:.9rem;font-style:normal;font-size:.6875rem;font-weight:500;color:rgb(255 255 255 / .75)}
.pz-holo__foil{position:absolute;top:0;bottom:0;left:-150%;width:400%;transform:translateX(calc(var(--mx)*6% + var(--p)*22%));opacity:calc(.62 + var(--p)*.38);mix-blend-mode:color-dodge;
  background:repeating-linear-gradient(112deg,#ff7ac8 0,#ffd76e 38px,#7dffb2 76px,#6ee7ff 114px,#a78bfa 152px,#ff7ac8 190px);filter:brightness(calc(.48 + var(--p)*.2)) saturate(1.2);
  -webkit-mask:repeating-linear-gradient(60deg,#000 0 6px,rgb(0 0 0 / .5) 6px 12px);mask:repeating-linear-gradient(60deg,#000 0 6px,rgb(0 0 0 / .5) 6px 12px)}
.pz-holo__glare{position:absolute;inset:0;background:radial-gradient(circle at calc(50% + var(--mx)*50%) calc(35% + var(--my)*50%),rgb(255 255 255 / .16),transparent 50%)}
.pz-holo__stripe{position:absolute;left:0;right:0;top:1.1rem;height:1.9rem;background:#05080c}
.pz-holo__side--back small{margin-top:2.9rem}
.pz-holo__side code{position:relative;display:block;margin-top:.35rem;padding:.4rem .6rem;border-radius:.5rem;background:#e8eef5;color:#0f172a;font-family:ui-monospace,Menlo,monospace;font-size:1rem;font-weight:700;letter-spacing:.06em}

@media (prefers-reduced-motion:reduce){
  .pz *{animation:none!important;transition-duration:.01s!important;transition-delay:0s!important}
  .pz[data-kind=unscrew] .pz-screw{scale:1;background:radial-gradient(circle at 35% 30%,#b6c1d1,#6c7990)}
  .pz[data-kind=unscrew] .pz-screw[data-out]{opacity:0}
  .pz[data-kind=unscrew] [data-out] .pz-plate{transform:rotate(-7deg)!important;transition:none!important}
  .pz-wheel{transform:none}
  .pz-plate::after{opacity:0!important}
  .pz[data-kind=slam] .pz-plate{transform:rotate(-7deg)}
}
`;

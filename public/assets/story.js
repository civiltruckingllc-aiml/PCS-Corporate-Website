// The static chapters are fully readable before JS and without a graphics context.
const story = document.querySelector('#story');
const chapters = [...story.querySelectorAll('.chapter')];
const stops = [...document.querySelectorAll('[data-chapter]')];
const toggle = document.querySelector('#motion-toggle');
const canvas = document.querySelector('#scene-root');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const wide = matchMedia('(min-width: 901px) and (pointer: fine)');
const storageKey = 'pcs-scene-motion-v2';
let optOut = false;
try { optOut = localStorage.getItem(storageKey) === 'off'; } catch {}
let moving = !reduced.matches && !optOut;
let visible = true, fallback = false, engine, generation = 0;
let panX = 0, panY = 0, frame = 0;
function sync() {
  frame = 0;
  const top = story.getBoundingClientRect().top;
  const positions = chapters.map(chapter => chapter.getBoundingClientRect().top - top);
  const scroll = -top;
  const progress = Math.min(1,Math.max(0,scroll/Math.max(1,positions[2])));
  let current = 0;
  for (let i=1;i<positions.length;i++) if(scroll + innerHeight*0.48 >= positions[i]) current=i;
  stops.forEach((a,i) => {
    if(current === i) a.setAttribute('aria-current','step');
    else a.removeAttribute('aria-current');
  });
  story.style.setProperty('--progress', String(progress));
  story.style.setProperty('--zoom', String(1 + Math.min(0.16,progress*.32)));
  story.style.setProperty('--blend', String(Math.min(1,Math.max(0,(progress-.52)*2.3))));
  engine?.update(progress,panX,panY);
}
function queue(){if (!frame) frame=requestAnimationFrame(sync)}
function release() {
  canvas.classList.remove('ready');
  const old=engine;engine=null;
  old?.destroy();
}
function stills(){
  fallback=true;
  ++generation;
  release();
}
async function refresh(){
  const ticket=++generation;
  toggle.hidden=false;
  toggle.setAttribute('aria-pressed',String(moving));
  toggle.querySelector('span').textContent=moving?'Motion on':'Motion off';
  story.classList.toggle('moving',moving);
  sync();
  if (!moving || !wide.matches || fallback) { release(); return }
  if(engine){engine.run(visible && !document.hidden); return}
  if(!visible || document.hidden || navigator.connection?.saveData) return;
  try{
    const {mount}=await import('./pcs-world.js');
    if(ticket!==generation||!moving||!visible||document.hidden) return;
    engine=mount(canvas,stills);
    sync();engine.run(true);
  }catch{stills()}
}
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry])=>{
    visible = entry.isIntersecting;
    engine?.run(visible && !document.hidden);
    if(visible && !engine && moving && !fallback) refresh();
  }).observe(story);
}
canvas.addEventListener('webglcontextlost',()=>{if(engine)stills()});
document.addEventListener('visibilitychange',()=>{
  if(engine) engine.run(visible && !document.hidden);
  else if(!document.hidden && visible && moving && !fallback) refresh();
});
toggle.addEventListener('click',()=>{
  moving=!moving;optOut=!moving;
  try{localStorage.setItem(storageKey,moving?'on':'off')}catch{}
  refresh();
});
reduced.addEventListener('change',()=>{moving=!optOut && !reduced.matches;refresh()});
wide.addEventListener('change',refresh);
addEventListener('scroll',queue,{passive:true});
addEventListener('resize',queue,{passive:true});
addEventListener('pageshow',queue);
story.addEventListener('pointermove',e=>{
  if (!moving || !engine || e.pointerType!=='mouse')return;
  panX=e.clientX/innerWidth*2-1;panY=1-e.clientY/innerHeight*2;queue();
},{passive:true});
story.addEventListener('pointerleave',()=>{panX=panY=0;queue()});
refresh();

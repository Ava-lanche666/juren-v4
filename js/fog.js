/* Condensation stays behind labels. Cache a single frosted copy for each
   visible illustration. No running frame loop when nobody is wiping it. */
const hosts='.cal-land,.next-card,.auth-visual,.material-sample,.glaze-preview';
const reduce=()=>matchMedia('(prefers-reduced-transparency:reduce),(prefers-contrast:more)').matches;
let source,decoded;
const pending=new Map();
function picture(){
  const root=document.documentElement;
  const src=root.dataset.theme==='custom'&&root.hasAttribute('data-wall-image')
    ? root.style.getPropertyValue('--custom-wallpaper').slice(5,-2)
    : new URL('../assets/art/'+root.dataset.theme+(root.dataset.theme==='custom'?'.svg':'.webp'),import.meta.url).href;
  if(source!==src){
    source=src;
    const img=new Image();
    img.src=src;
    decoded=img.decode().then(()=>img).catch(()=>null);
  }
  return decoded;
}
function condensation(ctx,w,h,scale){
  let seed=71;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  ctx.fillStyle='rgba(214,232,239,.25)';
  ctx.fillRect(0,0,w,h);
  for(let i=0;i<w*h/(115*scale*scale);i++){
    const x=rand()*w,y=rand()*h,r=(.45+3.5*rand()**6)*scale;
    ctx.beginPath();
    ctx.ellipse(x,y,r,r*1.15,0,0,2*Math.PI);
    const grad=ctx.createLinearGradient(x,y-r,x,y+r);
    grad.addColorStop(0,'#10274460');grad.addColorStop(.54,'#c0e3ff14');grad.addColorStop(1,'#ffffffe0');
    ctx.fillStyle=grad;ctx.fill();
    ctx.beginPath();ctx.arc(x-r*.23,y-r*.43,r*.21,0,Math.PI*2);
    ctx.fillStyle='#ffffffce';ctx.fill();
  }
}
function install(host){
  const layer=document.createElement('canvas');
  layer.className='fog-film';layer.setAttribute('aria-hidden','true');
  const ctx=layer.getContext('2d');
  if(!ctx)return;
  const original=document.createElement('canvas'),base=original.getContext('2d');
  host.append(layer);
  let version=0,scale=1,restore,point=null;
  const resize=async()=>{
    const width=host.clientWidth,height=host.clientHeight;
    const ticket=++version;
    if(!width||!height)return;
    const image=await picture();
    if(!image||ticket!==version||!layer.isConnected)return;
    scale=Math.min(1.6,devicePixelRatio,Math.sqrt(420000/(width*height)));
    const w=layer.width=original.width=Math.round(width*scale);
    const h=layer.height=original.height=Math.round(height*scale);
    const size=Math.max(w/image.naturalWidth,h/image.naturalHeight);
    const iw=image.naturalWidth*size,ih=image.naturalHeight*size;
    const miniature=document.createElement('canvas');
    miniature.width=Math.max(1,Math.round(width/9));miniature.height=Math.max(1,Math.round(height/9));
    const tiny=miniature.getContext('2d');
    tiny.drawImage(image,(iw-w)*.75/size,(ih-h)*.43/size,w/size,h/size,0,0,miniature.width,miniature.height);
    base.imageSmoothingQuality='high';
    base.drawImage(miniature,0,0,w,h);
    condensation(base,w,h,scale);
    ctx.drawImage(original,0,0);
  };
  function regrow(){
    let passes=0;
    const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step=()=>{
      if(!layer.isConnected)return;
      ctx.globalAlpha=still||++passes>=17?1:.16;
      ctx.drawImage(original,0,0);ctx.globalAlpha=1;
      if(!still&&passes<17)restore=setTimeout(step,85);
    };
    step();
  }
  function wipe(event){
    if(!event.isPrimary || event.target.closest('button,input,a,select') || !layer.width)return;
    const rect=host.getBoundingClientRect(),x=(event.clientX-rect.left)*scale,y=(event.clientY-rect.top)*scale;
    const radius=scale*(event.pointerType==='touch'?39:29);
    const prev=point||[x,y];
    const n=Math.min(24,Math.max(1,Math.ceil(Math.hypot(x-prev[0],y-prev[1])/(radius*.4))));
    ctx.globalCompositeOperation='destination-out';
    for(let i=1;i<=n;i++){
      const u=prev[0]+(x-prev[0])*i/n,v=prev[1]+(y-prev[1])*i/n;
      const g=ctx.createRadialGradient(u,v,radius*.4,u,v,radius);
      g.addColorStop(0,'black');g.addColorStop(1,'transparent');
      ctx.fillStyle=g;ctx.fillRect(u-radius,v-radius,2*radius,2*radius);
    }
    ctx.globalCompositeOperation='source-over';
    point=[x,y];clearTimeout(restore);restore=setTimeout(regrow,3000);
  }
  const leave=()=>{point=null;};
  for(const type of ['pointermove','pointerdown'])host.addEventListener(type,wipe,{passive:true});
  for(const type of ['pointerleave','pointercancel','pointerup'])host.addEventListener(type,leave);
  const ro=window.ResizeObserver?new ResizeObserver(resize):null;
  ro?.observe(host);
  resize();
  pending.set(host,()=>{
    clearTimeout(restore);ro?.disconnect();layer.remove();
    for(const type of ['pointermove','pointerdown'])host.removeEventListener(type,wipe);
    for(const type of ['pointerleave','pointercancel','pointerup'])host.removeEventListener(type,leave);
  });
}
export function syncFog(){
  for(const [host,dispose] of pending){
    if(!host.isConnected||!host.querySelector('.fog-film')||!active()){
      dispose();pending.delete(host);
    }
  }
  if(!active()){source=decoded=null;return;}
  for(const host of document.querySelectorAll(hosts))if(!pending.has(host))install(host);
}
function active(){
  const root=document.documentElement;
  return root.dataset.fog==='true'&&root.dataset.contrast!=='true'&&!reduce();
}
export function initFog(){
  const reset=()=>{
    pending.forEach(dispose);pending.clear();syncFog();
  };
  const watcher=new MutationObserver(reset);
  watcher.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-wall-image']});
  document.addEventListener('juren:fog-change',syncFog);
  matchMedia('(prefers-reduced-transparency:reduce),(prefers-contrast:more)').addEventListener?.('change',reset);
  syncFog();
}

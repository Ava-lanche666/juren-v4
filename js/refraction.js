/* A stationary beveled glass surface. Only the decorative landscape is sampled,
   never the page, form values or text. Work is bounded to one edge of a card. */
const cuts = {
  star:     {pitch:60},
  hairline: {pitch:39, bevel:2.2, bend:1.8, skew:.13},
  ice:      {pitch:69, bevel:5.6, bend:4.8, skew:.04},
  crystal:  {pitch:53, bevel:4.2, bend:3.8, skew:.48}
};
const targets='.cal-land,.auth-visual,.next-card,.material-sample,.glaze-preview,.metric-card';
let observer, timer, cycle=0, picture, lastSource;
const clamp=(n,max)=>Math.max(0,Math.min(max,n));

/* Sweep a narrow wedge along a segment, giving opposing faces opposite
   displacements. Junctions take the strongest normal, avoiding white blobs. */
function cutSegment(map,w,h,a,b,scale,weight){
  const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
  if(len<1)return;
  const nx=-dy/len,ny=dx/len,r=(1.6+weight*2.8)*scale;
  const top=Math.max(0,Math.floor(Math.min(a.y,b.y)-r)), bottom=Math.min(h,Math.ceil(Math.max(a.y,b.y)+r));
  const left=Math.max(0,Math.floor(Math.min(a.x,b.x)-r)), right=Math.min(w,Math.ceil(Math.max(a.x,b.x)+r));
  for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
    const u=x-a.x,v=y-a.y,t=clamp((u*dx+v*dy)/(len*len),1);
    const dd=(u-t*dx)**2+(v-t*dy)**2;
    if(dd>=r*r)continue;
    const d=Math.sqrt(dd),side=u*nx+v*ny>0?1:-1;
    const f=weight*(1-d/r)**2,o=(y*w+x)*4;
    if(map[o+3]>f)continue;
    const shift=side*scale*5*f;
    map[o]=shift*nx;map[o+1]=shift*ny;
    map[o+2]=side*(nx*.55+ny*.835)*.69*f+.22*weight*Math.max(0,1-d/scale);
    map[o+3]=f;
  }
}
function star(map,w,h,scale,density,rnd){
  const origin={x:.84*w,y:Math.min(.23*h,.36*w)};
  const count=Math.round(7+density*.04);
  const step=Math.PI*2/count;
  const rings=[.06,.15,.31,.56,.92,1.65].map(v=>v*Math.min(w,h)*100/density);
  const spokes=[];
  for(let i=0;i<count;i++){
    const angle=(i+.48*rnd())*step;
    const points=[origin];
    for(const radius of rings){
      const r=radius*(.8+.4*rnd()),t=angle+(rnd()-.5)*step*.31;
      const p={x:origin.x+Math.cos(t)*r,y:origin.y+Math.sin(t)*r};
      cutSegment(map,w,h,points.at(-1),p,scale,.6+.4*rnd());
      points.push(p);
      if(r>.18*w && rnd()<.48){
        const fork=t+.18+rnd()*.38;
        cutSegment(map,w,h,p,{x:p.x+r*.62*Math.cos(fork),y:p.y+r*.62*Math.sin(fork)},scale,.46);
      }
    }
    spokes.push(points);
  }
  for(let i=0;i<count;i++)for(let j=1;j<=5;j++){
    if(rnd()>.93-j*.105)continue;
    const a=spokes[i][j],b=spokes[(i+1)%count][j];
    const mid={x:(a.x+b.x)*.5+(a.y-b.y)*.13,y:(a.y+b.y)*.5+(b.x-a.x)*.13};
    cutSegment(map,w,h,a,mid,scale,.6);
    cutSegment(map,w,h,mid,b,scale,.6);
  }
}

/* Deterministic jittered Voronoi cells. The two nearest sites determine the
   distance and the optical normal on each side of the nearest bevel. */
export function bevels(width,height,mode,density,scale){
  const cut=cuts[mode], pitch=cut.pitch * scale * 100/density;
  let seed=1977;
  const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const map=new Float32Array(width*height*4);
  if(mode==='star'){
    star(map,width,height,scale,density,rnd);
    return map;
  }
  const cols=Math.ceil((width*1.32+height*cut.skew)/pitch)+6;
  const rows=Math.ceil(height/pitch)+5;
  const sites=Array.from({length:rows*cols},(_,i)=>({
    x:(i%cols-2+.085+.83*rnd())*pitch,y:(Math.floor(i/cols)-2+.085+.83*rnd())*pitch,
    dx:rnd()-.5,dy:rnd()-.5
  }));
  for(let y=0,o=0;y<height;y++){
    const row=Math.floor(y/pitch)+2;
    const wave=mode==='hairline'?pitch*(.065*Math.sin(y/pitch*3.7)+.011*Math.sin(y/pitch*17)+.09):0;
    for(let x=0;x<width;x++,o+=4){
      const u=x*(.74+.49*x/width)+y*cut.skew+wave;
      const cell=row*cols+Math.floor(u/pitch)+2;
      let a,b,d1=Infinity,d2=Infinity;
      for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
        const s=sites[cell+j*cols+k],dx=s.x-u,dy=s.y-y,d=dx*dx+dy*dy;
        if(d<d1){b=a;d2=d1;a=s;d1=d;}
        else if(d<d2){b=s;d2=d;}
      }
      const vx=b.x-a.x,vy=b.y-a.y+vx*cut.skew,len=Math.sqrt(vx*vx+vy*vy);
      const d=(d2-d1)/(2*len*scale), nx=vx/len,ny=vy/len;
      const ridge=Math.max(0,1-d/cut.bevel);
      const slope=ridge*ridge*(mode==='hairline'?.77:1);
      const light=nx*.54+ny*.84;
      map[o]=(nx*slope+a.dx*.24)*cut.bend*scale;
      map[o+1]=(ny*slope+a.dy*.24)*cut.bend*scale;
      map[o+2]=light*(.26*slope+.45*Math.max(0,1-d/.95))+.16*Math.max(0,1-d/.5);
      map[o+3]=slope;
    }
  }
  if(mode==='crystal'){
    // Short secondary cleavage planes divide a few large facets.
    for(let i=0;i<Math.ceil(height/pitch)*2;i++){
      const x=width*(.36+.64*rnd()),y=height*rnd();
      const a={x,y},b={x:x-pitch*(.28+rnd()),y:y+pitch*(.3+rnd())};
      cutSegment(map,width,height,a,b,scale,.72);
      cutSegment(map,width,height,a,{x:b.x+.22*pitch,y:b.y},scale,.47);
    }
  }
  return map;
}
async function scene(){
  const root=document.documentElement;
  const theme=root.dataset.theme;
  const url=theme==='custom' && root.hasAttribute('data-wall-image')
    ? root.style.getPropertyValue('--custom-wallpaper').slice(5,-2)
    : new URL('../assets/art/'+theme+(theme==='custom'?'.svg':'.webp'),import.meta.url).href;
  if(lastSource!==url){
    lastSource=url;
    const img=new Image();
    img.src=url;
    picture=img.decode().then(()=>img).catch(()=>null);
  }
  return picture;
}
function paint(host,img,mode,density,mini=false){
  const W=host.clientWidth,H=host.clientHeight;
  if(!W||!H)return;
  const hero=host.matches('.auth-visual,.cal-land,.next-card');
  const width=mini?W:Math.min(340,Math.ceil(W*(hero ? .48 : .56)));
  const scale=Math.min(2,Math.max(1,devicePixelRatio),Math.sqrt(310000/(width*H)));
  const w=Math.round(width*scale),h=Math.round(H*scale);
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx)return;
  const illustrated=host.matches('.cal-land,.next-card,.auth-visual,.material-sample,.glaze-preview');
  const useImage=illustrated && img && img.naturalWidth;
  let source;
  if(useImage){
    const ratio=Math.max(W/img.naturalWidth,H/img.naturalHeight);
    const iw=img.naturalWidth*ratio,ih=img.naturalHeight*ratio;
    ctx.drawImage(img,((W-iw)*.75-W+width)*scale,(H-ih)*.43*scale,iw*scale,ih*scale);
    source=ctx.getImageData(0,0,w,h).data;
  }
  const result=ctx.createImageData(w,h),pixels=result.data;
  const map=bevels(w,h,mode,mini ? 245 : hero ? density*.78 : density,scale);
  for(let y=0,o=0;y<h;y++)for(let x=0;x<w;x++,o+=4){
    const light=map[o+2],slope=map[o+3];
    const edge=clamp((x/w-.04)*1.45,1);
    // Fade along a curved perimeter so a single corner catches the light.
    const distance=Math.hypot((w-x)/w, y/Math.min(h,w*1.55));
    const arc=clamp((1.06-distance)*1.46,1);
    const fade=mini ? 1 : hero ? arc*arc*(3-2*arc) : edge*edge*(3-2*edge);
    if(!source){
      pixels[o]=pixels[o+1]=pixels[o+2]=light>0?255:22;
      pixels[o+3]=Math.abs(light)*360*fade;
      continue;
    }
    const sx=clamp(Math.round(x+map[o]),w-1),sy=clamp(Math.round(y+map[o+1]),h-1);
    const offset=(sy*w+sx)*4;
    const split=slope>.38 && sx>0 && sx<w-1 ? 4 : 0;
    for(let c=0;c<3;c++){
      const sample=source[offset+c+(c-1)*split];
      pixels[o+c]=sample+light*(light>0?300-sample*.6:sample*.95);
    }
    pixels[o+3]=255*fade*(hero ? Math.min(.82,slope*2.2) : .18+.82*Math.min(1,slope*3.4));
  }
  ctx.putImageData(result,0,0);
  let layer=host.querySelector(':scope > .optical-edge');
  if(!layer){
    layer=document.createElement('span');
    layer.className='optical-edge';layer.setAttribute('aria-hidden','true');
    host.append(layer);
  }
  layer.style.width=width+'px';
  layer.replaceChildren(canvas);
}
export function syncGlass(){
  const seq=++cycle;
  clearTimeout(timer);
  observer?.disconnect();
  const root=document.documentElement,mode=root.dataset.glassFracture;
  const hosts=[...document.querySelectorAll(targets)];
  renderSamples();
  if(!Object.hasOwn(cuts,mode) || matchMedia('(prefers-contrast:more), (prefers-reduced-transparency:reduce)').matches){
    document.querySelectorAll('.optical-edge:not(.fracture-sample > .optical-edge)').forEach(el=>el.remove());
    picture=lastSource=null;
    return;
  }
  const density=Number(root.dataset.grain)||100;
  const sizes=new WeakMap();
  function draw(host){
    const size=host.clientWidth+'x'+host.clientHeight;
    if(!host.clientWidth||sizes.get(host)===size)return;
    sizes.set(host,size);
    scene().then(img=>{
      if(seq===cycle && host.isConnected && sizes.get(host)===size)paint(host,img,mode,density);
    }).catch(()=>{ /* decorative layer only */ });
  }
  timer=setTimeout(()=>{
    if('ResizeObserver' in window){
      observer=new ResizeObserver(entries=>entries.forEach(e=>draw(e.target)));
      hosts.forEach(el=>observer.observe(el));
    }else hosts.forEach(draw);
  },85);
}
function renderSamples(){
  const samples=document.querySelectorAll('.fracture-sample');
  samples.forEach(el=>{
    const style=el.closest('button').dataset.fractureChoice;
    if(style!=='off'&&el.clientWidth && !el.querySelector('canvas'))paint(el,null,style,100,true);
  });
}
export function initGlass(){
  document.addEventListener('juren:show-samples',renderSamples);
  new MutationObserver(syncGlass).observe(document.documentElement,{attributes:true,
    attributeFilter:['data-theme','data-glass-fracture','data-grain','data-wall-image']});
  matchMedia('(prefers-contrast:more), (prefers-reduced-transparency:reduce)').addEventListener?.('change',syncGlass);
  syncGlass();
}

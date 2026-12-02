export function wallpaperColors(pixels) {
  const buckets = Array.from({length:24},()=>({count:0,hue:0,saturation:0}));
  let brightness=0, count=0;
  for (let i=0;i+3<pixels.length;i+=4) {
    if (pixels[i+3]<128) continue;
    const [r,g,b] = [pixels[i]/255,pixels[i+1]/255,pixels[i+2]/255];
    brightness+=.2126*r+.7152*g+.0722*b;
    count++;
    const max=Math.max(r,g,b), min=Math.min(r,g,b), range=max-min, light=(max+min)/2;
    if (light<.08 || light>.94 || range<.075) continue;
    const hue=((max===r ? (g-b)/range : max===g ? (b-r)/range+2 : (r-g)/range+4)*60+360)%360;
    const saturation=range/(1-Math.abs(2*light-1));
    const weight=.35+.65*saturation;
    const item=buckets[Math.floor(hue/15)];
    item.count+=weight;
    item.hue+=hue*weight;
    item.saturation+=saturation*weight;
  }
  const dominant=buckets.reduce((a,b)=>a.count>=b.count?a:b);
  const neutral=dominant.count<Math.max(1,count*.025);
  return {
    hue:neutral ? 215 : Math.round(dominant.hue/dominant.count),
    saturation:neutral ? 9 : Math.round(20+dominant.saturation/dominant.count*36),
    light:count ? Math.round(brightness/count*100) : 60,
  };
}

export async function colorsFromWallpaper(src) {
  const image=new Image();
  image.src=src;
  await image.decode();
  const scale=64/Math.max(image.naturalWidth,image.naturalHeight);
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
  canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  return wallpaperColors(ctx.getImageData(0,0,canvas.width,canvas.height).data);
}

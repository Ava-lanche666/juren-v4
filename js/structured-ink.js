// Stroke templates for short arithmetic and digits inside a radical or exponent.
// Ambiguous glyphs fall back to the calculator's regular recognition path.
const digitPaths = [
  [[.55,0],[.16,.16],[0,.52],[.12,.85],[.46,1],[.85,.83],[1,.49],[.88,.15],[.55,0]],
  [[0,.18],[.66,0],[.7,.5],[.72,1]],
  [[0,.17],[.35,0],[.77,.09],[.94,.34],[.73,.59],[.05,.96],[1,1]],
  [[0,.12],[.65,0],[.95,.21],[.65,.45],[.36,.49],[.81,.57],[1,.81],[.77,1],[.06,.93]],
  null,
  [[1,0],[.15,.02],[.07,.45],[.65,.39],[1,.53],[.94,.81],[.59,1],[0,.85]],
  [[.78,0],[.29,.18],[.03,.57],[.13,.89],[.5,1],[.88,.88],[1,.62],[.7,.46],[.29,.5],[.03,.57]],
  [[0,0],[1,0],[.72,.35],[.4,.7],[.28,1]],
  [[.56,0],[.2,.08],[.13,.29],[.43,.49],[.9,.7],[1,.87],[.7,1],[.24,.97],[0,.76],[.23,.57],[.72,.29],[.89,.11],[.56,0]],
  [[.88,.52],[.47,.56],[.12,.38],[.16,.13],[.49,0],[.85,.12],[1,.37],[.81,.72],[.45,1]],
];
function bounds(strokes) {
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const stroke of strokes) for (const [x,y] of stroke) {
    left = Math.min(left,x); right = Math.max(right,x);
    top = Math.min(top,y); bottom = Math.max(bottom,y);
  }
  return { left,top,right,bottom,width:right-left,height:bottom-top };
}
function sample(path) {
  const b = bounds([path]);
  const p = path.map(([x,y]) => [(x-b.left)/Math.max(b.width,.001),(y-b.top)/Math.max(b.height,.001)]);
  const lengths = [0];
  for (let i=1;i<p.length;i++) lengths.push(lengths.at(-1)+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
  return Array.from({length:24},(_,i) => {
    const d = i * lengths.at(-1)/23;
    const j = Math.max(1,lengths.findIndex(x => x >= d));
    const t = (d-lengths[j-1])/(lengths[j]-lengths[j-1] || 1);
    return [p[j-1][0]+(p[j][0]-p[j-1][0])*t,p[j-1][1]+(p[j][1]-p[j-1][1])*t];
  });
}
const templates = digitPaths.map((path,value) => path && ({value,points:sample(path)})).filter(Boolean);
templates.push(
  {value:2,points:sample([[.25,0],[.5,.17],[.65,.36],[.54,.53],[.2,.69],[0,.84],[1,1]])},
  {value:2,points:sample([[0,.06],[.52,0],[.71,.08],[.78,.29],[.74,.48],[.49,.71],[.2,.94],[.58,.98],[1,.99]])},
  {value:3,points:sample([[.32,0],[.62,.05],[.82,.13],[.8,.22],[.52,.36],[0,.45],[.67,.41],[.9,.45],[1,.6],[.96,.73],[.7,.88],[.37,1],[.2,1],[.19,.92]])},
);
function digit(strokes) {
  const b = bounds(strokes);
  if (strokes.length === 3) {
    const signs = strokes.map(stroke => bounds([stroke])).sort((a,c) => a.top-c.top);
    const [top,bar,bottom] = signs;
    if (bar.width > Math.max(12,bar.height*3) && top.bottom < bar.top && bottom.top > bar.bottom &&
        [top,bottom].every(dot => Math.max(dot.width,dot.height) < bar.width*.33 && dot.left >= bar.left && dot.right <= bar.right)) return '/';
  }
  if (strokes.length === 2) {
    const [a,c] = strokes.map(stroke => bounds([stroke]));
    const horizontal = a.width > a.height*2 ? a : c;
    const vertical = horizontal === a ? c : a;
    if ([a,c].every(bar => bar.width > Math.max(12,bar.height*4)) &&
        Math.min(a.right,c.right)-Math.max(a.left,c.left) > Math.min(a.width,c.width)*.65 &&
        Math.abs((a.top+a.bottom)-(c.top+c.bottom))/2 > Math.max(a.height,c.height)+2 && b.height < b.width*.8) return '=';
    if (horizontal.width > horizontal.height*2 && vertical.height > vertical.width*2 &&
        horizontal.left < vertical.right && horizontal.right > vertical.left &&
        vertical.top < horizontal.bottom && vertical.bottom > horizontal.top) return '+';
    const diagonal = strokes.map(stroke => {
      const [ax,ay] = stroke[0], [bx,by] = stroke.at(-1);
      const slope = (by-ay)/(bx-ax);
      return Math.abs(slope) > .35 && Math.abs(slope) < 3 ? Math.sign(slope) : 0;
    });
    if (diagonal[0] * diagonal[1] === -1 && a.top < c.bottom && a.bottom > c.top) return '*';
    if (vertical.height > vertical.width*2 && horizontal.height > horizontal.width*.45 &&
        horizontal.left < vertical.left && horizontal.right >= vertical.left && horizontal.top <= vertical.top) return '4';
    return null;
  }
  if (strokes.length !== 1 || strokes[0].length < 2) return null;
  if (b.width >= 12 && b.width > b.height*3.5) return '-';
  if (b.height < 4) return null;
  const [[ax,ay],[bx,by]] = [strokes[0][0],strokes[0].at(-1)];
  if (b.width > 10 && Math.abs(bx-ax) > b.width*.8 && Math.abs(by-ay) > b.height*.8 &&
      b.height > b.width*.55 && b.height < b.width*2.5) {
    const start = strokes[0][0], end = strokes[0].at(-1);
    const length = Math.hypot(end[0]-start[0],end[1]-start[1]);
    const drift = Math.max(...strokes[0].map(([x,y]) => Math.abs((end[0]-start[0])*(y-start[1])-(end[1]-start[1])*(x-start[0]))/length));
    if (drift < length*.08 && (bx-ax)*(by-ay) < 0) return '/';
  }
  if (b.width < b.height*.25) return '1';
  const stroke = sample(strokes[0]);
  const distances = new Map();
  for (const { value,points } of templates) {
    const distance = points.reduce((total,[x,y],i) => total + Math.hypot(x-stroke[i][0],y-stroke[i][1]),0)/points.length;
    distances.set(value,Math.min(distance,distances.get(value) ?? Infinity));
  }
  const ranked = [...distances].sort((a,c) => a[1]-c[1]);
  return ranked[0][1] < .24 && ranked[1][1]-ranked[0][1] > .025 ? String(ranked[0][0]) : null;
}
function readRow(strokes) {
  if (!strokes.length) return null;
  const ordered = strokes.map(stroke => ({stroke,...bounds([stroke])})).sort((a,b) => a.left-b.left);
  const groups = [];
  for (const item of ordered) {
    const last = groups.at(-1);
    const overlap = last ? last.right - item.left : 0;
    if (last && overlap > Math.max(1,Math.min(item.width,last.right-last.left)*.34)) {
      last.strokes.push(item.stroke); last.right=Math.max(last.right,item.right);
    } else groups.push({left:item.left,right:item.right,strokes:[item.stroke]});
  }
  const glyphs = groups.map(g => digit(g.strokes));
  return glyphs.includes(null) ? null : glyphs.join('');
}

export function recognizeStructuredInk(strokes) {
  for (const radical of strokes) {
    const shape = bounds([radical]);
    if (radical.length < 4 || shape.width < 35 || shape.height < 30) continue;
    const low = radical.findIndex(([x,y]) => x < shape.left+shape.width*.42 && y >= shape.bottom-shape.height*.12);
    const roof = radical.findIndex(([x,y], i) => i > low && x < shape.left+shape.width*.56 && y <= shape.top+shape.height*.17);
    if (low < 0 || roof < 0 || radical[0][1] > shape.bottom-shape.height*.14 ||
        radical.at(-1)[0] < shape.right-shape.width*.10 || radical.at(-1)[1] > shape.top+shape.height*.25) continue;
    const split = radical[roof][0];
    const inside = [], raised = [], wrappers = [];
    for (const stroke of strokes) {
      if (stroke === radical) continue;
      const b = bounds([stroke]);
      if (b.left >= split-shape.width*.12 && b.right <= shape.right+shape.width*.06 && b.top > shape.top+shape.height*.12) inside.push(stroke);
      else if (b.left >= shape.right && b.bottom < shape.top+shape.height*.36) raised.push(stroke);
      else wrappers.push(b);
    }
    // Only consume a bare radical or the recognizable pair of outer parentheses.
    if (wrappers.length && !(wrappers.length === 2 && wrappers.some(b => b.right <= split) &&
        wrappers.some(b => b.left >= shape.right-shape.width*.06) && wrappers.every(b => b.height > shape.height*.55))) continue;
    const base = readRow(inside);
    if (!base || !/^\d+(?:\+\d+)*$/.test(base)) continue;
    const exponent = readRow(raised);
    if (raised.length && !/^\d+$/.test(exponent ?? '')) continue;
    return exponent ? `(sqrt(${base}))^${exponent}` : `sqrt(${base})`;
  }
  const row = readRow(strokes);
  return row && /^-?\d+(?:[+*/-]-?\d+)*(?:=-?\d+(?:[+*/-]-?\d+)*)?$/.test(row) ? row : null;
}

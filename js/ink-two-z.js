const digitTwo = [
  [[0,.19],[.23,.04],[.49,0],[.78,.10],[.93,.27],[.77,.47],[.49,.65],[.05,.98],[.53,.91],[1,.91]],
  [[.20,.25],[0,.14],[.14,.05],[.50,0],[.87,0],[.86,.26],[.68,.52],[.40,.76],[0,1],[.57,.88],[1,.85]],
  [[0,.06],[.35,0],[.65,.05],[.80,.19],[.76,.40],[.50,.62],[.19,.82],[0,.98],[1,1]],
];
const letterZ = [
  [[0,0],[1,0],[0,1],[1,1]],
  [[0,.12],[.98,0],[.85,.22],[.10,.85],[0,1],[1,.90]],
  [[0,.08],[.49,.06],[1,0],[.53,.53],[.05,.96],[.55,.92],[.99,1]],
];

function box(stroke) {
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const [x,y] of stroke) {
    left = Math.min(left,x); right = Math.max(right,x);
    top = Math.min(top,y); bottom = Math.max(bottom,y);
  }
  return {left,right,top,bottom};
}

function resample(path) {
  const lengths = [0];
  for (let i = 1; i < path.length; i++) lengths.push(lengths.at(-1) + Math.hypot(path[i][0]-path[i-1][0], path[i][1]-path[i-1][1]));
  let j = 1;
  return Array.from({length:24}, (_, i) => {
    const distance = lengths.at(-1) * i / 23;
    while (j < path.length - 1 && lengths[j] < distance) j++;
    const fraction = (distance-lengths[j-1])/(lengths[j]-lengths[j-1] || 1);
    return path[j-1].map((value, axis) => value + (path[j][axis] - value) * fraction);
  });
}

const models = [digitTwo, letterZ].map(templates => templates.map(resample));

function classify(stroke) {
  if (stroke.length < 4) return null;
  const {left,right,top,bottom} = box(stroke);
  const width = right-left, height = bottom-top;
  if (width < 4 || height < 5 || width/height < .2 || width/height > 3) return null;
  const path = stroke.map(([x,y]) => [(x-left)/width, (y-top)/height]);
  const points = resample(path[0][1] > path.at(-1)[1] ? path.reverse() : path);
  const [two,z] = models.map(templates => Math.min(...templates.map(template =>
    template.reduce((sum,[x,y], i) => sum+Math.hypot(x-points[i][0],y-points[i][1]),0)/points.length)));
  if (Math.min(two,z) > .15 || Math.abs(two-z) < .045) return null;
  return two < z ? '2' : 'z';
}

function glyphGroups(strokes) {
  const groups = [];
  for (const item of strokes.map(stroke => ({...box(stroke),stroke})).sort((a,b) => a.left-b.left)) {
    const previous = groups.at(-1);
    if (previous && previous.right-item.left > Math.max(1, Math.min(previous.right-previous.left,item.right-item.left)*.34)) {
      previous.right = Math.max(previous.right,item.right);
      previous.strokes.push(item.stroke);
    } else groups.push({left:item.left,right:item.right,strokes:[item.stroke]});
  }
  return groups;
}

// Only align simple rows where each horizontal group has one identifiable token.
// Fractions, roots and unclear overlapping layouts keep the model's original order.
export function refineTwoAndZ(options, strokes) {
  const best = options[0];
  if (!best || !/[2z]/i.test(best) || !/^[\da-z\s^{}()+*\-−=.,/]+$/i.test(best)) return options;
  const tokens = value => [...value.matchAll(/[\da-z()+*\-−=.,/]/gi)];
  const reference = tokens(best);
  const groups = glyphGroups(strokes.filter(stroke => stroke.length));
  if (groups.length !== reference.length) return options;
  const ambiguous = reference.flatMap(([value],i) => /[2z]/i.test(value) && groups[i].strokes.length === 1 ? [i] : []);
  const shapes = new Map(ambiguous.map(i => [i,classify(groups[i].strokes[0])]).filter(([,shape]) => shape));
  if (!shapes.size) return options;
  const comparable = value => value.replace(/\s/g,'').replace(/[2z]/gi,'#');
  function score(option) {
    if (comparable(option) !== comparable(best)) return -1;
    const row = tokens(option);
    return [...shapes].filter(([i,shape]) => row[i][0].toLowerCase() === shape).length;
  }
  const ranked = [...options];
  const strongest = ranked.reduce((winner,option) => score(option) > score(winner) ? option : winner,best);
  if (strongest !== best) ranked.splice(0,0,ranked.splice(ranked.indexOf(strongest),1)[0]);
  // A shape-only guess stays selectable. It never overwrites the model by itself.
  const selected = tokens(ranked[0]);
  for (const [i,shape] of shapes) {
    const token = selected[i];
    if (token[0].toLowerCase() === shape) continue;
    const corrected = ranked[0].slice(0,token.index) + shape + ranked[0].slice(token.index+1);
    if (!ranked.some(value => value.toLowerCase() === corrected.toLowerCase())) ranked.splice(1,0,corrected);
  }
  return ranked.slice(0,5);
}

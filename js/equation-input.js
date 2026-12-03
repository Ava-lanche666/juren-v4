export function equationLines(source) {
  return source.replaceAll('＝', '=').replaceAll('；', ';')
    .replace(/\\(?:begin|end)\{(?:aligned\*?|align\*?|array|cases|gathered|matrix|pmatrix|bmatrix)\}(?:\{[lcr|]+\})?/g, '')
    .replace(/\\(?:left|right)\s*(?:\\[{}]|\.)/g, '')
    .replace(/\\\\(?:\[[^\]]*\])?|;/g, '\n').replace(/[&$]/g, '')
    .split(/\r?\n/).map(line => line.trim()).filter(Boolean);
}

export function hasEquation(source) {
  const lines = equationLines(source);
  return lines.some(line => /=\s*\S/.test(line) || (line.endsWith('=') && (lines.length > 1 || /\b[abcxyzt]\b|\d[abcxyzt]\b/i.test(line))));
}

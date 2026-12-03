import nerdamer from './vendor/nerdamer.mjs';

// MathWriting can return a single LaTeX environment for several handwritten rows.
import { equationLines } from './equation-input.js?v=66';

const supported = 'xyztrabcnmkuvws';
const format = value => value.text('fractions');
const zero = value => format(value) === '0';
const expand = text => nerdamer(text).expand();
const tokensOf = text => [...text.matchAll(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[a-z]+/g)];
const isVariable = name => name.length === 1 && supported.includes(name);

function afterParenthesis(text, start) {
  let depth = 1;
  for (let end = start + 1; end < text.length; end++) {
    if (text[end] === '(') depth++;
    if (text[end] === ')' && --depth === 0) return end + 1;
  }
  throw Error('请检查算式的括号是否成对。');
}

function parseSide(text, variables) {
  // Only polynomial input is accepted. Check each denominator before simplification
  // so x/x and other removable singularities do not turn into identities.
  const roots = [];
  for (const token of tokensOf(text)) {
    const [name] = token;
    if (!/^[a-z]/.test(name)) continue;
    if (name === 'pi' || name === 'e') continue;
    if (name === 'sqrt') {
      const opening = token.index + /^sqrt\s*/.exec(text.slice(token.index))[0].length;
      if (text[opening] !== '(') throw Error('请把根号下的算式放在括号内。');
      const radicand = text.slice(opening + 1, afterParenthesis(text, opening) - 1);
      if (!radicand.trim()) throw Error('请填写根号下的算式。');
      if (tokensOf(radicand).some(([word]) => isVariable(word))) throw Error('方程的根号内可以有数字或常量，请勿放入未知数。');
      roots.push(radicand);
      continue;
    }
    if (!isVariable(name)) throw Error('目前支持多项式方程，常用变量如 x、y、z。');
    variables.add(name);
  }
  for (const match of text.matchAll(/\/(?:\s*[+-])?\s*/g)) {
    const start = match.index + match[0].length;
    const end = text[start] === '(' ? afterParenthesis(text, start) : start + (/^[a-z]+/.exec(text.slice(start))?.[0].length || 1);
    if (tokensOf(text.slice(start, end)).some(([word]) => isVariable(word))) {
      throw Error('目前支持多项式方程，分母里请勿包含未知数。');
    }
  }
  if (/\^\s*\(?\s*-|[%!,\[\]]/.test(text)) throw Error('目前支持多项式方程，指数须为非负整数。');
  for (const match of text.matchAll(/\^\s*(?:\(\s*(\d+)\s*\)|(\d+)(?![\d.]))/g)) {
    if (Number(match[1] || match[2]) > 12) throw Error('方程中的指数过大。');
  }
  // Validate exponent syntax even if the calculation would cancel the term.
  const withoutPowers = text.replace(/\^\s*(?:\(\s*\d+\s*\)|\d+(?![\d.]))/g, '');
  if (withoutPowers.includes('^')) throw Error('目前支持多项式方程，指数须为非负整数。');
  for (const radicand of roots.reverse()) {
    if (nerdamer(radicand).lt('0')) throw Error('实数范围内，根号下的值须为非负实数。');
  }
  return expand(text);
}

function solveLinearSystem(equations, names) {
  const matrix = equations.map(({left,right}) => {
    const difference = expand(`(${left})-(${right})`);
    const coefficients = names.map(name => {
      if (!names.every(v => zero(nerdamer.diff(nerdamer.diff(left, name), v)) && zero(nerdamer.diff(nerdamer.diff(right, name), v)))) {
        throw Error('联立求解目前支持一次方程组。');
      }
      return nerdamer.diff(difference, name);
    });
    const atOrigin = names.reduce((value, name) => value.sub(name, '0'), difference);
    return [...coefficients, nerdamer(`-(${atOrigin})`)];
  });
  const pivotColumns = [];
  for (let col = 0; col < names.length; col++) {
    const row = pivotColumns.length;
    const pivot = matrix.findIndex((values, index) => index >= row && !zero(values[col]));
    if (pivot < 0) continue;
    [matrix[row], matrix[pivot]] = [matrix[pivot], matrix[row]];
    const scale = matrix[row][col];
    matrix[row] = matrix[row].map(value => nerdamer(`(${value})/(${scale})`));
    for (let i = 0; i < matrix.length; i++) {
      if (i === row || zero(matrix[i][col])) continue;
      const multiplier = matrix[i][col];
      matrix[i] = matrix[i].map((value, j) => expand(`(${value})-(${multiplier})*(${matrix[row][j]})`));
    }
    pivotColumns.push(col);
  }
  if (matrix.some(row => row.slice(0, -1).every(zero) && !zero(row.at(-1)))) return '方程组无解。';
  if (pivotColumns.length < names.length) return '方程组有无穷多解。';
  return pivotColumns.map((col, row) => `${names[col]} = ${format(matrix[row].at(-1))}`).join('；');
}

export function solveCalculatorEquation(source, cleanExpression) {
  const lines = equationLines(source);
  if (!lines.length || lines.length > 4 || source.length > 600) throw Error('请每行写一个完整等式，最多四行、600 字符。');
  const variables = new Set();
  const equations = lines.map(line => {
    const sides = line.split('=').map(side => side.trim());
    if (sides.length !== 2 || sides.some(side => !side)) throw Error('请在每行等号两边都填入算式。');
    const [left, right] = sides.map(side => parseSide(cleanExpression(side.toLowerCase()), variables));
    return {left, right};
  });
  const names = [...variables].sort();
  if (names.length > 4) throw Error('最多支持四个未知数。');
  if (equations.length > 1 || names.length > 1) return solveLinearSystem(equations, names);
  const [{left,right}] = equations;
  const difference = expand(`(${left})-(${right})`);
  if (!names.length) return zero(difference) ? '等式成立。' : '等式不成立。';
  const [name] = names;
  if ([left,right].some(side => !zero(nerdamer.diff(side, name, 3)))) throw Error('单个方程目前支持一元一次和一元二次。');
  if (!difference.variables().length) return zero(difference) ? '在实数范围内恒成立。' : '方程无解。';
  const c = difference.sub(name, '0');
  const b = nerdamer.diff(difference, name).sub(name, '0');
  const twiceA = nerdamer.diff(difference, name, 2).sub(name, '0');
  if (zero(twiceA)) return `${name} = ${format(nerdamer(`-(${c})/(${b})`))}`;
  // Use exact coefficients so roots in constant terms survive the quadratic formula.
  const discriminant = expand(`(${b})^2-2*(${twiceA})*(${c})`);
  if (discriminant.lt('0')) return '方程无实数解。';
  if (zero(discriminant)) return `${name} = ${format(nerdamer(`-(${b})/(${twiceA})`))}`;
  const minus = nerdamer(`(-(${b})-sqrt(${discriminant}))/(${twiceA})`);
  const plus = nerdamer(`(-(${b})+sqrt(${discriminant}))/(${twiceA})`);
  return `${name} = ${(twiceA.lt('0') ? [plus,minus] : [minus,plus]).map(format).join(' 或 ')}`;
}

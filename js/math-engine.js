import nerdamer from './vendor/nerdamer.mjs';
import { normalizeMath, calculate } from './study-tools.js?v=66';
import { solveCalculatorEquation } from './calculator-equations.js?v=66';

const variableNames = new Set(['x','y','z','t','a','b','c','n','m','k','u','v','w','s','r','i','e','pi']);
const functions = new Set(['sin','cos','tan','asin','acos','atan','sinh','cosh','tanh','sqrt','cbrt','log','log10','exp','abs','floor','ceil','factorial','nthroot','erf','matrix','vector','determinant','invert','transpose','dot','cross','sum','product','gcd','lcm']);

export function cleanExpression(source) {
  const clean = normalizeMath(source
    .replace(/\\(?:cdotp|cdot|times)/g, '*').replace(/\\(?:,|;|!|quad\b|qquad\b)/g, '')
    .replace(/\\sqrt\[(\d+)\]\{([^{}]+)\}/g, 'nthroot($2,$1)')
    .replace(/\\operatorname\{([a-zA-Z]+)\}/g, '$1')
    .replace(/\\(?:arcsin|arccos|arctan)/g, value => value.replace('\\arc','a')))
    .replace(/\barcsin\b/g,'asin').replace(/\barccos\b/g,'acos').replace(/\barctan\b/g,'atan')
    .replace(/\bln\b/g, 'log').replace(/\blg\b/g,'log10').replace(/\*\*/g,'^');
  if (!clean || clean.length > 600 || /[^a-zA-Z0-9.+\-*/^()[\],=%!\s]/.test(clean)) throw Error('算式含有暂未支持的记号。');
  for (const word of clean.match(/[a-zA-Z]+/g) || []) {
    if (!variableNames.has(word) && !functions.has(word)) throw Error('暂不支持记号 ' + word + '。');
  }
  for (const exponent of clean.matchAll(/\^\s*\(?\s*([+-]?\d{4,})/g)) {
    if (Math.abs(Number(exponent[1])) > 1000) throw Error('指数过大。');
  }
  return clean;
}

function ntext(expression) { return expression.text('fractions'); }

export function computeMath({ operation, source, variable='x', degrees=false }) {
  if (operation === 'calculator-equation') return solveCalculatorEquation(source, cleanExpression);
  if (!variableNames.has(variable) || !/^[a-z]$/.test(variable)) throw Error('请选择单个字母作为变量。');
  if (operation === 'numeric') {
    try { return String(calculate(source, degrees)); }
    catch (error) { if (degrees) throw error; }
  }
  const latexIntegral = /^\s*\\int(?:_\{([^{}]+)\}|_(\d))?\s*(?:\^\{([^{}]+)\}|\^(\d))?\s*(.+?)\s*(?:\\,)?\s*d\s*([a-z])\s*$/s.exec(source);
  if (latexIntegral && operation === 'numeric') {
    const [, a,b,c,d, expression, v] = latexIntegral;
    const f = cleanExpression(expression);
    if (a || b) return ntext(nerdamer.defint(f, cleanExpression(a || b), cleanExpression(c || d || ''),v));
    return ntext(nerdamer.integrate(f,v)) + ' + C';
  }
  if (operation === 'numeric') {
    const lines = source.split(/\n/).map(value => value.trim()).filter(Boolean);
    if (lines.length > 1) {
      if (lines.some(line => !line.includes('=')) || lines.length > 4) throw Error('联立方程需每行写一个等式，最多四行。');
      return nerdamer.solveEquations(lines.map(cleanExpression)).map(([name, value])=>name + ' = ' + value).join('；');
    }
  }
  const clean = cleanExpression(source);
  if (operation === 'solve' || clean.includes('=')) {
    if (clean.split('=').length !== 2) throw Error('请填写一个等式。');
    const answer = String(nerdamer.solveEquations(clean,variable));
    return !answer ? '未找到解。' : variable + ' = ' + answer;
  }
  if (operation === 'derivative') return ntext(nerdamer.diff(clean,variable));
  if (operation === 'integral') {
    const result = ntext(nerdamer.integrate(clean,variable));
    return /integrate\(/.test(result) ? '暂未找到可表示的原函数。' : result + ' + C';
  }
  if (operation === 'factor') return ntext(nerdamer.factor(clean));
  if (operation === 'expand') return ntext(nerdamer.expand(clean));
  return ntext(nerdamer(clean));
}

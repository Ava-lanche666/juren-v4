import { computeMath } from './math-engine.js?v=61';

self.onmessage = ({data}) => {
  try { self.postMessage({result:computeMath(data)}); }
  catch (error) { self.postMessage({error:error.message}); }
};

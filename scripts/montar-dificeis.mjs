// Gera content/questoes/ineditas-dificeis.json a partir de scripts/dificeis.txt.
// Linha: ref|tópico|enunciado|certa|errada|errada|errada|errada|regra|raciocínio|pegadinha|base
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('.', import.meta.url);
const n = {};
let ruins = 0;
const questoes = readFileSync(new URL('dificeis.txt', dir), 'utf8').split('\n').filter(Boolean).map((l, i) => {
  const c = l.split('|');
  if (c.length !== 12) { ruins++; console.log(`linha ${i + 1}: ${c.length} campos · ${l.slice(0, 60)}`); }
  const [ref, topico, enunciado, certa, a, b, d, e, regra, raciocinio, pegadinha, base] = c;
  const materia = ref.split('.')[0];
  n[materia] = (n[materia] || 0) + 1;
  const alternativas = [a, b, d, e];
  const correta = (i * 2 + 1) % 5;
  alternativas.splice(correta, 0, certa);
  return { id: `dif-${materia.replace(/_/g, '-')}-${String(n[materia]).padStart(2, '0')}`, materia, editalRef: ref, topico, fonte: { tipo: 'inedita' }, enunciado, alternativas, correta, logica: { regra, raciocinio, pegadinha, ...(base ? { base } : {}) }, dificuldade: 3 };
});
if (ruins) process.exit(1);
writeFileSync(new URL('../content/questoes/ineditas-dificeis.json', dir), JSON.stringify({ arquivo: 'ineditas-dificeis', descricao: 'Inéditas difíceis, em caso concreto, no estilo da banca', questoes }, null, 1));
console.log(questoes.length, n);

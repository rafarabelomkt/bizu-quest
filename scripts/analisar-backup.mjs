// Lê o backup do app (dados.json) e mostra o que precisa de reforço.
// Uso: node scripts/analisar-backup.mjs caminho/dados.json [--dias N]
import { readFileSync, readdirSync } from 'node:fs';
const d = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const dias = process.argv.includes('--dias') ? Number(process.argv[process.argv.indexOf('--dias') + 1]) : 9999;
const raiz = new URL('../content/', import.meta.url);
const Q = new Map(readdirSync(new URL('questoes/', raiz)).filter((f) => f.endsWith('.json'))
  .flatMap((f) => JSON.parse(readFileSync(new URL('questoes/' + f, raiz), 'utf8')).questoes).map((q) => [q.id, q]));
const aulas = new Set(readdirSync(new URL('socorro/', raiz)).filter((f) => f.endsWith('.txt'))
  .flatMap((f) => readFileSync(new URL('socorro/' + f, raiz), 'utf8').split('\n')).filter((l) => l[0] === '@').map((l) => l.slice(1).split('|')[0].trim()));
const kv = Object.fromEntries(d.kv.map((x) => [x.k, x.v]));
const pct = (a, b) => (b ? Math.round((100 * a) / b) + '%' : '-');
const grupo = (l, f) => { const o = {}; for (const t of l) { const k = f(t); (o[k] ??= []).push(t); } return Object.entries(o); };
const linha = (k, l) => `  ${k}: ${pct(l.filter((t) => t.acertou).length, l.length)} de ${l.length}`;
const corte = Date.now() - dias * 86400000;
const ts = d.tentativas.filter((t) => t.at > corte);

console.log('Backup de', d.em, '·', ts.length, 'respostas');
console.log('\nSOCORROS ATIVOS');
for (const s of kv.socorros || []) { const q = Q.get(s.qid); console.log(`  ${s.qid} · ${q?.editalRef} · ${q?.topico} · aula própria: ${aulas.has('=' + s.qid) ? 'sim' : 'NÃO'}`); }
const normais = ts.filter((t) => t.tipo !== 'socorro');
for (const [nome, f] of [['POR MATÉRIA', (t) => t.materia], ['POR DIFICULDADE', (t) => t.dificuldade], ['POR TIPO', (t) => t.tipo], ['POR DIA', (t) => t.dia],
  ['POR TEMPO', (t) => (t.ms < 15000 ? 'até 15 s' : t.ms < 45000 ? '15 a 45 s' : t.ms < 90000 ? '45 a 90 s' : 'mais de 90 s')],
  ['POR MARCA', (t) => t.marca || 'sem marca'], ['VOLTOU À QUESTÃO', (t) => (t.voltou ? 'sim' : 'não')]]) {
  console.log('\n' + nome);
  for (const [k, l] of grupo(normais, f)) console.log(linha(k, l));
}
console.log('\nERROS (mais recentes primeiro)');
for (const t of normais.filter((x) => !x.acertou).sort((a, b) => b.at - a.at).slice(0, 60)) {
  const q = Q.get(t.qid);
  console.log(`  ${t.dia} ${t.qid} · ${t.editalRef} · ${q?.topico} · dif ${t.dificuldade} · ${Math.round(t.ms / 1000)} s · ${t.marca || ''} marcou "${q?.alternativas[t.escolha]?.slice(0, 70)}"`);
}

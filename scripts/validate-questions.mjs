#!/usr/bin/env node
// Valida todos os arquivos de questões do Bizu Quest.
// Uso: node scripts/validate-questions.mjs [arquivo.json ...]
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'content', 'questoes');
const MATERIAS = new Set([
  'informatica', 'portugues', 'matematica', 'contabilidade', 'direitos_humanos', 'estatistica',
  'administrativo', 'constitucional', 'penal', 'processo_penal', 'hist_geo_to', 'legislacao',
]);
const TIPOS = new Set(['oficial', 'adaptada', 'inedita']);
const words = (s) => (s || '').trim().split(/\s+/).filter(Boolean).length;

const files = process.argv.slice(2).length
  ? process.argv.slice(2)
  : readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => join(dir, f));

const ids = new Map();
let errors = 0, warnings = 0, total = 0;
const err = (f, id, m) => { errors++; console.log(`ERRO  ${f} [${id}] ${m}`); };
const warn = (f, id, m) => { warnings++; console.log(`aviso ${f} [${id}] ${m}`); };

for (const file of files) {
  const short = file.split('/').pop();
  let data;
  try { data = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { err(short, '-', `JSON inválido: ${e.message}`); continue; }
  if (!Array.isArray(data.questoes)) { err(short, '-', 'falta o array "questoes"'); continue; }
  const textos = data.textos || {};
  for (const q of data.questoes) {
    total++;
    const id = q.id || '(sem id)';
    if (!q.id || !/^[a-z0-9][a-z0-9-]*$/.test(q.id)) err(short, id, 'id ausente ou com caracteres inválidos');
    if (ids.has(q.id)) err(short, id, `id duplicado (também em ${ids.get(q.id)})`); else ids.set(q.id, short);
    if (!MATERIAS.has(q.materia)) err(short, id, `materia inválida: ${q.materia}`);
    if (!q.editalRef || !q.editalRef.startsWith(`${q.materia}.`)) err(short, id, `editalRef deve começar com "${q.materia}."`);
    if (!q.topico) err(short, id, 'falta topico');
    if (!q.fonte || !TIPOS.has(q.fonte.tipo)) err(short, id, 'fonte.tipo inválido');
    if (q.fonte && q.fonte.tipo !== 'inedita') {
      for (const k of ['banca', 'orgao', 'ano', 'cargo']) if (!q.fonte[k]) err(short, id, `fonte.${k} obrigatório para ${q.fonte.tipo}`);
      if (!['definitivo', 'preliminar'].includes(q.fonte.gabarito)) err(short, id, 'fonte.gabarito deve ser definitivo ou preliminar');
    }
    if (q.textoId && !textos[q.textoId]) err(short, id, `textoId ${q.textoId} não existe em "textos"`);
    if (!q.enunciado || q.enunciado.length < 10) err(short, id, 'enunciado ausente/curto');
    if (!Array.isArray(q.alternativas) || q.alternativas.length !== 5 || q.alternativas.some((a) => !a || !String(a).trim())) err(short, id, 'precisa de exatamente 5 alternativas não vazias');
    else if (q.alternativas.some((a) => /^\s*\(?[A-Ea-e][).]\s/.test(a))) warn(short, id, 'alternativa parece começar com a letra (remova "A) ")');
    if (!Number.isInteger(q.correta) || q.correta < 0 || q.correta > 4) err(short, id, 'correta deve ser 0–4');
    const l = q.logica || {};
    for (const k of ['regra', 'raciocinio', 'pegadinha']) if (!l[k] || !l[k].trim()) err(short, id, `logica.${k} ausente`);
    if (words(l.regra) > 32) warn(short, id, `regra longa (${words(l.regra)} palavras)`);
    if (words(l.raciocinio) > 60) warn(short, id, `raciocinio longo (${words(l.raciocinio)} palavras)`);
    if (words(l.pegadinha) > 40) warn(short, id, `pegadinha longa (${words(l.pegadinha)} palavras)`);
    if (words(l.maisDetalhes) > 150) warn(short, id, `maisDetalhes longo (${words(l.maisDetalhes)} palavras)`);
    if (![1, 2, 3].includes(q.dificuldade)) err(short, id, 'dificuldade deve ser 1, 2 ou 3');
  }
}
console.log(`\n${files.length} arquivo(s), ${total} questões, ${errors} erro(s), ${warnings} aviso(s).`);

// Perguntas do socorro (content/socorro/*.txt): @ref|título, > ponto da aula, ? pergunta | certa | errada | errada | errada | porquê
const socDir = join(root, 'content', 'socorro');
let soc = 0;
for (const f of readdirSync(socDir).filter((x) => x.endsWith('.txt'))) {
  let chave = '';
  readFileSync(join(socDir, f), 'utf8').split('\n').forEach((l, i) => {
    const onde = `linha ${i + 1}`;
    if (!l.trim()) return;
    if (l[0] === '@') { chave = l.slice(1).split('|')[0].trim(); if (chave.startsWith('=') ? !ids.has(chave.slice(1)) : !/^[a-z_]+(\.\d+)+$/.test(chave)) err(f, onde, `chave desconhecida: ${chave}`); }
    else if (l[0] === '>') { if (!chave) err(f, onde, 'ponto sem @assunto antes'); }
    else if (l[0] === '?') {
      soc++;
      const p = l.slice(1).split(' | ').map((x) => x.trim());
      if (!chave) err(f, onde, 'pergunta sem @assunto antes');
      if (p.length !== 6 || p.some((x) => !x)) err(f, onde, 'precisa de 6 campos separados por " | "');
      else if (new Set(p.slice(1, 5)).size !== 4) err(f, onde, 'alternativas repetidas');
    } else err(f, onde, 'linha precisa começar com @, > ou ?');
  });
}
console.log(`${soc} perguntas do socorro.`);
process.exit(errors ? 1 : 0);

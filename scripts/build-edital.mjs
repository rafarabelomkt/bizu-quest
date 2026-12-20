// Gera src/edital.json a partir de content/edital-pcto-conteudo.txt
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const txt = readFileSync(join(root, 'content', 'edital-pcto-conteudo.txt'), 'utf8').replace(/\r/g, '');
const MAP = [
  ['LÍNGUA PORTUGUESA', 'portugues'], ['MATEMÁTICA', 'matematica'], ['CONTABILIDADE', 'contabilidade'],
  ['DIREITOS HUMANOS', 'direitos_humanos'], ['ESTATÍSTICA', 'estatistica'], ['HISTÓRIA E GEOGRAFIA', 'hist_geo_to'],
  ['INFORMÁTICA', 'informatica'], ['LEGISLAÇÃO', 'legislacao'], ['NOÇÕES DE DIREITO ADMINISTRATIVO', 'administrativo'],
  ['NOÇÕES DE DIREITO CONSTITUCIONAL', 'constitucional'], ['NOÇÕES DE DIREITO PENAL', 'penal'],
  ['NOÇÕES DE DIREITO PROCESSUAL PENAL', 'processo_penal'],
];
const out = {};
for (const line of txt.split('\n')) {
  const m = line.match(/^([A-ZÁÉÍÓÚÂÊÔÃÕÇ ,]+):\s*(.*)$/);
  if (!m) continue;
  const head = m[1].trim();
  const hit = MAP.find(([k]) => head.startsWith(k));
  if (!hit) continue;
  const slug = hit[1];
  const items = [];
  const re = /(?:^|\s)(\d{1,2}(?:\.\d{1,2})?)\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ])/g;
  const marks = [];
  let r;
  while ((r = re.exec(m[2]))) marks.push({ num: r[1], start: r.index + r[0].length, at: r.index });
  // mantém só numeração em sequência válida (evita números soltos no texto)
  let lastTop = 0; const valid = [];
  for (const mk of marks) {
    const [a, b] = mk.num.split('.').map(Number);
    if (b === undefined ? a === lastTop + 1 : a === lastTop) { valid.push(mk); if (b === undefined) lastTop = a; }
  }
  valid.forEach((mk, i) => {
    const end = i + 1 < valid.length ? valid[i + 1].at : m[2].length;
    let titulo = m[2].slice(mk.start, end).trim().replace(/\.$/, '');
    items.push({ ref: `${slug}.${mk.num}`, num: mk.num, titulo });
  });
  out[slug] = items;
}
writeFileSync(join(root, 'src', 'edital.json'), JSON.stringify(out, null, 1));
for (const [k, v] of Object.entries(out)) console.log(k, v.length, 'itens; tópicos principais:', v.filter((x) => !x.num.includes('.')).length);

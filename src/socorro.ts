// Botão de socorro: "não sei nada disso". O assunto vira algumas perguntas didáticas (quantas o assunto pedir) misturadas nas próximas
// missões; quando elas acabam, a pergunta original volta. O texto das perguntas fica em content/socorro/*.txt.
import { kvGet, kvSet, diaLocal } from './db';
import { QUESTOES, QUESTAO, type Questao, type MateriaId } from './content';

const arquivos = import.meta.glob('../content/socorro/*.txt', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;
const MAX = 6;

function hash(s: string): number {
  let x = 2166136261;
  for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619);
  return x >>> 0;
}

/** Chave: referência do edital ("penal.4") ou "=id" quando a aula foi escrita para uma pergunta específica. */
const AULAS = new Map<string, Questao[]>();
for (const texto of Object.values(arquivos)) {
  let chave = '', titulo = '', pontos: string[] = [], n = 0;
  for (const l of texto.split('\n')) {
    if (l.startsWith('@')) {
      const [r, t] = l.slice(1).split('|');
      chave = r.trim(); titulo = (t || '').trim(); pontos = []; n = 0;
      if (!AULAS.has(chave)) AULAS.set(chave, []);
    } else if (l.startsWith('>')) pontos.push(l.slice(1).trim());
    else if (l.startsWith('?')) {
      const [enunciado, certa, e1, e2, e3, porque] = l.slice(1).split(' | ').map((x) => x.trim());
      const ref = chave.startsWith('=') ? QUESTAO.get(chave.slice(1))?.editalRef : chave;
      if (!ref || !porque) continue;
      const h = hash(chave + enunciado);
      const alternativas = [e1, e2, e3];
      const correta = h % 4;
      alternativas.splice(correta, 0, certa);
      const q: Questao = {
        id: `soc-${h.toString(36)}`, materia: ref.split('.')[0] as MateriaId, editalRef: ref, topico: titulo,
        fonte: { tipo: 'inedita' }, enunciado, alternativas, correta, dificuldade: 1,
        logica: { regra: porque, raciocinio: pontos.join('\n\n'), pegadinha: '' }, saiba: pontos[n % Math.max(1, pontos.length)],
      };
      n++;
      QUESTAO.set(q.id, q);
      AULAS.get(chave)!.push(q);
    }
  }
}

export const ehDidatica = (qid: string) => qid.startsWith('soc-');

export interface Socorro { qid: string; em: number; certas: string[]; mostradas: Record<string, number>; pronto?: string }
export const socorros = () => kvGet<Socorro[]>('socorros', []);

function comRegra(q: Questao): Questao {
  const id = 'soc-b-' + q.id;
  if (!QUESTAO.has(id)) QUESTAO.set(id, { ...q, id, dificuldade: 1, saiba: q.logica.regra });
  return QUESTAO.get(id)!;
}
// As completadas também precisam existir ao abrir o app, para o histórico achar cada resposta pelo id.
QUESTOES.forEach((q) => { if (q.dificuldade < 3) comRegra(q); });

/**
 * Trilha do assunto, sem número fixo: usa o que existir para ensinar (1, 2, 3… no máximo MAX).
 * Se há aula escrita para essa pergunta, é só ela. Senão, a aula do assunto e as questões do mesmo tópico, com a regra antes.
 */
function trilha(s: Socorro): Questao[] {
  const orig = QUESTAO.get(s.qid);
  if (!orig) return [];
  const propria = AULAS.get('=' + s.qid);
  if (propria?.length) return propria.slice(0, MAX);
  const out: Questao[] = [];
  for (let r = orig.editalRef; r.includes('.') && !out.length; r = r.slice(0, r.lastIndexOf('.'))) out.push(...(AULAS.get(r) || []));
  out.push(...QUESTOES.filter((q) => q.topico === orig.topico && q.materia === orig.materia && q.dificuldade < 3 && q.id !== s.qid).map(comRegra));
  return out.slice(0, MAX);
}
export function andamento(s: Socorro): { feitas: number; total: number } {
  const t = trilha(s);
  return { feitas: t.filter((q) => s.certas.includes(q.id)).length, total: t.length };
}

export async function pedirSocorro(qid: string): Promise<number> {
  const l = (await socorros()).filter((s) => s.qid !== qid);
  const s: Socorro = { qid, em: Date.now(), certas: [], mostradas: {} };
  l.push(s);
  await kvSet('socorros', l);
  return trilha(s).length;
}

/** O que os socorros pedem para esta missão: no máximo uma pergunta por assunto. */
export async function doSocorro(max: number, so?: MateriaId): Promise<{ q: Questao; tipo: 'socorro' | 'volta'; rotulo: string }[]> {
  const ativos = (await socorros()).filter((s) => { const q = QUESTAO.get(s.qid); return q && (!so || q.materia === so); });
  const out: { q: Questao; tipo: 'socorro' | 'volta'; rotulo: string }[] = [];
  const usadas = new Set<string>();
  const ultima = (s: Socorro) => Math.max(0, ...Object.values(s.mostradas));
  for (const s of ativos.sort((a, b) => ultima(a) - ultima(b))) {
    if (out.length >= max) break;
    const t = trilha(s);
    // Errou uma de ensino? Ela só volta depois de 12 horas, para não repetir em toda missão.
    const falta = t.filter((q) => !s.certas.includes(q.id) && !usadas.has(q.id) && Date.now() - (s.mostradas[q.id] || 0) > 12 * 3600000).sort((a, b) => (s.mostradas[a.id] || 0) - (s.mostradas[b.id] || 0));
    const q = falta[0] ?? QUESTAO.get(s.qid)!;
    if (!falta.length && t.some((x) => !s.certas.includes(x.id))) continue;
    usadas.add(q.id);
    out.push({ q, tipo: falta.length ? 'socorro' : 'volta', rotulo: falta.length ? `socorro · ${t.indexOf(q) + 1} de ${t.length}` : 'aquela do socorro' });
  }
  return out;
}

export async function registrarSocorro(qid: string, tipo: string, acertou: boolean): Promise<void> {
  const l = await socorros();
  if (!l.length) return;
  if (tipo === 'volta') {
    if (acertou) {
      const feitos = await kvGet<{ qid: string; dia: string }[]>('socorrosProntos', []);
      await kvSet('socorrosProntos', [...feitos, { qid, dia: diaLocal() }]);
      await kvSet('socorros', l.filter((s) => s.qid !== qid));
    } else await kvSet('socorros', l.map((s) => (s.qid === qid ? { ...s, certas: [] } : s)));
    return;
  }
  for (const s of l) {
    if (!trilha(s).some((q) => q.id === qid)) continue;
    s.mostradas[qid] = Date.now();
    if (acertou && !s.certas.includes(qid)) s.certas.push(qid);
  }
  await kvSet('socorros', l);
}

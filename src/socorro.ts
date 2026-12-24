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

const VAZIAS = new Set('para como quando qual quais onde mais menos pelo pela pelos pelas esta este isso essa esse seus suas dele dela entre sobre cada todo toda todos todas pode deve quem porque ser sao tem uma uns dos das com por que nao sim mesmo mesma outro outra depois antes ainda muito assinale opcao correta certo certa errado errada item itens julgue considere acerca respeito caso situacao'.split(' '));
/** Palavras que importam, sem acento e pelo começo (juros, juro → "juro"), para comparar assuntos. */
export function palavras(x: string): Set<string> {
  const limpo = x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return new Set((limpo.match(/[a-z0-9]{2,}/g) || []).filter((w) => !VAZIAS.has(w) && (w.length > 3 || /\d/.test(w) || new RegExp(`\\b${w.toUpperCase()}\\b`).test(x))).map((w) => w.slice(0, 5)));
}
const emComum = (a: Set<string>, b: Set<string>) => [...a].filter((w) => b.has(w)).length;

/** O ponto da aula que explica esta pergunta; se nenhum encaixa, a aula inteira. */
function pontoCerto(pontos: string[], alvo: string): string {
  const p = palavras(alvo);
  const notas = pontos.map((x) => emComum(palavras(x), p));
  const maior = Math.max(0, ...notas);
  return maior > 0 && notas.filter((n) => n === maior).length === 1 ? pontos[notas.indexOf(maior)] : pontos.join(' ');
}

/** Chave: referência do edital ("penal.4") ou "=id" quando a aula foi escrita para uma pergunta específica. */
const AULAS = new Map<string, Questao[]>();
for (const texto of Object.values(arquivos)) {
  let chave = '', titulo = '', pontos: string[] = [];
  for (const l of texto.split('\n')) {
    if (l.startsWith('@')) {
      const [r, t] = l.slice(1).split('|');
      chave = r.trim(); titulo = (t || '').trim(); pontos = [];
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
        logica: { regra: porque, raciocinio: pontos.join('\n\n'), pegadinha: '' }, saiba: pontoCerto(pontos, `${enunciado} ${certa} ${porque}`),
      };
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

/** Primeiro passo de toda trilha: reconhecer a regra daquele assunto, já com a explicação na tela. */
function passoRegra(q: Questao, irmas: Questao[]): void {
  const tema = palavras(q.topico);
  const erradas = irmas.filter((x) => x.topico !== q.topico && !emComum(tema, palavras(x.logica.regra + ' ' + x.topico)))
    .sort((x, y) => Math.abs(x.logica.regra.length - q.logica.regra.length) - Math.abs(y.logica.regra.length - q.logica.regra.length)).slice(0, 3).map((x) => x.logica.regra);
  if (erradas.length < 3) return;
  const correta = hash(q.id) % 4;
  erradas.splice(correta, 0, q.logica.regra);
  const r = q.logica.raciocinio; // se cita as letras, os itens ou a conta da pergunta original, sozinho não faz sentido
  const solto = /\b(letra|alternativa|opção|item|itens)\b|\b[A-E]\b ?[:(e]|(^|[.;:] )(I{1,3}|IV|V|[A-E])\b/.test(r) || (r.match(/\d+/g) || []).length > 6;
  QUESTAO.set('soc-r-' + q.id, {
    id: 'soc-r-' + q.id, materia: q.materia, editalRef: q.editalRef, topico: q.topico, fonte: { tipo: 'inedita' }, dificuldade: 1,
    enunciado: `Qual destas regras fala de “${q.topico.replace(/“/g, "‘").replace(/”/g, "’")}”?`, alternativas: erradas, correta,
    logica: { regra: q.logica.regra, raciocinio: q.logica.raciocinio, pegadinha: '' }, saiba: solto ? q.logica.regra : `${q.logica.regra} ${r}`,
  });
}
{
  const porMateria = new Map<MateriaId, Questao[]>();
  for (const q of QUESTOES) porMateria.set(q.materia, [...(porMateria.get(q.materia) || []), q]);
  for (const q of QUESTOES) passoRegra(q, porMateria.get(q.materia)!);
}

/**
 * Trilha do assunto, sem número fixo: usa só o que ensina AQUILO (1, 2, 3… no máximo MAX).
 * Se há aula escrita para essa pergunta, é só ela. Senão: a regra do assunto, as perguntas da aula do edital
 * que realmente falam dele e as questões do mesmo tópico, com a regra antes.
 */
const trilhas = new Map<string, Questao[]>();
export function trilhaDe(qid: string): Questao[] {
  const pronta = trilhas.get(qid);
  if (pronta) return pronta;
  const orig = QUESTAO.get(qid);
  if (!orig) return [];
  let out = (AULAS.get('=' + qid) || []).slice(0, MAX);
  if (!out.length) {
    const tema = palavras(orig.topico);
    const resto = palavras(`${orig.enunciado} ${orig.alternativas[orig.correta]} ${orig.logica.regra}`);
    const aula: Questao[] = [];
    for (let r = orig.editalRef; r.includes('.') && !aula.length; r = r.slice(0, r.lastIndexOf('.'))) aula.push(...(AULAS.get(r) || []));
    const nota = (q: Questao) => { const p = palavras(`${q.enunciado} ${q.alternativas[q.correta]} ${q.logica.regra}`); return emComum(tema, p) * 2 + emComum(resto, p); };
    const regra = QUESTAO.get('soc-r-' + qid);
    out = [
      ...(regra ? [regra] : []),
      ...aula.map((q) => ({ q, n: nota(q) })).filter((x) => x.n >= 2).sort((x, y) => y.n - x.n).map((x) => x.q),
      ...QUESTOES.filter((q) => q.topico === orig.topico && q.materia === orig.materia && q.dificuldade < 3 && q.id !== qid && !q.texto).map(comRegra),
    ];
    if (!out.length) out = aula;
    out = out.slice(0, MAX);
  }
  trilhas.set(qid, out);
  return out;
}
const trilha = (s: Socorro) => trilhaDe(s.qid);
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

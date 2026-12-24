// Motor do Bizu Quest: meta diária, repetição espaçada (FSRS), dificuldade adaptativa e escolha das questões.
import { fsrs, createEmptyCard, Rating, type Grade, type Card } from 'ts-fsrs';
import { db, kvGet, kvSet, diaLocal, somaDias, diffDias, diaParaData, type Marca, type Tentativa, type CartaoFsrs, type Dia } from './db';
import { QUESTOES, QUESTAO, MATERIAS, MATERIA, TOPICOS_PRINCIPAIS, topoRef, type Questao, type MateriaId } from './content';

import { doSocorro, registrarSocorro, socorros, ehDidatica } from './socorro';

export const DATA_PROVA = '2027-04-25';
export const RETA_FINAL = '2027-04-18'; // última semana: carga cai, só revisão
export const MINIMO_DIA_BOM = 10;       // 2 rondas mantêm a sequência ("dia ruim")
const TETO_ACUMULO = 40;

const scheduler = fsrs({ request_retention: 0.9, maximum_interval: 45, enable_fuzz: true, enable_short_term: false });

// ───────────────────────── Meta diária ─────────────────────────

export async function inicio(): Promise<string> {
  let ini = await kvGet<string | null>('inicio', null);
  if (!ini) { ini = diaLocal(); await kvSet('inicio', ini); }
  return ini;
}

/** Sapo na água morna: 25/dia na 1ª semana, +10 por semana, teto 65. Reta final: 30. */
export function metaBase(dia: string, ini: string): number {
  if (dia >= DATA_PROVA) return 0;
  if (dia >= RETA_FINAL) return 30;
  const semana = Math.max(0, Math.floor(diffDias(ini, dia) / 7));
  return Math.min(65, 25 + 10 * semana);
}

export async function diaDe(dia: string): Promise<Dia> {
  const r = await db.dias.get(dia);
  if (r) return r;
  return { dia, meta: metaBase(dia, await inicio()), feitas: 0, modo: 'normal', jogouPraFrente: 0 };
}

/** Fecha os dias que passaram: o que faltou vira "acumulado" (com teto, para não virar bola de neve). */
export async function virarDia(): Promise<void> {
  const hoje = diaLocal();
  const ultimo = await kvGet<string | null>('ultimoDia', null);
  if (ultimo === hoje) return;
  if (ultimo) {
    let acum = await kvGet<number>('acumulado', 0);
    for (let d = ultimo; d < hoje; d = somaDias(d, 1)) {
      const r = await diaDe(d);
      if (r.modo === 'folga') continue;
      const falta = Math.max(0, r.meta - r.feitas);
      acum = Math.min(TETO_ACUMULO, acum + falta);
    }
    await kvSet('acumulado', acum);
  }
  await kvSet('ultimoDia', hoje);
  await registrarProntidaoDoDia();
}

export interface Hoje {
  dia: string; meta: number; feitas: number; acumulado: number; alvo: number; restante: number;
  modo: Dia['modo']; jogouPraFrente: number; folgaDisponivel: boolean;
}
export async function hoje(): Promise<Hoje> {
  await virarDia();
  const dia = diaLocal();
  const r = await diaDe(dia);
  const acumulado = r.modo === 'normal' && !r.jogouPraFrente && dia < RETA_FINAL ? await kvGet<number>('acumulado', 0) : 0;
  const alvo = r.jogouPraFrente ? r.feitas : r.meta + acumulado;
  return {
    dia, meta: r.meta, feitas: r.feitas, acumulado, alvo, restante: Math.max(0, alvo - r.feitas),
    modo: r.modo, jogouPraFrente: r.jogouPraFrente, folgaDisponivel: await folgaDisponivel(dia),
  };
}

async function salvarDia(r: Dia) { await db.dias.put(r); }

export async function modoDiaRuim(): Promise<void> {
  const r = await diaDe(diaLocal());
  r.modo = 'ruim'; r.meta = MINIMO_DIA_BOM;
  await salvarDia(r);
}
export async function modoFolga(): Promise<void> {
  const r = await diaDe(diaLocal());
  r.modo = 'folga'; r.meta = 0;
  await salvarDia(r);
}
export async function voltarNormal(): Promise<void> {
  const dia = diaLocal();
  const r = await diaDe(dia);
  r.modo = 'normal'; r.meta = metaBase(dia, await inicio()); r.jogouPraFrente = 0;
  await salvarDia(r);
}
/** "Não deu hoje": o que falta passa para amanhã sem quebrar a sequência (se fez ao menos 1 ronda). */
export async function jogarPraFrente(): Promise<void> {
  const h = await hoje();
  const r = await diaDe(h.dia);
  r.jogouPraFrente = Math.max(1, h.restante);
  await salvarDia(r);
}
async function folgaDisponivel(dia: string): Promise<boolean> {
  // 1 folga planejada por semana (segunda a domingo)
  const d = diaParaData(dia);
  const seg = somaDias(dia, -((d.getDay() + 6) % 7));
  const dias = await db.dias.where('dia').between(seg, somaDias(seg, 6), true, true).toArray();
  return !dias.some((x) => x.modo === 'folga' && x.dia !== dia);
}

async function contarFeita(acum: boolean) {
  const r = await diaDe(diaLocal());
  r.feitas += 1;
  await salvarDia(r);
  if (acum && r.feitas > r.meta && r.modo === 'normal') {
    const a = await kvGet<number>('acumulado', 0);
    if (a > 0) await kvSet('acumulado', a - 1);
  }
}

export async function sequencia(): Promise<number> {
  const hojeD = diaLocal();
  const dias = new Map((await db.dias.toArray()).map((d) => [d.dia, d]));
  const bom = (d?: Dia) => !!d && (d.modo === 'folga' || d.feitas >= Math.min(MINIMO_DIA_BOM, d.meta || MINIMO_DIA_BOM));
  let n = bom(dias.get(hojeD)) ? 1 : 0;
  for (let d = somaDias(hojeD, -1); ; d = somaDias(d, -1)) {
    if (!bom(dias.get(d))) break;
    n++;
    if (n > 1000) break;
  }
  return n;
}

/** Falhou 2 dias seguidos (sem folga)? Então o app pergunta o que mudou. */
export async function falhouDoisDias(): Promise<boolean> {
  const hojeD = diaLocal();
  const ini = await inicio();
  if (diffDias(ini, hojeD) < 2) return false;
  const jaPerguntou = await kvGet<string | null>('perguntouFalha', null);
  if (jaPerguntou === hojeD) return false;
  for (const off of [1, 2]) {
    const d = await diaDe(somaDias(hojeD, -off));
    if (d.modo === 'folga' || d.feitas >= MINIMO_DIA_BOM) return false;
  }
  return true;
}
export async function registrarRelato(texto: string): Promise<void> {
  const relatos = await kvGet<{ dia: string; texto: string }[]>('relatos', []);
  relatos.push({ dia: diaLocal(), texto });
  await kvSet('relatos', relatos);
  await kvSet('perguntouFalha', diaLocal());
}

// ───────────────────────── Dificuldade adaptativa ─────────────────────────

type Niveis = Partial<Record<MateriaId, number>>;
export async function niveis(): Promise<Niveis> { return kvGet<Niveis>('niveis', {}); }
const nivelPadrao = 2.1;
const NIVEL_MIN = 1.5;

/**
 * Sobe devagar quando acerta e desce mais quando erra.
 * Equilíbrio: 0,05 × acertos = 0,2 × erros  →  ~80% de acerto. Nunca desce de 1,5: quem ensina do zero é o socorro.
 */
async function ajustarNivel(m: MateriaId, acertou: boolean, marca: Marca, rapido: boolean, antes?: Marca) {
  const n = await niveis();
  const v = Math.max(NIVEL_MIN, n[m] ?? nivelPadrao);
  // Ao marcar depois, desfaz o passo dado antes e aplica o novo (chute não sobe o nível).
  n[m] = Math.max(NIVEL_MIN, Math.min(3, v + passoNivel(acertou, marca, rapido) - (antes === undefined ? 0 : passoNivel(acertou, antes, rapido))));
  await kvSet('niveis', n);
}
const passoNivel = (acertou: boolean, marca: Marca, rapido: boolean) => (!acertou ? -0.2 : marca === 'chutei' ? -0.05 : rapido ? 0.07 : 0.04);

// ───────────────────────── Registro de resposta ─────────────────────────

export interface Resposta {
  q: Questao; escolha: number; ms: number; marca: Marca; voltou: number; abriuTexto: boolean;
  tipo: Tentativa['tipo'];
}

export async function registrarResposta(r: Resposta): Promise<number> {
  const acertou = r.escolha === r.q.correta;
  const now = new Date();
  const id = await db.tentativas.add({
    qid: r.q.id, materia: r.q.materia, editalRef: r.q.editalRef, at: now.getTime(), dia: diaLocal(now),
    escolha: r.escolha, acertou, ms: Math.round(r.ms), marca: r.marca, voltou: r.voltou, abriuTexto: r.abriuTexto,
    dificuldade: r.q.dificuldade, tipo: r.tipo,
  });
  await atualizarCartao(r.q.id, acertou, r.marca, r.ms);
  const rapido = r.ms < tempoEsperado(r.q) * 0.6;
  if (!ehDidatica(r.q.id)) await ajustarNivel(r.q.materia, acertou, r.marca, rapido);
  await registrarSocorro(r.q.id, r.tipo, acertou);
  await contarFeita(true);
  return id;
}

/** Marca "chutei"/"eu tinha certeza" depois de ver a lógica: corrige o registro e o agendamento. */
export async function marcarDepois(tentativaId: number, marca: Marca): Promise<void> {
  const t = await db.tentativas.get(tentativaId);
  if (!t) return;
  await db.tentativas.update(tentativaId, { marca });
  await atualizarCartao(t.qid, t.acertou, marca, t.ms, true);
  const q = QUESTAO.get(t.qid);
  if (q && !ehDidatica(t.qid)) await ajustarNivel(q.materia, t.acertou, marca, t.ms < tempoEsperado(q) * 0.6, t.marca);
}

function tempoEsperado(q: Questao): number {
  const chars = q.enunciado.length + q.alternativas.join('').length + (q.texto ? 600 : 0);
  return Math.max(25000, chars * 55); // ~ leitura + raciocínio, em ms
}

async function atualizarCartao(qid: string, acertou: boolean, marca: Marca, ms: number, refazer = false) {
  if (ehDidatica(qid)) return; // a trilha do socorro tem controle próprio
  const now = new Date();
  const existente = await db.cartoes.get(qid);
  let base: Card = existente?.card ?? createEmptyCard<Card>(now);
  if (refazer) {
    const antes = await kvGet<Record<string, CartaoFsrs['card']>>('cartaoAntes', {});
    if (antes[qid]) base = { ...antes[qid], due: new Date(antes[qid].due), last_review: antes[qid].last_review ? new Date(antes[qid].last_review!) : undefined };
  } else {
    const antes = await kvGet<Record<string, CartaoFsrs['card']>>('cartaoAntes', {});
    antes[qid] = base;
    const chaves = Object.keys(antes);
    if (chaves.length > 30) delete antes[chaves[0]];
    await kvSet('cartaoAntes', antes);
  }
  const q = QUESTAO.get(qid);
  let grade: Grade;
  if (!acertou) grade = Rating.Again;
  else if (marca === 'chutei') grade = Rating.Hard;
  else if (q && ms < tempoEsperado(q) * 0.4 && (existente?.card.reps ?? 0) > 0) grade = Rating.Easy;
  else grade = Rating.Good;
  const { card } = scheduler.next(base, now, grade);
  await db.cartoes.put({ qid, card, ultimaMarca: marca, ultimoAcerto: acertou });
}

// ───────────────────────── Escolha das questões ─────────────────────────

export type TipoRonda = 'normal' | 'erros';
export interface ItemRonda { q: Questao; tipo: Tentativa['tipo']; rotulo?: string }

function embaralhar<T>(a: T[]): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

/** Peso de cada matéria = peso na prova × fraqueza (o que você erra aparece mais). */
async function pesos(): Promise<Record<MateriaId, number>> {
  const desde = Date.now() - 30 * 86400000;
  const ts = await db.tentativas.where('at').above(desde).toArray();
  const out = {} as Record<MateriaId, number>;
  for (const m of MATERIAS) {
    const tm = ts.filter((t) => t.materia === m.id).slice(-40);
    const acc = tm.length >= 5 ? tm.filter((t) => t.acertou).length / tm.length : 0.65;
    const fraqueza = Math.max(0.7, Math.min(1.5, 1 + (0.8 - acc)));
    out[m.id] = (m.naProva / 80) * fraqueza;
  }
  const soma = Object.values(out).reduce((a, b) => a + b, 0); // somando 1, a divisão segue o peso da prova
  for (const m of MATERIAS) out[m.id] /= soma;
  return out;
}

export async function montarRonda(tipo: TipoRonda, n = 5, so?: MateriaId): Promise<ItemRonda[]> {
  const agora = new Date();
  const daMateria = (qid: string) => !so || QUESTAO.get(qid)?.materia === so;
  const cartoes = (await db.cartoes.toArray()).filter((c) => daMateria(c.qid));
  const cartaoDe = new Map(cartoes.map((c) => [c.qid, c]));
  const escolhidas: ItemRonda[] = [];
  const usadas = new Set<string>();

  if (tipo === 'erros') {
    const erros = cartoes.filter((c) => !c.ultimoAcerto && QUESTAO.has(c.qid))
      .sort((a, b) => (b.ultimaMarca === 'certeza' ? 1 : 0) - (a.ultimaMarca === 'certeza' ? 1 : 0) || +a.card.due - +b.card.due);
    return erros.slice(0, n).map((c) => ({ q: QUESTAO.get(c.qid)!, tipo: 'erros' as const }));
  }

  const reta = diaLocal(agora) >= RETA_FINAL;

  // 0) Socorro: perguntas didáticas do que você disse não saber, misturadas aqui (até 2 por missão).
  const travadas = new Set((await socorros()).map((s) => s.qid)); // a original só volta depois da trilha
  // Questão que acabou de aparecer como ensino (com a regra antes) descansa 3 dias antes de vir como nova.
  for (const t of await db.tentativas.where('at').above(+agora - 3 * 86400000).toArray()) if (t.qid.startsWith('soc-b-')) travadas.add(t.qid.slice(6));
  for (const s of await doSocorro(2, so)) { escolhidas.push(s); usadas.add(s.q.id); }

  // 1) Revisões vencidas: primeiro o que você errou com certeza, depois o mais atrasado.
  // Uma questão nunca volta antes de 3 dias (fora do caderno de erros), para não ficar repetindo.
  const descansou = (c: CartaoFsrs) => !c.card.last_review || +agora - +new Date(c.card.last_review) > 3 * 86400000;
  const vencidas = cartoes.filter((c) => +new Date(c.card.due) <= +agora && QUESTAO.has(c.qid) && !travadas.has(c.qid) && !usadas.has(c.qid) && (reta || descansou(c)))
    .map((c) => ({ c, prio: (c.ultimaMarca === 'certeza' && !c.ultimoAcerto ? 3 : !c.ultimoAcerto ? 2 : 1) + (+agora - +new Date(c.card.due)) / 86400000 / 7 }))
    .sort((a, b) => b.prio - a.prio);
  const novasDisponiveis = QUESTOES.filter((q) => !cartaoDe.has(q.id) && !travadas.has(q.id) && !usadas.has(q.id) && (!so || q.materia === so));
  const maxRev = reta || novasDisponiveis.length === 0 ? n - escolhidas.length : vencidas.length > 25 ? 2 : 1;
  for (const { c } of vencidas.slice(0, maxRev)) {
    escolhidas.push({ q: QUESTAO.get(c.qid)!, tipo: 'revisao' });
    usadas.add(c.qid);
  }

  // 2) Questões novas: matéria com maior "déficit" de peso; dentro dela, tópico menos visto e dificuldade no seu nível.
  if (escolhidas.length < n && novasDisponiveis.length) {
    const w = await pesos();
    const nv = await niveis();
    const recentes = await db.tentativas.where('at').above(Date.now() - 7 * 86400000).toArray();
    const cont: Record<string, number> = {};
    for (const t of recentes) cont[t.materia] = (cont[t.materia] || 0) + 1;
    const topicoVisto: Record<string, number> = {};
    for (const c of cartoes) { const q = QUESTAO.get(c.qid); if (q) topicoVisto[topoRef(q.editalRef)] = (topicoVisto[topoRef(q.editalRef)] || 0) + 1; }
    const errosSeguidos = await errosConsecutivos();
    const naRonda: Record<string, number> = {};
    for (const e of escolhidas) naRonda[e.q.materia] = (naRonda[e.q.materia] || 0) + 1;

    while (escolhidas.length < n) {
      const total = Object.values(cont).reduce((a, b) => a + b, 0) + 1;
      const candidatas = MATERIAS.filter((m) => (!so || m.id === so) && (naRonda[m.id] || 0) < (so ? n : 2) && novasDisponiveis.some((q) => q.materia === m.id && !usadas.has(q.id)));
      if (!candidatas.length) break;
      const m = candidatas.map((mm) => ({ mm, def: w[mm.id] - (cont[mm.id] || 0) / total + Math.random() * 0.02 }))
        .sort((a, b) => b.def - a.def)[0].mm;
      const nivel = errosSeguidos >= 4 ? NIVEL_MIN : Math.max(NIVEL_MIN, nv[m.id] ?? nivelPadrao);
      const pool = novasDisponiveis.filter((q) => q.materia === m.id && !usadas.has(q.id));
      const nota = (x: Questao) => Math.min(4, topicoVisto[topoRef(x.editalRef)] || 0) * 0.4 + Math.abs(x.dificuldade - nivel);
      const q = embaralhar(pool).sort((a, b) =>
        nota(a) - nota(b))[0];
      // Questões do mesmo texto de Português entram juntas (até 2), para não reler o texto à toa.
      escolhidas.push({ q, tipo: 'nova' });
      usadas.add(q.id);
      cont[m.id] = (cont[m.id] || 0) + 1;
      naRonda[m.id] = (naRonda[m.id] || 0) + 1;
      topicoVisto[topoRef(q.editalRef)] = (topicoVisto[topoRef(q.editalRef)] || 0) + 1;
    }
  }

  // 3) Nada vencido e nada novo? Revisão antecipada do que está mais perto de ser esquecido.
  if (escolhidas.length < n) {
    const extra = cartoes.filter((c) => !usadas.has(c.qid) && !travadas.has(c.qid) && QUESTAO.has(c.qid) && (!so || descansou(c)))
      .map((c) => ({ c, r: scheduler.get_retrievability(c.card, agora, false) as number }))
      .sort((a, b) => a.r - b.r);
    for (const { c } of extra.slice(0, n - escolhidas.length)) escolhidas.push({ q: QUESTAO.get(c.qid)!, tipo: 'revisao' });
  }

  return intercalar(escolhidas);
}

/** Evita duas questões seguidas da mesma matéria (intercalação ajuda a memória). */
function intercalar(itens: ItemRonda[]): ItemRonda[] {
  const out: ItemRonda[] = [];
  const resto = embaralhar(itens);
  while (resto.length) {
    const ult = out[out.length - 1]?.q.materia;
    const i = resto.findIndex((x) => x.q.materia !== ult || (x.q.textoId && x.q.textoId === out[out.length - 1]?.q.textoId));
    out.push(resto.splice(i >= 0 ? i : 0, 1)[0]);
  }
  return out;
}

async function errosConsecutivos(): Promise<number> {
  const ult = await db.tentativas.orderBy('at').reverse().limit(5).toArray();
  let n = 0;
  for (const t of ult) { if (t.acertou) break; n++; }
  return n;
}

/** Aquecimento "fácil-difícil": 1 questão um pouco acima do seu nível, na matéria em que você vai melhor. */
export async function questaoAquecimento(excluir: Set<string>): Promise<Questao | null> {
  const travadas = new Set((await socorros()).map((s) => s.qid));
  const nv = await niveis();
  const cartoes = new Map((await db.cartoes.toArray()).map((c) => [c.qid, c]));
  const fortes = MATERIAS.map((m) => ({ m: m.id, n: nv[m.id] ?? nivelPadrao })).sort((a, b) => b.n - a.n);
  for (const { m, n } of fortes) {
    const alvo = Math.min(3, n + 0.5);
    const pool = QUESTOES.filter((q) => q.materia === m && !excluir.has(q.id) && !cartoes.has(q.id) && !travadas.has(q.id) && !q.texto);
    if (pool.length) return embaralhar(pool).sort((a, b) => Math.abs(a.dificuldade - alvo) - Math.abs(b.dificuldade - alvo))[0];
  }
  return null;
}

// ───────────────────────── Números do painel ─────────────────────────

export interface StatMateria { m: MateriaId; feitas: number; acertos: number; estimativa: number; topicosVistos: number; topicosTotal: number; noBanco: number }
export interface Painel {
  porMateria: StatMateria[]; notaHoje: number; totalFeitas: number; totalAcertos: number;
  coberturaVistos: number; coberturaTotal: number; voltas: [number, number, number];
  constancia: number; retencao: number; prontidao: number; diasParaProva: number;
  projecao: number | null; diasDeDados: number; sequencia: number; minutosEstudo: number;
}

export async function painel(): Promise<Painel> {
  const ts = (await db.tentativas.toArray()).filter((t) => t.tipo !== 'socorro'); // didáticas não inflam a nota
  const porMateria: StatMateria[] = [];
  const acertosPorTopicoDia = new Map<string, Set<string>>();
  for (const t of ts) {
    if (!t.acertou) continue;
    const k = topoRef(t.editalRef);
    if (!acertosPorTopicoDia.has(k)) acertosPorTopicoDia.set(k, new Set());
    acertosPorTopicoDia.get(k)!.add(t.dia);
  }
  let nota = 0;
  for (const m of MATERIAS) {
    const tm = ts.filter((t) => t.materia === m.id && t.tipo !== 'aquecimento');
    const recentes = tm.slice(-60);
    const ac = recentes.filter((t) => t.acertou && t.marca !== 'chutei').length + recentes.filter((t) => t.acertou && t.marca === 'chutei').length * 0.3;
    const estimativa = (ac + 0.35 * 4) / (recentes.length + 4); // começa em ~35% e vai convergindo para o seu acerto real
    nota += m.naProva * estimativa;
    const tops = TOPICOS_PRINCIPAIS[m.id];
    porMateria.push({
      m: m.id, feitas: tm.length, acertos: tm.filter((t) => t.acertou).length, estimativa,
      topicosVistos: tops.filter((t) => acertosPorTopicoDia.has(t.ref)).length, topicosTotal: tops.length,
      noBanco: QUESTOES.filter((q) => q.materia === m.id).length,
    });
  }
  const todos = MATERIAS.flatMap((m) => TOPICOS_PRINCIPAIS[m.id]);
  const vez = (ref: string) => acertosPorTopicoDia.get(ref)?.size ?? 0;
  const voltas: [number, number, number] = [1, 2, 3].map((k) => todos.filter((t) => vez(t.ref) >= k).length) as [number, number, number];

  const hojeD = diaLocal();
  const ini = await inicio();
  const janela = Math.max(1, Math.min(14, diffDias(ini, hojeD)));
  let bons = 0;
  for (let i = 1; i <= janela; i++) {
    const d = await diaDe(somaDias(hojeD, -i));
    if (d.modo === 'folga' || d.feitas >= d.meta) bons++;
  }
  const hojeRec = await diaDe(hojeD);
  const constancia = diffDias(ini, hojeD) === 0 ? (hojeRec.feitas >= hojeRec.meta ? 1 : 0) : bons / janela;
  const revs = ts.filter((t) => t.tipo === 'revisao' && t.at > Date.now() - 30 * 86400000);
  const retencao = revs.length >= 5 ? revs.filter((t) => t.acertou).length / revs.length : 0;
  const cobertura3 = (voltas[0] + voltas[1] + voltas[2]) / (3 * todos.length);
  const prontidao = Math.round(100 * (0.45 * Math.min(1, nota / 64) + 0.25 * cobertura3 + 0.15 * constancia + 0.15 * retencao));

  const hist = await kvGet<Record<string, number>>('historicoProntidao', {});
  const pontos = Object.entries(hist).sort().slice(-14);
  const diasParaProva = Math.max(0, diffDias(hojeD, DATA_PROVA));
  let projecao: number | null = null;
  if (pontos.length >= 7) {
    const x0 = diaParaData(pontos[0][0]).getTime();
    const xs = pontos.map(([d]) => (diaParaData(d).getTime() - x0) / 86400000);
    const ys = pontos.map(([, v]) => v);
    const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
    const num = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0);
    const den = xs.reduce((s, x) => s + (x - mx) ** 2, 0) || 1;
    projecao = Math.max(0, Math.min(100, Math.round(prontidao + (num / den) * diasParaProva)));
  }
  return {
    porMateria, notaHoje: Math.round(nota), totalFeitas: ts.length, totalAcertos: ts.filter((t) => t.acertou).length,
    coberturaVistos: voltas[0], coberturaTotal: todos.length, voltas, constancia, retencao, prontidao, diasParaProva,
    projecao, diasDeDados: pontos.length, sequencia: await sequencia(),
    minutosEstudo: Math.round(ts.reduce((s, t) => s + Math.min(t.ms, 300000), 0) / 60000),
  };
}

async function registrarProntidaoDoDia() {
  const p = await painel();
  const hist = await kvGet<Record<string, number>>('historicoProntidao', {});
  hist[diaLocal()] = p.prontidao;
  await kvSet('historicoProntidao', hist);
  if (p.totalFeitas >= 30) {
    const hn = await kvGet<Record<string, number>>('historicoNota', {});
    hn[diaLocal()] = p.notaHoje;
    await kvSet('historicoNota', hn);
  }
}
export async function atualizarProntidaoHoje() { await registrarProntidaoDoDia(); }

/** Ritmo: quantos dias de atraso o acumulado representa. */
export function ritmoTexto(h: Hoje): string {
  if (h.modo === 'folga') return 'folga';
  if (h.acumulado <= 0) return 'no ritmo';
  const dias = Math.max(1, Math.round(h.acumulado / Math.max(1, h.meta)));
  return dias === 1 ? '1 dia de atraso' : `${dias} dias de atraso`;
}

/** Perfil (Rafael): melhores horários, chutes, erros com certeza. Libera com dados suficientes. */
export interface Perfil {
  pronto: boolean; faltam: number; melhorPeriodo?: string; piorPeriodo?: string; chutes: number; certezaErros: number;
  tempoMedioSeg: number; materiaForte?: string; materiaFraca?: string; voltasParaReler: number;
}
export async function perfil(): Promise<Perfil> {
  const ts = (await db.tentativas.toArray()).filter((t) => t.tipo !== 'aquecimento');
  const ini = await inicio();
  const dias = diffDias(ini, diaLocal());
  const pronto = dias >= 14 && ts.length >= 150;
  const per = (h: number) => (h < 5 ? 'madrugada' : h < 12 ? 'manhã' : h < 18 ? 'tarde' : 'noite');
  const grupos: Record<string, Tentativa[]> = {};
  for (const t of ts) (grupos[per(new Date(t.at).getHours())] ||= []).push(t);
  const taxa = (a: Tentativa[]) => a.filter((t) => t.acertou).length / a.length;
  const validos = Object.entries(grupos).filter(([, a]) => a.length >= 20).sort((a, b) => taxa(b[1]) - taxa(a[1]));
  const mats = MATERIAS.map((m) => ({ m, a: ts.filter((t) => t.materia === m.id) })).filter((x) => x.a.length >= 10).sort((a, b) => taxa(b.a) - taxa(a.a));
  return {
    pronto, faltam: Math.max(0, 14 - dias),
    melhorPeriodo: validos[0]?.[0], piorPeriodo: validos.length > 1 ? validos[validos.length - 1][0] : undefined,
    chutes: ts.filter((t) => t.marca === 'chutei').length, certezaErros: ts.filter((t) => t.marca === 'certeza').length,
    tempoMedioSeg: ts.length ? Math.round(ts.reduce((s, t) => s + Math.min(t.ms, 300000), 0) / ts.length / 1000) : 0,
    materiaForte: mats[0] ? MATERIA[mats[0].m.id].nome : undefined,
    materiaFraca: mats.length > 1 ? MATERIA[mats[mats.length - 1].m.id].nome : undefined,
    voltasParaReler: ts.filter((t) => t.voltou > 0).length,
  };
}

export function diasAte(dia: string): number { return Math.max(0, diffDias(diaLocal(), dia)); }

/** Dia bom: fez ao menos 10 questões ou usou a folga planejada. Conta para os níveis (nunca desce). */
export async function diasBons(): Promise<number> {
  return (await db.dias.toArray()).filter((d) => d.modo === 'folga' || d.feitas >= MINIMO_DIA_BOM).length;
}
export const NIVEIS: [string, number][] = [
  ['Recruta', 0], ['Aluno da academia', 5], ['Agente em estágio', 12], ['Investigador em formação', 20], ['Investigador', 30],
  ['Investigador experiente', 45], ['Investigador sênior', 60], ['Especialista', 80], ['Referência da equipe', 100], ['Pronto para a prova', 120],
];
export function nivelDe(bons: number): { i: number; nome: string; prox: number | null } {
  let i = 0;
  NIVEIS.forEach(([, d], k) => { if (bons >= d) i = k; });
  return { i, nome: NIVEIS[i][0], prox: i + 1 < NIVEIS.length ? NIVEIS[i + 1][1] : null };
}

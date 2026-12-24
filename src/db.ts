// Armazenamento local (IndexedDB). Tudo fica no celular; nada é enviado para fora.
import Dexie, { type Table } from 'dexie';
import type { Card } from 'ts-fsrs';
import type { MateriaId } from './content';

export type Marca = 'chutei' | 'certeza' | null;
export interface Tentativa {
  id?: number;
  qid: string;
  materia: MateriaId;
  editalRef: string;
  at: number;            // timestamp
  dia: string;           // AAAA-MM-DD (dia local)
  escolha: number;
  acertou: boolean;
  ms: number;            // tempo pensando (pausa quando o app sai da tela)
  marca: Marca;
  voltou: number;        // quantas vezes voltou para reler a pergunta depois de responder
  abriuTexto: boolean;
  dificuldade: number;
  tipo: 'nova' | 'revisao' | 'aquecimento' | 'erros' | 'socorro' | 'volta';
}
export interface CartaoFsrs { qid: string; card: Card; ultimaMarca: Marca; ultimoAcerto: boolean }
export interface Conta { id?: number; at: number; dia: string; tipo: string; acertou: boolean; ms: number }
export interface Dia {
  dia: string;           // AAAA-MM-DD
  meta: number;
  feitas: number;
  modo: 'normal' | 'ruim' | 'folga';
  jogouPraFrente: number;
}
export interface Kv { k: string; v: unknown }
export interface Redacao { id?: number; at: number; dia: string; tema: string; foto?: string; texto?: string; nota?: number }

class BizuDB extends Dexie {
  tentativas!: Table<Tentativa, number>;
  cartoes!: Table<CartaoFsrs, string>;
  contas!: Table<Conta, number>;
  dias!: Table<Dia, string>;
  kv!: Table<Kv, string>;
  redacoes!: Table<Redacao, number>;
  constructor() {
    super('bizu-quest');
    this.version(1).stores({
      tentativas: '++id, qid, materia, dia, at',
      cartoes: 'qid',
      contas: '++id, dia',
      dias: 'dia',
      kv: 'k',
    });
    this.version(2).stores({ redacoes: '++id, dia' });
  }
}
export const db = new BizuDB();

export async function kvGet<T>(k: string, padrao: T): Promise<T> {
  const r = await db.kv.get(k);
  return r === undefined ? padrao : (r.v as T);
}
export async function kvSet(k: string, v: unknown): Promise<void> {
  await db.kv.put({ k, v });
}

export function diaLocal(d = new Date()): string {
  const z = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
export function diaParaData(dia: string): Date {
  const [y, m, d] = dia.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function somaDias(dia: string, n: number): string {
  const d = diaParaData(dia);
  d.setDate(d.getDate() + n);
  return diaLocal(d);
}
export function diffDias(a: string, b: string): number {
  return Math.round((diaParaData(b).getTime() - diaParaData(a).getTime()) / 86400000);
}

/** Backup completo em JSON (para não perder nada se o iPhone limpar os dados). */
export async function exportar(): Promise<string> {
  const [tentativas, cartoes, contas, dias, kv] = await Promise.all([
    db.tentativas.toArray(), db.cartoes.toArray(), db.contas.toArray(), db.dias.toArray(), db.kv.toArray(),
  ]);
  const redacoes = await db.redacoes.toArray();
  return JSON.stringify({ app: 'bizu-quest', versao: 2, em: new Date().toISOString(), tentativas, cartoes, contas, dias, kv, redacoes });
}
export async function importar(json: string): Promise<void> {
  let d;
  try { d = JSON.parse(json); } catch { throw new Error('Esse arquivo está incompleto ou não é um backup.'); }
  if (d?.app !== 'bizu-quest') throw new Error('Arquivo não é um backup do Bizu Quest.');
  const revive = (c: CartaoFsrs) => ({ ...c, card: { ...c.card, due: new Date(c.card.due), last_review: c.card.last_review ? new Date(c.card.last_review) : undefined } });
  await db.transaction('rw', [db.tentativas, db.cartoes, db.contas, db.dias, db.kv, db.redacoes], async () => {
    await Promise.all([db.tentativas.clear(), db.cartoes.clear(), db.contas.clear(), db.dias.clear(), db.kv.clear(), db.redacoes.clear()]);
    await db.redacoes.bulkAdd(d.redacoes || []);
    await db.tentativas.bulkAdd(d.tentativas || []);
    await db.cartoes.bulkPut((d.cartoes || []).map(revive));
    await db.contas.bulkAdd(d.contas || []);
    await db.dias.bulkPut(d.dias || []);
    await db.kv.bulkPut(d.kv || []);
  });
}

// ── Dia de teste ──
// Tudo o que for feito antes deste dia é teste: na primeira abertura a partir dele,
// o progresso é apagado uma vez só. O backup na nuvem também só começa neste dia.
export const COMECA_DE_VERDADE = '2026-12-21';
const K_LIMPO = 'bizu.teste-limpo';
export const emTeste = () => diaLocal() < COMECA_DE_VERDADE;
/** Apaga o teste se o dia já virou. Devolve true se apagou. */
export async function limparTesteSeVirou(): Promise<boolean> {
  if (emTeste() || localStorage.getItem(K_LIMPO)) return false;
  await Promise.all([db.tentativas, db.cartoes, db.contas, db.dias, db.kv, db.redacoes].map((t) => t.clear()));
  localStorage.setItem(K_LIMPO, '1');
  return true;
}

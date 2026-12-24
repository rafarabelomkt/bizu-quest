// Banco de questões e estrutura do edital (embutidos no build — funciona offline).
import editalJson from './edital.json';

export type MateriaId =
  | 'informatica' | 'portugues' | 'matematica' | 'contabilidade' | 'direitos_humanos' | 'estatistica'
  | 'administrativo' | 'constitucional' | 'penal' | 'processo_penal' | 'hist_geo_to' | 'legislacao';

export interface Fonte {
  tipo: 'oficial' | 'adaptada' | 'inedita';
  banca?: string; orgao?: string; ano?: number; cargo?: string; numero?: number; gabarito?: string;
}
export interface Questao {
  id: string;
  materia: MateriaId;
  editalRef: string;
  topico: string;
  fonte: Fonte;
  textoId?: string;
  texto?: { titulo?: string; texto: string };
  enunciado: string;
  alternativas: string[];
  correta: number;
  logica: { regra: string; raciocinio: string; pegadinha: string; maisDetalhes?: string; base?: string };
  dificuldade: 1 | 2 | 3;
  saiba?: string; // só nas perguntas do socorro: o que precisa saber antes de responder
}
export interface Materia { id: MateriaId; nome: string; curto: string; naProva: number; cor: string }

// Peso = número de questões na prova (edital PC-TO 2026, Oficial Investigador).
export const MATERIAS: Materia[] = [
  { id: 'informatica', nome: 'Informática', curto: 'Info', naProva: 17, cor: '#4EA8FF' },
  { id: 'portugues', nome: 'Língua Portuguesa', curto: 'Port', naProva: 10, cor: '#FF8A3D' },
  { id: 'matematica', nome: 'Matemática e RLM', curto: 'Mat', naProva: 10, cor: '#B98CFF' },
  { id: 'contabilidade', nome: 'Contabilidade', curto: 'Cont', naProva: 5, cor: '#4FD1A5' },
  { id: 'direitos_humanos', nome: 'Direitos Humanos', curto: 'DH', naProva: 5, cor: '#FF7AB6' },
  { id: 'estatistica', nome: 'Estatística', curto: 'Est', naProva: 5, cor: '#7FD8FF' },
  { id: 'administrativo', nome: 'Dir. Administrativo', curto: 'Adm', naProva: 5, cor: '#FFD166' },
  { id: 'constitucional', nome: 'Dir. Constitucional', curto: 'Const', naProva: 5, cor: '#9BE564' },
  { id: 'penal', nome: 'Dir. Penal', curto: 'Penal', naProva: 5, cor: '#FF6B6B' },
  { id: 'processo_penal', nome: 'Processo Penal', curto: 'PPenal', naProva: 5, cor: '#E9A3FF' },
  { id: 'hist_geo_to', nome: 'História e Geografia do TO', curto: 'TO', naProva: 4, cor: '#F4A261' },
  { id: 'legislacao', nome: 'Legislação especial', curto: 'Leg', naProva: 4, cor: '#A0C4FF' },
];
export const MATERIA = Object.fromEntries(MATERIAS.map((m) => [m.id, m])) as Record<MateriaId, Materia>;

export interface EditalItem { ref: string; num: string; titulo: string }
export const EDITAL = editalJson as Record<MateriaId, EditalItem[]>;

/** Tópico principal do edital de uma questão (ex.: informatica.4.1 -> informatica.4). */
export function topoRef(ref: string): string {
  const [m, a] = ref.split('.');
  return `${m}.${a}`;
}
export const TOPICOS_PRINCIPAIS: Record<MateriaId, EditalItem[]> = Object.fromEntries(
  MATERIAS.map((m) => [m.id, (EDITAL[m.id] || []).filter((i) => !i.num.includes('.'))]),
) as Record<MateriaId, EditalItem[]>;

interface Arquivo { questoes: Questao[]; textos?: Record<string, { titulo?: string; texto: string }> }
const arquivos = import.meta.glob('../content/questoes/*.json', { eager: true, import: 'default' }) as Record<string, Arquivo>;

export const QUESTOES: Questao[] = [];
for (const arq of Object.values(arquivos)) {
  for (const q of arq.questoes || []) {
    if (q.textoId && arq.textos?.[q.textoId]) q.texto = arq.textos[q.textoId];
    QUESTOES.push(q);
  }
}
export const QUESTAO = new Map(QUESTOES.map((q) => [q.id, q]));

export function fonteTexto(f: Fonte): string {
  if (f.tipo === 'inedita') return 'Inédita Bizu Quest';
  const base = [f.banca, f.orgao, f.ano, f.cargo].filter(Boolean).join(' – ');
  return f.tipo === 'adaptada' ? `${base} (adaptada)` : base;
}

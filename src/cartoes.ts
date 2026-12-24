// Cartões de memorização (siglas e lei seca): escolher entre 4 opções, com "como lembrar" logo depois.
// Repetição em caixas: acertou, a caixa sobe e o cartão volta mais tarde; errou, volta amanhã.
import { kvGet, kvSet, diaLocal, somaDias } from './db';
import { verbeteDe } from './glossario';

export interface Cartao { id: string; k: string; p: string; o: string[]; c: number; m: string }
export interface Baralho {
  id: string; nome: string; legenda: string; icone: string; cor: string; fundo: string;
  intro: { titulo: string; texto: string; ondeCai: string };
  cartoes: Cartao[];
}

export const BARALHOS: Baralho[] = [
  {
    id: 'siglas', nome: 'Siglas', legenda: 'Informática e Direito', icone: 'abc', cor: '#2563eb', fundo: '#e3edff',
    intro: {
      titulo: 'Para que servem as siglas?',
      texto: 'As siglas que mais aparecem nas questões de Informática e de Direito. Na prova, saber o que a sigla quer dizer já elimina alternativas.',
      ondeCai: 'Informática e Direito',
    },
    cartoes: [
      { id: 's1', k: 'O que significa?', p: 'CGNAT', o: ['IP compartilhado da operadora', 'Central geral de navegação', 'Cadastro geral de telefones', 'Código de acesso à internet'], c: 0, m: '<b>C-G</b> = Carrier-Grade, "de operadora". <b>NAT</b> = troca de endereço. A operadora divide um IP entre muitos clientes.' },
      { id: 's2', k: 'Qual sigla é o "RG do celular"?', p: 'RG do aparelho', o: ['IP', 'IMEI', 'MAC', 'ICCID'], c: 1, m: '<b>IMEI</b>: <b>I</b>dentidade do aparelho. O chip tem outro número, o <b>ICCID</b>.' },
      { id: 's3', k: 'O que significa?', p: 'TCO', o: ['Termo de compromisso oficial', 'Tribunal de contas ordinário', 'Termo circunstanciado de ocorrência', 'Termo de captura ostensiva'], c: 2, m: '<b>TCO</b> é o registro das infrações de menor potencial ofensivo: pena máxima de até 2 anos (Lei 9.099).' },
    ],
  },
  {
    id: 'lo', nome: 'Lei 14.735', legenda: 'Lei das Polícias Civis', icone: 'book', cor: '#0d9488', fundo: '#dcf6ee',
    intro: {
      titulo: 'O que é a Lei 14.735/2023?',
      texto: 'É a <b>Lei Orgânica Nacional das Polícias Civis</b>: a regra geral de todas as Polícias Civis do Brasil. Diz o que a Polícia Civil faz, quem chefia, e os direitos e deveres de quem trabalha nela.',
      ondeCai: 'Legislação especial do edital',
    },
    cartoes: [
      { id: 'l1', k: 'A Lei 14.735/2023 é a…', p: 'Lei 14.735', o: ['Lei de Abuso de Autoridade', 'Lei Orgânica Nacional das Polícias Civis', 'Estatuto do Desarmamento', 'Lei de Drogas'], c: 1, m: 'Pense: <b>14.735</b> = a lei "da casa" de todas as Polícias Civis. Abuso de autoridade é a 13.869.' },
      { id: 'l2', k: 'Complete', p: 'A Polícia Civil apura infrações penais, exceto as <span class="gap">___</span>.', o: ['militares', 'eleitorais', 'ambientais', 'de trânsito'], c: 0, m: 'Crime militar é com a polícia militar e a Justiça Militar. Art. 144, §4º da Constituição.' },
    ],
  },
  {
    id: 'cf144', nome: 'Art. 144 da CF', legenda: 'Segurança pública', icone: 'building-bank', cor: '#d97706', fundo: '#fff3dc',
    intro: {
      titulo: 'O que é o Art. 144 da Constituição?',
      texto: 'É o artigo da <b>Segurança Pública</b>. Ele lista as polícias do Brasil (Federal, Rodoviária Federal, Civis, Militares e outras) e diz o que cada uma faz.',
      ondeCai: 'Direito Constitucional',
    },
    cartoes: [
      { id: 'c1', k: 'Complete', p: 'As polícias civis são dirigidas por <span class="gap">___</span> de carreira.', o: ['oficiais investigadores', 'delegados de polícia', 'promotores', 'secretários de segurança'], c: 1, m: 'Art. 144, §4º. Quem dirige é o <b>delegado de carreira</b>.' },
      { id: 'c2', k: 'Quem faz a polícia ostensiva?', p: 'Polícia ostensiva e ordem pública', o: ['Polícia Civil', 'Polícia Federal', 'Polícia Militar', 'Guarda Municipal'], c: 2, m: '<b>Ostensiva</b> = que se mostra, fardada na rua: Polícia Militar. Art. 144, §5º.' },
      { id: 'c3', k: 'Polícia judiciária da União', p: 'Quem é?', o: ['Polícia Federal', 'Polícia Rodoviária Federal', 'Polícia Civil do DF', 'Força Nacional'], c: 0, m: 'Art. 144, §1º, IV: a <b>PF</b> é a polícia judiciária da União.' },
    ],
  },
  {
    id: 'cpp', nome: 'Prazos do CPP', legenda: 'Processo Penal', icone: 'clock', cor: '#e11d48', fundo: '#ffe4ec',
    intro: {
      titulo: 'O que são os prazos do CPP?',
      texto: 'CPP é o <b>Código de Processo Penal</b>: as regras de como a investigação e o processo andam. Os prazos dizem quanto tempo a polícia e o juiz têm para cada coisa. Exemplo: inquérito com preso, 10 dias.',
      ondeCai: 'Direito Processual Penal',
    },
    cartoes: [
      { id: 'p1', k: 'Complete', p: 'Inquérito com indiciado <b>preso</b>: termina em <span class="gap">___</span>.', o: ['5 dias', '10 dias', '15 dias', '30 dias'], c: 1, m: 'Preso tem pressa: <b>10</b>. Solto: <b>30</b>, e pode prorrogar. Art. 10 do CPP.' },
      { id: 'p2', k: 'Complete', p: 'Inquérito com indiciado <b>solto</b>: termina em <span class="gap">___</span>.', o: ['10 dias', '15 dias', '30 dias', '60 dias'], c: 2, m: 'Solto: <b>30</b> dias, prorrogáveis pelo juiz. Preso: 10.' },
      { id: 'p3', k: 'Complete', p: 'A nota de culpa é entregue ao preso em até <span class="gap">___</span>.', o: ['12 horas', '24 horas', '48 horas', '72 horas'], c: 1, m: '<b>24 horas</b>, o mesmo prazo da audiência de custódia. Art. 306 do CPP.' },
    ],
  },
];

/** Cartões tirados do dicionário: 4 opções do mesmo grupo, para não ficar óbvio. */
function doDicionario(prefixo: string, pergunta: string, grupos: string[][]): Cartao[] {
  const curto = (t: string) => { const x = t.split(/[:.;]\s|\.$/)[0].split(', ').slice(0, 2).join(', '); return x.length > 78 ? x.slice(0, x.lastIndexOf(' ', 76)) + '…' : x; };
  return grupos.flatMap((g) => g.map((k, i) => {
    const v = verbeteDe(k)!;
    const o = [1, 2, 3].map((d) => curto(verbeteDe(g[(i + d) % g.length])![1]));
    const c = (i * 3 + k.length) % 4;
    o.splice(c, 0, curto(v[1]));
    return { id: prefixo + k.replace('#', ''), k: pergunta, p: v[0], o, c, m: v[2] };
  }));
}
BARALHOS.find((b) => b.id === 'siglas')!.cartoes.push(...doDicionario('g-', 'O que significa?', [
  ['IMEI', 'ERB', 'SIM', 'GPS', 'UTC'], ['DNS', 'SMTP', 'IMAP', 'HTTPS', 'FTP'], ['VPN', 'NAT', 'DMZ', 'MAC'],
  ['AES', 'RSA', 'SHA-256', 'MFA'], ['EXIF', 'OSINT', 'LGPD', 'KYC'], ['STF', 'STJ', 'TCU', 'CNJ'],
  ['MP', 'AGU', 'CPI', 'OAB'], ['HC', 'MS', 'MI', 'ADI'], ['ADCT', 'EC', 'LC', 'PAD'], ['CIDH', 'OEA', 'DUDH', 'IDC'],
  ['DRE', 'CMV', 'ICMS', 'NBC'],
]));
BARALHOS.splice(1, 0, {
  id: 'leis', nome: 'Que lei é essa?', legenda: 'O número e o assunto', icone: 'scale', cor: '#7c3aed', fundo: '#efe9ff',
  intro: {
    titulo: 'Por que decorar o número da lei?',
    texto: 'A prova cita a lei pelo <b>número</b> e espera que você saiba do que ela trata. Quem reconhece o número já começa a questão na frente.',
    ondeCai: 'Penal, Processo Penal, Administrativo e Legislação',
  },
  cartoes: doDicionario('', 'Do que trata?', [
    ['#L14735', '#L3461', '#L4653', '#L8112'], ['#L11340', '#L14344', '#L8069', '#L10741', '#L12852'],
    ['#L11343', '#L10826', '#L8072', '#L9455', '#L12850'], ['#L13869', '#L7716', '#L9605', '#L9503'],
    ['#L7960', '#L9099', '#L12830', '#L12037', '#L9296'], ['#L8429', '#L9784', '#L14133', '#L4717'],
    ['#L12965', '#L13709', '#L12737', '#D11491'], ['#L13060', '#L7210', '#L9474', '#L12847'],
    ['#SV11', '#SV14', '#SV25', '#S473'],
  ]),
});

const NOVOS_POR_DIA = 5; // por baralho
interface Estado { caixa: number; proxima: string; desde?: string }
type Estados = Record<string, Estado>;
const INTERVALOS = [1, 3, 7, 14, 30];

export const estados = () => kvGet<Estados>('cartoesEstado', {});
const chave = (b: Baralho, c: Cartao) => `${b.id}:${c.id}`;

export async function paraHoje(b: Baralho): Promise<Cartao[]> {
  const e = await estados();
  const hoje = diaLocal();
  const voltam = b.cartoes.filter((c) => { const s = e[chave(b, c)]; return s && s.proxima <= hoje; });
  const comecados = b.cartoes.filter((c) => e[chave(b, c)]?.desde === hoje).length;
  const novos = b.cartoes.filter((c) => !e[chave(b, c)]).slice(0, Math.max(0, NOVOS_POR_DIA - comecados));
  return [...voltam, ...novos];
}

export async function responderCartao(b: Baralho, c: Cartao, acertou: boolean): Promise<void> {
  const e = await estados();
  const k = chave(b, c);
  const antes = e[k]?.caixa ?? -1;
  const caixa = acertou ? Math.min(INTERVALOS.length - 1, antes + 1) : 0;
  e[k] = { caixa, proxima: somaDias(diaLocal(), acertou ? INTERVALOS[caixa] : 1), desde: e[k]?.desde ?? diaLocal() };
  await kvSet('cartoesEstado', e);
}

/** Firmes: caixa 3+ (volta em 2 semanas ou mais). Aprendendo: já viu. Novos: nunca viu. */
export async function resumo(b: Baralho): Promise<{ firmes: number; aprendendo: number; novos: number }> {
  const e = await estados();
  let firmes = 0, aprendendo = 0, novos = 0;
  for (const c of b.cartoes) {
    const s = e[chave(b, c)];
    if (!s) novos++; else if (s.caixa >= 3) firmes++; else aprendendo++;
  }
  return { firmes, aprendendo, novos };
}

export async function jaViu(b: Baralho): Promise<boolean> {
  const e = await estados();
  return b.cartoes.some((c) => e[chave(b, c)]);
}

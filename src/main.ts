import './style.css';
import { QUESTOES, QUESTAO, MATERIA, MATERIAS, fonteTexto, type Questao, type MateriaId } from './content';
import { db, kvGet, kvSet, exportar, importar, diaLocal, somaDias, diaParaData, type Marca, type Tentativa, limparTesteSeVirou } from './db';
import {
  hoje, montarRonda, registrarResposta, marcarDepois, questaoAquecimento, painel, sequencia, diaDe,
  modoDiaRuim, modoFolga, voltarNormal, jogarPraFrente, falhouDoisDias, registrarRelato, atualizarProntidaoHoje,
  diasAte, DATA_PROVA, diasBons, nivelDe, NIVEIS, type ItemRonda, type TipoRonda, type Hoje,
} from './engine';
import { gerarContas } from './contas';
import { frasesFimDeRonda, type ResultadoRonda } from './frases';
import { ic } from './icones';
import { rosca, legenda, colunas, linha, minilinha, COR, type Fatia, type DiaCol } from './graficos';
import { nuvemLigada, ultimoBackupNuvem, ligarNuvem, desligarNuvem, salvarNaNuvem, restaurarDaNuvem, aparelhoVazio } from './nuvem';
import { montarCeu } from './ceu';
import { ligar, verbeteDe } from './glossario';
import { pedirSocorro, ehDidatica } from './socorro';
import { BARALHOS, paraHoje, responderCartao, resumo, jaViu, type Baralho, type Cartao } from './cartoes';

const app = document.getElementById('app')!;
const LETRAS = ['A', 'B', 'C', 'D', 'E'];
const NOME = 'Rafael';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const par = (s: string) => esc(s).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
/** Mesmo que esc/par, com leis e siglas em azul (toque abre a explicação). */
const lig = (s: string, m?: MateriaId) => ligar(esc(s), m);
const parL = (s: string, m?: MateriaId) => ligar(par(s), m);
function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
}
const $ = <T extends HTMLElement = HTMLElement>(root: ParentNode, s: string) => root.querySelector<T>(s)!;
function vibrar(ms: number | number[] = 10) { try { navigator.vibrate?.(ms); } catch { /* iOS ignora */ } }
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

// Visual de cada matéria (ícone, cor e fundo pastel) e nome curto para frases.
const MV: Record<MateriaId, { icone: string; cor: string; fundo: string; curto: string }> = {
  informatica: { icone: 'device-laptop', cor: '#2563eb', fundo: '#e3edff', curto: 'Informática' },
  portugues: { icone: 'abc', cor: '#d97706', fundo: '#fff3dc', curto: 'Português' },
  matematica: { icone: 'math-function', cor: '#7c3aed', fundo: '#efe9ff', curto: 'Matemática' },
  contabilidade: { icone: 'calculator', cor: '#0891b2', fundo: '#e2f6fa', curto: 'Contabilidade' },
  direitos_humanos: { icone: 'users', cor: '#db2777', fundo: '#fde8f3', curto: 'Direitos Humanos' },
  estatistica: { icone: 'chart-histogram', cor: '#9333ea', fundo: '#f5e9ff', curto: 'Estatística' },
  administrativo: { icone: 'briefcase', cor: '#4f46e5', fundo: '#ecebff', curto: 'Administrativo' },
  constitucional: { icone: 'building-bank', cor: '#0e7490', fundo: '#e3f6fb', curto: 'Constitucional' },
  penal: { icone: 'gavel', cor: '#e11d48', fundo: '#ffe4ec', curto: 'Penal' },
  processo_penal: { icone: 'scale', cor: '#c2410c', fundo: '#ffefe6', curto: 'Processo Penal' },
  hist_geo_to: { icone: 'map-2', cor: '#ea580c', fundo: '#fff0e6', curto: 'Hist. e Geo. do TO' },
  legislacao: { icone: 'book', cor: '#16a34a', fundo: '#e7f8ec', curto: 'Legislação especial' },
};
const juntar = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}`);
/** Título da missão: até 3 matérias por extenso; mais que isso, as 2 primeiras e "mais N". */
const tituloMissao = (xs: string[]) => (xs.length <= 3 ? juntar(xs) : `${xs[0]}, ${xs[1]} e mais ${xs.length - 2}`);
const SEM = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const ddmm = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
const segundaDe = (dia: string) => somaDias(dia, -((diaParaData(dia).getDay() + 6) % 7));
/** Semana para planejar: a atual; no domingo, a que começa amanhã. */
const semanaAlvo = () => { const d = diaLocal(); return diaParaData(d).getDay() === 0 ? somaDias(d, 1) : segundaDe(d); };

// ───────────────────────── Peças comuns ─────────────────────────

type Aba = 'inicio' | 'evo' | 'tar' | 'tutor';
let abaAtual: Aba | 'sub' = 'inicio';
let emRonda = false;
let ultimaAba: Aba = 'inicio';
const voltarAba = () => { ir(ultimaAba); };

function tela(conteudo: HTMLElement, aba?: Aba) {
  document.querySelectorAll('.shbg').forEach((x) => x.remove());
  document.documentElement.classList.remove('com-ceu');
  corDoTopo('#f5f5f7');
  app.innerHTML = '';
  app.append(conteudo);
  abaAtual = aba ?? 'sub';
  if (aba) ultimaAba = aba;
  if (aba) app.append(h('div', 'fade'), dock(aba));
  window.scrollTo(0, 0);
}

function dock(aba: Aba): HTMLElement {
  const d = h('div', 'dock');
  const abas: [Aba, string, string][] = [['inicio', 'Início', 'home'], ['evo', 'Evolução', 'chart-line'], ['tar', 'Tarefas', 'checklist'], ['tutor', 'Tutor', 'message-circle']];
  d.innerHTML = `<div class="glass abas"><div class="ind"></div>${abas.map(([id, n, i]) => `<button class="aba ${id === aba ? 'on' : ''}" data-aba="${id}">${ic(i)}${n}</button>`).join('')}</div>
    <button class="glass play press" aria-label="Começar missão">${ic('player-play')}</button>`;
  const ind = $(d, '.ind');
  const pos = () => { const on = $(d, '.aba.on'); ind.style.width = on.offsetWidth + 'px'; ind.style.transform = `translateX(${on.offsetLeft - 6}px)`; };
  requestAnimationFrame(pos);
  let alvo: Aba = aba, troca = 0; // toques rápidos: vale o último
  d.querySelectorAll<HTMLButtonElement>('.aba').forEach((b) => (b.onclick = () => {
    if (b.dataset.aba === alvo) return;
    alvo = b.dataset.aba as Aba;
    d.querySelectorAll('.aba').forEach((x) => x.classList.toggle('on', x === b));
    pos(); vibrar(5);
    clearTimeout(troca);
    if (alvo !== aba) troca = window.setTimeout(() => ir(alvo), 260);
  }));
  $(d, '.play').onclick = () => { clearTimeout(troca); iniciarRonda('normal'); };
  return d;
}

function ir(aba: Aba) {
  if (aba === 'inicio') return telaInicio();
  if (aba === 'evo') return telaEvolucao();
  if (aba === 'tar') return telaTarefas();
  return telaTutor();
}

function folha(html: string): { el: HTMLElement; fechar: () => void } {
  const bg = h('div', 'shbg', `<div class="sheet2">${html}</div>`);
  document.body.append(bg);
  requestAnimationFrame(() => requestAnimationFrame(() => bg.classList.add('on')));
  const fechar = () => { bg.classList.remove('on'); setTimeout(() => bg.remove(), 400); };
  const nasceu = performance.now(); // toque duplo não pode fechar a janela que acabou de abrir
  bg.onclick = (e) => { if (performance.now() - nasceu < 400) return; if (e.target === bg || (e.target as HTMLElement).closest('[data-fechar]')) fechar(); };
  return { el: bg, fechar };
}

/** Cor da faixa do relógio nos ícones antigos (os novos já deixam o céu passar por baixo). */
function corDoTopo(cor: string) {
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', cor);
  document.documentElement.style.backgroundColor = cor;
}

/** Janelinha da lei ou sigla: nome técnico e depois a versão popular. */
function abrirVerbete(chave: string, m?: MateriaId) {
  const v = verbeteDe(chave, m);
  if (!v) return;
  folha(`<button class="fx" data-fechar aria-label="Fechar">${ic('x')}</button><div class="vb"><h3>${esc(v[0])}</h3>
    <div class="k">Nome técnico</div><p>${esc(v[1])}</p>
    <div class="mc"><p class="cap">Pense assim</p><p class="t">${esc(v[2])}</p></div></div>`).el.classList.add('meia');
}
document.addEventListener('click', (e) => {
  const g = (e.target as HTMLElement).closest?.<HTMLElement>('.gl');
  if (!g) return;
  e.preventDefault(); e.stopPropagation();
  abrirVerbete(g.dataset.gl!, g.dataset.m as MateriaId | undefined);
}, true);

/** Deslizar para a direita volta a página; deslizar a janelinha para baixo fecha. */
function gestosGerais() {
  let x0 = 0, y0 = 0, t0 = 0, topo0 = 0, alvo: HTMLElement | null = null;
  document.addEventListener('touchstart', (e) => {
    alvo = e.touches.length === 1 ? (e.target as HTMLElement) : null;
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now();
    topo0 = document.querySelector<HTMLElement>('.shbg.on:last-of-type .sheet2')?.scrollTop ?? 0;
  }, { passive: true });
  document.addEventListener('touchend', (e) => {
    const a = alvo; alvo = null;
    if (!a || Date.now() - t0 > 800) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    const fundo = document.querySelector<HTMLElement>('.shbg.on:last-of-type');
    if (fundo) {
      const s = $(fundo, '.sheet2');
      if (dy > 90 && dy > Math.abs(dx) * 1.5 && topo0 <= 0 && s.scrollTop <= 0) fundo.click();
      return;
    }
    if (dx < 70 || dx < Math.abs(dy) * 1.8 || a.closest('.tr, input, textarea')) return;
    if (document.querySelector('.q-tela') && x0 > 28) return; // na pergunta, só puxando da borda
    app.querySelector<HTMLButtonElement>('.voltar')?.click();
  }, { passive: true });
}

let toastT = 0;
function toast(t: string) {
  let e = document.getElementById('toast');
  if (!e) { e = h('div'); e.id = 'toast'; document.body.append(e); }
  e.textContent = t;
  e.classList.add('on');
  clearTimeout(toastT);
  toastT = window.setTimeout(() => e!.classList.remove('on'), 2600);
}

function voltar(fn: () => void): HTMLButtonElement {
  const b = h('button', 'voltar press', ic('chevron-left'));
  b.setAttribute('aria-label', 'Voltar');
  b.onclick = fn;
  return b;
}

/** Arquivo de calendário (.ics) com alarmes. No iPhone abre direto no app Calendário. */
function baixarIcs(nome: string, titulo: string, dia: string, hora: string, minutos: number, descricao: string, alarmes: string[]) {
  const ini = `${dia.replace(/-/g, '')}T${hora.replace(':', '')}00`;
  const fimD = new Date(`${dia}T${hora}:00`);
  fimD.setMinutes(fimD.getMinutes() + minutos);
  const p = (n: number) => String(n).padStart(2, '0');
  const fim = `${fimD.getFullYear()}${p(fimD.getMonth() + 1)}${p(fimD.getDate())}T${p(fimD.getHours())}${p(fimD.getMinutes())}00`;
  const agora = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const linhas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bizu Quest//PT', 'BEGIN:VEVENT', `UID:${nome}-${ini}@bizuquest`, `DTSTAMP:${agora}`,
    `DTSTART;TZID=America/Araguaina:${ini}`, `DTEND;TZID=America/Araguaina:${fim}`, `SUMMARY:${titulo}`, `DESCRIPTION:${descricao.replace(/,/g, '\\,')}`];
  for (const a of alarmes) linhas.push('BEGIN:VALARM', `TRIGGER:${a}`, 'ACTION:DISPLAY', `DESCRIPTION:${titulo}`, 'END:VALARM');
  linhas.push('END:VEVENT', 'END:VCALENDAR');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([linhas.join('\r\n')], { type: 'text/calendar' }));
  a.download = `${nome}.ics`;
  a.click();
}

// ───────────────────────── Abertura ─────────────────────────

function abertura() {
  const el = h('div', 'abertura');
  el.innerHTML = `<div class="lqw"><svg class="lq" viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg"><rect width="160" height="160" fill="#FF5A1F"/>
    <g class="lqb"><text x="80" y="76" text-anchor="middle" font-family="Bungee" font-size="54" textLength="96" lengthAdjust="spacingAndGlyphs" fill="#fff">BI</text><text x="80" y="128" text-anchor="middle" font-family="Bungee" font-size="54" textLength="96" lengthAdjust="spacingAndGlyphs" fill="#fff">ZU</text></g>
    <g class="lqs"><text transform="translate(139 128) rotate(-90)" font-family="-apple-system,BlinkMacSystemFont,Helvetica Neue,sans-serif" font-weight="300" font-size="17.5" textLength="94" lengthAdjust="spacing" fill="#fff">QUEST</text></g></svg></div>
    <div class="hello">Olá, ${NOME}.</div>`;
  document.body.append(el);
  const ts: number[] = [];
  const at = (ms: number, f: () => void) => ts.push(window.setTimeout(f, ms));
  const sair = () => { ts.forEach(clearTimeout); el.classList.add('sai'); setTimeout(() => el.remove(), 550); };
  el.onclick = sair;
  const comecar = () => {
    at(150, () => $(el, '.lqw').classList.add('in'));
    at(1000, () => $(el, '.lq').classList.add('open'));
    at(2600, () => $(el, '.lq').classList.remove('open'));
    at(3300, () => $(el, '.hello').classList.add('in'));
    at(4700, sair);
  };
  // Espera a fonte do logo carregar para o BIZU não aparecer com letra errada.
  Promise.race([document.fonts.load('54px Bungee'), new Promise((ok) => setTimeout(ok, 1500))]).catch(() => null).then(comecar);
}

// ───────────────────────── Início ─────────────────────────

let proxima: ItemRonda[] | null = null;
let proximaDia = '';

/** Dia marcado como plantão na semana: vira dia leve (10 questões) sozinho, uma vez. */
async function aplicarSemana() {
  const d = diaLocal();
  const plano = await kvGet<SemanaPlano | null>('semana:' + segundaDe(d), null);
  if (!plano?.dias[d]?.includes('Plantão')) return false;
  if ((await kvGet<string | null>('autoRuim', null)) === d) return true;
  const r = await diaDe(d);
  if (r.modo === 'normal' && r.feitas === 0) await modoDiaRuim();
  await kvSet('autoRuim', d);
  return true;
}

async function telaInicio() {
  const plantao = await aplicarSemana();
  const hj = await hoje();
  const c = h('div', 'pg');
  const horaTeste = new URLSearchParams(location.search).get('hora');
  const hora = horaTeste ? Number(horaTeste) : new Date().getHours();
  const saud = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
  const total = Math.max(1, Math.ceil(hj.alvo / 5));
  const feitas = Math.min(total, Math.floor(hj.feitas / 5));
  const mostrarContador = await kvGet('mostrarContador', true);
  const faltam = diasAte(DATA_PROVA);
  const passou = diaLocal() > DATA_PROVA, ehHoje = diaLocal() === DATA_PROVA;

  c.innerHTML = `
    <div class="topo"><img src="icons/icon-192.png" alt=""><span class="nome">Bizu Quest</span><div class="esp"></div>
      ${mostrarContador ? `<button class="dias-btn">${passou ? 'A prova passou' : ehHoje ? 'Hoje é a prova' : `${plural(faltam, 'dia', 'dias')} para a prova`}${ic('chevron-down')}</button>` : ''}
      <div class="prova-box"><div class="pbh">Sua prova</div>
        <div class="pr">${ic('calendar')}<div><b>Domingo, 25 de abril de 2027</b><span>${passou ? 'já passou' : ehHoje ? 'é hoje' : `${faltam === 1 ? 'falta' : 'faltam'} ${plural(faltam, 'dia', 'dias')}`}</span></div></div>
        <div class="pr">${ic('map-pin')}<div><b>Palmas, Tocantins</b><span>o local exato sai no edital de convocação</span></div></div>
        <div class="pr">${ic('clock')}<div><b>Pela manhã, 4h30 de prova</b><span>o horário exato sai no edital de convocação</span></div></div>
        <div class="pr">${ic('file-text')}<div><b>Cebraspe · 80 questões</b><span>Oficial Investigador · PC-TO</span></div></div></div>
    </div>
    <div class="heroi">
      <h2 class="lt">${saud}, ${NOME}.</h2>
      <p class="sub">${subtitulo(hj, feitas, total, plantao)}</p>
      <div class="mbarras">${Array.from({ length: total }, () => '<i><b></b></i>').join('')}</div>
    </div>`;

  const dias = c.querySelector<HTMLButtonElement>('.dias-btn');
  const box = $(c, '.prova-box');
  if (dias) {
    dias.onclick = (e) => { e.stopPropagation(); const a = !box.classList.contains('aberto'); box.classList.toggle('aberto', a); dias.classList.toggle('aberto', a); };
    c.addEventListener('click', (e) => { if (!(e.target as HTMLElement).closest('.prova-box')) { box.classList.remove('aberto'); dias.classList.remove('aberto'); } });
  }

  if (await falhouDoisDias()) c.append(cartaoFalha());
  if (QUESTOES.length === 0) c.append(h('div', 'mc', '<p class="cap">Banco vazio</p><p class="t">As questões estão sendo preparadas. Assim que chegarem, aparecem aqui.</p>'));

  // Missão: o app decide o que fazer agora.
  if (!proxima?.length || proximaDia !== diaLocal()) { proxima = QUESTOES.length ? await montarRonda('normal') : []; proximaDia = diaLocal(); }
  const missao = h('div', 'mc2');
  const nomes = [...new Set(proxima.map((i) => MV[i.q.materia].curto))];
  const revs = proxima.filter((i) => i.tipo === 'revisao').length;
  const feito = hj.restante === 0 && hj.feitas > 0;
  missao.innerHTML = hj.modo === 'folga'
    ? `<p class="cap2">Hoje é folga</p><h3>Descanso planejado.</h3><p class="s2">A sequência continua. Se der vontade, uma missão ainda conta.</p><button class="go2 press">${ic('player-play')}Fazer uma missão</button>`
    : `<p class="cap2">${feito ? 'Meta de hoje batida' : 'Sua missão agora'}</p><h3>${proxima.length ? esc(tituloMissao(nomes)) + '.' : 'Sem questões agora.'}</h3>
       <p class="s2">${proxima.length} questões · cerca de ${Math.max(2, Math.round(proxima.length * 0.8))} min${revs ? ` · ${plural(revs, 'revisão', 'revisões')}` : ''}</p>
       <button class="go2 press" ${proxima.length ? '' : 'disabled'}>${ic('player-play')}${feito ? 'Mais uma' : 'Começar'}</button>`;
  $(missao, '.go2').onclick = () => iniciarRonda('normal');
  c.append(missao);
  const ajuste = h('button', 'link', 'Dia puxado? Ajustar o dia');
  ajuste.style.cssText = 'display:block;margin:12px auto 0';
  ajuste.onclick = () => ajustarDia(hj);
  c.append(ajuste);

  // Para hoje
  const tarefas = await tarefasPendentes();
  if (tarefas.length) {
    c.append(h('h3', 'st', `Para hoje. <span>${plural(tarefas.length, 'tarefa', 'tarefas')}.</span>`));
    const g = h('div', 'grp');
    for (const t of tarefas) {
      const b = h('button', 'gi press', `<span class="gic" style="background:${t.fundo};color:${t.cor}">${ic(t.icone)}</span><div class="gt"><b>${t.titulo}</b><span>${t.sub}</span></div>${ic('chevron-right', 'ch')}`);
      b.onclick = t.abrir;
      g.append(b);
    }
    c.append(g);
  }

  // Seu dia: o que já fez hoje, por matéria
  const ts = (await db.tentativas.where('dia').equals(diaLocal()).toArray()).filter((t) => t.tipo !== 'aquecimento');
  if (ts.length) {
    c.append(h('h3', 'st', `Seu dia. <span>${plural(ts.length, 'questão', 'questões')}.</span>`));
    const tr = h('div', 'tr');
    const por = new Map<MateriaId, Tentativa[]>();
    for (const t of ts) por.set(t.materia, [...(por.get(t.materia) || []), t]);
    for (const [m, l] of por) {
      const v = MV[m], ok = l.filter((t) => t.acertou).length;
      const tile = h('div', 't2', `<span class="tic" style="color:${v.cor}">${ic(v.icone)}</span><b>${esc(v.curto)}</b><span>${ok} de ${l.length} ${ok === 1 ? 'certa' : 'certas'}</span>`);
      tile.style.background = v.fundo;
      tr.append(tile);
    }
    c.append(tr);
  }

  tela(c, 'inicio');
  montarCeu().then((ceu) => {
    if (!app.contains(c)) return;
    app.querySelector('.ceu')?.remove();
    app.prepend(ceu);
    document.documentElement.classList.add('com-ceu');
    const topo = getComputedStyle(ceu).getPropertyValue('--topo').trim();
    if (topo) { corDoTopo(topo); document.documentElement.style.setProperty('--faixa', topo); }
  });
  setTimeout(() => c.querySelectorAll('.mbarras b').forEach((b, i) => { if (i < feitas) setTimeout(() => b.classList.add('ok'), i * 140); }), 300);
}

function subtitulo(hj: Hoje, feitas: number, total: number, plantao: boolean): string {
  if (hj.dia === DATA_PROVA) return 'Hoje é dia de prova. Documento, caneta preta e calma.';
  if (hj.dia > DATA_PROVA) return 'A prova passou. Estude só se quiser.';
  if (hj.modo === 'folga') return 'Hoje é folga. A sequência continua.';
  if (hj.jogouPraFrente) return 'O resto ficou para amanhã. Sequência mantida.';
  if (hj.restante === 0 && hj.feitas > 0) return 'Dia feito. O que vier agora é lucro.';
  const base = `${feitas} de ${plural(total, 'missão feita', 'missões feitas')} hoje.`;
  if (plantao && hj.modo === 'ruim') return `Dia de plantão: meta leve. ${base}`;
  if (hj.modo === 'ruim') return `Dia leve. ${base}`;
  return base;
}

function ajustarDia(hj: Hoje) {
  const ops: [string, string, string, () => Promise<void>][] = [];
  if (hj.modo !== 'normal' || hj.jogouPraFrente) ops.push(['adjustments', 'Voltar ao normal', 'meta completa de hoje', voltarNormal]);
  else {
    ops.push(['flame', 'Dia leve', 'só 10 questões hoje; a sequência continua', modoDiaRuim]);
    if (hj.restante > 0 && hj.feitas >= 5) ops.push(['calendar', 'Jogar pra frente', 'o que falta vai para amanhã', jogarPraFrente]);
    if (hj.folgaDisponivel && hj.feitas === 0) ops.push(['calendar-week', 'Hoje é folga', '1 folga planejada por semana', modoFolga]);
  }
  const f = folha(`<div class="shh">Ajustar o dia</div>${ops.map(([i, t, s], k) => `<button class="sho" data-k="${k}">${ic(i)}<div><b>${t}</b><span>${s}</span></div></button>`).join('')}
    <button class="ghost press" style="margin-top:10px;background:#f2f2f7" data-fechar>Cancelar</button>`);
  f.el.querySelectorAll<HTMLButtonElement>('[data-k]').forEach((b) => (b.onclick = async () => { await ops[Number(b.dataset.k)][3](); vibrar(); f.fechar(); telaInicio(); }));
}

function cartaoFalha(): HTMLElement {
  const box = h('div', 'mc');
  box.innerHTML = `<p class="cap">Dois dias sem estudar. Sem bronca.</p><h3>O que mudou?</h3><p class="t">Uma ou duas linhas bastam. Pode ditar no microfone do teclado. Isso ajuda a ajustar o plano.</p>
    <textarea class="caixa" rows="3" placeholder="Ex.: plantão puxado, bebê não dormiu, evento à noite…"></textarea>
    <div style="display:flex;gap:10px;margin-top:12px"><button class="ghost press pular">Agora não</button><button class="bbtn press enviar" style="height:48px">Salvar</button></div>`;
  const ta = $<HTMLTextAreaElement>(box, 'textarea');
  $(box, '.enviar').onclick = async () => {
    await registrarRelato(ta.value.trim() || '(sem texto)');
    box.innerHTML = '<p class="cap">Anotado.</p><p class="t">Hoje vale começar leve: uma missão já conta. Se quiser, use "Ajustar o dia".</p>';
  };
  $(box, '.pular').onclick = async () => { await kvSet('perguntouFalha', diaLocal()); box.remove(); };
  return box;
}

interface Tarefa { icone: string; cor: string; fundo: string; titulo: string; sub: string; abrir: () => void }
async function tarefasPendentes(): Promise<Tarefa[]> {
  const out: Tarefa[] = [];
  const d = diaLocal();
  if (!nuvemLigada()) out.push({ icone: 'cloud', cor: '#0a84ff', fundo: '#e3f0ff', titulo: 'Ligue o backup automático', sub: 'uma vez só, 2 minutos', abrir: ligarBackup });
  if (!(await kvGet<SemanaPlano | null>('semana:' + semanaAlvo(), null)))
    out.push({ icone: 'calendar-week', cor: '#2563eb', fundo: '#e3edff', titulo: 'Conte como vai ser sua semana', sub: 'leva 1 minuto', abrir: telaSemana });
  const erros = await contarErros();
  if (erros) out.push({ icone: 'notebook', cor: '#c27c00', fundo: '#fff4e0', titulo: `Revisar ${plural(erros, 'erro', 'erros')}`, sub: 'as que você errou da última vez', abrir: () => iniciarRonda('erros') });
  let cartoes = 0;
  for (const b of BARALHOS) cartoes += (await paraHoje(b)).length;
  if (cartoes) out.push({ icone: 'cards', cor: '#0d9488', fundo: '#dcf6ee', titulo: `${plural(cartoes, 'cartão', 'cartões')} para hoje`, sub: 'siglas e lei seca, 2 minutos', abrir: telaTarefas });
  const sim = await kvGet<{ data: string; hora: string } | null>('simulado', null);
  if (!sim || sim.data < d) out.push({ icone: 'clipboard-check', cor: '#7c3aed', fundo: '#efe9ff', titulo: 'Marque a data do simulado', sub: '80 questões, como na prova', abrir: telaSimulado });
  if (!(await redacaoDaSemana())) out.push({ icone: 'pencil', cor: '#e11d48', fundo: '#ffe4ec', titulo: 'Marque o dia da redação', sub: '15 linhas, tema da semana', abrir: telaRedacao });
  return out;
}

async function contarErros() {
  return (await db.cartoes.toArray()).filter((x) => !x.ultimoAcerto && QUESTAO.has(x.qid)).length;
}

// ───────────────────────── Missão (perguntas) ─────────────────────────

interface EstadoCard {
  item: ItemRonda; escolha: number | null; respondida: boolean; tentativaId?: number; marca: Marca;
  ms: number; inicio: number; voltou: number; abriuTexto: boolean; socorro?: boolean;
}

async function iniciarRonda(tipo: TipoRonda, so?: MateriaId) {
  let itens = tipo === 'normal' && !so && proxima?.length ? proxima : await montarRonda(tipo, 5, so);
  proxima = null;
  if (!itens.length) { toast(tipo === 'erros' ? 'Nenhum erro pendente. Bom sinal.' : so ? 'Você zerou essa matéria por enquanto. Ela volta em alguns dias.' : 'Sem questões disponíveis agora.'); return; }
  const n = await kvGet<number>('rondas', 0);
  await kvSet('rondas', n + 1);
  const pularAquec = tipo === 'erros' || !!so || (await kvGet('semAquecimento', false));
  if (pularAquec) return rodarRonda(itens, tipo, so);
  if (n % 2 === 0) return aquecimentoContas(() => rodarRonda(itens, tipo, so));
  const q = await questaoAquecimento(new Set(itens.map((i) => i.q.id)));
  if (!q) return aquecimentoContas(() => rodarRonda(itens, tipo, so));
  itens = [{ q, tipo: 'aquecimento' }, ...itens];
  return rodarRonda(itens, tipo, so);
}

function aquecimentoContas(depois: () => void) {
  const contas = gerarContas(1);
  let i = 0;
  const t = h('div', 'q-tela');
  tela(t);
  emRonda = true;
  const mostrar = () => {
    const c = contas[i];
    const t0 = performance.now();
    t.innerHTML = `
      <div class="q-topo"><button class="voltar press sair" aria-label="Sair">${ic('x')}</button><div class="prog">${contas.map((_, j) => `<i class="${j < i ? 'on' : ''}"></i>`).join('')}</div><button class="link pular">Pular</button></div>
      <div class="aq">
        <p class="ckind">Aquecimento · ${esc(c.tipo)}</p>
        <div class="aq-conta">${esc(c.pergunta)}</div>
        <input class="aq-input" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="?" />
        <div class="fb"></div>
      </div>
      <div class="rodape"><button class="bbtn press ok">Conferir</button></div>`;
    const inp = $<HTMLInputElement>(t, '.aq-input');
    const fb = $(t, '.fb');
    const ok = $<HTMLButtonElement>(t, '.ok');
    $(t, '.sair').onclick = () => { emRonda = false; telaInicio(); };
    $(t, '.pular').onclick = depois;
    setTimeout(() => inp.focus(), 50);
    let conferido = false, conferidoEm = 0;
    const conferir = async () => {
      if (conferido && performance.now() - conferidoEm < 400) return;
      if (conferido) { i++; if (i < contas.length) mostrar(); else depois(); return; }
      if (inp.value.trim() === '') return;
      conferido = true; conferidoEm = performance.now();
      const certo = Number(inp.value.replace(',', '.')) === c.resposta;
      await db.contas.add({ at: Date.now(), dia: diaLocal(), tipo: c.tipo, acertou: certo, ms: performance.now() - t0 });
      vibrar(certo ? 10 : 30);
      fb.innerHTML = `<div class="mc"><p class="cap">${certo ? 'Isso.' : `Era ${c.resposta}.`} Como pensar</p><p class="t">${esc(c.dica)}</p></div>`;
      inp.disabled = true;
      ok.textContent = i + 1 < contas.length ? 'Próxima' : 'Bora pras questões';
    };
    ok.onclick = conferir;
    inp.onkeydown = (e) => { if (e.key === 'Enter') conferir(); };
  };
  mostrar();
}

function rodarRonda(itens: ItemRonda[], tipo: TipoRonda, so?: MateriaId) {
  const novoEstado = (item: ItemRonda): EstadoCard => ({ item, escolha: null, respondida: false, marca: null, ms: 0, inicio: 0, voltou: 0, abriuTexto: false });
  const estados = itens.map(novoEstado);
  let idx = 0;
  let virado = false;
  let girar = false; // anima só quando vira o cartão
  let trocouEm = 0; // toque duplo: o segundo toque não pode cair no botão que acabou de nascer
  const t = h('div', 'q-tela');
  tela(t);
  emRonda = true;

  // Cronômetro pausa quando o app sai da tela (interrupções do dia a dia não contam).
  const pausar = () => { const e = estados[idx]; if (e && !e.respondida && e.inicio) { e.ms += performance.now() - e.inicio; e.inicio = 0; } };
  const retomar = () => { const e = estados[idx]; if (e && !e.respondida && !e.inicio) e.inicio = performance.now(); };
  const onVis = () => (document.hidden ? pausar() : retomar());
  document.addEventListener('visibilitychange', onVis);
  const sair = () => { document.removeEventListener('visibilitychange', onVis); emRonda = false; telaInicio(); };

  const render = () => {
    const e = estados[idx];
    const q = e.item.q;
    const mv = MV[q.materia];
    if (!e.respondida && !e.inicio) e.inicio = performance.now();
    const reais = estados.filter((s) => s.item.tipo !== 'aquecimento' && !s.socorro);
    const numReal = estados.slice(0, idx + 1).filter((s) => s.item.tipo !== 'aquecimento' && !s.socorro).length;
    const ehAquec = e.item.tipo === 'aquecimento';
    const tag = e.item.rotulo ? e.item.rotulo : ehAquec ? 'aquecimento' : e.item.tipo === 'revisao' ? 'revisão' : e.item.tipo === 'erros' ? 'caderno de erros' : '';

    t.innerHTML = `
      <div class="q-topo"><button class="voltar press sair" aria-label="Sair da missão">${ic('x')}</button>
        <div class="prog">${estados.map((s, j) => `<i class="${s.socorro ? 'soc' : s.respondida ? (s.escolha === s.item.q.correta ? 'ok' : 'no') : j === idx ? 'on' : ''}"></i>`).join('')}</div>
        <span class="q-cont">${ehAquec ? 'aquec.' : `${numReal} de ${reais.length}`}</span></div>
      <div class="flip"><div class="face selecionavel ${girar ? 'gira' : ''} ${virado ? 'verso' : 'frente'}">${virado ? '' : `
          <div class="chips-q"><span class="chip" style="background:${mv.fundo};color:${mv.cor}">${ic(mv.icone)}${esc(MATERIA[q.materia].nome)}</span>${tag ? `<span class="chip cinza">${tag}</span>` : ''}</div>
          ${q.texto ? `<button class="ver-texto">${ic('file-text')}Ler o texto${q.texto.titulo ? ` · ${esc(q.texto.titulo)}` : ''}</button>` : ''}
          ${q.saiba ? `<div class="mc saiba"><p class="cap">Antes, saiba isto</p><p class="t">${lig(q.saiba, q.materia)}</p></div>` : ''}
          <div class="qtext">${parL(q.enunciado, q.materia)}</div>
          <div class="alts">${q.alternativas.map((a, i) => {
            let cls = 'alt';
            if (e.respondida) cls += i === q.correta ? ' ok' : i === e.escolha ? ' no' : ' dim';
            else if (i === e.escolha) cls += ' sel';
            return `<button class="${cls}" data-i="${i}"><b>${LETRAS[i]}</b><span>${e.respondida || a.length > 40 ? lig(a, q.materia) : esc(a)}</span></button>`;
          }).join('')}</div>
          <div class="fonte">${esc(fonteTexto(q.fonte))}</div>`}
      </div></div>
      <div class="rodape"></div>`;
    $(t, '.sair').onclick = () => {
      if (estados.some((s) => s.respondida) && estados.some((s) => !s.respondida) && !confirm('Sair da missão? As respostas já dadas ficam salvas.')) return;
      sair();
    };
    t.querySelector('.ver-texto')?.addEventListener('click', () => { e.abriuTexto = true; abrirTexto(q); });
    t.querySelectorAll<HTMLButtonElement>('.alt').forEach((b) => (b.onclick = () => {
      if (e.respondida) return;
      e.escolha = Number(b.dataset.i);
      vibrar(5);
      t.querySelectorAll('.alt').forEach((x) => x.classList.toggle('sel', x === b));
      $<HTMLButtonElement>(t, '.responder').disabled = false;
    }));
    girar = false;
    if (virado) $(t, '.verso').append(montarVerso(e));

    const rod = $(t, '.rodape');
    if (!e.respondida) {
      const b = h('button', 'bbtn press responder', 'Responder');
      b.disabled = e.escolha === null;
      b.onclick = responder;
      if (!ehDidatica(q.id)) {
        const s = h('button', 'socorro press', ic('alert-triangle'));
        s.setAttribute('aria-label', 'Socorro: não sei nada deste assunto');
        s.onclick = socorro;
        rod.append(s);
      }
      rod.append(b);
    } else {
      const ver = h('button', 'ghost press', virado ? 'Ver questão' : 'Ver o porquê');
      ver.style.cssText = 'flex:1;height:52px;border-radius:26px';
      ver.onclick = () => { if (virado) e.voltou++; virado = !virado; girar = true; render(); };
      const prox = h('button', 'bbtn press', idx + 1 < estados.length ? 'Próxima' : 'Terminar');
      prox.style.flex = '1.3';
      prox.onclick = proximaQ;
      rod.append(ver, prox);
    }
    ligarGestos($(t, '.flip'));
  };

  const responder = async () => {
    const e = estados[idx];
    if (e.escolha === null || e.respondida) return;
    pausar();
    e.respondida = true;
    const acertou = e.escolha === e.item.q.correta;
    vibrar(acertou ? 15 : [20, 60, 20]);
    e.tentativaId = await registrarResposta({ q: e.item.q, escolha: e.escolha, ms: e.ms, marca: null, voltou: 0, abriuTexto: e.abriuTexto, tipo: e.item.tipo });
    virado = true; girar = true;
    trocouEm = performance.now();
    render();
  };

  const socorro = () => {
    const e = estados[idx];
    const f = folha(`<div class="soc-ic">${ic('alert-triangle')}</div><div class="vb" style="text-align:center"><h3>Não sabe nada disso?</h3>
      <p>Vou te ensinar <b>${esc(e.item.q.topico)}</b> do zero, com perguntas fáceis misturadas nas próximas missões. Depois esta volta, e não conta como erro.</p></div>
      <button class="bbtn press sim" style="margin-top:16px">Me ensina</button><button class="ghost press" style="margin-top:8px;background:#f2f2f7" data-fechar>Vou tentar</button>`);
    $<HTMLButtonElement>(f.el, '.sim').onclick = async (ev) => {
      (ev.currentTarget as HTMLButtonElement).disabled = true;
      if (e.socorro || e.respondida) return;
      pausar();
      e.socorro = true;
      const n = await pedirSocorro(e.item.q.id);
      if (e.item.tipo !== 'aquecimento') { // entra outra no lugar, para a missão continuar com 5
        const outra = (await montarRonda(tipo, estados.length + 5, so)).find((i) => i.tipo !== 'socorro' && !estados.some((s) => s.item.q.id === i.q.id));
        if (outra) estados.push(novoEstado(outra));
      }
      salvarNaNuvem(true);
      f.fechar();
      vibrar(10);
      toast(`Anotado. ${plural(n, 'pergunta', 'perguntas')} para te ensinar.`);
      proximaQ();
    };
  };

  const proximaQ = async () => {
    if (performance.now() - trocouEm < 400) return;
    trocouEm = performance.now();
    const e = estados[idx];
    if (e.tentativaId && e.voltou) db.tentativas.update(e.tentativaId, { voltou: e.voltou });
    if (idx + 1 < estados.length) { idx++; virado = false; render(); return; }
    document.removeEventListener('visibilitychange', onVis);
    await fimDeRonda(estados, so);
  };

  function montarVerso(e: EstadoCard): HTMLElement {
    const q = e.item.q;
    const acertou = e.escolha === q.correta;
    const box = h('div');
    box.innerHTML = `
      <div class="res"><div class="okb ${acertou ? 'ok' : 'no'}">${ic(acertou ? 'check' : 'alert-triangle')}</div><div><b>${acertou ? 'Correta' : 'Não foi dessa vez'}</b><span>${acertou ? `Letra ${LETRAS[q.correta]}` : `Você marcou ${LETRAS[e.escolha!]} · a certa é ${LETRAS[q.correta]}`}</span></div></div>
      <div class="sec primeira" style="margin-top:14px"><div class="k">Por quê</div><div class="v forte">${lig(q.logica.regra, q.materia)}</div></div>
      <div class="sec"><div class="k">Pense assim</div><div class="v">${parL(q.logica.raciocinio, q.materia)}</div></div>
      ${q.logica.pegadinha ? `<div class="sec"><div class="k cuidado">Cuidado</div><div class="v">${lig(q.logica.pegadinha, q.materia)}</div></div>` : ''}
      ${q.logica.maisDetalhes || q.logica.base ? `<details class="mais"><summary>Ver mais</summary>${q.logica.maisDetalhes ? parL(q.logica.maisDetalhes, q.materia) : ''}${q.logica.base ? `<p>Base: ${lig(q.logica.base, q.materia)}</p>` : ''}</details>` : ''}
      <button class="marca"><span>${acertou ? 'Foi chute' : 'Eu tinha certeza'}</span><span class="sw ${e.marca ? 'on' : ''}"></span></button>
      <div class="fonte">${esc(fonteTexto(q.fonte))} · ${esc(q.topico)}</div>`;
    const marcaVal: Marca = acertou ? 'chutei' : 'certeza';
    const mais = box.querySelector<HTMLDetailsElement>('.mais'); // ao abrir, traz o texto para a tela
    mais?.addEventListener('toggle', () => { if (mais.open) mais.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    $(box, '.marca').onclick = async () => {
      e.marca = e.marca ? null : marcaVal;
      $(box, '.sw').classList.toggle('on', !!e.marca);
      if (e.tentativaId) await marcarDepois(e.tentativaId, e.marca);
      vibrar(5);
    };
    return box;
  }

  function ligarGestos(el: HTMLElement) {
    let x0 = 0, y0 = 0, ativo = false;
    el.addEventListener('touchstart', (ev) => { x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY; ativo = true; }, { passive: true });
    el.addEventListener('touchend', (ev) => {
      if (!ativo) return;
      ativo = false;
      const dx = ev.changedTouches[0].clientX - x0, dy = ev.changedTouches[0].clientY - y0;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
      const e = estados[idx];
      if (!e.respondida || x0 <= 28) return;
      if (dx > 0 && virado) { e.voltou++; virado = false; girar = true; render(); }
      else if (dx < 0 && !virado) { virado = true; girar = true; render(); }
      else if (dx < 0 && virado) proximaQ();
    }, { passive: true });
  }

  render();
}

function abrirTexto(q: Questao) {
  folha(`<div class="shh">${esc(q.texto?.titulo || 'Texto')}</div><div class="texto-corpo selecionavel">${parL(q.texto?.texto || '', q.materia)}</div>
    <button class="ghost press" style="background:#f2f2f7" data-fechar>Fechar</button>`);
}

async function fimDeRonda(estados: EstadoCard[], so?: MateriaId) {
  const reais = estados.filter((e) => e.item.tipo !== 'aquecimento' && !e.socorro);
  const res: ResultadoRonda[] = reais.map((e) => ({ qid: e.item.q.id, acertou: e.escolha === e.item.q.correta, marca: e.marca, tipo: e.item.tipo }));
  const hj = await hoje();
  const frases = await frasesFimDeRonda(res, hj, await sequencia());
  await atualizarProntidaoHoje();
  salvarNaNuvem(true);
  emRonda = false;
  const total = Math.max(1, Math.ceil(hj.alvo / 5));
  const feitas = Math.min(total, Math.floor(hj.feitas / 5));
  const c = h('div', 'pg fim');
  c.innerHTML = `
    <div class="mc2"><svg class="gico" viewBox="0 0 24 24" fill="none" stroke="url(#gg)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF8A50"/><stop offset=".4" stop-color="#FF5AA0"/><stop offset=".7" stop-color="#C084FC"/><stop offset="1" stop-color="#60A5FA"/></linearGradient></defs><circle cx="12" cy="12" r="9"/><path d="M9 12l2 2l4 -4"/></svg>
      <h3>Missão concluída.</h3>${frases.map((f) => `<p class="s2">${esc(f)}</p>`).join('')}</div>
    <p class="sub" style="margin-top:30px">${feitas >= total ? 'Dia feito. O que vier agora é lucro.' : `${feitas} de ${plural(total, 'missão feita', 'missões feitas')} hoje.${total - feitas === 1 ? ' Mais uma e o dia está feito.' : ''}`}</p>
    <div class="mbarras">${Array.from({ length: total }, () => '<i><b></b></i>').join('')}</div>
    <div class="rodape col"><button class="bbtn press mais">Próxima missão</button><button class="agora-nao">Agora não</button></div>`;
  $(c, '.mais').onclick = () => iniciarRonda('normal', so);
  $(c, '.agora-nao').onclick = () => telaInicio();
  tela(c);
  setTimeout(() => c.querySelectorAll('.mbarras b').forEach((b, i) => { if (i < feitas) setTimeout(() => b.classList.add('ok'), i * 140); }), 500);
}

// ───────────────────────── Evolução ─────────────────────────

const estado = (feitas: number, acertos: number): [string, string] => {
  if (feitas < 5) return ['Novo', '#8a8a95'];
  const r = acertos / feitas;
  return r >= 0.75 ? ['Forte', '#18a058'] : r >= 0.55 ? ['Médio', '#8a8a95'] : ['Atenção', '#d98a00'];
};
function fatias(ts: Tentativa[]): Fatia[] {
  return [
    { rotulo: 'Certas', v: ts.filter((t) => t.acertou && t.marca !== 'chutei').length, cor: COR.certa },
    { rotulo: 'Erradas', v: ts.filter((t) => !t.acertou).length, cor: COR.errada },
    { rotulo: 'Chutes que deram certo', v: ts.filter((t) => t.acertou && t.marca === 'chutei').length, cor: COR.chute },
  ];
}

async function telaEvolucao() {
  const p = await painel();
  const todas = (await db.tentativas.toArray()).filter((t) => t.tipo !== 'aquecimento');
  const bons = await diasBons();
  const nv = nivelDe(bons);
  const seq = await sequencia();
  const histNota = Object.entries(await kvGet<Record<string, number>>('historicoNota', {})).sort().slice(-14).map(([, v]) => v);
  const c = h('div', 'pg');
  const libera = p.totalFeitas < 30;
  const passa = p.notaHoje >= 40;
  const ini = NIVEIS[nv.i][1];
  const pct = nv.prox === null ? 100 : Math.round(((bons - ini) / (nv.prox - ini)) * 100);

  c.innerHTML = `
    <h2 class="lt" style="margin-top:32px">Evolução.</h2>
    <p class="sub">Nível ${nv.i + 1} · ${nv.nome}</p>
    <div class="mc2" style="margin-top:24px"><p class="cap2">Se a prova fosse hoje</p>
      ${libera
        ? `<h3 style="font-size:24px">Responda mais ${30 - p.totalFeitas} questões.</h3><p class="s2">Com 30 respostas o app já consegue estimar sua nota.</p>`
        : `<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px"><div><h3 style="font-size:40px;margin-top:6px">${p.notaHoje} <span style="font-size:18px;color:rgba(255,255,255,.6);font-weight:600">de 80</span></h3>
           <p class="s2" style="color:${passa ? '#7CF0A8' : '#FFC56B'}">${passa ? 'Passaria. O corte é 40.' : `Faltam ${40 - p.notaHoje} para o corte de 40.`}</p></div>${minilinha(histNota)}</div>`}
    </div>
    <div class="grp" style="padding:16px">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:15px">Nível ${nv.i + 1} <span style="font-weight:500;color:#86868b">de 10</span></b><span style="font-size:13px;color:#86868b">${ic('flame')} ${plural(seq, 'dia seguido', 'dias seguidos')}</span></div>
      <div class="nivel-barra"><i></i></div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;gap:8px"><p style="font-size:13px;color:#86868b">${nv.prox === null ? 'Nível máximo. Agora é manter.' : `Faltam ${plural(nv.prox - bons, 'dia bom', 'dias bons')} para o nível ${nv.i + 2}.`}</p><button class="link como">Como funciona ›</button></div>
    </div>
    <h3 class="st">Acertos e erros.</h3>
    <div class="segc"><button class="on" data-p="7">Semana</button><button data-p="30">Mês</button><button data-p="0">Tudo</button></div>
    <div class="grp rosca-wrap"><div class="rosca"></div><div class="leg"></div></div>
    <h3 class="st">Questões por dia.</h3>
    <div class="grp" style="padding:16px"><div class="col-info"></div><div class="cols"></div></div>
    <h3 class="st">Matérias.</h3>
    <p class="nota-peq">Toque numa matéria para abrir.</p>
    <div class="grp mats" style="padding:2px 14px"></div>`;
  $(c, '.como').onclick = () => explicarNiveis(bons, nv.i);

  const desenharRosca = (dias: number) => {
    const desde = dias ? Date.now() - dias * 86400000 : 0;
    const ts = todas.filter((t) => t.at >= desde);
    const f = fatias(ts);
    rosca($(c, '.rosca'), f, String(ts.length), ts.length === 1 ? 'questão' : 'questões');
    legenda($(c, '.leg'), f);
  };
  c.querySelectorAll<HTMLButtonElement>('.segc button').forEach((b) => (b.onclick = () => {
    c.querySelectorAll('.segc button').forEach((x) => x.classList.toggle('on', x === b));
    desenharRosca(Number(b.dataset.p));
  }));

  // Últimos 14 dias
  const d0 = diaLocal();
  const dias: DiaCol[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = somaDias(d0, -i);
    const ts = todas.filter((t) => t.dia === d);
    const dt = diaParaData(d);
    dias.push({ rotulo: SEM[dt.getDay()], data: ddmm(d), letra: SEM[dt.getDay()][0], total: ts.length, certas: ts.filter((t) => t.acertou).length, meta: (await diaDe(d)).meta || 1 });
  }
  const metaHoje = (await diaDe(d0)).meta || 25;

  const mats = $(c, '.mats');
  const lista = [...p.porMateria].sort((a, b) => MATERIA[b.m].naProva - MATERIA[a.m].naProva);
  for (const s of lista) {
    const v = MV[s.m];
    const [st, stc] = estado(s.feitas, s.acertos);
    const r = h('button', 'rowi press');
    r.innerHTML = `<div class="ic-m" style="background:${v.fundo};color:${v.cor}">${ic(v.icone)}</div><div style="flex:1;min-width:0"><div class="t">${esc(MATERIA[s.m].nome)}</div>
      <div class="barra2">${s.feitas ? `<i style="width:${(s.acertos / s.feitas) * 100}%;background:${COR.certa}"></i><i style="width:${((s.feitas - s.acertos) / s.feitas) * 100}%;background:${COR.errada}"></i>` : ''}</div>
      <div class="s" style="margin-top:4px">${s.feitas ? `${s.acertos} ${s.acertos === 1 ? 'certa' : 'certas'} de ${s.feitas}` : `ainda não começou · ${MATERIA[s.m].naProva} na prova`}</div></div>
      <div style="font-size:13px;font-weight:600;color:${stc};margin-left:8px">${st}</div>${ic('chevron-right', 'ch')}`;
    r.onclick = () => telaMateria(s.m);
    mats.append(r);
  }

  tela(c, 'evo');
  setTimeout(() => ($(c, '.nivel-barra i').style.width = pct + '%'), 50);
  desenharRosca(7);
  colunas($(c, '.cols'), $(c, '.col-info'), dias, metaHoje);
}

function explicarNiveis(bons: number, atual: number) {
  folha(`<div class="shh">Como funcionam os níveis</div>
    <p style="font-size:15px;line-height:1.45;margin:4px 6px 0">Você sobe de nível juntando <b>dias bons</b>. Dia bom é o dia em que você fez <b>10 questões ou mais</b>, ou usou a <b>folga planejada</b>. O nível <b>nunca desce</b>.</p>
    <div class="grp" style="background:#f5f5f7;margin-top:14px">${NIVEIS.map(([n, d], i) => {
      const cur = i === atual, done = i < atual;
      return `<div class="gi" style="${cur ? 'background:#fff' : ''}"><span class="gic" style="background:${cur ? '#1d1d1f' : done ? '#e8f8ed' : '#ececf0'};color:${cur ? '#fff' : done ? '#34c759' : '#86868b'};font-size:14px;font-weight:700">${done ? ic('check') : i + 1}</span><div class="gt"><b>${n}</b><span>${d === 0 ? 'começo' : d + ' dias bons'}${cur ? ` · você está aqui (${bons})` : ''}</span></div></div>`;
    }).join('')}</div>
    <button class="bbtn press" style="margin-top:12px" data-fechar>Entendi</button>`);
}

async function telaMateria(m: MateriaId) {
  const ts = (await db.tentativas.where('materia').equals(m).toArray()).filter((t) => t.tipo !== 'aquecimento');
  const v = MV[m], mat = MATERIA[m];
  const ok = ts.filter((t) => t.acertou).length;
  const [st, stc] = estado(ts.length, ok);
  // Semanas (blocos de 7 dias terminando hoje), da mais antiga para a atual
  const semanas: number[] = [];
  const rot: string[] = [];
  for (let k = 5; k >= 0; k--) {
    const fim = Date.now() - k * 7 * 86400000, ini = fim - 7 * 86400000;
    const s = ts.filter((t) => t.at > ini && t.at <= fim);
    if (s.length) { semanas.push(Math.round((10 * s.filter((t) => t.acertou).length) / s.length)); rot.push(k === 0 ? 'esta' : `há ${k} sem.`); }
  }
  const sobe = semanas.length >= 2 ? semanas[semanas.length - 1] - semanas[0] : null;
  const c = h('div', 'pg');
  c.append(voltar(telaEvolucao));
  const corpo = h('div');
  corpo.innerHTML = `
    <div style="display:flex;align-items:center;gap:12px;margin-top:16px"><div class="ic-m" style="width:48px;height:48px;font-size:24px;background:${v.fundo};color:${v.cor}">${ic(v.icone)}</div>
      <div><h2 class="lt" style="font-size:30px">${esc(mat.nome)}</h2><div style="font-size:14px;color:#86868b;margin-top:2px"><span style="color:${stc};font-weight:600">${st}</span> · ${plural(ts.length, 'questão feita', 'questões feitas')} · ${mat.naProva} na prova</div></div></div>
    <div class="stiles"><div class="stile"><b>${ok}</b><span>${ok === 1 ? 'certa' : 'certas'}</span></div><div class="stile"><b>${ts.length - ok}</b><span>${ts.length - ok === 1 ? 'errada' : 'erradas'}</span></div>
      <div class="stile"><b>${sobe === null ? QUESTOES.filter((q) => q.materia === m).length : (sobe >= 0 ? '+' : '') + sobe}</b><span>${sobe === null ? 'no banco' : `em ${semanas.length} sem.`}</span></div></div>
    <h3 class="st">Certas e erradas.</h3>
    <div class="grp rosca-wrap"><div class="rosca"></div><div class="leg"></div></div>
    <h3 class="st">Sua evolução.</h3>
    <div class="grp" style="padding:16px"><div style="font-size:13px;color:#86868b">De cada 10 questões, quantas você acerta</div><div class="linha-g" style="margin-top:10px"></div></div>
    <h3 class="st assuntos-t">Por assunto.</h3><div class="grp assuntos" style="padding:4px 14px"></div>
    <h3 class="st erros-t">Últimos erros.</h3><div class="grp erros" style="padding:4px 14px"></div>`;
  c.append(corpo);
  const rod = h('div', 'rodape', `<button class="bbtn press">${ic('player-play')}Treinar ${esc(v.curto)}</button>`);
  $(rod, 'button').onclick = () => iniciarRonda('normal', m);
  c.append(rod);

  if (semanas.length >= 2) linha($(c, '.linha-g'), semanas, rot, v.cor);
  else $(c, '.linha-g').innerHTML = '<p style="font-size:14px;color:#6e6e73">O gráfico aparece com 2 semanas estudando esta matéria.</p>';

  // Por assunto
  const por = new Map<string, [number, number]>();
  for (const t of ts) {
    const nome = QUESTAO.get(t.qid)?.topico || 'Outros';
    const x = por.get(nome) || [0, 0];
    x[t.acertou ? 0 : 1]++;
    por.set(nome, x);
  }
  const ass = [...por.entries()].sort((a, b) => b[1][0] + b[1][1] - (a[1][0] + a[1][1])).slice(0, 8);
  $(c, '.assuntos-t').innerHTML = `Por assunto. <span>${plural(por.size, 'assunto', 'assuntos')}.</span>`;
  if (!ass.length) { $(c, '.assuntos-t').remove(); $(c, '.assuntos').remove(); }
  else $(c, '.assuntos').innerHTML = ass.map(([n, [o, e]]) => {
    const [s2, c2] = estado(o + e, o);
    return `<div class="rowi" style="display:block"><div style="display:flex;justify-content:space-between;gap:8px"><span class="t" style="font-size:14px">${esc(n)}</span><span style="font-size:13px;font-weight:600;color:${c2}">${s2}</span></div>
      <div class="barra2" style="height:6px;margin-top:7px"><i style="width:${(o / (o + e)) * 100}%;background:${COR.certa}"></i><i style="width:${(e / (o + e)) * 100}%;background:${COR.errada}"></i></div><div class="s" style="margin-top:4px">${o} ${o === 1 ? 'certa' : 'certas'} · ${e} ${e === 1 ? 'errada' : 'erradas'}</div></div>`;
  }).join('');

  // Últimos erros
  const erros = (await db.cartoes.toArray()).filter((x) => !x.ultimoAcerto && QUESTAO.get(x.qid)?.materia === m).slice(0, 5);
  if (!erros.length) { $(c, '.erros-t').remove(); $(c, '.erros').remove(); }
  else for (const x of erros) {
    const q = QUESTAO.get(x.qid)!;
    const r = h('button', 'rowi');
    r.innerHTML = `<div class="ic-m" style="background:#fff4e0;color:#d98a00;width:36px;height:36px;border-radius:12px;font-size:17px">${ic('alert-triangle')}</div><div style="flex:1;min-width:0"><div class="t" style="font-size:14px;font-weight:500">${esc(q.topico)}</div><div class="s">${esc(q.enunciado.slice(0, 70))}…</div></div><span style="font-size:13px;font-weight:600;color:#FF5A1F">Ver</span>`;
    r.onclick = () => verErro(q);
    $(c, '.erros').append(r);
  }

  tela(c);
  const f = fatias(ts);
  rosca($(c, '.rosca'), f, String(ts.length), ts.length === 1 ? 'questão' : 'questões');
  legenda($(c, '.leg'), f);
}

function verErro(q: Questao) {
  folha(`<div class="shh">${esc(q.topico)}</div><div class="selecionavel" style="padding:0 6px">
    <div class="qtext" style="margin-top:0">${parL(q.enunciado, q.materia)}</div>
    <div class="alt ok" style="margin-top:12px"><b>${LETRAS[q.correta]}</b><span>${lig(q.alternativas[q.correta], q.materia)}</span></div>
    <div class="sec primeira" style="margin-top:14px"><div class="k">Por quê</div><div class="v forte">${lig(q.logica.regra, q.materia)}</div></div>
    <div class="sec"><div class="k">Pense assim</div><div class="v">${lig(q.logica.raciocinio, q.materia)}</div></div>
    <div class="sec"><div class="k cuidado">Cuidado</div><div class="v">${lig(q.logica.pegadinha, q.materia)}</div></div></div>
    <button class="ghost press" style="margin-top:14px;background:#f2f2f7" data-fechar>Fechar</button>`);
}

// ───────────────────────── Tarefas ─────────────────────────

interface SemanaPlano { dias: Record<string, string[]>; texto: string }
const OPCOES_DIA = ['Plantão', 'Pós-plantão', 'Entregas', 'Evento', 'Livre'];

async function redacaoDaSemana(): Promise<boolean> {
  const seg = segundaDe(diaLocal());
  const marcada = await kvGet<string | null>('redacaoDia', null);
  if (marcada && marcada >= seg) return true;
  return (await db.redacoes.where('dia').aboveOrEqual(seg).count()) > 0;
}

async function telaTarefas() {
  const c = h('div', 'pg');
  const plano = await kvGet<SemanaPlano | null>('semana:' + semanaAlvo(), null);
  c.innerHTML = `<h2 class="lt" style="margin-top:32px">Tarefas.</h2>`;
  const top = h('div', 'mc2');
  top.style.marginTop = '22px';
  top.innerHTML = plano
    ? `<p class="cap2">Sua semana</p><h3>Semana contada.</h3><p class="s2">Dia de plantão vira dia leve sozinho. Mudou algo? Ajuste.</p><button class="go2 press">${ic('calendar-week')}Ver semana</button>`
    : `<p class="cap2">Comece por aqui</p><h3>Conte como vai ser sua semana.</h3><p class="s2">Leva 1 minuto. O app ajusta as missões em volta.</p><button class="go2 press">${ic('microphone')}Contar agora</button>`;
  $(top, '.go2').onclick = telaSemana;
  c.append(top);

  c.append(h('h3', 'st', 'Também hoje.'));
  const g = h('div', 'grp');
  const sim = await kvGet<{ data: string; hora: string } | null>('simulado', null);
  const red = await kvGet<string | null>('redacaoDia', null);
  const erros = await contarErros();
  const linhas: [string, string, string, string, string, () => void][] = [
    ['clipboard-check', '#7c3aed', '#efe9ff', 'Simulado', sim && sim.data >= diaLocal() ? `marcado: ${dataCurta(sim.data)}, ${sim.hora}` : 'marque a data', telaSimulado],
    ['pencil', '#e11d48', '#ffe4ec', 'Redação', red && red >= diaLocal() ? `marcada: ${dataCurta(red)}` : 'marque o dia', telaRedacao],
  ];
  if (erros) linhas.push(['notebook', '#c27c00', '#fff4e0', 'Caderno de erros', `${plural(erros, 'questão', 'questões')} para revisar`, telaErros]);
  for (const [i, cor, fundo, t, s, fn] of linhas) {
    const b = h('button', 'gi press', `<span class="gic" style="background:${fundo};color:${cor}">${ic(i)}</span><div class="gt"><b>${t}</b><span>${s}</span></div>${ic('chevron-right', 'ch')}`);
    b.onclick = fn;
    g.append(b);
  }
  c.append(g);

  let due = 0;
  const tr = h('div', 'tr');
  for (const b of BARALHOS) {
    const n = (await paraHoje(b)).length;
    due += n;
    const t = h('button', 't2 press', `<span class="tic" style="color:${b.cor}">${ic(b.icone)}</span><b>${esc(b.nome)}</b><span>${esc(b.legenda)}<br>${n ? `${n} para hoje` : 'em dia'}</span>`);
    t.style.background = b.fundo;
    t.onclick = () => abrirBaralho(b);
    tr.append(t);
  }
  c.append(h('h3', 'st', `Cartões. <span>${due ? `${due} para hoje.` : 'Em dia.'}</span>`), h('p', 'sub', 'Revisão rápida de lei seca e siglas. 2 minutos cada.'), tr);

  const agenda: [string, string, string][] = [];
  if (sim && sim.data >= diaLocal()) agenda.push([sim.data, 'Simulado', `${sim.hora} · 80 questões · 4h30`]);
  if (red && red >= diaLocal()) agenda.push([red, 'Redação', `tema: ${temaDaSemana(red)}`]);
  if (agenda.length) {
    agenda.sort();
    c.append(h('h3', 'st', 'Agenda.'));
    c.append(h('div', 'grp', agenda.map(([d, t, s]) => `<div class="gi"><div class="dtag"><span>${SEM[diaParaData(d).getDay()].toUpperCase()}</span><b>${Number(d.slice(8, 10))}</b></div><div class="gt"><b>${t}</b><span>${esc(s)}</span></div></div>`).join('')));
  }

  const aj = h('div', 'grp');
  aj.style.marginTop = '40px';
  const ba = h('button', 'gi press', `<span class="gic" style="background:#ececf0;color:#55555f">${ic('settings')}</span><div class="gt"><b>Ajustes e backup</b><span>contagem, aquecimento, salvar seus dados</span></div>${ic('chevron-right', 'ch')}`);
  ba.onclick = telaAjustes;
  aj.append(ba);
  c.append(aj);
  tela(c, 'tar');
}

const dataCurta = (d: string) => `${SEM[diaParaData(d).getDay()].toLowerCase()}, ${Number(d.slice(8, 10))} de ${MES[Number(d.slice(5, 7)) - 1]}`;

/** "terça e sexta plantão, sábado evento à noite" → marca cada coisa só nos dias citados junto dela. */
function diasDoTexto(texto: string, dias: string[]): Record<string, string[]> {
  const nomes = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
  const txt = texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const partes = [...txt.matchAll(/(domingo|segunda|terca|quarta|quinta|sexta|sabado)|(pos[- ]plantao|plantao de ontem)|(plantao)|(entregas?)|(eventos?)|(folga|livre)|([.;\n])/g)]
    .map((x) => (x[1] ? nomes.indexOf(x[1]) : x[2] ? 'Pós-plantão' : x[3] ? 'Plantão' : x[4] ? 'Entregas' : x[5] ? 'Evento' : x[6] ? 'Livre' : '|'));
  const out: Record<string, string[]> = {};
  const marca = (ds: number[], o: string) => { for (const d of dias) if (ds.includes(diaParaData(d).getDay())) (out[d] ??= []).push(o); };
  // Quem vem primeiro na frase manda: "terça plantão" (dia antes) ou "plantão terça e sexta" (dia depois).
  let ds: number[] = [], op = '', diaAntes: boolean | null = null, fechou = false;
  for (const p of [...partes, '|' as const]) {
    if (p === '|') { ds = []; op = ''; diaAntes = null; fechou = false; continue; }
    if (diaAntes === null) diaAntes = typeof p === 'number';
    if (typeof p === 'number') { if (diaAntes) { if (fechou) ds = []; fechou = false; ds.push(p); } else marca([p], op); }
    else if (diaAntes) { marca(ds, p); fechou = true; } else op = p;
  }
  return out;
}

async function telaSemana() {
  const seg = semanaAlvo();
  const plano = (await kvGet<SemanaPlano | null>('semana:' + seg, null)) || { dias: {}, texto: '' };
  const c = h('div', 'pg');
  c.append(voltar(voltarAba));
  const dias = Array.from({ length: 7 }, (_, i) => somaDias(seg, i));
  const corpo = h('div');
  corpo.innerHTML = `<h2 class="lt" style="margin-top:16px">Sua semana.</h2>
    <p class="sub">${ddmm(seg)} a ${ddmm(dias[6])}. Marque o que tem em cada dia. Dia de plantão vira dia leve, com 10 questões.</p>
    <div class="grp" style="margin-top:24px">${dias.map((d) => `<div class="gi dia-sem" data-d="${d}"><div class="gt"><b>${SEM[diaParaData(d).getDay()]}, ${ddmm(d)}</b></div><div class="chips">${OPCOES_DIA.map((o) => `<button class="${plano.dias[d]?.includes(o) ? 'on' : ''}">${o}</button>`).join('')}</div></div>`).join('')}</div>
    <h3 class="st" style="font-size:19px">Ou conte do seu jeito.</h3>
    <p class="sub">Toque no microfone do teclado e fale. Ex.: "terça e sexta plantão, sábado evento à noite".</p>
    <textarea class="caixa" rows="4" placeholder="Fale ou escreva aqui">${esc(plano.texto)}</textarea>`;
  c.append(corpo);
  let mudou = false;
  corpo.querySelectorAll<HTMLButtonElement>('.chips button').forEach((b) => (b.onclick = () => { b.classList.toggle('on'); mudou = true; vibrar(5); }));
  $(corpo, 'textarea').oninput = () => { mudou = true; };
  const rod = h('div', 'rodape', '<button class="bbtn press">Salvar semana</button>');
  const guardar = async () => {
    const novo: SemanaPlano = { dias: {}, texto: $<HTMLTextAreaElement>(corpo, 'textarea').value.trim() };
    corpo.querySelectorAll<HTMLElement>('[data-d]').forEach((r) => {
      const on = [...r.querySelectorAll('.chips button.on')].map((x) => x.textContent!);
      if (on.length) novo.dias[r.dataset.d!] = on;
    });
    if (novo.texto !== plano.texto) { // só relê o texto quando ele muda, para não remarcar o que você desmarcou
      for (const [d, ops] of Object.entries(diasDoTexto(novo.texto, dias))) novo.dias[d] = [...new Set([...(novo.dias[d] || []), ...ops])];
    }
    plano.texto = novo.texto;
    await kvSet('semana:' + seg, novo);
  };
  $(c, '.voltar').onclick = async () => { if (mudou) { await guardar(); toast('Semana salva.'); } voltarAba(); };
  $(rod, 'button').onclick = async () => {
    await guardar();
    vibrar(10);
    toast('Pronto. Semana salva.');
    setTimeout(voltarAba, 700);
  };
  c.append(rod);
  tela(c);
}

async function telaSimulado() {
  const sim = await kvGet<{ data: string; hora: string } | null>('simulado', null);
  const sugestao = (() => { let d = somaDias(diaLocal(), 7); while (diaParaData(d).getDay() !== 6) d = somaDias(d, 1); return d; })();
  const c = h('div', 'pg');
  c.append(voltar(voltarAba));
  const corpo = h('div');
  corpo.innerHTML = `<h2 class="lt" style="margin-top:16px">Simulado.</h2>
    <p class="sub">80 questões, 4h30, no peso da prova. Escolha um dia de folga, de manhã.</p>
    <div class="grp" style="margin-top:24px">
      <label class="gi"><div class="gt"><b>Dia</b></div><input type="date" class="inp data" value="${sim && sim.data >= diaLocal() ? sim.data : sugestao}" min="${diaLocal()}"></label>
      <label class="gi"><div class="gt"><b>Começo</b></div><input type="time" class="inp hora" value="${sim?.hora || '08:00'}"></label>
    </div>
    <button class="ghost press cal" style="margin-top:14px">${ic('calendar-plus')}Adicionar ao Calendário do iPhone</button>
    <p class="nota-peq" style="margin:8px 4px 0">O iPhone avisa na véspera e 1 hora antes.</p>
    <div class="mc"><p class="cap">Seus simulados</p><p class="t">A data já fica na agenda. A prova de 80 questões dentro do app chega numa próxima versão, com nota de 0 a 80 e o gráfico aqui.</p></div>`;
  c.append(corpo);
  const ler = () => ({ data: $<HTMLInputElement>(corpo, '.data').value, hora: $<HTMLInputElement>(corpo, '.hora').value || '08:00' });
  $(corpo, '.cal').onclick = () => { const s = ler(); if (!s.data) return; baixarIcs('simulado', 'Simulado · Bizu Quest', s.data, s.hora, 270, '80 questões, 4h30, como na prova.', ['-P1D', '-PT1H']); };
  const rod = h('div', 'rodape', '<button class="bbtn press">Marcar simulado</button>');
  $(rod, 'button').onclick = async () => {
    const s = ler();
    if (!s.data) return toast('Escolha o dia.');
    if (s.data < diaLocal()) return toast('Esse dia já passou. Escolha outro.');
    await kvSet('simulado', s);
    toast(`Simulado marcado: ${dataCurta(s.data)}, ${s.hora}.`);
    setTimeout(voltarAba, 900);
  };
  c.append(rod);
  tela(c);
}

const TEMAS = [
  'O uso de dados de celular na investigação criminal e o direito à privacidade.',
  'Facções criminosas e o sistema prisional brasileiro.',
  'Violência doméstica: o papel da Polícia Civil no atendimento à vítima.',
  'Crimes cibernéticos e os golpes pelo celular.',
  'Câmeras corporais nas polícias: transparência e proteção.',
  'Tecnologia e reconhecimento facial na segurança pública.',
  'Integração entre as polícias e o combate ao crime organizado.',
  'Saúde mental dos profissionais de segurança pública.',
];
function temaDaSemana(dia = diaLocal()): string {
  const semanas = Math.floor((diaParaData(segundaDe(dia)).getTime() - diaParaData('2026-12-14').getTime()) / (7 * 86400000));
  return TEMAS[((semanas % TEMAS.length) + TEMAS.length) % TEMAS.length];
}

/** Reduz a foto para ~1600 px (cabe no celular sem pesar). */
function comprimir(f: File): Promise<string> {
  return new Promise((ok, erro) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.width, img.height));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      cv.getContext('2d')!.drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(img.src);
      ok(cv.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => erro(new Error('Não consegui abrir essa imagem.'));
    img.src = URL.createObjectURL(f);
  });
}

async function telaRedacao() {
  const red = await kvGet<string | null>('redacaoDia', null);
  const tema = temaDaSemana();
  const enviadas = (await db.redacoes.orderBy('id').reverse().toArray()).slice(0, 10);
  const sugestao = (() => { let d = diaLocal(); while (diaParaData(d).getDay() !== 0) d = somaDias(d, 1); return d; })();
  const c = h('div', 'pg');
  c.append(voltar(voltarAba));
  const corpo = h('div');
  corpo.innerHTML = `<h2 class="lt" style="margin-top:16px">Redação.</h2>
    <p class="sub">15 linhas, 20 pontos. Uma por semana até a prova.</p>
    <div class="mc"><p class="cap">Tema desta semana</p><h3>${esc(tema)}</h3></div>
    <div class="grp"><label class="gi"><div class="gt"><b>Dia para escrever</b></div><input type="date" class="inp data" value="${red && red >= diaLocal() ? red : sugestao}" min="${diaLocal()}"></label></div>
    <div style="display:flex;gap:10px;margin-top:14px"><button class="ghost press foto">${ic('camera')}Enviar foto</button><button class="ghost press digitar">${ic('keyboard')}Digitar texto</button></div>
    ${enviadas.length ? `<h3 class="st">Suas redações.</h3><div class="grp">${enviadas.map((r, i) => `<button class="gi press ver-red" data-i="${i}"><span class="gic" style="background:#ffe4ec;color:#e11d48">${ic(r.foto ? 'photo' : 'file-text')}</span><div class="gt"><b>${dataCurta(r.dia)}</b><span>${r.nota != null ? `${r.nota} de 20` : 'guardada · a correção pela IA vem na próxima etapa'}</span></div>${ic('chevron-right', 'ch')}</button>`).join('')}</div>` : ''}`;
  c.append(corpo);
  const salvar = async (dados: { foto?: string; texto?: string }) => {
    await db.redacoes.add({ at: Date.now(), dia: diaLocal(), tema, ...dados });
    salvarNaNuvem(true);
    toast('Guardei sua redação. A correção pela IA entra na próxima etapa.');
    telaRedacao();
  };
  $(corpo, '.foto').onclick = () => {
    const f = folha(`<div class="shh">Enviar a redação</div>
      <label class="sho">${ic('scan')}<div><b>Escanear documento</b><span>pelo app Arquivos do iPhone</span></div><input type="file" accept="image/*,application/pdf" hidden></label>
      <label class="sho">${ic('camera')}<div><b>Tirar foto</b><span>câmera traseira</span></div><input type="file" accept="image/*" capture="environment" hidden></label>
      <label class="sho">${ic('photo')}<div><b>Escolher da galeria</b><span>foto ou print que você já tem</span></div><input type="file" accept="image/*" hidden></label>
      <button class="ghost press" style="margin-top:10px;background:#f2f2f7" data-fechar>Cancelar</button>`);
    f.el.querySelectorAll<HTMLInputElement>('input').forEach((inp) => (inp.onchange = async () => {
      const arq = inp.files?.[0];
      f.fechar();
      if (!arq) return;
      if (arq.type === 'application/pdf') return toast('PDF ainda não. Mande como foto, por favor.');
      try { await salvar({ foto: await comprimir(arq) }); } catch (e) { toast((e as Error).message); }
    }));
  };
  corpo.querySelectorAll<HTMLElement>('.ver-red').forEach((b) => (b.onclick = () => {
    const r = enviadas[Number(b.dataset.i)];
    folha(`<div class="shh">Redação de ${dataCurta(r.dia)}</div><p class="nota-peq" style="text-align:center">Tema: ${esc(r.tema)}</p>
      ${r.foto ? `<img src="${esc(r.foto)}" alt="Sua redação" style="width:100%;border-radius:14px">` : `<div class="texto-corpo selecionavel" style="white-space:pre-wrap">${esc(r.texto || '')}</div>`}
      <button class="ghost press" style="margin-top:12px;background:#f2f2f7" data-fechar>Fechar</button>`);
  }));
  $(corpo, '.digitar').onclick = async () => {
    const rascunho = await kvGet('rascunhoRedacao', '');
    const f = folha(`<div class="shh">Digite ou dite sua redação</div><p class="nota-peq" style="text-align:center">Tema: ${esc(tema)}</p>
      <textarea class="caixa" rows="12" style="background:#f5f5f7" placeholder="Comece aqui">${esc(rascunho)}</textarea>
      <button class="bbtn press" style="margin-top:12px">Guardar</button><button class="ghost press" style="margin-top:8px;background:#f2f2f7" data-fechar>Cancelar</button>`);
    $<HTMLTextAreaElement>(f.el, 'textarea').oninput = (ev) => { kvSet('rascunhoRedacao', (ev.target as HTMLTextAreaElement).value); };
    $(f.el, '.bbtn').onclick = async () => { const tx = $<HTMLTextAreaElement>(f.el, 'textarea').value.trim(); if (!tx) return toast('Escreva alguma coisa antes de guardar.'); f.fechar(); await salvar({ texto: tx }); await kvSet('rascunhoRedacao', ''); };
  };
  const rod = h('div', 'rodape', '<button class="bbtn press">Marcar redação</button>');
  $(rod, 'button').onclick = async () => {
    const d = $<HTMLInputElement>(corpo, '.data').value;
    if (!d) return toast('Escolha o dia.');
    if (d < diaLocal()) return toast('Esse dia já passou. Escolha outro.');
    await kvSet('redacaoDia', d);
    toast(`Redação marcada: ${dataCurta(d)}.`);
    setTimeout(voltarAba, 900);
  };
  c.append(rod);
  tela(c);
}

async function telaErros() {
  const cartoes = (await db.cartoes.toArray()).filter((x) => !x.ultimoAcerto && QUESTAO.has(x.qid));
  cartoes.sort((a, b) => (b.ultimaMarca === 'certeza' ? 1 : 0) - (a.ultimaMarca === 'certeza' ? 1 : 0));
  const c = h('div', 'pg');
  c.append(voltar(voltarAba));
  const corpo = h('div', '', `<h2 class="lt" style="margin-top:16px">Caderno de erros.</h2><p class="sub">Questões que você errou da última vez. As marcadas "Eu tinha certeza" vêm primeiro: são as mais importantes.</p>`);
  if (!cartoes.length) corpo.append(h('div', 'mc', '<p class="cap">Nada pendente</p><p class="t">Quando errar uma questão, ela aparece aqui com o porquê.</p>'));
  for (const m of MATERIAS) {
    const doM = cartoes.filter((x) => QUESTAO.get(x.qid)!.materia === m.id);
    if (!doM.length) continue;
    corpo.append(h('h3', 'st', `${esc(MV[m.id].curto)}. <span>${doM.length}.</span>`));
    const g = h('div', 'grp');
    for (const x of doM) {
      const q = QUESTAO.get(x.qid)!;
      const b = h('button', 'gi press', `<span class="gic" style="background:#fff4e0;color:#d98a00">${ic('alert-triangle')}</span><div class="gt"><b>${x.ultimaMarca === 'certeza' ? 'Tinha certeza · ' : ''}${esc(q.topico)}</b><span>${esc(q.enunciado.slice(0, 80))}…</span></div>${ic('chevron-right', 'ch')}`);
      b.onclick = () => verErro(q);
      g.append(b);
    }
    corpo.append(g);
  }
  c.append(corpo);
  if (cartoes.length) {
    const rod = h('div', 'rodape', `<button class="bbtn press">${ic('player-play')}Revisar ${Math.min(5, cartoes.length)} agora</button>`);
    $(rod, 'button').onclick = () => iniciarRonda('erros');
    c.append(rod);
  }
  tela(c);
}

// ───────────────────────── Cartões ─────────────────────────

interface Reconhecedor {
  lang: string; interimResults: boolean; maxAlternatives: number; start(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null; onend: (() => void) | null;
}
const janela = window as unknown as { SpeechRecognition?: new () => Reconhecedor; webkitSpeechRecognition?: new () => Reconhecedor };
const SR = janela.SpeechRecognition || janela.webkitSpeechRecognition;
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/<[^>]+>/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

/** Acha a opção falada: "letra B", "b" ou palavras da própria opção. */
function opcaoFalada(fala: string, opcoes: string[]): number {
  const f = norm(fala);
  const l = f.match(/^(?:letra |alternativa )?([abcd])$/);
  if (l) return 'abcd'.indexOf(l[1]);
  const pal = new Set(f.split(' ').filter((w) => w.length > 1));
  let melhor = -1, pontos = 0;
  opcoes.forEach((o, i) => {
    const n = norm(o).split(' ').filter((w) => pal.has(w)).length;
    if (n > pontos) { pontos = n; melhor = i; }
  });
  return melhor;
}

async function abrirBaralho(b: Baralho, todos = false) {
  const fila: Cartao[] = todos ? b.cartoes.slice().sort(() => Math.random() - .5).slice(0, 10) : await paraHoje(b);
  let i = (await jaViu(b)) ? 0 : -1;
  let acertos = 0;
  let respondido = false;
  const t = h('div', 'cards-tela');
  t.innerHTML = `<div style="display:flex;align-items:center;gap:12px"><span class="vt"></span><div style="flex:1"><b style="font-size:17px;letter-spacing:-.01em">${esc(b.nome)}</b><div class="prog" style="margin-top:6px"></div></div></div>
    <div class="cq"></div><div class="cq-btns"></div>`;
  $(t, '.vt').replaceWith(voltar(voltarAba));
  const cq = $(t, '.cq'), btns = $(t, '.cq-btns');
  const barra = () => ($(t, '.prog').innerHTML = fila.map((_, k) => `<i class="${i >= 0 && k < i ? 'on' : ''}" style="height:4px"></i>`).join(''));
  tela(t);

  const mostrar = async () => {
    barra();
    respondido = false;
    if (i < 0) {
      cq.innerHTML = `<div class="ckind">Antes de começar</div><div class="cprompt">${b.intro.titulo}</div><div class="mc" style="margin-top:18px"><p class="t" style="margin:0">${ligar(b.intro.texto)}</p></div>
        <div class="grp"><div class="gi"><span class="gic" style="background:#fff1e8;color:#FF5A1F">${ic('file-text')}</span><div class="gt"><b>Onde cai na prova</b><span>${esc(b.intro.ondeCai)}</span></div></div>
        <div class="gi"><span class="gic" style="background:#e3edff;color:#2563eb">${ic('cards')}</span><div class="gt"><b>${plural(fila.length, 'cartão', 'cartões')} hoje</b><span>uns 2 minutos</span></div></div></div>`;
      btns.innerHTML = '<button class="bbtn press">Começar</button>';
      $(btns, 'button').onclick = () => { i = 0; mostrar(); };
      return;
    }
    if (!fila.length) {
      cq.innerHTML = `<div class="mc2" style="text-align:center"><h3>Em dia.</h3><p class="s2">Nenhum cartão deste baralho para hoje. Eles voltam na hora de quase esquecer.</p></div>`;
      btns.innerHTML = '<button class="bbtn press">Treinar mesmo assim</button><button class="agora-nao">Voltar</button>';
      $(btns, '.bbtn').onclick = () => abrirBaralho(b, true);
      $(btns, '.agora-nao').onclick = voltarAba;
      return;
    }
    if (i >= fila.length) {
      const r = await resumo(b);
      salvarNaNuvem(true);
      cq.innerHTML = `<div class="mc2" style="text-align:center;padding:30px 22px"><h3>${acertos} de ${fila.length} ${acertos === 1 ? 'certa' : 'certas'}.</h3><p class="s2">Os que você errou voltam amanhã. Os certos voltam daqui a alguns dias, na hora de quase esquecer.</p></div>
        <h3 class="st" style="font-size:19px">Este baralho.</h3><div class="grp" style="padding:16px"><div style="display:flex;height:8px;border-radius:4px;overflow:hidden;gap:2px">${r.firmes ? `<i style="flex:${r.firmes};background:#34c759"></i>` : ''}${r.aprendendo ? `<i style="flex:${r.aprendendo};background:#FF8A50"></i>` : ''}${r.novos ? `<i style="flex:${r.novos};background:#e5e5ea"></i>` : ''}</div>
        <div style="display:flex;justify-content:space-between;font-size:13px;color:#6e6e73;margin-top:8px"><span>Firmes ${r.firmes}</span><span>Aprendendo ${r.aprendendo}</span><span>Novos ${r.novos}</span></div><p class="nota-peq" style="margin-top:8px">Firme = acertou várias vezes, em dias diferentes.</p></div>`;
      btns.innerHTML = '<button class="bbtn press">Concluir</button>';
      $(btns, 'button').onclick = voltarAba;
      return;
    }
    const c = fila[i];
    cq.innerHTML = `<div class="ckind">${c.k}</div><div class="cprompt">${c.p.length > 30 ? ligar(c.p) : c.p}</div><div style="margin-top:18px">${c.o.map((o, k) => `<button class="copt" data-k="${k}"><b>${'ABCD'[k]}</b><span>${o}</span></button>`).join('')}</div><div class="memo"></div>`;
    cq.scrollTop = 0;
    cq.querySelectorAll<HTMLButtonElement>('.copt').forEach((o) => (o.onclick = () => escolher(Number(o.dataset.k))));
    btns.innerHTML = SR ? `<button class="mic press">${ic('microphone')}Responder falando</button>` : '';
    if (SR) $(btns, '.mic').onclick = () => ouvir(c);
  };

  const ouvir = (c: Cartao) => {
    const m = $(btns, '.mic');
    const r = new SR!();
    r.lang = 'pt-BR'; r.interimResults = false; r.maxAlternatives = 1;
    m.classList.add('on'); m.innerHTML = `${ic('microphone')}Ouvindo…`;
    const parar = () => { m.classList.remove('on'); m.innerHTML = `${ic('microphone')}Responder falando`; };
    r.onresult = (e) => {
      const k = opcaoFalada(e.results[0][0].transcript, c.o);
      if (k < 0) { toast('Não entendi. Fale a letra ou toque na opção.'); parar(); return; }
      escolher(k);
    };
    r.onerror = () => { toast('O microfone não respondeu. Toque na opção.'); parar(); };
    r.onend = () => { if (!respondido) parar(); };
    try { r.start(); } catch { toast('O microfone não respondeu. Toque na opção.'); parar(); }
  };

  const escolher = async (k: number) => {
    if (respondido) return;
    respondido = true;
    const c = fila[i];
    const certo = k === c.c;
    if (certo) acertos++;
    vibrar(certo ? 12 : [20, 60, 20]);
    cq.querySelectorAll<HTMLElement>('.copt').forEach((o) => { const j = Number(o.dataset.k); o.classList.add(j === c.c ? 'ok' : j === k ? 'no' : 'dim'); });
    cq.querySelectorAll<HTMLElement>('.cprompt, .copt span').forEach((x) => (x.innerHTML = ligar(x.innerHTML.replace(/<span class="gl"[^>]*>([^<]*)<\/span>/g, '$1'))));
    $(cq, '.memo').innerHTML = `<div class="mc" style="margin-top:16px"><p class="cap">${certo ? 'Isso.' : 'Quase.'} Como lembrar</p><p class="t">${ligar(c.m)}</p></div>`;
    setTimeout(() => cq.scrollTo({ top: 9999, behavior: 'smooth' }), 50);
    await responderCartao(b, c, certo);
    btns.innerHTML = '<button class="bbtn press">Continuar</button>';
    $(btns, 'button').onclick = () => { i++; mostrar(); };
  };

  mostrar();
}

// ───────────────────────── Tutor ─────────────────────────

function telaTutor() {
  const c = h('div', 'pg');
  c.innerHTML = `<h2 class="lt" style="margin-top:32px">Tutor.</h2>
    <p class="sub">Pergunte o que quiser. Ele vai conhecer suas questões e seus erros.</p>
    <div class="mc2" style="margin-top:22px"><p class="cap2">Em breve</p><h3>O Tutor liga na próxima etapa.</h3>
      <p class="s2">Para conversar de verdade ele precisa da IA (API do Claude), que tem custo por uso. Quando você decidir ligar, ele aparece aqui.</p></div>
    <h3 class="st">Enquanto isso.</h3>
    <div class="grp">
      <button class="gi press erros"><span class="gic" style="background:#fff4e0;color:#c27c00">${ic('notebook')}</span><div class="gt"><b>Caderno de erros</b><span>cada erro com o porquê, o jeito de pensar e o cuidado</span></div>${ic('chevron-right', 'ch')}</button>
      <button class="gi press cards"><span class="gic" style="background:#dcf6ee;color:#0d9488">${ic('cards')}</span><div class="gt"><b>Cartões</b><span>siglas e lei seca com "como lembrar"</span></div>${ic('chevron-right', 'ch')}</button>
    </div>`;
  $(c, '.erros').onclick = telaErros;
  $(c, '.cards').onclick = async () => { await telaTarefas(); [...app.querySelectorAll('h3.st')].find((x) => x.textContent!.startsWith('Cartões'))?.scrollIntoView({ block: 'start' }); };
  tela(c, 'tutor');
}

// ───────────────────────── Ajustes ─────────────────────────

async function telaAjustes() {
  const contador = await kvGet('mostrarContador', true);
  const semAq = await kvGet('semAquecimento', false);
  const ultimoBackup = await kvGet<string | null>('ultimoBackup', null);
  const c = h('div', 'pg');
  c.append(voltar(voltarAba));
  const corpo = h('div');
  corpo.innerHTML = `<h2 class="lt" style="margin-top:16px">Ajustes.</h2>
    <div class="grp" style="margin-top:24px">
      <button class="gi t-cont"><div class="gt"><b>Dias para a prova no topo</b></div><span class="sw ${contador ? 'on' : ''}"></span></button>
      <button class="gi t-aq"><div class="gt"><b>Aquecimento antes da missão</b><span>uma conta rápida ou uma questão fácil-difícil</span></div><span class="sw ${!semAq ? 'on' : ''}"></span></button>
    </div>
    <h3 class="st">Backup automático.</h3>
    ${nuvemLigada()
      ? `<p class="sub">Ligado. O app guarda seu progresso sozinho numa cópia secreta no seu GitHub, ao fim de cada missão.${ultimoBackupNuvem() ? ` Último: ${quando(ultimoBackupNuvem()!)}.` : ''}</p>
         <div style="display:flex;gap:10px;margin-top:14px"><button class="ghost press n-agora">Salvar agora</button><button class="ghost press n-rest">Trazer da nuvem</button></div>
         <button class="link n-desl" style="margin-top:12px">Desligar neste aparelho</button>`
      : `<p class="sub">Desligado. Ligue uma vez e o app guarda tudo sozinho.</p><button class="bbtn press n-ligar" style="margin-top:14px">Ligar backup automático</button>`}
    <details class="mais" style="margin-top:18px"><summary>Backup em arquivo (opcional)</summary>
      <p>${ultimoBackup ? `Último arquivo: ${new Date(ultimoBackup).toLocaleDateString('pt-BR')}.` : 'Nenhum arquivo salvo.'}</p>
      <div style="display:flex;gap:10px;margin-top:10px"><button class="ghost press exp">Salvar arquivo</button><label class="ghost press" style="cursor:pointer">Restaurar<input type="file" accept="application/json,.json" hidden></label></div></details>
    <h3 class="st">Sobre.</h3>
    <p class="sub">Bizu Quest · ${QUESTOES.length} questões no banco · prova em ${new Date(DATA_PROVA + 'T12:00').toLocaleDateString('pt-BR')}.</p>`;
  c.append(corpo);
  corpo.querySelector<HTMLElement>('.n-ligar')?.addEventListener('click', ligarBackup);
  corpo.querySelector<HTMLElement>('.n-agora')?.addEventListener('click', async () => { toast('Salvando…'); await salvarNaNuvem(true); toast(ultimoBackupNuvem() ? 'Salvo na nuvem.' : 'Sem internet agora. Tento de novo depois.'); telaAjustes(); });
  corpo.querySelector<HTMLElement>('.n-rest')?.addEventListener('click', async () => {
    if (!confirm('Trazer o backup da nuvem? Os dados deste aparelho serão substituídos pelos da nuvem.')) return;
    try { await restaurarDaNuvem(); proxima = null; toast('Progresso restaurado.'); telaInicio(); } catch (e) { toast((e as Error).message); }
  });
  corpo.querySelector<HTMLElement>('.n-desl')?.addEventListener('click', () => {
    if (!confirm('Desligar o backup automático neste aparelho? O que já está na nuvem continua lá.')) return;
    desligarNuvem(); telaAjustes();
  });
  const alternar = (sel: string, salvar: (on: boolean) => Promise<void>) => {
    $(corpo, sel).onclick = async () => { const sw = $(corpo, `${sel} .sw`); const on = !sw.classList.contains('on'); sw.classList.toggle('on', on); await salvar(on); };
  };
  alternar('.t-cont', (on) => kvSet('mostrarContador', on));
  alternar('.t-aq', (on) => kvSet('semAquecimento', !on));
  $(corpo, '.exp').onclick = async () => {
    const json = await exportar();
    const nome = `bizu-quest-backup-${diaLocal()}.json`;
    const file = new File([json], nome, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Backup Bizu Quest' }); } catch { return; }
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file); a.download = nome; a.click();
    }
    await kvSet('ultimoBackup', new Date().toISOString());
    telaAjustes();
  };
  $<HTMLInputElement>(corpo, 'input[type=file]').onchange = async (e) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    if (!confirm('Restaurar este backup? Os dados atuais deste aparelho serão substituídos.')) return;
    try { await importar(await f.text()); proxima = null; toast('Backup restaurado.'); telaInicio(); } catch (err) { toast(String((err as Error).message)); }
  };
  tela(c);
}

function quando(iso: string) {
  const d = new Date(iso);
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return diaLocal(d) === diaLocal() ? `hoje, ${hora}` : `${d.toLocaleDateString('pt-BR')}, ${hora}`;
}

const LINK_CHAVE = 'https://github.com/settings/tokens/new?scopes=gist&description=Bizu%20Quest%20backup';

/** Passo a passo de uma vez só para ligar o backup automático. */
function ligarBackup() {
  const f = folha(`<div class="shh">Backup automático</div>
    <p style="font-size:15px;line-height:1.45;margin:4px 6px 0">O app guarda seu progresso sozinho numa <b>cópia secreta no seu GitHub</b>. Só você vê. Você faz isso <b>uma vez</b>.</p>
    <div class="grp" style="background:#f5f5f7;margin-top:14px">
      <div class="gi"><span class="gic" style="background:#1d1d1f;color:#fff;font-weight:700">1</span><div class="gt"><b>Toque em "Abrir o GitHub"</b><span>se pedir, entre na sua conta</span></div></div>
      <div class="gi"><span class="gic" style="background:#1d1d1f;color:#fff;font-weight:700">2</span><div class="gt"><b>Em Validade (Expiration), escolha "No expiration"</b><span>a opção "gist" (em português aparece "essência") já vem marcada; não marque mais nada</span></div></div>
      <div class="gi"><span class="gic" style="background:#1d1d1f;color:#fff;font-weight:700">3</span><div class="gt"><b>Toque em "Gerar token" lá embaixo</b><span>copie a chave que começa com ghp_ e volte aqui</span></div></div>
    </div>
    <a class="ghost press" style="margin-top:12px;text-decoration:none;color:inherit" href="${LINK_CHAVE}" target="_blank" rel="noopener">${ic('arrow-up')}Abrir o GitHub</a>
    <input class="inp chave" style="width:100%;margin-top:12px;height:48px;border-radius:14px;padding:0 14px;background:#f5f5f7;text-align:left" placeholder="Cole a chave aqui" autocomplete="off" autocapitalize="off" spellcheck="false">
    <button class="bbtn press ligar" style="margin-top:12px">Ligar</button>
    <button class="ghost press" style="margin-top:8px;background:#f2f2f7" data-fechar>Agora não</button>`);
  const btn = $<HTMLButtonElement>(f.el, '.ligar');
  btn.onclick = async () => {
    const chave = $<HTMLInputElement>(f.el, '.chave').value.trim();
    if (!chave) return toast('Cole a chave primeiro.');
    btn.disabled = true; btn.textContent = 'Conferindo…';
    try {
      const temNaNuvem = await ligarNuvem(chave);
      f.fechar();
      if (temNaNuvem && (await aparelhoVazio()) && confirm('Achei um backup seu na nuvem. Trazer seu progresso para este aparelho?')) {
        await restaurarDaNuvem();
        toast('Progresso restaurado. Backup automático ligado.');
      } else {
        await salvarNaNuvem(true);
        toast('Backup automático ligado.');
      }
      if (abaAtual === 'inicio') telaInicio(); else if (document.querySelector('.n-ligar')) telaAjustes();
    } catch (e) {
      toast((e as Error).message);
      btn.disabled = false; btn.textContent = 'Ligar';
    }
  };
}

// ───────────────────────── Início do app ─────────────────────────

async function iniciar() {
  try { await navigator.storage?.persist?.(); } catch { /* ok */ }
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        nw?.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) nw.postMessage('skipWaiting');
        });
      });
    }).catch(() => { /* offline */ });
    let recarregou = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (recarregou) return;
      recarregou = true;
      if (abaAtual === 'inicio' && !emRonda) location.reload();
    });
  }
  gestosGerais();
  await limparTesteSeVirou();
  // App aberto virando a meia-noite: apaga o teste e recomeça limpo.
  setInterval(async () => { if (!emRonda && await limparTesteSeVirou()) location.reload(); }, 60000);
  const prm = new URLSearchParams(location.search);
  if (!prm.has('sem')) abertura();
  await telaInicio();
  const abaTeste = prm.get('aba');
  if (abaTeste === 'evo' || abaTeste === 'tar') ir(abaTeste);
  salvarNaNuvem();
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) { salvarNaNuvem(); return; }
    if (await limparTesteSeVirou()) { location.reload(); return; }
    if (!document.hidden && abaAtual === 'inicio' && !emRonda && document.querySelector('.topo') && !document.querySelector('.shbg')) telaInicio();
  });
}
iniciar();

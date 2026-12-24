// Dicionário de leis e siglas: cada menção no app vira um link azul que abre uma janelinha
// com o nome técnico e a versão popular ("Pense assim").
import type { MateriaId } from './content';

/** [título, técnico, pense assim] */
type Verbete = [string, string, string];

// Chaves: L = lei, D = decreto, DL = decreto-lei, LC = lei complementar, EC = emenda, MP, R = resolução,
// S = súmula, SV = súmula vinculante, T = tema de repercussão geral/repetitivo.
const LEIS: Record<string, Verbete> = {
  L14735: ['Lei 14.735/2023', 'Lei Orgânica Nacional das Polícias Civis. Traz as normas gerais de organização, funcionamento, direitos e deveres das Polícias Civis de todos os estados.', 'É a lei "da casa" de todas as Polícias Civis do Brasil. O seu futuro cargo, oficial investigador, nasceu dela.'],
  L3461: ['Lei 3.461/2019 (Tocantins)', 'Estatuto dos Servidores da Polícia Civil do Estado do Tocantins: ingresso, posse, estágio probatório, direitos, deveres, licenças e punições.', 'É o manual de quem trabalha na Polícia Civil do Tocantins: como entra, o que pode, o que não pode e como é punido.'],
  L4653: ['Lei 4.653/2025 (Tocantins)', 'Adapta a legislação da Polícia Civil do Tocantins à Lei Orgânica Nacional (Lei 14.735/2023), inclusive os cargos.', 'É a lei que juntou agente e escrivão no cargo de oficial investigador aqui no Tocantins.'],
  L1545: ['Lei 1.545/2004 (Tocantins)', 'Lei estadual da carreira da Polícia Civil do Tocantins. O Anexo I traz os requisitos e as atribuições dos cargos.', 'É a tabela da carreira: o que cada cargo exige e faz.'],
  L1650: ['Lei 1.650/2005 (Tocantins)', 'Dispõe sobre o Conselho Superior da Polícia Civil do Tocantins: composição, eleição e mandato dos membros.', 'É a regra do "conselho de chefes e colegas eleitos" que decide assuntos internos da PC-TO.'],
  L3195: ['Lei 3.195/2017 (Tocantins)', 'Alterou a composição do Conselho Superior da Polícia Civil do Tocantins. Foi superada pela Lei 4.653/2025 nesse ponto.', 'É a versão antiga do Conselho, de quando ainda existiam agente e escrivão.'],
  L1818: ['Lei 1.818/2007 (Tocantins)', 'Estatuto dos Servidores Públicos Civis do Estado do Tocantins.', 'É a lei que rege os servidores do Tocantins em geral. A Polícia Civil tem um estatuto próprio, a 3.461.'],
  L8112: ['Lei 8.112/1990', 'Regime jurídico dos servidores públicos civis da União, das autarquias e das fundações públicas federais.', 'É o estatuto do servidor federal. Policial civil do Tocantins não segue ela, segue a 3.461.'],
  L6123: ['Lei 6.123/1968 (Pernambuco)', 'Estatuto dos Funcionários Públicos Civis do Estado de Pernambuco.', 'É o estatuto do servidor de Pernambuco. Só aparece aqui porque a questão veio de prova de lá.'],
  L8429: ['Lei 8.429/1992', 'Lei de Improbidade Administrativa: atos dolosos que geram enriquecimento ilícito, prejuízo ao erário ou violam princípios da administração.', 'É a lei contra o servidor desonesto. Hoje só pune quem agiu de propósito (dolo).'],
  L14230: ['Lei 14.230/2021', 'Reformou a Lei de Improbidade Administrativa e passou a exigir dolo em todas as modalidades.', 'É a reforma que tirou a "improbidade por descuido". Sem intenção, não há improbidade.'],
  L9784: ['Lei 9.784/1999', 'Regula o processo administrativo no âmbito da administração pública federal.', 'É o passo a passo de como a administração decide as coisas: prazos, defesa, recurso e anulação.'],
  L14133: ['Lei 14.133/2021', 'Lei de Licitações e Contratos Administrativos.', 'É a regra de como o governo compra e contrata. Substituiu a antiga 8.666.'],
  L8666: ['Lei 8.666/1993', 'Antiga Lei de Licitações e Contratos, revogada pela Lei 14.133/2021.', 'É a lei velha de licitação. Na prova, vale a nova: 14.133.'],
  L8987: ['Lei 8.987/1995', 'Regime de concessão e permissão da prestação de serviços públicos.', 'É a regra para uma empresa cuidar de serviço público, como a rodovia com pedágio.'],
  L4717: ['Lei 4.717/1965', 'Lei da Ação Popular.', 'Permite que qualquer eleitor vá à Justiça contra um ato que prejudica o que é de todos.'],
  L9507: ['Lei 9.507/1997', 'Regula o direito de acesso a informações e o rito do habeas data.', 'É a lei do habeas data: o caminho para ver ou corrigir os SEUS dados num banco público.'],
  L12527: ['Lei 12.527/2011', 'Lei de Acesso à Informação.', 'É a lei da transparência: você pode pedir informação pública sem explicar o motivo.'],
  L7783: ['Lei 7.783/1989', 'Regula o exercício do direito de greve e define as atividades essenciais.', 'É a lei da greve. Policial civil não pode fazer greve, segundo o STF.'],
  L9709: ['Lei 9.709/1998', 'Regulamenta plebiscito, referendo e iniciativa popular.', 'Plebiscito: o povo vota ANTES da lei. Referendo: o povo vota DEPOIS.'],
  L13303: ['Lei 13.303/2016', 'Estatuto jurídico das empresas públicas e das sociedades de economia mista.', 'É a Lei das Estatais, para empresas como Caixa e Banco do Brasil.'],
  L8906: ['Lei 8.906/1994', 'Estatuto da Advocacia e da Ordem dos Advogados do Brasil.', 'É a lei dos direitos e deveres dos advogados.'],
  L5010: ['Lei 5.010/1966', 'Organiza a Justiça Federal de primeira instância.', 'Cai por causa do prazo do inquérito da Polícia Federal com preso: 15 dias, mais 15.'],
  L12830: ['Lei 12.830/2013', 'Dispõe sobre a investigação criminal conduzida pelo delegado de polícia.', 'É a lei do delegado: ele preside a investigação e só ele indicia, sempre explicando o motivo.'],
  L12037: ['Lei 12.037/2009', 'Dispõe sobre a identificação criminal do civilmente identificado.', 'Quem mostra documento válido não precisa "tocar piano" (tirar digitais), salvo nas exceções da lei.'],
  L9296: ['Lei 9.296/1996', 'Regula a interceptação das comunicações telefônicas, prevista na Constituição.', 'É a lei do grampo: só com ordem do juiz e só para investigar crime.'],
  L7960: ['Lei 7.960/1989', 'Dispõe sobre a prisão temporária.', 'É a prisão curta, para ajudar a investigar: 5 dias, mais 5. Em crime hediondo, 30 mais 30.'],
  L9099: ['Lei 9.099/1995', 'Lei dos Juizados Especiais Cíveis e Criminais.', 'É a lei dos casos menores (pena máxima de até 2 anos). Em vez de inquérito, faz-se o TCO.'],
  L13964: ['Lei 13.964/2019', 'Pacote Anticrime: alterou o Código Penal, o Código de Processo Penal e leis especiais.', 'É a grande reforma de 2019. Trouxe, por exemplo, a cadeia de custódia para o CPP.'],
  L9807: ['Lei 9.807/1999', 'Programas de proteção a vítimas e testemunhas ameaçadas e a réus colaboradores.', 'É a lei que esconde e protege quem corre risco por ajudar a Justiça.'],
  L7210: ['Lei 7.210/1984', 'Lei de Execução Penal (LEP).', 'É a lei de como a pena é cumprida: direitos, deveres e progressão do preso.'],
  L15295: ['Lei 15.295/2025', 'Ampliou a coleta obrigatória de perfil genético na Lei 12.037/2009.', 'Aumentou os casos em que o DNA do investigado ou condenado vai para o banco de dados.'],
  L15358: ['Lei 15.358/2026', 'Alterou, entre outros pontos, as hipóteses de prisão preventiva do art. 313 do CPP, incluindo organização criminosa ultraviolenta e milícia.', 'Ficou mais fácil manter preso quem é de facção ou milícia.'],
  L15487: ['Lei 15.487/2026', 'Incluiu no art. 313 do CPP hipótese de prisão preventiva ligada a crimes sexuais contra criança ou adolescente.', 'Abriu a preventiva para mais crimes sexuais contra menores.'],
  L15397: ['Lei 15.397/2026', 'Alterou o Código Penal em crimes patrimoniais, inclusive na parte de fraude eletrônica do art. 171.', 'Atualizou os golpes por celular e internet no Código Penal.'],
  L15384: ['Lei 15.384/2026', 'Criou o crime de vicaricídio (art. 121-B do Código Penal), também hediondo.', 'Vicaricídio é matar alguém próximo da mulher, como um filho, para atingir ela.'],
  L15410: ['Lei 15.410/2026', 'Incluiu na Lei de Tortura a hipótese de tortura reiterada contra a mulher em violência doméstica.', 'Agressão repetida e cruel dentro de casa pode virar crime de tortura.'],
  L11340: ['Lei 11.340/2006', 'Lei Maria da Penha: cria mecanismos para coibir a violência doméstica e familiar contra a mulher.', 'É a lei que protege a mulher dentro de casa e no relacionamento, com medidas protetivas.'],
  L14344: ['Lei 14.344/2022', 'Lei Henry Borel: prevenção e enfrentamento da violência doméstica e familiar contra a criança e o adolescente.', 'É como uma "Maria da Penha" das crianças. Quem sabe da violência e não avisa também responde.'],
  L14994: ['Lei 14.994/2024', 'Tornou o feminicídio crime autônomo (art. 121-A do Código Penal), com pena de 20 a 40 anos.', 'Antes, feminicídio era um tipo de homicídio qualificado. Agora é um crime próprio.'],
  L11343: ['Lei 11.343/2006', 'Lei de Drogas: institui o sistema de políticas sobre drogas e define os crimes ligados a elas.', 'Usuário (art. 28) não vai preso. Traficante (art. 33) responde por crime grave.'],
  L10826: ['Lei 10.826/2003', 'Estatuto do Desarmamento: registro, posse, porte e comércio de armas de fogo.', 'Posse é a arma em casa ou no trabalho. Porte é andar com ela na rua.'],
  L9437: ['Lei 9.437/1997', 'Antiga lei de armas de fogo, revogada pelo Estatuto do Desarmamento (Lei 10.826/2003).', 'É a lei velha das armas. Hoje vale a 10.826.'],
  L8072: ['Lei 8.072/1990', 'Lei dos Crimes Hediondos: lista os crimes hediondos e o tratamento mais severo dado a eles.', 'É a lista dos piores crimes. Para eles não há anistia, graça, indulto nem fiança.'],
  L9455: ['Lei 9.455/1997', 'Define os crimes de tortura.', 'Causar sofrimento intenso para obter confissão, castigar ou discriminar. Quem devia impedir e não impede também responde.'],
  L13869: ['Lei 13.869/2019', 'Lei de Abuso de Autoridade.', 'Pune o agente público que abusa do cargo de propósito, para prejudicar alguém, se beneficiar ou por capricho.'],
  L12850: ['Lei 12.850/2013', 'Lei das Organizações Criminosas: define organização criminosa e os meios de investigação.', '4 pessoas ou mais, com tarefas divididas. É dela que vem a "delação premiada".'],
  L7716: ['Lei 7.716/1989', 'Define os crimes resultantes de preconceito de raça, cor, etnia, religião ou procedência nacional.', 'É a Lei do Racismo. A injúria racial também foi para dentro dela em 2023.'],
  L14532: ['Lei 14.532/2023', 'Equiparou a injúria racial ao crime de racismo, incluindo-a na Lei 7.716/1989.', 'Xingar alguém por causa da cor passou a ser racismo: não prescreve e não tem fiança.'],
  L8069: ['Lei 8.069/1990', 'Estatuto da Criança e do Adolescente (ECA).', 'Criança: até 12 anos incompletos. Adolescente: de 12 a 18. Você já convive com ela no socioeducativo.'],
  L9503: ['Lei 9.503/1997', 'Código de Trânsito Brasileiro (CTB).', 'É a lei do trânsito, com as multas e também os crimes ao volante.'],
  L9605: ['Lei 9.605/1998', 'Lei de Crimes Ambientais.', 'Pune quem agride a natureza, e a empresa também pode ser condenada.'],
  L12852: ['Lei 12.852/2013', 'Estatuto da Juventude: direitos dos jovens e políticas públicas de juventude.', 'Jovem, para esta lei, é quem tem de 15 a 29 anos.'],
  L10741: ['Lei 10.741/2003', 'Estatuto da Pessoa Idosa.', 'Protege quem tem 60 anos ou mais.'],
  L13146: ['Lei 13.146/2015', 'Lei Brasileira de Inclusão, o Estatuto da Pessoa com Deficiência.', 'Garante acesso e igualdade à pessoa com deficiência.'],
  L13718: ['Lei 13.718/2018', 'Criou o crime de importunação sexual e tornou pública incondicionada a ação penal dos crimes sexuais.', 'É a lei do assédio no ônibus: passou a ser crime próprio, a importunação sexual.'],
  L12737: ['Lei 12.737/2012', 'Tipificou os delitos informáticos, criando o art. 154-A do Código Penal (invasão de dispositivo).', 'É a Lei Carolina Dieckmann: invadir celular ou computador dos outros é crime.'],
  L14155: ['Lei 14.155/2021', 'Agravou as penas de invasão de dispositivo, furto mediante fraude eletrônica e estelionato eletrônico.', 'Aumentou a pena dos golpes por celular e internet.'],
  L2889: ['Lei 2.889/1956', 'Define e pune o crime de genocídio.', 'Genocídio é querer destruir um grupo inteiro por sua etnia, raça, religião ou nacionalidade.'],
  L12965: ['Lei 12.965/2014', 'Marco Civil da Internet: princípios, garantias, direitos e deveres para o uso da internet no Brasil.', 'Decore a guarda de registros: conexão, 1 ano; aplicação, 6 meses.'],
  L13709: ['Lei 13.709/2018', 'Lei Geral de Proteção de Dados Pessoais (LGPD).', 'É a lei que diz como empresas e governo podem usar os seus dados.'],
  L13060: ['Lei 13.060/2014', 'Disciplina o uso dos instrumentos de menor potencial ofensivo pelos agentes de segurança pública.', 'Primeiro o que machuca menos. Não se atira em quem foge desarmado e sem oferecer risco.'],
  L9474: ['Lei 9.474/1997', 'Estatuto dos Refugiados: define refugiado e regula o refúgio no Brasil.', 'Protege quem fugiu do seu país por perseguição ou grave violação de direitos.'],
  L12847: ['Lei 12.847/2013', 'Institui o Sistema Nacional de Prevenção e Combate à Tortura.', 'Criou equipes que visitam presídios e unidades socioeducativas para evitar tortura.'],
  L6404: ['Lei 6.404/1976', 'Lei das Sociedades por Ações, base das demonstrações contábeis.', 'É a Lei das S.A.: diz como a empresa grande monta o balanço e a DRE.'],
  L11638: ['Lei 11.638/2007', 'Alterou a Lei das S.A. para aproximar a contabilidade brasileira do padrão internacional.', 'É a atualização que "traduziu" nossa contabilidade para o padrão do mundo.'],
  L9985: ['Lei 9.985/2000', 'Sistema Nacional de Unidades de Conservação da Natureza (SNUC).', 'Divide os parques em proteção integral (quase não mexe) e uso sustentável (mexe com cuidado).'],
  L996: ['Lei 996/1998 (Tocantins)', 'Criou o Parque Estadual do Cantão.', 'Cantão: a área alagada do Araguaia, no oeste do estado.'],
  L1203: ['Lei 1.203/2001 (Tocantins)', 'Criou o Parque Estadual do Jalapão.', 'Jalapão: dunas e fervedouros, no leste do estado.'],
  L92: ['Lei 92/1989 (Tocantins)', 'Institui o brasão do Estado do Tocantins.', 'É a lei do brasão. A da bandeira é a 94.'],
  L94: ['Lei 94/1989 (Tocantins)', 'Institui a bandeira do Estado do Tocantins.', 'É a lei da bandeira: azul, branco e amarelo, com o sol.'],
  L159: ['Lei 159/1990 (Tocantins)', 'Ajustou detalhes geométricos da bandeira do Tocantins.', 'É o acerto das medidas da bandeira.'],
  L977: ['Lei 977/1998 (Tocantins)', 'Oficializou o Hino do Tocantins, com letra de José Liberato Costa Póvoa e música de Abiezer Alves da Rocha.', 'É a lei do hino. "Liberato, Letra."'],
  LC150: ['Lei Complementar 150/2015', 'Regula o contrato de trabalho doméstico.', 'É a lei dos direitos de quem trabalha em casa de família.'],
  LC179: ['Lei Complementar 179/2021', 'Define os objetivos do Banco Central e dá a ele autonomia.', 'É a lei da independência do Banco Central.'],
  EC19: ['Emenda Constitucional 19/1998', 'Reforma Administrativa: incluiu o princípio da eficiência e mudou regras dos servidores.', 'Colocou o "E" de eficiência no LIMPE.'],
  EC28: ['Emenda Constitucional 28/2000', 'Unificou o prazo prescricional trabalhista de trabalhadores urbanos e rurais.', 'Cidade ou roça, o prazo ficou igual: 2 anos para entrar na Justiça, cobrando os últimos 5.'],
  EC45: ['Emenda Constitucional 45/2004', 'Reforma do Judiciário: criou o CNJ e a súmula vinculante e deu força de emenda aos tratados de direitos humanos aprovados por rito especial.', 'Tratado de direitos humanos aprovado em 2 turnos, nas 2 casas, por 3/5, vale como emenda.'],
  EC138: ['Emenda Constitucional 138/2025', 'Alterou o art. 37, XVI, b, da Constituição: permite acumular um cargo de professor com outro de qualquer natureza, havendo compatibilidade de horários.', 'Quem é professor pode ter outro cargo público de qualquer tipo, se os horários combinarem.'],
  EC72: ['Emenda Constitucional 72/2013', 'Ampliou os direitos dos trabalhadores domésticos.', 'É a "PEC das Domésticas".'],
  EC141: ['Emenda Constitucional 141/2026', 'Renumerou o antigo parágrafo único do art. 7º da Constituição para § 1º.', 'Mudou o endereço da regra dos domésticos, não o conteúdo.'],
  EC142: ['Emenda Constitucional 142/2026', 'Alterou o art. 144: revogou a polícia ferroviária federal, criou as polícias municipais e incluiu o sistema socioeducativo.', 'Mexeu na lista da segurança pública. A regra da Polícia Civil (§ 4º) continua a mesma.'],
  MP2228: ['Medida Provisória 2.228-1/2001', 'Criou a Agência Nacional do Cinema (Ancine).', 'É a certidão de nascimento da Ancine, uma autarquia.'],
  DL200: ['Decreto-Lei 200/1967', 'Organiza a administração federal em direta e indireta.', 'Direta é o governo fazendo. Indireta são as entidades criadas por ele, como o INSS.'],
  DL2848: ['Decreto-Lei 2.848/1940', 'Código Penal.', 'É o livro dos crimes e das penas.'],
  DL3689: ['Decreto-Lei 3.689/1941', 'Código de Processo Penal.', 'É o manual de como se investiga e se julga um crime.'],
  DL3688: ['Decreto-Lei 3.688/1941', 'Lei das Contravenções Penais.', 'É a lista dos "crimes pequenos", como o jogo do bicho.'],
  DL3914: ['Decreto-Lei 3.914/1941', 'Lei de Introdução ao Código Penal e à Lei das Contravenções Penais.', 'Ensina a diferença: crime dá reclusão ou detenção; contravenção dá prisão simples ou multa.'],
  D8771: ['Decreto 8.771/2016', 'Regulamenta o Marco Civil da Internet.', 'Detalha o Marco Civil, como o pedido de dados cadastrais.'],
  D11491: ['Decreto 11.491/2023', 'Promulga no Brasil a Convenção sobre o Crime Cibernético (Convenção de Budapeste).', 'É o acordo entre países para pegar criminoso da internet.'],
  D12341: ['Decreto 12.341/2024', 'Regulamenta a Lei 13.060/2014 e disciplina o uso da força pelos profissionais de segurança pública.', 'Arma de fogo é o último recurso.'],
  D678: ['Decreto 678/1992', 'Promulga a Convenção Americana sobre Direitos Humanos (Pacto de San José da Costa Rica).', 'Trouxe o Pacto de San José para o Brasil. Dele vem, por exemplo, o fim da prisão do depositário infiel.'],
  D6949: ['Decreto 6.949/2009', 'Promulga a Convenção sobre os Direitos das Pessoas com Deficiência e seu Protocolo Facultativo.', 'Foi o primeiro tratado a valer aqui como emenda constitucional.'],
  D9522: ['Decreto 9.522/2018', 'Promulga o Tratado de Marraqueche, sobre acesso a obras publicadas por pessoas cegas ou com dificuldade de leitura.', 'É o tratado dos livros acessíveis. Vale como emenda.'],
  D10932: ['Decreto 10.932/2022', 'Promulga a Convenção Interamericana contra o Racismo.', 'É o tratado contra o racismo. Também vale como emenda.'],
  D4463: ['Decreto 4.463/2002', 'Reconhece a competência obrigatória da Corte Interamericana de Direitos Humanos.', 'O Brasil aceitou ser julgado pela Corte.'],
  D7037: ['Decreto 7.037/2009', 'Aprova o 3º Programa Nacional de Direitos Humanos (PNDH-3).', 'É o plano do governo para os direitos humanos.'],
  D56435: ['Decreto 56.435/1965', 'Promulga a Convenção de Viena sobre Relações Diplomáticas.', 'É de onde vem a imunidade do diplomata.'],
  D97215: ['Decreto 97.215/1988', 'Fixou Miracema como capital provisória do Tocantins.', 'Antes de Palmas, a capital foi Miracema.'],
  D47570: ['Decreto 47.570/1959', 'Criou o Parque Nacional do Araguaia, na Ilha do Bananal.', 'É o parque federal da Ilha do Bananal.'],
  R217: ['Resolução 217 A (III) da ONU, de 1948', 'Aprovou a Declaração Universal dos Direitos Humanos.', 'É o documento de nascimento dos direitos humanos modernos.'],
  R1328: ['Resolução CFC 1.328/2011', 'Define a estrutura das Normas Brasileiras de Contabilidade.', 'Organiza os nomes das normas do contador: NBC TG, NBC TP, NBC PP…'],
  S473: ['Súmula 473 do STF', 'A administração pode anular seus próprios atos ilegais e revogar os inconvenientes ou inoportunos, respeitados os direitos adquiridos.', 'É a autotutela: a administração conserta o próprio erro sem precisar do juiz.'],
  S524: ['Súmula 524 do STF', 'Arquivado o inquérito por falta de provas, a ação penal não pode ser iniciada sem novas provas.', 'Arquivou? Só volta se aparecer prova nova.'],
  S145: ['Súmula 145 do STF', 'Não há crime quando a preparação do flagrante pela polícia torna impossível a sua consumação.', 'Armar para a pessoa cometer o crime não vale. Esperar ela cometer, vale.'],
  S611: ['Súmula 611 do STF', 'Transitada em julgado a condenação, cabe ao juízo das execuções aplicar a lei mais benigna.', 'Lei melhor veio depois da condenação? Quem aplica é o juiz da execução.'],
  S599: ['Súmula 599 do STJ', 'O princípio da insignificância é inaplicável aos crimes contra a administração pública.', 'Roubou pouco do governo? Continua sendo crime.'],
  S513: ['Súmula 513 do STJ', 'Trata da abolitio criminis temporária do Estatuto do Desarmamento, limitada no tempo e ao tipo de arma.', 'Foi o prazo de "perdão" para quem entregasse ou regularizasse a arma.'],
  S96: ['Súmula 96 do STJ', 'O crime de extorsão consuma-se independentemente da obtenção da vantagem indevida.', 'Ameaçou para ganhar algo e a vítima agiu? Já é extorsão completa, mesmo sem receber.'],
  S593: ['Súmula 593 do STJ', 'O estupro de vulnerável se configura com a prática de ato libidinoso com menor de 14 anos, sendo irrelevante o consentimento.', 'Menor de 14 anos: o "sim" da vítima não vale nada para a lei.'],
  S536: ['Súmula 536 do STJ', 'A suspensão condicional do processo e a transação penal não se aplicam aos delitos sujeitos ao rito da Lei Maria da Penha.', 'Violência doméstica contra a mulher não tem acordo de juizado.'],
  S2: ['Súmula 2 do STJ', 'Não cabe habeas data se não houve recusa de informações por parte da autoridade administrativa.', 'Primeiro peça no balcão. Só vá ao juiz se negarem.'],
  SV11: ['Súmula Vinculante 11 (STF)', 'Só é lícito o uso de algemas em caso de resistência, fundado receio de fuga ou perigo à integridade física, justificado por escrito.', 'Algema não é regra. Usou, tem que explicar no papel.'],
  SV14: ['Súmula Vinculante 14 (STF)', 'É direito do defensor ter acesso amplo aos elementos de prova já documentados no procedimento investigatório.', 'O advogado vê o que já está no papel, não a diligência que ainda está acontecendo.'],
  SV25: ['Súmula Vinculante 25 (STF)', 'É ilícita a prisão civil de depositário infiel, qualquer que seja a modalidade do depósito.', 'Dívida não dá cadeia no Brasil, só a pensão alimentícia.'],
  T280: ['Tema 280 do STF', 'A entrada forçada em domicílio sem mandado só é lícita com fundadas razões, justificadas depois, de que há flagrante no interior.', 'Entrou sem mandado? Precisa provar que já havia motivo concreto antes de entrar.'],
  T506: ['Tema 506 do STF', 'O porte de maconha para uso pessoal não é crime, mas segue ilícito. Presume-se usuário quem tem até 40 g ou 6 plantas fêmeas.', 'Até 40 gramas para uso: não é crime, mas ainda é proibido.'],
  T532: ['Tema 532 do STF', 'É constitucional delegar o poder de polícia, por lei, a pessoas jurídicas de direito privado da administração indireta que prestem serviço público em regime não concorrencial.', 'Empresa pública de trânsito pode multar, se a lei autorizar.'],
  T541: ['Tema 541 do STF', 'O exercício do direito de greve é vedado aos policiais civis e a todos os servidores que atuem diretamente na segurança pública.', 'Polícia não faz greve.'],
  T592: ['Tema 592 do STF', 'O Estado é responsável pela morte de detento quando descumpre o dever específico de proteção.', 'O preso está sob guarda do Estado. Morreu lá dentro por falha na proteção, o Estado responde.'],
  T940: ['Tema 940 do STF', 'A ação de indenização deve ser proposta contra o Estado, e não contra o agente público autor do ato.', 'A vítima processa o Estado. Depois, o Estado cobra do servidor que teve culpa.'],
  T1144: ['Tema 1.144 do STJ', 'O aumento de pena do repouso noturno no furto depende do horário, sendo irrelevante se o local é habitado.', 'Furtou de madrugada, a pena aumenta, mesmo em loja vazia.'],
  T1199: ['Tema 1.199 do STF', 'Fixou que a improbidade exige dolo e que a nova regra não alcança as condenações já transitadas em julgado.', 'Improbidade por descuido acabou, mas quem já tinha condenação final não se livra.'],
};

/** Nomes por extenso que levam ao mesmo verbete de uma lei ou sigla. */
const NOMES: [RegExp, string][] = [
  [/Lei Orgânica Nacional das Polícias Civis/, 'L14735'], [/Estatuto da PC-TO/, 'L3461'], [/Lei Maria da Penha/, 'L11340'], [/Lei Henry Borel/, 'L14344'],
  [/Lei de Drogas/, 'L11343'], [/Lei de Abuso de Autoridade/, 'L13869'], [/Lei de Execução Penal/, 'L7210'], [/Lei de Licitações(?: e Contratos)?/, 'L14133'],
  [/Lei de Improbidade(?: Administrativa)?/, 'L8429'], [/Lei de Acesso à Informação/, 'L12527'], [/Lei Geral de Proteção de Dados(?: Pessoais)?/, 'L13709'],
  [/Marco Civil da Internet|Marco Civil/, 'L12965'], [/Estatuto do Desarmamento/, 'L10826'], [/Estatuto da Juventude/, 'L12852'], [/Estatuto da Pessoa Idosa|Estatuto do Idoso/, 'L10741'],
  [/Estatuto da Criança e do Adolescente/, 'L8069'], [/Código de Trânsito Brasileiro/, 'L9503'], [/Pacote Anticrime/, 'L13964'],
  [/Código de Processo Penal(?! Militar)/, 'DL3689'], [/Código Penal(?! Militar)/, 'DL2848'], [/Convenção de Budapeste/, 'D11491'],
  [/Pacto de San José(?: da Costa Rica)?|Convenção Americana(?: sobre Direitos Humanos| de Direitos Humanos)?/, 'D678'],
  [/Declaração Universal dos Direitos Humanos/, 'R217'], [/Lei das Contravenções Penais/, 'DL3688'], [/Lei Orgânica Nacional/, 'L14735'],
];

const SIGLAS: Record<string, Verbete> = {
  CF: ['CF', 'Constituição da República Federativa do Brasil de 1988.', 'É a lei mais importante do país. Nenhuma outra pode contrariar ela.'],
  CPP: ['CPP', 'Código de Processo Penal (Decreto-Lei 3.689/1941).', 'É o manual de como se investiga e se julga um crime: inquérito, prova, prisão e prazos.'],
  CP: ['CP', 'Código Penal (Decreto-Lei 2.848/1940).', 'É o livro dos crimes e das penas.'],
  CPC: ['CPC', 'Em Contabilidade, Comitê de Pronunciamentos Contábeis. No Direito, Código de Processo Civil.', 'Aqui, contador obedece às normas do CPC; juiz de causa civil segue outro CPC, o código.'],
  STF: ['STF', 'Supremo Tribunal Federal, o guardião da Constituição, com 11 ministros.', 'É a última palavra quando o assunto é a Constituição.'],
  STJ: ['STJ', 'Superior Tribunal de Justiça, que uniformiza a interpretação das leis federais.', 'É a última palavra sobre as leis comuns.'],
  CNJ: ['CNJ', 'Conselho Nacional de Justiça, que faz o controle administrativo e disciplinar do Judiciário.', 'É a "corregedoria" dos juízes.'],
  TSE: ['TSE', 'Tribunal Superior Eleitoral.', 'É o chefe das eleições.'],
  TCU: ['TCU', 'Tribunal de Contas da União, que auxilia o Congresso no controle externo.', 'É o fiscal do dinheiro federal. Não é do Judiciário.'],
  MP: ['MP', 'Ministério Público: instituição que defende a ordem jurídica e é titular da ação penal pública.', 'É o promotor: ele acusa e fiscaliza a polícia (controle externo).'],
  PGR: ['PGR', 'Procurador-Geral da República, chefe do Ministério Público da União.', 'É o chefe dos procuradores federais.'],
  AGU: ['AGU', 'Advocacia-Geral da União.', 'É o advogado do governo federal.'],
  PGFN: ['PGFN', 'Procuradoria-Geral da Fazenda Nacional.', 'É quem cobra na Justiça as dívidas de impostos federais.'],
  OAB: ['OAB', 'Ordem dos Advogados do Brasil.', 'É o conselho dos advogados.'],
  CPI: ['CPI', 'Comissão Parlamentar de Inquérito, com poderes de investigação próprios das autoridades judiciais.', 'Deputados e senadores investigam, mas não condenam nem mandam grampear.'],
  EC: ['EC', 'Emenda Constitucional.', 'É a mudança no texto da Constituição.'],
  PEC: ['PEC', 'Proposta de Emenda à Constituição.', 'É a emenda antes de ser aprovada.'],
  LC: ['LC', 'Lei Complementar, aprovada por maioria absoluta.', 'É uma lei mais difícil de aprovar, para assuntos que a Constituição manda.'],
  ADCT: ['ADCT', 'Ato das Disposições Constitucionais Transitórias.', 'São as regras de passagem da Constituição. O art. 13 criou o Tocantins.'],
  ADI: ['ADI', 'Ação Direta de Inconstitucionalidade.', 'É o pedido ao STF para derrubar uma lei que contraria a Constituição.'],
  ADO: ['ADO', 'Ação Direta de Inconstitucionalidade por Omissão.', 'É para quando o problema é a lei que NÃO foi feita.'],
  RE: ['RE', 'Recurso Extraordinário, julgado pelo STF.', 'É o recurso que leva a briga até o Supremo.'],
  ARE: ['ARE', 'Agravo em Recurso Extraordinário.', 'É o recurso para o Supremo aceitar analisar o caso.'],
  RHC: ['RHC', 'Recurso em Habeas Corpus.', 'É o recurso quando o habeas corpus foi negado.'],
  HC: ['HC', 'Habeas corpus: protege a liberdade de locomoção.', 'É para quem está preso, ou pode ser preso, ilegalmente.'],
  MS: ['MS', 'Mandado de segurança: protege direito líquido e certo não amparado por habeas corpus ou habeas data.', 'É para direito que se prova só com documento.'],
  MI: ['MI', 'Mandado de injunção: usado quando falta norma que torne viável um direito constitucional.', 'Você tem o direito, mas falta a lei para usar.'],
  SV: ['SV', 'Súmula Vinculante, do STF, obrigatória para juízes e para a administração.', 'É uma ordem do Supremo que todo mundo tem que seguir.'],
  LIMPE: ['LIMPE', 'Legalidade, Impessoalidade, Moralidade, Publicidade e Eficiência: os princípios do art. 37 da Constituição.', 'Administração pública tem que ser LIMPE.'],
  PAD: ['PAD', 'Processo Administrativo Disciplinar.', 'É o "julgamento" interno do servidor que fez coisa errada.'],
  CTN: ['CTN', 'Código Tributário Nacional.', 'É a lei dos impostos. O art. 78 define poder de polícia.'],
  CLT: ['CLT', 'Consolidação das Leis do Trabalho.', 'É a lei de quem tem carteira assinada.'],
  ECA: ['ECA', 'Estatuto da Criança e do Adolescente (Lei 8.069/1990).', 'Criança: até 12 incompletos. Adolescente: de 12 a 18.'],
  CTB: ['CTB', 'Código de Trânsito Brasileiro (Lei 9.503/1997).', 'É a lei do trânsito.'],
  LEP: ['LEP', 'Lei de Execução Penal (Lei 7.210/1984).', 'É a lei de como a pena é cumprida.'],
  LCP: ['LCP', 'Lei das Contravenções Penais (Decreto-Lei 3.688/1941).', 'É a lista dos "crimes pequenos".'],
  LICP: ['LICP', 'Lei de Introdução ao Código Penal (Decreto-Lei 3.914/1941).', 'Diz a diferença entre crime e contravenção.'],
  TCO: ['TCO', 'Termo Circunstanciado de Ocorrência.', 'É o registro simples dos casos menores, no lugar do inquérito.'],
  JECRIM: ['JECRIM', 'Juizado Especial Criminal, da Lei 9.099/1995.', 'É a Justiça rápida dos casos menores.'],
  DH: ['DH', 'Direitos humanos.', 'São os direitos que você tem só por ser gente.'],
  DUDH: ['DUDH', 'Declaração Universal dos Direitos Humanos, de 1948.', 'É a lista de direitos que o mundo escreveu depois da guerra.'],
  PIDCP: ['PIDCP', 'Pacto Internacional sobre Direitos Civis e Políticos.', 'É o tratado das liberdades: vida, voto, expressão.'],
  PIDESC: ['PIDESC', 'Pacto Internacional sobre Direitos Econômicos, Sociais e Culturais.', 'É o tratado de trabalho, saúde e educação.'],
  ONU: ['ONU', 'Organização das Nações Unidas.', 'É o "condomínio" dos países do mundo.'],
  OEA: ['OEA', 'Organização dos Estados Americanos.', 'É a "ONU" só das Américas.'],
  CIDH: ['CIDH', 'Comissão Interamericana de Direitos Humanos.', 'Recebe a denúncia. Quem julga é a Corte.'],
  CADH: ['CADH', 'Convenção Americana sobre Direitos Humanos (Pacto de San José).', 'É o principal tratado de direitos humanos das Américas.'],
  IDC: ['IDC', 'Incidente de Deslocamento de Competência, pedido pelo PGR ao STJ.', 'Leva para a Justiça Federal um caso grave que o estado não está resolvendo.'],
  CDPD: ['CDPD', 'Convenção sobre os Direitos das Pessoas com Deficiência.', 'É um tratado que vale aqui como emenda constitucional.'],
  PNDH: ['PNDH', 'Programa Nacional de Direitos Humanos.', 'É o plano do governo para os direitos humanos.'],
  MNPCT: ['MNPCT', 'Mecanismo Nacional de Prevenção e Combate à Tortura.', 'São os peritos que visitam os locais de privação de liberdade.'],
  CNPCT: ['CNPCT', 'Comitê Nacional de Prevenção e Combate à Tortura.', 'É o comitê que coordena o combate à tortura.'],
  SNPCT: ['SNPCT', 'Sistema Nacional de Prevenção e Combate à Tortura.', 'É o conjunto: comitê, mecanismo e outros órgãos.'],
  LGBTQIA: ['LGBTQIA+', 'Lésbicas, gays, bissexuais, pessoas trans, queer, intersexo, assexuais e outras identidades.', 'Para o STF, homofobia e transfobia são punidas como racismo.'],
  FUMPOL: ['FUMPOL', 'Fundo estadual da Polícia Civil do Tocantins, para onde vai a multa que substitui a suspensão.', 'O servidor paga a punição no bolso, e o dinheiro vai para esse fundo.'],
  TO: ['TO', 'Estado do Tocantins.', 'O caçula dos estados, criado em 1988.'],
  'PC-TO': ['PC-TO', 'Polícia Civil do Estado do Tocantins.', 'É a sua futura casa.'],
  'PM-TO': ['PM-TO', 'Polícia Militar do Estado do Tocantins.', 'É a polícia fardada, que faz a prevenção na rua.'],
  CBMTO: ['CBMTO', 'Corpo de Bombeiros Militar do Estado do Tocantins.', 'São os bombeiros do estado.'],
  PF: ['PF', 'Polícia Federal, a polícia judiciária da União.', 'Investiga o que é federal.'],
  PM: ['PM', 'Polícia Militar: polícia ostensiva e preservação da ordem pública.', 'É a farda na rua, para prevenir.'],
  DF: ['DF', 'Distrito Federal.', 'Onde fica Brasília. Acumula funções de estado e de município.'],
  UF: ['UF', 'Unidade da Federação.', 'É cada estado e o Distrito Federal.'],
  IBGE: ['IBGE', 'Instituto Brasileiro de Geografia e Estatística.', 'É quem faz o Censo.'],
  PIB: ['PIB', 'Produto Interno Bruto: soma dos bens e serviços finais produzidos.', 'É o tamanho da economia.'],
  IDH: ['IDH', 'Índice de Desenvolvimento Humano: renda, saúde e educação. Em "Corte IDH", é Interamericana de Direitos Humanos.', 'Mede como o povo vive, não só quanto dinheiro existe.'],
  MATOPIBA: ['MATOPIBA', 'Região agrícola formada por áreas de Maranhão, Tocantins, Piauí e Bahia.', 'MA + TO + PI + BA: a fronteira da soja.'],
  UHE: ['UHE', 'Usina hidrelétrica.', 'É a barragem que faz energia. Exemplo: Lajeado.'],
  INPE: ['INPE', 'Instituto Nacional de Pesquisas Espaciais.', 'É quem mede o desmatamento por satélite.'],
  PRODES: ['PRODES', 'Projeto do INPE que calcula a taxa anual de desmatamento por satélite.', 'É a foto anual do desmatamento.'],
  SNUC: ['SNUC', 'Sistema Nacional de Unidades de Conservação (Lei 9.985/2000).', 'É a "família" dos parques e reservas.'],
  UNESCO: ['UNESCO', 'Organização das Nações Unidas para a Educação, a Ciência e a Cultura.', 'É a parte da ONU que declara os patrimônios da humanidade.'],
  DNIT: ['DNIT', 'Departamento Nacional de Infraestrutura de Transportes.', 'Cuida das rodovias federais.'],
  ANA: ['ANA', 'Agência Nacional de Águas e Saneamento Básico.', 'Cuida do uso dos rios federais.'],
  BACEN: ['BACEN', 'Banco Central do Brasil, autarquia de natureza especial.', 'É o banco dos bancos: cuida do dinheiro e do Pix.'],
  ANCINE: ['ANCINE', 'Agência Nacional do Cinema, autarquia.', 'Cuida do cinema. É administração indireta.'],
  INPI: ['INPI', 'Instituto Nacional da Propriedade Industrial, autarquia.', 'É onde se registra marca e patente.'],
  CNH: ['CNH', 'Carteira Nacional de Habilitação.', 'É a carteira de motorista. Serve de identificação civil.'],
  CPF: ['CPF', 'Cadastro de Pessoas Físicas.', 'É o seu número na Receita.'],
  CNPJ: ['CNPJ', 'Cadastro Nacional da Pessoa Jurídica.', 'É o CPF das empresas.'],
  RG: ['RG', 'Registro Geral, o documento de identidade.', 'É a identidade.'],
  RENAVAM: ['RENAVAM', 'Registro Nacional de Veículos Automotores.', 'É o "CPF" do carro.'],
  MRPR: ['MRPR', 'Manual de Redação da Presidência da República.', 'É o guia de como escrever documento oficial.'],
  // Informática
  IPV4: ['IPv4', 'Endereço de internet de 32 bits, em quatro números, como 192.168.0.1.', 'É o endereço antigo, que está acabando.'],
  IPV6: ['IPv6', 'Endereço de internet de 128 bits, em letras e números.', 'É o endereço novo, com número de sobra para todo mundo.'],
  VPN: ['VPN', 'Virtual Private Network, rede privada virtual: um túnel criptografado pela internet.', 'É um túnel: quem está fora não vê o que passa, e o site vê o IP da VPN, não o seu.'],
  HTTPS: ['HTTPS', 'HTTP com criptografia (TLS) entre o navegador e o site.', 'O cadeado protege o caminho. Não prova que o site é honesto.'],
  HTTP: ['HTTP', 'Hypertext Transfer Protocol, o protocolo das páginas da web, na porta 80.', 'É o idioma entre o navegador e o site, sem cadeado.'],
  TLS: ['TLS', 'Transport Layer Security, protocolo que criptografa a comunicação.', 'É o "S" do HTTPS.'],
  SMTP: ['SMTP', 'Simple Mail Transfer Protocol, usado para enviar e-mails.', 'SMTP: "Sua Mensagem Tá Partindo". Serve para enviar.'],
  IMAP: ['IMAP', 'Internet Message Access Protocol: lê e-mails mantendo-os no servidor.', 'Lê no celular, aparece lido no computador.'],
  POP3: ['POP3', 'Post Office Protocol, versão 3: baixa os e-mails para o aparelho.', 'Puxa a mensagem para o aparelho.'],
  DNS: ['DNS', 'Domain Name System: traduz nomes de sites em endereços IP.', 'É a agenda da internet: você fala o nome, ele acha o número.'],
  FTP: ['FTP', 'File Transfer Protocol, para transferir arquivos.', 'F de File: serve para levar arquivos.'],
  SSH: ['SSH', 'Secure Shell: acesso remoto criptografado.', 'É controlar um computador de longe, com segurança.'],
  'TCP/IP': ['TCP/IP', 'Conjunto de protocolos que faz a internet funcionar.', 'TCP cuida da entrega certa. IP cuida do endereço.'],
  OSI: ['OSI', 'Modelo de referência com 7 camadas para a comunicação em redes.', 'É o mapa que divide a rede em 7 andares, do cabo ao aplicativo.'],
  NAT: ['NAT', 'Network Address Translation: vários aparelhos usam um só IP público.', 'É a portaria do prédio: um endereço na rua, muitos apartamentos dentro.'],
  CGNAT: ['CGNAT', 'Carrier-Grade NAT: a operadora divide um IP público entre muitos clientes.', 'Mesmo IP para muita gente. Por isso é preciso a porta lógica para achar o usuário.'],
  DMZ: ['DMZ', 'Zona desmilitarizada: área da rede entre a internet e a rede interna.', 'É a recepção da empresa: a visita fica ali e não entra.'],
  MAC: ['MAC', 'Endereço físico da placa de rede.', 'É o "chassi" da placa de rede.'],
  LAN: ['LAN', 'Rede local, de uma casa ou empresa.', 'É a rede da sua casa.'],
  PAN: ['PAN', 'Rede pessoal, de curtíssimo alcance, como o Bluetooth.', 'É a rede ao redor do seu corpo.'],
  URL: ['URL', 'Endereço de um recurso na internet.', 'É o que você digita para abrir o site.'],
  API: ['API', 'Interface para um programa conversar com outro.', 'É o garçom entre dois sistemas.'],
  GPS: ['GPS', 'Sistema de localização por satélite.', 'Diz onde o aparelho está.'],
  IMEI: ['IMEI', 'Número único que identifica o aparelho celular.', 'É o RG do aparelho. Troca o chip, ele continua igual.'],
  ICCID: ['ICCID', 'Número de série do chip (SIM card).', 'É o RG do chip.'],
  ERB: ['ERB', 'Estação Rádio Base, a antena da telefonia celular.', 'É a torre. Mostra a região onde o celular estava, não o ponto exato.'],
  SMS: ['SMS', 'Mensagem de texto da telefonia.', 'É o torpedo. Golpe por SMS é smishing.'],
  UTC: ['UTC', 'Tempo Universal Coordenado, a hora de referência mundial.', 'Palmas é UTC−3: tire 3 horas da hora UTC.'],
  EXIF: ['EXIF', 'Metadados da foto: data, aparelho e às vezes localização.', 'É a etiqueta escondida atrás da foto.'],
  OSINT: ['OSINT', 'Inteligência de fontes abertas.', 'É investigar com o que está público na internet.'],
  'SHA-256': ['SHA-256', 'Função hash que gera um resumo de 256 bits.', 'É a impressão digital do arquivo. Mudou uma vírgula, muda tudo.'],
  MD5: ['MD5', 'Função hash antiga, hoje insegura.', 'É uma impressão digital que já dá para falsificar.'],
  AES: ['AES', 'Criptografia simétrica.', 'Uma chave só: a mesma fecha e abre.'],
  RSA: ['RSA', 'Criptografia assimétrica.', 'Duas chaves: a pública fecha, a privada abre.'],
  MFA: ['MFA', 'Autenticação multifator.', 'Senha mais outra prova, como um código no celular.'],
  'ICP': ['ICP', 'Infraestrutura de Chaves Públicas. No Brasil, ICP-Brasil.', 'É o "cartório" da assinatura digital.'],
  DMARC: ['DMARC', 'Regra que diz o que fazer com e-mail que falha na verificação de remetente.', 'É o porteiro que barra e-mail com remetente falso.'],
  WHOIS: ['WHOIS', 'Consulta de dados de registro de um domínio.', 'É descobrir em nome de quem está o site.'],
  KYC: ['KYC', 'Know Your Customer: identificação do cliente por bancos e exchanges.', 'É o cadastro com documento. Ajuda a achar o dono da carteira.'],
  IA: ['IA', 'Inteligência artificial.', 'A generativa cria texto, imagem e voz, e pode inventar coisa.'],
  UAC: ['UAC', 'Controle de Conta de Usuário do Windows.', 'É aquela janela "Deseja permitir…?".'],
  NTFS: ['NTFS', 'Sistema de arquivos do Windows, com permissões por usuário.', 'É o jeito de o Windows guardar e trancar arquivos.'],
  RAM: ['RAM', 'Memória de trabalho, volátil.', 'Desligou, apagou. Por isso não se desliga o computador ligado sem pensar.'],
  PDF: ['PDF', 'Formato de documento que mantém a aparência em qualquer aparelho.', 'Abre igual em todo lugar.'],
  CSV: ['CSV', 'Arquivo de texto com valores separados por vírgula ou ponto e vírgula.', 'É uma planilha sem enfeite.'],
  ZIP: ['ZIP', 'Formato de compactação de arquivos.', 'É a mala a vácuo dos arquivos.'],
  SQL: ['SQL', 'Linguagem de consulta a bancos de dados.', 'É como se faz pergunta para um banco de dados.'],
  LGPD: ['LGPD', 'Lei Geral de Proteção de Dados Pessoais (Lei 13.709/2018).', 'É a lei que diz como podem usar os seus dados.'],
  TI: ['TI', 'Tecnologia da Informação.', 'É o setor dos computadores.'],
  // Contabilidade, estatística e matemática
  ICMS: ['ICMS', 'Imposto estadual sobre circulação de mercadorias e alguns serviços.', 'É o imposto do estado embutido no que você compra.'],
  IPI: ['IPI', 'Imposto federal sobre produtos industrializados.', 'É o imposto que sai da fábrica.'],
  DRE: ['DRE', 'Demonstração do Resultado do Exercício.', 'É o extrato do ano: quanto entrou, quanto saiu, se deu lucro.'],
  DFC: ['DFC', 'Demonstração dos Fluxos de Caixa.', 'Mostra só o dinheiro que entrou e saiu de verdade.'],
  DMPL: ['DMPL', 'Demonstração das Mutações do Patrimônio Líquido.', 'Mostra como mudou a parte dos donos.'],
  DRA: ['DRA', 'Demonstração do Resultado Abrangente.', 'Inclui ganhos e perdas que não passam pela DRE.'],
  CMV: ['CMV', 'Custo das Mercadorias Vendidas.', 'É quanto custou o que você vendeu.'],
  CPV: ['CPV', 'Custo dos Produtos Vendidos, na indústria.', 'É quanto custou fabricar o que foi vendido.'],
  CSP: ['CSP', 'Custo dos Serviços Prestados.', 'É quanto custou fazer o serviço.'],
  NBC: ['NBC', 'Normas Brasileiras de Contabilidade.', 'São as regras do contador.'],
  CFC: ['CFC', 'Conselho Federal de Contabilidade.', 'É a "OAB" dos contadores.'],
  RLP: ['RLP', 'Realizável a longo prazo.', 'É o que a empresa vai receber depois de mais de um ano.'],
  PNC: ['PNC', 'Passivo não circulante.', 'São as dívidas de longo prazo.'],
  AIQ: ['AIQ', 'Amplitude interquartil: Q3 − Q1.', 'É o tamanho da "metade do meio" dos dados.'],
  MMC: ['MMC', 'Mínimo múltiplo comum.', 'Responde: "quando os dois se encontram de novo?".'],
  MDC: ['MDC', 'Máximo divisor comum.', 'Responde: "qual o maior pedaço igual possível?".'],
};

/** Siglas que mudam de sentido conforme a matéria. */
const POR_MATERIA: Partial<Record<MateriaId, Record<string, Verbete>>> = {
  contabilidade: {
    PL: ['PL', 'Patrimônio líquido: ativo menos passivo.', 'É o que sobra para os donos depois de pagar tudo.'],
    PC: ['PC', 'Passivo circulante.', 'São as dívidas de curto prazo, até 1 ano.'],
    CPC: ['CPC', 'Comitê de Pronunciamentos Contábeis.', 'É quem escreve as regras da contabilidade brasileira.'],
  },
  estatistica: { CV: ['CV', 'Coeficiente de variação: desvio padrão dividido pela média.', 'Compara a variação de coisas diferentes, em porcentagem.'] },
  matematica: {
    PA: ['PA', 'Progressão aritmética: cada termo soma a mesma razão.', 'Sobe de degrau em degrau igual: 2, 5, 8, 11.'],
    PG: ['PG', 'Progressão geométrica: cada termo multiplica pela mesma razão.', 'Vai multiplicando: 2, 6, 18, 54.'],
  },
};
const IP_REDE: Verbete = ['IP', 'Internet Protocol: o número que identifica um aparelho na rede.', 'É o endereço do aparelho na internet. Com data, hora e porta, ajuda a achar quem usou.'];
const IP_INQ: Verbete = ['IP', 'Inquérito policial: procedimento administrativo que reúne provas de autoria e materialidade.', 'É a pasta da investigação, presidida pelo delegado.'];
const PC_POL: Verbete = ['PC', 'Polícia Civil: polícia judiciária dos estados, que apura infrações penais.', 'É a que investiga depois que o crime aconteceu.'];
const PC_COMP: Verbete = ['PC', 'Computador pessoal.', 'É o computador comum.'];
const SIM_CHIP: Verbete = ['SIM', 'Cartão que identifica a linha do cliente na operadora. O eSIM é a versão digital.', 'É o chip do celular.'];

const IDH_CORTE: Verbete = ['IDH', 'Interamericana de Direitos Humanos. A Comissão IDH recebe e investiga a denúncia; a Corte IDH julga o Estado.', 'A Comissão é a porta de entrada. A Corte é quem dá a sentença contra o país.'];

export function verbeteDe(chave: string, m?: MateriaId): Verbete | undefined {
  if (chave.startsWith('#')) return LEIS[chave.slice(1)];
  const info = m === 'informatica' || !m;
  if (chave === 'IP') return info ? IP_REDE : m === 'penal' || m === 'processo_penal' || m === 'legislacao' ? IP_INQ : IP_REDE;
  if (chave === 'PC' && m !== 'contabilidade') return info ? PC_COMP : PC_POL;
  if (chave === 'MS' && m === 'informatica') return undefined; // MS Word, MS Excel
  if (chave === 'IDH' && m === 'direitos_humanos') return IDH_CORTE;
  if (chave === 'SIM') return info ? SIM_CHIP : undefined;
  return (m && POR_MATERIA[m]?.[chave]) || SIGLAS[chave];
}

const TIPO: Record<string, string> = {
  lei: 'L', leis: 'L', 'lei complementar': 'LC', lc: 'LC', decreto: 'D', 'decreto-lei': 'DL', 'emenda constitucional': 'EC', ec: 'EC',
  mp: 'MP', 'medida provisória': 'MP', resolução: 'R', súmula: 'S', 'súmula vinculante': 'SV', sv: 'SV', tema: 'T',
};
const RE_LEI = /(?<![\wÀ-ú])(Decreto-Lei|Decreto|Lei Complementar|Leis|Lei|LC|Emenda Constitucional|EC|Medida Provisória|MP|Resolução|Súmula Vinculante|Súmula|SV|Tema)((?:\s+(?:estadual|federal|Estadual|Federal|TO|do STF|do STJ|CFC|STF|STJ))*(?:\s+n(?:\.\s?[º°o]|[º°o.]))?\s+)(\d{1,3}(?:\.\d{3})+|\d+)(?:-\d)?(?:\/\d{4})?/;
const RE_NOME = NOMES.map(([r]) => r.source).join('|');
const TODAS = [...new Set([...Object.keys(SIGLAS), ...Object.values(POR_MATERIA).flatMap((x) => Object.keys(x!)), 'IP', 'PC', 'SIM', 'IPv4', 'IPv6'])]
  .filter((s) => s !== 'IPV4' && s !== 'IPV6').sort((a, b) => b.length - a.length).map((s) => s.replace(/[/\-]/g, '\\$&'));
const RE_TUDO = () => new RegExp(`${RE_LEI.source}|(${RE_NOME})|(?<![\\wÀ-ú/-])(${TODAS.join('|')})(?![\\wÀ-ú]|-[A-Z])|(?<![\\d.,/])(\\d{1,2}\\.\\d{3})\\/(?:19|20)\\d{2}`, 'g');

/** Chave do dicionário para cada menção; null quando não há verbete. */
function chaveDe(x: RegExpMatchArray, m?: MateriaId): string | null {
  const g = x as unknown as (string | undefined)[];
  let k: string | null = null;
  if (g[1]) k = '#' + TIPO[g[1].toLowerCase()] + g[3]!.replace(/\./g, '');
  else if (g[4]) k = '#' + (NOMES.find(([r]) => new RegExp(`^(?:${r.source})$`).test(g[4]!))?.[1] ?? '');
  else if (g[5]) k = /^IPv/.test(g[5]) ? g[5].toUpperCase() : g[5];
  else if (g[6]) k = '#L' + g[6].replace('.', '');
  return k && verbeteDe(k, m) ? k : null;
}

/** Recebe HTML já escapado e sublinha em azul as leis e siglas (fora das tags). */
export function ligar(html: string, m?: MateriaId, menos: string[] = []): string {
  const re = RE_TUDO();
  return html.split(/(<[^>]+>)/).map((p) => (p.startsWith('<') ? p : p.replace(re, (...a) => {
    const x = a as unknown as RegExpMatchArray;
    const k = chaveDe(x, m);
    if (!k || menos.includes(k)) return a[0];
    return `<span class="gl" role="button" data-gl="${k}"${m ? ` data-m="${m}"` : ''}>${a[0]}</span>`;
  }))).join('');
}

/** Leis citadas sem verbete (usado na validação). */
export function semVerbete(texto: string): string[] {
  return [...texto.matchAll(new RegExp(RE_LEI.source, 'g'))].filter((x) => !chaveDe(x)).map((x) => x[0]);
}

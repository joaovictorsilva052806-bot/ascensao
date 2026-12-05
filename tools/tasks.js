// ---------- Tasks Lendárias (só 18+, aba própria): spec da EVA (#22) ----------
// O app NUNCA guarda, recebe ou repassa dinheiro. Quem paga é sempre um terceiro, direto ao jogador (comprador, plataforma).
// O app só guia o passo a passo (3 passos), o jogador marca cada passo e ganha Ouro ao concluir (uma vez por task, valor pela raridade).
// Task que depende de compra (buy:true, ex.: cashback) NÃO dá Ouro: o app nunca premia compra.
// Sem link de afiliado do criador: só as páginas oficiais. Nada de Ouro/XP por convidar jogador do app. Sem ranking de dinheiro.
// Só ADICIONA prog.tp = {id:{s:{n:dia}, f:dia}} e prog.tpwal (dia em que a Carteira abriu). A Carteira real (o que o jogador
// anotou que recebeu) fica só no aparelho, numa chave própria FORA do prog (nunca sobe para a planilha).
// Trava de idade: só 18+ (ad18); sem idade no /comecar/, 14-17, até 13 e autorização de responsável = a aba nem aparece.
// Mistério: a aba abre na 1ª missão concluída; as tasks se revelam uma a uma (3 à vista + 1 a cada task concluída);
// a 1ª Task Lendária concluída desbloqueia a Carteira e a meta do dia.
// Missões de parceiros (antes tools/lendaria.*, #189): vêm de missoes-lendarias.json para trocar sem trem; sem o arquivo, fica só a lista fixa.
// Entram no topo da aba (fora da revelação 1 a 1), com selo "Publicidade · parceiro". "teste": true = só o Modo Criador vê.
// "compra": true = não dá Ouro (#196). "indicacao": true = link de indicação do criador: o card avisa a comissão, sem letra miúda.
// Dados conferidos em 27/11/2026: /mnt/project-files/ascensao/receita/plataformas-que-pagam-27nov.md (valores mudam: vale o app de cada plataforma).
const TP_META=50,TP_SHOW=3;
// Escada v2.0 (EVA 02/12 + pedido do JV 05/12): Comum → Rara → Épica → Lendária. 2 feitas de uma raridade abrem a próxima.
// Dentro de uma raridade aberta, todas ficam à vista (fim do "3 de 22 reveladas"). Raridade fechada mostra só "???".
// Recompensa fixa, anunciada antes: Ouro pela raridade (1 vez por task) e título ao abrir cada raridade. Nada aleatório.
const TP_TIER={c:["Comum",20],r:["Rara",35],e:["Épica",60],l:["Lendária",100]};
const TP_ORD=["c","r","e","l"],TP_UP=2,TP_PL_N={c:"Comuns",r:"Raras",e:"Épicas",l:"Lendárias"},TP_ICO={c:"⚪",r:"🔵",e:"🟣",l:"🟡"};
const TP_RANK={r:["tp_t_r","Explorador"],e:["tp_t_e","Veterano"],l:["tp_t_l","Lenda"]};
const TP_NOTE="Quem paga é sempre o comprador ou a plataforma, direto para você. O app não guarda seu link, quem você indicou nem dinheiro nenhum. Valores mudam: vale o que está no app de cada plataforma. Meta não é promessa de ganho.";
const TP_WREF="Proibido criar conta no lugar de outra pessoa, usar dados de outra pessoa ou mandar o link em massa ou em grupo: a plataforma cancela o prêmio e a conta. Indique só quem realmente vai usar.";
const TP_WJOB="Ninguém sério cobra para você começar. Se pedirem taxa, depósito ou \"kit\", é golpe: saia.";
const TP_L=[
 {id:"desapega",ja:"Nada para vender? Quase toda casa tem: roupa que não serve, celular ou fone antigo, livro, brinquedo, móvel parado, ferramenta, panela, acessório de videogame.",tier:"l",t:"📦 Desapega",pay:"O preço que você combinar, sem comissão na venda direta.",when:"💸 Cai hoje: Pix do comprador na hora da venda.",
  warn:"Nunca entregue antes de o dinheiro cair na sua conta. Confira o Pix no app do seu banco: print de comprovante não vale. Entrega em local público e movimentado.",
  links:[["OLX","https://www.olx.com.br/"],["Facebook Marketplace","https://www.facebook.com/marketplace/"],["Enjoei","https://www.enjoei.com.br/"]],
  s:["Escolher 1 coisa parada e tirar 3 fotos com luz natural, mostrando defeitos se tiver.",
     "Anunciar com preço um pouco abaixo dos anúncios iguais (vende mais rápido).",
     "Vendeu: conferiu o Pix no SEU banco e só então entregou, em local público."]},
 {id:"cashback",buy:true,ja:"Já tem conta? Pule o passo 1: só ative o cashback antes da próxima compra que você já ia fazer.",tier:"c",t:"🛍️ Cashback nas compras de Natal",pay:"De volta uma parte da compra que você já ia fazer (costuma ser 3% a 15%).",when:"⏳ Pendente em 1 a 2 dias; libera quando a loja confirma a compra.",
  warn:"Só vale para compra que você já ia fazer: não compre só pelo cashback. Abra a loja pelo app de cashback e compre no mesmo acesso, sem bloqueador de anúncio.",
  links:[["Cuponomia","https://www.cuponomia.com.br/"],["Méliuz","https://www.meliuz.com.br/"]],
  s:["Criar a SUA conta na Cuponomia ou no Méliuz.",
     "Achar a loja no app de cashback e ativar o cashback antes de comprar.",
     "Comprar nesse mesmo acesso e conferir o cashback pendente no app."]},
 {id:"mpago",ja:"Já tem conta? Ótimo: o link de Convide e ganhe já está no seu app. Não conhece ninguém que vende? Faça o Cashback, que não depende de indicar.",tier:"l",t:"💳 Indique a maquininha",pay:"Mercado Pago: até R$ 30 por contato que usar o app e prêmio maior se ele comprar a maquininha (o valor muda por campanha: confira no app). PagBank também paga por maquininha ativada.",when:"⏳ Poucos dias depois que a pessoa cumpre a regra.",
  warn:TP_WREF,links:[["Mercado Pago","https://www.mercadopago.com.br/"],["PagBank","https://pagbank.com.br/"]],
  s:["Abrir \"Convide e ganhe\" no app e ler quanto paga, a regra e o prazo.",
     "Listar até 3 pessoas que vendem e precisam de maquininha (comércio, autônomo, personal).",
     "Mandar o link no WhatsApp, uma pessoa por vez, explicando o benefício dela."]},
 {id:"pinion",tier:"c",t:"🛒 Missões no mercado e pesquisas (PiniOn)",pay:"Valor de cada missão aparece no app antes de aceitar: pesquisa, foto de gôndola ou preço, cliente oculto.",when:"⏳ Cai no saldo do app depois que a resposta é aprovada; saque por Pix a partir do mínimo do app.",
  warn:TP_WJOB+" Foto só da gôndola e do preço: sem rosto de ninguém. Missão na rua, só em lugar movimentado e de dia.",links:[["PiniOn","https://pinion.app/"]],
  s:["Baixar o PiniOn pela loja oficial e completar o perfil.",
     "Fazer 1 pesquisa no app e 1 missão perto de você (mercado ou farmácia), se aparecer.",
     "Resposta aprovada: ver o saldo e sacar por Pix quando chegar no mínimo."]},
 {id:"prolific",ja:"Já tem conta? Ative as notificações de estudo: as vagas somem em minutos.",tier:"r",t:"🔬 Pesquisas acadêmicas (Prolific)",pay:"Estudos pagos em libra ou dólar. Saque a partir de £6 / US$ 6.",when:"⏳ Depois de aprovado, saque no PayPal no mesmo dia (os 4 primeiros têm 72 h de espera). Pode ter fila para entrar.",
  warn:"Precisa de PayPal e de verificação de identidade. Responda com atenção: resposta apressada é rejeitada e não paga.",links:[["Prolific","https://www.prolific.com/"]],
  s:["Criar a conta de participante e fazer a verificação de identidade.",
     "Completar o perfil inteiro (mais estudos aparecem para quem tem perfil completo).",
     "Fazer 1 estudo do começo ao fim e conferir o saldo aprovado."]},
 {id:"afiliado",tier:"l",t:"🛍️ Afiliado: comissão por produto vendido (Shopee, Amazon ou Mercado Livre)",pay:"Uma % de cada compra feita pelo seu link. Varia por categoria e muda com o programa: veja no painel antes de divulgar.",when:"⏳ Shopee: até o dia 10 do mês, a partir de R$ 30. Amazon: cerca de 60 dias depois do mês da venda, a partir de R$ 30.",
  warn:"Grátis para entrar: quem cobra \"curso obrigatório\" para isso não é o programa. Avise que é link de afiliado (#publi) e nada de mandar em massa ou em grupo que não é seu. Comprar pelo próprio link não conta.",links:[["Shopee Afiliados","https://affiliate.shopee.com.br/"],["Amazon Associados","https://associados.amazon.com.br/"],["Mercado Livre Afiliados","https://www.mercadolivre.com.br/l/afiliados-home"]],
  s:["Escolher 1 programa e fazer o cadastro com os seus dados (CPF) e a sua rede pública.",
     "Separar 3 produtos que você usa de verdade e gerar o link de cada um.",
     "Postar 1 indicação honesta com #publi no seu status ou rede e acompanhar as vendas no painel."]},
 {id:"inter",ja:"Já tem conta? Vá direto ao link de indicação. Não conhece ninguém? Pule para a próxima task.",tier:"c",t:"🟠 Indique o Inter",pay:"1.000 pontos Loop por conta aprovada (2.000 pontos ≈ R$ 40). É ponto, não dinheiro: troca por cashback.",when:"⏳ Quando a conta do amigo é aprovada.",
  warn:TP_WREF,links:[["Inter","https://inter.co/"]],
  s:["No app do Inter, abrir \"Indique e ganhe\" e ler a regra.",
     "Pensar em até 3 pessoas que querem uma conta digital.",
     "Mandar o link, uma pessoa por vez, e acompanhar os pontos no Loop."]},
 {id:"meliuz",ja:"Já tem conta? O seu link de indicação já está no app; mande para 1 pessoa por vez. Não conhece ninguém? Use o cashback na sua próxima compra.",tier:"r",t:"🎟️ Indique o cashback",pay:"Méliuz (campanha de hoje): R$ 50 para você e R$ 5 para quem entra. Cuponomia também tem Indique e ganhe.",when:"⏳ Lento: só libera quando o indicado gasta R$ 500 em compras válidas em até 90 dias.",
  warn:TP_WREF+" O Méliuz proíbe anunciar o link em buscadores.",links:[["Méliuz","https://www.meliuz.com.br/"],["Cuponomia","https://www.cuponomia.com.br/"]],
  s:["Abrir \"Indique e ganhe\" no app de cashback e ler a regra de hoje.",
     "Pensar em até 3 pessoas que compram online com frequência.",
     "Mandar o link, uma pessoa por vez, explicando o cashback que ela ganha."]},
 {id:"outlier",ja:"Já tem conta? Veja se abriu projeto novo em português nesta semana.",tier:"l",t:"🤖 Treinar IA em português (Outlier)",pay:"Até US$ 10 por hora em projetos de português, mais bônus.",when:"⏳ Semanal, por PayPal ou AirTM, depois de passar no teste.",
  warn:TP_WJOB,links:[["Outlier","https://outlier.ai/"]],
  s:["Criar a conta e escolher projetos de português.",
     "Fazer a avaliação inicial com calma (é ela que libera as tarefas).",
     "Concluir a 1ª tarefa paga e conferir o pagamento da semana."]},
 {id:"yougov",tier:"c",t:"🗳️ Pesquisas de opinião (YouGov)",pay:"Pontos por pesquisa respondida, trocados por dinheiro quando batem o mínimo do painel.",when:"⏳ Juntar os pontos leva semanas. O prazo do resgate aparece no painel.",
  warn:"Responda sempre com sinceridade: respostas incoerentes bloqueiam a conta.",links:[["YouGov","https://yougov.com/"]],
  s:["Criar a conta no painel do Brasil e completar o perfil.",
     "Responder 1 pesquisa por dia quando chegar o convite.",
     "Bateu o mínimo de pontos: resgatar pelo próprio painel."]},
 {id:"userlytics",tier:"r",t:"🧪 Testar sites e apps (Userlytics)",pay:"Valor por teste, informado em cada convite.",when:"⏳ PayPal, na 1ª sexta-feira depois de 15 dias da aprovação.",
  warn:"Os testes gravam a tela e a voz: não mostre senha, documento nem dados de banco.",links:[["Userlytics","https://www.userlytics.com/"]],
  s:["Criar o perfil de testador e ligar o PayPal.",
     "Fazer o teste de qualificação, falando em voz alta o que pensa.",
     "Aceitar 1 convite, concluir o teste e conferir a aprovação."]},
 {id:"freelas",tier:"l",t:"💼 Freela rápido (99Freelas)",pay:"O valor do projeto. A taxa (5% a 20%) é paga pelo contratante.",when:"⏳ Saque por Pix em até 6 dias úteis no plano grátis.",
  warn:TP_WJOB+" Combine tudo pela plataforma: fora dela você perde a proteção.",links:[["99Freelas","https://www.99freelas.com.br/"]],
  s:["Criar o perfil com 1 coisa que você faz bem (texto, design, planilha, vídeo).",
     "Mandar proposta em 3 projetos pequenos, com prazo curto e exemplo do seu trabalho.",
     "Entregou e o cliente aprovou: sacar por Pix."]},
 {id:"motorista",ja:"Não é motorista? Essa não paga para você: pule para a próxima task.",tier:"r",t:"🚗 Indique motorista (Uber ou 99)",pay:"Valor definido por cidade, mostrado no app. Uber paga até 50 indicações.",when:"⏳ Na semana seguinte ao indicado cumprir as viagens (até 90 dias).",
  warn:TP_WREF+" Só para quem já é motorista ativo.",links:[["Uber","https://www.uber.com/br/"],["99","https://99app.com/"]],
  s:["No app de motorista, abrir \"Indicar\" e ver o valor da sua cidade.",
     "Pensar em até 3 pessoas que querem dirigir e têm carro e CNH.",
     "Mandar o link, uma pessoa por vez, e acompanhar as viagens dela no app."]},
 {id:"dataann",tier:"r",t:"🧠 Tarefas de IA por hora (DataAnnotation)",pay:"Até US$ 40 por hora, conforme a dificuldade.",when:"⏳ Semanal, depois de aprovado no teste.",
  warn:TP_WJOB,links:[["DataAnnotation","https://www.dataannotation.tech/"]],
  s:["Criar a conta e fazer o teste inicial com calma.",
     "Aprovado: escolher 1 projeto que você entende.",
     "Concluir as primeiras horas e conferir o pagamento da semana."]},
 {id:"clickworker",tier:"c",t:"🖱️ Microtarefas (Clickworker)",pay:"Pequenas tarefas de texto, foto e pesquisa. Saque a partir de €10.",when:"⏳ Lote semanal, de quarta a sexta, no PayPal.",
  warn:"O cadastro às vezes fecha para o Brasil: se fechar, pule para a próxima.",links:[["Clickworker","https://www.clickworker.com/"]],
  s:["Criar a conta e fazer as avaliações de qualificação.",
     "Fazer as tarefas liberadas até juntar €10.",
     "Pedir o saque no PayPal e conferir no lote da semana."]},
 {id:"appen",tier:"c",t:"🌐 Projetos de dados (CrowdGen)",pay:"Pagamento por projeto, com transferência em reais.",when:"⏳ Mensal.",
  warn:TP_WJOB,links:[["CrowdGen","https://crowdgen.com/"]],
  s:["Criar o perfil completo, com idiomas e aparelhos que você usa.",
     "Candidatar-se a 1 projeto em português.",
     "Concluir as tarefas do mês e conferir a fatura."]},
 {id:"fiverr",tier:"r",t:"🌎 Serviço para o mundo (Fiverr ou Workana)",pay:"O valor do seu serviço. A Fiverr fica com 20%.",when:"⏳ Fiverr: 14 dias depois da entrega. Workana: quando o cliente libera.",
  warn:TP_WJOB+" Receba sempre pela plataforma.",links:[["Fiverr","https://www.fiverr.com/"],["Workana","https://www.workana.com/"]],
  s:["Criar 1 serviço com título claro, preço de entrada e 3 exemplos.",
     "Responder rápido e entregar antes do prazo.",
     "1ª entrega aprovada: conferir o saldo liberado."]},
 {id:"banco",ja:"Já tem conta? Vá direto à aba Indicar amigos. Não conhece ninguém? Pule para a próxima task.",tier:"c",t:"🏦 Indique o banco (PicPay ou C6)",pay:"Varia por campanha (saldo ou pontos), na aba \"Indicar amigos\".",when:"⏳ Depende da campanha (o C6 já levou até 45 dias).",
  warn:TP_WREF,links:[["PicPay","https://picpay.com/"],["C6 Bank","https://www.c6bank.com.br/"]],
  s:["Abrir \"Indicar amigos\" no app e ler a campanha de hoje.",
     "Pensar em até 3 pessoas que querem abrir conta.",
     "Mandar o link, uma pessoa por vez, e acompanhar no app."]},
 {id:"sofisa",ja:"Não conhece quem investe? Essa não paga para você: pule para a próxima.",tier:"c",t:"📈 Indique quem investe (Sofisa)",pay:"R$ 50 para você e R$ 50 para quem entra.",when:"⏳ Cerca de 30 dias depois que o indicado aplica R$ 1.000 por 12 meses ou mais.",
  warn:TP_WREF+" Indique só quem já investe: nunca convença alguém a aplicar só pelo prêmio.",links:[["Sofisa Direto","https://www.sofisadireto.com.br/"]],
  s:["No app, abrir a área de indicação e ler a regra.",
     "Pensar em quem já investe e procura CDB.",
     "Mandar o link, uma pessoa por vez."]},
 {id:"stock",tier:"r",t:"📸 Venda fotos e vídeos (Adobe Stock ou Shutterstock)",pay:"Royalty a cada licença vendida. Conteúdo feito com IA precisa ser marcado como IA.",when:"⏳ Lento: Adobe paga a partir de US$ 25; Shutterstock, todo mês.",
  warn:"Só envie o que é seu, sem rosto de outra pessoa sem autorização e sem marca famosa. Conteúdo de IA sempre rotulado.",links:[["Adobe Stock","https://contributor.stock.adobe.com/"],["Shutterstock","https://submit.shutterstock.com/"]],
  s:["Criar a conta de colaborador.",
     "Enviar 10 fotos ou vídeos seus, com título e palavras-chave em inglês.",
     "Aprovados: acompanhar as vendas no painel."]},
 {id:"pet",tier:"r",t:"🐶 Passear ou hospedar pets (DogHero)",pay:"Você define o preço do passeio ou da diária. A plataforma cuida da cobrança do tutor.",when:"⏳ Depois do serviço concluído, pelo app. Aprovação do perfil leva até 7 dias.",
  warn:TP_WJOB+" Só aceite pet que você dá conta. Passeio de dia e em lugar movimentado.",links:[["DogHero","https://www.doghero.com.br/seja-heroi-doghero"]],
  s:["Criar o perfil de herói com fotos suas e do espaço, e fazer o teste.",
     "Aprovado: abrir 2 horários de passeio na semana.",
     "Fazer o 1º passeio, pedir avaliação ao tutor e ver o pagamento no app."]},
 {id:"aula",tier:"l",t:"📚 Dar aula particular (Superprof)",pay:"Você define o preço da hora/aula. O site diz que não cobra comissão sobre o que o aluno paga.",when:"💸 O aluno paga você pela aula, do jeito que vocês combinarem.",
  warn:TP_WJOB+" 1ª aula em lugar público ou online. Plano pago do site é opcional: não precisa para começar.",links:[["Superprof","https://www.superprof.com.br/dar-aulas-particulares/"]],
  s:["Criar o anúncio grátis com 1 matéria que você domina (escola, idioma, música, programa).",
     "Pôr preço, foto e um texto curto de como é a sua aula.",
     "Responder os alunos rápido, dar a 1ª aula e receber."]}];
// raridade, tempo e título curto (verbo + alvo) de cada task. Ordem = do mais rápido/certo ao mais difícil.
const TP_RE=[
 ["desapega","c","15 min","📦 Venda 1 coisa parada (Desapega)"],["pinion","c","15 min","🛒 Faça 1 missão no mercado (PiniOn)"],
 ["yougov","c","10 min","🗳️ Responda 1 pesquisa (YouGov)"],["clickworker","c","20 min","🖱️ Faça microtarefas (Clickworker)"],
 ["banco","c","5 min","🏦 Indique o seu banco (PicPay ou C6)"],["inter","c","5 min","🟠 Indique o Inter"],
 ["cashback","c","10 min","🛍️ Ative o cashback (Cuponomia ou Méliuz)"],
 ["prolific","r","30 min","🔬 Faça 1 pesquisa acadêmica (Prolific)"],["userlytics","r","30 min","🧪 Teste 1 site ou app (Userlytics)"],
 ["appen","r","40 min","🌐 Entre num projeto de dados (CrowdGen)"],["mpago","r","10 min","💳 Indique a maquininha (Mercado Pago)"],
 ["meliuz","r","5 min","🎟️ Indique o cashback (Méliuz)"],["sofisa","r","5 min","📈 Indique quem investe (Sofisa)"],
 ["motorista","r","5 min","🚗 Indique motorista (Uber ou 99)"],
 ["outlier","e","1 a 3 dias","🤖 Treine IA em português (Outlier)"],["dataann","e","1 a 3 dias","🧠 Passe no teste de IA (DataAnnotation)"],
 ["afiliado","e","1 a 3 dias","🛍️ Seja afiliado (Shopee, Amazon ou Mercado Livre)"],["pet","e","até 7 dias","🐶 Passeie com pets (DogHero)"],
 ["stock","e","1 semana","📸 Venda fotos e vídeos (Adobe Stock ou Shutterstock)"],
 ["freelas","l","varia","💼 Feche 1 freela (99Freelas)"],["aula","l","varia","📚 Dê 1 aula particular (Superprof)"],
 ["fiverr","l","varia","🌎 Venda 1 serviço para o mundo (Fiverr ou Workana)"]];
{const by={};for(const T of TP_L)by[T.id]=T;const out=[];for(const [id,tier,m,t] of TP_RE){const T=by[id];if(!T)continue;T.tier=tier;T.m=m;T.t=t;out.push(T);delete by[id];}
 for(const id in by)out.push(by[id]);TP_L.length=0;TP_L.push(...out);}
// ---- missões de parceiros (JSON) ----
const TP_PK=(location.pathname.indexOf("/comecar/")>=0?"asc-u":"ascensao")+"-lend-cfg";
let TP_PL=null,tpPTry=0;
const tpHttps=u=>{try{const x=new URL(String(u||""));return x.protocol==="https:"?x.href:"";}catch(e){return "";}};
function tpPClean(j){const L=j&&Array.isArray(j.missoes)?j.missoes:[];const out=[];
  for(const m of L.slice(0,12)){if(!m||typeof m!=="object")continue;
    const id=String(m.id||"").replace(/[^a-z0-9_-]/gi,"").slice(0,24),par=String(m.parceiro||"").trim().slice(0,40),tit=String(m.titulo||"").trim().slice(0,70),
      pay=String(m.ganho||"").trim().slice(0,200),st=(Array.isArray(m.passos)?m.passos:[]).map(x=>String(x||"").trim().slice(0,160)).filter(Boolean).slice(0,6),link=tpHttps(m.link),reg=tpHttps(m.regras);
    if(!(id&&par&&tit&&pay&&st.length&&link))continue;
    const links=[[par,link]];if(reg)links.push(["Regras",reg]);
    out.push({id:"p_"+id,pid:id,p:true,par,tier:"c",t:"🏷️ "+tit,pay,when:"⏳ Prazo e valor: pelas regras da plataforma.",warn:TP_WREF,links,s:st,
      buy:m.compra===true,teste:m.teste===true,ind:m.indicacao===true});}
  return out;}
function tpPUrl(){return (location.pathname.indexOf("/comecar/")>=0?"../":"")+"missoes-lendarias.json";}
function tpPLoad(){if(TP_PL||tpPTry>2)return;tpPTry++;
  try{const c=JSON.parse(localStorage.getItem(TP_PK)||"null");if(c)TP_PL=tpPClean(c);}catch(e){}
  try{fetch(tpPUrl(),{cache:"no-cache"}).then(r=>r.ok?r.json():null).then(j=>{if(!j)return;TP_PL=tpPClean(j);try{localStorage.setItem(TP_PK,JSON.stringify(j));}catch(e){}try{tpRender();}catch(e){}}).catch(()=>{});}catch(e){}}
function tpCr(){try{return typeof crOn==="function"&&crOn();}catch(e){return false;}}
function tpP(){if(!TP_PL)tpPLoad();const cr=tpCr();return (TP_PL||[]).filter(T=>!T.teste||cr);}
function tpAll(){return TP_L.concat(tpP());}
// progresso antigo das Missões de Parceiros (prog.lend, #189): copia para prog.tp uma vez, sem apagar prog.lend
function tpLendMig(r){try{const L=prog.lend;if(!L||typeof L!=="object"||Array.isArray(L))return;for(const id in L){const k="p_"+String(id).replace(/[^a-z0-9_-]/gi,"").slice(0,24),x=L[id];
    if(r[k]||!x||typeof x!=="object"||!x.s||typeof x.s!=="object")continue;r[k]={s:Object.assign({},x.s)};if(x.f)r[k].f=x.f;}}catch(e){}}
function tpEl(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function tpName(T){return T.t.replace(/^\S+\s/,"");}
function tpOn(){try{return !!(cfg&&!cfg.blank&&cfg.quests&&cfg.quests.length)&&typeof ad18==="function"&&ad18();}catch(e){return false;}}
function tpSt(){let r=prog.tp;if(!r||typeof r!=="object"||Array.isArray(r))r=prog.tp={};if(!r._lm&&prog.lend){tpLendMig(r);r._lm=1;}for(const T of tpAll()){if(!r[T.id]||typeof r[T.id]!=="object"||Array.isArray(r[T.id]))r[T.id]={};if(!r[T.id].s||typeof r[T.id].s!=="object"||Array.isArray(r[T.id].s))r[T.id].s={};}return r;}
function tpN(T){const s=tpSt()[T.id].s;return T.s.filter((x,i)=>s[i]).length;}
function tpDone(){const r=tpSt();return TP_L.filter(T=>r[T.id].f).length;}
// a aba abre na 1ª missão concluída (qualquer dia); conquistas automáticas e check-in não contam
function tpMission(){try{for(const k in prog.log)if((prog.log[k]||[]).some(e=>e&&!/^(ach|checkin):/.test(String(e.q))&&e.kind!=="checkin"))return true;}catch(e){}return false;}
function tpOpenTab(){return tpOn()&&tpMission();}
// desafio relâmpago de hoje ainda não feito (o mais rápido que abre as Lendárias)
function tpZap(){try{if(typeof zapToday!=="function")return null;const w=z=>z.s||(z.n===1?20:z.n*(/página/.test(z.u||"")?60:4));return zapToday().filter(z=>!zapDone(z.id)).sort((a,b)=>w(a)-w(b))[0]||null;}catch(e){return null;}}
// o momento em que as Lendárias abrem: avisa uma vez (só quando muda na hora, não ao abrir o app)
// quem abriu pelo "⚡ Abrir agora" do cofre volta direto para a 1ª Lendária que paga (sem caçar a aba)
let tpWasOpen,tpZapBack=null;function tpUnlockCheck(){const o=tpOpenTab();if(tpWasOpen===false&&o){const back=tpZapBack&&typeof zapDone==="function"&&zapDone(tpZapBack);tpZapBack=null;
  setTimeout(()=>{if(back){const s=$("zapSheet");if(!s||s.hidden){const n=tpNext();tpGo(n&&n.T.id);toast("⚜️ Tasks Lendárias abertas. Comece por esta.");return;}}toast("⚜️ Tasks Lendárias abertas. Veja o que paga na aba Lendárias.");},900);}tpWasOpen=o;}
function tpWal(){return !!prog.tpwal;}
// escada: raridade aberta = a anterior tem 2 feitas (compra não conta). Migração: quem já concluiu task desta raridade
// ou de uma acima (pela ordem antiga) mantém a raridade aberta. Nada é perdido.
function tpTierDone(t){const r=tpSt();return TP_L.filter(T=>T.tier===t&&!T.buy&&r[T.id].f).length;}
function tpTierOpen(t){const i=TP_ORD.indexOf(t);if(i<=0)return true;const pv=TP_ORD[i-1];if(tpTierOpen(pv)&&tpTierDone(pv)>=TP_UP)return true;
  const r=tpSt();return TP_L.some(T=>TP_ORD.indexOf(T.tier)>=i&&r[T.id].f);}
function tpOpenTiers(){return TP_ORD.filter(tpTierOpen);}
function tpShown(T){if(tpTierOpen(T.tier))return true;const x=tpSt()[T.id];return !!(x.f||Object.keys(x.s).length);}
function tpVisL(){return TP_L.filter(tpShown);}
function tpVis(){return tpVisL().length;}
// próximo andar: a 1ª raridade fechada e quanto falta
function tpNextTier(){for(let i=1;i<TP_ORD.length;i++){const t=TP_ORD[i];if(!tpTierOpen(t)){const pv=TP_ORD[i-1];return {t,pv,n:Math.min(TP_UP,tpTierDone(pv))};}}return null;}
function tpRankGive(t){const R=TP_RANK[t];if(!R)return "";try{if(typeof BX_TT!=="undefined"&&!BX_TT.some(x=>x[0]===R[0]))BX_TT.push([R[0],R[1],TP_ORD.indexOf(t)]);if(typeof bxGiveTitle==="function")bxGiveTitle(R[0],R[1],"lendárias");}catch(e){}return R[1];}
// títulos da escada já ganhos entram na coleção com a raridade certa
setTimeout(()=>{try{if(typeof BX_TT==="undefined")return;const own=bxSt().titles.map(x=>x.id);for(const t in TP_RANK){const R=TP_RANK[t];if(own.includes(R[0])&&!BX_TT.some(x=>x[0]===R[0]))BX_TT.push([R[0],R[1],TP_ORD.indexOf(t)]);}}catch(e){}},0);
// Carteira real: só no aparelho, fora do prog
const TP_WK=(location.pathname.indexOf("/comecar/")>=0?"asc-u":"ascensao")+"-real";
function tpW(){try{const a=JSON.parse(localStorage.getItem(TP_WK)||"[]");return Array.isArray(a)?a.filter(x=>x&&isFinite(+x.v)&&+x.v>0):[];}catch(e){return [];}}
function tpWSave(a){try{localStorage.setItem(TP_WK,JSON.stringify(a.slice(0,200)));}catch(e){}}
function tpBRL(v){return "R$ "+(+v).toFixed(2).replace(".",",");}
function tpAdd(src,raw,st){const v=Math.round(parseFloat(String(raw).replace(/\s|R\$/g,"").replace(",","."))*100)/100;if(!(v>0&&v<1e6)){toast("Digite um valor maior que zero.");return false;}
  const b=tpW();const e={d:todayKey(),src,v};if(st==="p")e.st="p";b.unshift(e);tpWSave(b);toast((st==="p"?"Pendente: ":"Anotado: ")+tpBRL(v)+". Fica só neste aparelho.");return true;}
function tpToday(){const d=todayKey();return tpW().filter(x=>x.d===d&&x.st!=="p").reduce((a,y)=>a+(+y.v),0);}
let tpOpen=null,tpF="all";
function tpStep(T,i){const r=tpSt(),s=r[T.id].s;
  if(s[i])delete s[i];else s[i]=todayKey();
  const all=T.s.every((x,k)=>s[k]);let g=0;
  if(all&&!r[T.id].f){const before=tpOpenTiers();r[T.id].f=todayKey();const tier=TP_TIER[T.tier];
    if(!T.buy)try{if(typeof orGive==="function")g=orGive("tp:"+T.id,tier[1],"Task "+tier[0]);}catch(e){}
    const first=!prog.tpwal;if(first)prog.tpwal=todayKey();
    try{haptic([10,30,10]);}catch(e){}save();
    const up=tpOpenTiers().find(t=>!before.includes(t)),nt=up?null:tpNextTier();let rk="";if(up){rk=tpRankGive(up);try{haptic([20,60,20,60,40]);}catch(e){}}
    const msg=(g?"+"+g+" 🪙 de Ouro. ":"")+(first?"A Carteira abriu: anote ali o que você receber. ":"")
      +(up?"Novas tasks à vista: "+TP_L.filter(x=>x.tier===up).length+" "+TP_PL_N[up]+"."+(rk?" Título ganho: « "+rk+" ».":"")+" ":nt&&!T.buy?"Faltam "+(TP_UP-nt.n)+" "+(TP_UP-nt.n===1?TP_TIER[nt.pv][0]:TP_PL_N[nt.pv])+" para abrir as "+TP_PL_N[nt.t].toUpperCase()+". ":"")
      +"O dinheiro, quando vier, vem direto de quem paga.";
    try{if(up)document.body.dataset.tpup=up;sysPop(up?"RARIDADE "+TP_TIER[up][0].toUpperCase()+" DESBLOQUEADA":first?"CARTEIRA DESBLOQUEADA":"TASK "+tier[0].toUpperCase()+" CONCLUÍDA",up?TP_ICO[up]+" "+TP_PL_N[up]+" abertas":tpName(T),msg,()=>{delete document.body.dataset.tpup;},"Fechar");}catch(e){toast("✓ Task concluída"+(g?" · +"+g+" 🪙":""));}}
  else{if(!all&&r[T.id].f)delete r[T.id].f;save();}
  tpOpen=T.id;tpRender();try{tpLine();}catch(e){}}
// "Quanto ganhei" dentro de cada card: alimenta a Carteira real (só no aparelho)
function tpGot(T){const f=tpEl("form","tpwf tpgot");const inp=tpEl("input");inp.type="text";inp.inputMode="decimal";inp.maxLength=12;inp.autocomplete="off";inp.placeholder="Quanto ganhei (R$)";inp.setAttribute("aria-label","Quanto ganhei com "+tpName(T)+", em reais");
  const add=tpEl("button","go tpwadd","Anotar");add.type="submit";f.append(inp,add);
  f.addEventListener("submit",ev=>{ev.preventDefault();if(tpAdd(T.id,inp.value)){tpOpen=T.id;const w=$("tpPanel")&&$("tpPanel").querySelector(".tpwallet");if(w){tpCoins(w);}setTimeout(()=>{tpRender();try{tpLine();}catch(e){}},w?400:0);}});return f;}
function tpCard(T){const r=tpSt(),s=r[T.id].s,n=tpN(T),done=n===T.s.length,tier=TP_TIER[T.tier];
  const c=tpEl("details","tpm t-"+T.tier+(done?" ok":""));c.dataset.tp=T.id;c.open=tpOpen===T.id;c.addEventListener("toggle",()=>{if(c.open)tpOpen=T.id;else if(tpOpen===T.id)tpOpen=null;});
  const sm=tpEl("summary","tpt");const nm=tpEl("span","tpnm");nm.append(tpEl("span","tptier",tier[0]+(T.m?" · ⏱ "+T.m:"")),tpEl("span",null,(done?"✓ ":"")+T.t));if(T.p){const bd=tpEl("span","tpbadges");bd.append(tpEl("span","tpad","Publicidade"));if(T.teste)bd.append(tpEl("span","tptest","TESTE · só você vê"));nm.append(bd);}sm.append(nm,tpEl("span","sm mono",n+"/"+T.s.length));c.append(sm);
  c.append(tpEl("p","tpwhen",T.when),tpEl("p","tpsub","💰 "+T.pay));
  if(T.ja)c.append(tpEl("p","sm tpja","🔁 "+T.ja));
  if(T.ind)c.append(tpEl("p","sm tpind","Transparência: este é o link de indicação do criador do app. Se você se cadastrar por ele, o criador ganha uma comissão da "+T.par+". Para você não muda nada."));
  const ol=tpEl("ol","tpsteps");T.s.forEach((x,i)=>{const li=tpEl("li");const b=tpEl("button",(s[i]?"ghost":"go")+" tpbtn",(s[i]?"✓ ":"")+x);b.type="button";b.dataset.i=i;
    b.setAttribute("aria-pressed",s[i]?"true":"false");b.addEventListener("click",()=>tpStep(T,i));li.append(b);ol.append(li);});c.append(ol);
  const lk=tpEl("div","tplinks");lk.append(tpEl("span","sm muted",T.p?"Link de afiliado:":"Páginas oficiais:"));T.links.forEach(([nm2,u],k)=>{const a=tpEl("a","tplink",nm2+" ↗");a.href=u;a.target="_blank";a.rel=(T.p&&k===0?"sponsored ":"")+"noopener noreferrer";lk.append(a);});c.append(lk);
  c.append(tpEl("p","sm tpwarn","⚠️ "+T.warn));
  if(tpWal())c.append(tpGot(T));
  c.append(tpEl("p","sm muted",T.buy?"Esta task não dá Ouro: o app nunca premia compra. O ganho é só o cashback da plataforma.":done?"✓ Concluída. +"+tier[1]+" 🪙 já entrou (uma vez só).":"Ao marcar os "+T.s.length+" passos: +"+tier[1]+" 🪙 de Ouro (uma vez só)."));
  return c;}
function tpSealed(T,k){const d=tpEl("div","tpm tpseal t-"+T.tier+(k===0?" nx":""));d.setAttribute("role","img");d.setAttribute("aria-label","Task selada, raridade "+TP_TIER[T.tier][0]+(k===0?", é a próxima a se revelar":""));
  d.append(tpEl("span","tptier",TP_TIER[T.tier][0]),tpEl("span","tpq","???"));if(k===0)d.append(tpEl("span","tpnx","próxima"));return d;}
// Carteira = PLACAR do que o jogador anotou que recebeu fora do app. O app não guarda dinheiro.
const TP_MARCOS=[[50,"Primeiro Saque"],[100,"Caçador de Recompensas"],[500,"Lenda da Carteira"]];
function tpSum(a,f){return a.filter(f).reduce((x,y)=>x+(+y.v),0);}
function tpCoins(el){try{if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;for(let k=0;k<8;k++){const c=tpEl("span","tpcoin","🪙");c.style.left=(10+Math.random()*80)+"%";c.style.animationDelay=(k*45)+"ms";el.append(c);setTimeout(()=>c.remove(),1300);}}catch(e){}}
function tpWallet(){const a=tpW(),rec=a.filter(x=>x.st!=="p"),pen=a.filter(x=>x.st==="p");const d=tpEl("div","tpwallet");
  const tot=tpSum(rec,()=>true),mes=todayKey().slice(0,7),tm=tpSum(rec,x=>String(x.d).slice(0,7)===mes),td=tpSum(rec,x=>x.d===todayKey()),pv=tpSum(pen,()=>true);
  const top=tpEl("div","tpwtop");top.append(tpEl("div","tpwlbl","💰 CARTEIRA · recebido fora do app"),tpEl("div","tpwbig",tpBRL(tot)),
    tpEl("div","sm mono tpwsub","Este mês: "+tpBRL(tm)+" · Hoje: "+tpBRL(td)+(pv?" · Pendente: "+tpBRL(pv):"")));d.append(top);
  // marcos: títulos que destravam com o total recebido
  const nx=TP_MARCOS.find(m=>tot<m[0]);const got=TP_MARCOS.filter(m=>tot>=m[0]);
  if(got.length){const tg=tpEl("div","tpwtit");for(const m of got)tg.append(tpEl("span","tpwbadge","🏅 "+m[1]));d.append(tg);}
  if(nx){const prev=got.length?got[got.length-1][0]:0,pc=Math.max(0,Math.min(100,Math.round((tot-prev)/(nx[0]-prev)*100)));
    d.append(tpEl("div","sm tpwnx","Próximo marco: "+tpBRL(nx[0]).replace(",00","")+" · título \""+(tot>0?nx[1]:"???")+"\""));
    const bar=tpEl("div","tpbar");bar.setAttribute("role","progressbar");bar.setAttribute("aria-label","Próximo marco da Carteira");bar.setAttribute("aria-valuemin","0");bar.setAttribute("aria-valuemax","100");bar.setAttribute("aria-valuenow",String(pc));const fill=tpEl("i");fill.style.width=pc+"%";bar.append(fill);d.append(bar);}
  else d.append(tpEl("div","sm tpwnx","Todos os marcos batidos. Lenda."));
  // 1º dinheiro recebido: convite para um amigo fazer junto (o texto do convite nunca leva o valor; nada sai sozinho)
  if(tot>0&&typeof cdInvite==="function"){let off=false;try{off=localStorage.getItem(TP_WK+"-sh")==="1";}catch(e){}
    if(!off){const sh=tpEl("div","tpshare");sh.append(tpEl("div","sm","🎉 Dinheiro de verdade na sua conta. Chame 1 amigo para fazer junto: com companhia a gente não desiste."));
      const r=tpEl("div","row");const b=tpEl("button","go tpshgo","📨 Chamar um amigo");b.type="button";b.addEventListener("click",()=>{try{cdInvite();}catch(e){}});
      const x=tpEl("button","ghost tpshx","Agora não");x.type="button";x.addEventListener("click",()=>{try{localStorage.setItem(TP_WK+"-sh","1");}catch(e){}sh.remove();});
      r.append(b,x);sh.append(r);d.append(sh);}}
  // registrar ganho em 2 toques
  const rg=tpEl("details","tpwreg");rg.append(tpEl("summary",null,"＋ Registrar ganho"));
  const f=tpEl("form","tpwf");const sel=tpEl("select");sel.setAttribute("aria-label","De onde veio");for(const T of tpVisL().concat(tpP()))sel.append(new Option(tpName(T),T.id));sel.append(new Option("Outro","outro"));
  const stt=tpEl("select","tpwst");stt.setAttribute("aria-label","Situação");stt.append(new Option("Recebido","r"),new Option("Pendente","p"));
  const inp=tpEl("input");inp.type="text";inp.inputMode="decimal";inp.maxLength=12;inp.autocomplete="off";inp.placeholder="Valor em R$";inp.setAttribute("aria-label","Valor em reais");
  const add=tpEl("button","go tpwadd","Anotar");add.type="submit";f.append(sel,stt,inp,add);
  f.addEventListener("submit",ev=>{ev.preventDefault();if(tpAdd(sel.value,inp.value,stt.value)){if(stt.value!=="p")tpCoins(d);setTimeout(()=>tpRender(true),stt.value!=="p"?500:0);}});
  rg.append(f);d.append(rg);
  if(a.length){const ul=tpEl("ul","tpwl");a.slice(0,12).forEach((x,k)=>{const T=tpAll().find(t=>t.id===x.src);const li=tpEl("li","sm"+(x.st==="p"?" pen":""));
      li.append(tpEl("span","tpwi",(T?T.t.split(" ")[0]:"✨")),tpEl("span","tpwn",(T?tpName(T):"Outro")+" · "+x.d.slice(8,10)+"/"+x.d.slice(5,7)),tpEl("span","mono tpwv",(x.st==="p"?"⏳ ":"✓ ")+tpBRL(x.v)));
      if(x.st==="p"){const ok=tpEl("button","ghost tpwok","Caiu ✓");ok.type="button";ok.setAttribute("aria-label","Marcar "+tpBRL(x.v)+" como recebido");
        ok.addEventListener("click",()=>{const b=tpW();const y=b.find(z=>z.d===x.d&&z.src===x.src&&+z.v===+x.v&&z.st==="p");if(y){delete y.st;tpWSave(b);}toast("Recebido: "+tpBRL(x.v));tpCoins(d);setTimeout(()=>tpRender(true),500);});li.append(ok);}
      ul.append(li);});d.append(ul);
    const clr=tpEl("button","ghost tpwclr","Apagar a carteira");clr.type="button";clr.addEventListener("click",()=>{if(clr.dataset.c){tpWSave([]);try{localStorage.removeItem(TP_WK);}catch(e){}toast("Carteira apagada.");tpRender(true);}else{clr.dataset.c="1";clr.textContent="Toque de novo para apagar tudo";}});d.append(clr);}
  d.append(tpEl("p","sm muted","É só o seu placar: o app não guarda, não recebe e não vê dinheiro. Fica só neste aparelho, fora da planilha e de qualquer ranking. Ganho fora do app pode ter imposto: veja \"Recebi sem CNPJ\" na Primeira Renda."));
  return d;}
// aba própria: botão na barra. 18+ vê tudo; 14 a 17 vê só as Provas Lendárias, sem dinheiro (tools/provas.js)
function tpTabOn(){try{return tpOn()||(typeof pvOn==="function"&&pvOn());}catch(e){return false;}}
const TP_ICON='<svg viewBox="0 0 24 24"><path d="M12 3l3 5 5 1-3.5 4 1 5.5L12 16l-5.5 2.5 1-5.5L4 9l5-1z"/></svg>';
function tpTab(){const bar=$("tabbar");if(!bar)return;let b=bar.querySelector('[data-go="lenda"]');
  if(!b){b=document.createElement("button");b.type="button";b.dataset.go="lenda";b.className="tplbar";b.innerHTML=TP_ICON+"Lendárias";
    b.addEventListener("click",()=>{goTab("lenda");tpRender();});const mais=bar.querySelector('[data-go="mais"]');bar.insertBefore(b,mais||null);
    try{if(sessionStorage.getItem("asc-tab")==="lenda")setTimeout(()=>{if(tpTabOn())goTab("lenda");},0);}catch(e){}}
  b.hidden=!tpTabOn();b.classList.toggle("lock",!(tpTabOn()&&tpMission()));if(b.hidden&&document.body.dataset.tab==="lenda")goTab("hoje");}
function tpRender(keepW){try{tpTab();}catch(e){}let p=$("tpPanel");if(!tpOn()){if(p)p.hidden=true;return;}
  if(!p){const w=document.querySelector(".wrap");if(!w)return;p=tpEl("section","panel tppanel");p.id="tpPanel";p.dataset.tab="lenda";w.append(p);}
  const wo=keepW||((p.querySelector(".tpwreg")||{}).open);p.hidden=false;p.textContent="";
  const hd=tpEl("div","qhead");p.append(hd);
  if(!tpOpenTab()){p.classList.add("tplock");
    hd.append(tpEl("h2",null,"⚜️ Tasks Lendárias"),tpEl("span","sm mono","🔒"));
    const v=tpEl("div","tpvault");v.append(tpEl("div","tpsig","🔒"),tpEl("p","tpq","O Sistema guarda tarefas que pagam de verdade."),tpEl("p","sm muted","Só se revelam para quem já provou constância."));
    // requisito com marca desenhada (o "○" virava a letra O na fonte) e status falado ao leitor de tela
    const rq=(ok,t)=>{const li=tpEl("li",ok?"ok":"tpfalta");const mk=tpEl("span","tpmk",ok?"✓":"");mk.setAttribute("aria-hidden","true");li.append(mk,tpEl("span","tpsr",ok?"Feito: ":"Falta: "),t);return li;};
    const ul=tpEl("ul","tpreq");ul.append(rq(1,"18+ confirmado"),rq(0,"Conclua 1 missão de hoje (um desafio relâmpago já vale)"));v.append(ul);
    // sem "agora" repetido no rótulo ("Abrir agora: Beber 1 copo d'água")
    // caminho mais curto até o que paga: 1 desafio relâmpago (tools/zap.js) já conta como missão (tpMission)
    const z=tpZap();if(z){const q=tpEl("button","go tpzap","⚡ Abrir agora: "+z.t.replace(/\s+agora$/i,""));q.type="button";q.addEventListener("click",()=>{tpZapBack=z.id;goTab("hoje");zapOpen(z);});v.append(q);}
    const go=tpEl("button",z?"ghost":"go","Ir para as missões de hoje");go.type="button";go.addEventListener("click",()=>goTab("hoje"));v.append(go);p.append(v);return;}
  p.classList.remove("tplock");
  const dn=tpDone(),open=tpOpenTiers(),top=open[open.length-1],r=tpSt();
  hd.append(tpEl("h2",null,"⚜️ Tasks Lendárias"),tpEl("span","sm mono",dn+(dn===1?" feita":" feitas")+" · andar "+TP_TIER[top][0]));
  // escada: 4 degraus sempre à vista (o que já abriu e o que falta)
  const st=tpEl("ol","tpstair");st.setAttribute("aria-label","Escada de raridades");
  for(const t of TP_ORD){const on=open.includes(t),li=tpEl("li","t-"+t+(on?" on":"")+(t===top?" cur":""));li.append(tpEl("span","tpsi",on?TP_ICO[t]:"🔒"),tpEl("span","tpsn",TP_TIER[t][0]),tpEl("span","tpsg","+"+TP_TIER[t][1]+" 🪙"));
    li.setAttribute("aria-label",TP_TIER[t][0]+(on?", aberta":", trancada")+", "+TP_TIER[t][1]+" de Ouro por task");st.append(li);}
  p.append(st);
  // próximo andar: quanto falta para a próxima raridade
  const nt=tpNextTier();if(nt){const up=tpEl("div","tpup t-"+nt.t),f=TP_UP-nt.n;
    up.append(tpEl("div","tpupt","Faltam "+f+" "+(f===1?TP_TIER[nt.pv][0]:TP_PL_N[nt.pv])+" para abrir as "+TP_PL_N[nt.t].toUpperCase()+" "+TP_ICO[nt.t]),
      tpEl("div","sm muted","Prêmio fixo ao abrir: título « "+TP_RANK[nt.t][1]+" » e tasks que pagam mais (+"+TP_TIER[nt.t][1]+" 🪙 cada)."));
    const bar=tpEl("div","tpbar");bar.setAttribute("role","progressbar");bar.setAttribute("aria-label","Próxima raridade");bar.setAttribute("aria-valuemin","0");bar.setAttribute("aria-valuemax",String(TP_UP));bar.setAttribute("aria-valuenow",String(nt.n));
    const fi=tpEl("i");fi.style.width=Math.round(nt.n/TP_UP*100)+"%";bar.append(fi);up.append(bar);p.append(up);}
  else p.append(tpEl("div","tpup t-l","🟡 Todas as raridades abertas. Título « Lenda »."));
  // próximo passo com 1 toque (menos atrito para a 1ª conclusão)
  const nx=tpNext();if(nx){const T=nx.T,h=tpEl("div","tphero t-"+T.tier);h.id="tpHero";
    h.append(tpEl("div","tphk",dn?"▶ PRÓXIMO PASSO":"▶ COMECE AQUI"),tpEl("div","tphn",tpName(T)),
      tpEl("div","sm tphr",TP_TIER[T.tier][0]+" · ⏱ "+(T.m||"varia")+" · "+(T.buy?"sem Ouro (compra)":"+"+TP_TIER[T.tier][1]+" 🪙")+(!tpWal()&&!T.buy?" · abre a Carteira":"")));
    const sb=tpEl("button","go tphgo","Passo "+(nx.i+1)+" de "+T.s.length+": "+T.s[nx.i]);sb.type="button";sb.addEventListener("click",()=>{tpStep(T,nx.i);setTimeout(()=>{const v=[...document.querySelectorAll(".sysmodal")].some(m=>!m.hidden&&m.getClientRects().length);const b=$("tpHero")&&$("tpHero").querySelector(".tphgo");if(b&&!v)try{b.focus({preventScroll:true});}catch(e){}},30);});
    const more=tpEl("button","ghost tphmore","Ver como fazer, links e avisos");more.type="button";more.addEventListener("click",()=>tpGo(T.id));
    h.append(sb,more);p.append(h);}
  if(tpWal()){const w=tpWallet();const wr=w.querySelector(".tpwreg");if(wr)wr.open=!!wo;p.append(w);}
  if(tpWal()){const td=tpToday(),pc=Math.min(100,Math.round(td/TP_META*100));const mt=tpEl("div","tpmeta");
    mt.append(tpEl("div","tpmt","🎯 Meta de hoje: seus primeiros "+tpBRL(TP_META).replace(",00","")),tpEl("div","sm mono tpmv",td>=TP_META?"✓ Meta batida: "+tpBRL(td)+" anotados hoje":"Anotado hoje: "+tpBRL(td)+" de "+tpBRL(TP_META)));
    const bar=tpEl("div","tpbar");bar.setAttribute("role","progressbar");bar.setAttribute("aria-label","Meta de hoje");bar.setAttribute("aria-valuemin","0");bar.setAttribute("aria-valuemax","100");bar.setAttribute("aria-valuenow",String(pc));const fill=tpEl("i");fill.style.width=pc+"%";bar.append(fill);mt.append(bar);
    p.append(mt);}
  p.append(tpEl("div","sm muted tpintro","Tarefas reais, fora do app. Quem paga é a plataforma ou o comprador, direto para você. O app guia, mede e dá Ouro."));
  // uma seção por raridade: aberta = cards; fechada = selos "???" e o que falta
  for(const t of TP_ORD){const L=TP_L.filter(T=>T.tier===t);if(!L.length)continue;const on=open.includes(t),sec=tpEl("div","tpsec t-"+t+(on?"":" shut"));sec.dataset.tier=t;
    const fe=L.filter(T=>r[T.id].f).length;sec.append(tpEl("h3","tpsech",TP_ICO[t]+" "+TP_PL_N[t].toUpperCase()+" · "+fe+"/"+L.length+(on?" feitas":"")));
    const sg=tpEl("div","tpseals");let k=0;for(const T of L){if(tpShown(T))sec.append(tpCard(T));else sg.append(tpSealed(T,k++));}
    if(sg.children.length){const i=TP_ORD.indexOf(t),pv=TP_ORD[i-1],f=Math.max(0,TP_UP-tpTierDone(pv));
      sec.append(tpEl("div","sm muted tpslh","🔒 Abre com "+TP_UP+" "+TP_PL_N[pv]+(tpTierOpen(pv)?" (faltam "+f+")":" · depois das "+TP_PL_N[pv])),sg);}
    p.append(sec);}
  const PP=tpP();if(PP.length){const pb=tpEl("div","tppar");pb.id="tpParc";pb.append(tpEl("div","tpparh","🏷️ Publicidade"));for(const T of PP)pb.append(tpCard(T));p.append(pb);}
  p.append(tpEl("p","sm tpnote",TP_NOTE));}
// Hoje: uma linha só (integra as Lendárias com o dia). Trancada: pista misteriosa. Aberta: o próximo passo que paga.
// próximo passo: a 1ª task à vista ainda aberta, começando pela que já tem passo marcado; compra (sem Ouro) fica por último
function tpNext(){const r=tpSt(),L=tpVisL().filter(T=>!r[T.id].f),f=T=>{const i=T.s.findIndex((x,k)=>!r[T.id].s[k]);return i>=0?{T,i}:null;};
  // depois da 1ª raridade: primeiro a que faz subir de andar (a que conta para abrir a próxima)
  const nt=tpNextTier(),up=nt?nt.pv:"l",pend=L.filter(T=>!T.buy&&Object.keys(r[T.id].s).length);
  for(const T of pend.concat(L.filter(T=>!T.buy&&T.tier===up),L.filter(T=>!T.buy),L.filter(T=>T.buy))){const x=f(T);if(x)return x;}return null;}
function tpGo(id){goTab("lenda");if(id){tpOpen=id;tpF="all";}tpRender();const p=$("tpPanel");if(!p)return;
  setTimeout(()=>{const c=id&&p.querySelector('.tpm[data-tp="'+id+'"]');if(c){c.open=true;c.scrollIntoView({block:"start"});const b=c.querySelector(".tpbtn.go");if(b)try{b.focus({preventScroll:true});}catch(e){}}},60);}
function tpLine(){let l=$("tpLine");if(!tpOn()){if(l)l.hidden=true;return;}
  const open=tpOpenTab(),nx=open?tpNext():null;if(open&&!nx){if(l)l.hidden=true;return;}
  if(!l){const q=$("quests")&&$("quests").closest("section");if(!q)return;l=tpEl("section","panel tpline");l.id="tpLine";l.dataset.tab="hoje";
    q.after(l);} // logo abaixo das missões (tools/heroi.js HR_AFTER mantém aqui)
  l.hidden=false;l.textContent="";l.classList.toggle("tplock",!open);const b=tpEl("button","tplbtn");b.type="button";
  if(!open){b.append(tpEl("span","tplk","⚜️ TASKS LENDÁRIAS · ???"),tpEl("span","tplx","Falta 1 missão para abrir. Um desafio relâmpago já vale."),tpEl("span","tplgo","🔒 1"));
    b.setAttribute("aria-label","Tasks Lendárias, trancadas: falta 1 missão para abrir");b.addEventListener("click",()=>tpGo(null));}
  else{b.append(tpEl("span","tplk","⚜️ Task "+TP_TIER[nx.T.tier][0]+" · "+tpName(nx.T)+" · passo "+(nx.i+1)+" de "+nx.T.s.length),tpEl("span","tplx",nx.T.s[nx.i]),tpEl("span","tplgo","Abrir ›"));
    b.setAttribute("aria-label","Abrir a task "+tpName(nx.T)+": passo "+(nx.i+1)+" de "+nx.T.s.length);b.addEventListener("click",()=>tpGo(nx.T.id));}
  l.append(b);}
// 1º uso enxuto: até a 1ª missão concluída, o ranking e o Quebrar correntes esperam (aparecem sozinhos depois). Só esconde, não apaga nada.
function tpFresh(){try{const f=!!(cfg&&!cfg.blank&&cfg.quests&&cfg.quests.length)&&!tpMission();document.body.classList.toggle("asc-fresh",f);
  // 1ª tela enxuta no dia 1 (tools/tasks.css): mesma regra do "dia 1 calmo" (tools/rpg.js)
  const d1=f&&typeof ascQuietD1==="function"&&ascQuietD1();document.body.classList.toggle("asc-d1",d1);document.body.classList.toggle("asc-d1nc",d1&&!rpgState().cls);}catch(e){}}
{const _r=render;render=function(){_r.apply(this,arguments);try{tpRender();}catch(e){}try{tpLine();}catch(e){}try{tpUnlockCheck();}catch(e){}tpFresh();};}
setTimeout(()=>{try{tpRender();}catch(e){}try{tpLine();}catch(e){}},70);

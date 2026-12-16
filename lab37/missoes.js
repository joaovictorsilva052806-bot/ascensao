// BANCO DE MISSÕES — o Dudu edita só este arquivo.
// Rascunho de 02/12/2026 para o teste de 7 dias. Troque à vontade.
// Tipos de passo:
//   palavras: cards de vocabulário (toque para virar)
//   falar:    frases para pronunciar (o app escuta e dá nota)
//   quiz:     pergunta de múltipla escolha (certa = índice começando em 0)
//   desafio:  pergunta aberta; o aluno grava áudio e manda no grupo da Guilda
window.CONFIG = {
  appNome: "LAB 37",                    // nome escolhido 05/12
  professor: "Dudu",
  fraseProfessor: "Cinco minutos por dia vencem duas horas no domingo.",
  whatsappProfessor: "",                  // número do Dudu só com dígitos, ex.: 5537999999999
  planos: [
    { nome: "Entre Aulas", preco: "R$ 39/mês", inclui: "App + Guilda + 1 áudio corrigido pelo professor por semana" },
    { nome: "Guilda", preco: "R$ 129/mês", inclui: "Tudo do Entre Aulas + clube de conversa ao vivo toda semana (até 6 alunos)" }
  ],
  whatsappGrupo: "",                      // link de convite do grupo (opcional)
  planilhaCSV: "",                        // link CSV publicado do placar (opcional)
  metaGuildaSemana: 30,                   // missões somadas da turma para vencer o chefe
  api: "https://script.google.com/macros/s/AKfycbxIorNfur3XknqLhjVe44FTvx5eHqcAVGC30fRYtTFDsELQRkhbRJ_2yN_xqWz5X6Kr/exec", // servidor (Apps Script do JV, 15/12/2026). Vazio = contas desligadas (modo teste só no localhost ou com ?teste=1)
  exigirLogin: false                      // true = só entra com código do professor (some o "continuar sem código")
};

window.MISSOES = [
  { dia: 1, titulo: "Se apresentar sem travar", passos: [
    { tipo: "palavras", itens: [["nice to meet you","prazer em te conhecer"],["I'm from","eu sou de"],["I work as","eu trabalho como"],["in my free time","no meu tempo livre"],["actually","na verdade"]] },
    { tipo: "falar", frases: ["Nice to meet you, I'm from Brazil.","In my free time I like to watch movies.","Actually, I work as a student."] },
    { tipo: "quiz", pergunta: "Como se diz \"eu trabalho como engenheiro\"?", opcoes: ["I work like an engineer","I work as an engineer","I'm working engineer"], certa: 1, porque: "Profissão usa AS, não LIKE." },
    { tipo: "desafio", pergunta: "Grave 30 segundos se apresentando: nome, cidade e o que você faz no tempo livre." }
  ]},
  { dia: 2, titulo: "Pedir comida em inglês", passos: [
    { tipo: "palavras", itens: [["could I have","eu poderia pedir"],["the check, please","a conta, por favor"],["to go","para viagem"],["without","sem"],["I'm allergic to","sou alérgico a"]] },
    { tipo: "falar", frases: ["Could I have a cheeseburger, please?","Can I get it to go?","The check, please."] },
    { tipo: "quiz", pergunta: "Qual é o jeito mais educado de pedir?", opcoes: ["I want a coffee","Give me a coffee","Could I have a coffee, please?"], certa: 2, porque: "Could I have... é o padrão educado em restaurante." },
    { tipo: "desafio", pergunta: "Grave o seu pedido completo numa lanchonete: comida, bebida e se é para viagem." }
  ]},
  { dia: 3, titulo: "O TH que trava o brasileiro", passos: [
    { tipo: "palavras", itens: [["think","pensar"],["three","três"],["this","isto"],["weather","clima"],["thank you","obrigado"]] },
    { tipo: "falar", frases: ["I think three is enough.","This weather is terrible.","Thank you for everything."] },
    { tipo: "quiz", pergunta: "No TH de THINK, a língua fica...", opcoes: ["atrás dos dentes, como F","entre os dentes, soprando o ar","no céu da boca, como T"], certa: 1, porque: "Língua entre os dentes. Se sair \"fink\" ou \"tink\", tente de novo." },
    { tipo: "desafio", pergunta: "Grave: \"I think this thing is worth three thousand.\" três vezes, cada vez mais rápido." }
  ]},
  { dia: 4, titulo: "Falar do passado (o que você fez ontem)", passos: [
    { tipo: "palavras", itens: [["yesterday","ontem"],["went","fui"],["had","tive / comi"],["watched","assisti"],["got up","levantei"]] },
    { tipo: "falar", frases: ["Yesterday I got up at seven.","I had lunch with my family.","Then I watched a series."] },
    { tipo: "quiz", pergunta: "\"Ontem eu fui ao mercado\":", opcoes: ["Yesterday I go to the market","Yesterday I went to the market","Yesterday I goed to the market"], certa: 1, porque: "GO é irregular: o passado é WENT." },
    { tipo: "desafio", pergunta: "Grave 30 segundos contando o seu dia de ontem, do acordar até dormir." }
  ]},
  { dia: 5, titulo: "Entrevista de emprego: o básico", passos: [
    { tipo: "palavras", itens: [["strength","ponto forte"],["weakness","ponto fraco"],["I'm good at","sou bom em"],["team","equipe"],["goal","objetivo"]] },
    { tipo: "falar", frases: ["My main strength is that I learn fast.","I'm good at working in a team.","My goal is to grow in this company."] },
    { tipo: "quiz", pergunta: "\"Sou bom em resolver problemas\":", opcoes: ["I'm good in solve problems","I'm good at solving problems","I'm good to solve problems"], certa: 1, porque: "GOOD AT + verbo com -ING." },
    { tipo: "desafio", pergunta: "Responda como numa entrevista: \"Tell me about yourself.\" (até 40 segundos)." }
  ]},
  { dia: 6, titulo: "Falsos amigos", passos: [
    { tipo: "palavras", itens: [["actually","na verdade (não é atualmente)"],["pretend","fingir (não é pretender)"],["push","empurrar (não é puxar)"],["library","biblioteca (não é livraria)"],["exquisite","refinado (não é esquisito)"]] },
    { tipo: "falar", frases: ["Actually, I don't know.","Push the door, please.","I study at the library."] },
    { tipo: "quiz", pergunta: "\"Atualmente eu moro em BH\":", opcoes: ["Actually I live in BH","Currently I live in BH","Actual I live in BH"], certa: 1, porque: "Atualmente = currently / nowadays." },
    { tipo: "desafio", pergunta: "Grave uma frase com cada um: actually, pretend e push." }
  ]},
  { dia: 7, titulo: "Chefe da semana: conversa livre", passos: [
    { tipo: "falar", frases: ["What do you do for a living?","How long have you been studying English?","What are your plans for next year?"] },
    { tipo: "quiz", pergunta: "\"Há quanto tempo você estuda inglês?\":", opcoes: ["How long do you study English?","How long have you been studying English?","How much time you study English?"], certa: 1, porque: "Ação que começou no passado e continua: have been + ING." },
    { tipo: "desafio", pergunta: "Treine 5 minutos com a IA do professor (botão abaixo) e grave no grupo a melhor resposta que você deu." }
    ]},
  { dia: 8, titulo: "Dar e pedir direções", passos: [
    { tipo: "palavras", itens: [["turn left","vire à esquerda"],["go straight","siga reto"],["next to","ao lado de"],["across from","em frente a"],["how far","quão longe"]] },
    { tipo: "falar", frases: ["Excuse me, how do I get to the station?","Go straight and turn left.","It's across from the bank."] },
    { tipo: "quiz", pergunta: "\"Fica em frente ao banco\":", opcoes: ["It's in front the bank","It's across from the bank","It's front of bank"], certa: 1, porque: "Do outro lado da rua = across from. In front of = colado na frente." },
    { tipo: "mundo", tarefa: "Abra o Google Maps em inglês e leia em voz alta a rota da sua casa até a padaria.", dica: "Configurações do Maps → Idioma → English. Depois volta." },
    { tipo: "desafio", pergunta: "Grave como chegar da sua casa até o lugar que você mais vai." }
  ]},
  { dia: 9, titulo: "Small talk: puxar e manter conversa", passos: [
    { tipo: "palavras", itens: [["how's it going?","como vão as coisas?"],["not bad","nada mal"],["what about you?","e você?"],["by the way","a propósito"],["catch up","colocar o papo em dia"]] },
    { tipo: "falar", frases: ["Hey, how's it going?","Not bad, what about you?","By the way, did you watch the game?"] },
    { tipo: "quiz", pergunta: "Alguém pergunta \"How's it going?\". A resposta natural é:", opcoes: ["I'm going to the market","Pretty good, and you?","Yes, it is"], certa: 1, porque: "É um \"tudo bem?\". Responda e devolva a pergunta." },
    { tipo: "mundo", tarefa: "Comente em inglês num post de alguém que você segue (1 frase basta).", dica: "Ex.: \"This looks amazing! Where is it?\"" },
    { tipo: "desafio", pergunta: "Grave uma conversa de 3 falas: você cumprimenta, pergunta algo e responde." }
  ]},
  { dia: 10, titulo: "Planos para o futuro", passos: [
    { tipo: "palavras", itens: [["I'm going to","eu vou (plano)"],["next week","semana que vem"],["I'm planning to","estou planejando"],["maybe","talvez"],["I hope","eu espero"]] },
    { tipo: "falar", frases: ["I'm going to travel next year.","I'm planning to change jobs.","I hope I can speak English fluently."] },
    { tipo: "quiz", pergunta: "Plano já decidido:", opcoes: ["I will maybe go","I'm going to visit my parents","I go visit tomorrow"], certa: 1, porque: "Plano decidido = going to. Will é para decisão na hora." },
    { tipo: "desafio", pergunta: "Grave 30 segundos: 3 planos seus para o ano que vem." }
  ]},
  { dia: 11, titulo: "Reclamar com educação", passos: [
    { tipo: "palavras", itens: [["I'm afraid","infelizmente"],["it doesn't work","não funciona"],["refund","reembolso"],["I'd like to","eu gostaria de"],["manager","gerente"]] },
    { tipo: "falar", frases: ["I'm afraid there's a problem with my order.","It doesn't work.","I'd like a refund, please."] },
    { tipo: "quiz", pergunta: "Mais educado:", opcoes: ["I want my money back","Give me a refund","I'd like a refund, please"], certa: 2, porque: "I'd like + please soa firme e educado." },
    { tipo: "desafio", pergunta: "Grave: você comprou um fone que veio quebrado. Explique e peça a troca." }
  ]},
  { dia: 12, titulo: "Opinião: concordar e discordar", passos: [
    { tipo: "palavras", itens: [["in my opinion","na minha opinião"],["I agree","eu concordo"],["I'm not sure","não tenho certeza"],["that's a good point","bom argumento"],["on the other hand","por outro lado"]] },
    { tipo: "falar", frases: ["In my opinion, it's a great idea.","That's a good point, but...","On the other hand, it's expensive."] },
    { tipo: "quiz", pergunta: "\"Eu concordo com você\":", opcoes: ["I am agree with you","I agree with you","I agreed you"], certa: 1, porque: "Agree já é verbo. Nada de \"am\"." },
    { tipo: "mundo", tarefa: "Assista 2 minutos de um vídeo em inglês sobre um assunto que você gosta e anote 1 frase nova.", dica: "YouTube com legenda em inglês, não em português." },
    { tipo: "desafio", pergunta: "Grave sua opinião: home office é melhor que escritório? Dê 2 motivos." }
  ]},
  { dia: 13, titulo: "Ligação e reunião online", passos: [
    { tipo: "palavras", itens: [["can you hear me?","você me ouve?"],["you're on mute","você está no mudo"],["could you repeat?","pode repetir?"],["let me share my screen","vou compartilhar a tela"],["I'll get back to you","te dou retorno"]] },
    { tipo: "falar", frases: ["Sorry, could you repeat that?","You're on mute.","I'll get back to you tomorrow."] },
    { tipo: "quiz", pergunta: "Não entendeu o que a pessoa falou. Você diz:", opcoes: ["What?","Sorry, could you say that again?","Repeat!"], certa: 1, porque: "Sorry + could you... é o jeito profissional." },
    { tipo: "desafio", pergunta: "Grave como você abriria uma reunião: cumprimento, pauta e uma pergunta." }
  ]},
  { dia: 14, titulo: "Chefe da quinzena: me conta sua história", passos: [
    { tipo: "falar", frases: ["Let me tell you about myself.","Two years ago I decided to...","Now I'm working on..."] },
    { tipo: "quiz", pergunta: "\"Há dois anos eu decidi\":", opcoes: ["Two years ago I decided","Since two years I decided","Two years before I decide"], certa: 0, porque: "Tempo passado + ago." },
    { tipo: "mundo", tarefa: "Mande um áudio de 20 segundos em inglês para alguém de fora da Guilda (amigo, parente).", dica: "É o último degrau do medo zero: falar com quem não é da turma." },
    { tipo: "desafio", pergunta: "Grave 1 minuto contando sua história: de onde veio, o que faz e onde quer chegar. O Dudu vai comparar com o áudio do dia 1." }
  ]}
];

// PONTE DUOLINGO: o aluno escolhe o tema da lição que fez em outro app
// e responde 3 perguntas em voz alta. [pergunta, dica de início]
window.PONTE = {
  "Saúde e corpo": [["How do you feel today?","Today I feel..."],["What do you do to stay healthy?","To stay healthy I..."],["When was the last time you were sick?","The last time I was sick..."]],
  "Clima e estações": [["What's the weather like today?","Today it's..."],["What's your favorite season?","My favorite season is... because..."],["What do you do on rainy days?","On rainy days I..."]],
  "Animais e natureza": [["Do you have a pet?","I have... / I don't have..."],["What's your favorite animal?","My favorite animal is..."],["Where do you go to see nature?","I usually go to..."]],
  "Esporte e jogos": [["What sport do you like?","I like... because..."],["What game are you playing now?","I'm playing..."],["Tell me about a great match you watched.","I watched..."]],
  "Comida e restaurante": [["What did you eat yesterday?","Yesterday I ate..."],["What's your favorite restaurant and why?","My favorite restaurant is... because..."],["Can you cook? What do you cook?","I can cook..."]],
  "Viagem": [["Where was your last trip?","My last trip was to..."],["Where do you want to travel next?","I want to go to... because..."],["Beach or mountains? Why?","I prefer... because..."]],
  "Família e amigos": [["Tell me about your family.","I have..."],["Who is your best friend?","My best friend is..."],["What do you do with your friends?","We usually..."]],
  "Trabalho e estudo": [["What do you do?","I work as... / I study..."],["What do you like about it?","I like... because..."],["What is your dream job?","My dream job is..."]],
  "Rotina e horários": [["What time do you wake up?","I wake up at..."],["Describe your morning.","First I..., then I..."],["What do you do on weekends?","On weekends I..."]],
  "Compras e dinheiro": [["What was the last thing you bought?","The last thing I bought was..."],["Do you prefer to buy online or in stores?","I prefer... because..."],["What would you buy with a thousand dollars?","I would buy..."]],
  "Casa e cidade": [["Describe your house.","My house has..."],["What do you like about your city?","I like... because..."],["What is missing in your city?","My city needs..."]],
  "Lazer e séries": [["What series are you watching?","I'm watching..."],["Tell me about a movie you love.","I love... because..."],["What do you do to relax?","To relax, I..."]]
};

const RACAS = {
  "Humano":{pv:10,pa:10,desv:"1d8",racial:"Adaptável: recebe +10 em qualquer atributo à escolha.",escolhaAttr:10},
  "Elfo":{pv:10,pa:5,desv:"1d12",racial:"Herança élfica: +10 em Destreza. Élfos deste mundo também são canibais.",attr:{"Destreza":10}},
  "Anão":{pv:20,pa:20,desv:"1d6",racial:"Casco de pedra: +10 PA em combate.",paExtra:10},
  "Draconata":{pv:10,pa:30,desv:"1d8",racial:"Escamas elementais: +10 no status de resistência do seu elemento (ou +10 em qualquer status).",escolhaStatus:10},
  "Orc":{pv:10,pa:20,desv:"1d8",racial:"Sangue de guerra: +5 em Força e +5 de Fadiga.",attr:{"Força":5},st:{fadiga:5}},
  "Tiefling":{pv:10,pa:10,desv:"1d8",racial:"Pele infernal: +10 de resistência a Calor.",st:{calor:10}},
  "Feral":{pv:10,pa:10,desv:"1d10",racial:"Olhos selvagens: consegue enxergar em penumbra."},
  "Halflings":{pv:10,pa:5,desv:"1d10",racial:"Lábia pequenina: +10 em Carisma.",attr:{"Carisma":10}},
  "Gnomos":{pv:5,pa:5,desv:"1d12",racial:"Mente inventiva: +10 em Inteligência.",attr:{"Inteligência":10}},
  "Dragão":{pv:20,pa:20,desv:"1d8",racial:"Forma dracônica [Diário] [Lv.1]: transforma-se em dragão, recebendo +50 PA e vantagem em testes de Força.",hab:{nome:"Bola de [Tipo] draco",range:"MÉDIO",dano:"1d10",turno:"3 TURNOS",desc:"Solta uma bola de [Tipo] causando 1d10 + Mag e aplica Efeito [Tipo] Lv.1."}},
  "Fada":{pv:5,pa:5,desv:"1d12",racial:"Pequena fadinha [Lv.1]: pode voar e tem acesso a magias feéricas por nível.",hab:{nome:"Pó de fada",range:"CURTO",dano:"—",turno:"DIÁRIO",desc:"Joga pó de fada em um alvo para fazê-lo dormir. O alvo faz teste de resistência de Inteligência contra o dado de Int do jogador."}},
  "Aviário":{pv:10,pa:10,desv:"1d10",racial:"Evolução planária: consegue voar e tem grande visão periférica, com vantagem em Percepção contra ataques furtivos."},
  "Forjado-Bélico":{pv:10,pa:20,desv:"1d8",racial:"Aprimoramento constante [2 turnos] [Lv.1]: gasta o turno para se curar 1dPV, se tiver kit de reparo."},
  "Goblin":{pv:10,pa:10,desv:"1d10",racial:"Fuga implacável [Lv.1]: +5 no modificador de Destreza para fugir."},
  "Golen":{pv:5,pa:40,desv:"1d6",racial:"Go golen go go! [Diário]: converte todo o PA em um ataque mágico, mas quebra a armadura por 2 turnos."},
  "Ibins":{pv:10,pa:10,desv:"1d8",racial:"Forma aleatória: role dados para definir sua racial, PV, PA e desvio, com base nas raças do RPG."},
  "Inanimados":{pv:10,pa:10,desv:"1d8",racial:"Objeto mágico [Diário] [Lv.1]: retorna à sua forma de objeto, ganhando as características dele."},
  "Lâmia":{pv:20,pa:10,desv:"1d10",racial:"Toque intoxicante [Lv.1]: +10 em Carisma. Pode gastar o turno para aplicar veneno Lv.1.",attr:{"Carisma":10}},
  "Miconoides":{pv:20,pa:5,desv:"1d8",racial:"Esporos de miconoide: escolha um tipo de esporo — ofensivo, defensivo ou suporte — para ganhar uma habilidade racial."},
  "Morto-vivo":{pv:10,pa:10,desv:"1d10",racial:"Resiliência mortal [1x por combate] [Lv.1]: volta com 1 PV sempre que cair em combate."},
  "Mothins":{pv:15,pa:10,desv:"1d8",racial:"Lepidópteros: pode voar e possui visão no escuro, mas tem desvantagem em Percepção em lugares muito iluminados."},
  "Oxodons":{pv:10,pa:10,desv:"1d8",racial:"Nadador perfeito: respira no fundo do mar e recebe +1d2 no desvio enquanto estiver nadando."},
  "Scaramouch":{pv:10,pa:10,desv:"1d8",racial:"Palhaçada caótica [Diário] [Lv.1]: role 1d10 para causar um efeito aleatório."},
  "Siberians":{pv:30,pa:30,desv:"1d6",racial:"Evolução siberiana: sempre que devorar um inimigo, ganha +1 em um atributo à escolha e se adapta a locais extremos."},
  "Slimes":{pv:10,pa:10,desv:"1d8",racial:"Se moldar: molda a própria forma para passar em frestas, alongar os braços e afins. Leva metade do dano de queda."},
  "Vampiro":{pv:20,pa:10,desv:"1d10",racial:"Vontade vampírica [Lv.1]: role 1d10 para recuperar PV ao consumir o sangue do alvo."},
  "Verdan":{pv:10,pa:10,desv:"1d8",racial:"Evolução goblin [Lv.1]: concede +2 em todos os modificadores.",attr:{"Força":2,"Destreza":2,"Inteligência":2,"Percepção":2,"Carisma":2}}
};
const ST_BASE = 20;
const CLASSE_LINHAS = {
  "Cavaleiro":["Cavaleiro","Sentinela","Sacrossanto","Paladino"],
  "Guerreiro":["Guerreiro","Berserker","Viking","Mestre de armas"],
  "Lanceiro":["Lanceiro","Dragoon","Valkyrie","Apsaras"],
  "Darkfencer":["Darkfencer","Tormentor","Chaosruler","Onmyoji"],
  "Lutador":["Lutador","Monge","Ogro","Sumaibito"],
  "Ladrão":["Ladrão","Assassino","Magnata","Rei das ruas"],
  "Bardo":["Bardo","Harpista","Superstar","Mariachi"],
  "Mago":["Mago","Feiticeiro","Manadriver"],
  "Ranger":["Ranger","Sidewinder","Nighthound","Boogey-man"],
  "Sacerdote":["Sacerdote","Clérigo","Sage","Iatromantis"]
};
const CLASSES_UNICAS = ["Duelista","Gunslinger","Hermitão","Warlock","Yamato"];
const ORIGENS = {
  "Fazendeiro":{bonus:"+5 Fadiga",st:{fadiga:5},desc:"Motivação de ver o mundo; pode escolher mais uma profissão."},
  "Saqueador":{bonus:"+10 Força",attr:{"Força":10},desc:"Saqueou vilas; identifica grupos de saqueadores."},
  "Cultista":{bonus:"+5 Praga",st:{doencas:5},desc:"Sabe invocar trevas; conhece invocações demoníacas classe 1."},
  "Prodígio":{bonus:"+10 Int",attr:{"Inteligência":10},desc:"Dobro de velocidade no aprendizado de profissões."},
  "Realeza":{bonus:"+10 Car",attr:{"Carisma":10},desc:"Reconhece membros de famílias da realeza."},
  "Nômade":{bonus:"+10 Percepção",attr:{"Percepção":10},desc:"Identifica e desarma armadilhas tribais classe 1."},
  "Soldado":{bonus:"+10 Força",attr:{"Força":10},desc:"Sabe cavalgar e lutar sob cavalos."},
  "Mágico":{bonus:"+10 Int",attr:{"Inteligência":10},desc:"Vantagem em aprender magias novas."},
  "Bom de jogo":{bonus:"+10 Car",attr:{"Carisma":10},desc:"Vantagem em jogos de taverna."},
  "Aventureiro":{bonus:"+10 Percepção",attr:{"Percepção":10},desc:"Identifica armadilhas de ruínas classe 1."},
  "Explorador":{bonus:"+10 Int",attr:{"Inteligência":10},desc:"Identifica línguas incomuns."},
  "Reverendo":{bonus:"+10 Percepção",attr:{"Percepção":10},desc:"Sente seres profanos por perto."},
  "Amaldiçoado":{bonus:"+10 Int",attr:{"Inteligência":10},desc:"Identifica tipos de maldições conhecidas."},
  "Bandido":{bonus:"+10 Destreza",attr:{"Destreza":10},desc:"Identifica criminosos conhecidos."},
  "Profissional":{bonus:"+10 Int",attr:{"Inteligência":10},desc:"Dobro de pontos para ensinar aliados."},
  "Leitor":{bonus:"+10 Int",attr:{"Inteligência":10},desc:"Dobro de pontos em leitura."},
  "Herói":{bonus:"+10 Força",attr:{"Força":10},desc:"Conhece histórias antigas de heróis."},
  "Encantador":{bonus:"+10 Car",attr:{"Carisma":10},desc:"Vantagem em testes de carisma para barganhas."},
  "Meretriz":{bonus:"+10 Car",attr:{"Carisma":10},desc:"Vantagem em dados de relacionamento."},
  "Pirata":{bonus:"+10 Destreza",attr:{"Destreza":10},desc:"Conhece histórias antigas e velejar."}
};
const DIVINDADES = {
  "O Criador":"Representa as vontades dos deuses; esperança, paixão, ódio ou loucura.",
  "Gaia":"Mãe dos seres vivos; criou montanhas, rios e florestas.",
  "Galatrix":"Filha de Gaia, guia as almas; criadora da mana.",
  "À morte":"Senhora de mil nomes; governa o reino sombrio.",
  "Astérios":"Senhor da guerra; vontade de poder e conflito.",
  "Amantes":"Senhora dos prazeres da carne e da paixão.",
  "Saszandar":"Filho de Astérios; caçador de criaturas sombrias, criador dos céus."
};
const ENGRAMAS = {
  "Mestre":"Pode escolher uma classe Rank 2.",
  "Apaixonado":"Recebe 1 dado de inspiração por sessão.",
  "Vingativo":"Dobro de eficiência em tudo contra o alvo de sua vingança.",
  "Loucura":"Pode ver o futuro ou um segredo profundo 1x por sessão.",
  "Profeta":"Pode refazer um teste seu ou de aliado por sessão.",
  "Escolhido":"Recebe um poder único narrativo.",
  "Diplomata":"Pode tornar um encontro hostil em neutro por sessão.",
  "Redentor":"Vantagem em testes para salvar alguém.",
  "Enforcado":"1x por sessão retorna com PV cheio ao cair.",
  "Contador de fábulas":"Escolha um benefício acima ou combine outro com o mestre."
};
const ATTR_ICONS = {
  "Força":"M3 8h10M9 4l4 4-4 4",
  "Destreza":"M2 14L14 2M9 2h5v5",
  "Inteligência":"M8 2.5a3.5 3.5 0 013.5 3.5c0 1.6-1.3 2.6-1.5 4h-4c-.2-1.4-1.5-2.4-1.5-4A3.5 3.5 0 018 2.5zM6 11.5h4M6.5 13.5h3",
  "Percepção":"M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8zM8 6.2a1.8 1.8 0 100 3.6 1.8 1.8 0 000-3.6z",
  "Carisma":"M8 13.5S2.5 10 2.5 6.2A2.9 2.9 0 018 4a2.9 2.9 0 015.5 2.2C13.5 10 8 13.5 8 13.5z"
};
const STATUS_DEFS = [
  {key:"vida",label:"Vida",color:"#e0616f",g1:"#f19aa4",g2:"#c73f50",fill:"currentColor",d:"M8 14S2 10 2 6a3.4 3.4 0 016-2.2A3.4 3.4 0 0114 6c0 4-6 8-6 8z"},
  {key:"fadiga",label:"Fadiga",color:"#d8b46a",g1:"#f0dca8",g2:"#b8913f",fill:"currentColor",d:"M3 3h10l-2 5 2 5H3l2-5z"},
  {key:"sede",label:"Sede",color:"#5fbfe8",g1:"#a8e2f6",g2:"#2f93c4",fill:"currentColor",d:"M8 2c3 3.5 4.5 6 4.5 8A4.5 4.5 0 018 14.5 4.5 4.5 0 013.5 10c0-2 1.5-4.5 4.5-8z"},
  {key:"fome",label:"Fome",color:"#e0a25a",g1:"#f3cd9c",g2:"#bd7c2f",fill:"none",d:"M5 2v5a1.5 1.5 0 003 0V2M4 2v12M11 2c-1.5 0-2.5 2-2.5 4.5S9.5 10 11 10v4"},
  {key:"sanidade",label:"Sanidade",color:"#b79ae0",g1:"#dccdf2",g2:"#8d6ac0",fill:"none",d:"M8 2.5a3.5 3.5 0 013.5 3.5c0 1.6-1.3 2.6-1.5 4h-4c-.2-1.4-1.5-2.4-1.5-4A3.5 3.5 0 018 2.5zM6 11.5h4M6.5 13.5h3"},
  {key:"calor",label:"Calor",color:"#e3763f",g1:"#f5b48c",g2:"#bb5320",fill:"currentColor",d:"M8 1c1.5 3-1 4-1 6a1 1 0 002 0c0-1 2 1 2 3a3 3 0 11-6 0c0-3 3-4 3-9z"},
  {key:"frio",label:"Frio",color:"#6fc0e6",g1:"#b3e4f7",g2:"#3893c2",fill:"none",d:"M8 1v14M2 5l12 6M14 5L2 11M4.5 3l3.5 2 3.5-2M4.5 13l3.5-2 3.5 2"},
  {key:"doencas",label:"Doenças",color:"#8bc06a",g1:"#c2e3aa",g2:"#5e9440",fill:"none",d:"M8 4.8a3.2 3.2 0 100 6.4 3.2 3.2 0 000-6.4zM8 1v2.2M8 12.8V15M1 8h2.2M12.8 8H15M3.1 3.1l1.6 1.6M11.3 11.3l1.6 1.6M12.9 3.1l-1.6 1.6M4.7 11.3l-1.6 1.6"}
];
const DANO_TIPOS = [
  {key:"cortante",label:"Cortante",mult:1.25,multTxt:"×1,25",hint:"+25% no dano total. Eficiente contra armaduras leves e carne."},
  {key:"perfurante",label:"Perfurante",mult:1,multTxt:"—",hint:"1d6 para ultrapassar o PA direto."},
  {key:"impacto",label:"Impacto",mult:1,multTxt:"—",hint:"Vantagem contra armaduras."},
  {key:"magico",label:"Mágico",mult:1.15,multTxt:"×1,15",hint:"+15% em todas as fontes de dano."}
];
const RING_D = "M13 8a6 6 0 100 12 6 6 0 000-12zm0 3a3 3 0 110 6 3 3 0 010-6z M10.5 3h5l1 4h-7z";
const EQUIP_DEF = [
  {id:"arma1",titulo:"Arma 1",nome:"Espada longa do porto",raridade:"Raro",dano:14,pa:0,slots:0,attr:2,d:"M13 2 L15.5 12 13 15 10.5 12z M9.5 15h7v2h-7z M12 17h2v6h-2z"},
  {id:"escudo",titulo:"Arma / Escudo",nome:"Escudo de carvalho",raridade:"Comum",dano:3,pa:12,slots:0,attr:1,d:"M13 2.5 L22 5.5v7c0 5-3.8 9-9 11-5.2-2-9-6-9-11v-7z"},
  {id:"armadura",titulo:"Armadura",nome:"Malha anã reforçada",raridade:"Épico",dano:0,pa:22,slots:0,attr:3,d:"M6 4.5 L13 7 L20 4.5 L22 9 L19 11v11H7V11L4 9z"},
  {id:"amuleto",titulo:"Amuleto",nome:"Selo de Astérios",raridade:"Lendário",dano:6,pa:4,slots:0,attr:5,d:"M13 3a8 8 0 00-8 8h3a5 5 0 0110 0h3a8 8 0 00-8-8z M13 12.5 L17 18 13 23.5 9 18z"},
  {id:"anel1",titulo:"Anel 1",nome:"Anel do vigia",raridade:"Raro",dano:0,pa:2,slots:0,attr:2,d:RING_D},
  {id:"anel2",titulo:"Anel 2",nome:"Anel de mana",raridade:"Raro",dano:4,pa:0,slots:0,attr:2,d:RING_D},
  {id:"anel3",titulo:"Anel 3",nome:"vazio",raridade:"—",dano:0,pa:0,slots:0,attr:0,d:RING_D},
  {id:"mochila",titulo:"Mochila",nome:"Mochila de couro",raridade:"Comum",dano:0,pa:0,slots:2,attr:0,d:"M8 8h10v14H8z M10.5 8V5.5a2.5 2.5 0 015 0V8 M11 14h4v3h-4z"}
];
// A bolsa: três cunhagens, da mais rara à mais corrente. Teto de 9999 em cada.
// As três aparências e o que cada uma carrega: paleta (no helmet), céu e trilha.
const TEMAS = {
  terramar: {nome:"Terra-Mar", trilha:null, frase:"Aparência Terra-Mar."},
  blood:    {nome:"Blood",     trilha:"assets/tema-blood.mp3", frase:"Aparência Blood — nossa carne perece, nossa vontade retorna."},
  oblivion: {nome:"Oblivion",  trilha:"assets/tema-oblivion.mp3", frase:"Aparência Oblivion — tudo que cai no horizonte permanece."}
};
const MOEDAS = [
  {key:"pristina", nome:"Pristina", cor:"#7b3fc4", corBlood:"#c79bf0", corObliv:"#c9a9ff", glifo:"❋"},
  {key:"septins",  nome:"Septins",  cor:"#1f6a92", corBlood:"#7fc4e8", corObliv:"#8fc8ea", glifo:"❈"},
  {key:"pratania", nome:"Pratania", cor:"#5a6e7c", corBlood:"#b9c6cf", corObliv:"#c0ccd6", glifo:"✧"}
];
// O campo TURNOS diz de quanto em quanto a habilidade volta. Três relógios:
// turnos (dentro do combate), dias e semanas (descanso). "Sempre", "passiva" e
// vazio não recarregam — podem ser usadas à vontade.
function normRecarga(texto){
  const r = recargaDe(texto);
  if(r.tipo==="livre") return "SEMPRE";
  const max = r.tipo==="dia" ? 7 : 12, n = Math.max(1, Math.min(max, r.n));
  return n+" "+({turno:"TURNO",dia:"DIA",semana:"SEMANA"}[r.tipo])+(n>1?"S":"");
}
function rotuloRecarga(texto){
  const r = recargaDe(texto);
  if(r.tipo==="livre") return "Sempre";
  const max = r.tipo==="dia" ? 7 : 12, n = Math.max(1, Math.min(max, r.n));
  return n+" "+({turno:"turno",dia:"dia",semana:"semana"}[r.tipo])+(n>1?"s":"");
}
function recargaDe(texto){
  const t = String(texto||"").trim().toUpperCase();
  const num = (t.match(/(\d+)/)||[])[1];
  const n = Math.max(1, Math.min(99, parseInt(num||"1")));
  if(!t || t==="—" || /SEMPRE|PASSIV|LIVRE|VONTADE|ILIMIT/.test(t)) return {tipo:"livre", n:0};
  if(/SEMAN/.test(t)) return {tipo:"semana", n:n};
  if(/DI[ÁA]RI|DIA/.test(t)) return {tipo:"dia", n:n};
  if(/TURNO|RODAD/.test(t)) return {tipo:"turno", n:n};
  return num ? {tipo:"turno", n:n} : {tipo:"livre", n:0};
}
const RELOGIO = {turno:{um:"turno", muitos:"turnos"}, dia:{um:"dia", muitos:"dias"}, semana:{um:"semana", muitos:"semanas"}};
const STATUS_OPTS = ["—","Vida","Fadiga","Sede","Fome","Sanidade","Calor","Frio","Doenças"];
const STATUS_KEY = {"Vida":"vida","Fadiga":"fadiga","Sede":"sede","Fome":"fome","Sanidade":"sanidade","Calor":"calor","Frio":"frio","Doenças":"doencas"};
// Classes de armadura. Só a peça de armadura usa esta lista.
const ARMADURA_INFO = {
  "—":{glifo:"○", tag:"livre", desc:"Sem classe definida."},
  "Traje":{glifo:"❖", tag:"pano", desc:"Roupa comum ou vestes de conjurador. Nenhum embaraço."},
  "Leve":{glifo:"◇", tag:"couro", desc:"Couro e tecido rígido. Move-se sem penalidade."},
  "Média":{glifo:"◈", tag:"malha", desc:"Malha e placas parciais. Protege bem, pesa um pouco."},
  "Pesada":{glifo:"◆", tag:"placas", desc:"Placas completas. Proteção máxima, movimento limitado."}
};
const ARMADURA_COR = {"—":"#4a6070","Traje":"#455f73","Leve":"#1f6a92","Média":"#68479b","Pesada":"#8a6a1f"};
const RARIDADE_COR = {"Lendário":"#8a6a1f","Épico":"#68479b","Raro":"#1f6a92","Comum":"#455f73","—":"#4a6070"};
const PESO_COR = {"P":"#1f6a92","M":"#1c7530","G":"#8a6a1f","GG":"#a34a15","XGG":"#a3283c","—":"#455f73"};
const PESO_SLOTS = {"P":1,"M":2,"G":3,"GG":4,"XGG":5,"—":0};
const NACOES = [
  {id:"ferro-porto", nome:"Ferro-porto", lema:"O berço da humanidade", img:"assets/nacoes/ferro-porto.jpg",
   governo:"Rei Ivan Ferro · dinastia Ferro",
   resumo:"A primeira nação a nascer em Terra-mar e o berço da humanidade. Fundada por Mandratos Ferro, sua família domina o reino há incontáveis eras e guarda segredos milenares sobre o mundo e sua criação numa grande biblioteca — onde só os membros mais fiéis da realeza podem entrar.",
   detalhe:"Funciona como a grande rede comercial de alimentos, materiais e tecnologia: existe de tudo no mercado de Ferro-porto, de lupas mágicas a armas antigas e desconhecidas. Sua principal fonte de renda são as escavações marítimas, possíveis pelo desenvolvimento tecnológico do reino, e muitos aventureiros são contratados para explorar os 5 mares. O Rei Ivan Ferro tem obsessão pelos mares: contrata arqueólogos porque, em suas palavras, há algo misterioso lá — e ele deseja imensamente descobrir.",
   vantagens:["Acesso aos primeiros andares da biblioteca real","10% de desconto em itens e viagens para Ferro-porto","20% de desconto na compra de casas em Ferro-porto"],
   relacoes:[["Dyrania","Neutro"],["Baltraz","Aliado"],["Tyran","Neutro"],["Valfrost","Aliado"],["Valkaris","Neutro"]]},
  {id:"baltraz", nome:"Império de Baltraz", lema:"O reino do imortal", img:"assets/nacoes/baltraz.jpg",
   governo:"Baltraz, o Imortal",
   resumo:"Um lendário reino regido por Baltraz, o imortal, nascido junto à árvore espiritual cuidada por sacerdotes de Galatrix — símbolo de renascimento para todo o reino.",
   detalhe:"Sob as grandes raízes da árvore sagrada existe um líquido viscoso considerado sagrado por todos os clãs: o Satobachi. Todo mortal tem o direito de se banhar em suas águas para ter contato com os espíritos, e muitos dizem que suas vidas ganham mais sentido depois do banho. Ninguém conhece o verdadeiro potencial dessas águas, mas dizem que Baltraz adquiriu a imortalidade de tanto se banhar. Embora as construções pareçam modernas, é um dos reinos mais tradicionais de Terra-mar; pela grande população, tiveram de estender as residências aos céus por falta de território.",
   vantagens:["Pode entrar em um dos clãs","Pode se banhar nas águas de Satobachi uma única vez","20% de desconto na compra de casas em Baltraz"],
   relacoes:[["Ferro-porto","Aliado"],["Dyrania","Neutro"],["Tyran","Neutro"],["Valfrost","Aliado"],["Valkaris","Neutro"]]},
  {id:"dyrania", nome:"Dyrania", lema:"A capital dos elfos", img:"assets/nacoes/dyrania.jpg",
   governo:"Rainha Lithariel Dormandes",
   resumo:"Principal capital dos elfos e dos seguidores de Saszandar, construída ao lado de uma grande estátua dos anjos Darian e Moria.",
   detalhe:"Moria era um anjo benevolente e belo; seu irmão, insolente e raivoso. Após a grande guerra dos céus, Moria desceu até Efestus para salvar o irmão das chamas devoradoras, não conseguiu, e sozinha enfrentou legiões de demônios — saindo viva. Os dynarianos ergueram a estátua como símbolo de coragem e força: nenhum irmão deve ser deixado para trás. A capital é dividida entre membros de Gaia e de Saszandar, e sua principal sede é a Grande Ascendente, fortaleza e templo que reúne a natureza e a luz, com muitas ordens distintas. Graças à rainha, os elfos que não tinham moradia fixa encontraram um lar onde podem coexistir.",
   vantagens:["Pode solicitar treinador em magias sagradas e eremita","Pode participar de uma das 5 ordens de Saszandar","20% de desconto na compra de casas em Dyrania"],
   relacoes:[["Ferro-porto","Neutro"],["Baltraz","Neutro"],["Tyran","Neutro"],["Valfrost","Aliado"],["Valkaris","Inimigo"]]},
  {id:"tyran", nome:"Tyran", lema:"A terra da magia", img:"assets/nacoes/tyran.jpg",
   governo:"Diretor da Academia de Carian",
   resumo:"Um lugar mágico e irreal, onde criaturas moldadas pela mana vagam por todas as terras. Ninguém sabe ao certo a origem exata de Tyran, mas dizem que, como um milagre, castelos e muralhas saíram da terra.",
   detalhe:"Aos poucos as pessoas transformaram aquele belo reino em moradia, aumentando a população e criando leis. Hoje quem comanda tudo é o diretor da Academia de Carian, que estuda a origem desconhecida do reino há décadas. Tyran não busca inimigos, mas Valkaris tenta constantemente invadir para conquistar as grandes relíquias e magias que existem lá. Embora não tenha um grande exército, o reino é protegido há muito tempo por um gigante — e graças a ele estas terras seguem belas e harmoniosas.",
   vantagens:["Pode participar da Academia Carian","Acesso aos primeiros andares da biblioteca de Carian","20% de desconto na compra de casas em Tyran"],
   relacoes:[["Ferro-porto","Neutro"],["Baltraz","Neutro"],["Dyrania","Neutro"],["Valfrost","Neutro"],["Valkaris","Inimigo"]]},
  {id:"valfrost", nome:"Valfrost", lema:"A terra dos anões e dragões", img:"assets/nacoes/valfrost.jpg",
   governo:"Dorman Byfrost e Vargus Daydran",
   resumo:"Anões e dragões convivem em sociedade — mas há 800 anos havia uma grande rivalidade entre eles, com território dividido e invasões de ambos os lados. Que anão não gostaria de uma bela escama de dragão?",
   detalhe:"O antigo rei de Valfrost se apaixonou por uma das sucessoras da casa real dos dragões numa reunião diplomática. Guardaram essa paixão em mil cofres, mas o antigo rei da Draco-Terra viu aquilo como um insulto e iniciou um grande conflito contra o reino anão. Muitos lembram daquele dia como um massacre — e também como uma nova era: a sucessora impediu que seu amor morresse nas mãos de um dragão em fúria, ao custo da própria vida. Rorran Byfrost perdeu seu grande amor naquele dia, e Dandracos Daydran, uma filha. Ambos se olharam, com lágrimas nos olhos, e pediram perdão um ao outro. Hoje seus filhos governam o reino em busca da união e da prosperidade de ambos os povos.",
   vantagens:["Acesso às minas Krimley","Pode participar de uma das casas do dragão","20% de desconto na compra de casas em Valfrost"],
   relacoes:[["Ferro-porto","Aliado"],["Baltraz","Neutro"],["Tyran","Neutro"],["Dyrania","Aliado"],["Valkaris","Neutro"]]},
  {id:"valkaris", nome:"Valkaris", lema:"A terra dos mortos", img:"assets/nacoes/valkaris.jpg",
   governo:"Horos, o Rei Lich",
   resumo:"A terra dos mortos e dos seres sombrios. Apenas convidados pelo conselho podem entrar; quem tenta entrar ilegalmente terá grandes problemas e possivelmente terá o cadáver usado como escravo para os ideais do reino.",
   detalhe:"Estas terras foram dominadas muito antes do banimento dos demônios por Saszandar, e muitas famílias de demônios foram desmanchadas. O rei lich Horos fez um acordo com o parlamento de Dyrania: os demônios poderiam viver em seu reino caso ele cessasse as hordas de mortos-vivos contra Tyran e Dyrania. O parlamento aceitou os termos, mas muitos desconfiam que o rei lich planeja algo para romper o trato. O reino guarda mercadorias distintas e nunca antes encontradas, atraindo aventureiros curiosos — principalmente pela enorme quantidade de bordéis, o que lhe rendeu o apelido de terra dos prazeres mortais.",
   vantagens:["Pode ascender para uma criatura evoluída","Pode convidar viajantes para visitar o reino","Direito a uma residência gratuita"],
   relacoes:[["Ferro-porto","Neutro"],["Baltraz","Neutro"],["Tyran","Inimigo"],["Valfrost","Neutro"],["Dyrania","Inimigo"]]}
];
const REL_COR = {"Aliado":"#1c7530","Neutro":"#455f73","Inimigo":"#a3283c"};
const RAR_INFO = {
  "Lendário":{glifo:"✦", tag:"Relíquia", desc:"Peça única de era antiga — costuma carregar um efeito que nenhuma outra tem."},
  "Épico":{glifo:"✧", tag:"Forja rara", desc:"Trabalho de mestre artesão, com bônus altos em dois ou mais campos."},
  "Raro":{glifo:"❖", tag:"Incomum", desc:"Melhor que o comum: um bônus notável e bom acabamento."},
  "Comum":{glifo:"◈", tag:"Padrão", desc:"Equipamento de mercado, confiável e sem surpresas."},
  "—":{glifo:"◇", tag:"Vazio", desc:"Nenhum equipamento neste espaço."}
};
const CAT_ALIADO = {
  "Comum":{glifo:"❖", tag:"Fiel", desc:"Companheiro de estrada: ajuda no dia a dia e em testes simples."},
  "Épica":{glifo:"✧", tag:"Notável", desc:"Criatura treinada ou de linhagem rara — entra em combate a seu lado."},
  "Lendária":{glifo:"✦", tag:"Mítico", desc:"Ser de lenda, cobiçado por reinos inteiros. Poder digno de sua fama."},
  "Onírico":{glifo:"☾", tag:"Irreal", desc:"Nascido de sonho ou mana pura — desafia as leis naturais de Terra-mar."}
};
const CAT_ALIADO_COR = {"Comum":"#455f73","Épica":"#68479b","Lendária":"#8a6a1f","Onírico":"#1f6a92"};
const ST_INFO = {
  "—":{glifo:"◇", tag:"Nenhum", desc:"Este equipamento não concede bônus de status."},
  "Vida":{glifo:"♥", tag:"Vitalidade", desc:"Aumenta o limite e o valor atual de Vida."},
  "Fadiga":{glifo:"⚡", tag:"Fôlego", desc:"Resiste mais tempo a esforço e marchas longas."},
  "Sede":{glifo:"💧", tag:"Hidratação", desc:"Suporta mais tempo sem beber água."},
  "Fome":{glifo:"🍖", tag:"Nutrição", desc:"Suporta mais tempo sem se alimentar."},
  "Sanidade":{glifo:"✧", tag:"Mente", desc:"Protege contra horrores, maldições e loucura."},
  "Calor":{glifo:"🔥", tag:"Térmico", desc:"Suporta desertos, forjas e climas escaldantes."},
  "Frio":{glifo:"❄", tag:"Térmico", desc:"Suporta nevascas e as geleiras de Valfrost."},
  "Doenças":{glifo:"☣", tag:"Imunidade", desc:"Resiste a pragas, venenos e infecções."}
};
const DANO_INFO = {
  "—":{glifo:"◇", tag:"Nenhum", desc:"O dano desta peça não entra em nenhum tipo da aba Combate."},
  "Cortante":{glifo:"⚔", tag:"×1,25", desc:"Lâminas e machados. Recebe +25% no dano total."},
  "Perfurante":{glifo:"➶", tag:"Fura PA", desc:"Lanças e flechas. Rola 1d6 para ultrapassar a armadura."},
  "Impacto":{glifo:"⛨", tag:"Anti-armadura", desc:"Maças e martelos. Vantagem contra alvos blindados."},
  "Mágico":{glifo:"✧", tag:"×1,15", desc:"Mana pura. Recebe +15% em todas as fontes de dano."}
};
const DANO_COR = {"—":"#4a6070","Cortante":"#a3283c","Perfurante":"#a34a15","Impacto":"#8a6a1f","Mágico":"#68479b"};
const HAB_TIPO_INFO = {...DANO_INFO,
  "PV":{glifo:"✚", tag:"Cura", desc:"A rolagem de DANO vira cura: recupera PV de você ou dos aliados escolhidos."},
  "PA":{glifo:"⛨", tag:"Recupera PA", desc:"A rolagem de DANO vira recuperação de PA de você ou dos aliados escolhidos."}};
const HAB_TIPO_COR = {...DANO_COR, "PV":"#1f7a4f", "PA":"#1f5f80"};
const DANO_KEY = {"Cortante":"cortante","Perfurante":"perfurante","Impacto":"impacto","Mágico":"magico"};
// Atributo que a peça reforça. Mesmo formato do seletor de status, para que o
// jogador reconheça o controle sem reaprender.
const AT_INFO = {
  "—":{glifo:"◇", tag:"Nenhum", desc:"Este equipamento não reforça atributo."},
  "Força":{glifo:"✦", tag:"Vigor", desc:"Peso do golpe, carga e feitos de músculo."},
  "Destreza":{glifo:"✧", tag:"Agilidade", desc:"Pontaria, reflexo e trabalho de mãos."},
  "Inteligência":{glifo:"✵", tag:"Saber", desc:"Estudo, magia e leitura do arcano."},
  "Percepção":{glifo:"◉", tag:"Sentidos", desc:"Notar o escondido, rastrear, pressentir."},
  "Carisma":{glifo:"❖", tag:"Presença", desc:"Convencer, liderar e impor-se."}
};
const AT_COR = {"—":"#4a6070","Força":"#a3283c","Destreza":"#1c7530","Inteligência":"#68479b","Percepção":"#1f6a92","Carisma":"#8a6a1f"};
const ST_COR = {"—":"#4a6070","Vida":"#a3283c","Fadiga":"#8a6a1f","Sede":"#1f6a92","Fome":"#a34a15","Sanidade":"#68479b","Calor":"#a34a15","Frio":"#1f6a92","Doenças":"#1c7530"};
const CAT_NOTA_INFO = {
  "Sessão":{glifo:"✎", tag:"Diário", desc:"O que aconteceu na mesa: cenas, decisões e consequências."},
  "Missão":{glifo:"❖", tag:"Objetivo", desc:"Contratos, prazos e o que o grupo precisa entregar."},
  "Pessoa":{glifo:"☗", tag:"NPC", desc:"Nomes, rostos e dívidas — quem ajuda e quem cobra."},
  "Lugar":{glifo:"⛰", tag:"Local", desc:"Cidades, ruínas e rotas que valem lembrar."},
  "Segredo":{glifo:"✧", tag:"Oculto", desc:"Pistas e verdades que ninguém mais deveria saber."},
  "Tesouro":{glifo:"✦", tag:"Espólio", desc:"Relíquias, recompensas e onde estão guardadas."}
};
const CAT_NOTA_COR = {"Sessão":"#1f5f80","Missão":"#8a6a1f","Pessoa":"#68479b","Lugar":"#1c7530","Segredo":"#a3283c","Tesouro":"#a34a15"};
const CAT_NOTA = {
  "Sessão":{cor:"#1f5f80", glifo:"✎"},
  "Missão":{cor:"#8a6a1f", glifo:"❖"},
  "Pessoa":{cor:"#68479b", glifo:"☗"},
  "Lugar":{cor:"#1c7530", glifo:"⛰"},
  "Segredo":{cor:"#a3283c", glifo:"✧"},
  "Tesouro":{cor:"#a34a15", glifo:"✦"}
};
// Silhueta de cada dado: o contorno real da peça, em viewBox 24×24.
const DADO_FORMA = {
  2:  "M4 12a8 8 0 1116 0 8 8 0 01-16 0z M12 4v16",
  4:  "M12 3l9 16H3z",
  6:  "M4.5 4.5h15v15h-15z",
  8:  "M12 2.5l8 9.5-8 9.5-8-9.5z M4 12h16",
  10: "M12 2.5l8.5 7-3 12h-11l-3-12z M3.5 9.5h17 M12 2.5v7",
  12: "M12 2.5l8 4 1.5 9-6 5.5h-7l-6-5.5L4 6.5z M12 7.5l4.5 3.3-1.7 5.2h-5.6L7.5 10.8z",
  16: "M12 2.5l9.5 5.5v8L12 21.5 2.5 16V8z M12 2.5v19 M2.5 8l9.5 5.5L21.5 8",
  20: "M12 2.5l8.5 5v9L12 21.5 3.5 16.5v-9z M12 2.5L3.5 16.5h17z M12 2.5v6 M7.8 16.5L12 8.5l4.2 8"
};
const TABS = ["identidade","atributos","status","combate","habilidades","inventario","historia","anotacoes","aliados","mesa","sistema"];
const CATEGORIAS = {
  "Comum":{cor:"#455f73", fundo:"rgba(69,95,115,.12)", aura:"rgba(69,95,115,.35)"},
  "Épica":{cor:"#68479b", fundo:"rgba(104,71,155,.14)", aura:"rgba(104,71,155,.5)"},
  "Lendária":{cor:"#8a6a1f", fundo:"rgba(185,143,71,.2)", aura:"rgba(216,180,106,.75)"},
  "Onírico":{cor:"#1f6a92", fundo:"rgba(31,106,146,.14)", aura:"rgba(120,205,240,.7)"}
};
const CORES_NO = ["#2f83bd","#8a6a1f","#68479b","#1c7530","#a3283c"];
const TAB_META = {
  identidade:{t:"Identidade",g:"I",s:"\"Todos vieram de terras distantes além dos 5 mares...\" — quem é o seu herói?"},
  atributos:{t:"Atributos",g:"II",s:"A cada 5 pontos, +1 no modificador. Distribua com cuidado: atributos pesam ×3 no poder."},
  status:{t:"Status",g:"III",s:"O que mantém seu herói vivo. Começam em 20 e o teto é 100, treináveis com 1d20 + bônus por metas de 20."},
  combate:{t:"Combate",g:"IV",s:"O dano é aplicado na barra escolhida e não transborda entre PA e PV."},
  habilidades:{t:"Habilidades",g:"V",s:"[Range] [Dano] [Turno] — nome, nível, descrição do dano e efeito."},
  inventario:{t:"Inventário",g:"VI",s:"1 arma simples, 1 armadura e 3 itens à escolha para começar a jornada."},
  historia:{t:"Origem & Fé",g:"VII",s:"O que sua origem, sua divindade e seu engrama concedem ao herói."},
  anotacoes:{t:"Anotações",g:"VIII",s:"Diário da campanha: registre, classifique, busque e exporte tudo o que a mesa produziu."},
  aliados:{t:"Aliados",g:"IX",s:"Mascotes e companheiros: foto, categoria, passiva e habilidade de cada um."},
  mesa:{t:"Mesa",g:"X",s:"Ferramentas de jogo para a sessão: dados justos e registro de rolagens."},
  sistema:{t:"Opções",g:"XI",s:"Preferências de aparência, salvamento e auditoria do sistema."}
};
try{ window.__terramarDados = {RACAS,CLASSE_LINHAS,CLASSES_UNICAS,ORIGENS,DIVINDADES,ENGRAMAS,ST_INFO,DANO_INFO,AT_INFO,ARMADURA_INFO,RAR_INFO,NACOES,TAB_META,TABS}; }catch(e){}

function statusIniciais(raca, origem){
  const r = RACAS[raca]||{}, o = ORIGENS[origem]||{};
  const out = {};
  STATUS_DEFS.forEach(d=>{ out[d.key] = Math.min(100, ST_BASE + ((r.st||{})[d.key]||0) + ((o.st||{})[d.key]||0)); });
  return out;
}
// Nível conquistado de cada status: sempre um degrau fechado de 20. É o teto que
// o descanso devolve e o piso de onde a próxima meta parte.
function niveisDe(st){
  const out = {};
  STATUS_DEFS.forEach(d=>{ const v = st[d.key]||0; out[d.key] = Math.max(20, Math.min(100, Math.floor(v/20)*20)); });
  return out;
}
function metasDe(st){
  const n = niveisDe(st), out = {};
  STATUS_DEFS.forEach(d=>{ out[d.key] = Math.min(100, n[d.key] + 20); });
  return out;
}



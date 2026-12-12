# v4.10: linhas de classe e ranks cadastrados pelo mestre
# 1) classe fora do livro (classe da mesa) não é descartada ao aplicar a ficha
troca('classe: listaClasses.includes(d.classe) ? d.classe : s.classe,','classe: listaClasses.includes(d.classe) ? d.classe : ((typeof d.classe==="string" && d.classe.trim() && d.classe.length<=60 && !/[<>]/.test(d.classe)) ? d.classe : s.classe),')
# 2) classe desconhecida (ex.: linha removida pelo mestre) aparece sozinha, sem fingir ser da linha Guerreiro
troca('const unica = !chaveLinha && CLASSES_UNICAS.includes(s.classe);','const unica = !chaveLinha;')
# 3) cada rank mostra a descrição que o mestre escreveu (dica ao passar o mouse)
troca('      linhaRanks: linha.map((n,i)=>({\n        nome:n, rank:"R"+(i+1),','      linhaRanks: linha.map((n,i)=>({\n        nome:n, rank:"R"+(i+1), dica:(((window.__terramarClassesMesa||{}).porClasse||{})[n]||{}).desc||("Rank "+(i+1)+" da linha"),')
# 4) a linha aceita mais de 4 ranks (quebra em duas fileiras se precisar)
troca('<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:9px;padding:6px 4px;opacity:{{ n.op }}">','<div title="{{ n.dica }}" style="flex:1 1 110px;min-width:0;display:flex;flex-direction:column;align-items:center;gap:9px;padding:6px 4px;opacity:{{ n.op }}">')
troca('<div style="position:relative;display:flex;align-items:stretch;gap:10px;padding:18px;background:linear-gradient(180deg,var(--c44),var(--c116));border:1px solid var(--c117)">\n                <sc-for list="{{ linhaRanks }}"','<div style="position:relative;display:flex;flex-wrap:wrap;align-items:stretch;gap:10px;padding:18px;background:linear-gradient(180deg,var(--c44),var(--c116));border:1px solid var(--c117)">\n                <sc-for list="{{ linhaRanks }}"')
# 5) seletor de classe: classes da mesa primeiro, com a etiqueta "Mesa" e a descrição do rank
troca('''           lista:[...Object.keys(CLASSE_LINHAS).flatMap(k=>CLASSE_LINHAS[k]), ...CLASSES_UNICAS].map(n=>{
             const k = linhaDe(n);
             return {nome:n, tag: k ? ("Linha "+k+" · Rank "+(CLASSE_LINHAS[k].indexOf(n)+1)) : "Classe única",
               desc: k ? ("Evolução: "+CLASSE_LINHAS[k].join(" → ")) : "Não pertence a nenhuma linha — avança por conta própria."}; }),''','''           lista:(()=>{
             const info = (window.__terramarClassesMesa||{}).porClasse||{};
             const todas = [...Object.keys(CLASSE_LINHAS).flatMap(k=>CLASSE_LINHAS[k]), ...CLASSES_UNICAS];
             return todas.filter(n=>info[n]).concat(todas.filter(n=>!info[n])).map(n=>{
               const k = linhaDe(n), m = info[n];
               if(m){
                 const evo = CLASSE_LINHAS[k].length>1 ? ("Evolução: "+CLASSE_LINHAS[k].join(" → ")) : "Classe única da mesa";
                 return {nome:n, tag: CLASSE_LINHAS[k].length>1 ? ("Mesa · Rank "+m.rank) : "Mesa · Única",
                   desc: "Linha "+m.linha+(m.desc?" — "+m.desc:"")+" · "+evo};
               }
               return {nome:n, tag: k ? ("Linha "+k+" · Rank "+(CLASSE_LINHAS[k].indexOf(n)+1)) : "Classe única",
                 desc: k ? ("Evolução: "+CLASSE_LINHAS[k].join(" → ")) : "Não pertence a nenhuma linha — avança por conta própria."}; });
           })(),''')

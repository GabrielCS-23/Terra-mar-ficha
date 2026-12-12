# v4.16: teste pedido pelo mestre — rola o atributo com o modificador da ficha e devolve o resultado
troca('''    this.showRoll({label, total, detail:rotulo, veredito:ver, cor, par:par});
  }''','''    this.showRoll({label, total, detail:rotulo, veredito:ver, cor, par:par});
    return {total, nat:v, veredito:ver};
  }''')
troca('''  rollNamed(label,faces,bonus){''','''  testeAtributo(k, rotulo){
    const s = this.state;
    const ok = k && Object.prototype.hasOwnProperty.call(s.attrs||{}, k);
    const mod = ok ? Math.floor(s.attrs[k]/5) + ((this.bonusAtEquip()||{})[k]||0) : 0;
    return this.rollNamed(rotulo || ("Teste de "+(ok?k:"d20")), 20, mod);
  }
  rollNamed(label,faces,bonus){''')

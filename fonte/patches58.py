# v5.0: no celular (ficha aberta pelo navegador, servida pela mesa) o palco usa a largura da tela em vez da altura
troca('''      const esc = Math.max(0.2, Math.min(1, h/1080));
      this.setState({fit: esc, palcoW: Math.round(w/esc), palcoH: Math.round(h/esc)});''','''      let esc = Math.max(0.2, Math.min(1, h/1080));
      try{ if(window.__terramarCelular && window.__terramarCelular()) esc = Math.max(0.5, Math.min(1, w/440)); }catch(e){}
      this.setState({fit: esc, palcoW: Math.round(w/esc), palcoH: Math.round(h/esc)});''')

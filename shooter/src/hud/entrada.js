import { ENTRADA } from './carrera.js';

/** La entrada a cada batalla de la carrera, del lado de la pantalla: la espera con un botón (el navegador pide un clic para soltar el mouse), las franjas y el cartel. */
export const HUDENTRADA = {
  _entDom() { return '<div id="cin"><div class="ti"><b></b><span></span></div><small><kbd>Espacio</kbd> Derecho a la batalla</small></div>'; },
  _entEventos() {
    this.$('listo').onclick = () => this._entYa(); this.$('cin').onclick = () => { if (this.touch) this.war.entSalta(); };
    this.ctx.events.on('war:entro', () => this._entFin());
    addEventListener('keydown', (e) => {
      if (this.screen !== 'entra' || e.repeat) return; const espera = this.$('load').classList.contains('on');
      if (espera && !this.$('listo').hidden && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); this._entYa(); } else if (!espera && (e.code === 'Space' || e.code === 'Escape')) { e.preventDefault(); this.war.entSalta(); }
    });
  },
  /** La batalla ya está armada y los gráficos listos: falta que la persona diga que sí. */
  _entListo() {
    const T = this.war.cond?.titulo, b = this.$('listo'), L = this.$('load'); this._carga(T?.n ?? 'Todo listo', null, { dos: 1 }); L.querySelector('p').textContent = T ? `${T.lugar}, ${T.hora}` : ''; b.textContent = ENTRADA[this.war.cond?.entrada?.tipo]?.[1] ?? 'Salir'; if (this.war.cond?.entrada?.tipo === 'abordaje') return this._entYa(); b.hidden = false; b.focus?.();
  },
  _entYa() {
    const W = this.war, C = this.$('cin'), T = W.cond?.titulo; if (!W.ent) return; this.$('listo').hidden = true; this.$('load').classList.remove('on'); C.querySelector('b').textContent = T?.n ?? ''; C.querySelector('span').textContent = T ? `${T.lugar}, ${T.hora}` : ''; C.classList.remove('va'); void C.offsetWidth; C.classList.add('va');
    this.show('entra'); if (!this.touch && !this.ctx.input.dragLook) this.ctx.input.requestPointerLock(); W.entArranca();
  },
  _entFin() {
    this._firstSpawn = false; const pausa = this._entPausa; this._entPausa = false; this.show('play'); this.$('scope').style.display = 'none'; const p = this._misPend; this._misPend = null; if (p) this._misAviso(p); const c = this._cazaPend; this._cazaPend = null; if (c != null && this.war.caza) this._cazaAviso({ que: 'paso', i: c }); if (pausa) this.pause(true); else if (!this.touch && !this.ctx.input.pointerLocked && !this.ctx.input.dragLook) this.ctx.input.requestPointerLock();
  },
};

/** Azar con semilla (mulberry32). Todo lo que sea al azar en la batalla sale de acá: misma semilla, misma batalla. */
export class Azar {
  constructor(semilla = 1) { this.e = semilla | 0; }
  /** Número en [0, 1). */
  num() {
    this.e = (this.e + 0x6D2B79F5) | 0;
    let t = Math.imul(this.e ^ (this.e >>> 15), 1 | this.e);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  entre(a, b) { return a + (b - a) * this.num(); }
  entero(n) { return (this.num() * n) | 0; }
}

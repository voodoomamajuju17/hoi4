/**
 * SUCESOS — cada tres turnos pasa algo y hay que decidir. `ops` son las salidas: { n, d, r: recursos que da o saca, hace(G, X) }.
 *   X = { k: el territorio donde pasa, t: la otra facción metida, cap, azar, pone(k, u, n), saca(k, u, n) }. `hace` puede devolver un renglón para el parte.
 *   Lo que se gasta tiene que estar: una salida que no se puede pagar aparece apagada.
 */
export const SUCESOS = {
  refugiados: { t: 'Gente en la frontera', d: (X) => `Una columna de familias acampó en las afueras de ${X.n}. Vienen caminando desde donde se cortó el agua.`, ops: [
    { n: 'Recibirlos', d: 'Carpas, comida y un turno de agua.', r: [-4, 8, 0] },
    { n: 'Darles un fusil', d: 'Los que pueden, pelean.', r: [0, -2, 0], hace: (G, X) => X.pone(X.k, 'inf', 1) && `Una de infantería nueva en ${X.n}` },
    { n: 'Que sigan de largo', d: 'Se van, y se corre la voz.', r: [0, -1, 0] }] },
  contrabando: { t: 'Nafta sin papeles', d: () => 'Un convoy sin patente ofrece bidones a la mitad de lo que valen. Nadie pregunta de dónde los sacaron.', ops: [
    { n: 'Comprar', d: 'Barato, y callados.', r: [-4, 0, 6] },
    { n: 'Quedarse con todo', d: 'Hay que mandar gente a interceptarlos.', r: [0, -2, 4], ord: -1 },
    { n: 'Mirar para otro lado', d: 'Dejan una atención.', r: [1, 0, 0] }] },
  huelga: { t: 'Paran las fábricas', d: (X) => `En ${X.n} apagaron las líneas a las seis de la mañana. Piden descansar un día de cada siete.`, ops: [
    { n: 'Darles el día', d: 'Cuesta, y vuelven contentos.', r: [-5, 3, 0] },
    { n: 'Mandar la tropa', d: 'Las líneas arrancan. Algunos no vuelven.', r: [2, -5, 0] }] },
  censo: { t: 'Los robots del censo', d: (X) => `Una patrulla de máquinas empadronadoras llegó a ${X.n}. Desde 2042 cuentan gente para un país que ya no existe.`, ops: [
    { n: 'Dejarlas contar', d: 'Encuentran barrios que nadie tenía anotados.', r: [0, 5, 0] },
    { n: 'Desarmarlas', d: 'Buenos motores, buen acero.', r: [5, 0, 1] }] },
  arsenal: { t: 'Un arsenal de 2041', d: (X) => `Cavando cerca de ${X.n} apareció una puerta blindada. Lo que hay adentro lleva casi sesenta años a oscuras.`, ops: [
    { n: 'Abrirla', d: 'Puede haber blindados. También trampas.', r: [0, 0, 0], hace: (G, X) => { if (X.azar() < 0.62) { X.pone(X.k, 'tan', 1); return `Había un blindado entero. Ya está en ${X.n}`; } X.saca(X.k, 'inf', 1); return 'Estaba minada. Los que entraron no salieron'; } },
    { n: 'Volarla y vender la chatarra', d: 'Seguro.', r: [4, 0, 0] }] },
  mercenarios: { t: 'Contratistas sin contrato', d: () => 'Quebró la empresa que los mandaba y nadie les avisó. Tienen vehículos, ganas de cobrar y mal humor.', ops: [
    { n: 'Contratarlos', d: 'Una motorizada y una de infantería, en tu capital.', r: [-6, 0, -1], hace: (G, X) => { X.pone(X.cap, 'mot', 1); X.pone(X.cap, 'inf', 1); return 'Firmaron y ya están formados'; } },
    { n: 'Comprarles los vehículos', d: 'A ellos, que se los lleve el viento.', r: [-2, 0, 0], hace: (G, X) => X.pone(X.cap, 'mot', 1) && 'Una motorizada nueva en tu capital' },
    { n: 'Que se vayan', d: 'Algo se llevan.', r: [0, -1, 0] }] },
  prestamo: { t: 'Una oferta de los aseguradores', d: () => 'Un hombre de traje bajó de un barco con un maletín. Presta, y sabe cobrar.', ops: [
    { n: 'Firmar', d: '12 de industria ahora. Son 5 por turno durante tres turnos.', r: [12, 0, 0], hace: (G, X) => { G.F[X.yo].deuda = { n: 3, x: 5 }; return 'El primer pago vence el turno que viene'; } },
    { n: 'Acompañarlo al muelle', d: 'Deja su tarjeta.', r: [0, 0, 1] }] },
  oficiales: { t: 'Los oficiales jóvenes', d: () => 'Pidieron una reunión y llevaron mapas. Tienen un plan mejor que el tuyo, y se nota que lo saben.', ops: [
    { n: 'Darles el mando', d: 'Dos órdenes más este turno.', r: [-2, -2, 0], ord: 2 },
    { n: 'Mandarlos al frente', d: 'Ganás una de infantería con muy buenos jefes.', r: [0, 0, 0], hace: (G, X) => X.pone(X.k, 'inf', 1) && `Una de infantería nueva en ${X.n}` }] },
  espia: { t: 'Agarraron a un espía', d: (X) => `Tenía planos de ${X.n} cosidos en el forro del abrigo. Trabaja para ${X.pais}.`, con: 'facción', ops: [
    { n: 'Devolverlo', d: 'Un gesto que se recuerda.', r: [0, 0, 0], hace: (G, X) => { G.F[X.t].enojo[X.yo] = Math.min(0, (G.F[X.t].enojo[X.yo] ?? 0) - 2.5); return `${X.quien} te mira con mejores ojos`; } },
    { n: 'Hacerlo hablar', d: 'Cuenta por dónde pasan los convoyes.', r: [3, 0, 3], hace: (G, X) => { G.F[X.t].enojo[X.yo] = (G.F[X.t].enojo[X.yo] ?? 0) + 1.5; return `${X.quien} no lo va a olvidar`; } }] },
  pozo: { t: 'Un pozo que daban por seco', d: (X) => `Los perforadores de ${X.n} dicen que abajo del pozo viejo hay otro. También lo decían los que lo cavaron.`, con: 'pozo', ops: [
    { n: 'Perforar', d: 'Si sale, queda una refinería. Si no, un agujero.', r: [-4, 0, 0], hace: (G, X) => { const T = G.T[X.k]; if (X.azar() < 0.6 && !T.ref && X.lugar(X.k)) { T.ref = 1; return `Salió: ${X.n} tiene refinería`; } G.F[X.yo].r[2] += 1; return 'Salió barro'; } },
    { n: 'Vender los caños', d: 'Fierro es fierro.', r: [2, 0, 0] }] },
  agua: { t: 'Se seca la represa', d: (X) => `En ${X.n} quedan nueve días de agua. Los camiones cisterna cobran por adelantado.`, ops: [
    { n: 'Pagar los camiones', d: 'Nadie se va.', r: [-5, 0, 0] },
    { n: 'Racionar', d: 'Muchos hacen las valijas.', r: [0, -5, 0] }] },
  voluntarios: { t: 'Vinieron a anotarse', d: (X) => `Hay cola en la oficina de ${X.n}. Quieren servir, y no todos en lo mismo.`, ops: [
    { n: 'A la infantería', d: 'Una unidad, sin costo.', r: [0, 0, 0], hace: (G, X) => X.pone(X.k, 'inf', 1) && `Una de infantería nueva en ${X.n}` },
    { n: 'A las fábricas', d: 'Turno noche.', r: [5, 0, 0] },
    { n: 'A los pozos', d: 'Turno noche, y con casco.', r: [0, 0, 4] }] },
  museo: { t: 'La flota del museo', d: () => 'Tres corbetas de exhibición, con los motores engrasados por jubilados. El director dice que navegan.', con: 'costa', ops: [
    { n: 'Botarlas', d: 'Una flota, en tu mejor puerto.', r: [-3, -1, -2], hace: (G, X) => X.pone(X.k, 'flo', 1) ? `Una flota nueva en ${X.n}` : 'No había lugar en el puerto' },
    { n: 'Cobrar entrada', d: 'La gente necesita ver algo entero.', r: [2, 1, 0] }] },
  oferta: { t: 'Una mano tendida', solo: true, d: (X) => `Llegó un enviado de ${X.pais}. Propone no pelear por seis turnos y comerciar mientras tanto.`, ops: [
    { n: 'Firmar', d: 'No se atacan, y cada uno cobra dos de lo que al otro le sobra.', r: [0, 0, 0], hace: (G, X) => { X.pacta(7); return `Pacto con ${X.pais}`; } },
    { n: 'Pedir algo a cambio', d: 'La mitad de las veces aceptan igual.', r: [0, 0, 0], hace: (G, X) => { if (X.azar() < 0.5) { X.pacta(7); G.F[X.yo].r[0] += 5; return `Firmaron, y dejaron 5 de industria`; } G.F[X.t].no = G.turno; return 'El enviado cerró la carpeta y se fue'; } },
    { n: 'Decir que no', d: 'Sin vueltas.', r: [0, 0, 0] }] },
  tributo: { t: 'Un ultimátum', solo: true, d: (X) => `${X.quien} manda a decir que la frontera se cuida sola, siempre que pagues.`, ops: [
    { n: 'Pagar', d: 'Tres turnos sin ataques.', r: [-7, 0, 0], hace: (G, X) => { G.F[X.t].r[0] += 7; X.pacta(4); return `Tregua con ${X.pais}`; } },
    { n: 'Que vengan', d: 'Por cuatro turnos te van a buscar a vos primero.', r: [0, 0, 0], hace: (G, X) => { G.F[X.t].blanco = { t: X.yo, hasta: G.turno + 4 }; for (const id in G.A) if (G.A[id].t === X.t) delete G.A[id].plan; return `${X.quien} ya mueve tropa hacia tu frontera`; } }] },
};

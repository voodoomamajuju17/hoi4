/**
 * BESTIAS — la unidad única de cada facción: una sola, enorme, que entra con la batalla empezada. Acá está lo que cambia de una a otra;
 * cómo llegan y qué hacen está en battle/bestias.js.
 *   tipo    'maneja' (se conduce) · 'camina' (se conduce, con patas) · 'fija' y 'barco' (artillería que se puede ir a romper)
 *           'pasada' y 'descuelga' (vuelan solas y dejan algo) · 'brigada' (gente)
 *   que     una línea para el que la tiene · contra: una línea para el que la sufre · uni: cómo se la explica en los menús
 *   def     en qué se aparta del vehículo común · piezas: huesos del modelo, como en las fichas
 *   fuego   artillería: cada (s) de carga y T, cómo es la andanada (ver FUEGO en mando.js) · vuelta: s hasta la próxima pasada
 */
const COAX = { dmg: 16, rpm: 640, spread: 0.011 };
const PUESTO_MG = { n: 'Ametralladora', arma: { dmg: 24, rpm: 620, spread: 0.009, calor: 0.022, pmin: -0.3, pmax: 0.85, gira: 5 } };
const PIEL = { bullet: 0.015, cannon: 0.2, blast: 0.6 };

export const BESTIAS = {
  EFE: {
    n: 'Gliptodonte', tipo: 'maneja', que: 'Está en la base: se puede manejar. Si no le pegan por ocho segundos, el Bioacero lo va cerrando.', contra: 'Cañón enorme, y se cura solo si lo dejan tranquilo. Hay que pegarle sin parar.',
    uni: 'Un tanque enorme que se cura solo si lo dejan tranquilo',
    def: { hp: 4200, hx: 2.2, hz: 4.3, hy: 1.7, speed: 7, rev: 3.2, accel: 4, turn: 0.72, turret: 0.75, eye: 3.4, cam: 14, sana: 26, shell: { dmg: 620, onda: 320, r: 8.5, cd: 4, speed: 150, grav: 5 }, mg: COAX, puestos: [{ n: 'Conductor' }, PUESTO_MG] },
    piezas: { casco: 'hull', resorte: [38, 7, 0.55], art: ['arma', 'arma', ['muzzle_arma'], ['arma', 0, 0.62, 0.62]], mira: ['canon', 0.72, 0.62, -0.4], torre: 'torre', canon: 'canon', culata: 'canon', retro: 0.55, boca: ['muzzle_canon'], coax: [['canon', 0.4, 0.1, -1.6]], rueda: 'rueda_D0' },
  },
  ASC: {
    n: 'Centinela III', tipo: 'camina', que: 'Está en la base: se puede manejar. Marca a los enemigos cercanos para todos.', contra: 'Dos cañones que se turnan, y marca a todo el que se le acerca. Camina despacio.',
    uni: 'Un caminante de seis patas con dos cañones, que marca a los enemigos cercanos',
    def: { hp: 3900, hx: 2.1, hz: 2.5, hy: 2.3, speed: 5.6, rev: 3.5, accel: 5, turn: 0.9, turret: 1.1, eye: 4.6, cam: 14, marca: 60, kindTurn: 1, shell: { dmg: 360, onda: 210, r: 6.2, cd: 1.5, speed: 170, grav: 4 }, mg: COAX, puestos: [{ n: 'Piloto' }] },
    piezas: { paso: 0.075, torre: 'turret', canon: 'cradle', alza: -0.37, retros: ['barrelL', 'barrelR'], retro: 0.5, eje: [0, 0.37, -0.93], boca: [['barrelL', 0, 1.42, -3.6], ['barrelR', 0, 1.42, -3.6]], mira: ['cradle', 0, 1.35, 0.9], coax: [['turret', 0.62, 0.35, -0.7]] },
  },
  ZJP: {
    n: 'Mecha III', tipo: 'camina', que: 'Está en la base: se puede manejar. Cañones de riel en los hombros, y la katana para lo que tenga cerca.', contra: 'Nueve metros de alto. De lejos tira con cañones de riel, de cerca corta tanques con la katana.',
    uni: 'Un mecha de nueve metros con cañones de riel y katana',
    def: { hp: 3700, hx: 1.5, hz: 1.4, hy: 4.4, speed: 8.6, rev: 5, accel: 9, turn: 1.8, turret: 1.9, eye: 7.6, cam: 17, kindTurn: 1, katana: { dmg: 420, r: 7, cd: 1.7 }, pmin: -0.7, shell: { dmg: 430, onda: 120, r: 3.4, cd: 2.1, speed: 330, grav: 0 }, mg: null, puestos: [{ n: 'Piloto' }] },
    piezas: { paso: 0.18, quieto: 'idle', torre: 'spine', canon: 'railgun_R', canon2: 'railgun_L', retros: ['recoil_R', 'recoil_L'], retro: 0.7, eje: [0, 0, -1], boca: [['recoil_R', 0, -0.05, -3.75], ['recoil_L', 0, -0.05, -3.75]], mira: ['head', 0, 1.1, -1.35], coax: [['head', 0, 0.9, -1.2]] },
  },
  APF: {
    n: 'Kiboko', tipo: 'maneja', que: 'Está en la base: se puede manejar. Cruza aguas hondas, y los que vuelven pueden salir de ahí.', contra: 'Trae gente al frente todo el tiempo, y puede venir por el agua.',
    uni: 'Un anfibio de ocho ruedas que cruza el agua y lleva los refuerzos al frente',
    def: { hp: 3300, hx: 1.6, hz: 3.9, hy: 1.6, speed: 14, rev: 6, accel: 7, turn: 1.15, turret: 1.6, eye: 3.3, cam: 13, anfibio: true, salida: true, shell: { dmg: 260, onda: 190, r: 5.4, cd: 1.6, speed: 150, grav: 5 }, mg: COAX, puestos: [{ n: 'Conductor' }, PUESTO_MG, { n: 'Acompañante' }, { n: 'Acompañante' }, { n: 'Acompañante' }, { n: 'Acompañante' }] },
    piezas: { casco: 'Body', resorte: [60, 8, 1], ruedas: [['RWheel4', 1], ['LWheel4', 1], ['RWheel3', 0.6], ['LWheel3', 0.6], ['RWheel2', 0], ['LWheel2', 0], ['RWheel1', 0], ['LWheel1', 0]], art: ['Remote', 'Remote', [['Remote', 0.05, 0.25, -0.9]], ['Remote', 0, 0.5, 0.55]], mira: ['Elevation', 0, 0.75, 0.3], torre: 'Turret', canon: 'Elevation', culata: 'Breech', retro: 0.3, boca: [['Breech', 0, 0.21, -1.7]], coax: [['Breech', 0.14, 0.18, -0.8]], rueda: 'RWheel4' },
  },
  HSN: {
    n: 'Leviatán', tipo: 'barco', que: 'Tira desde el mar cada vez que recarga. Abrí el mapa de mando para elegirle el blanco.', contra: 'Un acorazado frente a la costa. Se lo puede hundir con cohetes, aviones o artillería.', lejos: 'No llega a la costa: son cuatro andanadas desde el mar y nada más.',
    uni: 'Un acorazado frente a la costa que tira cada veinte segundos. Tierra adentro, cuatro andanadas',
    def: { hp: 6500, hx: 12, hz: 42, hy: 9, eye: 14, armor: { bullet: 0.01, cannon: 0.3, blast: 0.8 }, turret: 0.35 },
    piezas: { torre: 'turret', canon: 'elevation', retros: ['recoil0', 'recoil1'], retro: 2.4, boca: [['recoil0', 0, 0.2, -28.6], ['recoil1', 0, 0.2, -28.6]], mira: ['turret', 0, 6, 0], radar: 'radar' },
    fuego: { cada: 22, T: { n: 4, r: 11, dano: 250, radio: 10.5, pausa: [0.5, 0.4], how: 'Leviatán', t: 4.5, vel: 85 } },
  },
  SHD: {
    n: 'Dragón del Canal', tipo: 'fija', que: 'Carga un solo tiro, y es una catástrofe. Abrí el mapa de mando para elegirle el blanco.', contra: 'Un solo tiro enorme cada cuarenta segundos. Se ve dónde va a caer: hay que correr. O ir a romperlo.',
    uni: 'Un cañón colosal: un solo tiro cada cuarenta segundos, y se ve dónde va a caer',
    def: { hp: 3400, hx: 1.7, hz: 8.2, hy: 1.8, eye: 3, armor: { bullet: 0.02, cannon: 0.35, blast: 0.9 }, turret: 0.12 },
    piezas: { torre: null, canon: null, sube: 'Cuna', retros: ['Acelerador'], bocaR: ['Acelerador', 0, 2.5, -8.6], mira: ['root', 0, 4, 6] },
    fuego: { cada: 40, T: { n: 1, r: 0.5, dano: 1100, radio: 21, pausa: [0, 0], how: 'Dragón del Canal', t: 5.5, vel: 150, colosal: true } },
  },
  NRE: {
    n: 'Onagro', tipo: 'fija', que: 'Vacía la carga de cohetes y vuelve a cargar. Abrí el mapa de mando para elegirle el blanco.', contra: 'Doce cohetes en nueve segundos sobre un mismo lugar. Entre una carga y otra, conviene ir a romperlo.',
    uni: 'Doce cohetes seguidos sobre el lugar que elijas, y cuarenta segundos para volver a cargar',
    def: { hp: 2700, hx: 2, hz: 4.3, hy: 1.9, eye: 3, armor: { bullet: 0.02, cannon: 0.35, blast: 0.9 }, turret: 0.5 },
    piezas: { torre: 'torre', canon: 'cuna', retros: [], boca: ['boca_D', 'boca_I'], mira: ['torre', 0, 2.4, 0.6] },
    fuego: { cada: 38, T: { n: 12, r: 14, dano: 170, radio: 8, pausa: [0.55, 0.35], how: 'Onagro', t: 4, vel: 85, cohetes: true } },
  },
  FCU: {
    n: 'Ala de Obsidiana', tipo: 'pasada', que: 'Cruza el mapa y larga un tanque con su gente detrás del frente. Vuelve mientras no la bajen.', contra: 'Larga tanques en paracaídas a espaldas nuestras. Con antiaéreos o aviones se la baja.',
    uni: 'Un ala volante que cruza el frente y larga tanques en paracaídas',
    def: { hp: 2700, hx: 13, hz: 11, hy: 2.2, eye: 0, fly: true, armor: { bullet: 0.05, cannon: 0.55, blast: 1 } },
    piezas: { ventila: ['fan_01', 'fan_02', 'fan_03', 'fan_04'], tapas: ['bay_L_01', 'bay_R_01', 'bay_L_02', 'bay_R_02', 'bay_L_03', 'bay_R_03'], mira: ['fuselage', 0, 1, -12] },
    vuelta: 48, alto: 58, vel: 27,
  },
  NAS: {
    n: 'Hijos del Cóndor', tipo: 'descuelga', que: 'Una nave descuelga cuatro soldados de élite detrás del frente. Vuelve con reemplazos mientras no la bajen.', contra: 'Bajan de una nave a espaldas nuestras. Si cae la nave, no vienen más.',
    uni: 'Una nave que descuelga soldados de élite detrás del frente',
    def: { hp: 2500, hx: 4.6, hz: 6.8, hy: 2, eye: 0, fly: true, armor: { bullet: 0.045, cannon: 0.6, blast: 1.1 } },
    piezas: { helices: ['rotor_1D', 'rotor_1I', 'rotor_2D', 'rotor_2I'], sogas: ['soga_1', 'soga_2', 'soga_3', 'soga_4'], hijos: ['hijo_a', 'hijo_b', 'hijo_c', 'hijo_d', 'hijo_e', 'hijo_f'], mira: ['hull', 0, 1, -6] },
    vuelta: 42, alto: 46, baja: 13, vel: 21,
  },
  ZAL: {
    n: 'Brigada del Martillo', tipo: 'brigada', que: 'Cinco obreros con coraza y maza de vapor que rompen vehículos a mano.', contra: 'Cinco de coraza que rompen tanques a mazazos. De lejos no hacen nada: no hay que dejarlos llegar.',
    uni: 'Cinco obreros con coraza que rompen tanques y búnkeres a mazazos', gente: 5, vidas: 12, dura: 0.26, piezas: null,
  },
};
/** Vida, blindaje y demás de una bestia, si su ficha no dice otra cosa. */
export const BASE_BESTIA = { hp: 2500, hx: 2, hz: 4, hy: 1.6, speed: 7, rev: 3, accel: 4, turn: 0.8, turret: 0.8, eye: 3, cam: 14, respawn: 1e9, pesado: true, shell: null, mg: null, armor: PIEL };

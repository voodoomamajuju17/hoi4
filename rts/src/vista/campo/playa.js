/**
 * La costa en el suelo: arena, la faja de canto rodado que deja la marea, lo mojado y la piedra de las barrancas. Va adentro del sombreador de suelo.js y sólo en los mapas con agua:
 * en un campo seco ese sombreador queda letra por letra como estaba.
 * Todo sale de dos cosas que el punto ya sabe, a qué altura está sobre el mar y cuánto se inclina: por eso no lleva texturas ni datos nuevos, y del interior no toca nada (el mapa lo deja 2,4 m arriba del agua o más).
 */
const VERTICE = `varying float vAlto, vCae;`;
const PUNTO = `
{
  float al = vAlto - uMar, an = al + e * .6 + ( q.g - .5 ) * .3, arena = 1. - smoothstep( 1.2, 1.7, an ), roca = smoothstep( .1, .24, vCae + e * .1 );
  vec3 a = mix( vec3( .27, .225, .16 ), vec3( .53, .45, .33 ), q.g );
  // canto rodado donde llega la marea alta, y una hilera de algas en su borde
  float faja = smoothstep( .5, .66, an ) * ( 1. - smoothstep( .86, 1.05, an ) ); a = mix( a, mix( vec3( .1, .092, .082 ), vec3( .47, .43, .37 ), q.b ), faja * .8 );
  a = mix( a, vec3( .075, .062, .035 ), smoothstep( .56, .8, q.b + e * .7 ) * ( 1. - smoothstep( .0, .07, abs( al + e * .4 - .47 ) ) ) * .8 );
  // mojada hasta donde sube la ola, y debajo del agua cada vez más verde
  a *= mix( vec3( 1. ), vec3( .43, .42, .45 ), 1. - smoothstep( .13, .36, an ) ); a = mix( a, vec3( .055, .075, .055 ), smoothstep( -.2, -2.6, al ) );
  c = mix( c, a, arena );
  // la barranca: capas de piedra, oscura y con verdín al pie
  vec3 p = mix( vec3( .085, .078, .07 ), vec3( .4, .355, .295 ), q.b * .55 + q.g * .45 ) * ( .9 + .13 * sin( vAlto * 3.6 + e * 9. + sin( vP.x * .09 + vP.y * .07 ) * 2.4 ) );
  p *= mix( vec3( .36, .4, .36 ), vec3( 1. ), smoothstep( .1, 1.3, an ) ); c = mix( c, p, roca );
}
`;
/** Le agrega la costa a un sombreador del suelo ya armado. `U.uMar`: a qué altura está el agua. */
export function conPlaya(sh) {
  sh.vertexShader = sh.vertexShader.replace('varying vec2 vP;', `varying vec2 vP; ${VERTICE}`).replace('vP = position.xz;', 'vP = position.xz; vAlto = position.y; vCae = 1. - normal.y;');
  sh.fragmentShader = sh.fragmentShader.replace('varying vec2 vP;', `varying vec2 vP; uniform float uMar; ${VERTICE}`).replace('  diffuseColor.rgb = c * ti.a;', PUNTO + '  diffuseColor.rgb = c * ti.a;');
}
/** ¿Crece algo acá? En la arena, en la barranca y en el agua, no. */
export const pelado = (mapa, x, z) => { const a = mapa.agua; return a.orilla(x, z) > -3 || a.fondo(x, z) < a.nivel + 1.55 || mapa.pendiente(x, z) > 0.8; };

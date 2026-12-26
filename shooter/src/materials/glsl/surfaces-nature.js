/** Superficies naturales de Magallanes: roca con líquenes y corteza de lenga. Misma interfaz que las demás (ver noise.js). */

export const ROCK = /* glsl */ `
void owSurface(vec2 uv, out vec3 alb, out float h, out float rough, out float metal, out float ao){
  const vec2 P = vec2(6.0);
  vec2 p = uv * P + uSeed * 7.3;
  float big  = owFbm01(owWarp(p * 0.5, P * 0.5, 0.8, 3), P * 0.5, 5, 0.55);
  float mid  = owFbm01(owWarp(p * 2.0, P * 2.0, 0.9, 3), P * 2.0, 5, 0.52);
  float fine = owFbm01(p * 14.0, P * 14.0, 4, 0.55);
  float cre  = owRidged(owWarp(p, P, 0.6, 3), P, 5, 0.52);

  // vetas inclinadas: la roca se partió por planos, no por ruido parejo
  vec2 q = vec2(p.x + p.y, p.y * 3.0 - p.x);
  float veta = owFbm01(vec2(q.x * 1.0, q.y * 2.0), vec2(P.x * 2.0, P.y * 4.0), 4, 0.5);

  h = 0.30 + big * 0.20 + mid * 0.20 + cre * 0.16 + (fine - 0.5) * 0.11 + (veta - 0.5) * 0.14;
  float grieta = owCracks(owWarp(p * 0.5, P * 0.5, 0.35, 3), P * 0.5, 0.95, 0.030, 0.5);
  float grietita = owCracks(owWarp(p * 1.5, P * 1.5, 0.3, 3), P * 1.5, 0.95, 0.035, 0.35);
  h -= grieta * 0.22 + grietita * 0.08;
  ao = 1.0 - grieta * 0.55 - grietita * 0.25 - smoothstep(0.45, 0.1, mid) * 0.25;

  vec3 c = mix(owSRGB(vec3(0.34, 0.335, 0.335)), owSRGB(vec3(0.53, 0.515, 0.49)), smoothstep(0.25, 0.8, mid * 0.6 + big * 0.4));
  c = mix(c, owSRGB(vec3(0.42, 0.37, 0.31)), smoothstep(0.55, 0.85, big) * 0.45);
  c *= 0.80 + 0.42 * veta;
  c *= 0.86 + 0.28 * fine;
  // cristales de cuarzo y mica
  vec4 g = owWorley(p * 24.0, P * 24.0, 1.0);
  float grano = smoothstep(0.42, 0.1, g.x);
  c = mix(c, mix(owSRGB(vec3(0.20)), owSRGB(vec3(0.72, 0.70, 0.67)), step(0.62, g.z)), grano * step(0.70, g.w) * 0.55);
  c *= 1.0 - grieta * 0.55 - grietita * 0.3;
  rough = 0.86 - grano * 0.12 + (fine - 0.5) * 0.12;
  metal = 0.0;

  // liquen: costras claras de borde festoneado y alguna naranja
  vec2 lw = owWarp(p * 2.0, P * 2.0, 0.35, 4);
  vec4 l = owWorley(lw, P * 2.0, 0.95);
  float zona = smoothstep(0.46, 0.62, owFbm01(p * 0.5 + 3.0, P * 0.5, 3, 0.5));
  float costra = smoothstep(0.36, 0.30, l.x + (fine - 0.5) * 0.22) * step(0.52, l.z) * zona;
  vec3 lc = mix(owSRGB(vec3(0.60, 0.62, 0.52)), owSRGB(vec3(0.68, 0.45, 0.16)), step(0.86, l.w));
  c = mix(c, lc * (0.75 + 0.5 * fine), costra * 0.72);
  h += costra * 0.018;
  alb = owSat3(c * 1.7);
  h = owSat(h);
}
`;

export const BARK = /* glsl */ `
void owSurface(vec2 uv, out vec3 alb, out float h, out float rough, out float metal, out float ao){
  // placas alargadas en vertical, separadas por surcos
  vec2 P = vec2(12.0, 3.0);
  vec2 p = uv * P + uSeed * 3.1;
  vec2 w = p + vec2(owFbm(uv * vec2(4.0, 6.0), vec2(4.0, 6.0), 4, 0.5), 0.0) * 0.9;
  float surco = owVoronoiEdge(w, P, 0.9);
  float placa = smoothstep(0.02, 0.24, surco);
  float fibra = owFbm01(uv * vec2(64.0, 8.0), vec2(64.0, 8.0), 4, 0.5);
  float grano = owFbm01(uv * vec2(48.0, 40.0), vec2(48.0, 40.0), 4, 0.5);
  vec4 id = owWorley(w, P, 0.9);
  h = 0.18 + placa * 0.52 + (fibra - 0.5) * 0.24 + (grano - 0.5) * 0.10 + (id.z - 0.5) * 0.12 * placa;
  vec3 c = mix(owSRGB(vec3(0.27, 0.235, 0.20)), mix(owSRGB(vec3(0.52, 0.475, 0.42)), owSRGB(vec3(0.66, 0.62, 0.57)), id.z), placa);
  c *= 0.72 + 0.5 * fibra;
  // manchas de liquen gris verdoso
  float liq = smoothstep(0.55, 0.68, owFbm01(owWarp(uv * 5.0, vec2(5.0), 0.6, 3), vec2(5.0), 4, 0.55)) * placa;
  c = mix(c, owSRGB(vec3(0.62, 0.65, 0.55)) * (0.75 + 0.5 * grano), liq * 0.65);
  alb = owSat3(c);
  rough = 0.90 - liq * 0.05;
  metal = 0.0;
  ao = 0.45 + 0.55 * placa;
  h = owSat(h);
}
`;

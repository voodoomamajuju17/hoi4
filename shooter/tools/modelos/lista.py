# Se lee desde convertir.py. nombre en el juego -> pieza del mod.
SOLDADOS = {
    'EFE_asalto': ('EFE_infanteria', 'a_', {}),
    'EFE_apoyo': ('EFE_infanteria', 'b_', {}),
    'EFE_antitanque': ('EFE_marina', 'b_', {}),
    'EFE_tirador': ('EFE_montana', 'a_', {}),
}
# casco: huesos con los que se mide el largo (en metros); piezas: qué hueso mueve cada cosa en el shooter
VEHICULOS = {
    'EFE_tanque': ('EFE_tanque_medio', dict(casco=['hull'], largo=6.6, lod=((12000, 4500), (.02, .06)))),
    'EFE_explorador': ('EFE_motorizada', dict(casco=['hull'], largo=4.9, lod=((9000, 3500), (.02, .06)))),
    'EFE_nave': ('EFE_caza', dict(casco=['hull'], largo=7.6, vuela=True, lod=((4000, 3000), (.015, .02)))),
    'ASC_tanque': ('ASC_tanque_medio', dict(casco=['chassis'], largo=6.1, lod=((10000, 4000), (.02, .06)))),
    'ASC_explorador': ('ASC_centinela', dict(casco=['hull'], largo=4.6, lod=((9000, 4000), (.02, .06)))),
    'ASC_nave': ('ASC_apoyo_cercano', dict(casco=['hull'], largo=6.6, vuela=True, lod=((6000, 2500), (.015, .05)))),
}
ART = dict(hips=(None, 0, .98, 0), chest=('hips', 0, 1.1, 0), head=('chest', 0, 1.54, 0),
           uaR=('chest', .2, 1.43, 0), laR=('uaR', .2, 1.14, 0), uaL=('chest', -.2, 1.43, 0), laL=('uaL', -.2, 1.14, 0),
           thR=('hips', .1, .94, 0), shR=('thR', .1, .52, 0), thL=('hips', -.1, .94, 0), shL=('thL', -.1, .52, 0),
           gun=('chest', .1, 1.34, -.2), ftR=('shR', .1, .1, 0), ftL=('shL', -.1, .1, 0))
OBRAS = {'ASC_' + c: ('ASC_automata', c, ART, dict(desde=1, lod=((8800, 3200, 950), (.006, .03, .08)))) for c in ('asalto', 'antitanque', 'apoyo', 'tirador')}
TEXTURAS['ASC_automata'] = dict(em_en_orm=True)
for _n in ('EFE_infanteria', 'EFE_marina', 'EFE_montana'): TEXTURAS[_n] = dict(vetas=9)
for _n in ('EFE_tanque_medio', 'EFE_motorizada', 'EFE_caza'): TEXTURAS[_n] = dict(vetas=9)
ARMAS = {'EFE_armas': ('EFE_armas', {}), 'ASC_armas': ('ASC_armas', {})}
for _n in ARMAS: TEXTURAS[_n] = dict(em_en_orm=True, lado=2048, q=82)

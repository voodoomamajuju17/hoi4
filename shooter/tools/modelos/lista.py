# Se lee desde convertir.py. nombre en el juego -> pieza del mod.
SOLDADOS = {}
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
           gun=('chest', .1, 1.34, -.2), ftR=('shR', .1, .1, 0), ftL=('shL', -.1, .1, 0), carg=('gun', .1, 1.34, -.2))
# los de la EFE son los mismos huesos más los cuatro faldones del capote
ART_EFE = dict(ART, faR=('hips', .1, 1.02, -.085), faL=('hips', -.1, 1.02, -.085), fpR=('hips', .085, 1.02, .1), fpL=('hips', -.085, 1.02, .1))
OBRAS = {'ASC_' + c: ('ASC_automata', c, dict(ART, tira=('chest', 0, 1.46, .18)), dict(desde=1, lod=((14000, 4000, 1000), (.004, .025, .08)))) for c in ('asalto', 'antitanque', 'apoyo', 'tirador')}
OBRAS.update({'EFE_' + c: ('EFE_infantes', c, ART_EFE, dict(desde=1, lod=((16000, 4600, 1300), (.004, .025, .08)))) for c in ('asalto', 'antitanque', 'apoyo', 'tirador')})
TEXTURAS['ASC_automata'] = TEXTURAS['EFE_infantes'] = dict(em_en_orm=True, lado=2048, q=80, lado_m=1024, q_n=80)
for _n in ('EFE_tanque_medio', 'EFE_motorizada', 'EFE_caza'): TEXTURAS[_n] = dict(vetas=9)
ARMAS = {'EFE_armas': ('EFE_armas', {}), 'ASC_armas': ('ASC_armas', {})}
for _n in ARMAS: TEXTURAS[_n] = dict(em_en_orm=True, lado=2048, q=82)

# Se lee desde convertir.py. nombre en el juego -> pieza del mod.
SOLDADOS = {}
# casco: huesos con los que se mide el largo (en metros); piezas: qué hueso mueve cada cosa en el shooter
VEHICULOS = {
    'EFE_tanque': ('EFE_tanque_medio', dict(casco=['hull'], largo=6.6, lod=((12000, 4500), (.02, .06)))),
    'EFE_explorador': ('EFE_motorizada', dict(casco=['hull'], largo=4.9, lod=((9000, 3500), (.02, .06)))),
    'EFE_nave': ('EFE_caza', dict(casco=['hull'], largo=7.6, vuela=True, lod=((4000, 3000), (.015, .02)))),
    'ASC_tanque': ('ASC_tanque_medio', dict(casco=['chassis'], largo=6.1, lod=((10000, 4000), (.02, .06)))),
    'ASC_explorador': ('ASC_centinela', dict(casco=['hull'], largo=4.6, lod=((9000, 4000), (.02, .06)))),
    'EFE_avion': ('EFE_apoyo_cercano', dict(casco=['hull'], largo=8.8, vuela=True, lod=((8000, 3000), (.015, .03)))),
    'ASC_avion': ('ASC_caza', dict(casco=['hull'], largo=10.4, vuela=True, lod=((6000, 2600), (.015, .03)))),
    'NRE_tanque': ('NRE_tanque_medio', dict(casco=['hull'], largo=6.6, lod=((12000, 4500), (.02, .06)))),
    'NRE_explorador': ('NRE_motorizada', dict(casco=['hull'], largo=4.9, lod=((9000, 3500), (.02, .06)))),
    'NRE_nave': ('NRE_apoyo_cercano', dict(casco=['hull'], largo=7.6, vuela=True, lod=((8000, 3000), (.015, .03)))),
    'NRE_avion': ('NRE_caza', dict(casco=['hull'], largo=9.6, vuela=True, lod=((7000, 2800), (.015, .03)))),
    'FCU_tanque': ('FCU_tanque_medio', dict(casco=['chassis'], largo=6.6, lod=((11000, 4200), (.02, .06)))),
    'FCU_explorador': ('FCU_motorizada', dict(casco=['chassis'], largo=5.1, lod=((9000, 3500), (.02, .06)))),
    'FCU_nave': ('FCU_apoyo_cercano', dict(casco=['hull'], largo=7.8, vuela=True, lod=((5000, 2400), (.015, .03)))),
    'FCU_avion': ('FCU_caza', dict(casco=['airframe'], largo=10., vuela=True, lod=((6000, 2600), (.015, .03)))),
    'ZJP_tanque': ('ZJP_tanque_medio', dict(casco=['chassis'], largo=6.4, lod=((13000, 4800), (.02, .06)))),
    'ZJP_explorador': ('ZJP_blindado_ligero', dict(casco=['chassis'], largo=4.9, lod=((10000, 3800), (.02, .06)))),
    'ZJP_nave': ('ZJP_apoyo_cercano', dict(casco=['hull'], largo=7.6, vuela=True, lod=((6000, 2600), (.015, .03)))),
    'ZJP_avion': ('ZJP_caza', dict(casco=['airframe'], largo=10.4, vuela=True, lod=((7000, 2800), (.015, .03)))),
    'NAS_tanque': ('NAS_mecanizada', dict(casco=['Chasis'], recto=True, largo=6.4, lod=((12000, 4500), (.02, .06)))),
    'NAS_explorador': ('NAS_motorizada', dict(casco=['Chasis'], recto=True, largo=5., lod=((9000, 3500), (.02, .06)))),
    'NAS_nave': ('NAS_apoyo_cercano', dict(casco=['hull'], largo=7.8, vuela=True, lod=((5000, 2400), (.015, .03)))),
    'NAS_avion': ('NAS_caza', dict(casco=['hull'], largo=10., vuela=True, lod=((4800, 2400), (.015, .03)))),
    'SHD_tanque': ('SHD_tanque_medio', dict(casco=['hull'], largo=6.6, lod=((11000, 4500), (.02, .06)))),
    'SHD_explorador': ('SHD_tanque_ligero', dict(casco=['Chasis'], largo=4.9, lod=((9000, 3500), (.02, .06)))),
    'SHD_nave': ('SHD_apoyo_cercano', dict(casco=['hull'], largo=8., vuela=True, lod=((5000, 2400), (.015, .03)))),
    'SHD_avion': ('SHD_caza', dict(casco=['hull'], largo=10., vuela=True, lod=((4600, 2400), (.015, .03)))),
    'HSN_tanque': ('HSN_mecanizada', dict(casco=['Chasis'], largo=6.5, lod=((13000, 4800), (.02, .06)))),
    'HSN_explorador': ('HSN_motorizada', dict(casco=['Chasis'], largo=5.1, lod=((10000, 3800), (.02, .06)))),
    'HSN_nave': ('HSN_apoyo_cercano', dict(casco=['Chasis'], largo=7.8, vuela=True, lod=((9000, 3000), (.015, .03)))),
    'HSN_avion': ('HSN_caza', dict(casco=['airframe'], largo=10., vuela=True, lod=((6000, 2600), (.015, .03)))),
    'APF_tanque': ('APF_tanque_medio', dict(casco=['Hull'], largo=6.6, lod=((11000, 4500), (.02, .06)))),
    'APF_explorador': ('APF_motorizada', dict(casco=['Carriage'], largo=5.7, lod=((9000, 3500), (.02, .06)))),
    'APF_nave': ('APF_caza', dict(casco=['Fuselage'], largo=7.8, vuela=True, lod=((5000, 2400), (.015, .03)))),
    'APF_avion': ('APF_apoyo_cercano', dict(casco=['hull'], largo=10.4, vuela=True, lod=((9000, 3000), (.015, .03)))),
    'ZAL_tanque': ('ZAL_tanque_ligero', dict(casco=['body'], largo=6.5, lod=((12000, 4600), (.02, .06)))),
    'ZAL_explorador': ('ZAL_blindado_ligero', dict(casco=['body'], largo=5., lod=((9000, 3500), (.02, .06)))),
    'ZAL_nave': ('ZAL_caza', dict(casco=['airframe'], largo=7.8, vuela=True, lod=((6000, 2600), (.015, .03)))),
    'ZAL_avion': ('ZAL_apoyo_cercano', dict(casco=['body'], largo=9.2, vuela=True, lod=((8000, 3000), (.015, .03)))),
    # los pueblos sin gobierno. `solo`: de los grupos de tres, uno; los aviones de los que no tienen propios son los comunes del mod, pintados en el juego
    'ZWE_tanque': ('ZWE_tanque_medio', dict(casco=['hull'], largo=6.5, lod=((12000, 4600), (.02, .06)))),
    'ZWE_explorador': ('ZWE_motorizada', dict(casco=['hull'], largo=5.9, lod=((10000, 3800), (.02, .06)))),
    'ZWE_nave': ('ZWE_apoyo_cercano', dict(casco=['hull'], largo=7.8, vuela=True, lod=((7000, 2800), (.015, .03)))),
    'ZWE_avion': ('ZWE_caza', dict(casco=['hull'], largo=9.8, vuela=True, lod=((5000, 2400), (.015, .03)))),
    'ZWI_tanque': ('ZWI_tanque_medio', dict(casco=['hull'], largo=6.4, lod=((12000, 4600), (.02, .06)))),
    'ZWI_explorador': ('ZWI_motorizada', dict(casco=['tuk_C'], largo=4.2, solo=('tuk_C', 'arma_C', 'muzzle_C', 'del_C', 'tra_C'), lod=((6000, 2400), (.02, .06)))),
    'ZWI_nave': ('ZWI_apoyo_cercano', dict(casco=['hull'], largo=8., vuela=True, lod=((6000, 2600), (.015, .03)))),
    'ZWI_avion': ('ZWI_caza', dict(casco=['hull'], largo=9.8, vuela=True, lod=((4600, 2400), (.015, .03)))),
    'ZWM_tanque': ('ZWM_tanque_medio', dict(casco=['hull'], largo=6.4, lod=((12000, 4600), (.02, .06)))),
    'ZWM_explorador': ('ZWM_motorizada', dict(casco=['hull'], largo=5.3, lod=((10000, 3800), (.02, .06)))),
    'ZWB_tanque': ('ZWB_tanque_medio', dict(casco=['hull'], largo=6.5, lod=((12000, 4600), (.02, .06)))),
    'ZWB_explorador': ('ZWB_movil', dict(casco=['auto_A'], largo=4., solo=('auto_A', 'arma_A', 'muzzle_A', 'latigo_A', 'rueda_Ad', 'rueda_At'), lod=((6500, 2600), (.02, .06)))),
    'ZAN_tanque': ('ANARQUIA_tanque_chatarra', dict(casco=['tank_hull'], largo=6., lod=((12000, 4600), (.02, .06)))),
    'ZAN_explorador': ('ANARQUIA_technical', dict(casco=['truck_hull'], largo=5., clips=('move', 'idle'), lod=((10000, 3800), (.02, .06)))),
    'COM_nave': ('COMUN_apoyo_cercano', dict(casco=['body'], largo=8., vuela=True, apoyo=1.04, lod=((7000, 2800), (.015, .03)))),
    'COM_avion': ('COMUN_caza', dict(casco=['body'], largo=9.8, vuela=True, apoyo=.76, lod=((7000, 2800), (.015, .03)))),
    # las bestias: la unidad única de cada facción. La de Albión es infantería (zal_obreros.py, clase martillo)
    'EFE_bestia': ('EFE_gliptodonte', dict(casco=['hull'], largo=8.8, lod=((20000, 6500), (.01, .04)))),
    'ASC_bestia': ('ASC_centinela_3', dict(casco=['body'], largo=4.9, clips=('move', 'idle'), lod=((14000, 5000), (.015, .05)))),
    'FCU_bestia': ('FCU_ala_de_obsidiana', dict(casco=['fuselage'], largo=30., vuela=True, clips=(), lod=((7000, 2600), (.01, .03)))),
    'HSN_bestia': ('HSN_leviatan', dict(casco=['body'], largo=92., vuela=True, lod=((14000, 5000), (.004, .012)))),
    'NAS_bestia': ('NAS_hijos_del_condor', dict(casco=['hull'], largo=15.5, vuela=True, clips=('idle',), lod=((9000, 3200), (.01, .03)))),
    'SHD_bestia': ('SHD_dragon_del_canal', dict(casco=['Chasis'], largo=16.5, clips=('idle',), lod=((12000, 4500), (.01, .03)))),
    'APF_bestia': ('APF_kiboko', dict(casco=['Body'], largo=8., lod=((9000, 3500), (.02, .06)))),
    'NRE_bestia': ('NRE_onagro', dict(casco=['hull'], largo=8.7, lod=((16000, 5500), (.01, .04)))),
    'ZJP_bestia': ('ZJP_mecha_3', dict(casco=['chest'], largo=2.95, clips=('move', 'idle', 'attack'), lod=((14000, 5000), (.01, .035)))),
    # la fortaleza 'Dialéctica' por afuera: el nivel de adentro va en la misma escala (casco de 118 m). Las otras nueve, a una medida que lo envuelve
    'ASC_fortaleza': ('ASC_fortaleza', dict(casco=['hull'], largo=118, lod=((36000, 9000), (.01, .03)))),
    **{f'{t}_fortaleza': (f'{t}_fortaleza', dict(casco=['hull'], largo=n, lod=((26000, 7000), (.01, .03)))) for t, n in
       dict(EFE=126, FCU=130, HSN=126, NAS=122, SHD=124, APF=112, NRE=134, ZAL=118, ZJP=126).items()},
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
OBRAS.update({'NRE_' + c: ('NRE_legionarios', c, ART_EFE, dict(desde=1, lod=((16000, 4600, 1300), (.004, .025, .08)))) for c in ('asalto', 'antitanque', 'apoyo', 'tirador')})
# los cordones de las láminas son miles de piezas sueltas: de media distancia para allá se sacan (chico: metros de cada pieza)
LIBRES = (('ZWE', 'ZWE_atamanes'), ('ZWI', 'ZWI_raj'), ('ZWM', 'ZWM_neyed'), ('ZWB', 'ZWB_amazonia'), ('ZAN', 'ZAN_sinley'))      # los pueblos sin gobierno
OBRAS.update({f + '_' + c: (d, c, a, dict(desde=1, lod=((22000 if f in ('NAS', 'SHD', 'HSN', 'APF', 'ZAL', 'ZWE', 'ZWI', 'ZWM', 'ZWB', 'ZAN') else 16000, 4600, 1300), e), chico=q)) for f, d, a, e, q in (('FCU', 'FCU_contratistas', ART, (.004, .025, .08), None), ('ZJP', 'ZJP_samurais', ART_EFE, (.006, .035, .1), (.0, .05, .11)), ('NAS', 'NAS_yanakuna', ART_EFE, (.003, .03, .1), (.0, .04, .1)), ('SHD', 'SHD_caudales', ART, (.003, .03, .09), (.0, .03, .08)),
             ('HSN', 'HSN_marineros', ART, (.003, .03, .09), (.0, .03, .08)), ('APF', 'APF_federados', ART, (.003, .03, .1), (.0, .04, .1)), ('ZAL', 'ZAL_obreros', ART_EFE, (.003, .03, .1), (.0, .04, .1)),
             *((f, d, ART_EFE, (.003, .03, .1), (.0, .04, .1)) for f, d in LIBRES)) for c in ('asalto', 'antitanque', 'apoyo', 'tirador')})
for _f, _d in LIBRES: TEXTURAS[_d] = dict(em_en_orm=True, lado=2048, q=80, lado_m=1024, q_n=80)
TEXTURAS['FCU_contratistas'] = TEXTURAS['ZJP_samurais'] = TEXTURAS['NAS_yanakuna'] = TEXTURAS['SHD_caudales'] = TEXTURAS['HSN_marineros'] = TEXTURAS['APF_federados'] = TEXTURAS['ZAL_obreros'] = TEXTURAS['NRE_legionarios'] = TEXTURAS['ASC_automata'] = TEXTURAS['EFE_infantes'] = dict(em_en_orm=True, lado=2048, q=80, lado_m=1024, q_n=80)
for _n, _s in dict(FCU_tanque_medio=.62, FCU_motorizada=.62, FCU_apoyo_cercano=.7, FCU_caza=.66, ZJP_tanque_medio=.78, ZJP_blindado_ligero=.78, ZJP_apoyo_cercano=.85, ZJP_caza=.85).items(): TEXTURAS[_n] = dict(sat=_s)
for _n in ('EFE_tanque_medio', 'EFE_motorizada', 'EFE_caza', 'EFE_apoyo_cercano'): TEXTURAS[_n] = dict(vetas=9)
# armas fijas (fijas.py): la torre gira sobre el origen; caño y culata comparten el muñón, a la altura y avance de cada una
ART_FIJAS = {b: {p: dict(base=(None, 0, 0, 0), torre=('base', 0, 0, 0), canon=('torre', 0, z, -y), culata=('canon', 0, z, -y)) for p, (z, y) in e.items()} for b, e in
             dict(EFE=dict(mg=(1.18, .06), obus=(1.3, .12), aa=(1.42, 0.)), ASC=dict(mg=(1.2, .06), obus=(1.42, .05), aa=(1.5, 0.)), NRE=dict(mg=(1.18, .06), obus=(1.34, .1), aa=(1.44, 0.)),
                  FCU=dict(mg=(1.2, .05), obus=(1.36, .1), aa=(1.46, 0.)), ZJP=dict(mg=(1.16, .06), obus=(1.32, .1), aa=(1.44, 0.)),
                  NAS=dict(mg=(1.18, .06), obus=(1.34, .1), aa=(1.46, 0.)), SHD=dict(mg=(1.18, .06), obus=(1.36, .1), aa=(1.46, 0.)),
                  HSN=dict(mg=(1.18, .06), obus=(1.36, .1), aa=(1.46, 0.)), APF=dict(mg=(1.18, .06), obus=(1.34, .1), aa=(1.46, 0.)), ZAL=dict(mg=(1.18, .06), obus=(1.34, .1), aa=(1.46, 0.)), GEN=dict(mg=(1.18, .06), obus=(1.32, .1), aa=(1.44, 0.))).items()}
# la Brigada del Martillo es la bestia de Albión: un soldado más, con su propio horneado
OBRAS['ZAL_bestia'] = ('ZAL_martillo', 'martillo', ART_EFE, dict(desde=1, lod=((18000, 5000, 1500), (.003, .03, .1)), chico=(.0, .04, .1))); TEXTURAS['ZAL_martillo'] = dict(TEXTURAS['ZAL_obreros'], lado=1024)
# los generales (generales.py): un oficial por facción, cada uno con su textura
for _f in ('EFE', 'NAS', 'FCU', 'APF', 'HSN', 'NRE', 'ZAL', 'ASC', 'SHD', 'ZJP'):
    OBRAS[_f + '_general'] = (_f + '_general', 'general', ART_EFE, dict(desde=1, lod=((22000, 6000, 1700), (.003, .028, .09)), chico=(.0, .035, .09))); TEXTURAS[_f + '_general'] = dict(TEXTURAS['EFE_infantes'], lado=1024)
OBRAS.update({f'{b}_{p}': (f'{b}_fijas', p, a, dict(desde=1, lod=((15000, 5200, 1700), (.004, .02, .06)))) for b in ART_FIJAS for p, a in ART_FIJAS[b].items()})
for _n in ('EFE_fijas', 'ASC_fijas', 'NRE_fijas', 'FCU_fijas', 'ZJP_fijas', 'NAS_fijas', 'SHD_fijas', 'HSN_fijas', 'APF_fijas', 'ZAL_fijas', 'GEN_fijas'): TEXTURAS[_n] = dict(em_en_orm=True, lado=2048, q=80, lado_m=1024, q_n=80)
ARMAS = {'EFE_armas': ('EFE_armas', {}), 'ASC_armas': ('ASC_armas', {}), 'NRE_armas': ('NRE_armas', {}), 'FCU_armas': ('FCU_armas', {}), 'ZJP_armas': ('ZJP_armas', {}), 'NAS_armas': ('NAS_armas', {}), 'SHD_armas': ('SHD_armas', {}), 'HSN_armas': ('HSN_armas', {}), 'APF_armas': ('APF_armas', {}), 'ZAL_armas': ('ZAL_armas', {}), 'GEN_armas': ('GEN_armas', {})}
for _n in ARMAS: TEXTURAS[_n] = dict(em_en_orm=True, lado=2048, q=82)
# arma especial y dron de cada facción (especial_<fac>.py): como las armas, un hueso por pieza, pero con niveles para verlos de lejos en el campo
for _f in ('EFE', 'ASC', 'NRE', 'FCU', 'NAS', 'SHD', 'HSN', 'APF', 'ZJP', 'ZAL', 'ZAN', 'ZWB', 'ZWE', 'ZWM', 'ZWI'):
    ARMAS[_f + '_especial'] = (_f + '_especial', dict(lod=((.36, .12), (.006, .03)))); TEXTURAS[_f + '_especial'] = dict(em_en_orm=True, lado=1536, q=82)

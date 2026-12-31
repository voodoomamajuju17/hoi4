"""Materiales propios de los fusiles avanzados y las ametralladoras, aparte porque los usan las armas en la mano y las de los soldados."""

ALETA = {"aleta": dict(c=(38, 40, 43), r=.5, me=.6, g=.3, s=.5, ba=0.),
         "laton": dict(c=(176, 134, 62), r=.34, me=.9, g=.3, s=.5, ba=0.), "bronce": dict(c=(150, 96, 52), r=.4, me=.85, g=.3, s=.5, ba=0.)}     # lo que asoma por las ventanas de la camisa: poca textura
EFE = {
    "aleta": ALETA["aleta"],
    "oliva": dict(c=(47, 64, 45), c2=(39, 55, 41), cm=.9, cu=.5, cb=.12, r=.5, me=.1, g=.2, s=.8, ba=0., fi=(96, 104, 82)),
    "oliva2": dict(c=(33, 44, 35), r=.56, me=.1, g=.2, s=.8, ba=0., fi=(82, 88, 72)),
    "bronce2": dict(c=(104, 86, 62), r=.4, me=.8, g=.2, s=.85, ba=0., fi=(156, 130, 92)),
    "ambar": dict(c=(206, 128, 46), r=.35, g=0., s=0., ba=0., em=.35),
    "grabado": dict(c=(158, 150, 122), r=.6, g=.2, s=.4, ba=0., pin=True),
}

ASC = {
    **ALETA,
    "cera": dict(c=(186, 181, 169), r=.46, me=0., g=.26, s=.85, ba=0., fi=(104, 102, 98)),
    "cera2": dict(c=(138, 135, 127), r=.5, me=0., g=.26, s=.85, ba=0., fi=(86, 84, 82)),
    "rojo": dict(c=(118, 20, 21), r=.44, me=.1, g=.3, s=.85, ba=0., fi=(150, 120, 112)),
    "gris": dict(c=(43, 45, 49), r=.5, me=.5, g=.45, s=.6, ba=0., fi=(112, 116, 120)),
    "grabado": dict(c=(52, 53, 56), r=.6, g=.2, s=.4, ba=0., pin=True),
    "luzroja": dict(c=(255, 58, 34), r=.25, g=0., s=0., ba=0., em=.7),
}


def sumar(M, F):
    """Agrega a los materiales de un módulo los propios del fusil, sin pisar los que ya tiene."""
    for k, d in {**ALETA, **F}.items(): M.setdefault(k, d)
    return M


# De acá para abajo los nombres propios llevan f_ para no chocar con los de cada infantería. Poco desgaste (g) y borde apagado (fi): en el juego el canto claro encandila.
NRE = {
    "f_marfil": dict(c=(190, 181, 160), c2=(178, 168, 146), cm=.8, cu=.5, cb=.2, r=.46, me=.02, g=.24, s=.85, ba=0., fi=(120, 106, 82)),
    "f_marfil2": dict(c=(146, 136, 116), r=.5, me=.02, g=.24, s=.85, ba=0., fi=(94, 82, 64)),
    "f_laca": dict(c=(96, 16, 24), c2=(80, 13, 21), cm=.8, cu=.5, cb=.2, r=.36, me=.08, g=.24, s=.85, ba=0., fi=(142, 88, 66)),
    "f_oro": dict(c=(132, 96, 50), r=.4, me=.8, g=.2, s=.9, ba=0., fi=(170, 136, 86)),
    "f_cuero": dict(c=(70, 38, 28), c2=(56, 30, 23), cm=1.2, cu=.5, cb=.15, r=.66, me=0., g=.3, s=.9, ba=0., fi=(112, 74, 52)),
    "f_brasa": dict(c=(255, 158, 58), r=.3, g=0., s=0., ba=0., em=.4),
    "grabado": dict(c=(92, 70, 42), r=.6, g=.2, s=.4, ba=0., pin=True),
}
FCU = {
    "f_azul": dict(c=(24, 35, 62), c2=(19, 28, 50), cm=.5, cu=.5, cb=.15, r=.32, me=.25, g=.22, s=.8, ba=0., fi=(84, 100, 136)),
    "f_azul2": dict(c=(15, 21, 35), r=.42, me=.25, g=.22, s=.8, ba=0., fi=(58, 70, 98)),
    "f_plata": dict(c=(168, 175, 184), r=.3, me=.7, g=.2, s=.85, ba=0., fi=(206, 212, 222)),
    "f_blanco": dict(c=(192, 198, 204), r=.38, me=.02, g=.24, s=.85, ba=0., fi=(110, 118, 132)),
    "f_cobre": dict(c=(122, 76, 54), r=.38, me=.85, g=.2, s=.7, ba=0., fi=(166, 120, 92)),
    "f_oro": dict(c=(168, 128, 60), r=.36, me=.8, g=.2, s=.8, ba=0., fi=(206, 172, 106)),
    "f_cian": dict(c=(70, 176, 212), r=.25, g=0., s=0., ba=0., em=.4),
    "grabado": dict(c=(170, 182, 200), r=.6, g=.2, s=.4, ba=0., pin=True),
}
ZJP = {
    "f_laca": dict(c=(21, 21, 26), c2=(16, 16, 20), cm=.6, cu=.5, cb=.15, r=.24, me=.12, g=.22, s=.85, ba=0., fi=(84, 74, 66)),
    "f_laca2": dict(c=(34, 36, 44), r=.4, me=.3, g=.24, s=.85, ba=0., fi=(82, 86, 98)),
    "f_rojo": dict(c=(104, 18, 24), c2=(88, 15, 21), cm=.5, cu=.5, cb=.2, r=.3, me=.08, g=.22, s=.85, ba=0., fi=(146, 78, 66)),
    "f_seda": dict(c=(112, 24, 30), c2=(94, 19, 26), cm=.3, cu=.5, cb=.2, r=.88, me=0., g=.2, s=.9, ba=0., fi=(150, 66, 62)),
    "f_raya": dict(c=(176, 168, 146), c2=(158, 148, 126), cm=1.6, cu=.5, cb=.2, r=.8, me=0., g=.2, s=.9, ba=0., fi=(120, 112, 94)),
    "f_oro": dict(c=(152, 114, 54), r=.34, me=.85, g=.2, s=.85, ba=0., fi=(196, 158, 92)),
    "f_ambar": dict(c=(148, 108, 34), r=.5, g=.25, s=.85, ba=0., fi=(112, 88, 44)),
    "f_parche": dict(c=(170, 158, 130), c2=(152, 140, 112), cm=.5, cu=.5, cb=.25, r=.7, me=0., g=.25, s=.95, ba=0., fi=(112, 100, 80)),
    "f_madera": dict(c=(84, 34, 24), c2=(62, 24, 18), cm=.3, cu=.5, cb=.08, r=.38, me=0., g=.24, s=.9, ba=0., fi=(128, 72, 52)),
    "grabado": dict(c=(152, 116, 58), r=.5, me=.5, g=.1, s=.4, ba=0., pin=True),
}
NAS = {
    "f_crema": dict(c=(184, 174, 150), c2=(170, 160, 136), cm=.7, cu=.5, cb=.2, r=.5, me=.02, g=.24, s=.9, ba=0., fi=(114, 104, 84)),
    "f_turq": dict(c=(26, 84, 86), c2=(22, 70, 74), cm=.5, cu=.5, cb=.15, r=.36, me=.12, g=.24, s=.9, ba=0., fi=(92, 124, 118)),
    "f_barro": dict(c=(104, 56, 40), c2=(86, 45, 33), cm=.35, cu=.5, cb=.1, r=.56, me=0., g=.26, s=.95, ba=0., fi=(152, 98, 70)),
    "f_oro": dict(c=(160, 120, 56), c2=(140, 103, 48), cm=.6, cu=.5, cb=.15, r=.33, me=.85, g=.2, s=.9, ba=0., fi=(202, 166, 100)),
    "f_solar": dict(c=(17, 28, 62), r=.14, me=.35, g=0., s=.2, ba=0.),
    "f_malla": dict(c=(96, 108, 134), r=.35, me=.5, g=0., s=.2, ba=0., pin=True),
    "f_gema": dict(c=(24, 112, 116), r=.12, me=.2, g=0., s=0., ba=0., em=.12),
    "f_sol": dict(c=(255, 196, 88), r=.3, g=0., s=0., ba=0., em=.45),
    "f_tejido": dict(c=(116, 34, 34), c2=(96, 28, 30), cm=.3, cu=.5, cb=.2, r=.92, me=0., g=.2, s=.9, ba=0., fi=(150, 84, 72)),
    "grabado": dict(c=(116, 86, 44), r=.6, me=.3, g=.1, s=.4, ba=0., pin=True),
}
SHD = {
    "f_gris": dict(c=(86, 98, 92), c2=(76, 88, 82), cm=.7, cu=.5, cb=.2, r=.5, me=.3, g=.3, s=.95, ba=.1, fi=(134, 142, 134)),
    "f_jade": dict(c=(38, 72, 62), c2=(32, 62, 54), cm=.6, cu=.5, cb=.15, r=.44, me=.15, g=.28, s=.9, ba=.05, fi=(98, 122, 110)),
    "f_acero": dict(c=(120, 126, 124), r=.36, me=.85, g=.25, s=.9, ba=0., fi=(164, 168, 164)),
    "f_laton": dict(c=(132, 106, 60), r=.4, me=.8, g=.2, s=.9, ba=0., fi=(174, 146, 96)),
    "f_agua": dict(c=(52, 150, 134), r=.12, me=0., g=0., s=0., ba=0., em=.22),
    "f_manga": dict(c=(28, 32, 32), r=.72, me=0., g=.2, s=.8, ba=0., fi=(58, 62, 60)),
    "grabado": dict(c=(176, 182, 168), r=.7, g=.2, s=.4, ba=0., pin=True),
}
HSN = {
    "f_mar": dict(c=(28, 58, 92), c2=(23, 50, 82), cm=.7, cu=.5, cb=.2, r=.42, me=.2, g=.32, s=.9, ba=.05, fi=(112, 130, 146)),
    "f_blanca": dict(c=(186, 190, 186), c2=(170, 175, 172), cm=.8, cu=.5, cb=.2, r=.42, me=.02, g=.3, s=.9, ba=.05, fi=(118, 112, 100)),
    "f_teca": dict(c=(118, 86, 54), c2=(92, 64, 38), cm=.22, cu=.5, cb=.06, r=.52, me=0., g=.26, s=.9, ba=0., fi=(156, 114, 76)),
    "f_cabo": dict(c=(164, 142, 104), c2=(138, 117, 82), cm=.3, cu=.5, cb=.2, r=.9, me=0., g=.2, s=.95, ba=0., fi=(110, 92, 64)),
    "f_laton": dict(c=(146, 110, 54), r=.36, me=.85, g=.22, s=.9, ba=.05, fi=(192, 156, 96)),
    "f_naranja": dict(c=(132, 58, 32), c2=(116, 50, 28), cm=.8, cu=.5, cb=.2, r=.42, me=.05, g=.3, s=.9, ba=.05, fi=(116, 84, 66)),
    "f_vidrio": dict(c=(120, 196, 206), r=.1, me=0., g=0., s=0., ba=0., em=.15),
    "grabado": dict(c=(196, 200, 196), r=.7, g=.2, s=.4, ba=0., pin=True),
}
APF = {
    "f_ebano": dict(c=(58, 34, 22), c2=(42, 24, 16), cm=.24, cu=.5, cb=.06, r=.42, me=0., g=.28, s=.9, ba=0., fi=(112, 72, 46)),
    "f_iroko": dict(c=(98, 50, 28), c2=(74, 37, 21), cm=.24, cu=.5, cb=.06, r=.46, me=0., g=.28, s=.9, ba=0., fi=(146, 92, 60)),
    "f_pavon": dict(c=(36, 37, 40), r=.4, me=.75, g=.3, s=.9, ba=0., fi=(104, 104, 104)),
    "f_bronce": dict(c=(132, 92, 48), r=.42, me=.8, g=.24, s=.9, ba=.05, fi=(176, 134, 84)),
    "f_cuero": dict(c=(104, 62, 36), c2=(86, 50, 29), cm=1.1, cu=.5, cb=.15, r=.7, me=0., g=.3, s=.95, ba=0., fi=(146, 100, 66)),
    "f_ocre": dict(c=(158, 108, 46), r=.7, me=0., g=.2, s=.9, ba=0., fi=(130, 88, 44)),
    "f_verde": dict(c=(36, 74, 50), r=.7, me=0., g=.2, s=.9, ba=0., fi=(74, 104, 78)),
    "f_rojo": dict(c=(118, 38, 30), r=.7, me=0., g=.2, s=.9, ba=0., fi=(104, 52, 40)),
    "f_solar": dict(c=(18, 24, 48), r=.14, me=.35, g=0., s=.2, ba=0.),
    "f_malla": dict(c=(100, 104, 120), r=.35, me=.5, g=0., s=.2, ba=0., pin=True),
    "grabado": dict(c=(176, 134, 74), r=.6, me=.3, g=.1, s=.4, ba=0., pin=True),
}
ZAL = {
    "f_nogal": dict(c=(76, 48, 31), c2=(54, 33, 22), cm=.2, cu=.5, cb=.06, r=.4, me=0., g=.26, s=.9, ba=0., fi=(142, 94, 58)),
    "f_hierro": dict(c=(48, 48, 50), c2=(42, 41, 42), cm=.8, cu=.5, cb=.2, r=.5, me=.8, g=.32, s=.95, ba=.08, fi=(118, 114, 108)),
    "f_chapa": dict(c=(72, 78, 70), c2=(62, 68, 60), cm=.8, cu=.5, cb=.2, r=.5, me=.45, g=.32, s=.95, ba=.08, fi=(132, 130, 118)),
    "f_laton": dict(c=(148, 112, 52), r=.32, me=.88, g=.22, s=.9, ba=.05, fi=(196, 160, 98)),
    "f_cobre": dict(c=(138, 78, 50), r=.36, me=.85, g=.22, s=.9, ba=.08, fi=(180, 124, 92)),
    "f_cuero": dict(c=(74, 42, 28), c2=(58, 32, 22), cm=1.1, cu=.5, cb=.15, r=.62, me=0., g=.3, s=.95, ba=0., fi=(118, 78, 54)),
    "f_cuerda": dict(c=(170, 150, 112), r=.9, me=0., g=.2, s=.9, ba=0., fi=(116, 98, 70)),
    "f_esfera": dict(c=(214, 206, 182), r=.3, me=0., g=0., s=.2, ba=0.),
    "grabado": dict(c=(206, 176, 112), r=.6, me=.3, g=.1, s=.4, ba=0., pin=True),
}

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

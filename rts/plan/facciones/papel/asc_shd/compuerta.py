# Papel: lo que cuesta abrir la compuerta segun de que ramal, a los 10:00 (24 obreros: 11 comida, 11 metal, 2 cavando), barro 45 s + 18 s de cavar 3 tramos con uno
arm,sec=33/60,27/60; t=45+18
for n,ob,arroz,rompe in (('la linea a un pueblo (aguanta 75 s)',0,0,0),('la del metal',11,0,1),('la del trigo, lejos del campo',11,0,1),('la del trigo, con el campo en el barro',11,150,1),('la del cuartel (si es el unico)',0,0,1)):
    print(n.ljust(42),'tramos 60, parados',round(ob*arm*t),', sin Armonia el resto',round((22-ob)*(arm-sec)*t*rompe),', arroz',arroz,'= total',round(60+ob*arm*t+(22-ob)*(arm-sec)*t*rompe+arroz))

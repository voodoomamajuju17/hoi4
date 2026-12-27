"""Reparto del mundo. (id, nombre, ciudad, lon, lat, terreno, gente, industria, combustible)"""
TERR = [
    (['EFE'], [('bue', 'Buenos Aires', 'Buenos Aires', -61, -34.5, 'estepa', 3, 4, 1), ('stg', 'Chile', 'Santiago', -71, -31, 'nieve', 1, 2, 1), ('pat', 'Patagonia', 'Bahía Blanca', -68.5, -43.5, 'estepa', 1, 1, 3)]),
    (['PTA'], [('mag', 'Magallanes', 'Punta Arenas', -71, -52.5, 'costa', 1, 1, 2)]),
    (['YYG'], [('gua', 'Tierra Guaraní', 'Asunción', -57, -20, 'selva', 2, 2, 0)]),
    (['NAS'], [('cus', 'Cusco', 'Cusco', -75, -10, 'nieve', 3, 4, 1), ('alt', 'Altiplano', 'La Paz', -66, -17, 'nieve', 2, 2, 2)]),
    (['ZNG'], [('bog', 'Nueva Granada', 'Bogotá', -74, 4.5, 'ciudad', 3, 2, 1)]),
    (['ZLL'], [('lla', 'Los Llanos', 'Caracas', -66, 7.5, 'selva', 1, 1, 4)]),
    (['FCU'], [('nyc', 'Costa Este', 'Nueva York', -79, 38, 'puerto', 3, 5, 1), ('tex', 'El Golfo', 'Houston', -97, 32.5, 'puerto', 2, 2, 3), ('oes', 'Costa Oeste', 'San Francisco', -115, 41, 'ciudad', 2, 3, 1)]),
    (['ZNR'], [('bor', 'Norte Boreal', 'Quebec', -95, 53, 'nieve', 1, 1, 2)]),
    (['ZSE'], [('mex', 'México', 'Ciudad de México', -101, 20, 'ciudad', 3, 1, 1)]),
    (['HSN'], [('sin', 'Singapur', 'Singapur', 102, 1.5, 'puerto', 2, 5, 1), ('ich', 'Indochina', 'Haiphong', 105, 15, 'selva', 3, 1, 0), ('jav', 'Borneo y Java', 'Yakarta', 117, -3, 'selva', 2, 2, 2), ('fil', 'Filipinas', 'Manila', 123, 12, 'selva', 2, 1, 0)]),
    (['ZAF'], [('ant', 'Las Antillas', 'La Habana', -76, 19, 'selva', 1, 1, 0)]),
    (['ZAS'], [('aus', 'Mar Austral', 'Sídney', 134, -25, 'desierto', 1, 2, 3)]),
    (['ZJP'], [('tok', 'Kanto', 'Tokio', 139.5, 36.5, 'ciudad', 4, 6, 1), ('kyu', 'Kansai y Kyushu', 'Osaka', 133, 34, 'puerto', 3, 4, 1), ('hok', 'Hokkaido', 'Sapporo', 143, 43.3, 'nieve', 2, 2, 3)]),
    (['SHD'], [('pek', 'Pekín', 'Pekín', 117, 41, 'ciudad', 3, 4, 1), ('can', 'Cantón', 'Cantón', 113, 26, 'puerto', 4, 3, 0), ('pon', 'Poniente', 'Lanzhou', 91, 36, 'estepa', 1, 1, 1)]),
    (['ZKR'], [('cor', 'Corea', 'Seúl', 127.5, 37, 'puerto', 1, 2, 0)]),
    (['ZST'], [('est', 'La Estepa', 'Astaná', 70, 47, 'estepa', 1, 1, 2), ('sib', 'Siberia', 'Irkutsk', 110, 62, 'nieve', 0, 1, 3)]),
    (['APF', 'ZET', 'ZKE', 'ZCO', 'ZAO', 'ZMZ', 'ZSA', 'ZMG'], [('lag', 'Golfo de Guinea', 'Lagos', 8, 9, 'puerto', 4, 4, 2), ('mgb', 'El Magreb', 'Argel', 4, 32, 'desierto', 1, 1, 2), ('nil', 'El Nilo', 'El Cairo', 30, 23, 'desierto', 3, 2, 0), ('cue', 'Cuerno de África', 'Adís Abeba', 41, 6, 'desierto', 2, 1, 0), ('con', 'El Congo', 'Kinsasa', 22, -5, 'selva', 2, 1, 1), ('cab', 'El Cabo', 'Johannesburgo', 27, -25, 'estepa', 1, 2, 1)]),
    (['NRE'], [('rom', 'Italia', 'Roma', 12, 43, 'ciudad', 3, 5, 1), ('gal', 'Galia', 'París', 2.5, 47, 'ciudad', 2, 2, 0), ('blc', 'Los Balcanes', 'Atenas', 20.5, 42, 'nieve', 1, 1, 1), ('ana', 'Anatolia', 'Estambul', 34, 39, 'nieve', 2, 1, 1)]),
    (['ZHI'], [('his', 'Hispania', 'Madrid', -4, 40, 'costa', 1, 1, 0)]),
    (['ZDA'], [('dac', 'Dacia', 'Bucarest', 24.5, 46, 'estepa', 1, 1, 2)]),
    (['ASC'], [('ber', 'Alemania', 'Berlín', 10.5, 51.3, 'ciudad', 4, 6, 1), ('esc', 'Escandinavia', 'Estocolmo', 15, 62, 'nieve', 1, 2, 2), ('gro', 'Groenlandia', 'Nuuk', -42, 72, 'nieve', 0, 1, 3)]),
    (['ZBC'], [('blt', 'El Báltico', 'Riga', 23, 54.5, 'puerto', 3, 2, 0)]),
    (['ZAL'], [('lon', 'Inglaterra', 'Londres', -1.2, 52.3, 'ciudad', 4, 6, 1), ('edi', 'Escocia', 'Edimburgo', -4, 57, 'nieve', 2, 3, 3), ('dub', 'Irlanda', 'Dublín', -7.8, 53.2, 'costa', 3, 2, 1)]),
    # tierras libres
    (['ZAN'], [('yuk', 'El Yukón', 'Anchorage', -130, 65, 'nieve', 1, 0, 3), ('lln', 'Las Llanuras', 'Chicago', -97, 43.5, 'estepa', 2, 2, 0), ('son', 'Sonora', 'Monterrey', -106, 27, 'desierto', 1, 1, 1), ('sah', 'El Sahel', 'Dakar', -7, 17, 'desierto', 2, 0, 1)]),
    (['ZWE'], [('kie', 'Ucrania', 'Kiev', 32, 49.5, 'estepa', 2, 1, 1), ('mos', 'Moscovia', 'Moscú', 40, 59, 'nieve', 2, 2, 1), ('vol', 'El Volga', 'Volgogrado', 48, 49, 'estepa', 1, 1, 3)]),
    (['ZWM'], [('ara', 'Arabia', 'Riad', 47, 22, 'desierto', 1, 0, 4), ('mes', 'Mesopotamia', 'Bagdad', 42, 33.5, 'desierto', 2, 1, 2), ('per', 'Persia', 'Teherán', 55, 33, 'desierto', 2, 1, 2)]),
    (['ZWI'], [('ind', 'El Indo', 'Karachi', 67, 30.5, 'desierto', 2, 1, 0), ('gan', 'El Ganges', 'Calcuta', 85, 25.5, 'selva', 4, 1, 0), ('dec', 'El Decán', 'Bombay', 77, 15.5, 'selva', 3, 2, 0)]),
    (['ZWB'], [('ama', 'Amazonia', 'Manaos', -62, -4, 'selva', 1, 0, 2), ('nor', 'El Nordeste', 'Recife', -42, -8, 'costa', 2, 1, 0), ('spa', 'San Pablo', 'San Pablo', -48.5, -20.5, 'ciudad', 3, 2, 0)]),
]
FACCION = {i: f for f, L in dict(
    EFE='bue stg pat mag gua', NAS='cus alt bog lla', FCU='nyc tex oes bor mex', HSN='sin ich jav fil ant aus', ZJP='tok kyu hok', SHD='pek can pon cor est sib',
    APF='lag mgb nil cue con cab', NRE='rom gal blc ana his dac', ASC='ber esc gro blt', ZAL='lon edi dub').items() for i in L.split()}
# pasos por mar
MAR = [tuple(x.split('-')) for x in (
    'mag-aus bue-cab nor-lag nor-sah ant-tex ant-nyc ant-lla ant-bog ant-mex nyc-lon his-ant bor-gro gro-edi gro-esc yuk-sib oes-tok '
    'lon-gal lon-ber edi-dub lon-dub edi-esc dub-his his-mgb rom-mgb ana-nil blc-nil cue-ara dec-ara dec-sin gan-sin sin-jav jav-fil jav-aus fil-can fil-kyu fil-ich '
    'cor-kyu tok-kyu tok-hok hok-sib esc-ber blc-ana cab-dec').split()]
NO_TIERRA = []
# más semillas para el mismo territorio, y pedazos sueltos que cambian de dueño (id, lon, lat)
EXTRA = {'yuk': [(-90, 68), (-75, 72), (-110, 70)]}
FORZAR = [('mex', -85, 13)]

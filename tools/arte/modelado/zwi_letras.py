"""Genera `zwi_letras.json`: palabras en devanagari pasadas a triángulos con la Noto Sans que trae Blender (licencia OFL). Se corre solo para agregar palabras.
Blender no acomoda el devanagari: dibuja las letras en el orden en que están escritas. La i breve (\\u093f) va delante de su consonante, y las ligaduras no salen (usar la virama a la vista)."""
import json
import os

import bpy

AQUI = os.path.dirname(os.path.abspath(__file__))
F=bpy.data.fonts.load(os.path.join(bpy.utils.resource_path('LOCAL'), 'datafiles/fonts/NotoSansDevanagari-Regular.woff2'))
W={"hathi":"हाथी","nag":"नाग","rajput":"राजपूत","sawar":"सवार","magar":"मगर","palki":"पालकी","rani":"रानी","jaipur":"जयपुर","raja":"राजा","rath":"रथ","baori":"बाव\u095cी","alang":"अलंग","chundan":"चुंडन","kachhua":"कछुआ","talwar":"तलवार","gidh":"\u093fग\u0926\u094dध","vimana":"\u093fवमान","4":"४","6":"६","8":"८","1":"१","2":"२","3":"३","7":"७","9":"९","0":"०","5":"५"}
out={}
for k,t in W.items():
    c=bpy.data.curves.new(k,'FONT'); c.body=t; c.font=F; c.resolution_u=2; c.fill_mode='FRONT'; c.offset=.012
    o=bpy.data.objects.new(k,c); bpy.context.collection.objects.link(o); bpy.context.view_layer.update()
    m=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); m.calc_loop_triangles()
    P=[(v.co.x,v.co.y) for v in m.vertices]; T=[tuple(t.vertices) for t in m.loop_triangles]
    x0,x1=min(p[0] for p in P),max(p[0] for p in P); y0,y1=min(p[1] for p in P),max(p[1] for p in P); h=y1-y0
    P=[(round((x-(x0+x1)/2)/h,3),round((y-(y0+y1)/2)/h,3)) for x,y in P]
    T=[t if (P[t[1]][0]-P[t[0]][0])*(P[t[2]][1]-P[t[0]][1])-(P[t[2]][0]-P[t[0]][0])*(P[t[1]][1]-P[t[0]][1])>0 else t[::-1] for t in T]
    out[k]={"p":P,"t":T}
    print(k,len(T),round((x1-x0)/h,2))
json.dump(out,open(os.path.join(AQUI,'zwi_letras.json'),'w'),separators=(',',':'))

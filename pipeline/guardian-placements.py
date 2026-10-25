"""Derive replacement bounds from read-only master component inventory.
Usage: python guardian-placements.py inventory.json output-module.js
Positions retain the source model; they are not surveyed measurements.
"""
import json,sys,math
j=json.load(open(sys.argv[1]));result=[]
def center(p):return [(a+b)/2 for a,b in zip(*p['bounds'])]
def renderer_bounds(p):
 a,b=p['bounds'];return [a[0],a[2],-b[1],b[0],b[2],-a[1]]
for source,site in [('PSP_WestGate','pashupatinath'),('SWY_Temples','swayambhu'),('SWY_Stairs','swayambhu')]:
 parts=j[source]['parts']
 for i,body in enumerate(parts[:-1]):
  a,b=body['bounds'];c=center(body);h=b[2]-a[2]
  eligible=(source=='PSP_WestGate' and len(body['ids'])==42 and abs(c[2]-.19)<.001) or (source=='SWY_Temples' and len(body['ids'])==42 and abs(h-.144)<.001) or (source=='SWY_Stairs' and len(body['ids'])==12 and abs(h-.12)<.001)
  if not eligible:continue
  head=parts[i+1];hc=center(head);dx,hz=hc[0]-c[0],-(hc[1]-c[1]);base=c[2]-(.07 if source=='PSP_WestGate' else .06 if source=='SWY_Temples' else .04)
  masks=[renderer_bounds(body),renderer_bounds(head)];bounds=[min(m[k] for m in masks) for k in range(3)]+[max(m[k] for m in masks) for k in range(3,6)];bounds[1]=base
  result.append({'id':source+'_'+str(i),'site':site,'source':source,'bounds':bounds,'masks':masks,'yaw':math.atan2(dx,hz)})
assert len(result)==22,len(result)
open(sys.argv[2],'w').write('// Derived from the existing master; artistic refinements, not surveyed dimensions.\nexport const guardianPlacements='+json.dumps(result,separators=(',',':'))+';\n')
rounded=[]
for source,site in [('SWY_Chaityas','swayambhu'),('SWY_Temples','swayambhu'),('PSP_Shrines','pashupatinath')]:
 for i,p in enumerate(j[source]['parts']):
  if len(p['ids'])!=12 or not p.get('triangular'):continue
  if source=='SWY_Temples' and p['material']!='PBR_Stone':continue
  rounded.append({'id':source+'_round_'+str(i),'site':site,'source':source,'bounds':renderer_bounds(p),'material':p['material']})
with open(sys.argv[2],'a') as f:f.write('export const roundedPlacements='+json.dumps(rounded,separators=(',',':'))+';\n')

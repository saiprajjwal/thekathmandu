"""Extract mapped architecture (including multipolygon courtyards) and public streets.
Usage: python build-district-details.py <osm-tile-folder> <output.json>
Geometry is OSM; facade dimensions/materials are reference-informed estimates.
"""
import json,sys,pathlib,xml.etree.ElementTree as E,math
nodes={};ways={};relations={}
for file in sorted(pathlib.Path(sys.argv[1]).glob('*.osm')):
 for e in E.parse(file).getroot():
  if e.tag=='node':nodes[e.get('id')]=e
  elif e.tag=='way':ways[e.get('id')]=e
  elif e.tag=='relation':relations[e.get('id')]=e

def tags(e):return {t.get('k'):t.get('v')for t in e.findall('tag')}
def geo(n):return [float(n.get('lat')),float(n.get('lon'))]
def points(id):return [geo(nodes[n.get('ref')])for n in ways[id].findall('nd')if n.get('ref')in nodes]
def feature(id):return {'osmId':id,'points':points(id),'tags':tags(ways[id])}
def relation(id):
 r=relations[id];return {'osmId':id,'tags':tags(r),'outer':[points(m.get('ref'))for m in r.findall('member')if m.get('role')=='outer'and m.get('ref')in ways],'holes':[points(m.get('ref'))for m in r.findall('member')if m.get('role')=='inner'and m.get('ref')in ways]}
centres=[(27.7048,85.3108),(27.70625,85.31175),(27.70875,85.31465),(27.7131,85.3171),(27.7046,85.322),(27.716,85.329)]
def nearby(ps,radius=.0018):return any(any(math.hypot(p[0]-la,(p[1]-lo)*.88)<radius for la,lo in centres)for p in ps)
roads=[];walks=[];crossings=[];stops=[];businesses=[]
for id,w in ways.items():
 t=tags(w);hw=t.get('highway');ps=points(id)
 if not hw or len(ps)<2 or not nearby(ps):continue
 if t.get('access')in ['no','private','official','permit']or t.get('area')=='yes':continue
 if hw in ['footway','pedestrian','living_street'] and t.get('bridge')!='yes'and t.get('layer','0')=='0'and t.get('tunnel')!='yes':walks.append(feature(id))
 elif hw in ['primary','secondary','tertiary','residential','unclassified','primary_link','secondary_link','tertiary_link'] and t.get('motor_vehicle')!='no':roads.append(feature(id))
for id,n in nodes.items():
 t=tags(n);p=geo(n)
 if not nearby([p]):continue
 if t.get('highway')=='crossing'and (t.get('crossing')in ['zebra','uncontrolled','traffic_signals','marked']or t.get('crossing:markings')=='zebra'):crossings.append({'osmId':id,'point':p,'tags':t})
 if t.get('highway')=='bus_stop':stops.append({'osmId':id,'point':p,'name':t.get('name:en')or t.get('name','Bus stop'),'shelter':t.get('shelter')=='yes'})
 if t.get('shop')or t.get('amenity')in ['restaurant','cafe','fast_food']:
  businesses.append({'osmId':id,'point':p,'name':t.get('name:en')or t.get('name',''),'kind':t.get('shop')or t.get('amenity'),'level':t.get('level'),'street':t.get('addr:street'),'source':'https://www.openstreetmap.org/node/'+id})
result={'schema':1,'date':'2026-10-25','attribution':'© OpenStreetMap contributors; ODbL 1.0','singha':relation('1574200'),'singhaGateway':feature('111965840'),'singhaGardens':[feature(id)for id in ['500866263','500872380']],'singhaApproaches':[feature('111965831'),feature('435136798')],'singhaWater':feature('911061091'),'singhaBoundary':feature('120432787'),'singhaEntrances':[{'point':geo(n),'osmId':id}for id,n in nodes.items()if tags(n).get('barrier')=='gate'and 27.693<float(n.get('lat'))<27.701 and 85.320<float(n.get('lon'))<85.329],'narayanhiti':feature('169444000'),'narayanhitiWings':[feature('169443994')],'narayanhitiBoundary':feature('24758025'),'narayanhitiGate':{'point':geo(nodes['1806053914']),'osmId':'1806053914'},'narayanhitiApproaches':[feature('112448193'),feature('112448195')],'commercialAnchors':[feature('239379146'),feature('135742439')],'roads':roads,'walks':walks,'crossings':crossings,'busStops':stops,'businesses':businesses,'accuracy':'Mapped footprints, courtyards and street alignments. Heights, facade ornament, road widths without width tags and street furniture dimensions are inferred; not a survey. Singha exterior references include September 2026 damage photographs.'}
pathlib.Path(sys.argv[2]).write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n');print({k:len(result[k])for k in ['roads','walks','crossings','busStops','businesses']})
# Reproducible, narrowly scoped replacement of generic proxies for mapped buildings.
# The renderer and streamed detail meshes use the same four original building volumes.
import array
out=pathlib.Path(sys.argv[2]);city=out.parent.parent/'assets'/'valley'
def world(p):return {'x':(p[1]-85.30617)*98560/12,'z':-((p[0]-27.70426)*110900/12+1.9)}
def inside(x,z,r):
 hit=False;j=len(r)-1
 for i,a in enumerate(r):
  b=r[j]
  if (a['z']>z)!=(b['z']>z)and x<(b['x']-a['x'])*(z-a['z'])/(b['z']-a['z'])+a['x']:hit=not hit
  j=i
 return hit
footprints=[]
for name,f in [('Singha Durbar mapped wings',result['singha']),('Singha Durbar western gateway',result['singhaGateway']),('Narayanhiti main palace',result['narayanhiti'])]+[('Narayanhiti east wing',f)for f in result['narayanhitiWings']]+[('Mapped commercial anchor '+f['osmId'],f)for f in result['commercialAnchors']]:
 outer=[world(p)for p in f.get('outer',[f.get('points')])[0]];holes=[[world(p)for p in r]for r in f.get('holes',[])];footprints.append({'name':name,'source':f['osmId'],'outer':outer,'holes':holes,'minX':min(p['x']for p in outer),'maxX':max(p['x']for p in outer),'minZ':min(p['z']for p in outer),'maxZ':max(p['z']for p in outer)})
meta=json.loads((city/'city-lod.json').read_text());values=array.array('h');values.frombytes((city/'city-lod.bin').read_bytes())
if sys.byteorder!='little':values.byteswap()
volumes=[]
for i in range(meta['count']):
 k=i*meta['stride'];x=values[k]/meta['scale']['pos'];z=values[k+1]/meta['scale']['pos']
 f=next((f for f in footprints if f['minX']<=x<=f['maxX']and f['minZ']<=z<=f['maxZ']and inside(x,z,f['outer'])and not any(inside(x,z,h)for h in f['holes'])),None)
 if f:volumes.append({'index':i,'x':x,'z':z,'width':values[k+2]/meta['scale']['size'],'depth':values[k+3]/meta['scale']['size'],'angle':values[k+4]/meta['scale']['angle'],'height':values[k+5]/meta['scale']['size'],'site':f['name']})
result['replacedBuildings']=volumes;result['replacementFootprints']=footprints
out.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
if len(sys.argv)>3:
 file=pathlib.Path(sys.argv[3]);exclusions=json.loads(file.read_text());exclusions['polygons']=footprints;file.write_text(json.dumps(exclusions,ensure_ascii=False,indent=2)+'\n')
print({'replacedBuildings':len(volumes)})

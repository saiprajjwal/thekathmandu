"""Build a minimal, attributable city directory from local OSM API map tiles.
No contacts, reviews, prices or live opening claims are imported.
Usage: python build-directory.py input-directory public/data/city-places.json
"""
import xml.etree.ElementTree as E,json,pathlib,sys,math,collections,datetime
folder=pathlib.Path(sys.argv[1]);elements={};nodes={};ways={};dates=[]
for f in sorted(folder.glob('*.osm')):
 root=E.parse(f).getroot();dates.append(f.stat().st_mtime)
 for e in root:
  if e.tag not in ['node','way','relation']:continue
  elements[e.tag+'/'+e.get('id')]=e
  if e.tag=='node':nodes[e.get('id')]=(float(e.get('lat')),float(e.get('lon')))
  if e.tag=='way':ways[e.get('id')]=e

def tags(e):return {x.get('k'):x.get('v')for x in e.findall('tag')}
def geometry(e):return [nodes[n.get('ref')]for n in e.findall('nd')if n.get('ref')in nodes]
def position(e):
 if e.tag=='node':return nodes[e.get('id')]
 pts=geometry(e) if e.tag=='way'else[]
 return tuple(sum(p[i]for p in pts)/len(pts)for i in [0,1])if pts else None
areas=[{'id':'new-road','name':'New Road','local':'नयाँ सडक','lat':27.7048,'lon':85.3108,'aliases':['Newroad'],'zone':'kathmandu-core'}, {'id':'mahabouddha','name':'Mahabouddha Market','local':'महाबौद्ध','lat':27.70625,'lon':85.31175,'aliases':['Mahabauddha','Maha Boudha','Mahabaudha'],'zone':'kathmandu-core'}, {'id':'jamal','name':'Jamal','local':'जमल','lat':27.70875,'lon':85.31465,'zone':'kathmandu-core'}, {'id':'kingsway','name':'Kingsway / Durbar Marg','local':'दरबारमार्ग','lat':27.7131,'lon':85.3171,'aliases':['Kings Way','Durbarmarg'],'zone':'thamel'}, {'id':'narayanhiti','name':'Narayanhiti Palace Museum','local':'नारायणहिटी दरबार संग्रहालय','lat':27.715,'lon':85.3195,'aliases':['Raj Durbar','Rajdarbar','Royal Palace'],'zone':'thamel'}, {'id':'singha-durbar','name':'Singha Durbar','local':'सिंहदरबार','lat':27.6979167,'lon':85.3239722,'aliases':['Singhadurbar','Singh Durbar'],'zone':'kathmandu-core'}, {'id':'putalisadak','name':'Putalisadak','local':'पुतलीसडक','lat':27.7046,'lon':85.322,'aliases':['Putali Sadak'],'zone':'kathmandu-core'}, {'id':'naxal','name':'Naxal','local':'नक्साल','lat':27.716,'lon':85.329,'aliases':['Naksal'],'zone':'thamel'}]
for a in areas:a.update(category='area',source='Project navigation point',status='Approximate neighbourhood centre',sources=['https://www.openstreetmap.org/'])
areas[4]['sources']=['https://ntb.gov.np/en/narayanhiti-palace-museum'];areas[5]['status']='Mapped courtyard footprint; reference-informed exterior, including documented 2026 weathering. Not surveyed.';areas[5]['sources']=['https://www.openstreetmap.org/relation/1574200','https://english.nepalviews.com/2026/09/06/singha-durbar-awaits-for-reconstruction-photos']
places=[];cinema_keys=[]
for key,e in elements.items():
 t=tags(e);name=t.get('name:en')or t.get('name');amenity=t.get('amenity');category='food'if amenity in ['restaurant','cafe','fast_food']else'cinema'if amenity in ['cinema','theatre']else'shop'if t.get('shop')not in [None,'vacant','no']else None
 if not category or not name:continue
 pos=position(e)
 if not pos:continue
 lat,lon=pos
 if not(27.60<lat<27.81 and 85.23<lon<85.49):continue
 area=min(areas,key=lambda a:(lat-a['lat'])**2+((lon-a['lon'])*.88)**2)
 # Merge duplicate QFX listings on the same site, retain all source IDs.
 if category=='cinema'and 'qfx'in name.lower():
  duplicate=next((p for p in places if p['category']=='cinema'and 'qfx'in p['name'].lower()and math.hypot(lat-p['lat'],lon-p['lon'])<.0007),None)
  if duplicate:
   duplicate['sources'].append('https://www.openstreetmap.org/'+key)
   if not duplicate.get('website'):duplicate['website']=t.get('website')or t.get('contact:website')
   continue
 website=t.get('website')or t.get('contact:website');website=website if website and website.startswith(('https://','http://'))else None
 places.append({'id':'osm-'+key.replace('/','-'),'name':name,'local':t.get('name:ne',''),'category':category,'kind':amenity or t.get('shop'),'lat':lat,'lon':lon,'area':area['id'],'cuisine':t.get('cuisine','').replace(';',', '),'website':website,'sources':['https://www.openstreetmap.org/'+key],'source':'OpenStreetMap','sourceUpdated':e.get('timestamp','')[:10],'status':'Mapped listing; operating status not checked'})
# Retain source names; include the mall's current primary source without renaming its cinema.
for p in places:
 if p['name']=='QFX Central':p['name']='QFX Civil Mall';p['aliases']=['QFX Central'];p['website']='https://www.qfxcinemas.com/';p['sources'].append('https://niff.org.np/wp-content/uploads/2026/03/NIFF-2026-Screening-Schedule.pdf');p['status']='Venue listed in NIFF 2026 programme; current shows and opening status not checked'
 if p['name']=='Civil Mall':p['website']='https://civilmall.com.np/';p['sources'].append('https://civilmall.com.np/')
# Inherit the actual mapped museum point rather than its navigation approximation.
for e in elements.values():
 t=tags(e)
 if e.tag=='node'and t.get('tourism')=='museum'and t.get('name')=='Narayanhiti Palace Museum':areas[4]['lat'],areas[4]['lon']=position(e);areas[4]['status']='Mapped main palace placement; reference-informed facade and proportions. Not surveyed.';areas[4]['sources'].append('https://www.openstreetmap.org/node/'+e.get('id'));break
bridge_ids=['112116410','112116412'];bridges=[]
for key in bridge_ids:
 e=ways.get(key)
 if e is not None:bridges.append({'osmId':key,'points':geometry(e),'tags':tags(e)})
if bridges:
 pts=[p for b in bridges for p in b['points']];areas.append({'id':'jamal-footbridge','name':'Jamal pedestrian footbridge','local':'जमल आकाशे पुल','category':'bridge','lat':sum(p[0]for p in pts)/len(pts),'lon':sum(p[1]for p in pts)/len(pts),'area':'jamal','zone':'kathmandu-core','source':'OpenStreetMap','status':'Mapped route; structural dimensions inferred','sources':['https://www.openstreetmap.org/way/'+k for k in bridge_ids]+['https://traffic.nepalpolice.gov.np/notices/38/']})
# Commercial road geometry for facade orientation, not invented shop positions.
roads=[]
for e in ways.values():
 t=tags(e);n=t.get('name:en')or t.get('name','');pts=geometry(e)
 if t.get('highway')and len(pts)>1 and any(k in n.lower()for k in ['new road','newroad','shukra','dharma bhakta','jamal','darbar marg','durbar marg','putali','naxal','naksal','mahaba','mahabou','kantipath','kanti path']):roads.append({'name':n,'osmId':e.get('id'),'points':pts})
landmark_shapes=[]
for key in ['169444000','169443994']:
 if key in ways:landmark_shapes.append({'osmId':key,'points':geometry(ways[key]),'tags':tags(ways[key])})
result={'schema':1,'snapshotDate':sys.argv[3] if len(sys.argv)>3 else datetime.datetime.now().date().isoformat(),'coverage':'Named businesses mapped in eight central Kathmandu map tiles. Not a complete inventory of the valley or a confirmation that a business is open.','attribution':'© OpenStreetMap contributors; ODbL 1.0','license':'https://www.openstreetmap.org/copyright','areas':areas,'places':sorted(places,key=lambda p:(p['category'],p['name'].casefold())),'commercialRoads':roads,'jamalBridge':bridges,'jamalStairs':[{'osmId':key,'points':geometry(ways[key]),'tags':tags(ways[key])}for key in ['112116409','112116413','112116414','112116415','1258596971','1258597009']if key in ways],'landmarkFootprints':landmark_shapes}
pathlib.Path(sys.argv[2]).write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n');print({'places':len(places),'categories':dict(collections.Counter(p['category']for p in places)),'roads':len(roads),'bridges':len(bridges)})

// Exterior illumination, not emissive paint: keep the existing gilt material.
export function createChanguNightLight(T,root,site){
 if(site!=='changunarayan')return null;
 root.updateMatrixWorld(true);const bounds=new T.Box3();
 root.traverse(m=>{if(m.isMesh&&[].concat(m.material).some(material=>/^PBR_GildedRoof/.test(material.name)))bounds.expandByObject(m);});
 if(bounds.isEmpty())return null;
 const light=new T.PointLight(0xffdfae,0,7,2),centre=bounds.getCenter(new T.Vector3());light.position.set(centre.x-1.2,bounds.max.y+.7,centre.z+1.8);light.visible=false;light.name='Changu exterior warm flood';root.add(light);return light;
}

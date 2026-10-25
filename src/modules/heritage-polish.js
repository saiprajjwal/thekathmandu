// Smooth curved surfaces across duplicated export vertices while retaining hard corners.
export function polishHeritage(root){
  let count=0;
  root.traverse(mesh=>{
    if(!mesh.isMesh||mesh.isSkinnedMesh||mesh.isInstancedMesh)return;
    const name=mesh.name+' '+[].concat(mesh.material).map(m=>m.name).join(' ');
    if(!/Lion|Nandi|Statue|Gajur|Linga|Vishnu|Buddha|Ganesh|Bhairav|Strut|Bronze|Sculpt|SWY_Stupa/i.test(name))return;
    const original=mesh.geometry,p=original.attributes.position,n=original.attributes.normal;
    if(!p||!n||p.count>160000)return;
    const geo=original.clone(),normal=geo.attributes.normal,buckets=new Map();
    for(let i=0;i<p.count;i++){
      const key=`${Math.round(p.getX(i)*1e5)},${Math.round(p.getY(i)*1e5)},${Math.round(p.getZ(i)*1e5)}`;
      if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(i);
    }
    for(const indices of buckets.values())for(const i of indices){
      let x=0,y=0,z=0;const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
      for(const j of indices)if(nx*n.getX(j)+ny*n.getY(j)+nz*n.getZ(j)>.52){x+=n.getX(j);y+=n.getY(j);z+=n.getZ(j);}
      const len=Math.hypot(x,y,z)||1;normal.setXYZ(i,x/len,y/len,z/len);
    }
    normal.needsUpdate=true;mesh.geometry=geo;
    mesh.material=[].concat(mesh.material).map(mat=>{const m=mat.clone();m.flatShading=false;return m;});
    if(!Array.isArray(mesh.material)||mesh.material.length===1)mesh.material=mesh.material[0];
    count++;
  });
  console.info('Curved heritage surfaces polished:',count);
}

import {geographicToRenderer} from './world-units.js';
import {planStorefronts} from './city-directory.js';
export function createStorefronts(T,data,city){
 const roads=data.commercialRoads.map(r=>({...r,points:r.points.map(p=>geographicToRenderer(...p))}));
 const plans=planStorefronts(city.H,roads),group=new T.Group();group.name='Mapped shopping street facade details';
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;const ctx=canvas.getContext('2d');
 const labels=[['कपडा','CLOTHING'],['मोबाइल','MOBILE'],['पुस्तक','BOOKS'],['चिया','TEA & SNACKS'],['गहना','JEWELLERY'],['जुत्ता','FOOTWEAR'],['इलेक्ट्रोनिक्स','ELECTRONICS'],['भोजन','LOCAL KITCHEN']];
 const colours=['#774436','#294e5a','#3d5b43','#754c2a','#6e4d24','#594355','#3a5467','#7e3d33'];
 for(let k=0;k<8;k++){const x=(k%4)*256,y=Math.floor(k/4)*256;ctx.fillStyle='#201d19';ctx.fillRect(x,y,256,256);ctx.fillStyle=colours[k];ctx.fillRect(x,y,256,65);ctx.fillStyle='#f6e9c9';ctx.textAlign='center';ctx.font='bold 25px sans-serif';ctx.fillText(labels[k][0],x+128,y+29);ctx.font='14px sans-serif';ctx.fillText(labels[k][1],x+128,y+53);for(let row=0;row<3;row++){ctx.fillStyle='#8c775a';ctx.fillRect(x+10,y+103+row*43,236,4);for(let col=0;col<7;col++){ctx.fillStyle=['#a99c77','#a85d42','#536e76','#c6ac67'][(col+row+k)%4];ctx.fillRect(x+17+col*33,y+77+row*43,20,24);}}ctx.fillStyle='#80664a';ctx.fillRect(x+8,y+215,240,34);ctx.fillStyle='#c2b498';ctx.fillRect(x+5,y+65,7,190);ctx.fillRect(x+244,y+65,7,190);}
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 const material=new T.MeshStandardMaterial({map:texture,emissiveMap:texture,emissive:0xffffff,emissiveIntensity:.09,roughness:.87,side:T.FrontSide}),awningMat=new T.MeshStandardMaterial({color:0x87755b,roughness:.94});
 const tiles=new Map();
 for(const p of plans){const key=`${Math.floor(p.x/20)},${Math.floor(p.z/20)}`;if(!tiles.has(key))tiles.set(key,[]);tiles.get(key).push(p);}
 for(const list of tiles.values()){
  const positions=[],uv=[],indices=[],normals=[],chunk=new T.Group();
  const box=new T.BoxGeometry(1,1,1),awnings=new T.InstancedMesh(box,awningMat,list.length),frames=new T.InstancedMesh(box,awningMat,list.length*3),matrix=new T.Matrix4(),quat=new T.Quaternion(),scale=new T.Vector3(),pos=new T.Vector3();
  list.forEach((p,i)=>{const base=city.H[p.index*8+6],rx=p.nz,rz=-p.nx,k=p.index%8,u=(k%4)/4,v=1-Math.floor(k/4)/2;for(const [dx,dy] of [[-.5,0],[.5,0],[.5,1],[-.5,1]]){positions.push(p.x+rx*dx*p.width,base+.015+dy*p.height,p.z+rz*dx*p.width);normals.push(p.nx,0,p.nz);}uv.push(u,v-.5,u+.25,v-.5,u+.25,v,u,v);indices.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);pos.set(p.x+p.nx*.025,base+p.height+.025,p.z+p.nz*.025);quat.setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(p.nx,p.nz));scale.set(p.width+.015,.012,.06);matrix.compose(pos,quat,scale);awnings.setMatrixAt(i,matrix);awnings.setColorAt(i,new T.Color(colours[p.index%8]));
   for(let j=0;j<3;j++){const dx=j===0?-p.width/2:j===1?p.width/2:0,dy=j<2?p.height/2:p.height;pos.set(p.x+rx*dx+p.nx*.005,base+.015+dy,p.z+rz*dx+p.nz*.005);scale.set(j<2?.012:p.width+.02,j<2?p.height:.015,.025);matrix.compose(pos,quat,scale);frames.setMatrixAt(i*3+j,matrix);}
  });
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeBoundingSphere();chunk.add(new T.Mesh(geometry,material),awnings,frames);chunk.userData.centre={x:list[0].x,z:list[0].z};group.add(chunk);
 }
 group.userData.count=plans.length;group.userData.accuracy='Generic shop styling on existing facades; not individual business replicas.';return group;
}

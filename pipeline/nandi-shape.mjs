import {M as Mesh,an as Group,a_ as SphereGeometry,B as BufferGeometry,F as Float32BufferAttribute,af as Material} from '../public/assets/three-BRjHDDbF.js';
import fs from 'node:fs';
export function makeNandi(){
  const positions=[],normals=[],colors=[],gold=[.48,.31,.10],dark=[.12,.085,.035];
  const ellipsoid=(center,size,color=gold,segments=20)=>{
    const indexed=new SphereGeometry(1,segments,14).scale(...size).translate(...center),g=indexed.toNonIndexed();
    const p=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<p.count;i++){positions.push(p.getX(i),p.getY(i),p.getZ(i));normals.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(...color);}
    indexed.dispose();g.dispose();
  };
  // Recumbent bull: rounded haunches, folded knees, shoulder hump and dewlap.
  ellipsoid([-.025,.080,0],[.147,.062,.076]);
  ellipsoid([.070,.130,0],[.061,.057,.055]);
  ellipsoid([.148,.115,0],[.050,.060,.044]);
  ellipsoid([.217,.132,0],[.056,.039,.037]);
  ellipsoid([.262,.115,0],[.031,.023,.032]);
  ellipsoid([.15,.085,0],[.029,.045,.025]);
  for(const side of [-1,1]){
    ellipsoid([.083,.025,side*.067],[.068,.025,.026]);
    ellipsoid([-.114,.030,side*.063],[.066,.029,.034]);
    ellipsoid([.138,.018,side*.069],[.026,.015,.024],[.33,.21,.07]);
    ellipsoid([.196,.153,side*.049],[.029,.010,.016]);
    ellipsoid([.242,.149,side*.030],[.006,.005,.003],dark,14);
    ellipsoid([.286,.121,side*.013],[.002,.003,.004],dark,12);
    // Continuous tapered horn surface, suitable for remeshing as a sculpture.
    const rings=20,sides=12,ring=[];
    for(let j=0;j<=rings;j++){const t=j/rings,r=.008*Math.pow(1-t,.7)+.0004,c=[.196-t*.020,.161+t*.047,side*(.029+t*.010)],tangent=[-.020,.0415,side*.010],length=Math.hypot(...tangent);tangent.forEach((v,i)=>tangent[i]/=length);const u=[-tangent[1],tangent[0],0],ul=Math.hypot(...u);u.forEach((v,i)=>u[i]/=ul);const v=[-tangent[2]*u[1],tangent[2]*u[0],tangent[0]*u[1]-tangent[1]*u[0]];
      ring.push(Array.from({length:sides},(_,k)=>{const a=k/sides*Math.PI*2,n=u.map((x,i)=>x*Math.cos(a)+v[i]*Math.sin(a));return{p:c.map((x,i)=>x+r*n[i]),n};}));
    }
    for(let j=0;j<rings;j++)for(let k=0;k<sides;k++)for(const ids of [[[j,k],[j+1,(k+1)%sides],[j+1,k]],[[j,k],[j,(k+1)%sides],[j+1,(k+1)%sides]]])for(const [r,k]of ids){positions.push(...ring[r][k].p);normals.push(...ring[r][k].n);colors.push(...gold);}
    for(const end of [0,rings]){const t=end/rings,c=[.196-t*.020,.161+t*.047,side*(.029+t*.010)];for(let k=0;k<sides;k++)for(const p of [c,ring[end][end===0?(k+1)%sides:k].p,ring[end][end===0?k:(k+1)%sides].p]){positions.push(...p);normals.push(0,end===0?-1:1,0);colors.push(...gold);}}
    for(let j=0;j<12;j++){const a=(j/11)*Math.PI;ellipsoid([.148+.008*Math.cos(a),.129+.035*Math.cos(a),side*.048*Math.sin(a)],[.003,.003,.003],[.62,.42,.14],10);}
  }
  for(let j=0;j<10;j++){const t=j/9;ellipsoid([-.155-t*.035,.052-.025*t,.008+Math.sin(t*Math.PI)*.035],[.012-.006*t,.006,.006],gold,12);}
  const geometry=new BufferGeometry();geometry.setAttribute('position',new Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new Float32BufferAttribute(normals,3));geometry.setAttribute('color',new Float32BufferAttribute(colors,3));geometry.computeBoundingSphere();
  const mesh=new Mesh(geometry,new Material({name:'Nandi_Brass_Detail',vertexColors:true,metalness:.75,roughness:.46,envMapIntensity:.65}));mesh.castShadow=true;mesh.receiveShadow=true;
  const group=new Group();group.name='PSP_Nandi_Detail';group.userData={category:'landmarks',reference:'https://ntb.gov.np/main-temple-complex',accuracy:'Artistic sculpture refinement inside the existing footprint; no surveyed dimensions'};
  const angle=Math.atan2(-.602,.799),c=Math.cos(angle),s=Math.sin(angle);group.position.set(349.0256042480469-2.05*c,.22,-59.24454116821289+2.05*s);group.rotation.y=angle;group.scale.setScalar(1.6);group.add(mesh);return group;
}

const root=makeNandi(),g=root.children[0].geometry;fs.writeFileSync(process.argv[2],JSON.stringify({positions:Array.from(g.attributes.position.array),colors:Array.from(g.attributes.color.array)}));

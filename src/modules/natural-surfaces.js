// Legacy material names describe the source generator, not the physical surface.
export function naturalSurface(name){
 if(!/^W_Knit_|^Knit_/.test(name))return null;
 if(/Flag|Cloth|Sack|Tarp|Prayer|Marigold|Sindoor|Skin|Hair|Eye|Helmet|Tire|Shoe|Gold|Brass|Silver|Glow|Lamp/.test(name))return null;
 if(/Water|Glass|Wire|Metal|Chrome|Tank/.test(name))return 'plain';
 if(/RiverBank|CityGround|Earth|Track|Terraces/.test(name))return 'earth';
 if(/Stone|Stele|Vishnu/.test(name))return 'stone';
 if(/SlateDoor/.test(name))return 'stone';
 if(/Roof|Slate|Tile/.test(name))return 'roof';
 if(/Wood|Bark/.test(name))return 'wood';
 if(/Brick/.test(name))return 'brick';
 if(/Pave|Sidewalk/.test(name))return 'pave';
 if(/Asphalt|Street|Pitch/.test(name))return 'asphalt';
 if(/Grass|Forest|Pipal|Terrain|Park/.test(name))return 'grass';
 if(/Plaster|Stupa|Palace|Facade|White|Cream/.test(name))return 'plaster';
 return null;
}
export const earthShader=`
{
 float earthGrain=vnoise(vWPos.xz*65.0)*.06+vnoise(vWPos.xz*9.0)*.12;
 diffuseColor.rgb*=.83+earthGrain;
 roughnessFactor=max(roughnessFactor,.91);
}
`;
export const stoneShader=`
{
 vec3 sn=abs(normalize(vWN));
 vec2 plane=sn.y>.6?vWPos.xz:sn.x>sn.z?vWPos.zy:vWPos.xy;
 vec2 cell=plane/vec2(.05,.0333333);cell.x+=mod(floor(cell.y),2.0)*.5;
 vec2 edge=min(fract(cell),1.-fract(cell)),aa=max(fwidth(cell),vec2(.0001));
 float joint=min(smoothstep(.012-aa.x,.012+aa.x,edge.x),smoothstep(.012-aa.y,.012+aa.y,edge.y));
 float fade=1.-smoothstep(.3,.9,max(aa.x,aa.y));
 float grain=vnoise(plane*125.)*.035;
 diffuseColor.rgb*=mix(.96,mix(.76,.94+grain,joint),fade);
 roughnessFactor=max(roughnessFactor,.85);
}
`;
export const asphaltShader=`{diffuseColor.rgb*=.90+.10*vnoise(vWPos.xz*90.);roughnessFactor=max(roughnessFactor,.94);}`;

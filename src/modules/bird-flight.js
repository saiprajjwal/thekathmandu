// Continuous, bounded flight paths. One world unit is twelve metres.
// This is ambient animation, not an ornithological simulation.
const TAU=Math.PI*2;
export function createBirdFlight(index,count,radius,height,random=Math.random){
  return {phase:index/Math.max(1,count)*TAU,rate:.22+random()*.09,
    radius,height,aspect:.72+random()*.22,orientation:random()*TAU,
    seed:random()*TAU,direction:random()<.18?-1:1,
    envelope:radius*1.16+.08};
}
function point(b,t,out){
  const a=b.phase+b.direction*b.rate*t+.09*Math.sin(t*.17+b.seed);
  const r=b.radius*(1+.055*Math.sin(t*.23+b.seed));
  const x=Math.cos(a)*r+.055*b.radius*Math.sin(t*.071+b.seed);
  const z=Math.sin(a)*r*b.aspect+.055*b.radius*Math.cos(t*.093+b.seed);
  const c=Math.cos(b.orientation),s=Math.sin(b.orientation);
  out.x=x*c-z*s;out.z=x*s+z*c;
  out.y=b.height+.055*Math.sin(t*.83+b.seed)+.025*Math.sin(t*.31+b.phase);
  return out;
}
export function sampleBirdFlight(b,time,out={}){
  const h=.025,prev=b.previousSample||=( {} ),next=b.nextSample||=( {} );
  point(b,time,out);point(b,time-h,prev);point(b,time+h,next);
  const vx=(next.x-prev.x)/(2*h),vz=(next.z-prev.z)/(2*h),vy=(next.y-prev.y)/(2*h);
  const ax=(next.x-2*out.x+prev.x)/(h*h),az=(next.z-2*out.z+prev.z)/(h*h);
  const speed=Math.hypot(vx,vz);
  const turn=(vx*az-vz*ax)/Math.max(speed*speed,1e-8);
  out.yaw=Math.atan2(-vz,vx);
  out.bank=Math.max(-.42,Math.min(.42,Math.atan(speed*turn/(9.81/12))));
  out.pitch=Math.max(-.15,Math.min(.15,Math.atan2(vy,speed)));
  return out;
}

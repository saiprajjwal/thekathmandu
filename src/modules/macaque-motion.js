import {resolveWalk} from './walking-motion.js';
export function stepMacaque(animal,dt,{world,ground,speed=.22,random=Math.random,chooseGoal}){
  dt=Math.max(0,Math.min(dt,.05));
  if(animal.wait>0){animal.wait=Math.max(0,animal.wait-dt);return 0;}
  const dx=animal.goal.x-animal.pos.x,dz=animal.goal.z-animal.pos.z,distance=Math.hypot(dx,dz);
  if(distance<.025){animal.wait=1.5+random()*6;const goal=chooseGoal();if(goal)animal.goal=goal;return 0;}
  const step=Math.min(distance,speed*dt),from={x:animal.pos.x,y:animal.pos.y+.06,z:animal.pos.z},to={x:from.x+dx/distance*step,y:from.y,z:from.z+dz/distance*step};
  const resolved=world?resolveWalk(world,from,to,{eyeHeight:.06,maxStep:.035,maxDrop:.055,radius:.018}):{...to,y:ground(to.x,to.z)+.06};
  const moved=Math.hypot(resolved.x-from.x,resolved.z-from.z);
  if(moved<1e-7){animal.wait=.7+random();animal.goal=chooseGoal()||animal.goal;return 0;}
  animal.pos.set(resolved.x,resolved.y-.06,resolved.z);
  const heading=Math.atan2(-(resolved.z-from.z),resolved.x-from.x),turn=Math.atan2(Math.sin(heading-animal.yaw),Math.cos(heading-animal.yaw));animal.yaw+=Math.max(-dt*3,Math.min(dt*3,turn));
  return Math.min(1,moved/Math.max(1e-7,speed*dt));
}

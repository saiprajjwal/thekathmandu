// Segment/OBB intersection in renderer coordinates; returns first fraction along the segment.
export function cameraBoxHit(a,b,box){
 const c=Math.cos(box.angle||0),s=Math.sin(box.angle||0),local=p=>{const x=p.x-box.x,z=p.z-box.z;return [c*x-s*z,p.y,s*x+c*z];},p=local(a),q=local(b),lo=[-box.width/2,box.base,-box.depth/2],hi=[box.width/2,box.base+box.height,box.depth/2];let enter=0,exit=1;
 for(let i=0;i<3;i++){const d=q[i]-p[i];if(Math.abs(d)<1e-10){if(p[i]<lo[i]||p[i]>hi[i])return null;continue;}let t0=(lo[i]-p[i])/d,t1=(hi[i]-p[i])/d;if(t0>t1)[t0,t1]=[t1,t0];enter=Math.max(enter,t0);exit=Math.min(exit,t1);if(enter>exit)return null;}return exit>=0&&enter<=1?enter:null;
}

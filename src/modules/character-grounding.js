// Calibrate against the actual shoe mesh once; update only two bones per frame.
export function calibrateFeet(root,makeVector){
  root.updateMatrixWorld(true);const feet=[],scale=root.getWorldScale(makeVector()).y||1;let sole=Infinity;
  root.traverse(node=>{
    if(node.isBone&&/^foot_[lr](?:_\d+)?$/.test(node.name))feet.push(node);
    if(node.isSkinnedMesh&&/shoe|flat|boot|ballet/i.test(node.name)){
      node.computeBoundingBox();if(node.boundingBox)sole=Math.min(sole,node.boundingBox.clone().applyMatrix4(node.matrixWorld).min.y);
    }
  });
  return feet.map(bone=>{const point=bone.getWorldPosition(makeVector());return{bone,point,offset:Number.isFinite(sole)?Math.max(.015,Math.min(.20,(point.y-sole)/scale)):.07};});
}
export function footCorrection(feet,scale,ground,baseY,maxLift=.035){
  let correction=-Infinity;
  for(const foot of feet){foot.bone.getWorldPosition(foot.point);const sole=foot.point.y-foot.offset*scale;
    const support=ground?ground(foot.point.x,foot.point.z,baseY+.04):baseY;
    correction=Math.max(correction,support-sole);
  }
  return Number.isFinite(correction)?Math.max(-maxLift,Math.min(maxLift,correction)):0;
}

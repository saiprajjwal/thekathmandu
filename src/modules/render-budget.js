export function adaptiveProfile(samples,current,userChosen=false){
  if(userChosen||samples.length<60)return current;
  const mean=samples.reduce((a,b)=>a+b,0)/samples.length;
  if(mean>1/32)return current==='high'?'balanced':current==='balanced'?'mobile':current;
  return current;
}

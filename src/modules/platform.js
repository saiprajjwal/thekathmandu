import {resolveWalk} from "./walking-motion.js";
import {installCalmChrome} from "./ui-calm.js";
const key='explore-kathmandu-comfort-v1';
// Places to walk, in world units (1 = 12 m). `source` starts on a named heritage walking surface,
// `near` on the nearest open ground to that point, and `face` turns the walker toward a landmark.
export const WALK_SPOTS={
  durbar:{name:'Basantapur, Kathmandu Durbar Square',zone:'kathmandu-core',near:[3.53,-.88],look:'kathmandu-durbar',search:1},
  asan:{name:'Asan Tole',zone:'kathmandu-core',near:[50.2,-29.8],search:2},
  'new-road':{name:'New Road',zone:'kathmandu-core',near:[55.7,8.3],search:2,street:'New Road'},
  thamel:{name:'Thamel',zone:'thamel',near:[50.3,-103.9],search:2},
  dharahara:{name:'Dharahara, Sundhara',zone:'kathmandu-core',near:[47.06,36.3],look:'dharahara',faceXZ:[47.06,31.0],search:2},
  'ghanta-ghar':{name:'Ghanta Ghar & Rani Pokhari',zone:'kathmandu-core',near:[71.2,-31.0],look:'ghanta-ghar',faceXZ:[70.14,-31.57],search:2},
  samakhusi:{name:'Samakhusi, Saibaba Sadak',area:'samakhusi',near:[86.72,-246.05],faceXZ:[85.75,-246.69],search:1},
  pashupati:{name:'Pashupatinath courtyard',zone:'pashupatinath',source:'PSP_Courtyard',near:[347,-61]},
  swayambhu:{name:'Swayambhu stairs',zone:'swayambhu',source:'SWY_Stairs',near:[-106,-96]},
  boudha:{name:'Boudhanath kora',zone:'boudha',near:[459.11,-155],look:'boudhanath',keepOut:4.8},   // the stupa has no walls to stop you
  patan:{name:'Patan Durbar Square',zone:'patan',near:[155,283],look:'patan-durbar'},
  bhaktapur:{name:'Taumadhi Square, Bhaktapur',zone:'bhaktapur',near:[1008,296],look:'nyatapola',keepOut:1.8},
  'bhaktapur-durbar':{name:'Bhaktapur Durbar Square',zone:'bhaktapur',near:[1000.5,291],look:'bhaktapur-durbar'},
};
export const LANDMARK_WALK={'kathmandu-durbar':'durbar',pashupatinath:'pashupati',swayambhunath:'swayambhu',boudhanath:'boudha','patan-durbar':'patan','bhaktapur-durbar':'bhaktapur-durbar',nyatapola:'bhaktapur',dharahara:'dharahara','ghanta-ghar':'ghanta-ghar','rani-pokhari':'ghanta-ghar'};
// Start on the footpath of a named street, looking down it: nearest segment of that street's traffic lanes,
// stepped to its edge, facing whichever way along it is clear for longer.
export function streetWalkStart(world,lanes,V,name,[nx,nz],radius=3,avoid=[]){
  let best=null;
  for(const l of lanes||[]){if(l.name!==name)continue;const half=(l.widthMetres||6)/24;
    for(let i=0;i+1<l.p.length;i++){const a=l.p[i],b=l.p[i+1],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<1e-4)continue;const ux=dx/len,uz=dz/len;
      for(let s=0;s<=len;s+=.25){const px=a.x+ux*s,pz=a.z+uz*s,near=Math.hypot(px-nx,pz-nz);if(near>radius)continue;
        for(const off of [half+.04,half*.6])for(const side of [1,-1]){
          const x=px-uz*side*off,z=pz+ux*side*off;if(avoid.some(o=>Math.hypot(o.x-x,o.z-z)<(o.r||.16)))continue;const g=world.surfaceHeight(x,z);if(world.walkBlocked?.(x,z,g+.15,g))continue;
          const p=new V(x,g+.15,z);for(const dir of [1,-1]){let d=0;for(let r=.3;r<=6;r+=.3){if(!world.walkClearSegment(p,new V(x+ux*dir*r,p.y,z+uz*dir*r)))break;d=r;}
            const score=d-near*.4;if(d>=1.2&&(!best||score>best.score))best={score,x,z,y:g+.15,heading:Math.atan2(uz*dir,ux*dir)};}
        }}}}
  return best&&{x:best.x,z:best.z,y:best.y,heading:best.heading};
}
// The most open spot at street level near a point: on the ground (not a plinth or a roof), free to step
// in most directions, with long clear sight lines and, if a landmark is given, a clear view toward it.
export function bestWalkStart(world,terrain,V,[nx,nz],face=null,R=6,keepOut=0){
  let best=null;const dirs=12,maxD=5;
  for(let dx=-R;dx<=R;dx++)for(let dz=-R;dz<=R;dz++){
    if(dx*dx+dz*dz>R*R)continue;
    if(face&&keepOut&&Math.hypot(nx+dx-face[0],nz+dz-face[1])<keepOut)continue;
    const x=nx+dx,z=nz+dz,g=world.surfaceHeight(x,z),t=terrain.heightAt(x,z);
    if(!Number.isFinite(g)||Math.abs(g-Math.max(t,0))>.12)continue;
    const f=world.walkHeight?world.walkHeight(x,z,g+.05):g;if(!Number.isFinite(f)||Math.abs(f-g)>.05)continue;
    const p=new V(x,f+.15,z);let total=0,longest=0,longA=0,ok=0;
    for(let i=0;i<dirs;i++){const a=i/dirs*Math.PI*2;let d=0;for(let r=.5;r<=maxD;r+=.5){if(!world.walkClearSegment(p,new V(x+Math.cos(a)*r,p.y,z+Math.sin(a)*r)))break;d=r;}if(d>=.5)ok++;total+=d;if(d>longest){longest=d;longA=a;}}
    if(ok<dirs/2)continue;
    let faceA=null,faceClear=0,fd=0;
    if(face){faceA=Math.atan2(face[1]-z,face[0]-x);fd=Math.hypot(face[0]-x,face[1]-z);for(let r=.5;r<Math.min(fd-.5,8);r+=.5){if(!world.walkClearSegment(p,new V(x+Math.cos(faceA)*r,p.y,z+Math.sin(faceA)*r)))break;faceClear=r;}}
    const score=total+(face?Math.min(faceClear,fd)*2:0);
    if(!best||score>best.score)best={x,z,y:p.y,score,heading:face&&faceClear>=1.5?faceA:longA};
  }
  return best;
}
export function nearestWalkSpot(x,z,within=40){let best=null,bd=within;for(const[id,s]of Object.entries(WALK_SPOTS)){const d=Math.hypot(s.near[0]-x,s.near[1]-z);if(d<bd){bd=d;best=id;}}return best;}
const defaults={reducedMotion:typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches,calmScene:false};
let preferences={...defaults};
try{if(typeof window!=='undefined')preferences={...defaults,...JSON.parse(localStorage.getItem(key)||'{}')};}catch{}
export function getPreferences(){return preferences;}
export function percentile(values,p){if(!values.length)return 0;const sorted=[...values].sort((a,b)=>a-b);return sorted[Math.min(sorted.length-1,Math.floor((sorted.length-1)*p))];}
export function installPlatform(app,store){
  try{app.calm=installCalmChrome({busy:()=>!!app.tour?.active||!!document.body.classList.contains('photo-mode')});}catch{}
  const canvas=app.renderer.domElement,frameTimes=[];
  const stats={heritage:{},frames:0,failures:[],zones:[],lastFrame:performance.now(),started:performance.now(),contextLost:false,contextLosses:0,contextRestores:0,lastRecoveryMs:null};
  const listener=(type,fn)=>{store.on(type,fn);};
  const updateTimeLabel=()=>{const slider=document.querySelector('#time-slider'),label=document.querySelector('#tb-clock');if(slider&&label)slider.setAttribute('aria-valuetext',label.textContent);};
  let visiblePanel=null,returnFocus=null;
  const stopMovement=()=>{app.rig.keys?.clear();if(app.rig.joy)app.rig.joy.x=app.rig.joy.y=app.rig.joy.up=0;};
  const panelOpen=()=>dialog.open||!!app.cityLife?.isOpen||!!(visiblePanel&&!visiblePanel.hidden);
  document.addEventListener('focusin',e=>{if(e.target!==canvas)stopMovement();});
  document.addEventListener('click',event=>{const button=event.target.closest?.('[data-panel],#search-btn');if(button)returnFocus=button;},true);
  const observer=new MutationObserver(()=>{
    const panel=['#valley-search','#card','#panel'].map(id=>document.querySelector(id)).find(el=>el&&!el.hidden);
    if(panel!==visiblePanel&&!document.querySelector('#comfort-dialog')?.open){
      if(panel){stopMovement();panel.setAttribute('role','region');const heading=panel.querySelector('h2');if(heading){heading.id=panel.id+'-heading';panel.setAttribute('aria-labelledby',heading.id);}panel.querySelector('input,button')?.focus();}
      else if(visiblePanel)(returnFocus?.isConnected?returnFocus:canvas).focus();visiblePanel=panel;
    }
    const loader=document.querySelector('#loader');if(loader?.classList.contains('done')&&!loader.hidden){loader.hidden=true;loader.inert=true;loader.setAttribute('aria-hidden','true');}
    updateTimeLabel();
  });observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden']});
  const loader=document.querySelector('#loader');if(loader?.classList.contains('done')){loader.hidden=true;loader.inert=true;loader.setAttribute('aria-hidden','true');}
  const skip=document.createElement('a');skip.className='skip-scene';skip.href='#scene';skip.textContent='Skip to interactive valley';document.body.prepend(skip);skip.addEventListener('click',event=>{event.preventDefault();canvas.focus();});
  canvas.setAttribute('tabindex','0');canvas.setAttribute('aria-describedby','scene-help');
  const help=document.createElement('p');help.id='scene-help';help.className='sr-only';help.textContent='Interactive Kathmandu map. Drag to orbit and scroll to zoom. Use the Landmarks menu or Search to visit a place. W A S D or arrow keys move the camera; Q and E change altitude in aerial view. Escape closes panels or leaves walking view. Camera motion can be reduced in Comfort settings.';document.body.append(help);
  const dialog=document.createElement('dialog');dialog.id='comfort-dialog';dialog.className='comfort-dialog';dialog.setAttribute('aria-labelledby','comfort-title');
  dialog.innerHTML=`<form method="dialog"><header><h2 id="comfort-title">Make yourself comfortable</h2><button class="comfort-close" aria-label="Close comfort settings" value="close">×</button></header><p>Choose how you explore the valley.</p><label><input type="checkbox" id="comfort-motion"> Reduce camera motion<span>Move directly between places without sweeping flights.</span></label><label><input type="checkbox" id="comfort-calm"> Calmer scene<span>Slow ambient activity and pause automatic camera rotation.</span></label><label class="comfort-quality">Visual detail<select id="comfort-detail"><option value="auto">Automatic</option><option value="high">High</option><option value="balanced">Balanced</option><option value="mobile">Light</option><option value="lite">Lightest (older phones)</option></select></label><details><summary>How to explore</summary><p>Drag to look around and scroll to zoom. Use W A S D or the arrow keys to move; Q and E change altitude in aerial view. Search by an English or नेपाली place name. Choose a walking destination below, then use Return to aerial view or Escape to leave walking. On touch screens, use the movement pad.</p></details><details><summary>About this reconstruction</summary><p>Landmarks combine map data, reference photographs and modeled detail. Some heights, surfaces and surroundings are inferred. This is an evolving reconstruction, not a measured survey.</p><button type="button" id="comfort-reference">View reconstruction notes</button></details><details><summary>Performance check</summary><p>Measures this session on your device. Results stay in your browser.</p><output id="comfort-performance">Collecting frames…</output><button type="button" id="comfort-export">Save session diagnostics</button></details><button class="comfort-done" value="done">Done</button></form>`;
  document.body.append(dialog);
  const opener=document.createElement('button');opener.type='button';opener.className='icon-btn comfort-open';opener.textContent='Comfort';opener.setAttribute('aria-haspopup','dialog');opener.setAttribute('aria-controls',dialog.id);
  (document.querySelector('.top-tools')||document.querySelector('#topbar')).append(opener);
  let walkRequest=0;
  opener.addEventListener('click',()=>{stopMovement();dialog.showModal();});dialog.addEventListener('close',()=>{walkRequest++;walking.disabled=false;stopMovement();(app.rig.walkMode?canvas:opener).focus();});
  const motion=dialog.querySelector('#comfort-motion'),calm=dialog.querySelector('#comfort-calm');motion.checked=preferences.reducedMotion;calm.checked=preferences.calmScene;
  const walking=document.createElement('button');walking.type='button';walking.className='comfort-done';walking.textContent='Walk near this place';dialog.querySelector('.comfort-done').before(walking);
  const walkStatus=document.createElement('p');walkStatus.setAttribute('role','status');walking.after(walkStatus);
  const walkPlace=document.createElement('select');walkPlace.id='comfort-walk-place';
  walkPlace.innerHTML='<option value="current">Current place</option>'+Object.entries(WALK_SPOTS).map(([id,spot])=>`<option value="${id}">${spot.name}</option>`).join('');
  const walkLabel=document.createElement('label');walkLabel.className='comfort-quality';walkLabel.textContent='Walking destination';walkLabel.append(walkPlace);walking.before(walkLabel);
  let orbitPose=null;
  const walkHud=document.createElement('section');walkHud.className='walk-hud glass';walkHud.hidden=true;walkHud.setAttribute('aria-label','Walking controls');
  const touch=typeof matchMedia!=='undefined'&&matchMedia('(pointer: coarse)').matches;
  // How fast to get about: walk (2.6 m/s), run (8 m/s) or ride a scooter like half of Kathmandu (about 40 km/h)
  const GEARS=[{k:1,label:'🚶 Walk'},{k:3,label:'🏃 Run'},{k:4.4,label:'🛵 Scooter'}];
  walkHud.innerHTML=`<span class="walk-where"></span><span class="walk-hint">${touch?'Left thumb to move · drag on the right to look':'W A S D or arrows · Shift to run · V for scooter · drag to look'}</span><button type="button" class="walk-gear" aria-label="Change speed: walk, run or scooter">🚶 Walk</button><button type="button" class="walk-exit" aria-label="Return to aerial view">${touch?'✕ Exit':'Return to aerial view'}</button>`;
  const gearBtn=walkHud.querySelector('.walk-gear');let gear=0;
  const setGear=g=>{gear=g;app.rig.walkGear=GEARS[g].k;gearBtn.textContent=GEARS[g].label;store.emit('walk-gear',GEARS[g].label);};
  gearBtn.addEventListener('click',()=>{setGear((gear+1)%GEARS.length);canvas.focus();});
  addEventListener('keydown',e=>{if(!app.rig.walkMode||e.repeat||/input|textarea|select/i.test(e.target?.tagName||''))return;if(e.code==='KeyV')setGear(gear===2?0:2);});
  document.body.append(walkHud);walkHud.querySelector('.walk-exit').addEventListener('click',()=>{exitWalking();canvas.focus();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&app.rig.walkMode&&!panelOpen()){event.preventDefault();exitWalking();canvas.focus();}});

  function exitWalking(restore=true){stopMovement();setGear(0);walkHud.hidden=true;document.body.classList.remove('walking');app.rig.walkMode=false;app.rig.controls.minDistance=3;app.camera.near=.3;app.camera.far=30000;app.camera.updateProjectionMatrix();if(restore&&orbitPose){app.camera.position.copy(orbitPose.position);app.rig.controls.target.copy(orbitPose.target);}walking.textContent='Walk near this place';walkStatus.textContent='Returned to the aerial view.';store.emit('walking',false);}
  const originalFlyTo=app.rig.flyTo.bind(app.rig);app.rig.flyTo=(...args)=>{if(app.rig.walkMode)exitWalking(false);return originalFlyTo(...args);};
  walking.addEventListener('click',()=>{if(app.rig.walkMode){exitWalking();return;}enterWalk(walkPlace.value,{fromDialog:true});});
  const say=text=>{walkStatus.textContent=text;if(!dialog.open)store.emit('toast',text);};
  // If a walker starts boxed in (a site's walls finished loading after the start was chosen), choose again once.
  const boxedIn=()=>{const p=app.camera.position,V=p.constructor;let free=0;for(let i=0;i<8;i++){const a=i/8*Math.PI*2;if(app.collision.walkClearSegment(p,new V(p.x+Math.cos(a)*.4,p.y,p.z+Math.sin(a)*.4)))free++;}return free<2;};
  // things standing on the street that the walk start must not land inside: stalls, and New Road's pipal tree with its fence and benches
  const walkAvoid=()=>{const out=[...(app.stalls?.spots||[]),...(app.streetFurniture?.spots||[])];const pipal=app.scene?.getObjectByName('new-road-pipal-bot')?.children?.[0];if(pipal)out.push({x:pipal.position.x,z:pipal.position.z,r:.5});return out;};
  async function enterWalk(place='current',{fromDialog=false,retry=true}={}){
    if(app.rig.walkMode)exitWalking(false);
    const request=++walkRequest;
    const target=app.rig.controls.target;
    let selected=null;
    const destination=WALK_SPOTS[place==='basantapur'?'durbar':place]||null;
    if(destination){
      walking.disabled=true;say(`Taking you to ${destination.name}…`);
      try{
        if(destination.area){await app.areas?.ensure(destination.area);if(request!==walkRequest)return;await new Promise(r=>setTimeout(r,1200));}
        const zone=destination.area?{state:'loaded',markings:true}:await app.streamer.ensure(destination.zone);
        if(request!==walkRequest||(fromDialog&&!dialog.open))return;
        if(!zone||zone.state!=='loaded'){say('This place could not load. Try again shortly.');return;}
        // the district's streets, paving surfaces and stalls arrive just after its buildings: give them a moment so the start spot is chosen on the real ground
        for(let i=0;i<40&&!zone.markings&&request===walkRequest;i++)await new Promise(r=>setTimeout(r,150));
        if(request!==walkRequest)return;
        if(destination.source){selected=app.collision.findWalkStart(destination.source,destination.near);if(!selected){say('This walking surface is not ready yet. Please try again shortly.');return;}}
      }catch{say('This place could not load. Try again shortly.');return;}
      finally{if(request===walkRequest)walking.disabled=false;}
    }
    const at=selected?[selected.x,selected.z]:destination?.near||[target.x,target.z];
    const facePos=destination?.look?app.landmarks?.get(destination.look)?.position:null,face=facePos?[facePos.x,facePos.z]:null;
    const start=selected||!app.collision?.surfaceGrid.size?null:(destination?.street&&streetWalkStart(app.collision,app.traffic?.lanes,app.camera.position.constructor,destination.street,destination.near,3,walkAvoid()))||bestWalkStart(app.collision,app.terrain,app.camera.position.constructor,at,face,destination?.search??6,destination?.keepOut||0);
    const open=selected?at:start?[start.x,start.z]:app.collision?.nearestOpen(at[0],at[1],3);
    if(!app.collision?.surfaceGrid.size){say('Walking surfaces are still loading. Please try again shortly.');return;}
    if(!open){say('No open walking space here yet. Try Durbar Square, Bhaktapur or Pashupatinath.');return;}
    orbitPose={position:app.camera.position.clone(),target:target.clone()};
    app.rig.cancelFlight();app.rig.autoOrbit=0;app.rig.walkMode=true;app.rig.controls.minDistance=.04;
    const y=start?start.y:(selected?.y??app.collision?.surfaceHeight(open[0],open[1])??app.terrain.heightAt(open[0],open[1]))+.15;app.camera.near=.008;app.camera.far=450;app.camera.updateProjectionMatrix();app.camera.position.set(open[0],y,open[1]);let heading=0,best=-1;const probe=app.camera.position.clone();if(destination?.faceXZ)heading=Math.atan2(destination.faceXZ[1]-open[1],destination.faceXZ[0]-open[0]);else if(start)heading=start.heading;else for(let i=0;i<24;i++){const angle=i/24*Math.PI*2,last=app.camera.position.clone();let distance=0;for(let d=.15;d<=6;d+=.15){probe.set(open[0]+Math.cos(angle)*d,y,open[1]+Math.sin(angle)*d);if(!app.collision.walkClearSegment(last,probe))break;last.copy(probe);distance=d;}if(distance>best){best=distance;heading=angle;}}target.set(open[0]+Math.cos(heading)*.35,y,open[1]+Math.sin(heading)*.35);app.camera.lookAt(target);store.emit('walking',true);walkHud.querySelector('.walk-where').textContent=destination?.name||'';walkHud.hidden=false;document.body.classList.add('walking');walkHud.classList.remove('quiet');clearTimeout(walkHud.quietTimer);walkHud.quietTimer=setTimeout(()=>walkHud.classList.add('quiet'),4500);if(retry&&destination)setTimeout(()=>{if(app.rig.walkMode&&request===walkRequest&&boxedIn())enterWalk(place,{retry:false});},2500);stopMovement();walking.textContent='Return to the aerial view';walkStatus.textContent='Walking view. Use W A S D or the arrow keys to move. Drag to look around.';if(dialog.open)dialog.close();canvas.focus();
  }
  // A Walk button beside Search and Sound: walks the nearest walking spot, or right here when there is none close.
  const walkButton=document.createElement('button');walkButton.type='button';walkButton.className='icon-btn walk-btn';walkButton.title='Walk the streets';walkButton.innerHTML='<span aria-hidden="true">🚶</span><span class="lbl">Walk</span>';
  (document.querySelector('.top-tools')||document.querySelector('#topbar')).prepend(walkButton);
  walkButton.addEventListener('click',()=>{if(app.rig.walkMode){exitWalking();canvas.focus();return;}const t=app.rig.controls.target;enterWalk(nearestWalkSpot(t.x,t.z)||'current');});
  app.walk={enter:enterWalk,exit:exitWalking,spotFor:landmark=>LANDMARK_WALK[landmark]||null,get active(){return!!app.rig.walkMode;}};
  // ?walk=<spot> opens straight into walking (short links such as /walk-bhaktapur)
  const walkParam=new URLSearchParams(location.search).get('walk');
  if(walkParam!==null){const spot=WALK_SPOTS[walkParam]?walkParam:'durbar';const start=()=>store.get('phase')==='explore'?enterWalk(spot):setTimeout(start,400);setTimeout(start,600);}
  const cameraBefore=app.camera.position.clone(),originalUpdate=app.rig.update.bind(app.rig);
  app.rig.update=delta=>{
    cameraBefore.copy(app.camera.position);if(panelOpen())stopMovement();originalUpdate(delta);
    if(app.rig.walkMode&&app.collision){
      const desired=app.camera.position.clone(),resolved=resolveWalk(app.collision,cameraBefore,desired,{eyeHeight:app.rig.eyeHeight??.15});
      app.camera.position.set(resolved.x,resolved.y,resolved.z);
      app.rig.controls.target.add(app.camera.position.clone().sub(desired));
      app.camera.lookAt(app.rig.controls.target);
    }
  };
  function persist(){preferences={reducedMotion:motion.checked,calmScene:calm.checked};try{localStorage.setItem(key,JSON.stringify(preferences));}catch{};document.documentElement.dataset.reducedMotion=String(preferences.reducedMotion);if(preferences.reducedMotion||preferences.calmScene){app.rig.autoOrbit=0;if(app.rig.flight){app.camera.position.copy(app.rig.flight.toPos);app.rig.controls.target.copy(app.rig.flight.toTgt);app.rig.cancelFlight();}}}
  motion.addEventListener('change',persist);calm.addEventListener('change',persist);persist();
  dialog.querySelector('#comfort-detail').value=app.quality.userChosen?store.get('quality'):'auto';
  listener('quality',()=>{dialog.querySelector('#comfort-detail').value=app.quality.userChosen?store.get('quality'):'auto';});
  dialog.querySelector('#comfort-detail').addEventListener('change',e=>{if(e.target.value==='auto'){app.quality.userChosen=false;try{localStorage.removeItem('ek.quality');}catch{}store.set('quality',app.quality.detect());}else app.quality.choose(e.target.value);});
  dialog.querySelector('#comfort-reference').addEventListener('click',()=>window.open('/reconstruction.html','_blank','noopener'));
  const summary=()=>({schema:1,viewport:{width:innerWidth,height:innerHeight},interactiveReadyMs:Math.round(stats.started),durationSeconds:Math.round((performance.now()-stats.started)/1000),frames:stats.frames,frameTimeMs:{median:+percentile(frameTimes,.5).toFixed(2),p95:+percentile(frameTimes,.95).toFixed(2),p99:+percentile(frameTimes,.99).toFixed(2)},renderer:{calls:app.renderer.info.render.calls,triangles:app.renderer.info.render.triangles,geometries:app.renderer.info.memory.geometries,textures:app.renderer.info.memory.textures},quality:store.get('quality'),camera:{position:app.camera.position.toArray(),target:app.rig.controls.target.toArray(),walking:!!app.rig.walkMode,surfaceHeight:app.collision?.surfaceHeight(app.camera.position.x,app.camera.position.z)},lighting:{exposure:app.renderer.toneMappingExposure,toneMapping:app.renderer.toneMapping,environment:!!app.scene.environment,environmentIntensity:app.scene.environmentIntensity},contextLost:stats.contextLost,recovery:{losses:stats.contextLosses,restores:stats.contextRestores,lastDurationMs:stats.lastRecoveryMs},failures:stats.failures,zones:stats.zones,traffic:app.traffic?.metrics||{},pedestrians:app.pedestrians?.spacing?.metrics||{},birds:{count:app.pigeons?.n??0,flight:'continuous varied paths; conservative area clearance'},streaming:app.streamer.queue?.summary(),cpuSectionsMs:app.frameProfile?.summary(),heritage:stats.heritage,cityLife:app.cityLife?.summary(),accuracy:'Unsurveyed reconstruction; see reference register'});
  const download=()=>{const blob=new Blob([JSON.stringify(summary(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='kathmandu-session-diagnostics.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  dialog.querySelector('#comfort-export').addEventListener('click',download);
  listener('frame',()=>{
    const now=performance.now(),delta=now-stats.lastFrame;stats.lastFrame=now;
    if(!document.hidden&&delta>0&&delta<1000){frameTimes.push(delta);if(frameTimes.length>3600)frameTimes.shift();stats.frames++;}
    if(stats.frames%60===0){const s=summary();dialog.querySelector('#comfort-performance').textContent=`${stats.frames} frames · median ${s.frameTimeMs.median} ms · 95th percentile ${s.frameTimeMs.p95} ms · ${s.renderer.calls} draws · ${s.renderer.triangles.toLocaleString()} triangles`;}updateTimeLabel();
  });
  listener('hero:loaded',({hero,root})=>{stats.heritage[hero.id]={guardians:root.userData.guardianDetail?.count||0,roundedShrines:root.userData.roundedShrines?.count||0,vajraTrianglesReplaced:root.userData.vajraDetail?.removed||0};});
  listener('zone:loaded',zone=>{stats.zones.push({id:zone.id,state:'loaded',at:Math.round(performance.now()-stats.started)});if(stats.zones.length>100)stats.zones.shift();});
  listener('asset:error',error=>{stats.failures.push(error);if(stats.failures.length>100)stats.failures.shift();store.emit('toast','Part of this place could not load. Try returning to the valley overview and visiting again.');});
  window.addEventListener('error',e=>{stats.failures.push({kind:'error',message:String(e.message).slice(0,300)});if(stats.failures.length>100)stats.failures.shift();});
  window.addEventListener('unhandledrejection',e=>{stats.failures.push({kind:'promise',message:String(e.reason?.message||e.reason).slice(0,300)});if(stats.failures.length>100)stats.failures.shift();});
  const recovery=document.createElement('section');recovery.className='recovery-banner';recovery.hidden=true;recovery.setAttribute('role','alert');recovery.innerHTML='<p>The 3D view was interrupted. Your browser is restoring it.</p><button type="button">Reload the valley</button>';recovery.querySelector('button').onclick=()=>location.reload();document.body.append(recovery);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stats.contextLost=true;stats.contextLosses++;stats.contextLostAt=performance.now();app.contextLost=true;app.rig.keys?.clear();recovery.hidden=false;});
  canvas.addEventListener('webglcontextrestored',()=>{app.restoreGraphics?.();stats.contextLost=false;stats.contextRestores++;stats.lastRecoveryMs=Math.round(performance.now()-(stats.contextLostAt??performance.now()));stats.lastFrame=performance.now();app.contextLost=false;app.rig.keys?.clear();recovery.hidden=true;});
  document.addEventListener('visibilitychange',()=>{stats.lastFrame=performance.now();app.rig.keys?.clear();if(document.hidden)app.audio.ctx?.suspend();else if(app.audio.enabled)app.audio.ctx?.resume();});
  // Query-only status view for repeatable local QA; never sent to a server.
  if(new URLSearchParams(location.search).has('diagnostics')){
    const testRecovery=document.createElement('button');testRecovery.type='button';testRecovery.textContent='Test 3D recovery';
    const recoveryStatus=document.createElement('p');recoveryStatus.textContent='Diagnostics only: briefly interrupt the 3D view and restore it automatically.';
    dialog.querySelector('#comfort-export').after(testRecovery,recoveryStatus);
    let recoveryTimer;
    testRecovery.addEventListener('click',()=>{
      const extension=app.renderer.getContext().getExtension('WEBGL_lose_context');
      if(!extension){recoveryStatus.textContent='This browser does not support the recovery test.';return;}
      if(stats.contextLost)return;
      testRecovery.disabled=true;dialog.close();extension.loseContext();
      recoveryTimer=setTimeout(()=>extension.restoreContext(),5000);
    });
    canvas.addEventListener('webglcontextrestored',()=>{testRecovery.disabled=false;recoveryStatus.textContent='3D recovery completed. Check the scene and session diagnostics.';});
    window.addEventListener('pagehide',()=>clearTimeout(recoveryTimer),{once:true});
    const output=document.createElement('output');output.id='session-diagnostics';output.className='diagnostics-panel';output.setAttribute('aria-label','Session diagnostics');document.body.append(output);
    const timer=setInterval(()=>{output.textContent=JSON.stringify(summary());},1000);window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
  }
  return{summary,get preferences(){return preferences;},dispose(){observer.disconnect();}};
}

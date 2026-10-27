import {resolveWalk} from "./walking-motion.js";
const key='explore-kathmandu-comfort-v1';
const defaults={reducedMotion:typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches,calmScene:false};
let preferences={...defaults};
try{if(typeof window!=='undefined')preferences={...defaults,...JSON.parse(localStorage.getItem(key)||'{}')};}catch{}
export function getPreferences(){return preferences;}
export function percentile(values,p){if(!values.length)return 0;const sorted=[...values].sort((a,b)=>a-b);return sorted[Math.min(sorted.length-1,Math.floor((sorted.length-1)*p))];}
export function installPlatform(app,store){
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
  dialog.innerHTML=`<form method="dialog"><header><h2 id="comfort-title">Make yourself comfortable</h2><button class="comfort-close" aria-label="Close comfort settings" value="close">×</button></header><p>Choose how you explore the valley.</p><label><input type="checkbox" id="comfort-motion"> Reduce camera motion<span>Move directly between places without sweeping flights.</span></label><label><input type="checkbox" id="comfort-calm"> Calmer scene<span>Slow ambient activity and pause automatic camera rotation.</span></label><label class="comfort-quality">Visual detail<select id="comfort-detail"><option value="auto">Automatic</option><option value="high">High</option><option value="balanced">Balanced</option><option value="mobile">Light</option></select></label><details><summary>How to explore</summary><p>Drag to look around and scroll to zoom. Use W A S D or the arrow keys to move; Q and E change altitude in aerial view. Search by an English or नेपाली place name. Choose a walking destination below, then use Return to aerial view or Escape to leave walking. On touch screens, use the movement pad.</p></details><details><summary>About this reconstruction</summary><p>Landmarks combine map data, reference photographs and modeled detail. Some heights, surfaces and surroundings are inferred. This is an evolving reconstruction, not a measured survey.</p><button type="button" id="comfort-reference">View reconstruction notes</button></details><details><summary>Performance check</summary><p>Measures this session on your device. Results stay in your browser.</p><output id="comfort-performance">Collecting frames…</output><button type="button" id="comfort-export">Save session diagnostics</button></details><button class="comfort-done" value="done">Done</button></form>`;
  document.body.append(dialog);
  const opener=document.createElement('button');opener.type='button';opener.className='icon-btn comfort-open';opener.textContent='Comfort';opener.setAttribute('aria-haspopup','dialog');opener.setAttribute('aria-controls',dialog.id);
  (document.querySelector('.top-tools')||document.querySelector('#topbar')).append(opener);
  let walkRequest=0;
  opener.addEventListener('click',()=>{stopMovement();dialog.showModal();});dialog.addEventListener('close',()=>{walkRequest++;walking.disabled=false;stopMovement();(app.rig.walkMode?canvas:opener).focus();});
  const motion=dialog.querySelector('#comfort-motion'),calm=dialog.querySelector('#comfort-calm');motion.checked=preferences.reducedMotion;calm.checked=preferences.calmScene;
  const walking=document.createElement('button');walking.type='button';walking.className='comfort-done';walking.textContent='Walk near this place';dialog.querySelector('.comfort-done').before(walking);
  const walkStatus=document.createElement('p');walkStatus.setAttribute('role','status');walking.after(walkStatus);
  const walkPlace=document.createElement('select');walkPlace.id='comfort-walk-place';
  walkPlace.innerHTML='<option value="current">Current place</option><option value="basantapur">Basantapur courtyard</option><option value="pashupati">Pashupatinath courtyard</option><option value="swayambhu">Swayambhu stairs</option>';
  const walkLabel=document.createElement('label');walkLabel.className='comfort-quality';walkLabel.textContent='Walking destination';walkLabel.append(walkPlace);walking.before(walkLabel);
  let orbitPose=null;
  const walkHud=document.createElement('section');walkHud.className='walk-hud glass';walkHud.hidden=true;walkHud.setAttribute('aria-label','Walking controls');
  walkHud.innerHTML='<span>Walking · W A S D or arrows · drag to look</span><button type="button">Return to aerial view</button>';
  document.body.append(walkHud);walkHud.querySelector('button').addEventListener('click',()=>{exitWalking();canvas.focus();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&app.rig.walkMode&&!panelOpen()){event.preventDefault();exitWalking();canvas.focus();}});

  function exitWalking(restore=true){stopMovement();walkHud.hidden=true;app.rig.walkMode=false;app.rig.controls.minDistance=3;app.camera.near=.3;app.camera.far=30000;app.camera.updateProjectionMatrix();if(restore&&orbitPose){app.camera.position.copy(orbitPose.position);app.rig.controls.target.copy(orbitPose.target);}walking.textContent='Walk near this place';walkStatus.textContent='Returned to the aerial view.';store.emit('walking',false);}
  const originalFlyTo=app.rig.flyTo.bind(app.rig);app.rig.flyTo=(...args)=>{if(app.rig.walkMode)exitWalking(false);return originalFlyTo(...args);};
  walking.addEventListener('click',async()=>{
    if(app.rig.walkMode){exitWalking();return;}
    const request=++walkRequest;
    const target=app.rig.controls.target;
    let selected=null;
    const destinations={basantapur:{zone:'kathmandu-core',near:[3.53,-.88]},pashupati:{zone:'pashupatinath',source:'PSP_Courtyard',near:[347,-61]},swayambhu:{zone:'swayambhu',source:'SWY_Stairs',near:[-106,-96]}};
    const destination=destinations[walkPlace.value];
    if(destination){
      walking.disabled=true;walkStatus.textContent='Preparing the walking destination…';
      try{
        const zone=await app.streamer.ensure(destination.zone);
        if(request!==walkRequest||!dialog.open)return;
        if(!zone||zone.state!=='loaded'){walkStatus.textContent='This destination could not load. Try again shortly.';return;}
        if(destination.source){selected=app.collision.findWalkStart(destination.source,destination.near);if(!selected){walkStatus.textContent='This walking surface is not ready yet. Please try again shortly.';return;}}
      }catch{walkStatus.textContent='This destination could not load. Try again shortly.';return;}
      finally{if(request===walkRequest)walking.disabled=false;}
    }
    const at=selected?[selected.x,selected.z]:destination?.near||[target.x,target.z];
    const open=selected?at:app.collision?.nearestOpen(at[0],at[1],3);
    if(!app.collision?.surfaceGrid.size){walkStatus.textContent='Walking surfaces are still loading. Please try again shortly.';return;}
    if(!open){walkStatus.textContent='No open walking space is available here yet. Try a nearby courtyard.';return;}
    orbitPose={position:app.camera.position.clone(),target:target.clone()};
    app.rig.cancelFlight();app.rig.autoOrbit=0;app.rig.walkMode=true;app.rig.controls.minDistance=.04;
    const y=(selected?.y??app.collision?.surfaceHeight(open[0],open[1])??app.terrain.heightAt(open[0],open[1]))+.15;app.camera.near=.008;app.camera.far=450;app.camera.updateProjectionMatrix();app.camera.position.set(open[0],y,open[1]);let heading=0,best=-1;const probe=app.camera.position.clone();for(let i=0;i<16;i++){const angle=i/16*Math.PI*2;let distance=0;for(let d=.1;d<=2;d+=.1){probe.set(open[0]+Math.cos(angle)*d,y,open[1]+Math.sin(angle)*d);if(!app.collision.walkClearSegment(app.camera.position,probe))break;distance=d;}if(distance>best){best=distance;heading=angle;}}target.set(open[0]+Math.cos(heading)*.35,y,open[1]+Math.sin(heading)*.35);app.camera.lookAt(target);store.emit('walking',true);walkHud.hidden=false;stopMovement();walking.textContent='Return to the aerial view';walkStatus.textContent='Walking view. Use W A S D or the arrow keys to move. Drag to look around.';dialog.close();canvas.focus();
  });
  const cameraBefore=app.camera.position.clone(),originalUpdate=app.rig.update.bind(app.rig);
  app.rig.update=delta=>{
    cameraBefore.copy(app.camera.position);if(panelOpen())stopMovement();originalUpdate(delta);
    if(app.rig.walkMode&&app.collision){
      const desired=app.camera.position.clone(),resolved=resolveWalk(app.collision,cameraBefore,desired);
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

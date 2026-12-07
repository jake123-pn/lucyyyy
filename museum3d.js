(() => {
  const MODEL = {
    lucy: 'media/human-lucy.glb',
    keane: 'media/human-keane.glb'
  };
  const artCaptions = [
    'Lucy, my favourite view', 'A little sunshine on the way', 'My clever girl, doing her thing',
    'The way your hand finds mine', 'Certified cutie behaviour', 'My favourite kind of cosy',
    'A moment I wish I could pause', 'Beautiful, as always', 'My favourite person, in her element'
  ];
  const artwork = [];
  const mixers = [];
  const keys = new Set();
  const clock = window.THREE ? new THREE.Clock() : null;
  let scene, camera, renderer, loader, lucy, keane, lucyMixer, keaneMixer, lucyActions, keaneActions;
  let live = false, cameraYaw = 0, cameraPitch = .22, activeArt = -1;
  let moveX = 0, moveZ = 0, lookPointer = null, pointerStart = null;
  let tourRequested = false, controlsReady = false, cinematic = null;
  const WORLD = { w: 54, d: 46 };
  const $ = id => document.getElementById(id);
  const say = (message, persistent = false) => {
    const el = $('walk-hint'); if (!el) return;
    el.textContent = message; el.classList.add('show');
    clearTimeout(say.timer); if (!persistent) say.timer = setTimeout(() => el.classList.remove('show'), 2800);
  };
  function material(color, roughness = .7, metalness = 0) {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness });
  }
  function addBox(parent, w, h, d, mat, x, y, z, cast = false, receive = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = receive; parent.add(mesh); return mesh;
  }
  function makeMuseum() {
    scene = new THREE.Scene(); scene.background = new THREE.Color('#151820');
    scene.fog = new THREE.Fog('#d9d6d1', 42, 88);
    camera = new THREE.PerspectiveCamera(54, 1, .1, 120);
    camera.position.set(0, 7.2, 22.4);
    camera.lookAt(0, 1.8, 15.3);
    camera.rotation.z = .055;
    renderer = new THREE.WebGLRenderer({ canvas: $('three-canvas'), antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.65));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.16;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    scene.add(new THREE.HemisphereLight('#fff2dc', '#5b514c', 2.0));
    const sun = new THREE.DirectionalLight('#fff1d8', 2.8); sun.position.set(-13, 22, 12); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -34; sun.shadow.camera.right = 34; sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30; sun.shadow.bias = -.00025; scene.add(sun);
    const fill = new THREE.DirectionalLight('#d9e2ff', .55); fill.position.set(16, 8, -15); scene.add(fill);
    const plaster = new THREE.MeshStandardMaterial({ color: '#e8e3da', roughness: .91 });
    const floorMat = new THREE.MeshStandardMaterial({ color: '#bcb7af', roughness: .22, metalness: .16 });
    const ceilingMat = material('#d0cbc2', .96);
    const trim = material('#82786d', .48, .2), brass = material('#b69a62', .28, .72), dark = material('#353331', .33, .3);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(WORLD.w, WORLD.d), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.y = 0; floor.receiveShadow = true; scene.add(floor);
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(WORLD.w, WORLD.d), ceilingMat); ceiling.rotation.x = Math.PI / 2; ceiling.position.y = 9.4; scene.add(ceiling);
    const wallH = 9.4, wallT = .55;
    addBox(scene, WORLD.w, wallH, wallT, plaster, 0, wallH/2, -WORLD.d/2, false);
    addBox(scene, WORLD.w, wallH, wallT, plaster, 0, wallH/2, WORLD.d/2, false);
    addBox(scene, wallT, wallH, WORLD.d, plaster, -WORLD.w/2, wallH/2, 0, false);
    addBox(scene, wallT, wallH, WORLD.d, plaster, WORLD.w/2, wallH/2, 0, false);
    // Long skirting, top cornice and recessed ceiling rails create a proper architectural scale.
    for (const z of [-WORLD.d/2+.32, WORLD.d/2-.32]) {
      addBox(scene, WORLD.w-.5, .28, .12, trim, 0, .38, z);
      addBox(scene, WORLD.w-.5, .16, .18, material('#f0ebe1', .5), 0, 8.45, z);
    }
    for (const x of [-WORLD.w/2+.32, WORLD.w/2-.32]) {
      addBox(scene, .12, .28, WORLD.d-.5, trim, x, .38, 0);
      addBox(scene, .18, .16, WORLD.d-.5, material('#f0ebe1', .5), x, 8.45, 0);
    }
    // Gallery ceiling rails and warm spot cans.
    for (const z of [-15, -5, 5, 15]) {
      addBox(scene, WORLD.w-4, .07, .08, dark, 0, 8.95, z);
      for (const x of [-18, -9, 0, 9, 18]) {
        const can = new THREE.Mesh(new THREE.CylinderGeometry(.14, .11, .25, 18), dark); can.position.set(x, 8.77, z); scene.add(can);
        const spot = new THREE.SpotLight('#fff0cf', 48, 15, Math.PI/7, .65, 1.4); spot.position.set(x, 8.62, z); spot.target.position.set(x, 2.2, z + (z < 0 ? 2 : -2)); scene.add(spot, spot.target);
      }
    }
    // Tall, quiet columns and benches make the room feel generous rather than like a box.
    for (const [x,z] of [[-18,-12],[18,-12],[-18,12],[18,12]]) {
      addBox(scene, 1.1, 8.5, 1.1, material('#ded9d0', .8), x, 4.25, z, true);
      addBox(scene, 1.38, .18, 1.38, material('#b7afa3', .55), x, .25, z, true);
      addBox(scene, 1.38, .16, 1.38, material('#b7afa3', .55), x, 8.35, z, true);
    }
    for (const z of [-9, 9]) {
      const bench = new THREE.Group(); scene.add(bench); bench.position.set(0,0,z);
      const wood = material('#6c5747', .4), bronze = material('#554c42', .36, .4);
      addBox(bench, 4.6,.16,.68,wood,0,.58,0,true); addBox(bench,4.6,.12,.18,wood,0,1.02,-.22,true);
      for(const x of [-1.8,1.8]) addBox(bench,.13,.56,.13,bronze,x,.28,0,true);
    }
    // A central anniversary installation, visible from across the hall.
    const plinth = new THREE.Group(); plinth.position.set(0,0,0); scene.add(plinth);
    addBox(plinth,4.4,.34,3.2,brass,0,.17,0,true); addBox(plinth,3.8,.28,2.8,material('#efe9dd',.28),0,.48,0,true);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05,.045,16,96), brass); ring.position.set(0,2.25,0); ring.rotation.x = Math.PI/2; ring.castShadow=true; plinth.add(ring);
    const heart = new THREE.Mesh(new THREE.OctahedronGeometry(.75,2), material('#b77078',.27,.3)); heart.scale.set(1,1,.6); heart.position.set(0,1.5,0); heart.castShadow=true; plinth.add(heart);
    const glow=new THREE.PointLight('#f2c8a8',8,9,2);glow.position.set(0,2.2,0);plinth.add(glow);
    // Nine generous, eye-level portrait exhibits around the entire room.
    const positions = [
      [-17,-WORLD.d/2+.34,0],[0,-WORLD.d/2+.34,0],[17,-WORLD.d/2+.34,0],
      [WORLD.w/2-.34,-10,-Math.PI/2],[WORLD.w/2-.34,10,-Math.PI/2],
      [17,WORLD.d/2-.34,Math.PI],[-17,WORLD.d/2-.34,Math.PI],
      [-WORLD.w/2+.34,10,Math.PI/2],[-WORLD.w/2+.34,-10,Math.PI/2]
    ];
    const texLoader=new THREE.TextureLoader(); 
    positions.slice(0,9).forEach((p,i)=>addArtwork(p[0],p[1],p[2],i,texLoader,brass,trim));
    // Soft exhibition light pools and a subtle doorway portal.
    const portal = new THREE.Group(); portal.position.set(0,0,WORLD.d/2-.3); scene.add(portal);
    addBox(portal,7,.18,.4,brass,0,3.8,0,true); addBox(portal,.18,7.6,.4,brass,-3.4,0,0,true); addBox(portal,.18,7.6,.4,brass,3.4,0,0,true);
    const curtain=new THREE.Mesh(new THREE.PlaneGeometry(6.5,7.2),new THREE.MeshBasicMaterial({color:'#161820',side:THREE.DoubleSide}));curtain.position.set(0,3.6,.24);portal.add(curtain);
    loader = new THREE.GLTFLoader();
    addHuman('lucy', MODEL.lucy, -.68, 13.5, 1.02);
    addHuman('keane', MODEL.keane, .18, 15.0, .98);
    resize(); window.addEventListener('resize',resize,{passive:true});
    bindControls(); renderer.setAnimationLoop(render);
  }
  function addArtwork(x,z,rotation,index,texLoader,brass,trim){
    const group=new THREE.Group(); group.position.set(x,4.25,z); group.rotation.y=rotation; scene.add(group);
    const w=3.1,h=3.8,depth=.22;
    addBox(group,w+.2,h+.2,depth,material('#493e31',.32,.55),0,0,0,true);
    addBox(group,w,h,.09,material('#e6dfd2',.8),0,0,.11,true);
    const frameMat=material('#ac8951',.25,.76);
    for(const [bx,by,bw,bh] of [[0,h/2,w,.13],[0,-h/2,w,.13],[-w/2,0,.13,h],[w/2,0,.13,h]])addBox(group,bw,bh,.11,frameMat,bx,by,.17,true);
    const image=new THREE.Mesh(new THREE.PlaneGeometry(w-.34,h-.42),new THREE.MeshStandardMaterial({color:'#f1ece5',roughness:.58}));image.position.set(0,.06,.174);group.add(image);
    texLoader.load(`media/photo-${String(index+1).padStart(2,'0')}.png`, texture=>{texture.encoding=THREE.sRGBEncoding;texture.anisotropy=renderer.capabilities.getMaxAnisotropy();image.material.map=texture;image.material.color.set('#ffffff');image.material.needsUpdate=true},undefined,()=>{});
    const plaque=makePlaque(index+1,artCaptions[index]);plaque.position.set(0,-h/2-.34,.19);group.add(plaque);
    group.userData.artIndex=index; group.userData.center=new THREE.Vector3(x,4.25,z); artwork.push(group);
  }
  function makePlaque(number,title){
    const c=document.createElement('canvas');c.width=512;c.height=96;const ctx=c.getContext('2d');ctx.fillStyle='#332f2b';ctx.fillRect(0,0,512,96);ctx.fillStyle='#c7aa72';ctx.font='500 18px Arial';ctx.textAlign='left';ctx.fillText(`MEMORY  ${String(number).padStart(2,'0')}`,22,34);ctx.fillStyle='#f1e9dc';ctx.font='italic 23px Georgia';ctx.fillText(title.slice(0,32),22,70);
    const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return new THREE.Mesh(new THREE.PlaneGeometry(2.8,.53),new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.DoubleSide}));
  }
  function addHuman(id,url,x,z,scale){
    const loading=$('walk-loading');
    loader.load(url,gltf=>{
      const root=new THREE.Group(); root.position.set(x,0,z); root.scale.setScalar(scale); root.rotation.y=Math.PI; scene.add(root);
      const model=gltf.scene; model.traverse(obj=>{if(obj.isMesh){obj.castShadow=true;obj.receiveShadow=true;if(obj.material){obj.material.side=THREE.FrontSide;obj.material.needsUpdate=true}}});root.add(model);
      const m=new THREE.AnimationMixer(model);const animations=gltf.animations;const find=name=>animations.find(a=>a.name.toLowerCase()===name)||animations.find(a=>a.name.toLowerCase().includes(name));
      const walk=find('walk'),idle=find('idle')||find('look_around');const actions={walk:walk?m.clipAction(walk):null,idle:idle?m.clipAction(idle):null};if(actions.idle)actions.idle.play();
      const label=makeLabel(id==='lucy'?'LUCY':'KEANE',id==='lucy'?'#b66378':'#647c9a');label.position.set(0,2.25,0);root.add(label);
      const person={root,mixer:m,actions,id};if(id==='lucy'){lucy=person;loading.dataset.lucy='ready'}else{keane=person;loading.dataset.keane='ready'}startTourCamera();
      if(loading.dataset.lucy==='ready'&&loading.dataset.keane==='ready'){loading.classList.add('done');setTimeout(()=>loading.remove(),500);say('Lucy is ready. You lead the walk; Keane follows.',true)}
    },xhr=>{if(id==='lucy'&&xhr.total)loading.querySelector('span').textContent=`Preparing Lucy’s walk · ${Math.round(xhr.loaded/xhr.total*100)}%`},err=>{console.error('3D character could not load',id,err);$('walk-loading').querySelector('span').textContent=window.location.protocol==='file:'?'This local file preview blocks 3D models. Use the hosted web link.':'The 3D people could not load. Check the connection and refresh.'});
  }
  function makeLabel(name,color){const c=document.createElement('canvas');c.width=384;c.height=112;const x=c.getContext('2d');x.fillStyle='#111820d9';x.beginPath();x.roundRect(20,16,344,78,30);x.fill();x.fillStyle=color;x.beginPath();x.arc(54,55,11,0,Math.PI*2);x.fill();x.fillStyle='#fff';x.font='600 38px Arial';x.fillText(name,82,69);const t=new THREE.CanvasTexture(c);return new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false}))}
  function addDir(mesh,position,rotation){mesh.position.set(...position);mesh.rotation.set(...rotation)}
  function resize(){if(!renderer||!camera)return;const canvas=renderer.domElement,rect=canvas.parentElement.getBoundingClientRect();renderer.setSize(rect.width,rect.height,false);camera.aspect=rect.width/rect.height;camera.fov=rect.width<650?62:54;camera.updateProjectionMatrix()}
  function bindControls(){
    window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();if(e.key==='Escape'&&$('memory-viewer')?.classList.contains('open')){closeMemory();return}if(!controlsReady)return;keys.add(e.key.toLowerCase());if(e.key.toLowerCase()==='e')viewNearby()},{passive:false});
    window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
    const joy=$('walk-joystick'),knob=$('walk-knob');let activeId=null;
    const joyMove=e=>{if(activeId!==e.pointerId)return;const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),max=r.width*.33,len=Math.min(max,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);knob.style.transform=`translate(${Math.cos(a)*len}px,${Math.sin(a)*len}px)`;moveX=Math.cos(a)*len/max;moveZ=-Math.sin(a)*len/max};
    joy.addEventListener('pointerdown',e=>{if(!controlsReady)return;activeId=e.pointerId;joy.setPointerCapture(activeId);joyMove(e)});joy.addEventListener('pointermove',joyMove);const joyUp=e=>{if(activeId!==e.pointerId)return;activeId=null;moveX=moveZ=0;knob.style.transform='translate(0,0)'};joy.addEventListener('pointerup',joyUp);joy.addEventListener('pointercancel',joyUp);
    const look=$('look-pad');look.addEventListener('pointerdown',e=>{if(!controlsReady)return;lookPointer=e.pointerId;pointerStart={x:e.clientX,y:e.clientY};look.setPointerCapture(lookPointer)});look.addEventListener('pointermove',e=>{if(lookPointer!==e.pointerId)return;const dx=e.clientX-pointerStart.x,dy=e.clientY-pointerStart.y;cameraYaw-=dx*.006;cameraPitch=THREE.MathUtils.clamp(cameraPitch+dy*.003,-.02,.72);pointerStart={x:e.clientX,y:e.clientY}});const lookEnd=e=>{if(e.pointerId===lookPointer)lookPointer=null};look.addEventListener('pointerup',lookEnd);look.addEventListener('pointercancel',lookEnd);
    document.querySelectorAll('[data-move]').forEach(btn=>{const k=btn.dataset.move;btn.addEventListener('pointerdown',e=>{if(!controlsReady)return;e.preventDefault();keys.add(k)});const up=()=>keys.delete(k);btn.addEventListener('pointerup',up);btn.addEventListener('pointercancel',up);btn.addEventListener('pointerleave',up)});
    $('memory-action').addEventListener('click',viewNearby);$('museum-fullscreen').addEventListener('click',toggleFullscreen);
    $('three-canvas').addEventListener('click',e=>{const rect=renderer.domElement.getBoundingClientRect(),mouse=new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),ray=new THREE.Raycaster();ray.setFromCamera(mouse,camera);const hits=ray.intersectObjects(artwork,true);if(hits.length){let node=hits[0].object;while(node&&!Number.isInteger(node.userData.artIndex))node=node.parent;if(node)openMemory(node.userData.artIndex)}});
  }
  function blend(person,isWalking,dt){if(!person?.actions.walk)return;const w=person.actions.walk,i=person.actions.idle;if(isWalking){if(!w.isRunning())w.reset().fadeIn(.22).play();if(i?.isRunning())i.fadeOut(.2)}else{if(!i?.isRunning())i?.reset().fadeIn(.3).play();if(w.isRunning())w.fadeOut(.2)}}
  function blocked(x,z){if(x<-WORLD.w/2+1||x>WORLD.w/2-1||z<-WORLD.d/2+1||z>WORLD.d/2-1)return true;const boxes=[{x:0,z:0,w:5.1,d:3.9},{x:-18,z:-12,w:1.7,d:1.7},{x:18,z:-12,w:1.7,d:1.7},{x:-18,z:12,w:1.7,d:1.7},{x:18,z:12,w:1.7,d:1.7},{x:0,z:-9,w:5.1,d:1.1},{x:0,z:9,w:5.1,d:1.1}];return boxes.some(b=>Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.d/2)}
function movePerson(person,dx,dz){const before=person.root.position.clone(),nx=before.x+dx,nz=before.z+dz;if(!blocked(nx,nz)){person.root.position.x=nx;person.root.position.z=nz}else{if(!blocked(nx,before.z))person.root.position.x=nx;if(!blocked(person.root.position.x,nz))person.root.position.z=nz}return person.root.position.distanceTo(before)>.0001}function viewNearby(){if(activeArt<0){say('Walk a little closer to a framed memory first 💗');return}openMemory(activeArt)}
  function cameraPose(){
    const target=new THREE.Vector3(lucy.root.position.x,1.38,lucy.root.position.z),distance=6.4,cp=Math.cos(cameraPitch);
    const position=new THREE.Vector3(target.x+Math.sin(cameraYaw)*distance*cp,target.y+2.0+Math.sin(cameraPitch)*distance,target.z+Math.cos(cameraYaw)*distance*cp);
    return {position,target};
  }
  function startMuseumTour(){
    tourRequested=true;controlsReady=false;keys.clear();moveX=moveZ=0;
    const message=$('walk-loading')?.querySelector('span');if(message)message.textContent='Preparing the people and memories…';
    startTourCamera();
  }
  function startTourCamera(){
    if(!tourRequested||!lucy||!keane||cinematic)return;
    tourRequested=false;
    const destination=cameraPose(),reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const endFov=window.innerWidth<650?62:54,museum=$('museum');
    museum?.classList.remove('tour-entering');void museum?.offsetWidth;museum?.classList.add('tour-entering');
    setTimeout(()=>museum?.classList.remove('tour-entering'),2800);
    cinematic={started:performance.now(),duration:reduce?500:2600,fromPosition:camera.position.clone(),toPosition:destination.position,fromTarget:new THREE.Vector3(0,1.8,15.3),toTarget:destination.target,fromFov:endFov+5,toFov:endFov,roll:.065};
    camera.fov=endFov+5;camera.updateProjectionMatrix();
  }
  function render(){
    if(!renderer||!scene)return;
    const dt=Math.min(clock.getDelta(),.05),locked=$('memory-viewer')?.classList.contains('open');
    if(cinematic){
      const c=cinematic,t=Math.min((performance.now()-c.started)/c.duration,1),ease=t*t*(3-2*t);
      camera.position.lerpVectors(c.fromPosition,c.toPosition,ease);
      camera.lookAt(new THREE.Vector3().lerpVectors(c.fromTarget,c.toTarget,ease));
      camera.rotation.z=c.roll*(1-ease)+Math.sin(Math.PI*ease)*.025;
      camera.fov=c.fromFov+(c.toFov-c.fromFov)*ease;camera.updateProjectionMatrix();
      if(t>=1){cinematic=null;controlsReady=true;keys.clear();moveX=moveZ=0;camera.rotation.z=0;say('The gallery is yours, Lucy. You lead; Keane follows. ♡',true)}
    }
    if(live&&controlsReady&&!locked){
      const fwd=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)+moveZ;
      const side=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+moveX;
      let vx=-Math.sin(cameraYaw)*fwd+Math.cos(cameraYaw)*side,vz=-Math.cos(cameraYaw)*fwd-Math.sin(cameraYaw)*side,mag=Math.hypot(vx,vz);
      if(mag>1){vx/=mag;vz/=mag}
      if(lucy){const moved=movePerson(lucy,vx*3.15*dt,vz*3.15*dt),moving=mag>.08&&moved;if(moving)lucy.root.rotation.y=Math.atan2(vx,vz);blend(lucy,moving,dt)}
      if(lucy&&keane){const dx=lucy.root.position.x-keane.root.position.x,dz=lucy.root.position.z-keane.root.position.z,dist=Math.hypot(dx,dz),gap=2.05;if(dist>gap){const step=Math.min(dist-gap,2.65*dt),moved=movePerson(keane,dx/dist*step,dz/dist*step);if(moved)keane.root.rotation.y=Math.atan2(lucy.root.position.x-keane.root.position.x,lucy.root.position.z-keane.root.position.z);blend(keane,moved,dt)}else blend(keane,false,dt)}
      if(lucy){const pose=cameraPose();camera.position.lerp(pose.position,1-Math.exp(-4.5*dt));camera.lookAt(pose.target)}
      updateNearby();
    }
    for(const p of mixers)p.mixer.update(dt);if(lucyMixer)lucyMixer.update(dt);if(keaneMixer)keaneMixer.update(dt);renderer.render(scene,camera);
  }
  function updateNearby(){if(!lucy)return;let best=Infinity,index=-1;artwork.forEach((a)=>{const d=lucy.root.position.distanceTo(a.userData.center);if(d<best){best=d;index=a.userData.artIndex}});if(best<5){activeArt=index;$('memory-action').classList.add('ready');$('memory-action').textContent=`VIEW MEMORY ${String(index+1).padStart(2,'0')}  ↗`;$('walk-nearby').textContent=`${artCaptions[index]} · ${best<2.7?'You’re right here':'Walk closer to look'}`}else{activeArt=-1;$('memory-action').classList.remove('ready');$('memory-action').textContent='FIND A MEMORY';$('walk-nearby').textContent='Explore the gallery with the controls'}}
  function toggleFullscreen(){const section=$('museum');if(!document.fullscreenElement)section.requestFullscreen?.().catch(()=>{});else document.exitFullscreen?.()}
  function init(){if(live)return;live=true;if(typeof THREE==='undefined'||!THREE.GLTFLoader){$('walk-loading').querySelector('span').textContent='Connect to the internet to load the 3D gallery engine.';return}makeMuseum()}
  window.initMuseum3D=init;window.startMuseumTour=startMuseumTour; window.viewNearby=viewNearby;window.toggleMuseumFullscreen=toggleFullscreen;
})();

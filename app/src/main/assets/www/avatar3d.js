import * as THREE from 'three';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.164.1/examples/jsm/loaders/GLTFLoader.js';

const canvas = document.getElementById('rumiCanvas');
if (canvas) {
  try {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(canvas.clientWidth || 360, canvas.clientHeight || 300, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 1.65, 7.4);
    camera.lookAt(0, 1.35, 0);
    scene.add(new THREE.HemisphereLight(0xdedbff, 0x30204d, 2.0));
    const key = new THREE.DirectionalLight(0xffffff, 2.7); key.position.set(3, 5, 5); scene.add(key);
    const rim = new THREE.PointLight(0x9c68ff, 18, 9); rim.position.set(-2, 2.8, -1); scene.add(rim);
    const pink = new THREE.PointLight(0xff72c7, 10, 7); pink.position.set(2, 1, 2); scene.add(pink);

    const avatar = new THREE.Group(); scene.add(avatar);
    const modelHolder = new THREE.Group(); scene.add(modelHolder);
    let modelMixer = null, modelClips = [], activeModelAction = null;
    const mouthMorphTargets = [], jawBones = [], facialMorphTargets = [], idleBones = [];
    let speechActive = false, speechBoundaryPulse = 0;
    function playModelAction(action) {
      if (!modelMixer || !modelClips.length) return;
      const keys = action === 'wave' ? ['wave','hello','greet'] :
        action === 'dance' || action === 'concert' ? ['dance','concert','perform'] :
        action === 'walk' ? ['walk','run'] :
        action === 'jump' ? ['jump'] : ['idle','stand'];
      const clip = modelClips.find(c => keys.some(k => c.name.toLowerCase().includes(k))) || modelClips[0];
      if (activeModelAction && activeModelAction.getClip() === clip) { activeModelAction.reset().play(); return; }
      if (activeModelAction) activeModelAction.fadeOut(0.18);
      activeModelAction = modelMixer.clipAction(clip);
      activeModelAction.reset().fadeIn(0.18).play();
    }
    const modelLoader = new GLTFLoader();
    modelLoader.load('./models/riya.glb', gltf => {
      const root = gltf.scene;
      const bounds = new THREE.Box3().setFromObject(root);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      const height = Math.max(size.y, 0.001);
      root.scale.setScalar(2.7 / height);
      root.position.set(-center.x * root.scale.x, -bounds.min.y * root.scale.y, -center.z * root.scale.z);
      modelHolder.add(root);
      // Collect facial morph targets and jaw bones exposed by the GLB.
      root.traverse(node => {
        if (node.isMesh && node.morphTargetDictionary && node.morphTargetInfluences) {
          for (const [name, index] of Object.entries(node.morphTargetDictionary)) {
            const lowerName = name.toLowerCase();
            if (/mouth|jaw|viseme|phoneme|lip|^v_/i.test(lowerName)) {
              mouthMorphTargets.push({ influences: node.morphTargetInfluences, name: lowerName, index });
            }
            if (/blink|eye.?close|eyes.?closed|smile|brow|eyebrow/i.test(lowerName)) {
              facialMorphTargets.push({ influences: node.morphTargetInfluences, name: lowerName, index });
            }
          }
        }
        if (node.isBone) {
          if (/jaw|mandible/i.test(node.name)) jawBones.push({ bone: node, baseX: node.rotation.x });
          if (/head|neck|spine2|spine_02|chest/i.test(node.name)) {
            idleBones.push({ bone: node, name: node.name.toLowerCase(), baseX: node.rotation.x, baseY: node.rotation.y, baseZ: node.rotation.z });
          }
        }
      });
      modelClips = gltf.animations || [];
      if (modelClips.length) {
        modelMixer = new THREE.AnimationMixer(root);
        playModelAction('idle');
      }
      avatar.visible = false;
      window.dispatchEvent(new CustomEvent('rumi-model-loaded', {detail:{animated:modelClips.length>0}}));
    }, undefined, error => {
      console.warn('Rumi GLB could not be loaded; using built-in 3D avatar.', error);
    });
    const mat = (color, roughness=.65, metalness=0) => new THREE.MeshStandardMaterial({color, roughness, metalness});
    const skin=mat(0xffd7c8), skinShade=mat(0xeeb6aa), hair=mat(0x542b91,.38), hairLight=mat(0x9c62db,.36), hairPink=mat(0xf18bc9,.38), dark=mat(0x17162f,.5), violet=mat(0x7746c6,.35,.18), lilac=mat(0xc2a5ff,.35,.1), white=mat(0xffffff,.3), iris=mat(0x493080,.25), boot=mat(0x20213f,.45,.15);
    function ball(parent, material, pos, scale, seg=32){const m=new THREE.Mesh(new THREE.SphereGeometry(1,seg,24),material);m.position.set(...pos);m.scale.set(...scale);parent.add(m);return m;}
    function capsule(parent, material, a, b, radius, r2=radius){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=new THREE.Vector3().subVectors(B,A);const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r2,radius,d.length(),16),material);mesh.position.copy(A).add(B).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());parent.add(mesh);ball(parent,material,a,[radius,radius,radius],16);ball(parent,material,b,[r2,r2,r2],16);return mesh;}
    // Legs, boots and a compact pop-stage outfit.
    capsule(avatar,dark,[-.23,.75,0],[-.25,.18,0],.105); capsule(avatar,dark,[.23,.75,0],[.25,.18,0],.105);
    ball(avatar,boot,[-.27,.1,.06],[.19,.11,.28]); ball(avatar,boot,[.27,.1,.06],[.19,.11,.28]);
    const skirt=new THREE.Mesh(new THREE.CylinderGeometry(.28,.48,.42,8),violet);skirt.position.y=1.08;avatar.add(skirt);
    ball(avatar,lilac,[0,1.32,0],[.36,.43,.22]);
    ball(avatar,skin,[0,1.92,0],[.47,.54,.39]);
    // Hair cap and long locks framing the face.
    ball(avatar,hair,[0,2.2,-.08],[.51,.43,.43]);
    const fringe1=new THREE.Mesh(new THREE.SphereGeometry(.25,24,16),hairLight);fringe1.position.set(-.23,2.19,.28);fringe1.scale.set(1,.7,.6);avatar.add(fringe1);
    const fringe2=new THREE.Mesh(new THREE.SphereGeometry(.23,24,16),hair);fringe2.position.set(.08,2.22,.31);fringe2.scale.set(1,.72,.55);avatar.add(fringe2);
    capsule(avatar,hair,[-.39,2.05,-.03],[-.52,1.15,-.08],.16,.1);
    capsule(avatar,hair,[.39,2.04,-.03],[.51,1.17,-.08],.16,.1);
    capsule(avatar,hairPink,[-.48,1.78,.01],[-.54,1.25,.0],.045,.025);
    // Face: large friendly eyes, brows, nose and animated mouth.
    const eyeL=ball(avatar,white,[-.18,1.99,.342],[.105,.14,.045]);const eyeR=ball(avatar,white,[.18,1.99,.342],[.105,.14,.045]);
    const pupilL=ball(avatar,iris,[-.17,1.98,.382],[.052,.08,.025]);const pupilR=ball(avatar,iris,[.19,1.98,.382],[.052,.08,.025]);
    ball(avatar,white,[-.185,2.02,.405],[.018,.025,.012]);ball(avatar,white,[.175,2.02,.405],[.018,.025,.012]);
    capsule(avatar,dark,[-.28,2.17,.34],[-.1,2.19,.35],.018);capsule(avatar,dark,[.1,2.19,.35],[.28,2.17,.34],.018);
    ball(avatar,skinShade,[0,1.88,.39],[.045,.035,.035]);
    const mouth=ball(avatar,mat(0x8c365e),[0,1.78,.38],[.07,.018,.022]);
    ball(avatar,mat(0xffa4bd),[-.31,1.83,.31],[.075,.035,.018]);ball(avatar,mat(0xffa4bd),[.31,1.83,.31],[.075,.035,.018]);
    // Hair ribbon and star accessory.
    ball(avatar,hairPink,[.42,2.42,-.02],[.13,.09,.1]);ball(avatar,lilac,[.49,2.42,.02],[.07,.07,.07]);
    // Arms are separate pivot groups so Rumi can wave.
    const leftArm=new THREE.Group();leftArm.position.set(-.34,1.58,0);avatar.add(leftArm);
    capsule(leftArm,skin,[0,0,0],[-.08,-.42,.02],.105,.085);ball(leftArm,skin,[-.1,-.49,.03],[.11,.12,.09]);
    const rightArm=new THREE.Group();rightArm.position.set(.34,1.58,0);avatar.add(rightArm);
    capsule(rightArm,skin,[0,0,0],[.1,-.42,.02],.105,.085);ball(rightArm,skin,[.12,-.49,.03],[.11,.12,.09]);
    // Outfit collar and luminous star badge.
    ball(avatar,lilac,[0,1.58,.24],[.13,.07,.045]);
    const star=new THREE.Mesh(new THREE.OctahedronGeometry(.105,0),mat(0xffd76b,.28,.25));star.position.set(0,1.35,.27);avatar.add(star);

    const floor=new THREE.Mesh(new THREE.CircleGeometry(1.35,48),new THREE.MeshBasicMaterial({color:0x7e5ce8,transparent:true,opacity:.13}));floor.rotation.x=-Math.PI/2;floor.position.y=.015;floor.scale.set(1.2,.7,1);scene.add(floor);
    let mode='idle',start=performance.now(),concertOn=false,mood='happy',blinkAt=0,blinkUntil=0;
    const clock=new THREE.Clock();
    const concertLights=[new THREE.PointLight(0xff4fa3,0,10),new THREE.PointLight(0x62d9ff,0,10),new THREE.PointLight(0xffd76b,0,10)];
    concertLights[0].position.set(-2,3,2);concertLights[1].position.set(2,2.5,-1);concertLights[2].position.set(0,4,1);
    concertLights.forEach(light=>scene.add(light));
    const stageRing=new THREE.Mesh(new THREE.TorusGeometry(1.05,.025,8,64),new THREE.MeshBasicMaterial({color:0xff8dcc,transparent:true,opacity:.0}));
    stageRing.rotation.x=Math.PI/2;stageRing.position.y=.035;scene.add(stageRing);
    function setAction(action,label){
      mode=action;start=performance.now();playModelAction(action);
      if(action==='concert'){concertOn=!concertOn;mode=concertOn?'concert':'idle';}
      if(label){const speech=document.getElementById('avatarSpeech');if(speech)speech.textContent=label;}
      window.dispatchEvent(new CustomEvent('rumi-action',{detail:{action:mode}}));
    }
    const controls=document.createElement('div');
    controls.className='rumi-avatar-controls';
    controls.style.cssText='position:absolute;left:8px;right:8px;bottom:34px;display:flex;justify-content:center;gap:5px;flex-wrap:wrap;z-index:3;pointer-events:auto';
    const controlStyle='border:1px solid #9b83e8;background:#211b4ddd;color:#fff;border-radius:20px;padding:6px 9px;font:700 10px system-ui;box-shadow:0 3px 12px #08051c88';
    [['wave','👋 Cześć'],['dance','💃 Taniec'],['walk','🚶 Chód'],['jump','⭐ Skok'],['concert','🎤 Koncert']].forEach(([action,label])=>{
      const button=document.createElement('button');button.type='button';button.textContent=label;button.style.cssText=controlStyle;
      button.addEventListener('click',()=>setAction(action,({wave:'Cześć! Hi superstar!',dance:'Let’s dance! 💜',walk:'Walk with me!',jump:'You can do it! ⭐',concert:'Welcome to the Rumi concert! 🎤'})[action]));
      controls.appendChild(button);
    });
    const wrap=canvas.parentElement;if(wrap){if(getComputedStyle(wrap).position==='static')wrap.style.position='relative';wrap.appendChild(controls);}
    function resize(){const w=canvas.clientWidth||360,h=canvas.clientHeight||300;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas); else window.addEventListener('resize',resize);resize();
    window.addEventListener('rumi-action',e=>{const d=e.detail||{};mode=d.action||'idle';start=performance.now();if(d.mood)mood=d.mood;if(d.text)document.getElementById('avatarSpeech').textContent=d.text;});
    window.addEventListener('rumi-speech',e=>{speechActive=!!(e.detail&&e.detail.active);if(speechActive){mode='talk';start=performance.now();}});
    window.addEventListener('rumi-speech-boundary',()=>{speechBoundaryPulse=1;});
    function animate(){
      requestAnimationFrame(animate);
      const delta=clock.getDelta(); if(modelMixer) modelMixer.update(delta);
      const t=clock.elapsedTime,p=(performance.now()-start)/1000;
      speechBoundaryPulse=Math.max(0,speechBoundaryPulse-delta*3.5);
      const lipLevel=speechActive?(0.12+0.58*(0.5+0.5*Math.sin(t*17))+0.22*speechBoundaryPulse):0;
      for(const target of mouthMorphTargets){
        const n=target.name;
        const isOpen=/mouth.?open|jaw.?open|viseme.?aa|viseme.?oh|phoneme.?aa|^v_open$|^v_lip_open$|jaw_open/i.test(n);
        const isWide=/viseme.?ee|viseme.?ih|mouth.?wide|^v_wide$|^v_dental_lip$|^v_affricate$/i.test(n);
        const isRound=/viseme.?ou|viseme.?oo|mouth.?pucker|mouth.?funnel|^v_tight_o$|^v_tight$|^v_explosive$/i.test(n);
        target.influences[target.index]=speechActive?(isOpen?lipLevel:isWide?lipLevel*.42:isRound?lipLevel*.28:0):0;
      }
      for(const jaw of jawBones) jaw.bone.rotation.x=jaw.baseX+(speechActive?lipLevel*.16:0);
      const baseBob=.035*Math.sin(t*2.2);
      if(t>blinkAt){blinkUntil=t+.13;blinkAt=t+2.2+Math.random()*2.8;}
      const blink=t<blinkUntil?.12:1;eyeL.scale.y=.14*blink;eyeR.scale.y=.14*blink;pupilL.scale.y=.08*blink;pupilR.scale.y=.08*blink;
      for(const face of facialMorphTargets){
        const n=face.name;
        if(/blink|eye.?close|eyes.?closed/i.test(n)) face.influences[face.index]=blink<1?1-blink:0;
        else if(/smile/i.test(n)) face.influences[face.index]=mood==='happy'||mood==='proud'?.55:0;
        else if(/brow|eyebrow/i.test(n)) face.influences[face.index]=mood==='surprised'||mood==='curious'?.35:0;
      }
      mouth.scale.x=mood==='surprised'?.045:mood==='proud'?.085:.07;
      mouth.position.y=mood==='curious'?1.765:1.78;
      avatar.position.y=baseBob;
      avatar.rotation.y=.08*Math.sin(t*.65);
      avatar.rotation.x=.018*Math.sin(t*1.4);
      leftArm.rotation.z=.05*Math.sin(t*1.7);rightArm.rotation.z=-.05*Math.sin(t*1.7);
      avatar.rotation.z=0;
      if(mode==='wave'){rightArm.rotation.z=-.3-Math.sin(p*10)*.65;if(p>2.3)mode='idle';}
      if(mode==='celebrate'){rightArm.rotation.z=-1.1;leftArm.rotation.z=1.1;avatar.rotation.z=.05*Math.sin(p*14);if(p>1.8){mode='idle';avatar.rotation.z=0;}}
      if(mode==='walk'){leftArm.rotation.z=.42*Math.sin(t*7);rightArm.rotation.z=-.42*Math.sin(t*7);avatar.position.y=.025+Math.abs(Math.sin(t*7))*.045;avatar.rotation.z=.025*Math.sin(t*7);}
      if(mode==='jump'){avatar.position.y=baseBob+Math.max(0,Math.sin(Math.min(p,1.1)*Math.PI))*0.58;leftArm.rotation.z=.95;rightArm.rotation.z=-.95;if(p>1.2)mode='idle';}
      if(mode==='dance'){const beat=t*7;avatar.position.y=.04+Math.abs(Math.sin(beat))*.12;avatar.rotation.z=.12*Math.sin(beat);avatar.rotation.y=.24*Math.sin(beat*.5);leftArm.rotation.z=.8*Math.sin(beat);rightArm.rotation.z=-.8*Math.sin(beat+Math.PI*.5);if(p>8){mode='idle';avatar.rotation.z=0;}}
      if(mode==='listen'||mood==='curious'){avatar.rotation.x=.075;avatar.rotation.z=.035;}
      if(mood==='surprised'&&mode==='idle'){mouth.scale.y=.07;}
      if(mode==='cheer'){leftArm.rotation.z=1.05+Math.sin(p*8)*.16;rightArm.rotation.z=-1.05-Math.sin(p*8)*.16;avatar.position.y=baseBob+Math.abs(Math.sin(p*7))*.12;if(p>2.8)mode='idle';}
      if(mode==='pose'){rightArm.rotation.z=-.85;leftArm.rotation.z=.25;avatar.rotation.y=.18;if(p>2.5){mode='idle';avatar.rotation.y=0;}}
      else if(mode!=='celebrate')avatar.rotation.x=.018*Math.sin(t*1.4);
      if(mode==='talk'){mouth.scale.y=.018+.055*Math.abs(Math.sin(t*12));}else mouth.scale.y=.018;
      // The imported GLB replaces the procedural avatar, so animate its holder too.
      // This fallback works even when the downloaded GLB contains no animation clips.
      modelHolder.position.y=.045*Math.sin(t*1.7);
      modelHolder.rotation.set(.012*Math.sin(t*.8),.075*Math.sin(t*.55),.012*Math.sin(t*.7));
      // Visible idle life: gentle breathing-like sway and small head/neck motion.
      for (const part of idleBones) {
        const head = /head/.test(part.name), neck = /neck/.test(part.name), torso = /spine|chest/.test(part.name);
        const amount = head ? 1 : neck ? .55 : .22;
        part.bone.rotation.x = part.baseX + amount * .018 * Math.sin(t * 1.15 + .35);
        part.bone.rotation.y = part.baseY + amount * .028 * Math.sin(t * .62 + .8);
        part.bone.rotation.z = part.baseZ + (head ? .018 : torso ? .006 : .01) * Math.sin(t * .48);
      }
      if(mode==='wave'){
        modelHolder.rotation.y=.12*Math.sin(p*8);
        modelHolder.rotation.z=.045*Math.sin(p*10);
      } else if(mode==='dance'){
        const beat=t*7;
        modelHolder.position.y=.04+Math.abs(Math.sin(beat))*.16;
        modelHolder.rotation.y=.28*Math.sin(beat*.5);
        modelHolder.rotation.z=.13*Math.sin(beat);
      } else if(mode==='walk'){
        modelHolder.position.y=.025+Math.abs(Math.sin(t*7))*.07;
        modelHolder.rotation.y=.12*Math.sin(t*7);
        modelHolder.rotation.z=.035*Math.sin(t*7);
      } else if(mode==='jump'){
        modelHolder.position.y=.025+Math.max(0,Math.sin(Math.min(p,1.1)*Math.PI))*.62;
        modelHolder.rotation.z=.035*Math.sin(p*9);
      } else if(mode==='concert'||mode==='cheer'||mode==='celebrate'){
        modelHolder.position.y=.04+Math.abs(Math.sin(p*7))*.13;
        modelHolder.rotation.y=.16*Math.sin(p*4);
        modelHolder.rotation.z=.055*Math.sin(p*12);
      } else if(mode==='pose'){
        modelHolder.rotation.y=.2;
        modelHolder.rotation.z=.025;
      } else if(mode==='listen'){
        modelHolder.rotation.x=.045;
        modelHolder.rotation.z=.025;
      } else if(mode==='talk'){
        modelHolder.position.y=.02+.012*Math.abs(Math.sin(t*12));
      }
      const concert=mode==='concert'||concertOn;
      concertLights.forEach((light,i)=>{light.intensity=concert?(8+5*Math.sin(t*4+i*2)):0;});
      stageRing.material.opacity=concert?.72:0;
      if(concert){stageRing.rotation.z=t*.45;rim.intensity=24+10*Math.sin(t*3);}
      else rim.intensity=18;
      renderer.render(scene,camera);
    }
    animate();
  } catch (err) {
    const ctx=canvas.getContext('2d');if(ctx){ctx.fillStyle='#d8caff';ctx.font='bold 16px sans-serif';ctx.textAlign='center';ctx.fillText('Rumi 3D potrzebuje WebGL',canvas.width/2,canvas.height/2);}
    console.warn('Rumi 3D initialization failed:',err);
  }
}

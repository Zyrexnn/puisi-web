// script.js
// Module-style JS. All libs loaded via CDN in HTML.
// Written to be standalone: open index.html in browser to run.

// -----------------------------
// Helpful utilities & constants
// -----------------------------
const $ = (sel, ctx=document) => ctx.querySelector(sel);
const $$ = (sel, ctx=document) => Array.from(ctx.querySelectorAll(sel));
const body = document.body;

// Theme state
let theme = 'dark'; // 'dark' or 'dawn'
const setTheme = (t) => {
  theme = t;
  body.setAttribute('data-theme', t === 'dark' ? 'dark' : 'light');
  if (t === 'dark') {
    body.classList.remove('bg-dawn-50');
    body.classList.add('bg-black');
  } else {
    body.classList.remove('bg-black');
    body.classList.add('bg-dawn-50');
  }
};

// -----------------------------
// INITIAL UI BINDINGS
// -----------------------------
const muteBtn = $('#mute-btn');
const revolutionBtn = $('#revolution-btn');
const themeBtn = $('#theme-toggle');
const typedIntro = $('#typed-intro');
const poemTitle = $('#poem-title');
const revolutionKey = 'R';
const muteKey = 'M';

// Accessibility: keyboard shortcuts
window.addEventListener('keydown', (e) => {
  const key = e.key.toUpperCase();
  if (key === muteKey) toggleMute();
  if (key === revolutionKey) triggerRevolution();
});

// -----------------------------
// PART I: GSAP Title Animation (retak & assemble)
// -----------------------------
gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

// Break title into letters for dramatic effect
function animateTitle() {
  const text = poemTitle.textContent.trim();
  poemTitle.innerHTML = '';
  // create spans per letter
  [...text].forEach((ch, i) => {
    const span = document.createElement('span');
    span.textContent = ch;
    span.style.display = 'inline-block';
    span.classList.add('title-char');
    span.setAttribute('aria-hidden', 'true');
    poemTitle.appendChild(span);
  });

  // initial jitter / cracked effect timeline
  const chars = poemTitle.querySelectorAll('.title-char');
  gsap.set(chars, {y: -40, opacity: 0.0, rotate: -8, filter: 'blur(1px)'});
  const tl = gsap.timeline();
  tl.to(chars, {
    duration: 1.5,
    y: (i)=> 0,
    opacity: 1,
    rotate: 0,
    stagger: 0.04,
    ease: 'expo.out',
    filter: 'blur(0px)',
  });

  // slight crack: randomly drop a few letters then rebuild them
  tl.to(chars, {
    duration: 0.6,
    y: "+=30",
    opacity: 0,
    stagger: { each: 0.06, from: "random", amount: 0.6 },
    ease: 'power2.in'
  }, '+=0.6');

  tl.to(chars, {
    duration: 0.9,
    y: 0,
    opacity: 1,
    stagger: 0.03,
    ease: 'elastic.out(1, 0.6)'
  }, '+=0.2');

  // gently pulse glow
  tl.to(poemTitle, { textShadow: '0 12px 40px rgba(139,0,0,0.16)', repeat: -1, yoyo: true, duration: 2 }, '+=1');
}

// -----------------------------
// PART II: Typed.js intro + GSAP stanza reveal logic
// -----------------------------
function setupTypedIntro() {
  const introText = "Sebuah nyanyian untuk tahta yang retak...";
  const typed = new Typed('#typed-intro', {
    strings: [introText],
    typeSpeed: 35,
    showCursor: false,
    onComplete: () => {
      // after typed, reveal stanzas with ScrollTrigger
      initStanzaAnimations();
    }
  });
}

// Stanza animations using GSAP + ScrollTrigger
function initStanzaAnimations() {
  const stanzas = $$('.stanza');
  stanzas.forEach((stz, idx) => {
    // initial state
    gsap.set(stz, {opacity: 0, y: 40, scale: 0.98});

    // create ScrollTrigger for each stanza
    gsap.to(stz, {
      scrollTrigger: {
        trigger: stz,
        start: 'top 80%',
        toggleActions: 'play none none reverse'
      },
      duration: 0.9,
      opacity: 1,
      y: 0,
      scale: 1,
      ease: 'power3.out',
      onStart: () => stanzaPulse(stz)
    });
  });

  // keywords vibration & color change timeline
  const keywords = $$('.keyword');
  keywords.forEach(k => {
    const tl = gsap.timeline({paused: true});
    tl.to(k, {duration: 0.08, x: '+=3', yoyo: true, repeat: 5, ease: 'rough({strength:8, points:20,template:linear})'});
    tl.to(k, {color: '#ff0000', duration: 0.2}, '<');
    k._vib = tl;

    // on hover, trigger
    k.addEventListener('mouseenter', () => k._vib.restart());
  });

  // ScrollTrigger: when a stanza is in view, trigger keyword vibe for that stanza
  stanzas.forEach(stz => {
    const kIn = stz.querySelectorAll('.keyword');
    if (kIn.length) {
      gsap.to({}, {
        scrollTrigger: {
          trigger: stz,
          start: 'top 75%',
          onEnter: () => kIn.forEach(k => k._vib && k._vib.restart())
        }
      });
    }
  });
}

// small pulse when stanza appears
function stanzaPulse(el) {
  gsap.fromTo(el, {filter: 'hue-rotate(0deg)'}, {duration: 0.6, filter: 'hue-rotate(-6deg)', yoyo: true, repeat: 1});
}

// -----------------------------
// PART III: THREE.JS — throne 3D + crumble animations
// -----------------------------
let renderer, scene, camera, throneGroup, controls, clock;
const threeContainer = $('#three-container');

function initThree() {
  const width = window.innerWidth;
  const height = window.innerHeight;

  // scene & camera
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
  camera.position.set(0, 1.6, 5);

  // renderer
  renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  threeContainer.appendChild(renderer.domElement);

  // lights
  const ambient = new THREE.AmbientLight(0x2b1b2b, 0.6);
  scene.add(ambient);
  const dir = new THREE.DirectionalLight(0x8b0000, 1.2);
  dir.position.set(5, 10, 7);
  scene.add(dir);

  // throne: assembled from boxes + cylinders to form stylized throne
  throneGroup = new THREE.Group();
  const matWood = new THREE.MeshStandardMaterial({color: 0x2b0b0b, roughness: 1.0, metalness: 0.05});
  const matRust = new THREE.MeshStandardMaterial({color: 0x4b0f0f, roughness: 1.0, metalness: 0.2});

  // seat
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 1.8), matWood);
  seat.position.set(0, 0.3, 0);
  throneGroup.add(seat);

  // backrest (tall, with cracks simulated by tiny geometry)
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 0.6), matRust);
  back.position.set(0, 1.8, -0.6);
  throneGroup.add(back);

  // armrests
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 1.8), matWood);
  armL.position.set(-1.1, 0.45, 0);
  const armR = armL.clone();
  armR.position.x = 1.1;
  throneGroup.add(armL, armR);

  // pillars / finials
  for (let i = -1; i <=1; i+=2) {
    const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.6, 10), matRust);
    fin.position.set(i*1.15, 1.05, -0.9);
    throneGroup.add(fin);
  }

  // scattered "bone-like" pieces to imply tahta dari tulang rakyat
  const boneMat = new THREE.MeshStandardMaterial({color: 0xefe6d6, roughness: 0.9});
  for (let i = 0; i < 8; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.12), boneMat);
    b.position.set((Math.random()-0.5)*2.8, Math.random()*0.6 - 0.2, (Math.random()-0.6)*1.2);
    b.rotation.set(Math.random()*1, Math.random()*2, Math.random()*2);
    throneGroup.add(b);
  }

  // initial throne transform
  throneGroup.position.set(0, -0.6, -1.2);
  throneGroup.scale.set(0.95,0.95,0.95);
  scene.add(throneGroup);

  // dust/blood particle system via Points
  const particlesCount = 300;
  const positions = new Float32Array(particlesCount * 3);
  for (let i = 0; i < particlesCount; i++) {
    positions[i*3] = (Math.random()-0.5) * 8;
    positions[i*3+1] = (Math.random()-0.2) * 4;
    positions[i*3+2] = (Math.random()-0.5) * 6 - 1;
  }
  const pGeom = new THREE.BufferGeometry();
  pGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const pMat = new THREE.PointsMaterial({ color: 0x8b0000, size: 0.05, opacity: 0.7, transparent: true });
  const points = new THREE.Points(pGeom, pMat);
  scene.add(points);

  // Controls for subtle user interaction (mouse rotate)
  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableZoom = true;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.12;
  controls.minDistance = 2.5;
  controls.maxDistance = 10;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;

  // clock for animations
  clock = new THREE.Clock();

  // resize handler
  window.addEventListener('resize', onWindowResize);

  // render loop
  animateThree();
}

function animateThree() {
  const dt = clock.getDelta();
  const t = clock.elapsedTime;

  // gentle rotation and bob for throne
  throneGroup.rotation.y = Math.sin(t * 0.2) * 0.06;
  throneGroup.position.y = -0.6 + Math.sin(t * 0.6) * 0.02;

  // particle drift upwards slowly
  scene.traverse((obj) => {
    if (obj.isPoints) {
      const pos = obj.geometry.attributes.position.array;
      for (let i=1;i<pos.length;i+=3) {
        pos[i] += Math.sin(t*0.6 + i) * 0.0006 + 0.0006;
        if (pos[i] > 4.5) pos[i] = -1.5;
      }
      obj.geometry.attributes.position.needsUpdate = true;
    }
  });

  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animateThree);
}

function onWindowResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

// Three.js effect: crumble / explode throne
function explodeThrone() {
  // break some child meshes into animated pieces
  const pieces = [];
  throneGroup.traverse((m) => {
    if (m.isMesh) {
      // for simplicity, duplicate small fragments from geometry bounding box points
      const num = Math.random() > 0.7 ? 8 : 3;
      for (let i=0;i<num;i++) {
        const geom = m.geometry.clone();
        const mat = m.material.clone();
        const mesh = new THREE.Mesh(geom, mat);
        mesh.position.copy(m.getWorldPosition(new THREE.Vector3()));
        mesh.quaternion.copy(m.getWorldQuaternion(new THREE.Quaternion()));
        mesh.scale.copy(m.getWorldScale(new THREE.Vector3()));
        scene.add(mesh);
        pieces.push(mesh);
      }
    }
  });

  // remove throne main group (hide)
  throneGroup.visible = false;

  // animate pieces outward with GSAP
  pieces.forEach((p, i) => {
    const dir = new THREE.Vector3((Math.random()-0.5)*6, Math.random()*4+1, (Math.random()-0.5)*6);
    gsap.to(p.position, {
      x: p.position.x + dir.x,
      y: p.position.y + dir.y,
      z: p.position.z + dir.z,
      duration: 1.8 + Math.random(),
      ease: "power4.out",
      onComplete: () => {
        // fade out
        gsap.to(p.material, {opacity: 0, duration: 0.8, onComplete: ()=> scene.remove(p)});
        p.material.transparent = true;
      }
    });
    // rotate pieces
    gsap.to(p.rotation, {x: Math.random()*8, y: Math.random()*8, z: Math.random()*8, duration: 2.5, ease: 'expo.out'});
  });

  // add burst of particles / light
  flashDawnLight();
}

// Ending epic dawn fade
function flashDawnLight() {
  const overlay = $('#ending-overlay');
  overlay.classList.remove('hidden');
  gsap.timeline()
    .to('#dawn-light', {opacity: 0.9, duration: 1.6, ease: 'power2.inOut'})
    .to('#ending-text h2', {opacity: 1, duration: 1.2, ease: 'power3.out'}, '-=0.6')
    .to('#dawn-light', {opacity: 0.0, duration: 1.4, delay: 3, onComplete: ()=> overlay.classList.add('hidden')});
}

// -----------------------------
// PART IV: Particles.js overlay config
// -----------------------------
function initParticles() {
  /* particles.js config — smoky + red specks */
  particlesJS('particles-js', {
    "particles": {
      "number": { "value": 80, "density": { "enable": true, "value_area": 800 } },
      "color": { "value": ["#8B0000", "#4b0b0b", "#ffffff"] },
      "shape": { "type": "circle" },
      "opacity": {
        "value": 0.12,
        "random": true,
        "anim": { "enable": true, "speed": 0.6, "opacity_min": 0.02, "sync": false }
      },
      "size": { "value": 3, "random": true },
      "move": { "enable": true, "speed": 0.6, "direction": "top", "random": true, "out_mode": "out" }
    },
    "interactivity": { "detect_on": "canvas", "events": { "onhover": { "enable": false }, "onclick": { "enable": false } } },
    "retina_detect": true
  });
}

// -----------------------------
// PART V: Howler.js audio (procedural ambient created with OfflineAudioContext -> WAV blob)
// -----------------------------
let howl;
let isMuted = false;

async function createAmbientBufferWav() {
  // Create an OfflineAudioContext to render a few seconds ambient with noise & low drones.
  const sampleRate = 44100;
  const duration = 12; // loop length in seconds
  const offline = new OfflineAudioContext(2, sampleRate * duration, sampleRate);

  // create some layered oscillators
  const osc1 = offline.createOscillator();
  osc1.type = 'sine';
  osc1.frequency.value = 40; // low drone

  const gain1 = offline.createGain();
  gain1.gain.value = 0.16;

  osc1.connect(gain1).connect(offline.destination);

  const osc2 = offline.createOscillator();
  osc2.type = 'sawtooth';
  osc2.frequency.value = 120;
  const gain2 = offline.createGain();
  gain2.gain.value = 0.03;
  osc2.connect(gain2).connect(offline.destination);

  // noise for wind: create buffer source filled with noise
  const bufferSize = sampleRate * duration;
  const noiseBuffer = offline.createBuffer(1, bufferSize, sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i=0;i<bufferSize;i++) data[i] = (Math.random()*2-1) * 0.2;
  const noiseSrc = offline.createBufferSource();
  noiseSrc.buffer = noiseBuffer;
  const noiseGain = offline.createGain();
  noiseGain.gain.value = 0.08;
  noiseSrc.connect(noiseGain).connect(offline.destination);

  // reverb-ish via convolver (simple trick: use a decaying noise buffer)
  const reverbBuf = offline.createBuffer(2, sampleRate * 2.0, sampleRate);
  for (let ch=0;ch<2;ch++) {
    const channelData = reverbBuf.getChannelData(ch);
    for (let i=0;i<channelData.length;i++) {
      channelData[i] = (Math.random()*2-1) * Math.pow(1 - i/channelData.length, 2.2) * 0.3;
    }
  }
  const convolver = offline.createConvolver();
  convolver.buffer = reverbBuf;

  const revGain = offline.createGain();
  revGain.gain.value = 0.35;

  // route some of noise through convolver into destination
  noiseGain.connect(convolver);
  convolver.connect(revGain).connect(offline.destination);

  // start sources
  osc1.start(0);
  osc2.start(0);
  noiseSrc.start(0);

  // render
  const rendered = await offline.startRendering();

  // encode to WAV
  function encodeWAV(audioBuffer) {
    const numChan = audioBuffer.numberOfChannels;
    const sampleRate = audioBuffer.sampleRate;
    const length = audioBuffer.length * numChan * 2 + 44;
    const buffer = new ArrayBuffer(length);
    const view = new DataView(buffer);
    let offset = 0;
    const writeString = (s) => { for (let i=0;i<s.length;i++) view.setUint8(offset++, s.charCodeAt(i)); };
    // RIFF header
    writeString('RIFF'); view.setUint32(offset, 36 + audioBuffer.length * numChan * 2, true); offset +=4;
    writeString('WAVE'); writeString('fmt '); view.setUint32(offset, 16, true); offset +=4;
    view.setUint16(offset, 1, true); offset +=2; // PCM
    view.setUint16(offset, numChan, true); offset +=2;
    view.setUint32(offset, sampleRate, true); offset +=4;
    view.setUint32(offset, sampleRate * numChan * 2, true); offset +=4;
    view.setUint16(offset, numChan * 2, true); offset +=2;
    view.setUint16(offset, 16, true); offset +=2;
    writeString('data'); view.setUint32(offset, audioBuffer.length * numChan * 2, true); offset +=4;

    // write interleaved
    const interleaved = new Float32Array(audioBuffer.length * numChan);
    for (let i=0;i<audioBuffer.length;i++) {
      for (let ch=0;ch<numChan;ch++) {
        interleaved[i*numChan + ch] = audioBuffer.getChannelData(ch)[i];
      }
    }
    let index = 0;
    for (let i=0;i<interleaved.length;i++, index+=2) {
      const s = Math.max(-1, Math.min(1, interleaved[i]));
      view.setInt16(44 + i*2, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }
    return new Blob([view], {type: 'audio/wav'});
  }

  const blob = encodeWAV(rendered);
  return URL.createObjectURL(blob);
}

async function initHowlerAmbient() {
  const wavUrl = await createAmbientBufferWav();
  howl = new Howl({
    src: [wavUrl],
    loop: true,
    volume: 0.55,
    onloaderror: (id, err) => {
      console.warn('Howler load error', err);
    }
  });
  // Autoplay attempt: modern browsers require user gesture. We attempt to play, but it's fine if blocked.
  try { await howl.play(); } catch(e) { /* blocked by browser — user must interact */ }
  isMuted = false;
  updateMuteButton();
}

function toggleMute() {
  if (!howl) return;
  isMuted = !isMuted;
  howl.mute(isMuted);
  updateMuteButton();
}

function updateMuteButton() {
  muteBtn.textContent = isMuted ? '🔈 Muted (M)' : '🔊 Audio (M)';
  muteBtn.setAttribute('aria-pressed', isMuted ? 'true' : 'false');
}

// -----------------------------
// PART VI: Revolution button + global animation trigger
// -----------------------------
function triggerRevolution() {
  // Visual shake of screen
  gsap.fromTo('body', {y:0}, {y: -12, duration: 0.08, yoyo:true, repeat: 12, ease: 'power4.inOut', onComplete: ()=>{
    gsap.to('body', {y:0, duration: 0.2});
  }});

  // animate "blood flow" across poem
  gsap.to('.emph', {color: '#fff2f2', duration: 0.6, yoyo: true, repeat: 3});
  gsap.to('.stanza', {boxShadow: '0 30px 80px rgba(139,0,0,0.24)', duration: 0.9, yoyo: true, repeat: 2});

  // trigger three.js throne explode
  explodeThrone();

  // increase audio intensity slightly (if available)
  if (howl) {
    gsap.to({}, {
      duration: 0.1,
      onStart() {
        howl.volume(Math.min(1.0, howl.volume() + 0.08));
      },
      onComplete() {
        // return to base volume over time
        gsap.to({}, {duration: 5.4, onStart: ()=> howl.volume(0.55), ease:'power2.out'});
      }
    });
  }
}

// bind buttons
muteBtn.addEventListener('click', toggleMute);
revolutionBtn.addEventListener('click', triggerRevolution);
themeBtn.addEventListener('click', () => {
  setTheme(theme === 'dark' ? 'dawn' : 'dark');
  themeBtn.textContent = theme === 'dark' ? 'Fajar / Malam' : 'Fajar / Malam';
});

// keyboard ARIA helpful tips
muteBtn.addEventListener('keyup', (e)=> { if (e.key === 'Enter') toggleMute();});
revolutionBtn.addEventListener('keyup', (e)=> { if (e.key === 'Enter') triggerRevolution();});

// -----------------------------
// PART VII: Scroll end detection -> epic ending
// -----------------------------
function setupScrollEndTrigger() {
  // detect when user reaches near bottom of document
  window.addEventListener('scroll', () => {
    const nearBottom = (window.innerHeight + window.scrollY) >= (document.body.offsetHeight - 80);
    if (nearBottom) {
      // only trigger once
      if (!window._endingTriggered) {
        window._endingTriggered = true;
        triggerEndingSequence();
      }
    }
  });
}

function triggerEndingSequence() {
  // gentle cinematic: increase ambient, reveal dawn (but keep it thematic)
  if (howl) gsap.to({}, {duration: 0.8, onStart: ()=> howl.volume(1.0)});
  flashDawnLight();
  // Slowly dissolve remaining UI for cinematic finish
  gsap.to('header, footer, #poem', {opacity: 0.06, duration: 6, ease: 'power1.out'});
}

// -----------------------------
// PART VIII: Init sequence
// -----------------------------
async function init() {
  setTheme('dark');
  animateTitle();
  setupTypedIntro();
  initParticles();
  initThree();
  await initHowlerAmbient(); // attempt to create & play ambient audio
  setupScrollEndTrigger();

  // small accessibility improvement: focus first stanza
  const firstStanza = document.querySelector('.stanza');
  if (firstStanza) firstStanza.setAttribute('tabindex', '0');

  // friendly hint in console
  console.log('Puisi Interaktif siap — silakan tekan (M) untuk mute, (R) untuk revolusi.');
}

init().catch(err => {
  console.error('Inisialisasi gagal:', err);
  // degrade gracefully
  initParticles();
  animateTitle();
  setupTypedIntro();
  initThree();
});

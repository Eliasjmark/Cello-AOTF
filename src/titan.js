import { form } from './anatomy.js';
import { basalt, fissures } from './basalt.js';
// En försvagad titan: fortfarande enorm, men förkrympt efter kriget mot gudarna.
// Utan reliker går den inte att skada. Brutna kedjor från fängelset djupt i jorden hänger kvar.
import * as THREE from 'three';
import { mergeRigid } from './geom.js';

const RADIUS = 1.7;
// Smygandet i prologen: hur långt och hur brett titanen ser
export const SEE_RANGE = 15.5, SEE_HALF = 0.55;

// "?" och "!" ovanför titanens huvud när den anar eller ser Cello
function alertSprite() {
  const mk = (ch, col) => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.font = 'bold 56px Cinzel, Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 8;
    g.strokeStyle = '#1a0a04';
    g.strokeText(ch, 32, 34);
    g.fillStyle = col;
    g.fillText(ch, 32, 34);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const q = mk('?', '#ffd27a'), ex = mk('!', '#ff5a3a');
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: q, transparent: true, depthTest: false, fog: false }));
  sp.renderOrder = 22;
  sp.scale.setScalar(1.4);
  sp.visible = false;
  sp.userData = { q, ex };
  return sp;
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

export function buildTitan(o = {}) {
  const lam = (c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true });
  const M = { stone: lam(o.stone ?? 0x3a3634), dark: lam(o.dark ?? 0x24211f), crown: lam(0x5e5238), chain: lam(0x55525a) };
  fissures(M.stone);
  M.chain.metalness=.88;M.chain.roughness=.39;
  M.crown.metalness=.71;M.crown.roughness=.48;
  const glow = new THREE.MeshBasicMaterial({ color: 0xffa860 });
  const eye = new THREE.MeshBasicMaterial({ color: 0xfff0c0 });
  const B = (w, h, d, m, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(m===M.stone||m===M.dark?basalt(w,h,d):new THREE.BoxGeometry(w,h,d), m);
    mesh.position.set(x, y, z);
    return mesh;
  };
  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 2.4;
  root.add(hips);
  const leg = (s) => {
    const g = new THREE.Group();
    g.position.set(0.8 * s, 0, 0);
    const limb=new THREE.Mesh(form(1.26,2.38,1.31,[.78,1,.85,.77,1,.97,.86,.75],.071),M.stone);
    limb.position.set(-.07*s,-.93,0);g.add(limb);
    g.add(B(.98,.76,.74,M.dark,0,-1.23,.38));
    g.add(B(1.2, 0.5, 1.6, M.dark, 0, -2.15, 0.2));

    hips.add(g);
    return g;
  };
  const torso = new THREE.Group();
  torso.rotation.x = 0.25;
  hips.add(torso);
  const sternum=new THREE.Mesh(form(3.21,3.55,2.04,[.82,.74,.71,.83,1,1.08,.94,.72],.066),M.stone);
  sternum.position.y=1.09;torso.add(sternum);
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const plate=B(1.23-i*.094,.64,.64,M.dark,s*(1.16-i*.123),2.27-i*.47,.49);
      plate.rotation.z=s*(-.48+i*.16);torso.add(plate);
    }
    for(let i=0;i<6;i++)torso.add(B(.55,.55,.72,M.stone,s*(.42+.18*i),2.24-.058*i,.75));
  }
  torso.add(B(2.4, 0.9, 1.4, M.dark, 0, 2.5, -0.3));
  [-1, 1].forEach((s) => torso.add(B(1.2, 0.6, 1.4, M.dark, 1.5 * s, 2.25, 0)));
  const heart=new THREE.Mesh(new THREE.IcosahedronGeometry(.29,1),glow);
  heart.position.set(0,1.58,1.17);
  torso.add(heart);
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const rib=B(1.37-i*.083,.52,.62,M.dark,(.79-.071*i)*side,2.1-i*.46,.74);
      rib.rotation.z=side*(.29-i*.08);
      torso.add(rib);
    }
    for(let i=0;i<4;i++){
      const crag=B(.71,.91+.2*i,.79,M.stone,side*(1.46+i*.18),2.35,.32-.26*i);
      crag.rotation.z=-side*(.5+.18*i);
      torso.add(crag);
    }
  }
  const head = new THREE.Group();
  head.position.set(0, 2.69, .81);head.scale.setScalar(1.21);
  head.add(B(1.1, 1.1, 1.1, M.stone, 0, 0.3, 0));
  head.add(B(0.9, 0.35, 0.5, M.dark, 0, -0.2, 0.35));
  head.add(B(0.22, 0.12, 0.04, eye, -0.25, 0.35, 0.56));
  head.add(B(0.22, 0.12, 0.04, eye, 0.25, 0.35, 0.56));
  for(const side of [-1,1]){
    const brow=B(.67,.18,.32,M.dark,side*.26,.48,.51);
    brow.rotation.z=side*.28;
    head.add(brow);
    head.add(B(.4,.42,.3,M.dark,side*.39,.07,.45));
    for(let i=0;i<3;i++)head.add(B(.097,.24,.14,M.stone,side*(i+.48)*.118,-.12,.6));
  }
  head.add(B(.16,.42,.32,M.stone,0,.21,.56));
  eye.color.multiplyScalar(5);
  for (let i = 0; i < 5; i++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 4), M.crown);
    c.position.set(-0.4 + i * 0.2, 0.98 + (i === 2 ? 0.1 : 0), -0.1);
    head.add(c);
  }
  torso.add(head);
  const arm = (s) => {
    const g = new THREE.Group();
    g.position.set(1.85 * s, 2.0, 0);
    const arm=new THREE.Mesh(form(1.28,3.12,1.43,[.76,1,1.17,.71,.79,.96,1.17,.91],.075),M.stone);
    arm.position.y=-1.24;g.add(arm);
    for(let i=0;i<5;i++){
      const flake=B(.74-i*.039,.94,.95,M.dark,.43*s,-.15-i*.48,.18);
      flake.rotation.z=-s*(i<2?.53:-.4);g.add(flake);
    }
    g.add(B(1.57,1.4,1.69,M.stone,-s*.05,.03,0));
    g.add(B(1.3, 1.2, 1.3, M.dark, 0, -3.0, 0));

    // Brutna kedjor från fängelset
    for(let k=0;k<6;k++){
      const link=new THREE.Mesh(new THREE.TorusGeometry(.113,.041,6,10),M.chain);
      link.rotation.y=k%2?1.31:.12;link.scale.y=1.38;
      link.position.set(s*.48,-2.16-k*.238,.68);
      g.add(link);
    }
    for(let i=0;i<4;i++)g.add(B(.28,.65,.39,M.stone,(i-1.5)*.29,-3.39,.39));
    torso.add(g);
    return g;
  };
  const armL = arm(-1), armR = arm(1);
  const legL = leg(-1), legR = leg(1);
  return { root, hips, torso, head, armL, armR, legL, legR, glow, eye, M };
}

export function ring(r0, r1, a0 = 0, len = Math.PI * 2) {
  const g = new THREE.RingGeometry(r0, r1, 40, 1, a0, len);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
    color: 0xff7a2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide,
  }));
  m.renderOrder = 3;
  // En osynlig ring (opacitet 0) ska inte kosta någon ritning
  Object.defineProperty(m, 'visible', { get() { return this.material.opacity > 0.004; }, set() {} });
  return m;
}

export class Titan {
  constructor(scene, home, groundAt) {
    this.model = buildTitan();
    mergeRigid(this.model.root);
    scene.add(this.model.root);
    this.home = home.clone();
    this.pos = home.clone();
    this.groundAt = groundAt;
    this.facing = 1.2;
    this.state = 'idle';
    this.st = 0;
    this.t = 0;
    this.roarT = 3;
    this.roaring = 0;
    this.attack = null;
    this.cooldown = 1.5;
    this.fightT = 0;
    this.clangToast = false;
    this.chestPos = new THREE.Vector3();
    this.radiusBig = 4; // kameran backar vid lock-on
    this.slamRing = ring(2.5, 2.9);
    this.sweepArc = ring(1.6, 7.6, 0, 2.6);
    this.wave = ring(0.2, 0.6);
    // Synfältet när titanen letar efter Cello (en röd solfjäder på marken)
    this.cone = ring(0.8, SEE_RANGE, -Math.PI / 2 - SEE_HALF, SEE_HALF * 2);
    this.cone.material.color.set(0xff3a1a);
    this.alert = alertSprite();
    scene.add(this.slamRing, this.sweepArc, this.wave, this.cone, this.alert);
    this.los = null; // (från, till) → sant om inget skymmer (sätts av berättelsen)
    this.aware = 0;
    this.seen = false;
    this.spotted = false;
    this.waveT = -1;
    this.onImpact = null; // (kind, pos)
    this.onRoar = null;
    this.onClang = null;
  }

  get targetable() {
    return this.state === 'fight';
  }

  get chest() {
    return this.chestPos.set(this.pos.x, this.pos.y + 4.2, this.pos.z);
  }

  reset() {
    this.pos.copy(this.home);
    this.state = 'idle';
    this.st = 0;
    this.attack = null;
    this.cooldown = 1.5;
    this.fightT = 0;
    this.model.root.visible = true;
    this.model.root.rotation.set(0, this.facing, 0);
    this.slamRing.material.opacity = 0;
    this.sweepArc.material.opacity = 0;
  }

  // Prologen, om Cello bär Maren: titanen går fram och tillbaka längs muren och spanar över torget
  search(path) {
    this.state = 'search';
    this.st = 0;
    this.path = path;
    this.pi = 0;
    this.pauseT = 1.5;
    this.lookBase = path[path.length - 1].look;
    this.aware = 0;
    this.seen = false;
    this.spotted = false;
    this.attack = null;
    const p = path[path.length - 1];
    this.pos.set(p.x, p.y, p.z);
    this.facing = p.look;
  }

  canSee(player) {
    const dx = player.feet.x - this.pos.x, dz = player.feet.z - this.pos.z, d = Math.hypot(dx, dz);
    if (d > SEE_RANGE || Math.abs(wrap(Math.atan2(dx, dz) - this.facing)) > SEE_HALF + 0.04) return false;
    if (!this.los) return true;
    const eye = new THREE.Vector3(this.pos.x + Math.sin(this.facing) * 0.8, this.pos.y + 5.2, this.pos.z + Math.cos(this.facing) * 0.8);
    // Huvudet eller bröstet räcker för att synas
    return this.los(eye, new THREE.Vector3(player.feet.x, player.feet.y + 1.5, player.feet.z)) || this.los(eye, new THREE.Vector3(player.feet.x, player.feet.y + 0.6, player.feet.z));
  }

  hide() {
    this.state = 'gone';
    this.cone.material.opacity = 0;
    this.alert.visible = false;
    this.model.root.visible = false;
    this.slamRing.material.opacity = 0;
    this.sweepArc.material.opacity = 0;
    this.wave.material.opacity = 0;
  }

  fight() {
    this.state = 'fight';
    this.st = 0;
    this.fightT = 0;
    this.cooldown = 1.0;
    this.roar();
  }

  leave() {
    this.state = 'leave';
    this.st = 0;
    this.attack = null;
    this.roar();
  }

  finale() {
    this.state = 'finale';
    this.st = 0;
    this.attack = { kind: 'slam', t: 0, wind: 1.0, target: new THREE.Vector3(), hit: false };
  }

  roar() {
    this.roaring = 1.4;
    this.onRoar?.(this);
  }

  turnTo(x, z, rate, dt) {
    this.facing += wrap(Math.atan2(x - this.pos.x, z - this.pos.z) - this.facing) * (1 - Math.exp(-rate * dt));
  }

  // Returnerar sant när striden är över (finalen ska börja)
  update(dt, player) {
    if (this.state === 'gone') return false;
    this.t += dt;
    this.st += dt;
    this.roaring = Math.max(0, this.roaring - dt);
    const dx = player.feet.x - this.pos.x, dz = player.feet.z - this.pos.z, dist = Math.hypot(dx, dz);
    let walk = 0, over = false;

    if (this.state === 'idle') {
      this.roarT -= dt;
      if (this.roarT <= 0) { this.roar(); this.roarT = 7 + Math.random() * 4; }
      this.facing = 1.2 + Math.sin(this.t * 0.3) * 0.5;
    } else if (this.state === 'leave') {
      const tx = -40, tz = 9;
      this.turnTo(tx, tz, 2, dt);
      if (this.st > 1.4) {
        const d = Math.hypot(tx - this.pos.x, tz - this.pos.z);
        const step = Math.min(d, 2.4 * dt);
        this.pos.x += Math.sin(this.facing) * step;
        this.pos.z += Math.cos(this.facing) * step;
        walk = 1;
        const gy = this.groundAt(this.pos.x, this.pos.y + 2, this.pos.z);
        if (gy === null || this.pos.x < -31) {
          this.fall = (this.fall || 0) + dt * 12;
          this.pos.y -= this.fall * dt;
        }
        if (this.pos.y < this.home.y - 45) this.hide();
      }
    } else if (this.state === 'search') {
      if (this.pauseT > 0) {
        // Stannar och spanar: huvudet sveper fram och tillbaka över torget
        this.pauseT -= dt;
        const target = this.lookBase + Math.sin(this.st * 1.15) * 0.95;
        this.facing += wrap(target - this.facing) * (1 - Math.exp(-dt * 2.5));
        if (this.pauseT <= 0) this.pi = (this.pi + 1) % this.path.length;
      } else {
        const p = this.path[this.pi];
        const d = Math.hypot(p.x - this.pos.x, p.z - this.pos.z);
        this.turnTo(p.x, p.z, 2.4, dt);
        const aligned = Math.abs(wrap(Math.atan2(p.x - this.pos.x, p.z - this.pos.z) - this.facing)) < 0.5;
        if (d > 0.4) {
          if (aligned) {
            const step = Math.min(d, 1.7 * dt);
            this.pos.x += Math.sin(this.facing) * step;
            this.pos.z += Math.cos(this.facing) * step;
            walk = 1;
          }
        } else {
          this.pauseT = p.pause;
          this.lookBase = p.look;
          this.st = 0;
        }
        const gy = this.groundAt(this.pos.x, this.pos.y + 2, this.pos.z);
        if (gy !== null) this.pos.y = approach(this.pos.y, gy, 6, dt);
      }
      // Ser titanen Cello? Ju närmare, desto fortare märker den honom
      this.seen = player.state !== 'dead' && this.canSee(player);
      if (this.seen) this.aware = Math.min(1, this.aware + dt * (0.6 + 1.3 * (1 - dist / SEE_RANGE)));
      else this.aware = Math.max(0, this.aware - dt * 0.4);
      if (this.aware >= 1) {
        this.state = 'alert';
        this.st = 0;
        this.spotted = true;
        this.roar();
      }
    } else if (this.state === 'alert') {
      this.turnTo(player.feet.x, player.feet.z, 4, dt);
    } else if (this.state === 'fight' || this.state === 'finale') {
      this.fightT += dt;
      this.cooldown -= dt;
      const a = this.attack;
      if (!a) {
        this.turnTo(player.feet.x, player.feet.z, 1.6, dt);
        if (dist > 8.5 && Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z) < 10) {
          this.pos.x += Math.sin(this.facing) * 1.7 * dt;
          this.pos.z += Math.cos(this.facing) * 1.7 * dt;
          const gy = this.groundAt(this.pos.x, this.pos.y + 2, this.pos.z);
          if (gy !== null) this.pos.y = approach(this.pos.y, gy, 6, dt);
          walk = 1;
        }
        if (this.cooldown <= 0) {
          const ang = Math.abs(wrap(Math.atan2(dx, dz) - this.facing));
          const kind = dist < 7.2 && ang < 1.0 && Math.random() < 0.5 ? 'sweep' : 'slam';
          this.attack = { kind, t: 0, wind: kind === 'slam' ? 0.95 : 0.8, target: new THREE.Vector3(), hit: false };
          if (kind === 'slam') this.attack.target.copy(player.feet);
        }
      }
      if (this.attack) over = this.runAttack(dt, player, dist, dx, dz);
      if (this.state === 'fight' && !this.attack && (this.fightT > 30 || player.hp <= 2)) over = true;
    }

    // Svärdet studsar mot titanens hud
    const sw = player.swing;
    if (sw && sw.active && !sw.hit.has(this) && this.state !== 'idle' && this.state !== 'leave') {
      const ang = Math.abs(wrap(Math.atan2(-dx, -dz) - player.facing));
      if (dist - RADIUS < sw.reach && ang < sw.arc + 0.3) {
        sw.hit.add(this);
        this.onClang?.(this, !this.clangToast);
        this.clangToast = true;
      }
    }
    // Cello kan inte gå igenom titanen
    if (this.state !== 'gone' && dist < RADIUS + 0.4 && dist > 1e-3 && Math.abs(player.feet.y - this.pos.y) < 5) {
      player.nudge((dx / dist) * (RADIUS + 0.4 - dist), (dz / dist) * (RADIUS + 0.4 - dist));
    }

    // Synfältet och frågetecknet/utropstecknet
    const searching = this.state === 'search' || this.state === 'alert';
    this.cone.position.set(this.pos.x, this.pos.y + 0.14, this.pos.z);
    this.cone.rotation.y = this.facing;
    this.cone.material.opacity = searching ? 0.2 + 0.35 * this.aware + (this.seen ? 0.1 + Math.sin(this.t * 20) * 0.05 : 0) : 0;
    this.alert.visible = searching && (this.aware > 0.08 || this.state === 'alert');
    if (this.alert.visible) {
      const ex = this.state === 'alert' || this.aware > 0.6;
      this.alert.material.map = ex ? this.alert.userData.ex : this.alert.userData.q;
      this.alert.position.set(this.pos.x, this.pos.y + 7.1 + Math.sin(this.t * 6) * 0.08, this.pos.z);
      this.alert.scale.setScalar(1.2 + this.aware * 0.6);
    }

    this.animate(dt, walk);
    return over;
  }

  runAttack(dt, player, dist, dx, dz) {
    const a = this.attack;
    a.t += dt;
    if (a.kind === 'slam') {
      if (a.t < a.wind * 0.55 || this.state === 'finale') a.target.copy(player.feet);
      const k = Math.min(1, a.t / a.wind);
      this.slamRing.position.set(a.target.x, a.target.y + 0.06, a.target.z);
      this.slamRing.scale.setScalar(1.35 - 0.35 * k);
      this.slamRing.material.opacity = a.t < a.wind ? 0.25 + 0.55 * k : 0;
      this.turnTo(a.target.x, a.target.z, 3, dt);
      if (!a.hit && a.t >= a.wind) {
        a.hit = true;
        const d = Math.hypot(player.feet.x - a.target.x, player.feet.z - a.target.z);
        const air = player.feet.y - a.target.y;
        let hitPlayer = false;
        if (this.state === 'finale' || (d < 2.9 && air < 1.2)) {
          hitPlayer = player.takeHit(2, a.target, { unblockable: true, nonLethal: true, force: this.state === 'finale' }) === 'hit';
        }
        this.wave.position.set(a.target.x, a.target.y + 0.08, a.target.z);
        this.waveT = 0;
        this.onImpact?.('slam', a.target, hitPlayer);
      }
      if (a.t > a.wind + 0.8) { this.attack = null; this.cooldown = 1.1; if (this.state === 'finale') return true; }
    } else {
      // Svepet: hoppa över armen eller rulla undan, skölden hjälper inte
      const k = Math.min(1, a.t / a.wind);
      this.sweepArc.position.set(this.pos.x, this.pos.y + 0.06, this.pos.z);
      this.sweepArc.rotation.y = this.facing - Math.PI / 2 - 1.3;
      this.sweepArc.material.opacity = a.t < a.wind ? 0.12 + 0.4 * k : a.t < a.wind + 0.15 ? 0.7 : 0;
      if (a.t < a.wind * 0.6) this.turnTo(player.feet.x, player.feet.z, 2.5, dt);
      if (!a.hit && a.t >= a.wind + 0.08) {
        a.hit = true;
        const ang = Math.abs(wrap(Math.atan2(dx, dz) - this.facing));
        const air = player.feet.y - this.pos.y;
        let hitPlayer = false;
        if (dist < 7.8 && ang < 1.35 && air < 0.55) {
          hitPlayer = player.takeHit(2, this.pos, { unblockable: true, nonLethal: true }) === 'hit';
        }
        this.onImpact?.('sweep', this.pos, hitPlayer);
      }
      if (a.t > a.wind + 0.75) { this.attack = null; this.cooldown = 1.2; }
    }
    return false;
  }

  animate(dt, walk) {
    const m = this.model, a = this.attack, t = this.t;
    let armL = 0.1 + Math.sin(t * 0.8) * 0.05, armR = 0.1 + Math.sin(t * 0.8 + 1) * 0.05;
    let torsoX = 0.25 + Math.sin(t * 1.1) * 0.03, torsoY = 0, headX = 0, armLz = -0.15, armRz = 0.15, rate = 6;
    if (this.roaring > 0) {
      const k = Math.sin(Math.min(1, (1.4 - this.roaring) / 0.3) * Math.PI / 2);
      torsoX = 0.25 - 0.45 * k;
      headX = -0.5 * k;
      armLz = -0.15 - 0.9 * k;
      armRz = 0.15 + 0.9 * k;
    }
    if (a && a.kind === 'slam') {
      rate = 14;
      if (a.t < a.wind) { armL = armR = -3.0; torsoX = -0.1; headX = -0.2; }
      else { armL = armR = -0.6; torsoX = 0.8; rate = 40; }
    } else if (a && a.kind === 'sweep') {
      rate = 12;
      if (a.t < a.wind) { armR = -1.45; armRz = 0.9; torsoY = 0.9; }
      else { armR = -1.45; armRz = 0.4; torsoY = -1.1; rate = 30; }
    }
    m.armL.rotation.x = approach(m.armL.rotation.x, armL, rate, dt);
    m.armR.rotation.x = approach(m.armR.rotation.x, armR, rate, dt);
    m.armL.rotation.z = approach(m.armL.rotation.z, armLz, rate, dt);
    m.armR.rotation.z = approach(m.armR.rotation.z, armRz, rate, dt);
    m.torso.rotation.x = approach(m.torso.rotation.x, torsoX, rate, dt);
    m.torso.rotation.y = approach(m.torso.rotation.y, torsoY, rate, dt);
    m.head.rotation.x = approach(m.head.rotation.x, headX, 6, dt);
    if(walk>.24&&Math.floor(t*3.2/Math.PI)!==Math.floor((t-dt)*3.2/Math.PI))this.onImpact?.('step',this.pos);
    if(Math.floor(t*6)!==Math.floor((t-dt)*6))this.onShed?.(this.pos);
    const sw = Math.sin(t * 3.2) * 0.4 * walk;
    m.legL.rotation.x = approach(m.legL.rotation.x, -sw, 8, dt);
    m.legR.rotation.x = approach(m.legR.rotation.x, sw, 8, dt);
    const pulse = 0.75 + Math.sin(t * 2.4) * 0.15 + (a && a.t < a.wind ? 0.25 : 0);
    m.glow.color.setRGB(4, .58*pulse+.23,.052*pulse);
    m.root.position.copy(this.pos);
    m.root.rotation.y = this.facing;
    if (this.waveT >= 0) {
      this.waveT += dt;
      const k = this.waveT / 0.45;
      this.wave.scale.setScalar(1 + k * 7);
      this.wave.material.opacity = Math.max(0, 0.9 * (1 - k));
      if (k >= 1) this.waveT = -1;
    }
  }
}

import React, { useState, useEffect, useRef } from "react";

// ─── INITIAL STATE ─────────────────────────────────────────────────────────
const SAVE_KEY = "gymmax_v1";

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    // Re-hydrate timestamps so hunger/energy timers work correctly
    return { ...saved, screen: "home" };
  } catch { return null; }
}

function saveState(state) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
}

const INITIAL_STATE = {
  name: "Gym Max",
  level: 1, xp: 0, xpToNext: 100,
  hunger: 80, energy: 90, happiness: 75,
  muscle: 10, fat: 5, weight: 70,
  lastFed: Date.now(), lastCardio: Date.now(),
  cycleProgress: { biceps:0,triceps:0,shoulders:0,legs:0,back:0,chest:0,calves:0,forearms:0 },
  completedCycles: 0, coins: 50, day: 1, phase: "Iniciante",
  cardioStreak: 0, totalTrainingSessions: 0, screen: "home",
  avatar: "male", // "male" | "female"
  lastTraining: Date.now(), // timestamp da última sessão de treino
};

const PHASES = [
  { name:"Iniciante",   minLevel:1,  color:"#64b5f6", emoji:"🥉" },
  { name:"Intermediário",minLevel:5, color:"#81c784", emoji:"🥈" },
  { name:"Avançado",    minLevel:10, color:"#ffb74d", emoji:"🥇" },
  { name:"Elite",       minLevel:20, color:"#f06292", emoji:"💎" },
  { name:"Campeão",     minLevel:35, color:"#ce93d8", emoji:"🏆" },
];

const WORKOUTS = [
  { id:"biceps",    name:"Bíceps",      emoji:"💪", muscle:4, fat:-2, energy:-15, xp:20, sets:4 },
  { id:"triceps",   name:"Tríceps",     emoji:"🦾", muscle:3, fat:-2, energy:-15, xp:20, sets:4 },
  { id:"shoulders", name:"Ombros",      emoji:"🏋️", muscle:3, fat:-2, energy:-15, xp:20, sets:3 },
  { id:"legs",      name:"Pernas",      emoji:"🦵", muscle:5, fat:-3, energy:-20, xp:25, sets:5 },
  { id:"back",      name:"Costas",      emoji:"🔙", muscle:4, fat:-2, energy:-18, xp:22, sets:4 },
  { id:"chest",     name:"Peito",       emoji:"🫀", muscle:4, fat:-2, energy:-18, xp:22, sets:4 },
  { id:"calves",    name:"Panturrilhas",emoji:"🦶", muscle:2, fat:-1, energy:-10, xp:15, sets:3 },
  { id:"forearms",  name:"Antebraços",  emoji:"🤜", muscle:2, fat:-1, energy:-10, xp:15, sets:3 },
];

const CARDIO = [
  { id:"treadmill", name:"Esteira",    emoji:"🏃", fat:-5, energy:-20, xp:30, muscle:-1 },
  { id:"bike",      name:"Bicicleta",  emoji:"🚴", fat:-4, energy:-15, xp:25, muscle:0  },
];

const FOODS = [
  { id:"frango",  name:"Frango + Arroz", emoji:"🍗", hunger:9, fat:-2,muscle:3,energy:20,healthy:true,  category:"clean"},
  { id:"ovo",     name:"Omelete",        emoji:"🥚", hunger:7, fat:-1,muscle:2,energy:15,healthy:true,  category:"clean"},
  { id:"batata",  name:"Batata Doce",    emoji:"🍠", hunger:8, fat:0, muscle:1,energy:25,healthy:true,  category:"clean"},
  { id:"salada",  name:"Salada Verde",   emoji:"🥗", hunger:5, fat:-3,muscle:0,energy:10,healthy:true,  category:"clean"},
  { id:"whey",    name:"Whey Protein",   emoji:"🥛", hunger:6, fat:-1,muscle:5,energy:30,healthy:true,  category:"clean"},
  { id:"aveia",   name:"Aveia c/ Frutas",emoji:"🥣", hunger:7, fat:-1,muscle:1,energy:20,healthy:true,  category:"clean"},
  { id:"pizza",   name:"Pizza",          emoji:"🍕", hunger:12,fat:8, muscle:-1,energy:15,healthy:false,category:"junk" },
  { id:"burger",  name:"Hambúrguer",     emoji:"🍔", hunger:11,fat:10,muscle:-2,energy:10,healthy:false,category:"junk" },
  { id:"sorvete", name:"Sorvete",        emoji:"🍦", hunger:6, fat:6, muscle:-1,energy:5, healthy:false,category:"junk" },
  { id:"fries",   name:"Batata Frita",   emoji:"🍟", hunger:8, fat:7, muscle:-1,energy:8, healthy:false,category:"junk" },
  { id:"donut",   name:"Rosquinha",      emoji:"🍩", hunger:5, fat:5, muscle:0, energy:3, healthy:false,category:"junk" },
  { id:"refri",   name:"Refrigerante",   emoji:"🥤", hunger:3, fat:4, muscle:-1,energy:-5,healthy:false,category:"junk" },
];

// Treinos femininos — foco em glúteo, core e resistência
const WORKOUTS_FEMALE = [
  { id:"glutes",    name:"Glúteos",      emoji:"🍑", muscle:5, fat:-3, energy:-18, xp:24, sets:4 },
  { id:"legs",      name:"Pernas",       emoji:"🦵", muscle:4, fat:-3, energy:-18, xp:22, sets:4 },
  { id:"core",      name:"Core / Abdômen",emoji:"🔥",muscle:3, fat:-4, energy:-15, xp:20, sets:3 },
  { id:"shoulders", name:"Ombros",       emoji:"🏋️", muscle:3, fat:-2, energy:-13, xp:18, sets:3 },
  { id:"biceps",    name:"Bíceps",       emoji:"💪", muscle:2, fat:-2, energy:-12, xp:16, sets:3 },
  { id:"back",      name:"Costas",       emoji:"🔙", muscle:3, fat:-2, energy:-15, xp:19, sets:3 },
  { id:"calves",    name:"Panturrilhas", emoji:"🦶", muscle:2, fat:-2, energy:-10, xp:14, sets:3 },
  { id:"chest",     name:"Peito/Peitoral",emoji:"🫀",muscle:2, fat:-2, energy:-12, xp:16, sets:3 },
];
function GymMaxCharacter({ muscle, fat, level, animFrame, workoutId }) {
  const t = animFrame; // 0..1 oscillating
  const sin = Math.sin(t * Math.PI * 2);
  const cos = Math.cos(t * Math.PI * 2);

  // Body proportions
  const bw  = 52 + Math.min(muscle*1.4,55) + Math.min(fat*0.9,30);
  const bh  = 72 + Math.min(muscle*0.7,35);
  const aw  = 13 + Math.min(muscle*0.7,18); // arm width
  const lw  = 16 + Math.min(muscle*0.5,16) + Math.min(fat*0.35,8); // leg width
  const shd = 8  + Math.min(muscle*0.45,18); // shoulder extra radius
  const neck= 16 + Math.min(muscle*0.25,7);

  const skin  = "#e8b89a";
  const skin2 = "#d4a07a";
  const shirt = muscle > 35 ? "#c0392b" : muscle > 20 ? "#1565c0" : "#1b5e20";
  const shirtH= muscle > 35 ? "#e74c3c" : muscle > 20 ? "#1976d2" : "#2e7d32";
  const pants = "#1a237e";
  const shoe  = "#212121";
  const hair  = "#1a0a00";

  const cx = 130, cy0 = 10;
  const headR = 27;
  const headCY = cy0 + headR;
  const neckBot = headCY + headR + 6;
  const bodyTop = neckBot + 2;
  const bodyBot = bodyTop + bh;
  const armY   = bodyTop + 10;

  // ── Per-workout joint positions ────────────────────────────────────────────
  // We compute anchor points for left/right arms & legs then use <line>/<path>
  let lShoulder = { x: cx - bw/2 - 2, y: armY };
  let rShoulder = { x: cx + bw/2 + 2, y: armY };

  // Default (idle)
  let lElbow = { x: cx - bw/2 - aw - 6, y: armY + 28 };
  let rElbow = { x: cx + bw/2 + aw + 6, y: armY + 28 };
  let lHand  = { x: cx - bw/2 - aw - 4, y: armY + 56 };
  let rHand  = { x: cx + bw/2 + aw + 4, y: armY + 56 };

  let lHip   = { x: cx - lw*0.7, y: bodyBot };
  let rHip   = { x: cx + lw*0.7, y: bodyBot };
  let lKnee  = { x: cx - lw*0.7 - 4, y: bodyBot + 36 };
  let rKnee  = { x: cx + lw*0.7 + 4, y: bodyBot + 36 };
  let lFoot  = { x: cx - lw*0.7 - 2, y: bodyBot + 72 };
  let rFoot  = { x: cx + lw*0.7 + 2, y: bodyBot + 72 };

  // ── BICEP CURL ─────────────────────────────────────────────────────────────
  if (workoutId === "biceps") {
    const curl = sin * 50; // degrees
    const rad = (curl * Math.PI) / 180;
    lElbow = { x: lShoulder.x - Math.sin(rad+0.6)*32, y: lShoulder.y + Math.cos(rad+0.6)*32 };
    rElbow = { x: rShoulder.x + Math.sin(rad+0.6)*32, y: rShoulder.y + Math.cos(rad+0.6)*32 };
    lHand  = { x: lElbow.x + Math.sin(rad-0.8)*28, y: lElbow.y - Math.cos(rad-0.8)*28 };
    rHand  = { x: rElbow.x - Math.sin(rad-0.8)*28, y: rElbow.y - Math.cos(rad-0.8)*28 };
  }
  // ── TRICEP PUSH ────────────────────────────────────────────────────────────
  if (workoutId === "triceps") {
    const ext = 0.4 + sin * 0.5;
    lElbow = { x: cx - bw/2 - 14, y: armY + 18 };
    rElbow = { x: cx + bw/2 + 14, y: armY + 18 };
    lHand  = { x: lElbow.x - 10, y: lElbow.y + 28 + ext*20 };
    rHand  = { x: rElbow.x + 10, y: rElbow.y + 28 + ext*20 };
  }
  // ── SHOULDER PRESS ─────────────────────────────────────────────────────────
  if (workoutId === "shoulders") {
    const press = 0.5 + sin * 0.5;
    lElbow = { x: lShoulder.x - 24, y: lShoulder.y - 10 };
    rElbow = { x: rShoulder.x + 24, y: rShoulder.y - 10 };
    lHand  = { x: lElbow.x - 6,  y: lElbow.y - 28 - press*20 };
    rHand  = { x: rElbow.x + 6,  y: rElbow.y - 28 - press*20 };
  }
  // ── SQUAT (legs) ───────────────────────────────────────────────────────────
  if (workoutId === "legs") {
    const squat = 0.5 + sin * 0.45;
    lKnee  = { x: cx - lw - 12, y: bodyBot + 20 + squat*20 };
    rKnee  = { x: cx + lw + 12, y: bodyBot + 20 + squat*20 };
    lFoot  = { x: cx - lw - 8, y: bodyBot + 56 };
    rFoot  = { x: cx + lw + 8, y: bodyBot + 56 };
    lElbow = { x: cx - bw/2 - 8, y: armY + 20 };
    rElbow = { x: cx + bw/2 + 8, y: armY + 20 };
    lHand  = { x: cx - 18, y: armY + 36 };
    rHand  = { x: cx + 18, y: armY + 36 };
  }
  // ── PULL-UP / LAT PULLDOWN (back) ─────────────────────────────────────────
  if (workoutId === "back") {
    const pull = 0.5 + sin * 0.5;
    lElbow = { x: lShoulder.x - 20, y: lShoulder.y - 8 + pull*10 };
    rElbow = { x: rShoulder.x + 20, y: rShoulder.y - 8 + pull*10 };
    lHand  = { x: cx - 30, y: lShoulder.y - 30 - pull*20 };
    rHand  = { x: cx + 30, y: rShoulder.y - 30 - pull*20 };
  }
  // ── CHEST PRESS ────────────────────────────────────────────────────────────
  if (workoutId === "chest") {
    const press = 0.5 + sin * 0.5;
    lElbow = { x: lShoulder.x - 16, y: armY + 18 };
    rElbow = { x: rShoulder.x + 16, y: armY + 18 };
    lHand  = { x: cx - 18 - press*20, y: armY + 28 - press*6 };
    rHand  = { x: cx + 18 + press*20, y: armY + 28 - press*6 };
  }
  // ── CALF RAISE ─────────────────────────────────────────────────────────────
  if (workoutId === "calves") {
    const rise = (1 + sin) * 0.5 * 12;
    lFoot  = { x: cx - lw*0.7, y: bodyBot + 72 - rise };
    rFoot  = { x: cx + lw*0.7, y: bodyBot + 72 - rise };
  }
  // ── FOREARM CURL ───────────────────────────────────────────────────────────
  if (workoutId === "forearms") {
    const fc = 0.3 + sin * 0.5;
    lElbow = { x: cx - bw/2 - 8, y: armY + 28 };
    rElbow = { x: cx + bw/2 + 8, y: armY + 28 };
    lHand  = { x: lElbow.x - fc*14, y: lElbow.y - fc*18 };
    rHand  = { x: rElbow.x + fc*14, y: rElbow.y - fc*18 };
  }
  // ── TREADMILL (run) ────────────────────────────────────────────────────────
  if (workoutId === "treadmill") {
    lElbow = { x: cx - bw/2 - 12, y: armY + 20 + sin*12 };
    rElbow = { x: cx + bw/2 + 12, y: armY + 20 - sin*12 };
    lHand  = { x: lElbow.x - sin*10, y: lElbow.y + 24 - sin*8 };
    rHand  = { x: rElbow.x + sin*10, y: rElbow.y + 24 + sin*8 };
    lKnee  = { x: cx - lw*0.6, y: bodyBot + 24 + sin*16 };
    rKnee  = { x: cx + lw*0.6, y: bodyBot + 24 - sin*16 };
    lFoot  = { x: cx - lw*0.7 - sin*6, y: bodyBot + 62 + sin*8 };
    rFoot  = { x: cx + lw*0.7 + sin*6, y: bodyBot + 62 - sin*8 };
  }
  // ── BIKE ──────────────────────────────────────────────────────────────────
  if (workoutId === "bike") {
    lKnee  = { x: cx - lw*0.6 - 6, y: bodyBot + 20 + sin*20 };
    rKnee  = { x: cx + lw*0.6 + 6, y: bodyBot + 20 - sin*20 };
    lFoot  = { x: cx - lw*0.5, y: bodyBot + 60 + sin*14 };
    rFoot  = { x: cx + lw*0.5, y: bodyBot + 60 - sin*14 };
    lElbow = { x: cx - bw/2 - 10, y: armY + 30 };
    rElbow = { x: cx + bw/2 + 10, y: armY + 30 };
    lHand  = { x: cx - 20, y: armY + 52 };
    rHand  = { x: cx + 20, y: armY + 52 };
  }

  // Sweat drops when working out
  const sweating = !!workoutId;
  const sw1x = cx + headR - 10 + cos*3;
  const sw2x = cx - headR + 10 - cos*2;

  // Arm thickness path helper
  const armPath = (p1, p2, p3, w) => {
    const dx1 = p2.x-p1.x, dy1 = p2.y-p1.y, len1 = Math.sqrt(dx1*dx1+dy1*dy1)||1;
    const nx1 = -dy1/len1*w, ny1 = dx1/len1*w;
    const dx2 = p3.x-p2.x, dy2 = p3.y-p2.y, len2 = Math.sqrt(dx2*dx2+dy2*dy2)||1;
    const nx2 = -dy2/len2*w, ny2 = dx2/len2*w;
    return `M${p1.x+nx1},${p1.y+ny1} L${p2.x+nx1},${p2.y+ny1} L${p2.x+nx2},${p2.y+ny2} L${p3.x+nx2},${p3.y+ny2} L${p3.x-nx2},${p3.y-ny2} L${p2.x-nx2},${p2.y-ny2} L${p2.x-nx1},${p2.y-ny1} L${p1.x-nx1},${p1.y-ny1} Z`;
  };

  const legPath = (p1, p2, p3, w) => armPath(p1, p2, p3, w);

  const totalH = bodyBot + 80;

  return (
    <svg width="260" height={totalH + 20} viewBox={`0 0 260 ${totalH + 20}`}
      style={{ filter:"drop-shadow(0 12px 32px rgba(0,0,0,0.55))", display:"block", margin:"0 auto" }}>

      {/* Floor shadow */}
      <ellipse cx={cx} cy={totalH+10} rx={60+fat} ry={9} fill="rgba(0,0,0,0.25)" />

      {/* ── LEGS ── */}
      <path d={legPath(lHip, lKnee, lFoot, lw*0.52)} fill={pants} />
      <path d={legPath(rHip, rKnee, rFoot, lw*0.52)} fill={pants} />
      {/* Quad highlight */}
      <path d={legPath({x:lHip.x,y:lHip.y+4},{x:lKnee.x+3,y:lKnee.y-6},{x:lFoot.x+3,y:lFoot.y-10},lw*0.18)} fill="rgba(255,255,255,0.07)" />
      <path d={legPath({x:rHip.x,y:rHip.y+4},{x:rKnee.x-3,y:rKnee.y-6},{x:rFoot.x-3,y:rFoot.y-10},lw*0.18)} fill="rgba(255,255,255,0.07)" />
      {/* Calves skin */}
      <ellipse cx={lFoot.x} cy={lFoot.y-8} rx={lw*0.38} ry={lw*0.52} fill={skin} />
      <ellipse cx={rFoot.x} cy={rFoot.y-8} rx={lw*0.38} ry={lw*0.52} fill={skin} />
      {/* Shoes */}
      <ellipse cx={lFoot.x} cy={lFoot.y+4} rx={lw*0.55} ry={9} fill={shoe} />
      <ellipse cx={rFoot.x} cy={rFoot.y+4} rx={lw*0.55} ry={9} fill={shoe} />
      <ellipse cx={lFoot.x+4} cy={lFoot.y+2} rx={lw*0.28} ry={4} fill="rgba(255,255,255,0.15)" />
      <ellipse cx={rFoot.x+4} cy={rFoot.y+2} rx={lw*0.28} ry={4} fill="rgba(255,255,255,0.15)" />

      {/* ── ARMS (behind torso) ── */}
      <path d={armPath(lShoulder, lElbow, lHand, aw*0.58)} fill={skin} />
      <path d={armPath(rShoulder, rElbow, rHand, aw*0.58)} fill={skin} />
      {/* Bicep peaks */}
      {muscle > 8 && <>
        <ellipse cx={(lShoulder.x+lElbow.x)/2} cy={(lShoulder.y+lElbow.y)/2} rx={aw*0.62} ry={aw*0.45} fill={skin2} opacity={0.5} />
        <ellipse cx={(rShoulder.x+rElbow.x)/2} cy={(rShoulder.y+rElbow.y)/2} rx={aw*0.62} ry={aw*0.45} fill={skin2} opacity={0.5} />
      </>}
      {/* Forearm */}
      <ellipse cx={lHand.x} cy={lHand.y} rx={aw*0.4} ry={aw*0.4} fill={skin} />
      <ellipse cx={rHand.x} cy={rHand.y} rx={aw*0.4} ry={aw*0.4} fill={skin} />
      {/* Arm vein (muscular) */}
      {muscle > 20 && <>
        <path d={`M${lShoulder.x-4},${lShoulder.y+8} Q${lElbow.x-2},${lElbow.y-4} ${lHand.x},${lHand.y}`} stroke="rgba(120,60,0,0.3)" strokeWidth="1.5" fill="none" />
        <path d={`M${rShoulder.x+4},${rShoulder.y+8} Q${rElbow.x+2},${rElbow.y-4} ${rHand.x},${rHand.y}`} stroke="rgba(120,60,0,0.3)" strokeWidth="1.5" fill="none" />
      </>}

      {/* ── TORSO ── */}
      {/* Main body */}
      <rect x={cx-bw/2} y={bodyTop} width={bw} height={bh} rx={16} fill={shirt} />
      {/* Shirt gradient shine */}
      <rect x={cx-bw/2+4} y={bodyTop+4} width={bw*0.45} height={bh-8} rx={12} fill={shirtH} opacity={0.18} />
      {/* Collar V */}
      <path d={`M${cx-neck/2},${bodyTop} L${cx},${bodyTop+22} L${cx+neck/2},${bodyTop} Z`} fill={skin} opacity={0.9} />
      {/* Chest muscles definition */}
      {muscle > 10 && !fat > 20 && <>
        <ellipse cx={cx-bw*0.2} cy={bodyTop+bh*0.22} rx={bw*0.18} ry={bh*0.12} fill="rgba(0,0,0,0.12)" />
        <ellipse cx={cx+bw*0.2} cy={bodyTop+bh*0.22} rx={bw*0.18} ry={bh*0.12} fill="rgba(0,0,0,0.12)" />
      </>}
      {/* Six-pack or belly */}
      {fat > 22 ? (
        <ellipse cx={cx} cy={bodyTop+bh*0.62} rx={bw*0.36} ry={bh*0.3} fill="rgba(255,200,120,0.22)" />
      ) : muscle > 22 ? (<>
        <ellipse cx={cx-bw*0.12} cy={bodyTop+bh*0.45} rx={bw*0.10} ry={bh*0.10} fill="rgba(0,0,0,0.13)" />
        <ellipse cx={cx+bw*0.12} cy={bodyTop+bh*0.45} rx={bw*0.10} ry={bh*0.10} fill="rgba(0,0,0,0.13)" />
        <ellipse cx={cx-bw*0.12} cy={bodyTop+bh*0.62} rx={bw*0.10} ry={bh*0.10} fill="rgba(0,0,0,0.11)" />
        <ellipse cx={cx+bw*0.12} cy={bodyTop+bh*0.62} rx={bw*0.10} ry={bh*0.10} fill="rgba(0,0,0,0.11)" />
        <ellipse cx={cx-bw*0.12} cy={bodyTop+bh*0.78} rx={bw*0.09} ry={bh*0.09} fill="rgba(0,0,0,0.09)" />
        <ellipse cx={cx+bw*0.12} cy={bodyTop+bh*0.78} rx={bw*0.09} ry={bh*0.09} fill="rgba(0,0,0,0.09)" />
      </>) : null}
      {/* Shoulder caps */}
      <ellipse cx={cx-bw/2+2} cy={armY+4} rx={shd+8} ry={shd+5} fill={shirt} />
      <ellipse cx={cx+bw/2-2} cy={armY+4} rx={shd+8} ry={shd+5} fill={shirt} />
      {/* Shoulder highlight */}
      <ellipse cx={cx-bw/2+4} cy={armY} rx={shd*0.6} ry={shd*0.4} fill="rgba(255,255,255,0.13)" />
      <ellipse cx={cx+bw/2-4} cy={armY} rx={shd*0.6} ry={shd*0.4} fill="rgba(255,255,255,0.13)" />

      {/* ── NECK ── */}
      <rect x={cx-neck/2} y={headCY+headR-4} width={neck} height={14} rx={6} fill={skin} />
      <rect x={cx-neck/2+2} y={headCY+headR-4} width={neck*0.4} height={14} rx={4} fill="rgba(255,255,255,0.08)" />

      {/* ── HEAD ── */}
      <ellipse cx={cx} cy={headCY} rx={headR} ry={headR+2} fill={skin} />
      {/* Jaw shadow */}
      <ellipse cx={cx} cy={headCY+headR-6} rx={headR*0.8} ry={8} fill={skin2} opacity={0.4} />
      {/* Hair */}
      <ellipse cx={cx} cy={headCY-headR+7} rx={headR} ry={headR*0.52} fill={hair} />
      <ellipse cx={cx-headR*0.7} cy={headCY-headR*0.5} rx={headR*0.28} ry={headR*0.5} fill={hair} />
      <ellipse cx={cx+headR*0.7} cy={headCY-headR*0.5} rx={headR*0.28} ry={headR*0.5} fill={hair} />
      {/* Hair highlight */}
      <ellipse cx={cx-6} cy={headCY-headR+8} rx={headR*0.38} ry={headR*0.2} fill="rgba(255,255,255,0.07)" />

      {/* Ears */}
      <ellipse cx={cx-headR-1} cy={headCY+2} rx={6} ry={9} fill={skin} />
      <ellipse cx={cx+headR+1} cy={headCY+2} rx={6} ry={9} fill={skin} />
      <ellipse cx={cx-headR-1} cy={headCY+2} rx={3} ry={5} fill={skin2} />
      <ellipse cx={cx+headR+1} cy={headCY+2} rx={3} ry={5} fill={skin2} />

      {/* Eyebrows */}
      <path d={`M${cx-22},${headCY-10} Q${cx-13},${headCY-15} ${cx-4},${headCY-11}`} stroke={hair} strokeWidth="2.8" fill="none" strokeLinecap="round"/>
      <path d={`M${cx+4},${headCY-11} Q${cx+13},${headCY-15} ${cx+22},${headCY-10}`} stroke={hair} strokeWidth="2.8" fill="none" strokeLinecap="round"/>

      {/* Eyes */}
      <ellipse cx={cx-13} cy={headCY-4} rx={7} ry={8} fill="white" />
      <ellipse cx={cx+13} cy={headCY-4} rx={7} ry={8} fill="white" />
      <circle cx={cx-12} cy={headCY-3} r={4.5} fill="#1a3c60" />
      <circle cx={cx+14} cy={headCY-3} r={4.5} fill="#1a3c60" />
      <circle cx={cx-11} cy={headCY-2} r={2.5} fill="#0a1c30" />
      <circle cx={cx+15} cy={headCY-2} r={2.5} fill="#0a1c30" />
      <circle cx={cx-10} cy={headCY-4} r={1.2} fill="white" />
      <circle cx={cx+16} cy={headCY-4} r={1.2} fill="white" />
      {/* Eyelashes */}
      <path d={`M${cx-19},${headCY-9} L${cx-21},${headCY-12}`} stroke="#222" strokeWidth="1.5" />
      <path d={`M${cx-14},${headCY-11} L${cx-14},${headCY-14}`} stroke="#222" strokeWidth="1.5" />
      <path d={`M${cx-8},${headCY-10} L${cx-7},${headCY-13}`} stroke="#222" strokeWidth="1.5" />
      <path d={`M${cx+8},${headCY-10} L${cx+7},${headCY-13}`} stroke="#222" strokeWidth="1.5" />
      <path d={`M${cx+14},${headCY-11} L${cx+14},${headCY-14}`} stroke="#222" strokeWidth="1.5" />
      <path d={`M${cx+20},${headCY-9} L${cx+22},${headCY-12}`} stroke="#222" strokeWidth="1.5" />

      {/* Nose */}
      <path d={`M${cx-5},${headCY+3} Q${cx},${headCY+10} ${cx+5},${headCY+3}`} stroke={skin2} strokeWidth="1.8" fill="none" strokeLinecap="round"/>
      <circle cx={cx-4} cy={headCY+6} r={1.5} fill={skin2} />
      <circle cx={cx+4} cy={headCY+6} r={1.5} fill={skin2} />

      {/* Smile */}
      {fat > 25
        ? <path d={`M${cx-9},${headCY+15} Q${cx},${headCY+13} ${cx+9},${headCY+15}`} stroke="#a0522d" strokeWidth="2" fill="none" strokeLinecap="round"/>
        : workoutId
          ? <path d={`M${cx-10},${headCY+14} Q${cx},${headCY+19} ${cx+10},${headCY+14}`} stroke="#7c3c00" strokeWidth="2.2" fill="none" strokeLinecap="round"/>
          : <path d={`M${cx-9},${headCY+14} Q${cx},${headCY+20} ${cx+9},${headCY+14}`} stroke="#7c3c00" strokeWidth="2" fill="none" strokeLinecap="round"/>
      }
      {/* Teeth when working out */}
      {workoutId && <rect x={cx-6} y={headCY+14} width={12} height={5} rx={2} fill="white" opacity={0.85} />}
      {/* Cheeks */}
      <ellipse cx={cx-20} cy={headCY+8} rx={6} ry={4} fill="rgba(230,100,80,0.18)" />
      <ellipse cx={cx+20} cy={headCY+8} rx={6} ry={4} fill="rgba(230,100,80,0.18)" />

      {/* ── SWEAT ── */}
      {sweating && <>
        <ellipse cx={sw1x} cy={headCY-headR+14+cos*4} rx={2.5} ry={4} fill="#7ecef4" opacity={0.7} />
        <ellipse cx={sw2x} cy={headCY-headR+20-cos*3} rx={2} ry={3.2} fill="#7ecef4" opacity={0.6} />
        <ellipse cx={cx+headR-4} cy={headCY+8+sin*3} rx={1.8} ry={3} fill="#7ecef4" opacity={0.5} />
      </>}

      {/* ── LEVEL BADGE ── */}
      <circle cx={cx+headR+12} cy={cy0+8} r={17} fill="#ffd700" stroke="#e65100" strokeWidth={2.5}/>
      <text x={cx+headR+12} y={cy0+14} textAnchor="middle" fontSize="11" fontWeight="900" fill="#1a1a2e" fontFamily="system-ui">L{level}</text>
    </svg>
  );
}

// ─── FEMALE CHARACTER SVG ───────────────────────────────────────────────────
function GymGirlCharacter({ muscle, fat, level, animFrame, workoutId }) {
  const t = animFrame;
  const sin = Math.sin(t * Math.PI * 2);
  const cos = Math.cos(t * Math.PI * 2);

  const bw  = 44 + Math.min(muscle*1.0,40) + Math.min(fat*0.7,22);
  const bh  = 68 + Math.min(muscle*0.5,28);
  const aw  = 10 + Math.min(muscle*0.5,14);
  const lw  = 14 + Math.min(muscle*0.4,13) + Math.min(fat*0.3,7);
  const shd = 6  + Math.min(muscle*0.35,14);
  const neck= 13 + Math.min(muscle*0.2,5);

  const skin  = "#f5c5a3";
  const skin2 = "#e0a882";
  const topColor = muscle > 35 ? "#c2185b" : muscle > 20 ? "#7b1fa2" : "#e91e63";
  const topH  = muscle > 35 ? "#e91e63" : muscle > 20 ? "#9c27b0" : "#f06292";
  const legColor = "#311b92"; // leggings
  const shoe  = "#212121";
  const hair  = "#2c1a0e"; // dark brown
  const hairH = "#4a2c10";

  const cx = 130, cy0 = 10;
  const headR = 25;
  const headCY = cy0 + headR;
  const neckBot = headCY + headR + 5;
  const bodyTop = neckBot + 2;
  const bodyBot = bodyTop + bh;
  const armY   = bodyTop + 9;

  let lShoulder = { x: cx - bw/2 - 2, y: armY };
  let rShoulder = { x: cx + bw/2 + 2, y: armY };

  let lElbow = { x: cx - bw/2 - aw - 5, y: armY + 26 };
  let rElbow = { x: cx + bw/2 + aw + 5, y: armY + 26 };
  let lHand  = { x: cx - bw/2 - aw - 3, y: armY + 52 };
  let rHand  = { x: cx + bw/2 + aw + 3, y: armY + 52 };

  let lHip   = { x: cx - lw*0.75, y: bodyBot };
  let rHip   = { x: cx + lw*0.75, y: bodyBot };
  let lKnee  = { x: cx - lw*0.7 - 3, y: bodyBot + 38 };
  let rKnee  = { x: cx + lw*0.7 + 3, y: bodyBot + 38 };
  let lFoot  = { x: cx - lw*0.7 - 1, y: bodyBot + 76 };
  let rFoot  = { x: cx + lw*0.7 + 1, y: bodyBot + 76 };

  if (workoutId === "biceps") {
    const curl = sin * 48;
    const rad = (curl * Math.PI) / 180;
    lElbow = { x: lShoulder.x - Math.sin(rad+0.6)*30, y: lShoulder.y + Math.cos(rad+0.6)*30 };
    rElbow = { x: rShoulder.x + Math.sin(rad+0.6)*30, y: rShoulder.y + Math.cos(rad+0.6)*30 };
    lHand  = { x: lElbow.x + Math.sin(rad-0.8)*26, y: lElbow.y - Math.cos(rad-0.8)*26 };
    rHand  = { x: rElbow.x - Math.sin(rad-0.8)*26, y: rElbow.y - Math.cos(rad-0.8)*26 };
  }
  if (workoutId === "triceps") {
    const ext = 0.4 + sin * 0.5;
    lElbow = { x: cx - bw/2 - 12, y: armY + 16 };
    rElbow = { x: cx + bw/2 + 12, y: armY + 16 };
    lHand  = { x: lElbow.x - 9,  y: lElbow.y + 26 + ext*18 };
    rHand  = { x: rElbow.x + 9,  y: rElbow.y + 26 + ext*18 };
  }
  if (workoutId === "shoulders") {
    const press = 0.5 + sin * 0.5;
    lElbow = { x: lShoulder.x - 22, y: lShoulder.y - 8 };
    rElbow = { x: rShoulder.x + 22, y: rShoulder.y - 8 };
    lHand  = { x: lElbow.x - 5,  y: lElbow.y - 26 - press*18 };
    rHand  = { x: rElbow.x + 5,  y: rElbow.y - 26 - press*18 };
  }
  if (workoutId === "legs") {
    const squat = 0.5 + sin * 0.45;
    lKnee  = { x: cx - lw - 10, y: bodyBot + 22 + squat*18 };
    rKnee  = { x: cx + lw + 10, y: bodyBot + 22 + squat*18 };
    lFoot  = { x: cx - lw - 7,  y: bodyBot + 58 };
    rFoot  = { x: cx + lw + 7,  y: bodyBot + 58 };
    lElbow = { x: cx - bw/2 - 7, y: armY + 18 };
    rElbow = { x: cx + bw/2 + 7, y: armY + 18 };
    lHand  = { x: cx - 16,       y: armY + 34 };
    rHand  = { x: cx + 16,       y: armY + 34 };
  }
  if (workoutId === "back") {
    const pull = 0.5 + sin * 0.5;
    lElbow = { x: lShoulder.x - 18, y: lShoulder.y - 7 + pull*9 };
    rElbow = { x: rShoulder.x + 18, y: rShoulder.y - 7 + pull*9 };
    lHand  = { x: cx - 28, y: lShoulder.y - 28 - pull*18 };
    rHand  = { x: cx + 28, y: rShoulder.y - 28 - pull*18 };
  }
  if (workoutId === "chest") {
    const press = 0.5 + sin * 0.5;
    lElbow = { x: lShoulder.x - 14, y: armY + 16 };
    rElbow = { x: rShoulder.x + 14, y: armY + 16 };
    lHand  = { x: cx - 16 - press*18, y: armY + 26 - press*5 };
    rHand  = { x: cx + 16 + press*18, y: armY + 26 - press*5 };
  }
  if (workoutId === "calves") {
    const rise = (1 + sin) * 0.5 * 11;
    lFoot  = { x: cx - lw*0.7, y: bodyBot + 76 - rise };
    rFoot  = { x: cx + lw*0.7, y: bodyBot + 76 - rise };
  }
  if (workoutId === "forearms") {
    const fc = 0.3 + sin * 0.5;
    lElbow = { x: cx - bw/2 - 7, y: armY + 26 };
    rElbow = { x: cx + bw/2 + 7, y: armY + 26 };
    lHand  = { x: lElbow.x - fc*12, y: lElbow.y - fc*16 };
    rHand  = { x: rElbow.x + fc*12, y: rElbow.y - fc*16 };
  }
  if (workoutId === "treadmill") {
    lElbow = { x: cx - bw/2 - 10, y: armY + 18 + sin*10 };
    rElbow = { x: cx + bw/2 + 10, y: armY + 18 - sin*10 };
    lHand  = { x: lElbow.x - sin*9, y: lElbow.y + 22 - sin*7 };
    rHand  = { x: rElbow.x + sin*9, y: rElbow.y + 22 + sin*7 };
    lKnee  = { x: cx - lw*0.6, y: bodyBot + 26 + sin*15 };
    rKnee  = { x: cx + lw*0.6, y: bodyBot + 26 - sin*15 };
    lFoot  = { x: cx - lw*0.7 - sin*5, y: bodyBot + 64 + sin*7 };
    rFoot  = { x: cx + lw*0.7 + sin*5, y: bodyBot + 64 - sin*7 };
  }
  if (workoutId === "bike") {
    lKnee  = { x: cx - lw*0.55 - 5, y: bodyBot + 22 + sin*18 };
    rKnee  = { x: cx + lw*0.55 + 5, y: bodyBot + 22 - sin*18 };
    lFoot  = { x: cx - lw*0.5,      y: bodyBot + 62 + sin*12 };
    rFoot  = { x: cx + lw*0.5,      y: bodyBot + 62 - sin*12 };
    lElbow = { x: cx - bw/2 - 9,    y: armY + 28 };
    rElbow = { x: cx + bw/2 + 9,    y: armY + 28 };
    lHand  = { x: cx - 18,          y: armY + 50 };
    rHand  = { x: cx + 18,          y: armY + 50 };
  }

  const sweating = !!workoutId;
  const sw1x = cx + headR - 8 + cos*3;
  const sw2x = cx - headR + 8 - cos*2;

  const armPath = (p1, p2, p3, w) => {
    const dx1 = p2.x-p1.x, dy1 = p2.y-p1.y, len1 = Math.sqrt(dx1*dx1+dy1*dy1)||1;
    const nx1 = -dy1/len1*w, ny1 = dx1/len1*w;
    const dx2 = p3.x-p2.x, dy2 = p3.y-p2.y, len2 = Math.sqrt(dx2*dx2+dy2*dy2)||1;
    const nx2 = -dy2/len2*w, ny2 = dx2/len2*w;
    return `M${p1.x+nx1},${p1.y+ny1} L${p2.x+nx1},${p2.y+ny1} L${p2.x+nx2},${p2.y+ny2} L${p3.x+nx2},${p3.y+ny2} L${p3.x-nx2},${p3.y-ny2} L${p2.x-nx2},${p2.y-ny2} L${p2.x-nx1},${p2.y-ny1} L${p1.x-nx1},${p1.y-ny1} Z`;
  };
  const legPath = armPath;
  const totalH = bodyBot + 85;

  return (
    <svg width="260" height={totalH + 20} viewBox={`0 0 260 ${totalH + 20}`}
      style={{ filter:"drop-shadow(0 12px 32px rgba(0,0,0,0.55))", display:"block", margin:"0 auto" }}>

      <ellipse cx={cx} cy={totalH+10} rx={55+fat} ry={8} fill="rgba(0,0,0,0.22)" />

      {/* LEGS / leggings */}
      <path d={legPath(lHip, lKnee, lFoot, lw*0.50)} fill={legColor} />
      <path d={legPath(rHip, rKnee, rFoot, lw*0.50)} fill={legColor} />
      {/* Legging highlight */}
      <path d={legPath({x:lHip.x,y:lHip.y+4},{x:lKnee.x+2,y:lKnee.y-4},{x:lFoot.x+2,y:lFoot.y-8},lw*0.15)} fill="rgba(255,255,255,0.08)" />
      <path d={legPath({x:rHip.x,y:rHip.y+4},{x:rKnee.x-2,y:rKnee.y-4},{x:rFoot.x-2,y:rFoot.y-8},lw*0.15)} fill="rgba(255,255,255,0.08)" />
      {/* Calves */}
      <ellipse cx={lFoot.x} cy={lFoot.y-8} rx={lw*0.35} ry={lw*0.48} fill={skin} />
      <ellipse cx={rFoot.x} cy={rFoot.y-8} rx={lw*0.35} ry={lw*0.48} fill={skin} />
      {/* Shoes (colorful sneakers) */}
      <ellipse cx={lFoot.x} cy={lFoot.y+4} rx={lw*0.52} ry={8} fill="#e91e63" />
      <ellipse cx={rFoot.x} cy={rFoot.y+4} rx={lw*0.52} ry={8} fill="#e91e63" />
      <ellipse cx={lFoot.x+4} cy={lFoot.y+2} rx={lw*0.26} ry={3.5} fill="rgba(255,255,255,0.3)" />
      <ellipse cx={rFoot.x+4} cy={rFoot.y+2} rx={lw*0.26} ry={3.5} fill="rgba(255,255,255,0.3)" />

      {/* ARMS */}
      <path d={armPath(lShoulder, lElbow, lHand, aw*0.52)} fill={skin} />
      <path d={armPath(rShoulder, rElbow, rHand, aw*0.52)} fill={skin} />
      {muscle > 8 && <>
        <ellipse cx={(lShoulder.x+lElbow.x)/2} cy={(lShoulder.y+lElbow.y)/2} rx={aw*0.58} ry={aw*0.40} fill={skin2} opacity={0.45} />
        <ellipse cx={(rShoulder.x+rElbow.x)/2} cy={(rShoulder.y+rElbow.y)/2} rx={aw*0.58} ry={aw*0.40} fill={skin2} opacity={0.45} />
      </>}
      <ellipse cx={lHand.x} cy={lHand.y} rx={aw*0.37} ry={aw*0.37} fill={skin} />
      <ellipse cx={rHand.x} cy={rHand.y} rx={aw*0.37} ry={aw*0.37} fill={skin} />

      {/* TORSO — sports top / crop */}
      <rect x={cx-bw/2} y={bodyTop} width={bw} height={bh} rx={15} fill={topColor} />
      <rect x={cx-bw/2+4} y={bodyTop+4} width={bw*0.42} height={bh-8} rx={11} fill={topH} opacity={0.16} />
      {/* V-neck cut */}
      <path d={`M${cx-neck/2},${bodyTop} L${cx},${bodyTop+18} L${cx+neck/2},${bodyTop} Z`} fill={skin} opacity={0.88} />
      {/* Waist curve (feminine) */}
      <path d={`M${cx-bw/2},${bodyTop+bh*0.45} Q${cx-bw/2-8},${bodyTop+bh*0.6} ${cx-bw/2},${bodyTop+bh*0.75}`} stroke="rgba(0,0,0,0.1)" strokeWidth="3" fill="none"/>
      <path d={`M${cx+bw/2},${bodyTop+bh*0.45} Q${cx+bw/2+8},${bodyTop+bh*0.6} ${cx+bw/2},${bodyTop+bh*0.75}`} stroke="rgba(0,0,0,0.1)" strokeWidth="3" fill="none"/>
      {/* Hip flare */}
      <ellipse cx={cx} cy={bodyBot-8} rx={bw*0.56} ry={16} fill={topColor} />
      {fat < 20 && muscle > 15 && <>
        <ellipse cx={cx-bw*0.14} cy={bodyTop+bh*0.48} rx={bw*0.14} ry={bh*0.10} fill="rgba(0,0,0,0.10)" />
        <ellipse cx={cx+bw*0.14} cy={bodyTop+bh*0.48} rx={bw*0.14} ry={bh*0.10} fill="rgba(0,0,0,0.10)" />
      </>}
      {/* Shoulder caps */}
      <ellipse cx={cx-bw/2+2} cy={armY+3} rx={shd+6} ry={shd+4} fill={topColor} />
      <ellipse cx={cx+bw/2-2} cy={armY+3} rx={shd+6} ry={shd+4} fill={topColor} />
      <ellipse cx={cx-bw/2+4} cy={armY} rx={shd*0.55} ry={shd*0.38} fill="rgba(255,255,255,0.12)" />
      <ellipse cx={cx+bw/2-4} cy={armY} rx={shd*0.55} ry={shd*0.38} fill="rgba(255,255,255,0.12)" />

      {/* NECK */}
      <rect x={cx-neck/2} y={headCY+headR-4} width={neck} height={12} rx={5} fill={skin} />

      {/* HEAD */}
      <ellipse cx={cx} cy={headCY} rx={headR} ry={headR+2} fill={skin} />
      <ellipse cx={cx} cy={headCY+headR-6} rx={headR*0.78} ry={7} fill={skin2} opacity={0.38} />

      {/* Ponytail hair */}
      <ellipse cx={cx} cy={headCY-headR+6} rx={headR} ry={headR*0.48} fill={hair} />
      <ellipse cx={cx-headR*0.65} cy={headCY-headR*0.45} rx={headR*0.26} ry={headR*0.46} fill={hair} />
      <ellipse cx={cx+headR*0.65} cy={headCY-headR*0.45} rx={headR*0.26} ry={headR*0.46} fill={hair} />
      {/* Ponytail */}
      <ellipse cx={cx+headR+2} cy={headCY-8} rx={5} ry={14} fill={hair} transform={`rotate(30,${cx+headR+2},${headCY-8})`}/>
      <path d={`M${cx+headR-2},${headCY-14} Q${cx+headR+14},${headCY} ${cx+headR+8},${headCY+16}`} stroke={hair} strokeWidth="7" fill="none" strokeLinecap="round"/>
      {/* Hair band */}
      <ellipse cx={cx+headR+1} cy={headCY-6} rx={4} ry={4} fill="#ff4081" />
      {/* Hair highlight */}
      <ellipse cx={cx-5} cy={headCY-headR+7} rx={headR*0.35} ry={headR*0.18} fill="rgba(255,255,255,0.08)" />

      {/* Ears */}
      <ellipse cx={cx-headR-1} cy={headCY+2} rx={5} ry={8} fill={skin} />
      <ellipse cx={cx+headR+1} cy={headCY+2} rx={5} ry={8} fill={skin} />
      <ellipse cx={cx-headR-1} cy={headCY+2} rx={2.5} ry={4.5} fill={skin2} />
      {/* Earring */}
      <circle cx={cx-headR-1} cy={headCY+8} r={2.5} fill="#ffd700" />

      {/* Eyebrows — arched */}
      <path d={`M${cx-20},${headCY-9} Q${cx-11},${headCY-15} ${cx-3},${headCY-10}`} stroke={hair} strokeWidth="2.2" fill="none" strokeLinecap="round"/>
      <path d={`M${cx+3},${headCY-10} Q${cx+11},${headCY-15} ${cx+20},${headCY-9}`} stroke={hair} strokeWidth="2.2" fill="none" strokeLinecap="round"/>

      {/* Eyes — larger, lashes */}
      <ellipse cx={cx-12} cy={headCY-4} rx={7.5} ry={8.5} fill="white" />
      <ellipse cx={cx+12} cy={headCY-4} rx={7.5} ry={8.5} fill="white" />
      <circle cx={cx-11} cy={headCY-3} r={5} fill="#5d3a1a" />
      <circle cx={cx+13} cy={headCY-3} r={5} fill="#5d3a1a" />
      <circle cx={cx-10} cy={headCY-2} r={2.8} fill="#2c1a0e" />
      <circle cx={cx+14} cy={headCY-2} r={2.8} fill="#2c1a0e" />
      <circle cx={cx-9}  cy={headCY-4} r={1.3} fill="white" />
      <circle cx={cx+15} cy={headCY-4} r={1.3} fill="white" />
      {/* Lashes */}
      <path d={`M${cx-19},${headCY-9} L${cx-22},${headCY-13}`} stroke={hair} strokeWidth="1.4" />
      <path d={`M${cx-13},${headCY-11} L${cx-13},${headCY-15}`} stroke={hair} strokeWidth="1.4" />
      <path d={`M${cx-7}, ${headCY-10} L${cx-6}, ${headCY-13}`} stroke={hair} strokeWidth="1.4" />
      <path d={`M${cx+7}, ${headCY-10} L${cx+6}, ${headCY-13}`} stroke={hair} strokeWidth="1.4" />
      <path d={`M${cx+13},${headCY-11} L${cx+13},${headCY-15}`} stroke={hair} strokeWidth="1.4" />
      <path d={`M${cx+19},${headCY-9} L${cx+22},${headCY-13}`} stroke={hair} strokeWidth="1.4" />

      {/* Nose */}
      <path d={`M${cx-4},${headCY+3} Q${cx},${headCY+9} ${cx+4},${headCY+3}`} stroke={skin2} strokeWidth="1.5" fill="none" strokeLinecap="round"/>
      <circle cx={cx-3.5} cy={headCY+5.5} r={1.3} fill={skin2} />
      <circle cx={cx+3.5} cy={headCY+5.5} r={1.3} fill={skin2} />

      {/* Lips */}
      <path d={`M${cx-8},${headCY+14} Q${cx},${headCY+19} ${cx+8},${headCY+14}`} stroke="#c2185b" strokeWidth="2.2" fill="rgba(194,24,91,0.25)" strokeLinecap="round"/>
      {workoutId && <rect x={cx-5} y={headCY+13.5} width={10} height={4.5} rx={2} fill="white" opacity={0.82} />}

      {/* Cheeks */}
      <ellipse cx={cx-19} cy={headCY+8} rx={6} ry={4} fill="rgba(240,100,130,0.22)" />
      <ellipse cx={cx+19} cy={headCY+8} rx={6} ry={4} fill="rgba(240,100,130,0.22)" />

      {/* SWEAT */}
      {sweating && <>
        <ellipse cx={sw1x} cy={headCY-headR+13+cos*4} rx={2.2} ry={3.6} fill="#7ecef4" opacity={0.68} />
        <ellipse cx={sw2x} cy={headCY-headR+19-cos*3} rx={1.8} ry={2.9} fill="#7ecef4" opacity={0.58} />
      </>}

      {/* LEVEL BADGE */}
      <circle cx={cx+headR+10} cy={cy0+8} r={16} fill="#e91e63" stroke="#880e4f" strokeWidth={2.2}/>
      <text x={cx+headR+10} y={cy0+14} textAnchor="middle" fontSize="11" fontWeight="900" fill="white" fontFamily="system-ui">L{level}</text>
    </svg>
  );
}

// ─── CHARACTER RENDERER ────────────────────────────────────────────────────
function CharacterRenderer({ avatar, ...props }) {
  return avatar === "female"
    ? <GymGirlCharacter {...props} />
    : <GymMaxCharacter  {...props} />;
}


function StatBar({ label, value, max=100, color, emoji }) {
  const pct = Math.max(0, Math.min(100, (value/max)*100));
  return (
    <div style={{ marginBottom:7 }}>
      <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, marginBottom:2, color:"#bbb" }}>
        <span>{emoji} {label}</span><span style={{color}}>{Math.round(value)}</span>
      </div>
      <div style={{ background:"rgba(255,255,255,0.08)", borderRadius:20, height:9, overflow:"hidden" }}>
        <div style={{ width:`${pct}%`, height:"100%", background:`linear-gradient(90deg,${color}88,${color})`, borderRadius:20, transition:"width 0.5s ease" }}/>
      </div>
    </div>
  );
}

// ─── TOAST ──────────────────────────────────────────────────────────────────
function Toast({ msg, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 2400); return () => clearTimeout(t); }, []);
  return (
    <div style={{ position:"fixed", top:22, left:"50%", transform:"translateX(-50%)", background:"rgba(20,20,40,0.97)", border:"1px solid rgba(255,255,255,0.18)", color:"#fff", padding:"11px 24px", borderRadius:40, fontSize:14, fontWeight:600, zIndex:9999, boxShadow:"0 8px 32px rgba(0,0,0,0.6)", whiteSpace:"nowrap", animation:"fadeDown 0.3s ease" }}>
      {msg}
    </div>
  );
}

// ─── GYM BACKGROUND ─────────────────────────────────────────────────────────
function GymBackground({ workoutId }) {
  const isTreadmill = workoutId === "treadmill";
  const isBike = workoutId === "bike";
  const isCardio = isTreadmill || isBike;
  return (
    <svg width="100%" viewBox="0 0 440 220" style={{ position:"absolute", inset:0, width:"100%", height:220, opacity:0.22, pointerEvents:"none" }}>
      {/* Floor */}
      <rect x={0} y={160} width={440} height={60} fill="#1a1200" />
      <rect x={0} y={158} width={440} height={5} fill="#ffd700" opacity={0.5} />

      {isCardio ? (
        /* Cardio room */
        <>
          {/* Treadmill/bike machine */}
          <rect x={140} y={105} width={160} height={55} rx={10} fill="#0a0a20" stroke="#4fc3f7" strokeWidth="1.5"/>
          <rect x={160} y={110} width={120} height={10} rx={4} fill="#4fc3f7" opacity={0.4}/>
          <ellipse cx={180} cy={155} rx={18} ry={8} fill="#4fc3f7" opacity={0.3}/>
          <ellipse cx={260} cy={155} rx={18} ry={8} fill="#4fc3f7" opacity={0.3}/>
          {/* Speed display */}
          <rect x={190} y={68} width={60} height={30} rx={6} fill="#001530" stroke="#4fc3f7" strokeWidth="1"/>
          <text x={220} y={88} textAnchor="middle" fill="#4fc3f7" fontSize="14" fontWeight="bold" fontFamily="monospace">RPM</text>
          {/* Fan */}
          <circle cx={380} cy={60} r={28} fill="none" stroke="#333" strokeWidth="2"/>
          <line x1={380} y1={33} x2={380} y2={87} stroke="#444" strokeWidth="3"/>
          <line x1={353} y1={60} x2={407} y2={60} stroke="#444" strokeWidth="3"/>
          <line x1={361} y1={41} x2={399} y2={79} stroke="#444" strokeWidth="2"/>
          <line x1={399} y1={41} x2={361} y2={79} stroke="#444" strokeWidth="2"/>
        </>
      ) : (
        /* Weight room */
        <>
          {/* Rack */}
          <rect x={30} y={75} width={12} height={85} rx={3} fill="#333"/>
          <rect x={60} y={75} width={12} height={85} rx={3} fill="#333"/>
          <rect x={30} y={80} width={42} height={8} rx={2} fill="#555"/>
          <rect x={30} y={115} width={42} height={8} rx={2} fill="#555"/>
          {/* Barbell on rack */}
          <rect x={15} y={78} width={72} height={10} rx={4} fill="#777"/>
          <rect x={10} y={75} width={16} height={16} rx={3} fill="#444"/>
          <rect x={76} y={75} width={16} height={16} rx={3} fill="#444"/>
          {/* Dumbbells on floor */}
          <rect x={340} y={148} width={40} height={12} rx={4} fill="#555"/>
          <circle cx={340} cy={154} r={8} fill="#444"/>
          <circle cx={380} cy={154} r={8} fill="#444"/>
          <rect x={370} y={148} width={40} height={12} rx={4} fill="#555"/>
          <circle cx={370} cy={154} r={8} fill="#444"/>
          <circle cx={410} cy={154} r={8} fill="#444"/>
          {/* Mirror */}
          <rect x={100} y={20} width={240} height={120} rx={4} fill="#0a0a15" stroke="#555" strokeWidth="2"/>
          <rect x={104} y={24} width={232} height={112} rx={2} fill="#0d0d20" opacity={0.6}/>
          <line x1={104} y1={24} x2={336} y2={136} stroke="rgba(255,255,255,0.04)" strokeWidth="40"/>
          {/* Weight plates on wall */}
          {[0,1,2,3].map(i => (
            <circle key={i} cx={30+i*14} cy={40} r={12} fill="none" stroke={["#e63946","#457b9d","#2d6a4f","#ffd700"][i]} strokeWidth="3"/>
          ))}
        </>
      )}

      {/* Wall panels */}
      {[0,1,2,3,4,5,6].map(i => (
        <rect key={i} x={i*65} y={0} width={62} height={160} rx={0} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1"/>
      ))}
      {/* Ceiling lights */}
      {[0,1,2].map(i => (
        <ellipse key={i} cx={80+i*140} cy={8} rx={25} ry={5} fill="#fff9c4" opacity={0.3}/>
      ))}
    </svg>
  );
}

// ─── WORKOUT SCREEN ─────────────────────────────────────────────────────────
function WorkoutScreen({ workout, muscle, fat, level, avatar, onComplete, onCancel }) {
  const [frame, setFrame]   = useState(0);
  const [phase, setPhase]   = useState("ready"); // ready | active | rest | done
  const [set, setSet]       = useState(1);
  const [reps, setReps]     = useState(0);
  const [progress, setProgress] = useState(0);
  const [tapFlash, setTapFlash] = useState(false);
  const animRef = useRef(null);
  const frameRef = useRef(0);
  const TARGET_REPS = 12;

  // Continuous animation loop
  useEffect(() => {
    if (phase !== "active" && phase !== "rest") return;
    const loop = () => {
      frameRef.current = (frameRef.current + 0.022) % 1;
      setFrame(frameRef.current);
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [phase]);

  const handleTap = () => {
    if (phase !== "active") return;
    setTapFlash(true);
    setTimeout(() => setTapFlash(false), 120);
    const newReps = reps + 1;
    setReps(newReps);
    const newProg = progress + (100 / (workout.sets * TARGET_REPS));
    setProgress(Math.min(newProg, 100));
    if (newReps >= TARGET_REPS) {
      if (set >= workout.sets) {
        setPhase("done");
        setTimeout(onComplete, 800);
      } else {
        setPhase("rest");
        setTimeout(() => { setSet(s => s+1); setReps(0); setPhase("active"); }, 2000);
      }
    }
  };

  const bgColor = {
    biceps:"linear-gradient(160deg,#1a0030,#3d0060)",
    triceps:"linear-gradient(160deg,#001a3d,#003d7a)",
    shoulders:"linear-gradient(160deg,#1a2500,#3d5a00)",
    legs:"linear-gradient(160deg,#1a0a00,#4a1800)",
    back:"linear-gradient(160deg,#001a1a,#004a4a)",
    chest:"linear-gradient(160deg,#1a0000,#4a0000)",
    calves:"linear-gradient(160deg,#001a0a,#004a2a)",
    forearms:"linear-gradient(160deg,#1a1000,#4a3000)",
    treadmill:"linear-gradient(160deg,#00101a,#003050)",
    bike:"linear-gradient(160deg,#101a00,#304a00)",
  }[workout.id] || "linear-gradient(160deg,#0f0c29,#24243e)";

  return (
    <div style={{ position:"fixed", inset:0, background:bgColor, zIndex:100, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"flex-start", padding:"20px 16px 100px", overflowY:"auto" }}>
      {/* Header */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", width:"100%", maxWidth:420, marginBottom:12 }}>
        <div style={{ fontSize:13, color:"rgba(255,255,255,0.6)" }}>TREINO EM ANDAMENTO</div>
        <button onClick={onCancel} style={{ background:"rgba(255,255,255,0.1)", border:"1px solid rgba(255,255,255,0.2)", color:"#aaa", padding:"6px 16px", borderRadius:20, cursor:"pointer", fontSize:13 }}>Sair</button>
      </div>

      {/* Workout title */}
      <div style={{ fontSize:28, fontWeight:900, color:"#fff", letterSpacing:2, textAlign:"center", marginBottom:4, textShadow:"0 0 30px rgba(255,255,255,0.3)" }}>
        {workout.emoji} {workout.name.toUpperCase()}
      </div>
      <div style={{ fontSize:13, color:"rgba(255,255,255,0.5)", marginBottom:16 }}>
        Série {set} de {workout.sets} · {reps}/{TARGET_REPS} reps
      </div>

      {/* ANIMATED CHARACTER — full view */}
      <div style={{ background:"rgba(0,0,0,0.35)", borderRadius:28, padding:"0 10px 8px", marginBottom:16, border:"1px solid rgba(255,255,255,0.10)", width:"100%", maxWidth:300, display:"flex", justifyContent:"center", position:"relative", overflow:"hidden", minHeight:240 }}>
        <GymBackground workoutId={workout.id} />
        <div style={{ position:"relative", zIndex:2, paddingTop:16 }}>
          <CharacterRenderer avatar={avatar} muscle={muscle} fat={fat} level={level}
            animFrame={phase === "active" || phase === "rest" ? frame : 0}
            workoutId={phase === "active" || phase === "rest" ? workout.id : null} />
        </div>
      </div>

      {/* Progress bar */}
      <div style={{ width:"100%", maxWidth:380, marginBottom:16 }}>
        <div style={{ background:"rgba(255,255,255,0.08)", borderRadius:20, height:14, overflow:"hidden", boxShadow:"inset 0 2px 6px rgba(0,0,0,0.3)" }}>
          <div style={{ width:`${progress}%`, height:"100%", background:"linear-gradient(90deg,#ff6b6b,#ffd700)", borderRadius:20, transition:"width 0.2s", boxShadow:"0 0 12px rgba(255,200,0,0.5)" }}/>
        </div>
        <div style={{ display:"flex", justifyContent:"space-between", marginTop:4, fontSize:11, color:"rgba(255,255,255,0.4)" }}>
          <span>Progresso total</span><span>{Math.round(progress)}%</span>
        </div>
      </div>

      {/* Set indicators */}
      <div style={{ display:"flex", gap:8, marginBottom:20 }}>
        {Array.from({length:workout.sets}).map((_,i) => (
          <div key={i} style={{ width:32, height:32, borderRadius:"50%", background: i < set-1 ? "#ffd700" : i === set-1 ? (phase==="active"?"#ff6b6b":"rgba(255,255,255,0.15)") : "rgba(255,255,255,0.08)", border:`2px solid ${i < set-1 ? "#ffd700" : i===set-1 ? "#ff6b6b" : "rgba(255,255,255,0.15)"}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:14, fontWeight:700, color:"#fff" }}>
            {i < set-1 ? "✓" : i+1}
          </div>
        ))}
      </div>

      {/* Action */}
      {phase === "done" && (
        <div style={{ fontSize:22, color:"#ffd700", fontWeight:800 }}>🏆 Série completa!</div>
      )}
      {phase === "rest" && (
        <div style={{ fontSize:18, color:"#81c784", fontWeight:700, animation:"pulse 1s infinite" }}>💤 Descansando... próxima série em breve</div>
      )}
      {phase === "ready" && (
        <button onClick={() => setPhase("active")}
          style={{ background:"linear-gradient(135deg,#00b09b,#96c93d)", border:"none", color:"white", fontSize:18, fontWeight:800, padding:"18px 48px", borderRadius:40, cursor:"pointer", boxShadow:"0 8px 28px rgba(0,200,150,0.4)", letterSpacing:1 }}>
          🚀 INICIAR TREINO
        </button>
      )}
      {phase === "active" && (
        <button
          onPointerDown={handleTap}
          style={{ background: tapFlash ? "linear-gradient(135deg,#ff9800,#ffd700)" : "linear-gradient(135deg,#e63946,#ff6b6b)", border:"none", color:"white", fontSize:24, fontWeight:900, padding:"22px 56px", borderRadius:40, cursor:"pointer", transform: tapFlash ? "scale(0.93)" : "scale(1)", transition:"all 0.08s", boxShadow: tapFlash ? "0 2px 12px rgba(255,150,0,0.5)" : "0 8px 28px rgba(230,57,70,0.5)", letterSpacing:2, userSelect:"none", WebkitUserSelect:"none", touchAction:"none" }}>
          💪 TAP!
        </button>
      )}
      {phase === "active" && (
        <div style={{ marginTop:12, fontSize:12, color:"rgba(255,255,255,0.35)" }}>Toque para executar cada repetição</div>
      )}
    </div>
  );
}

// ─── ANIMATED CARDIO SCENE ──────────────────────────────────────────────────
function TreadmillScene({ frame, muscle, fat, level, avatar }) {
  const sin = Math.sin(frame * Math.PI * 2);
  const cos = Math.cos(frame * Math.PI * 2);
  // Belt moves: stripes scroll
  const beltOffset = (frame * 120) % 40;
  // Speed lines
  const speedLines = [0,1,2,3,4].map(i => ({
    x: 20 + i*55 - (frame * 180) % 55,
    y: 148 + (i % 2) * 8,
    len: 18 + (i%3)*10,
  }));

  return (
    <svg width="300" height="320" viewBox="0 0 300 320" style={{ display:"block", margin:"0 auto" }}>
      {/* Background gym wall */}
      <rect x={0} y={0} width={300} height={320} fill="#0a0e1a" />
      <rect x={0} y={0} width={300} height={180} fill="#0d1220" />
      {/* Wall panels */}
      {[0,1,2,3,4].map(i=>(
        <rect key={i} x={i*62} y={0} width={60} height={175} fill="none" stroke="rgba(79,195,247,0.06)" strokeWidth="1"/>
      ))}
      {/* Ceiling light strip */}
      <rect x={40} y={2} width={220} height={6} rx={3} fill="rgba(79,195,247,0.18)"/>
      <rect x={40} y={2} width={220} height={6} rx={3} fill="url(#lightGlow)" opacity={0.6}/>
      <defs>
        <radialGradient id="lightGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#4fc3f7" stopOpacity="0.5"/>
          <stop offset="100%" stopColor="#4fc3f7" stopOpacity="0"/>
        </radialGradient>
      </defs>
      {/* Speed lines (motion blur) */}
      {speedLines.map((l,i)=>(
        <line key={i} x1={l.x} y1={l.y} x2={l.x - l.len} y2={l.y}
          stroke="#4fc3f7" strokeWidth={1.2} opacity={0.22 + (i%3)*0.07}/>
      ))}

      {/* TREADMILL MACHINE */}
      {/* Uprights */}
      <rect x={85} y={68} width={8} height={110} rx={3} fill="#1a2233"/>
      <rect x={207} y={68} width={8} height={110} rx={3} fill="#1a2233"/>
      {/* Handlebars */}
      <rect x={80} y={68} width={18} height={6} rx={3} fill="#2a3a55"/>
      <rect x={202} y={68} width={18} height={6} rx={3} fill="#2a3a55"/>
      {/* Console/display */}
      <rect x={108} y={52} width={84} height={40} rx={6} fill="#0f1826" stroke="#4fc3f7" strokeWidth="1.2"/>
      <rect x={113} y={57} width={74} height={28} rx={4} fill="#061020"/>
      {/* Speed display */}
      <text x={150} y={74} textAnchor="middle" fill="#4fc3f7" fontSize="13" fontWeight="bold" fontFamily="monospace">{Math.round(8 + sin * 2)} km/h</text>
      {/* Console buttons */}
      <circle cx={122} cy={83} r={4} fill="#ff4444" opacity={0.8}/>
      <circle cx={134} cy={83} r={4} fill="#44ff88" opacity={0.8}/>
      {/* Running deck */}
      <rect x={75} y={175} width={150} height={18} rx={4} fill="#1a2233" stroke="#263550" strokeWidth="1"/>
      {/* Moving belt — clipped stripes */}
      <clipPath id="beltClip">
        <rect x={76} y={176} width={148} height={16} rx={3}/>
      </clipPath>
      <g clipPath="url(#beltClip)">
        <rect x={76} y={176} width={148} height={16} fill="#111827"/>
        {Array.from({length:8}).map((_,i)=>(
          <rect key={i} x={76 + ((i*20 - beltOffset + 160) % 148)} y={176} width={8} height={16} fill="#1e2d45" opacity={0.9}/>
        ))}
      </g>
      {/* Belt end rollers */}
      <ellipse cx={79} cy={184} rx={5} ry={8} fill="#263550"/>
      <ellipse cx={221} cy={184} rx={5} ry={8} fill="#263550"/>
      {/* Side rails */}
      <rect x={75} y={170} width={8} height={22} rx={2} fill="#263550"/>
      <rect x={217} y={170} width={8} height={22} rx={2} fill="#263550"/>
      {/* Floor shadow */}
      <ellipse cx={150} cy={205} rx={75} ry={8} fill="rgba(0,0,0,0.4)"/>

      {/* CHARACTER on treadmill */}
      <g transform="translate(0, -10)">
        <CharacterRenderer avatar={avatar} muscle={muscle} fat={fat} level={level}
          animFrame={frame} workoutId="treadmill"/>
      </g>
    </svg>
  );
}

function BikeScene({ frame, muscle, fat, level, avatar }) {
  const sin = Math.sin(frame * Math.PI * 2);
  // Wheel rotation
  const wheelAngle = frame * 360 * 3;
  const pedalAngle = frame * 360 * 2;
  const spokeCount = 8;

  return (
    <svg width="300" height="320" viewBox="0 0 300 320" style={{ display:"block", margin:"0 auto" }}>
      {/* Background */}
      <rect x={0} y={0} width={300} height={320} fill="#0a120a" />
      <rect x={0} y={0} width={300} height={175} fill="#0d1610" />
      {/* Wall panels */}
      {[0,1,2,3,4].map(i=>(
        <rect key={i} x={i*62} y={0} width={60} height={170} fill="none" stroke="rgba(129,199,132,0.06)" strokeWidth="1"/>
      ))}
      {/* Ceiling strip */}
      <rect x={40} y={2} width={220} height={5} rx={3} fill="rgba(129,199,132,0.18)"/>
      {/* RPM / distance display board on wall */}
      <rect x={95} y={18} width={110} height={38} rx={6} fill="#0a150a" stroke="#81c784" strokeWidth="1"/>
      <text x={150} y={35} textAnchor="middle" fill="#81c784" fontSize="10" fontFamily="monospace">RPM</text>
      <text x={150} y={50} textAnchor="middle" fill="#a5d6a7" fontSize="13" fontWeight="bold" fontFamily="monospace">{Math.round(65 + sin * 10)}</text>

      {/* STATIC BIKE FRAME */}
      {/* Rear frame */}
      <line x1={150} y1={170} x2={115} y2={210} stroke="#263530" strokeWidth="6" strokeLinecap="round"/>
      <line x1={150} y1={170} x2={185} y2={210} stroke="#263530" strokeWidth="6" strokeLinecap="round"/>
      {/* Front fork */}
      <line x1={150} y1={130} x2={185} y2={170} stroke="#263530" strokeWidth="6" strokeLinecap="round"/>
      <line x1={150} y1={130} x2={185} y2={210} stroke="#263530" strokeWidth="5" strokeLinecap="round"/>
      {/* Top tube */}
      <line x1={115} y1={155} x2={150} y2={130} stroke="#263530" strokeWidth="5" strokeLinecap="round"/>
      {/* Seat tube */}
      <line x1={115} y1={155} x2={115} y2={210} stroke="#263530" strokeWidth="6" strokeLinecap="round"/>

      {/* Rear wheel */}
      <circle cx={115} cy={210} r={32} fill="none" stroke="#1c2820" strokeWidth="6"/>
      <circle cx={115} cy={210} r={28} fill="none" stroke="#263530" strokeWidth="2"/>
      {Array.from({length:spokeCount}).map((_,i)=>{
        const a = (wheelAngle + i*(360/spokeCount)) * Math.PI/180;
        return <line key={i} x1={115} y1={210}
          x2={115+Math.cos(a)*28} y2={210+Math.sin(a)*28}
          stroke="#4a6055" strokeWidth="1.5" opacity={0.7}/>;
      })}
      <circle cx={115} cy={210} r={5} fill="#81c784"/>

      {/* Front wheel */}
      <circle cx={185} cy={210} r={32} fill="none" stroke="#1c2820" strokeWidth="6"/>
      <circle cx={185} cy={210} r={28} fill="none" stroke="#263530" strokeWidth="2"/>
      {Array.from({length:spokeCount}).map((_,i)=>{
        const a = (wheelAngle + i*(360/spokeCount)) * Math.PI/180;
        return <line key={i} x1={185} y1={210}
          x2={185+Math.cos(a)*28} y2={210+Math.sin(a)*28}
          stroke="#4a6055" strokeWidth="1.5" opacity={0.7}/>;
      })}
      <circle cx={185} cy={210} r={5} fill="#81c784"/>

      {/* Crank / pedals */}
      <circle cx={150} cy={185} r={8} fill="#2d3d30" stroke="#81c784" strokeWidth="1.5"/>
      {/* Crank arms */}
      {[0, Math.PI].map((offset, i) => {
        const a = (pedalAngle * Math.PI/180) + offset;
        const px = 150 + Math.cos(a)*18;
        const py = 185 + Math.sin(a)*18;
        return (
          <g key={i}>
            <line x1={150} y1={185} x2={px} y2={py} stroke="#4a6055" strokeWidth="4" strokeLinecap="round"/>
            <rect x={px-7} y={py-3} width={14} height={6} rx={2} fill="#263530" stroke="#81c784" strokeWidth="1"
              transform={`rotate(${pedalAngle + i*180},${px},${py})`}/>
          </g>
        );
      })}

      {/* Chain ring */}
      <circle cx={150} cy={185} r={16} fill="none" stroke="#4a6055" strokeWidth="2.5"/>

      {/* Handlebar */}
      <line x1={150} y1={130} x2={172} y2={120} stroke="#2d3d30" strokeWidth="5" strokeLinecap="round"/>
      <line x1={172} y1={112} x2={172} y2={128} stroke="#2d3d30" strokeWidth="4" strokeLinecap="round"/>

      {/* Seat */}
      <rect x={100} y={148} width={30} height={8} rx={4} fill="#1a2820"/>
      <line x1={115} y1={156} x2={115} y2={175} stroke="#263530" strokeWidth="4"/>

      {/* Floor */}
      <rect x={60} y={240} width={180} height={6} rx={2} fill="#0f1a10" stroke="#1c2820" strokeWidth="1"/>
      <ellipse cx={150} cy={248} rx={80} ry={7} fill="rgba(0,0,0,0.35)"/>

      {/* CHARACTER on bike */}
      <g transform="translate(0, -28)">
        <CharacterRenderer avatar={avatar} muscle={muscle} fat={fat} level={level}
          animFrame={frame} workoutId="bike"/>
      </g>
    </svg>
  );
}

// ─── CARDIO SCREEN ──────────────────────────────────────────────────────────
function CardioScreen({ cardio, muscle, fat, level, avatar, onComplete, onCancel }) {
  const [frame, setFrame] = useState(0);
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState(false);
  const [taps, setTaps] = useState(0);
  const animRef = useRef(null);
  const frameRef = useRef(0);
  const progRef = useRef(0);
  const decayRef = useRef(null);

  useEffect(() => {
    // Always animate the scene (idle slow + active fast)
    const speed = active ? 0.035 : 0.008;
    const loop = () => {
      frameRef.current = (frameRef.current + (active ? 0.035 : 0.008)) % 1;
      setFrame(frameRef.current);
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [active]);

  useEffect(() => {
    if (!active) return;
    decayRef.current = setInterval(() => {
      progRef.current = Math.max(0, progRef.current - 0.8);
      setProgress(progRef.current);
    }, 150);
    return () => clearInterval(decayRef.current);
  }, [active]);

  const handleTap = () => {
    if (!active) { setActive(true); return; }
    progRef.current = Math.min(100, progRef.current + 5);
    setTaps(t => t+1);
    setProgress(progRef.current);
    if (progRef.current >= 100) {
      clearInterval(decayRef.current);
      cancelAnimationFrame(animRef.current);
      setTimeout(onComplete, 500);
    }
  };

  const bgColor = cardio.id === "treadmill"
    ? "linear-gradient(160deg,#00101a,#003050)"
    : "linear-gradient(160deg,#081208,#0f2010)";

  return (
    <div style={{ position:"fixed", inset:0, background:bgColor, zIndex:100, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"flex-start", padding:"20px 16px 80px", overflowY:"auto" }}>
      <div style={{ display:"flex", justifyContent:"space-between", width:"100%", maxWidth:420, marginBottom:12 }}>
        <div style={{ fontSize:13, color:"rgba(255,255,255,0.6)" }}>CARDIO</div>
        <button onClick={onCancel} style={{ background:"rgba(255,255,255,0.1)", border:"1px solid rgba(255,255,255,0.2)", color:"#aaa", padding:"6px 16px", borderRadius:20, cursor:"pointer", fontSize:13 }}>Sair</button>
      </div>
      <div style={{ fontSize:28, fontWeight:900, color:"#fff", letterSpacing:2, marginBottom:4 }}>{cardio.emoji} {cardio.name.toUpperCase()}</div>
      <div style={{ fontSize:13, color:"rgba(255,255,255,0.4)", marginBottom:12 }}>
        {active ? "Mantenha o ritmo! Não pare!" : "Toque para começar"}
      </div>

      {/* Animated scene */}
      <div style={{ borderRadius:20, overflow:"hidden", marginBottom:14, border:"1px solid rgba(255,255,255,0.08)", width:"100%", maxWidth:300 }}>
        {cardio.id === "treadmill"
          ? <TreadmillScene frame={frame} muscle={muscle} fat={fat} level={level} avatar={avatar}/>
          : <BikeScene      frame={frame} muscle={muscle} fat={fat} level={level} avatar={avatar}/>
        }
      </div>

      {/* Speed bars */}
      <div style={{ display:"flex", gap:5, marginBottom:10 }}>
        {Array.from({length:5}).map((_,i) => (
          <div key={i} style={{ width:18, height:18+(i*5), borderRadius:3,
            background: active && progress > i*20
              ? cardio.id==="treadmill" ? "#4fc3f7" : "#81c784"
              : "rgba(255,255,255,0.08)",
            transition:"background 0.2s" }}/>
        ))}
      </div>

      {/* Progress bar */}
      <div style={{ width:"100%", maxWidth:380, marginBottom:16 }}>
        <div style={{ background:"rgba(255,255,255,0.08)", borderRadius:20, height:14, overflow:"hidden" }}>
          <div style={{ width:`${progress}%`, height:"100%",
            background: cardio.id==="treadmill"
              ? "linear-gradient(90deg,#4fc3f7,#00e5ff)"
              : "linear-gradient(90deg,#66bb6a,#a5d6a7)",
            borderRadius:20, transition:"width 0.1s",
            boxShadow: cardio.id==="treadmill" ? "0 0 14px rgba(0,220,255,0.5)" : "0 0 14px rgba(100,200,100,0.5)" }}/>
        </div>
        <div style={{ textAlign:"right", fontSize:11, color:"rgba(255,255,255,0.4)", marginTop:3 }}>{Math.round(progress)}%</div>
      </div>

      <button onPointerDown={handleTap}
        style={{ background: active
          ? cardio.id==="treadmill" ? "linear-gradient(135deg,#0077b6,#00b4d8)" : "linear-gradient(135deg,#2e7d32,#66bb6a)"
          : "linear-gradient(135deg,#00b09b,#96c93d)",
          border:"none", color:"white", fontSize:22, fontWeight:900, padding:"20px 52px", borderRadius:40,
          cursor:"pointer", userSelect:"none", WebkitUserSelect:"none", touchAction:"none", letterSpacing:1,
          boxShadow: active ? "0 8px 28px rgba(0,180,100,0.4)" : "0 8px 28px rgba(0,200,150,0.4)" }}>
        {active ? (cardio.id === "bike" ? "🚴 PEDALAR!" : "🏃 CORRER!") : "🚀 COMEÇAR"}
      </button>
      {active && <div style={{ marginTop:10, fontSize:12, color:"rgba(255,255,255,0.35)" }}>Taps: {taps} · Não pare ou o progresso cai!</div>}
    </div>
  );
}

// ─── MAIN APP ───────────────────────────────────────────────────────────────
export default function GymMaxApp() {
  const [g, setG]       = useState(() => loadState() || INITIAL_STATE);
  const [toasts, setToasts]   = useState([]);
  const [animating, setAnimating] = useState(false);
  const [idleFrame, setIdleFrame] = useState(0);
  const [activeWorkout, setActiveWorkout] = useState(null);
  const [activeCardio, setActiveCardio]   = useState(null);
  const idleRef = useRef(0);
  const idleAnimRef = useRef(null);
  const [timeNow, setTimeNow] = useState(Date.now());

  // Idle breathing animation
  useEffect(() => {
    const loop = () => {
      idleRef.current = (idleRef.current + 0.006) % 1;
      setIdleFrame(idleRef.current);
      idleAnimRef.current = requestAnimationFrame(loop);
    };
    idleAnimRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(idleAnimRef.current);
  }, []);

  // Auto-save whenever game state changes
  useEffect(() => { saveState(g); }, [g]);

  // Hunger + energy + atrophy decay — roda a cada segundo
  useEffect(() => {
    const t = setInterval(() => {
      setTimeNow(Date.now());
      setG(prev => {
        const now = Date.now();

        // ── FOME: cai rápido (~100 em ~4 min de jogo = 0.42/s)
        const newHunger = Math.max(0, prev.hunger - 0.42);

        // ── ENERGIA: recupera se parado (não está em treino ativo)
        // Sobe 0.08/s quando descansando (chega de 0→100 em ~21 min)
        const newEnergy = Math.min(100, prev.energy + 0.08);

        // ── FELICIDADE cai se com muita fome
        const newHappiness = newHunger < 20
          ? Math.max(0, prev.happiness - 0.06)
          : prev.happiness;

        // ── ATROFIA MUSCULAR por inatividade
        // Tempo sem treinar em horas (em tempo real)
        const hoursIdle = (now - (prev.lastTraining || now)) / 3600000;
        let newMuscle = prev.muscle;
        let newFat    = prev.fat;

        if (hoursIdle >= 48) {
          // +48h sem treinar: reseta para estado inicial gradualmente (rápido)
          newMuscle = Math.max(10, prev.muscle - 0.006);
          newFat    = Math.min(30, prev.fat    + 0.003);
        } else if (hoursIdle >= 1) {
          // Após 1h sem treinar: perde ganhos lentamente
          newMuscle = Math.max(10, prev.muscle - 0.001);
        }

        return {
          ...prev,
          hunger:    newHunger,
          energy:    newEnergy,
          happiness: newHappiness,
          muscle:    newMuscle,
          fat:       newFat,
        };
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const toast = (msg) => setToasts(p => [...p, { id:Date.now()+Math.random(), msg }]);

  const applyUpdate = (changes, msg) => {
    setG(prev => {
      let n = { ...prev };
      if (changes.xp) {
        n.xp = prev.xp + changes.xp;
        if (n.xp >= n.xpToNext) {
          n.level = prev.level + 1;
          n.xp -= n.xpToNext;
          n.xpToNext = Math.round(prev.xpToNext * 1.45);
          n.coins = prev.coins + 30;
          toast(`🎉 LEVEL UP! Nível ${n.level}! +30 moedas!`);
          const ph = PHASES.slice().reverse().find(p => p.minLevel <= n.level);
          if (ph && ph.name !== prev.phase) { n.phase = ph.name; toast(`⭐ Fase: ${ph.name}!`); }
        }
      }
      Object.keys(changes).forEach(k => { if (k !== "xp") n[k] = changes[k]; });
      n.hunger    = Math.max(0,   Math.min(100, n.hunger    ?? prev.hunger));
      n.energy    = Math.max(0,   Math.min(100, n.energy    ?? prev.energy));
      n.happiness = Math.max(0,   Math.min(100, n.happiness ?? prev.happiness));
      n.muscle    = Math.max(0,   n.muscle ?? prev.muscle);
      n.fat       = Math.max(0,   n.fat    ?? prev.fat);
      n.weight    = 60 + Math.round((n.muscle)*0.8 + (n.fat)*1.2);
      return n;
    });
    if (msg) toast(msg);
    setAnimating(true); setTimeout(() => setAnimating(false), 600);
  };

  const eatFood = (food) => {
    if (g.hunger > 96) { toast(g.avatar==="female" ? "😤 Ela está cheia!" : "😤 Ele está cheio!"); return; }
    applyUpdate({
      hunger: g.hunger + food.hunger,
      fat: Math.max(0, g.fat + food.fat),
      muscle: g.muscle + food.muscle,
      energy: g.energy + food.energy,
      happiness: g.happiness + (food.healthy ? 5 : -3),
      xp: food.healthy ? 5 : 0,
      lastFed: Date.now(),
    }, food.healthy ? `✅ ${food.name}! +proteína` : `🍔 ${food.name}... vai precisar treinar mais!`);
  };

  const completeWorkout = (workout) => {
    const currentList = g.avatar === "female" ? WORKOUTS_FEMALE : WORKOUTS;
    const newCycle = { ...g.cycleProgress, [workout.id]: 1 };
    const allDone  = currentList.every(w => newCycle[w.id] === 1);
    let extra = {};
    if (allDone) {
      extra = { cycleProgress: Object.fromEntries(currentList.map(w=>[w.id,0])), completedCycles: g.completedCycles+1, coins: g.coins+20, day: g.day+1 };
      toast("🏆 Ciclo completo! +20 moedas! Novo dia!");
    } else {
      extra = { cycleProgress: newCycle };
    }
    applyUpdate({ muscle: g.muscle+workout.muscle, fat: Math.max(0,g.fat+workout.fat), energy: g.energy+workout.energy, happiness: g.happiness+8, xp: workout.xp, totalTrainingSessions: g.totalTrainingSessions+1, lastTraining: Date.now(), ...extra },
      `💪 ${workout.name} concluído! +${workout.muscle} músculo`);
    setActiveWorkout(null);
  };

  const completeCardio = (cardio) => {
    applyUpdate({ fat: Math.max(0,g.fat+cardio.fat), muscle: g.muscle+cardio.muscle, energy: g.energy+cardio.energy, happiness: g.happiness+10, xp: cardio.xp, cardioStreak: g.cardioStreak+1, lastCardio: Date.now(), lastTraining: Date.now() },
      `🏃 ${cardio.name} feito! -${Math.abs(cardio.fat)} gordura`);
    setActiveCardio(null);
  };

  const phase = PHASES.slice().reverse().find(p => p.minLevel <= g.level) || PHASES[0];
  const cycleCount = Object.values(g.cycleProgress).filter(v=>v===1).length;
  const hungerTime = Math.max(0, 180 - Math.round((timeNow - g.lastFed)/60000));

  const NAV = [
    { key:"home",   emoji:"🏠", label:"Home"   },
    { key:"gym",    emoji:"🏋️", label:"Treino"  },
    { key:"cardio", emoji:"🚴", label:"Cardio"  },
    { key:"food",   emoji:"🥗", label:"Refeição"},
    { key:"junk",   emoji:"🍔", label:"Lixo"    },
    { key:"stats",  emoji:"📊", label:"Stats"   },
  ];

  return (
    <div style={{ minHeight:"100vh", background:"linear-gradient(160deg,#0f0c29 0%,#1a1a3e 45%,#24243e 100%)", fontFamily:"'Segoe UI',system-ui,sans-serif", paddingBottom:90 }}>
      <style>{`
        @keyframes fadeDown { from{opacity:0;transform:translate(-50%,-18px)} to{opacity:1;transform:translate(-50%,0)} }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.6} }
        .nbtn:active { transform:scale(0.92) !important; }
        * { box-sizing:border-box; }
      `}</style>

      {toasts.map(t => <Toast key={t.id} msg={t.msg} onDone={()=>setToasts(p=>p.filter(x=>x.id!==t.id))} />)}

      {/* WORKOUT OVERLAY */}
      {activeWorkout && (
        <WorkoutScreen workout={activeWorkout} muscle={g.muscle} fat={g.fat} level={g.level} avatar={g.avatar}
          onComplete={() => completeWorkout(activeWorkout)}
          onCancel={() => setActiveWorkout(null)} />
      )}
      {activeCardio && (
        <CardioScreen cardio={activeCardio} muscle={g.muscle} fat={g.fat} level={g.level} avatar={g.avatar}
          onComplete={() => completeCardio(activeCardio)}
          onCancel={() => setActiveCardio(null)} />
      )}

      <div style={{ maxWidth:440, margin:"0 auto", padding:"12px 12px 0" }}>

        {/* HEADER */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
          <div>
            <div style={{ fontSize:11, color:"#666", letterSpacing:2 }}>GYM MAX</div>
            <div style={{ fontSize:20, fontWeight:900, color:"#fff", letterSpacing:1 }}>{g.name}</div>
          </div>
          <div style={{ textAlign:"center" }}>
            <div style={{ fontSize:11, color:phase.color }}>{phase.emoji} {phase.name}</div>
            <div style={{ fontSize:10, color:"#444", marginTop:1 }}>💾 salvo</div>
          </div>
          <div style={{ textAlign:"right" }}>
            <div style={{ fontSize:18, fontWeight:800, color:"#ffd700" }}>🪙{g.coins}</div>
            <div style={{ fontSize:11, color:"#555" }}>moedas</div>
          </div>
        </div>

        {/* XP */}
        <div style={{ background:"rgba(255,255,255,0.05)", borderRadius:12, padding:"8px 14px", marginBottom:10, border:"1px solid rgba(255,255,255,0.07)" }}>
          <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, color:"#888", marginBottom:3 }}>
            <span>⭐ Nível {g.level}</span><span>{g.xp}/{g.xpToNext} XP</span>
          </div>
          <div style={{ background:"rgba(255,255,255,0.08)", borderRadius:20, height:7, overflow:"hidden" }}>
            <div style={{ width:`${(g.xp/g.xpToNext)*100}%`, height:"100%", background:"linear-gradient(90deg,#ffd700,#ff8c00)", borderRadius:20, transition:"width 0.5s" }}/>
          </div>
        </div>

        {/* CHARACTER CARD */}
        <div style={{ background:"rgba(255,255,255,0.04)", borderRadius:28, padding:"18px 12px 10px", marginBottom:10, border:"1px solid rgba(255,255,255,0.07)", display:"flex", flexDirection:"column", alignItems:"center", position:"relative", overflow:"hidden" }}>
          {/* gym BG decoration */}
          <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center", opacity:0.03, fontSize:160, pointerEvents:"none" }}>🏋️</div>
          {/* Avatar switcher */}
          <div style={{ position:"absolute", top:10, right:12, display:"flex", gap:5, zIndex:2 }}>
            <button className="nbtn" onClick={()=>setG(p=>({...p,avatar:"male"}))}
              style={{ background:g.avatar==="male"?"rgba(100,181,246,0.25)":"rgba(255,255,255,0.06)", border:g.avatar==="male"?"1px solid #64b5f6":"1px solid rgba(255,255,255,0.1)", borderRadius:10, padding:"4px 9px", cursor:"pointer", fontSize:13, color:g.avatar==="male"?"#64b5f6":"#666", fontWeight:700 }}>♂</button>
            <button className="nbtn" onClick={()=>setG(p=>({...p,avatar:"female"}))}
              style={{ background:g.avatar==="female"?"rgba(240,98,146,0.25)":"rgba(255,255,255,0.06)", border:g.avatar==="female"?"1px solid #f06292":"1px solid rgba(255,255,255,0.1)", borderRadius:10, padding:"4px 9px", cursor:"pointer", fontSize:13, color:g.avatar==="female"?"#f06292":"#666", fontWeight:700 }}>♀</button>
          </div>
          <CharacterRenderer avatar={g.avatar} muscle={g.muscle} fat={g.fat} level={g.level} animFrame={idleFrame} workoutId={null}/>
          {/* Status chips */}
          <div style={{ display:"flex", gap:8, marginTop:6, flexWrap:"wrap", justifyContent:"center" }}>
            {g.hunger < 25 && <div style={{ background:"rgba(230,57,70,0.2)", border:"1px solid rgba(230,57,70,0.4)", borderRadius:20, padding:"3px 10px", fontSize:11, color:"#ff6b6b" }}>😫 Faminto!</div>}
            {g.fat > 22    && <div style={{ background:"rgba(255,183,77,0.15)", border:"1px solid rgba(255,183,77,0.3)", borderRadius:20, padding:"3px 10px", fontSize:11, color:"#ffb74d" }}>🔥 Treino urgente!</div>}
            {g.energy < 20 && <div style={{ background:"rgba(100,181,246,0.15)", border:"1px solid rgba(100,181,246,0.3)", borderRadius:20, padding:"3px 10px", fontSize:11, color:"#90caf9" }}>💤 Cansado</div>}
            {(() => {
              const h = (Date.now() - (g.lastTraining || Date.now())) / 3600000;
              if (h >= 48) return <div style={{ background:"rgba(206,147,216,0.2)", border:"1px solid rgba(206,147,216,0.4)", borderRadius:20, padding:"3px 10px", fontSize:11, color:"#ce93d8" }}>📉 Atrofiando!</div>;
              if (h >= 1)  return <div style={{ background:"rgba(255,235,59,0.12)", border:"1px solid rgba(255,235,59,0.3)", borderRadius:20, padding:"3px 10px", fontSize:11, color:"#fff176" }}>⚠️ Sem treinar há {Math.round(h)}h</div>;
              return null;
            })()}
          </div>
        </div>

        {/* STATS */}
        <div style={{ background:"rgba(255,255,255,0.04)", borderRadius:20, padding:"14px 16px", marginBottom:10, border:"1px solid rgba(255,255,255,0.07)" }}>
          <StatBar label="Fome" value={g.hunger} color="#ff8a65" emoji="🍽️"/>
          <StatBar label="Energia" value={g.energy} color="#81c784" emoji="⚡"/>
          <StatBar label="Felicidade" value={g.happiness} color="#ba68c8" emoji="😊"/>
          <div style={{ display:"flex", gap:8, marginTop:10 }}>
            {[{label:"💪 Músculo",val:Math.round(g.muscle),c:"#81c784"},{label:"🫀 Gordura",val:Math.round(g.fat),c:g.fat>20?"#ff8a65":"#64b5f6"},{label:"⚖️ Peso",val:`${g.weight}kg`,c:"#fff"}].map(s=>(
              <div key={s.label} style={{ flex:1, background:"rgba(255,255,255,0.06)", borderRadius:12, padding:"9px 8px", textAlign:"center" }}>
                <div style={{ fontSize:10, color:"#777", marginBottom:2 }}>{s.label}</div>
                <div style={{ fontSize:17, fontWeight:800, color:s.c }}>{s.val}</div>
              </div>
            ))}
          </div>
        </div>

        {/* CYCLE PROGRESS */}
        <div style={{ background:"rgba(255,255,255,0.04)", borderRadius:16, padding:"10px 14px", marginBottom:10, border:"1px solid rgba(255,255,255,0.07)" }}>
          <div style={{ fontSize:11, color:"#777", marginBottom:6 }}>🔄 Ciclo: {cycleCount}/8 grupos completos</div>
          <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
            {(g.avatar==="female" ? WORKOUTS_FEMALE : WORKOUTS).map(w=>(
              <div key={w.id} title={w.name} style={{ fontSize:20, opacity:g.cycleProgress[w.id]?1:0.25, filter:g.cycleProgress[w.id]?"none":"grayscale(1)", transition:"all 0.3s" }}>{w.emoji}</div>
            ))}
          </div>
        </div>

        {/* ── SCREEN CONTENT ── */}
        <div style={{ background:"rgba(255,255,255,0.04)", borderRadius:24, border:"1px solid rgba(255,255,255,0.07)", overflow:"hidden", marginBottom:12 }}>

          {/* HOME */}
          {g.screen === "home" && (
            <div style={{ padding:18 }}>
              <div style={{ fontSize:15, fontWeight:700, color:"#fff", marginBottom:14 }}>🏠 Dashboard</div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                {[{label:"Treinos feitos",v:g.totalTrainingSessions,e:"🏋️"},{label:"Ciclos completos",v:g.completedCycles,e:"🔄"},{label:"Cardio streak",v:g.cardioStreak,e:"🏃"},{label:"Nível atual",v:g.level,e:"⭐"}].map(s=>(
                  <div key={s.label} style={{ background:"rgba(255,255,255,0.06)", borderRadius:14, padding:"12px 14px" }}>
                    <div style={{ fontSize:22 }}>{s.e}</div>
                    <div style={{ fontSize:22, fontWeight:900, color:"#fff" }}>{s.v}</div>
                    <div style={{ fontSize:11, color:"#666" }}>{s.label}</div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop:12, background:"rgba(255,215,0,0.07)", border:"1px solid rgba(255,215,0,0.18)", borderRadius:14, padding:"11px 14px", fontSize:12, color:"#ffd700", lineHeight:1.5 }}>
                💡 Alimente-o a cada 3h · Complete todos grupos musculares para avançar o dia · Evite o lixo ou treine mais!
              </div>
              <button className="nbtn" onClick={()=>{ if(window.confirm("Zerar progresso?")){ localStorage.removeItem(SAVE_KEY); window.location.reload(); } }}
                style={{ marginTop:10, width:"100%", background:"rgba(255,50,50,0.06)", border:"1px solid rgba(255,50,50,0.18)", borderRadius:12, padding:"9px", color:"#ff6b6b", fontSize:12, cursor:"pointer" }}>
                🗑️ Zerar jogo
              </button>
            </div>
          )}

          {/* GYM */}
          {g.screen === "gym" && (
            <div style={{ padding:18 }}>
              <div style={{ fontSize:15, fontWeight:700, color:"#fff", marginBottom:4 }}>
                {g.avatar==="female" ? "🏋️ Musculação Fem." : "🏋️ Musculação"}
              </div>
              <div style={{ fontSize:11, color:"#777", marginBottom:12 }}>Energia: {Math.round(g.energy)}% · Tap para treinar um grupo</div>
              <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
                {(g.avatar==="female" ? WORKOUTS_FEMALE : WORKOUTS).map(w => {
                  const done     = g.cycleProgress[w.id] === 1;
                  const noEnergy = g.energy < Math.abs(w.energy);
                  return (
                    <button key={w.id} className="nbtn"
                      disabled={done || noEnergy}
                      onClick={() => setActiveWorkout(w)}
                      style={{ display:"flex", alignItems:"center", gap:12, background: done?"rgba(129,199,132,0.1)": noEnergy?"rgba(255,255,255,0.02)":"rgba(255,255,255,0.07)", border: done?"1px solid rgba(129,199,132,0.35)":"1px solid rgba(255,255,255,0.08)", borderRadius:14, padding:"12px 14px", cursor:done||noEnergy?"not-allowed":"pointer", opacity:noEnergy&&!done?0.45:1, transition:"all 0.15s" }}>
                      <span style={{ fontSize:24 }}>{w.emoji}</span>
                      <div style={{ flex:1, textAlign:"left" }}>
                        <div style={{ fontSize:13, fontWeight:700, color:"#fff" }}>{w.name}</div>
                        <div style={{ fontSize:11, color:"#666" }}>{w.sets} séries · +{w.muscle} músculo · {w.energy} energia</div>
                      </div>
                      <span style={{ fontSize:18 }}>{done?"✅":noEnergy?"😴":"▶️"}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* CARDIO */}
          {g.screen === "cardio" && (
            <div style={{ padding:18 }}>
              <div style={{ fontSize:15, fontWeight:700, color:"#fff", marginBottom:4 }}>🚴 Cardio</div>
              <div style={{ fontSize:11, color:"#777", marginBottom:14 }}>Queime gordura e aumente a resistência!</div>
              {CARDIO.map(c => (
                <button key={c.id} className="nbtn"
                  onClick={() => setActiveCardio(c)}
                  style={{ display:"flex", alignItems:"center", gap:14, background:"rgba(255,255,255,0.06)", border:"1px solid rgba(255,255,255,0.09)", borderRadius:18, padding:"16px 16px", cursor:"pointer", marginBottom:10, width:"100%", transition:"all 0.15s" }}>
                  <span style={{ fontSize:34 }}>{c.emoji}</span>
                  <div style={{ flex:1, textAlign:"left" }}>
                    <div style={{ fontSize:14, fontWeight:800, color:"#fff" }}>{c.name}</div>
                    <div style={{ fontSize:11, color:"#666" }}>-{Math.abs(c.fat)} gordura · +{c.xp} XP · {c.energy} energia</div>
                  </div>
                  <span style={{ fontSize:20 }}>▶️</span>
                </button>
              ))}
              <div style={{ background:"rgba(100,181,246,0.07)", border:"1px solid rgba(100,181,246,0.18)", borderRadius:12, padding:"9px 13px", fontSize:12, color:"#90caf9" }}>
                🏃 Streak: {g.cardioStreak} sessões consecutivas
              </div>
            </div>
          )}

          {/* FOOD */}
          {g.screen === "food" && (
            <div style={{ padding:18 }}>
              <div style={{ fontSize:15, fontWeight:700, color:"#fff", marginBottom:4 }}>🥗 Refeições Saudáveis</div>
              <div style={{ fontSize:11, color:"#777", marginBottom:12 }}>Fome: {Math.round(g.hunger)}% · Próxima em {hungerTime}min</div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                {FOODS.filter(f=>f.category==="clean").map(food=>(
                  <button key={food.id} className="nbtn"
                    onClick={()=>eatFood(food)}
                    style={{ background:"rgba(129,199,132,0.07)", border:"1px solid rgba(129,199,132,0.18)", borderRadius:14, padding:"13px 10px", cursor:"pointer", textAlign:"center", transition:"all 0.15s" }}>
                    <div style={{ fontSize:28 }}>{food.emoji}</div>
                    <div style={{ fontSize:12, fontWeight:700, color:"#fff", margin:"4px 0 2px" }}>{food.name}</div>
                    <div style={{ fontSize:10, color:"#81c784" }}>+{food.muscle} músculo</div>
                    <div style={{ fontSize:10, color:"#666" }}>+{food.hunger} fome</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* JUNK */}
          {g.screen === "junk" && (
            <div style={{ padding:18 }}>
              <div style={{ fontSize:15, fontWeight:700, color:"#fff", marginBottom:4 }}>🍔 Dia do Lixo</div>
              <div style={{ background:"rgba(230,57,70,0.09)", border:"1px solid rgba(230,57,70,0.25)", borderRadius:12, padding:"9px 13px", fontSize:12, color:"#ff8a65", marginBottom:12 }}>
                ⚠️ Cada item aumenta a gordura e exige mais treino!
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                {FOODS.filter(f=>f.category==="junk").map(food=>(
                  <button key={food.id} className="nbtn"
                    onClick={()=>eatFood(food)}
                    style={{ background:"rgba(230,57,70,0.06)", border:"1px solid rgba(230,57,70,0.18)", borderRadius:14, padding:"13px 10px", cursor:"pointer", textAlign:"center", transition:"all 0.15s" }}>
                    <div style={{ fontSize:28 }}>{food.emoji}</div>
                    <div style={{ fontSize:12, fontWeight:700, color:"#fff", margin:"4px 0 2px" }}>{food.name}</div>
                    <div style={{ fontSize:10, color:"#ff8a65" }}>+{food.fat} gordura</div>
                    <div style={{ fontSize:10, color:"#666" }}>+{food.hunger} fome</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STATS */}
          {g.screen === "stats" && (
            <div style={{ padding:18 }}>
              <div style={{ fontSize:15, fontWeight:700, color:"#fff", marginBottom:14 }}>📊 Estatísticas</div>
              <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
                {[
                  {label:"Nível",v:g.level,c:"#ffd700"},
                  {label:"XP",v:`${g.xp}/${g.xpToNext}`,c:"#ff8c00"},
                  {label:"Músculo",v:Math.round(g.muscle),c:"#81c784"},
                  {label:"Gordura",v:Math.round(g.fat),c:g.fat>20?"#ff8a65":"#64b5f6"},
                  {label:"Peso",v:`${g.weight}kg`,c:"#fff"},
                  {label:"Moedas",v:`🪙${g.coins}`,c:"#ffd700"},
                  {label:"Treinos",v:g.totalTrainingSessions,c:"#ce93d8"},
                  {label:"Ciclos",v:g.completedCycles,c:"#80cbc4"},
                  {label:"Cardio streak",v:g.cardioStreak,c:"#4fc3f7"},
                  {label:"Dia",v:g.day,c:"#a5d6a7"},
                  {label:"Sem treinar",v:`${Math.round((Date.now()-(g.lastTraining||Date.now()))/3600000)}h`,c:"#ce93d8"},
                ].map(s=>(
                  <div key={s.label} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", background:"rgba(255,255,255,0.04)", borderRadius:10, padding:"9px 13px" }}>
                    <span style={{ fontSize:12, color:"#888" }}>{s.label}</span>
                    <span style={{ fontSize:14, fontWeight:800, color:s.c }}>{s.v}</span>
                  </div>
                ))}
              </div>
              <div style={{ marginTop:12, background:"rgba(255,255,255,0.04)", borderRadius:14, padding:"12px 14px" }}>
                <div style={{ fontSize:12, color:"#666", marginBottom:8 }}>🏆 Fases</div>
                {PHASES.map(p=>(
                  <div key={p.name} style={{ display:"flex", justifyContent:"space-between", fontSize:12, marginBottom:4, opacity:g.level>=p.minLevel?1:0.35 }}>
                    <span style={{ color:p.color }}>{p.emoji} {p.name}</span>
                    <span style={{ color:"#555" }}>Nível {p.minLevel}+</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM NAV */}
      <div style={{ position:"fixed", bottom:0, left:0, right:0, background:"rgba(10,10,25,0.97)", backdropFilter:"blur(16px)", borderTop:"1px solid rgba(255,255,255,0.08)", display:"flex", justifyContent:"center", padding:"6px 8px 10px", zIndex:50 }}>
        <div style={{ display:"flex", gap:4, maxWidth:440, width:"100%" }}>
          {NAV.map(n=>(
            <button key={n.key} className="nbtn"
              onClick={()=>setG(p=>({...p,screen:n.key}))}
              style={{ flex:1, background: g.screen===n.key?"rgba(255,255,255,0.14)":"transparent", border: g.screen===n.key?"1px solid rgba(255,255,255,0.22)":"1px solid transparent", borderRadius:14, padding:"8px 4px", cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", gap:2, transition:"all 0.18s" }}>
              <span style={{ fontSize:19 }}>{n.emoji}</span>
              <span style={{ fontSize:8, color: g.screen===n.key?"#fff":"#555", letterSpacing:0.5 }}>{n.label.toUpperCase()}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
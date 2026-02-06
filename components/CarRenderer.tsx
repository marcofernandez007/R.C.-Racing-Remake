import { Car, PowerUpType } from '../types';
import { NES_PALETTE } from '../constants';

export const drawCar = (ctx: CanvasRenderingContext2D, car: Car) => {
  const time = Date.now();
  const isBoosting = car.boostTimer > 0;
  const isShielded = car.shieldTimer > 0;
  const isGhost = car.ghostTimer > 0;
  
  // 1. Ghost Trail Logic
  if (isGhost) {
    const trailLength = 3;
    for (let i = trailLength; i > 0; i--) {
      ctx.save();
      // Calculate a "ghostly" offset based on current velocity to simulate a trail
      const trailOffset = i * 4;
      const angle = car.angle;
      const tx = car.x - Math.cos(angle) * trailOffset + Math.sin(time / 50 + i) * 2;
      const ty = car.y - Math.sin(angle) * trailOffset + Math.cos(time / 50 + i) * 2;
      
      ctx.translate(tx, ty);
      ctx.rotate(angle);
      ctx.globalAlpha = (0.3 / i) * (0.8 + Math.sin(time / 100) * 0.2);
      
      // Draw simplified ghost body
      ctx.fillStyle = NES_PALETTE.WHITE;
      ctx.fillRect(-12, -8, 24, 16);
      
      ctx.restore();
    }
  }

  ctx.save();
  
  // 2. Wavering effect for ghost body
  let renderX = car.x;
  let renderY = car.y;
  if (isGhost) {
    renderX += Math.sin(time / 80) * 3;
    renderY += Math.cos(time / 80) * 3;
  }
  
  ctx.translate(renderX, renderY);
  ctx.rotate(car.angle);

  // Global Alpha for Ghost
  if (isGhost) {
    ctx.globalAlpha = 0.4 + Math.sin(time / 120) * 0.15;
  }

  // 1. Sonic Ring Animation (Expanding energy circles around boosting car)
  if (isBoosting) {
    ctx.save();
    ctx.rotate(-car.angle); 
    for (let i = 0; i < 2; i++) {
      const ringTime = (time + i * 400) % 800;
      const progress = ringTime / 800;
      const radius = 25 + progress * 40;
      const opacity = 1 - progress;
      
      ctx.strokeStyle = NES_PALETTE.CYAN;
      ctx.lineWidth = 3;
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Shield Bubble
  if (isShielded) {
    ctx.save();
    ctx.rotate(-car.angle);
    const pulse = (Math.sin(time / 150) + 1) / 2;
    ctx.strokeStyle = NES_PALETTE.CYAN;
    ctx.lineWidth = 2 + pulse * 2;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.stroke();
    
    // Hexagonal Grid inside shield
    ctx.globalAlpha = 0.2 + pulse * 0.2;
    ctx.fillStyle = NES_PALETTE.CYAN;
    ctx.beginPath();
    for(let i=0; i<6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      ctx.lineTo(Math.cos(ang) * 28, Math.sin(ang) * 28);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Shadow (Ghosts don't cast shadows)
  if (!isGhost) {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(-10, 4, 24, 16);
  }

  // Wheels
  ctx.fillStyle = isGhost ? NES_PALETTE.WHITE : NES_PALETTE.BLACK;
  ctx.fillRect(-10, -10, 6, 4); 
  ctx.fillRect(-10, 6, 6, 4);  
  ctx.fillRect(4, -10, 6, 4);   
  ctx.fillRect(4, 6, 6, 4);    

  // Body
  ctx.strokeStyle = isGhost ? NES_PALETTE.WHITE : '#000000';
  ctx.lineWidth = 2;
  
  let carColor = car.color;
  if (isBoosting) {
    const pulse = (Math.sin(time / 50) + 1) / 2;
    if (pulse > 0.5) carColor = NES_PALETTE.WHITE;
  }
  
  if (isGhost) carColor = NES_PALETTE.WHITE; // Ghosts are white/pale
  
  ctx.fillStyle = carColor;
  ctx.fillRect(-12, -8, 24, 16);
  ctx.strokeRect(-12, -8, 24, 16);

  // Cockpit
  ctx.fillStyle = isGhost ? 'rgba(255,255,255,0.8)' : NES_PALETTE.CYAN;
  ctx.fillRect(-4, -5, 10, 10);
  ctx.strokeRect(-4, -5, 10, 10);
  
  // Highlight
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.fillRect(-2, -3, 3, 3);

  // Spoiler
  ctx.fillStyle = carColor;
  ctx.fillRect(10, -8, 4, 16);
  ctx.strokeRect(10, -8, 4, 16);

  // Damage Artifacts
  if (car.damage > 0 && !isGhost) {
    const seed = car.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const numArtifacts = Math.min(12, Math.floor(car.damage / 8) + 1);
    
    ctx.save();
    for (let i = 0; i < numArtifacts; i++) {
      const artifactSeed = seed + (i * 137);
      const dx = ((Math.sin(artifactSeed) + 1) / 2) * 20 - 10;
      const dy = ((Math.cos(artifactSeed * 0.8) + 1) / 2) * 12 - 6;
      
      if (i % 2 === 0) {
        ctx.strokeStyle = 'rgba(0,0,0,0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(dx, dy);
        ctx.lineTo(dx + (Math.sin(artifactSeed) * 4), dy + (Math.cos(artifactSeed) * 4));
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        const size = 2 + (Math.sin(artifactSeed) + 1);
        ctx.beginPath();
        ctx.arc(dx, dy, size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Exhaust (Ghosts have spectral exhaust)
  if (isBoosting || isGhost) {
    const flicker = Math.random();
    ctx.fillStyle = isGhost ? 'rgba(255,255,255,0.6)' : (flicker > 0.5 ? NES_PALETTE.YELLOW : NES_PALETTE.RED);
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(24 + flicker * 10, -4);
    ctx.lineTo(24 + flicker * 10, 4);
    ctx.closePath();
    ctx.fill();
    
    if (!isGhost) {
      ctx.fillStyle = NES_PALETTE.WHITE;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(18, -2);
      ctx.lineTo(18, 2);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.restore();
};
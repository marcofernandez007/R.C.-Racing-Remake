import { TrackPoint, TrackElement, ElementType, TrackTheme, TrackDecoration } from '../types';
import { THEME_COLORS, NES_PALETTE } from '../constants';

export const drawTrack = (
  ctx: CanvasRenderingContext2D, 
  track: TrackPoint[], 
  elements: TrackElement[], 
  decorations: TrackDecoration[],
  theme: TrackTheme
) => {
  const colors = THEME_COLORS[theme] || THEME_COLORS[TrackTheme.CLASSIC];

  // Draw Background Grass/Terrain
  ctx.fillStyle = colors.GRASS;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  
  // Retro Mesh Grid Detail
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  const tileSize = 32;
  for (let x = 0; x < ctx.canvas.width; x += tileSize) {
    for (let y = 0; y < ctx.canvas.height; y += tileSize) {
      if ((x / tileSize + y / tileSize) % 2 === 0) {
        ctx.fillRect(x, y, 4, 4);
      }
    }
  }

  // Draw Decorations (Trees, Rocks, etc.)
  decorations.forEach(dec => {
    ctx.save();
    ctx.translate(dec.x, dec.y);
    switch (dec.type) {
      case 'TREE':
        ctx.fillStyle = theme === TrackTheme.HAUNTED ? '#400080' : '#603000';
        ctx.fillRect(-dec.size/6, 0, dec.size/3, dec.size/2);
        ctx.fillStyle = theme === TrackTheme.HAUNTED ? '#00FF00' : NES_PALETTE.GREEN;
        ctx.beginPath();
        ctx.moveTo(0, -dec.size/2);
        ctx.lineTo(-dec.size/2, dec.size/4);
        ctx.lineTo(dec.size/2, dec.size/4);
        ctx.fill();
        break;
      case 'BUSH':
        ctx.fillStyle = theme === TrackTheme.AQUATIC ? '#FF66B2' : NES_PALETTE.GREEN;
        ctx.beginPath();
        ctx.arc(0, 0, dec.size/2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.fillRect(-dec.size/4, -dec.size/4, 4, 4);
        break;
      case 'ROCK':
        ctx.fillStyle = theme === TrackTheme.SPACE ? '#1A334D' : (theme === TrackTheme.HAUNTED ? '#333' : '#666');
        ctx.beginPath();
        ctx.moveTo(-dec.size/2, dec.size/4);
        ctx.lineTo(0, -dec.size/2);
        ctx.lineTo(dec.size/2, dec.size/4);
        ctx.closePath();
        ctx.fill();
        break;
      case 'CACTUS':
        ctx.fillStyle = NES_PALETTE.GREEN;
        ctx.fillRect(-4, -dec.size/2, 8, dec.size);
        ctx.fillRect(-12, -dec.size/4, 8, 4);
        ctx.fillRect(4, -dec.size/3, 8, 4);
        break;
      case 'CONE':
        ctx.fillStyle = theme === TrackTheme.URBAN ? NES_PALETTE.CYAN : NES_PALETTE.RED;
        ctx.beginPath();
        ctx.moveTo(0, -dec.size);
        ctx.lineTo(-dec.size/2, 0);
        ctx.lineTo(dec.size/2, 0);
        ctx.fill();
        ctx.fillStyle = NES_PALETTE.WHITE;
        ctx.fillRect(-dec.size/4, -dec.size/2, dec.size/2, 4);
        break;
    }
    ctx.restore();
  });

  // Draw Main Road
  ctx.beginPath();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = colors.ROAD;
  ctx.lineWidth = track[0].width * 2;
  track.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.stroke();

  // Draw Checkered Curbs
  ctx.setLineDash([20, 20]);
  ctx.strokeStyle = colors.CURB;
  ctx.lineWidth = track[0].width * 2 + 16;
  ctx.stroke();
  ctx.lineDashOffset = 20;
  ctx.strokeStyle = theme === TrackTheme.SPACE ? NES_PALETTE.WHITE : NES_PALETTE.RED;
  ctx.stroke();
  ctx.lineDashOffset = 0;
  ctx.setLineDash([]);

  // Draw Finish Line
  const start = track[0];
  const next = track[1];
  const finishAngle = Math.atan2(next.y - start.y, next.x - start.x) + Math.PI/2;
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(finishAngle);
  ctx.fillStyle = NES_PALETTE.WHITE;
  ctx.fillRect(-start.width, -10, start.width * 2, 20);
  ctx.fillStyle = NES_PALETTE.BLACK;
  for (let i = -start.width; i < start.width; i += 20) {
    ctx.fillRect(i, -10, 10, 10);
    ctx.fillRect(i + 10, 0, 10, 10);
  }
  ctx.restore();

  // Draw Elements (Boosts, Hazards, Powerups)
  elements.forEach(el => {
    ctx.save();
    if (el.type === ElementType.BOOST) {
      const flash = Math.floor(Date.now() / 100) % 2 === 0;
      ctx.fillStyle = flash ? NES_PALETTE.YELLOW : '#888800';
      ctx.fillRect(el.x - el.size, el.y - el.size/2, el.size*2, el.size);
      ctx.strokeStyle = '#000';
      ctx.strokeRect(el.x - el.size, el.y - el.size/2, el.size*2, el.size);
      ctx.fillStyle = '#000';
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(el.x + i*15 - 5, el.y + 5);
        ctx.lineTo(el.x + i*15, el.y - 5);
        ctx.lineTo(el.x + i*15 + 5, el.y + 5);
        ctx.fill();
      }
    } else if (el.type === ElementType.SAND) {
      const obstacleColors = theme === TrackTheme.SPACE ? ['#3CBCFC', '#FFF'] : (theme === TrackTheme.AQUATIC ? ['#FFB6C1', '#FF69B4'] : [NES_PALETTE.CYAN, NES_PALETTE.YELLOW, NES_PALETTE.RED, NES_PALETTE.BLUE]);
      const radius = el.size * 0.9;
      const offsetScale = el.size * 0.6;
      const offsets = [{x: -offsetScale, y: -offsetScale*0.6}, {x: offsetScale, y: -offsetScale*0.6}, {x: 0, y: offsetScale}];
      offsets.forEach((offset, i) => {
        const tx = el.x + offset.x;
        const ty = el.y + offset.y;
        ctx.fillStyle = obstacleColors[i % obstacleColors.length];
        ctx.strokeStyle = '#FFF';
        ctx.lineWidth = Math.max(1, el.size / 10);
        ctx.beginPath();
        ctx.arc(tx, ty, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#EEE';
        ctx.beginPath();
        ctx.arc(tx, ty, radius * 0.5, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (el.type === ElementType.POWERUP_BOX) {
      const shift = Math.floor(Date.now() / 150) % 4;
      ctx.fillStyle = [NES_PALETTE.RED, NES_PALETTE.YELLOW, NES_PALETTE.GREEN, NES_PALETTE.BLUE][shift];
      ctx.fillRect(el.x - el.size/2, el.y - el.size/2, el.size, el.size);
      ctx.strokeStyle = NES_PALETTE.WHITE;
      ctx.lineWidth = 2;
      ctx.strokeRect(el.x - el.size/2, el.y - el.size/2, el.size, el.size);
    } else if (el.type === ElementType.MINE) {
      const pulse = (Math.sin(Date.now() / 150) + 1) / 2;
      const primary = pulse > 0.5 ? NES_PALETTE.YELLOW : NES_PALETTE.WHITE;
      ctx.save();
      ctx.translate(el.x, el.y);
      ctx.rotate(Date.now() / 200);
      ctx.fillStyle = primary;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const r = i % 2 === 0 ? el.size : el.size * 0.5;
        ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = NES_PALETTE.RED;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = pulse > 0.5 ? NES_PALETTE.RED : NES_PALETTE.YELLOW;
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (el.type === ElementType.BARRIER) {
      const flash = Math.floor(Date.now() / 300) % 2 === 0;
      ctx.fillStyle = flash ? NES_PALETTE.RED : NES_PALETTE.WHITE;
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      ctx.fillRect(el.x - el.size, el.y - el.size/2, el.size*2, el.size);
      ctx.strokeRect(el.x - el.size, el.y - el.size/2, el.size*2, el.size);
      ctx.fillStyle = '#000';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('STOP', el.x, el.y + 4);
    } else if (el.type === ElementType.MOVING_HAZARD) {
      ctx.save();
      ctx.translate(el.x, el.y);
      ctx.rotate(Date.now() / 100);
      ctx.fillStyle = '#4B0082';
      ctx.strokeStyle = '#00FFFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for(let i=0; i<12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const r = i % 2 === 0 ? el.size : el.size * 0.4;
        ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (el.type === ElementType.MISSILE) {
      ctx.save();
      ctx.translate(el.x, el.y);
      ctx.rotate(el.angle || 0);
      
      // Missile Body
      ctx.fillStyle = NES_PALETTE.RED;
      ctx.fillRect(-8, -4, 16, 8);
      ctx.strokeStyle = NES_PALETTE.WHITE;
      ctx.lineWidth = 1;
      ctx.strokeRect(-8, -4, 16, 8);
      
      // Missile Tip
      ctx.fillStyle = NES_PALETTE.BLACK;
      ctx.beginPath();
      ctx.moveTo(8, -4);
      ctx.lineTo(14, 0);
      ctx.lineTo(8, 4);
      ctx.fill();
      
      // Fins
      ctx.fillStyle = NES_PALETTE.GREY;
      ctx.fillRect(-10, -6, 4, 12);
      
      // Glow/Propulsion
      const glow = (Math.sin(Date.now() / 50) + 1) / 2;
      ctx.fillStyle = glow > 0.5 ? NES_PALETTE.YELLOW : NES_PALETTE.RED;
      ctx.beginPath();
      ctx.moveTo(-10, -2);
      ctx.lineTo(-18 - glow * 5, 0);
      ctx.lineTo(-10, 2);
      ctx.fill();
      
      ctx.restore();
    }
    ctx.restore();
  });
};
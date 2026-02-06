import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Car, GameState, RaceResult, TrackData, Particle, TrackTheme, PowerUpType, ElementType, TrackElement, Vector2 } from './types';
import { CANVAS_WIDTH, CANVAS_HEIGHT, TRACKS, PLAYER_COLORS, PHYSICS, NES_PALETTE } from './constants';
import { drawTrack } from './components/TrackRenderer';
import { drawCar } from './components/CarRenderer';
import { updateCarPhysics, checkCheckpoint } from './services/physics';
import { getRaceCommentary } from './services/geminiService';
import { Trophy, Play, RotateCcw, Cpu, User, Map as MapIcon, ChevronRight, Box, Bomb, FastForward, ChevronUp, ChevronLeft, ChevronRight as ChevronRightIcon, Clock, ChevronDown, Pause, Home, PlayCircle, Shield, Ghost, Target } from 'lucide-react';

const TOTAL_LAPS = 3;
const ITEM_RESPAWN_TIME = 5000;
const HAZARD_MOVE_SPEED = 3;
const AI_STUCK_LIMIT = 180;
const AI_BEHIND_LIMIT = 1200;
const MISSILE_SPEED = 15;

const formatTime = (ms: number) => {
  if (ms <= 0) return "00:00:00";
  const minutes = Math.floor(ms / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const centiseconds = Math.floor((ms % 1000) / 10);
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}:${centiseconds.toString().padStart(2, '0')}`;
};

const App: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const engineOscRef = useRef<OscillatorNode | null>(null);
  const engineGainRef = useRef<GainNode | null>(null);
  
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedTrack, setSelectedTrack] = useState<TrackData>(TRACKS[0]);
  const [dynamicElements, setDynamicElements] = useState<TrackElement[]>([]);
  const [inactiveElementIds, setInactiveElementIds] = useState<Record<string, number>>({});
  const [cars, setCars] = useState<Car[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [results, setResults] = useState<RaceResult[]>([]);
  const [commentary, setCommentary] = useState<string>("");
  const [countdown, setCountdown] = useState<number>(3);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [screenShake, setScreenShake] = useState(0);
  const keys = useRef<Record<string, boolean>>({});
  
  const [isMobile, setIsMobile] = useState(false);

  // Initialize or resume audio context
  const ensureAudioContext = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  const playSound = useCallback((type: 'collision' | 'explosion' | 'launch' | 'shield' | 'ghost' | 'respawn' | 'stuck' | 'pickup_nitro' | 'pickup_mine' | 'pickup_shield' | 'pickup_ghost' | 'pickup_missile' | 'nitro' | 'mine' | 'lap' | 'finish' | 'countdown' | 'go') => {
    const ctx = ensureAudioContext();
    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.08, now);
    masterGain.connect(ctx.destination);

    const createOsc = (type: OscillatorType, freq: number, duration: number, gainValue: number = 0.2) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(gainValue, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start();
      osc.stop(now + duration);
      return { osc, gain };
    };

    switch (type) {
      case 'collision': {
        const { osc } = createOsc('square', 150, 0.15, 0.3);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.15);
        break;
      }
      case 'explosion': {
        const { osc } = createOsc('square', 200, 0.4, 0.5);
        osc.frequency.exponentialRampToValueAtTime(10, now + 0.4);
        break;
      }
      case 'launch': {
        const { osc } = createOsc('sawtooth', 400, 0.2, 0.2);
        osc.frequency.exponentialRampToValueAtTime(1200, now + 0.2);
        break;
      }
      case 'shield': {
        // NES-style shield activation: rapid ascending square wave arpeggio
        [330, 440, 554, 660, 880, 1108].forEach((f, i) => {
          setTimeout(() => createOsc('square', f, 0.08, 0.15), i * 40);
        });
        break;
      }
      case 'ghost': {
        const { osc } = createOsc('sine', 800, 0.6, 0.15);
        osc.frequency.exponentialRampToValueAtTime(200, now + 0.6);
        break;
      }
      case 'respawn': {
        const { osc } = createOsc('sine', 300, 0.4, 0.2);
        osc.frequency.exponentialRampToValueAtTime(1200, now + 0.4);
        break;
      }
      case 'stuck': {
        createOsc('square', 100, 0.05, 0.1);
        setTimeout(() => createOsc('square', 150, 0.05, 0.1), 60);
        break;
      }
      case 'pickup_nitro': {
        [440, 554, 659, 880].forEach((f, i) => {
          setTimeout(() => createOsc('square', f, 0.06, 0.1), i * 40);
        });
        break;
      }
      case 'pickup_mine': {
        createOsc('square', 200, 0.1, 0.15);
        setTimeout(() => createOsc('square', 100, 0.1, 0.15), 60);
        break;
      }
      case 'pickup_shield': {
        createOsc('sine', 1760, 0.08, 0.1);
        setTimeout(() => createOsc('sine', 2200, 0.08, 0.1), 50);
        break;
      }
      case 'pickup_ghost': {
        const { osc } = createOsc('sine', 440, 0.25, 0.1);
        osc.frequency.exponentialRampToValueAtTime(1320, now + 0.25);
        break;
      }
      case 'pickup_missile': {
        createOsc('square', 400, 0.04, 0.1);
        setTimeout(() => createOsc('square', 500, 0.04, 0.1), 30);
        setTimeout(() => createOsc('square', 600, 0.04, 0.1), 60);
        break;
      }
      case 'nitro': {
        const { osc } = createOsc('sawtooth', 100, 0.8, 0.2);
        osc.frequency.exponentialRampToValueAtTime(1200, now + 0.8);
        break;
      }
      case 'mine': {
        const { osc } = createOsc('square', 300, 0.2, 0.4);
        osc.frequency.linearRampToValueAtTime(10, now + 0.2);
        break;
      }
      case 'lap': {
        [523, 659, 783].forEach((f, i) => {
          setTimeout(() => createOsc('square', f, 0.15, 0.1), i * 100);
        });
        break;
      }
      case 'finish': {
        [523, 659, 783, 1046].forEach((f, i) => {
          setTimeout(() => createOsc('square', f, 0.3, 0.1), i * 150);
        });
        break;
      }
      case 'countdown': {
        createOsc('square', 440, 0.1, 0.2);
        break;
      }
      case 'go': {
        const { osc } = createOsc('square', 880, 0.4, 0.2);
        osc.frequency.exponentialRampToValueAtTime(440, now + 0.4);
        break;
      }
    }
  }, [ensureAudioContext]);

  // Handle Engine Drone
  useEffect(() => {
    if (gameState === GameState.RACING && !isPaused) {
      const ctx = ensureAudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(60, ctx.currentTime);
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 0.5);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      
      engineOscRef.current = osc;
      engineGainRef.current = gain;
      
      return () => {
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.1);
        setTimeout(() => {
          if (osc.state !== 'closed') {
            osc.stop();
            osc.disconnect();
          }
        }, 100);
      };
    } else {
      if (engineGainRef.current && audioCtxRef.current) {
        engineGainRef.current.gain.linearRampToValueAtTime(0, audioCtxRef.current.currentTime + 0.1);
      }
    }
  }, [gameState, isPaused, ensureAudioContext]);

  // Update engine pitch based on player speed
  useEffect(() => {
    if (engineOscRef.current && audioCtxRef.current) {
      const player = cars.find(c => c.id === 'player');
      if (player) {
        const speedFactor = Math.abs(player.speed) / PHYSICS.MAX_SPEED;
        const targetFreq = 60 + speedFactor * 120;
        engineOscRef.current.frequency.setTargetAtTime(targetFreq, audioCtxRef.current.currentTime, 0.1);
      }
    }
  }, [cars]);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile('ontouchstart' in window || navigator.maxTouchPoints > 0);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const triggerScreenShake = useCallback((amount: number) => {
    setScreenShake(amount);
  }, []);

  const initGame = useCallback((track: TrackData) => {
    ensureAudioContext();
    const start = track.points[0];
    const next = track.points[1];
    const startAngle = Math.atan2(next.y - start.y, next.x - start.x);
    
    const newCars: Car[] = [0, 1, 2, 3].map(i => {
      const isPlayer = i === 0;
      const startX = start.x + (i - 1.5) * 45;
      const startY = start.y + 40;

      return {
        id: isPlayer ? 'player' : `ai-${i}`,
        name: isPlayer ? 'PLAYER 1' : `CPU ${i}`,
        color: PLAYER_COLORS[i],
        x: startX,
        y: startY,
        angle: startAngle,
        speed: 0,
        velocity: { x: 0, y: 0 },
        lap: 0,
        checkpoint: 0,
        isAI: !isPlayer,
        boostTimer: 0,
        oilTimer: 0,
        shieldTimer: 0,
        ghostTimer: 0,
        powerUp: null,
        damage: 0,
        lastUpdateTime: 0,
        startTime: 0,
        lapStartTime: 0,
        bestLapTime: 0,
        totalTime: 0,
        stuckTimer: 0,
        aiTargetOffset: isPlayer ? undefined : { x: (Math.random() - 0.5) * 40, y: (Math.random() - 0.5) * 40 },
        stats: {
          acceleration: PHYSICS.ACCELERATION * (isPlayer ? 1 : (0.8 + Math.random() * 0.15)),
          topSpeed: PHYSICS.MAX_SPEED * (isPlayer ? 1 : (0.85 + Math.random() * 0.1)),
          handling: 1
        }
      };
    });

    setCars(newCars);
    setParticles([]);
    setDynamicElements([]);
    setInactiveElementIds({});
    setResults([]);
    setCommentary("");
    setGameState(GameState.READY);
    setIsPaused(false);
    setCountdown(3);
    setCurrentTime(0);
    setScreenShake(0);
  }, [ensureAudioContext]);

  const usePowerUp = useCallback((carId: string) => {
    if (isPaused) return;
    setCars(prev => {
      const car = prev.find(c => c.id === carId);
      if (!car || !car.powerUp) return prev;

      const isPlayer = car.id === 'player';
      
      if (car.powerUp === PowerUpType.NITRO) {
        if (isPlayer) {
          triggerScreenShake(12);
          playSound('nitro');
        }
        for(let i=0; i<20; i++) {
          setParticles(p => [...p, {
            x: car.x - Math.cos(car.angle) * 10,
            y: car.y - Math.sin(car.angle) * 10,
            vx: (Math.random()-0.5) * 12 - Math.cos(car.angle) * 6,
            vy: (Math.random()-0.5) * 12 - Math.sin(car.angle) * 6,
            life: 1.0,
            color: i % 2 === 0 ? NES_PALETTE.YELLOW : NES_PALETTE.WHITE
          }]);
        }
        return prev.map(c => c.id === carId ? { ...c, boostTimer: PHYSICS.BOOST_DURATION, powerUp: null } : c);
      } else if (car.powerUp === PowerUpType.MINE) {
        if (isPlayer) playSound('mine');
        const dropX = car.x - Math.cos(car.angle) * 50;
        const dropY = car.y - Math.sin(car.angle) * 50;
        setDynamicElements(de => [...de, { id: `dyn-mine-${Date.now()}-${carId}`, x: dropX, y: dropY, size: 20, type: ElementType.MINE, isDynamic: true }]);
        return prev.map(c => c.id === carId ? { ...c, powerUp: null } : c);
      } else if (car.powerUp === PowerUpType.SHIELD) {
        if (isPlayer) playSound('shield');
        return prev.map(c => c.id === carId ? { ...c, shieldTimer: 300, powerUp: null } : c);
      } else if (car.powerUp === PowerUpType.GHOST) {
        if (isPlayer) playSound('ghost');
        return prev.map(c => c.id === carId ? { ...c, ghostTimer: 360, powerUp: null } : c);
      } else if (car.powerUp === PowerUpType.MISSILE) {
        if (isPlayer) playSound('launch');
        const launchX = car.x + Math.cos(car.angle) * 30;
        const launchY = car.y + Math.sin(car.angle) * 30;
        setDynamicElements(de => [...de, { 
          id: `missile-${Date.now()}-${carId}`, 
          x: launchX, 
          y: launchY, 
          size: 15, 
          type: ElementType.MISSILE, 
          isDynamic: true, 
          angle: car.angle,
          ownerId: carId
        }]);
        return prev.map(c => c.id === carId ? { ...c, powerUp: null } : c);
      }
      return prev;
    });
  }, [triggerScreenShake, isPaused, playSound]);

  useEffect(() => {
    const handleDown = (e: KeyboardEvent) => {
      keys.current[e.code] = true;
      if (e.code === 'KeyP' && (gameState === GameState.RACING || gameState === GameState.READY)) {
        setIsPaused(prev => !prev);
      }
      if (!isPaused && e.code === 'Space' && gameState === GameState.RACING) {
        usePowerUp('player');
      }
    };
    const handleUp = (e: KeyboardEvent) => keys.current[e.code] = false;
    window.addEventListener('keydown', handleDown);
    window.addEventListener('keyup', handleUp);
    return () => {
      window.removeEventListener('keydown', handleDown);
      window.removeEventListener('keyup', handleUp);
    };
  }, [gameState, usePowerUp, isPaused]);

  useEffect(() => {
    if (gameState !== GameState.RACING && gameState !== GameState.READY) return;

    let rafId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loop = () => {
      const now = Date.now();
      if (isPaused) {
        rafId = requestAnimationFrame(loop);
        return;
      }

      setInactiveElementIds(prev => {
        const next = { ...prev };
        let changed = false;
        Object.entries(next).forEach(([id, time]) => {
          if (now > (time as number)) {
            delete next[id];
            changed = true;
          }
        });
        return changed ? next : prev;
      });

      if (gameState === GameState.RACING) {
        setCurrentTime(prev => prev + 16.67);
        
        // Hazard spawning
        if (now % 4000 < 20 && Math.random() > 0.8) {
          const randomPoint = selectedTrack.points[Math.floor(Math.random() * selectedTrack.points.length)];
          const id = `hazard-${now}`;
          const isBarrier = Math.random() > 0.5;
          setDynamicElements(prev => [
            ...prev,
            {
              id,
              x: randomPoint.x + (Math.random() - 0.5) * 100,
              y: randomPoint.y + (Math.random() - 0.5) * 100,
              type: isBarrier ? ElementType.BARRIER : ElementType.MOVING_HAZARD,
              size: isBarrier ? 30 : 25,
              isDynamic: true,
              velocity: isBarrier ? undefined : { x: (Math.random() - 0.5) * 4, y: (Math.random() - 0.5) * 4 }
            }
          ]);
          setInactiveElementIds(prev => ({ ...prev, [id]: now + 6000 }));
        }

        setDynamicElements(prev => prev.map(el => {
          if (el.type === ElementType.MOVING_HAZARD && el.velocity) {
            let nx = el.x + el.velocity.x;
            let ny = el.y + el.velocity.y;
            let nvx = el.velocity.x;
            let nvy = el.velocity.y;
            if (nx < 0 || nx > CANVAS_WIDTH) nvx *= -1;
            if (ny < 0 || ny > CANVAS_HEIGHT) nvy *= -1;
            return { ...el, x: nx, y: ny, velocity: { x: nvx, y: nvy } };
          }
          if (el.type === ElementType.MISSILE) {
            // Homing logic
            let targetAngle = el.angle || 0;
            const others = cars.filter(c => c.id !== el.ownerId && c.totalTime === 0);
            let closest = null;
            let minDist = 400;

            others.forEach(c => {
              const dx = c.x - el.x;
              const dy = c.y - el.y;
              const d = Math.sqrt(dx*dx + dy*dy);
              if (d < minDist) {
                minDist = d;
                closest = c;
              }
            });

            if (closest) {
              const angleToTarget = Math.atan2((closest as Car).y - el.y, (closest as Car).x - el.x);
              let diff = angleToTarget - targetAngle;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              targetAngle += diff * 0.1; // Turn speed
            }

            const vx = Math.cos(targetAngle) * MISSILE_SPEED;
            const vy = Math.sin(targetAngle) * MISSILE_SPEED;
            
            if (Math.random() > 0.5) {
              setParticles(p => [...p, {
                x: el.x, y: el.y, vx: (Math.random()-0.5)*2, vy: (Math.random()-0.5)*2, life: 0.5, color: NES_PALETTE.GREY
              }]);
            }

            return { ...el, x: el.x + vx, y: el.y + vy, angle: targetAngle };
          }
          return el;
        }).filter(el => {
           if (el.type === ElementType.MISSILE) {
             // Clean up off-screen missiles
             return el.x > -50 && el.x < CANVAS_WIDTH + 50 && el.y > -50 && el.y < CANVAS_HEIGHT + 50;
           }
           return !inactiveElementIds[el.id];
        }));
      }

      setParticles(prev => prev
        .map(p => ({ ...p, x: p.x + p.vx, y: p.y + p.vy, life: p.life - 0.03 }))
        .filter(p => p.life > 0)
      );

      if (screenShake > 0) {
        setScreenShake(s => Math.max(0, s - 0.8));
      }

      setCars(prevCars => {
        const playerCarObj = prevCars.find(c => c.id === 'player');
        const nextCars = prevCars.map(car => {
          if (gameState !== GameState.RACING || car.totalTime > 0) return car;
          
          let input = { forward: false, backward: false, left: false, right: false };
          if (!car.isAI) {
            input.forward = !!(keys.current['ArrowUp'] || keys.current['KeyW'] || keys.current['MobileUp']);
            input.backward = !!(keys.current['ArrowDown'] || keys.current['KeyS'] || keys.current['MobileDown']);
            input.left = !!(keys.current['ArrowLeft'] || keys.current['KeyA'] || keys.current['MobileLeft']);
            input.right = !!(keys.current['ArrowRight'] || keys.current['KeyD'] || keys.current['MobileRight']);
          } else {
            // Basic AI
            const nextIdx = (car.checkpoint + 1) % selectedTrack.points.length;
            const targetBase = selectedTrack.points[nextIdx];
            const offset = car.aiTargetOffset || { x: 0, y: 0 };
            const target = { x: targetBase.x + offset.x, y: targetBase.y + offset.y };
            
            const dx = target.x - car.x;
            const dy = target.y - car.y;
            const distToTarget = Math.sqrt(dx * dx + dy * dy);
            const targetAngle = Math.atan2(dy, dx);
            
            let angleDiff = targetAngle - car.angle;
            while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
            while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
            
            if (angleDiff > 0.15) input.right = true;
            else if (angleDiff < -0.15) input.left = true;
            
            input.forward = Math.abs(angleDiff) < 1.0;
            if (Math.abs(angleDiff) > 1.2) input.backward = true;

            // AI Use Powerups
            if (car.powerUp) {
               if (car.powerUp === PowerUpType.SHIELD && car.damage > 30) setTimeout(() => usePowerUp(car.id), 0);
               if (car.powerUp === PowerUpType.MISSILE && distToTarget > 200 && Math.abs(angleDiff) < 0.2) setTimeout(() => usePowerUp(car.id), 0);
               if (car.powerUp === PowerUpType.NITRO && Math.abs(angleDiff) < 0.1) setTimeout(() => usePowerUp(car.id), 0);
            }
          }

          const activeElements = [...selectedTrack.elements, ...dynamicElements]
            .filter(el => !inactiveElementIds[el.id]);

          const otherCarsData = prevCars
            .filter(c => c.id !== car.id)
            .map(c => ({ x: c.x, y: c.y, id: c.id, shieldTimer: c.shieldTimer, ghostTimer: c.ghostTimer }));

          const physics = updateCarPhysics(car, input, activeElements, otherCarsData);
          const updatedCar = physics.updatedCar;
          const oldLap = car.lap;
          checkCheckpoint(updatedCar, selectedTrack.points);

          // Missile collision check (Manual)
          dynamicElements.forEach(el => {
            if (el.type === ElementType.MISSILE && el.ownerId !== car.id && updatedCar.shieldTimer <= 0 && updatedCar.ghostTimer <= 0) {
              const dx = car.x - el.x;
              const dy = car.y - el.y;
              if (Math.sqrt(dx*dx + dy*dy) < 30) {
                updatedCar.oilTimer = 120;
                updatedCar.speed = 0;
                updatedCar.damage = Math.min(100, updatedCar.damage + 15);
                setDynamicElements(de => de.filter(d => d.id !== el.id));
                playSound('explosion');
                if (updatedCar.id === 'player') triggerScreenShake(20);
                for(let i=0; i<30; i++) {
                  setParticles(p => [...p, {
                    x: updatedCar.x, y: updatedCar.y, vx: (Math.random()-0.5)*15, vy: (Math.random()-0.5)*15, life: 1.5, color: i % 2 === 0 ? NES_PALETTE.RED : NES_PALETTE.YELLOW
                  }]);
                }
              }
            }
          });

          if (updatedCar.isAI) {
            if (Math.abs(updatedCar.speed) < 0.2 && input.forward) {
              updatedCar.stuckTimer = (updatedCar.stuckTimer || 0) + 1;
              if (updatedCar.stuckTimer > AI_STUCK_LIMIT / 2 && Math.random() > 0.95 && playerCarObj) {
                const d = Math.sqrt((updatedCar.x - playerCarObj.x)**2 + (updatedCar.y - playerCarObj.y)**2);
                if (d < 400) playSound('stuck');
              }
            } else {
              updatedCar.stuckTimer = Math.max(0, (updatedCar.stuckTimer || 0) - 2);
            }
            const distFromPlayer = playerCarObj ? Math.sqrt((updatedCar.x - playerCarObj.x)**2 + (updatedCar.y - playerCarObj.y)**2) : 0;
            if ((updatedCar.stuckTimer || 0) > AI_STUCK_LIMIT || distFromPlayer > AI_BEHIND_LIMIT) {
              const respawnPoint = selectedTrack.points[updatedCar.checkpoint];
              updatedCar.x = respawnPoint.x + (Math.random() - 0.5) * 50;
              updatedCar.y = respawnPoint.y + (Math.random() - 0.5) * 50;
              updatedCar.speed = 0;
              updatedCar.stuckTimer = 0;
              updatedCar.oilTimer = 0;
              if (distFromPlayer < 600) playSound('respawn');
            }
          }

          if (physics.hitCarId || physics.hitBarrierId) {
            if (updatedCar.shieldTimer <= 0 && updatedCar.ghostTimer <= 0) {
              updatedCar.damage = Math.min(100, updatedCar.damage + (physics.hitBarrierId ? 10 : 5));
              if (updatedCar.id === 'player') {
                triggerScreenShake(physics.hitBarrierId ? 12 : 8);
                playSound('collision');
              }
            }
          }

          if (physics.collectedPowerUp && physics.hitBoxId) {
            const types = [PowerUpType.NITRO, PowerUpType.MINE, PowerUpType.SHIELD, PowerUpType.GHOST, PowerUpType.MISSILE];
            const chosen = types[Math.floor(Math.random() * types.length)];
            updatedCar.powerUp = chosen;
            setInactiveElementIds(prev => ({ ...prev, [physics.hitBoxId!]: now + ITEM_RESPAWN_TIME }));
            if (updatedCar.id === 'player') {
               const pSoundMap: Record<PowerUpType, any> = {
                 [PowerUpType.NITRO]: 'pickup_nitro',
                 [PowerUpType.MINE]: 'pickup_mine',
                 [PowerUpType.SHIELD]: 'pickup_shield',
                 [PowerUpType.GHOST]: 'pickup_ghost',
                 [PowerUpType.MISSILE]: 'pickup_missile'
               };
               playSound(pSoundMap[chosen]);
            }
          }

          if (physics.hitMineId) {
            if (updatedCar.shieldTimer <= 0 && updatedCar.ghostTimer <= 0) {
              updatedCar.damage = Math.min(100, updatedCar.damage + 15);
              if (updatedCar.id === 'player') {
                triggerScreenShake(15);
                playSound('mine');
              }
              setDynamicElements(prev => prev.filter(el => el.id !== physics.hitMineId));
            }
          }

          if (updatedCar.lap > oldLap) {
            updatedCar.lapStartTime = now;
            if (updatedCar.id === 'player') {
              if (updatedCar.lap < TOTAL_LAPS) playSound('lap');
              else playSound('finish');
            }
          }

          return updatedCar;
        });

        const finishedThisTurn = nextCars.filter(c => c.lap >= TOTAL_LAPS && c.totalTime === 0);
        if (finishedThisTurn.length > 0) {
          const newResults = [...results];
          finishedThisTurn.forEach(c => {
             const finalTime = now - c.startTime;
             c.totalTime = finalTime;
             newResults.push({ 
               rank: newResults.length + 1, 
               name: c.name, 
               time: formatTime(finalTime), 
               rawTime: finalTime,
               color: c.color 
             });
          });
          setResults(newResults);
          if (finishedThisTurn.some(c => c.id === 'player')) setGameState(GameState.FINISHED);
        }

        return nextCars;
      });

      rafId = requestAnimationFrame(loop);
    };

    const renderLoop = () => {
      const activeElements = [...selectedTrack.elements, ...dynamicElements]
        .filter(el => !inactiveElementIds[el.id]);
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          if (screenShake > 0) {
            ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
          }
          ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
          drawTrack(ctx, selectedTrack.points, activeElements, selectedTrack.decorations, selectedTrack.theme);
          particles.forEach(p => {
            ctx.fillStyle = p.color;
            ctx.globalAlpha = p.life;
            ctx.fillRect(p.x, p.y, 6, 6);
          });
          ctx.globalAlpha = 1.0;
          cars.forEach(car => { drawCar(ctx, car); });
          ctx.restore();
        }
      }
      requestAnimationFrame(renderLoop);
    };

    rafId = requestAnimationFrame(loop);
    const renderRafId = requestAnimationFrame(renderLoop);
    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(renderRafId);
    };
  }, [gameState, selectedTrack, results, dynamicElements, inactiveElementIds, usePowerUp, cars, particles, screenShake, triggerScreenShake, isPaused, playSound]);

  useEffect(() => {
    if (gameState === GameState.READY && !isPaused) {
      if (countdown > 0) {
        const timer = setTimeout(() => {
          playSound('countdown');
          setCountdown(countdown - 1);
        }, 1000);
        return () => clearTimeout(timer);
      } else {
        playSound('go');
        const now = Date.now();
        setGameState(GameState.RACING);
        setCars(prev => prev.map(c => ({ ...c, startTime: now, lapStartTime: now })));
      }
    }
  }, [gameState, countdown, isPaused, playSound]);

  useEffect(() => {
    if (gameState === GameState.FINISHED && results.length > 0) {
      getRaceCommentary(results).then(setCommentary);
    }
  }, [gameState, results]);

  const playerCar = cars.find(c => c.id === 'player');
  const isBoosting = (playerCar?.boostTimer ?? 0) > 0;

  const handleTouchStart = (key: string) => { keys.current[key] = true; };
  const handleTouchEnd = (key: string) => { keys.current[key] = false; };

  return (
    <div className={`min-h-screen bg-[#111] flex flex-col items-center justify-center p-2 sm:p-4 crt overflow-hidden select-none transition-all duration-300 ${isBoosting ? 'shadow-[inset_0_0_100px_rgba(248,216,0,0.4)]' : ''}`}>
      
      {isBoosting && (
        <div className="absolute inset-0 pointer-events-none z-[100] opacity-30">
          <div className="speed-lines"></div>
        </div>
      )}

      <div className="w-full max-w-[1200px] flex justify-between items-end mb-1 text-white px-4 border-b-4 border-white pb-2 relative z-10">
        <div className="flex gap-4 sm:gap-8 items-end">
          <div className="flex flex-col">
            <span className="text-[8px] text-[#F87858]">LAP</span>
            <span className="text-lg sm:text-xl font-bold">
              {Math.min(playerCar?.lap ?? 0, TOTAL_LAPS)} / {TOTAL_LAPS}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[8px] text-[#00D800]">LAP TIME</span>
            <span className="text-xs sm:text-sm font-mono text-[#00D800]">
              {playerCar ? formatTime(currentTime - (playerCar.lapStartTime - playerCar.startTime)) : "00:00:00"}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[8px] text-[#0058F8]">ITEM</span>
            <div className="mt-1 flex items-center gap-2 h-6">
              <div className="relative">
                {playerCar?.powerUp === PowerUpType.NITRO && <FastForward className="text-yellow-400 animate-pulse" size={20} />}
                {playerCar?.powerUp === PowerUpType.MINE && <Bomb className="text-red-500 animate-ping" size={20} />}
                {playerCar?.powerUp === PowerUpType.SHIELD && <Shield className="text-cyan-400" size={20} />}
                {playerCar?.powerUp === PowerUpType.GHOST && <Ghost className="text-white opacity-60" size={20} />}
                {playerCar?.powerUp === PowerUpType.MISSILE && <Target className="text-red-600 animate-pulse" size={20} />}
                {!playerCar?.powerUp && <Box className="text-neutral-700 opacity-30" size={20} />}
              </div>
              
              {(isBoosting || (playerCar?.shieldTimer ?? 0) > 0 || (playerCar?.ghostTimer ?? 0) > 0) && (
                <div className="w-20 h-2 bg-neutral-800 border border-white/20 overflow-hidden">
                  <div 
                    className={`h-full animate-pulse ${isBoosting ? 'bg-yellow-400' : (playerCar?.shieldTimer ?? 0) > 0 ? 'bg-cyan-400' : 'bg-white'}`} 
                    style={{ 
                      width: isBoosting ? `${(playerCar!.boostTimer / PHYSICS.BOOST_DURATION) * 100}%` : 
                             (playerCar!.shieldTimer > 0) ? `${(playerCar!.shieldTimer / 300) * 100}%` :
                             `${(playerCar!.ghostTimer / 360) * 100}%`
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setIsPaused(p => !p)}
            className="nes-btn p-2 sm:p-3 text-white active:scale-95"
          >
            <Pause size={18} />
          </button>
          <div className="text-right flex flex-col items-end">
            <span className="text-[8px] text-[#F8D800]">TOTAL TIME</span>
            <span className="text-xs sm:text-sm font-mono text-white mb-1">
               {formatTime(currentTime)}
            </span>
            <span className="text-2xl sm:text-3xl font-black italic text-[#F8D800]">
              {gameState === GameState.FINISHED ? (results.find(r => r.name === 'PLAYER 1')?.rank || '-') : '...'}
            </span>
          </div>
        </div>
      </div>

      <div className="relative pixel-border bg-[#000] w-full max-w-[1200px] aspect-[12/8] overflow-hidden">
        <canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="w-full h-full" />

        {gameState === GameState.MENU && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center text-white z-50 p-4">
            <h1 className="text-3xl sm:text-6xl font-black italic text-[#F8D800] tracking-tighter mb-4 text-center drop-shadow-[4px_4px_0_#D82800]">
              R.C. PRO-REMAKE
            </h1>
            <p className="text-[10px] text-[#BCBCBC] mb-12 uppercase tracking-widest text-center">FAMICOM RACING EDITION</p>
            <button 
              onClick={() => { ensureAudioContext(); setGameState(GameState.TRACK_SELECT); }} 
              className="nes-btn px-8 py-4 text-lg sm:text-xl font-bold flex items-center gap-4 animate-pulse"
            >
              PRESS START <ChevronRightIcon />
            </button>
          </div>
        )}

        {gameState === GameState.TRACK_SELECT && (
          <div className="absolute inset-0 bg-black/95 flex flex-col items-center justify-center text-white z-50 p-4 overflow-y-auto">
            <h2 className="text-xl sm:text-3xl font-bold mb-8 text-[#00D800] text-center">CHOOSE WORLD</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 w-full max-w-5xl px-4">
              {TRACKS.map(track => (
                <div key={track.id} onClick={() => { setSelectedTrack(track); initGame(track); }} className="nes-btn p-6 cursor-pointer hover:scale-105 transition-all flex flex-col items-center">
                  <h3 className="text-sm font-bold text-center mb-2">{track.name}</h3>
                  <div className="text-[8px] opacity-60 uppercase">{track.theme}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {gameState === GameState.READY && (
          <div className="absolute inset-0 flex items-center justify-center z-40 pointer-events-none">
             <div className="text-8xl sm:text-[15rem] font-black text-white italic drop-shadow-[8px_8px_0_#D82800]">
               {countdown > 0 ? countdown : "GO!"}
             </div>
          </div>
        )}

        {isPaused && (
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex flex-col items-center justify-center text-white z-[100] p-4">
            <h2 className="text-4xl sm:text-6xl font-black italic mb-8 text-[#F8D800] tracking-widest animate-pulse">PAUSED</h2>
            <div className="flex flex-col gap-4 w-full max-w-xs">
              <button 
                onClick={() => setIsPaused(false)} 
                className="nes-btn p-4 flex items-center justify-center gap-3 font-bold text-lg"
              >
                <PlayCircle size={24} /> RESUME
              </button>
              <button 
                onClick={() => initGame(selectedTrack)} 
                className="nes-btn p-4 flex items-center justify-center gap-3 font-bold text-lg"
              >
                <RotateCcw size={24} /> RESTART
              </button>
              <button 
                onClick={() => { setGameState(GameState.MENU); setIsPaused(false); }} 
                className="nes-btn p-4 flex items-center justify-center gap-3 font-bold text-lg"
              >
                <Home size={24} /> QUIT TO MENU
              </button>
            </div>
            <p className="mt-8 text-[10px] text-[#888] uppercase tracking-widest">Press 'P' to resume</p>
          </div>
        )}

        {gameState === GameState.FINISHED && (
          <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center text-white z-50 p-6 overflow-y-auto">
            <h2 className="text-3xl sm:text-5xl font-black italic mb-4 text-[#F8D800]">RACE RESULTS</h2>
            <div className="w-full max-w-2xl mb-8 space-y-3">
              {results.map((res) => (
                <div key={res.name} className="flex justify-between items-center bg-[#222] p-4 border-l-8" style={{ borderColor: res.color }}>
                  <div className="flex items-center gap-4">
                    <span className="text-lg font-bold">#{res.rank}</span>
                    <span className="text-sm font-bold uppercase">{res.name}</span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-xs font-mono text-[#00D800]">{res.time}</span>
                    <span className="text-[8px] opacity-50 uppercase tracking-widest">Total Time</span>
                  </div>
                </div>
              ))}
            </div>
            {commentary && (
              <div className="bg-[#0040D8] p-6 border-4 border-white mb-8 text-center max-w-2xl shadow-[8px_8px_0_#000]">
                <p className="text-xs leading-relaxed italic">" {commentary} "</p>
              </div>
            )}
            <button onClick={() => setGameState(GameState.MENU)} className="nes-btn px-10 py-4 text-sm font-bold">RETRY RACE</button>
          </div>
        )}
      </div>

      {isMobile && gameState === GameState.RACING && (
        <div className="fixed bottom-0 left-0 right-0 p-6 flex justify-between items-end pointer-events-none z-[100] h-64">
          <div className="flex gap-4 pointer-events-auto items-center">
            <button 
              onTouchStart={() => handleTouchStart('MobileLeft')} 
              onTouchEnd={() => handleTouchEnd('MobileLeft')} 
              className="w-20 h-20 bg-white/20 border-4 border-white/40 rounded-xl flex items-center justify-center text-white active:scale-90 shadow-lg backdrop-blur-sm"
            >
              <ChevronLeft size={48} />
            </button>
            <button 
              onTouchStart={() => handleTouchStart('MobileRight')} 
              onTouchEnd={() => handleTouchEnd('MobileRight')} 
              className="w-20 h-20 bg-white/20 border-4 border-white/40 rounded-xl flex items-center justify-center text-white active:scale-90 shadow-lg backdrop-blur-sm"
            >
              <ChevronRightIcon size={48} />
            </button>
          </div>

          <div className="flex flex-col gap-3 pointer-events-auto items-end">
            <button 
              onTouchStart={() => usePowerUp('player')} 
              className={`w-16 h-16 border-4 border-black/40 rounded-full flex items-center justify-center text-black font-black active:scale-90 shadow-lg transition-colors ${playerCar?.powerUp ? 'bg-[#F8D800]' : 'bg-neutral-600 opacity-50'}`}
            >
              ITEM
            </button>
            <div className="flex gap-4 items-end">
              <button 
                onTouchStart={() => handleTouchStart('MobileDown')} 
                onTouchEnd={() => handleTouchEnd('MobileDown')} 
                className="w-16 h-16 bg-[#0058F8] border-4 border-black/40 rounded-full flex items-center justify-center text-white active:scale-90 shadow-lg"
              >
                <ChevronDown size={32} />
              </button>
              <button 
                onTouchStart={() => handleTouchStart('MobileUp')} 
                onTouchEnd={() => handleTouchEnd('MobileUp')} 
                className="w-24 h-24 bg-[#D82800] border-4 border-black/40 rounded-full flex items-center justify-center text-white font-black italic text-xl active:scale-95 shadow-lg"
              >
                GO!
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="w-full max-w-[1200px] mt-4 grid grid-cols-4 gap-2 relative z-10">
        {cars.map((car) => (
          <div key={car.id} className="bg-[#222] p-2 flex items-center gap-2 border-b-4 border-white" style={{ borderColor: car.color }}>
            <div className="p-1 bg-[#000]">{car.isAI ? <Cpu size={12} className="text-[#888]" /> : <User size={12} className="text-white" />}</div>
            <div className="flex-1 overflow-hidden">
              <p className="text-[6px] text-[#666] uppercase truncate font-bold">{car.name}</p>
              <div className="flex justify-between items-center">
                <p className="text-[8px] text-white">L{Math.min(car.lap, TOTAL_LAPS)}</p>
                <p className="text-[8px] text-[#00D800] font-mono">
                  {car.bestLapTime > 0 ? `BEST: ${formatTime(car.bestLapTime)}` : '--:--:--'}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
      
      <style>{`
        .speed-lines {
          position: absolute;
          width: 100%;
          height: 100%;
          background: repeating-linear-gradient(
            45deg,
            transparent,
            transparent 20px,
            rgba(255, 255, 255, 0.1) 21px,
            rgba(255, 255, 255, 0.1) 22px
          );
          animation: speedMove 0.1s linear infinite;
        }
        @keyframes speedMove {
          from { background-position: 0 0; }
          to { background-position: 40px 40px; }
        }
      `}</style>
    </div>
  );
};

export default App;
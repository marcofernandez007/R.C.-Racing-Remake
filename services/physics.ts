import { Car, TrackElement, ElementType, TrackPoint, PowerUpType } from '../types';
import { PHYSICS } from '../constants';

export interface PhysicsResult {
  updatedCar: Car;
  collectedPowerUp: boolean;
  hitBoxId: string | null;
  hitMineId: string | null;
  hitCarId: string | null;
  hitBarrierId: string | null;
}

export const updateCarPhysics = (
  car: Car,
  input: { forward: boolean; backward: boolean; left: boolean; right: boolean },
  elements: TrackElement[],
  otherCars: { x: number, y: number, id: string, shieldTimer: number, ghostTimer: number }[]
): PhysicsResult => {
  let speedMultiplier = 1.0;
  let collectedPowerUp = false;
  let hitBoxId: string | null = null;
  let hitMineId: string | null = null;
  let hitCarId: string | null = null;
  let hitBarrierId: string | null = null;

  const isShielded = car.shieldTimer > 0;
  const isGhost = car.ghostTimer > 0;

  // 1. Car-to-Car Collision Detection & Resolution
  const COLLISION_RADIUS = 26; 
  
  if (!isGhost) {
    for (const other of otherCars) {
      // If the other car is a ghost, we pass through it
      if (other.ghostTimer > 0) continue;

      const dx = car.x - other.x;
      const dy = car.y - other.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < COLLISION_RADIUS) {
        hitCarId = other.id;
        // If we have a shield, we don't bounce as much and don't take spin
        const pushFactor = isShielded ? 2 : (COLLISION_RADIUS - dist) + 5;
        const angle = Math.atan2(dy, dx);
        car.x += Math.cos(angle) * pushFactor;
        car.y += Math.sin(angle) * pushFactor;
        
        if (!isShielded) {
          car.speed *= 0.15; 
          if (car.oilTimer <= 0) {
            car.oilTimer = 45; 
          }
          car.angle += (Math.random() - 0.5) * 0.8;
        }
      }
    }
  }

  const hasControl = car.oilTimer <= 0 || isShielded;
  if (car.oilTimer > 0 && !isShielded) {
    car.angle += 0.25;
    car.oilTimer--;
    car.speed *= 0.95;
  } else {
    const steeringEffect = Math.min(Math.abs(car.speed) / 3, 1);
    const actualSteerSpeed = PHYSICS.STEER_SPEED * (car.speed > PHYSICS.MAX_SPEED ? 0.7 : 1);
    
    if (input.left) car.angle -= actualSteerSpeed * steeringEffect;
    if (input.right) car.angle += actualSteerSpeed * steeringEffect;
  }

  let currentMaxSpeed = car.stats.topSpeed;
  if (car.boostTimer > 0) {
    currentMaxSpeed = PHYSICS.BOOST_SPEED;
    car.boostTimer--;
  }
  
  // Power up timers
  if (car.shieldTimer > 0) car.shieldTimer--;
  if (car.ghostTimer > 0) car.ghostTimer--;

  elements.forEach(el => {
    const dist = Math.sqrt((car.x - el.x) ** 2 + (car.y - el.y) ** 2);
    const hitDistance = (el.type === ElementType.BARRIER) ? el.size * 1.8 : el.size * 1.5;

    if (dist < hitDistance) { 
      if (el.type === ElementType.BOOST && car.boostTimer <= 0) {
        car.boostTimer = PHYSICS.BOOST_DURATION;
        car.speed = PHYSICS.BOOST_SPEED;
      } else if ((el.type === ElementType.MINE || el.type === ElementType.MOVING_HAZARD) && !isShielded && !isGhost) {
        car.oilTimer = PHYSICS.MINE_STUN_DURATION;
        car.speed = 0;
        hitMineId = el.id;
      } else if (el.type === ElementType.SAND && !isShielded && !isGhost) {
        speedMultiplier = PHYSICS.SAND_FRICTION;
      } else if (el.type === ElementType.POWERUP_BOX && !car.powerUp) {
        collectedPowerUp = true;
        hitBoxId = el.id;
      } else if (el.type === ElementType.BARRIER && !isGhost) {
        hitBarrierId = el.id;
        const angle = Math.atan2(car.y - el.y, car.x - el.x);
        car.x = el.x + Math.cos(angle) * hitDistance;
        car.y = el.y + Math.sin(angle) * hitDistance;
        car.speed = -car.speed * 0.5;
        if (car.oilTimer <= 0 && !isShielded) car.oilTimer = 20;
      }
    }
  });

  if (input.forward && hasControl) {
    const accel = (car.boostTimer > 0 ? car.stats.acceleration * 2 : car.stats.acceleration) * speedMultiplier;
    car.speed += accel;
  } else if (input.backward && hasControl) {
    car.speed -= PHYSICS.REVERSE_ACCEL;
  }

  if (car.speed > currentMaxSpeed * speedMultiplier) car.speed *= 0.95;
  if (car.speed < -currentMaxSpeed / 2) car.speed = -currentMaxSpeed / 2;
  car.speed *= PHYSICS.FRICTION;

  const vx = Math.cos(car.angle) * car.speed;
  const vy = Math.sin(car.angle) * car.speed;
  car.x += vx;
  car.y += vy;

  return { updatedCar: car, collectedPowerUp, hitBoxId, hitMineId, hitCarId, hitBarrierId };
};

export const checkCheckpoint = (car: Car, trackPoints: TrackPoint[]) => {
  const nextIdx = (car.checkpoint + 1) % trackPoints.length;
  const checkpoint = trackPoints[nextIdx];
  const dist = Math.sqrt((car.x - checkpoint.x) ** 2 + (car.y - checkpoint.y) ** 2);

  if (dist < checkpoint.width * 1.5) {
    car.checkpoint = nextIdx;
    if (nextIdx === 0) {
      car.lap++;
    }
  }
};
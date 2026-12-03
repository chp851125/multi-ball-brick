/** 碰撞粒子:固定大小的環狀緩衝區,滿了就覆蓋最舊的,總數不會超過上限 */
import type { Block } from './blocks';
import {
  MAX_PARTICLES,
  PARTICLE_BURSTS,
  PARTICLE_DRAG,
  PARTICLE_SIZE,
  blockTier,
} from './config';
import type { Impact } from './game';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 剩餘壽命(秒),小於等於 0 表示空位 */
  life: number;
  maxLife: number;
  color: string;
}

export interface Particles {
  pool: Particle[];
  /** 下一個要寫入的位置 */
  next: number;
  alive: number;
}

export function createParticles(): Particles {
  const pool = Array.from({ length: MAX_PARTICLES }, () => ({
    x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, color: '',
  }));
  return { pool, next: 0, alive: 0 };
}

export function clearParticles(particles: Particles): void {
  for (const particle of particles.pool) particle.life = 0;
  particles.alive = 0;
}

function burst(particles: Particles, x: number, y: number, color: string, kind: Impact['kind']): void {
  const { count, speed, life } = PARTICLE_BURSTS[kind];
  for (let i = 0; i < count; i++) {
    const particle = particles.pool[particles.next];
    particles.next = (particles.next + 1) % particles.pool.length;
    if (particle.life <= 0) particles.alive += 1;
    const angle = Math.random() * Math.PI * 2;
    const velocity = speed * (0.4 + Math.random() * 0.6);
    particle.x = x;
    particle.y = y;
    particle.vx = Math.cos(angle) * velocity;
    particle.vy = Math.sin(angle) * velocity;
    particle.life = particle.maxLife = life * (0.6 + Math.random() * 0.4);
    particle.color = color;
  }
}

const colorOf = ({ hp }: Block): string => blockTier(Math.max(hp, 1)).stroke;

/** 撞擊在接觸點噴出火花,消除在方塊中心爆開 */
export function emitImpacts(particles: Particles, impacts: readonly Impact[]): void {
  for (const impact of impacts) {
    const { block } = impact;
    if (impact.kind === 'hit') {
      burst(particles, impact.x, impact.y, colorOf(block), 'hit');
    } else {
      burst(particles, block.x + block.width / 2, block.y + block.height / 2, colorOf(block), 'destroy');
    }
  }
}

export function updateParticles(particles: Particles, dt: number): void {
  const damping = Math.max(0, 1 - PARTICLE_DRAG * dt);
  for (const particle of particles.pool) {
    if (particle.life <= 0) continue;
    particle.life -= dt;
    if (particle.life <= 0) {
      particles.alive -= 1;
      continue;
    }
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= damping;
    particle.vy *= damping;
  }
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particles, glow: boolean): void {
  if (particles.alive === 0) return;
  for (const { x, y, life, maxLife, color } of particles.pool) {
    if (life <= 0) continue;
    const alpha = life / maxLife;
    ctx.fillStyle = color;
    if (glow) {
      ctx.globalAlpha = alpha * 0.3;
      ctx.fillRect(x - PARTICLE_SIZE, y - PARTICLE_SIZE, PARTICLE_SIZE * 2, PARTICLE_SIZE * 2);
    }
    ctx.globalAlpha = alpha;
    ctx.fillRect(x - PARTICLE_SIZE / 2, y - PARTICLE_SIZE / 2, PARTICLE_SIZE, PARTICLE_SIZE);
  }
  ctx.globalAlpha = 1;
}

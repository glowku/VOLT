import { useEffect, useRef } from 'react';
import type { ModuleId, UpgradeRarity } from '../game/types';
import { RARITY_COLORS } from '../game/constants';

interface ModuleIconProps {
  id: ModuleId;
  rarity: UpgradeRarity;
  size?: number;
}

export function ModuleIcon({ id, rarity, size = 36 }: ModuleIconProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const s = 48;
    ctx.clearRect(0, 0, s, s);
    const col = RARITY_COLORS[rarity].border;

    // Chamfered dark metal socket background
    ctx.fillStyle = '#05070C';
    ctx.beginPath();
    ctx.moveTo(8, 2);
    ctx.lineTo(40, 2);
    ctx.lineTo(46, 8);
    ctx.lineTo(46, 40);
    ctx.lineTo(40, 46);
    ctx.lineTo(8, 46);
    ctx.lineTo(2, 40);
    ctx.lineTo(2, 8);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    ctx.translate(24, 24);
    ctx.strokeStyle = col;
    ctx.fillStyle = '#F2F5FA';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'square';

    if (id === 'tesla_coil') {
      // Jagged lightning bolt
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(4, -14);
      ctx.lineTo(-8, 1);
      ctx.lineTo(0, 1);
      ctx.lineTo(-5, 14);
      ctx.lineTo(9, -2);
      ctx.lineTo(1, -2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else if (id === 'plasma_thrusters') {
      // Twin chevron thrust flames
      ctx.beginPath();
      ctx.moveTo(-10, 6);
      ctx.lineTo(0, -10);
      ctx.lineTo(10, 6);
      ctx.moveTo(-6, 12);
      ctx.lineTo(0, 2);
      ctx.lineTo(6, 12);
      ctx.stroke();
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(-2, -13, 4, 4);
    } else if (id === 'repulse_nova') {
      // Implosion star / nova ring
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-14, -1, 5, 2);
      ctx.fillRect(9, -1, 5, 2);
      ctx.fillRect(-1, -14, 2, 5);
      ctx.fillRect(-1, 9, 2, 5);
    } else if (id === 'ricochet_lens') {
      // Angled bounce vector + diamond prism
      ctx.beginPath();
      ctx.moveTo(-12, 8);
      ctx.lineTo(-2, -10);
      ctx.lineTo(12, 8);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-4, -12, 8, 5);
    } else if (id === 'hyper_magnet') {
      // Horseshoe U-magnet
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 2, 9, Math.PI, 0, false);
      ctx.lineTo(9, 11);
      ctx.moveTo(-9, 2);
      ctx.lineTo(-9, 11);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-11, 9, 4, 4);
      ctx.fillRect(7, 9, 4, 4);
    } else {
      // Purge Capacitor hexagon core
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * 11;
        const py = Math.sin(a) * 11;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#34D399';
      ctx.fillRect(-4, -4, 8, 8);
    }
    ctx.restore();
  }, [id, rarity]);

  return (
    <canvas
      ref={canvasRef}
      width={48}
      height={48}
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}

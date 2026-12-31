import React, { useEffect, useRef } from 'react';
import { Eye } from 'lucide-react';
import { LANDMARK_ZONES } from '../data/gameData';
import { NPCData } from '../types/game';

interface MiniMapProps {
  playerX: number;
  playerZ: number;
  playerRotY: number;
  npcs: NPCData[];
  currentZoneNameAr: string;
  wantedLevel: number;
  onCameraPreset: (preset: 'follow' | 'close' | 'wide' | 'aerial') => void;
}

export const MiniMap: React.FC<MiniMapProps> = ({
  playerX,
  playerZ,
  playerRotY,
  npcs,
  currentZoneNameAr,
  wantedLevel,
  onCameraPreset,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const presetIdxRef = useRef(0);
  const presets: ('follow' | 'wide' | 'aerial' | 'close')[] = ['follow', 'wide', 'aerial', 'close'];
  const presetLabelsAr = ['متابعة', 'واسعة', 'بانوراما', 'قريبة'];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 148;
    const cx = size / 2;
    const cy = size / 2;
    const r = size / 2 - 4;
    const scale = r / 150; // Maps [-92..92] world units cleanly inside circle

    ctx.clearRect(0, 0, size, size);

    // Circular clipped map background
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    // Desert sand outer background
    ctx.fillStyle = '#332316';
    ctx.fillRect(0, 0, size, size);

    // Inner city paved area (±62)
    const cityHalf = 112 * scale;
    ctx.fillStyle = '#473423';
    ctx.fillRect(cx - cityHalf, cy - cityHalf, cityHalf * 2, cityHalf * 2);

    // City perimeter walls
    ctx.strokeStyle = '#d9a448';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(cx - cityHalf, cy - cityHalf, cityHalf * 2, cityHalf * 2);

    // City gates gaps
    ctx.fillStyle = '#473423';
    const gGap = 8 * scale;
    ctx.fillRect(cx - gGap / 2, cy - cityHalf - 2, gGap, 4);
    ctx.fillRect(cx - gGap / 2, cy + cityHalf - 2, gGap, 4);
    ctx.fillRect(cx - cityHalf - 2, cy - gGap / 2, 4, gGap);
    ctx.fillRect(cx + cityHalf - 2, cy - gGap / 2, 4, gGap);

    // Landmarks
    LANDMARK_ZONES.forEach((z) => {
      const mx = cx + z.x * scale;
      const my = cy + z.z * scale;
      ctx.fillStyle = z.color;
      ctx.beginPath();
      ctx.arc(mx, my, z.id === 'mosque' || z.id === 'souk' ? 4.4 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff5df';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    });

    // Live NPCs
    npcs.forEach((npc) => {
      const mx = cx + npc.x * scale;
      const my = cy + npc.z * scale;
      if (Math.hypot(mx - cx, my - cy) > r - 4) return;

      if (npc.role === 'bandit') ctx.fillStyle = '#ff3b4e';
      else if (npc.role === 'guard') ctx.fillStyle = wantedLevel > 0 ? '#ff5e3a' : '#40b8d9';
      else if (npc.role === 'crier') ctx.fillStyle = '#ffe066';
      else if (npc.isFriend) ctx.fillStyle = '#38d97c';
      else if (npc.isEnemy) ctx.fillStyle = '#e65c4f';
      else ctx.fillStyle = '#f2dec0';

      ctx.beginPath();
      ctx.arc(mx, my, npc.role === 'crier' ? 3.1 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    });

    // Player Directional Arrow
    const px = cx + playerX * scale;
    const py = cy + playerZ * scale;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-playerRotY + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#120a06';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // Brass ornate circular rim
    ctx.strokeStyle = wantedLevel > 0 ? '#e63946' : '#e6a832';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }, [playerX, playerZ, playerRotY, npcs, wantedLevel]);

  const cyclePreset = () => {
    presetIdxRef.current = (presetIdxRef.current + 1) % presets.length;
    onCameraPreset(presets[presetIdxRef.current]);
  };

  return (
    <div className="fixed top-[146px] sm:top-20 left-2 sm:left-3 z-20 flex flex-col items-center gap-1 pointer-events-auto">
      <div className="relative rounded-full shadow-2xl bg-[#160d08]/90 p-1 border border-amber-500/40">
        <canvas
          ref={canvasRef}
          width={148}
          height={148}
          className="rounded-full block w-[92px] h-[92px] sm:w-[148px] sm:h-[148px]"
        />
        <button
          onClick={cyclePreset}
          title="تغيير زاوية الكاميرا"
          className="absolute bottom-1 right-1 w-7 h-7 rounded-full bg-[#19100b]/95 border border-amber-400/60 text-amber-300 flex items-center justify-center hover:bg-amber-500/20 transition"
        >
          <Eye className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="px-3 py-1 rounded-full islamic-panel text-[11px] font-bold text-amber-200 shadow-lg flex items-center gap-1.5 max-w-[156px] truncate">
        <span className="w-2 h-2 rounded-full bg-teal-400 shrink-0" />
        <span className="truncate">{currentZoneNameAr}</span>
        <span className="text-[10px] text-amber-400/70">({presetLabelsAr[presetIdxRef.current]})</span>
      </div>
    </div>
  );
};

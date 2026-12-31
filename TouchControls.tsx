import React, { useRef, useState } from 'react';
import { MessageSquare, Swords, Sparkles, Hand } from 'lucide-react';
import { NearbyInteraction } from '../types/game';

interface TouchControlsProps {
  visible: boolean;
  nearbyInteractions: NearbyInteraction[];
  onMoveChange: (x: number, z: number) => void;
  onCameraDelta: (dx: number, dy: number) => void;
  onTalkNPC: (npcId: string) => void;
  onInteractZone: (zoneId: string) => void;
  onStrikeNPC: (npcId: string) => void;
  onPetCat: (catId: string) => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  visible,
  nearbyInteractions,
  onMoveChange,
  onCameraDelta,
  onTalkNPC,
  onInteractZone,
  onStrikeNPC,
  onPetCat,
}) => {
  const [leftKnob, setLeftKnob] = useState({ x: 0, y: 0 });
  const [rightKnob, setRightKnob] = useState({ x: 0, y: 0 });
  const leftOrigin = useRef<{ x: number; y: number } | null>(null);
  const rightOrigin = useRef<{ x: number; y: number } | null>(null);

  if (!visible) return null;

  const maxR = 42;

  const handleLeftStart = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    leftOrigin.current = { x: e.clientX, y: e.clientY };
  };

  const handleLeftMove = (e: React.PointerEvent) => {
    if (!leftOrigin.current) return;
    const dx = e.clientX - leftOrigin.current.x;
    const dy = e.clientY - leftOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    const scale = dist > maxR ? maxR / dist : 1;
    const kx = dx * scale;
    const ky = dy * scale;
    setLeftKnob({ x: kx, y: ky });
    onMoveChange(kx / maxR, -ky / maxR);
  };

  const handleLeftEnd = () => {
    leftOrigin.current = null;
    setLeftKnob({ x: 0, y: 0 });
    onMoveChange(0, 0);
  };

  const handleRightStart = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    rightOrigin.current = { x: e.clientX, y: e.clientY };
  };

  const handleRightMove = (e: React.PointerEvent) => {
    if (!rightOrigin.current) return;
    const dx = e.clientX - rightOrigin.current.x;
    const dy = e.clientY - rightOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    const scale = dist > maxR ? maxR / dist : 1;
    const kx = dx * scale;
    const ky = dy * scale;
    setRightKnob({ x: kx, y: ky });
    onCameraDelta(kx * 0.28, ky * 0.22);
  };

  const handleRightEnd = () => {
    rightOrigin.current = null;
    setRightKnob({ x: 0, y: 0 });
  };

  const nearNpc = nearbyInteractions.find((n) => n.type === 'npc');
  const nearZone = nearbyInteractions.find((n) => n.type === 'zone');
  const nearCat = nearbyInteractions.find((n) => n.type === 'cat');

  return (
    <div className="fixed inset-x-0 bottom-4 z-30 px-4 flex items-end justify-between pointer-events-none">
      {/* Right side in RTL = Movement Joystick */}
      <div className="flex flex-col items-center gap-1 pointer-events-auto">
        <div
          onPointerDown={handleLeftStart}
          onPointerMove={handleLeftMove}
          onPointerUp={handleLeftEnd}
          onPointerCancel={handleLeftEnd}
          className="w-28 h-28 rounded-full bg-[#19100a]/75 border-2 border-amber-500/50 backdrop-blur-md relative flex items-center justify-center touch-none shadow-xl"
        >
          <div
            className="w-12 h-12 rounded-full bg-gradient-to-b from-amber-400 to-amber-700 border border-amber-200 shadow-lg"
            style={{
              transform: `translate(${leftKnob.x}px, ${leftKnob.y}px)`,
            }}
          />
        </div>
        <span className="text-[10px] font-bold text-amber-200/80 bg-black/50 px-2 py-0.5 rounded-full">
          حركة
        </span>
      </div>

      {/* Center Dynamic Touch Action Buttons */}
      <div className="flex flex-wrap justify-center gap-2 pointer-events-auto max-w-[200px] mb-2">
        {nearNpc && (
          <>
            <button
              onClick={() => onTalkNPC(nearNpc.id)}
              className="brass-btn px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-lg"
            >
              <MessageSquare className="w-4 h-4" />
              <span>كلّم</span>
            </button>
            <button
              onClick={() => onStrikeNPC(nearNpc.id)}
              className="crimson-btn px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1 shadow-lg"
            >
              <Swords className="w-3.5 h-3.5" />
              <span>اضرب</span>
            </button>
          </>
        )}
        {nearCat && (
          <button
            onClick={() => onPetCat(nearCat.id)}
            className="lapis-btn px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-lg"
          >
            <Hand className="w-4 h-4" />
            <span>داعب القط</span>
          </button>
        )}
        {nearZone && (
          <button
            onClick={() => onInteractZone(nearZone.id)}
            className="lapis-btn px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-lg"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>{nearZone.labelAr}</span>
          </button>
        )}
      </div>

      {/* Left side in RTL = Camera Orbit Joystick */}
      <div className="flex flex-col items-center gap-1 pointer-events-auto">
        <div
          onPointerDown={handleRightStart}
          onPointerMove={handleRightMove}
          onPointerUp={handleRightEnd}
          onPointerCancel={handleRightEnd}
          className="w-28 h-28 rounded-full bg-[#102730]/75 border-2 border-teal-400/50 backdrop-blur-md relative flex items-center justify-center touch-none shadow-xl"
        >
          <div
            className="w-12 h-12 rounded-full bg-gradient-to-b from-teal-400 to-teal-700 border border-teal-200 shadow-lg"
            style={{
              transform: `translate(${rightKnob.x}px, ${rightKnob.y}px)`,
            }}
          />
        </div>
        <span className="text-[10px] font-bold text-teal-200/80 bg-black/50 px-2 py-0.5 rounded-full">
          الكاميرا
        </span>
      </div>
    </div>
  );
};

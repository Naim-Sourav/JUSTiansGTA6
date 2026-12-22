import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createBaperRastaEngine, type BaperRastaEngine } from './game/engine';
import type {
  AnalogControls,
  HudSnapshot,
  SeatOffset,
  ToastMessage,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  mode: 'MENU',
  loss: 0,
  bestLoss: 0,
  combo: 1,
  wrongWay: false,
  battery: 100,
  crowdChase: 0,
  speedKmh: 0,
  isReverse: false,
  inVehicle: true,
  activeVehicleName: 'দেশি টেসলা',
  activeVehicleKind: 'rickshaw',
  nearbyVehicleName: null,
  guidanceText: null,
  camMode: 0,
  soundEnabled: true,
  gameOverReason: null,
  timePhase: 'day',
  timeLabel: 'দুপুর',
  clockTime: '11:17 AM',
  weather: 'partly_cloudy',
  weatherLabel: 'মেঘ-রোদ',
  visibilityPct: 100,
  seatOffset: { x: 0, y: 0, z: 0 },
  seats: [],
  activeSeatIndex: 0,
  autoDriverEnabled: false,
  doorOpen: false,
  hasDoor: false,
  camAdjusted: false,
  headlightsOn: false,
};

const CAM_LABELS = ['🎥 মাঝে', '🎥 দূরে', '🚘 ককপিট'] as const;

function triggerHaptic(ms: number): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // ignore unsupported environments
  }
}

interface SteeringTouchPadProps {
  onSteerChange: (steer: number) => void;
}

function SteeringTouchPad({ onSteerChange }: SteeringTouchPadProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const barDotRef = useRef<HTMLDivElement | null>(null);
  const pointersRef = useRef<Map<number, { dir: -1 | 1; startMs: number }>>(new Map());
  const rafRef = useRef<number | null>(null);
  const lastSteerRef = useRef(0);
  const [steerDir, setSteerDir] = useState<-1 | 0 | 1>(0);

  const stopHoldLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const applySteerUi = useCallback(
    (val: number, dir: -1 | 0 | 1) => {
      if (Math.abs(val - lastSteerRef.current) > 0.004 || (val === 0 && lastSteerRef.current !== 0)) {
        lastSteerRef.current = val;
        onSteerChange(val);
      }
      if (barDotRef.current) {
        barDotRef.current.style.left = `${50 - val * 38}%`;
        barDotRef.current.style.backgroundColor =
          val !== 0 ? '#e2c275' : 'rgba(255,255,255,0.28)';
      }
      setSteerDir((prev) => (prev === dir ? prev : dir));
    },
    [onSteerChange]
  );

  const stepHoldRamp = useCallback(() => {
    let sum = 0;
    let latestLeftMs = 0;
    let latestRightMs = 0;
    pointersRef.current.forEach((entry) => {
      sum += entry.dir;
      if (entry.dir > 0 && entry.startMs > latestLeftMs) latestLeftMs = entry.startMs;
      if (entry.dir < 0 && entry.startMs > latestRightMs) latestRightMs = entry.startMs;
    });

    const netDir: -1 | 0 | 1 = sum > 0 ? 1 : sum < 0 ? -1 : 0;
    if (netDir === 0) {
      applySteerUi(0, 0);
      rafRef.current = null;
      return;
    }

    const startMs = netDir > 0 ? latestLeftMs : latestRightMs;
    const heldSec = Math.max(0, (performance.now() - startMs) / 1000);
    // Touch-and-hold progressive ramp: crisp initial micro-tap (0.26) ramping smoothly to full lock (1.0) over 0.42s
    const t = Math.min(1, heldSec / 0.42);
    const eased = 1 - Math.pow(1 - t, 1.8);
    const mag = 0.26 + 0.74 * eased;
    applySteerUi(netDir * mag, netDir);

    if (t < 1 || pointersRef.current.size > 0) {
      rafRef.current = requestAnimationFrame(stepHoldRamp);
    } else {
      rafRef.current = null;
    }
  }, [applySteerUi]);

  const syncSteer = useCallback(() => {
    if (pointersRef.current.size === 0) {
      stopHoldLoop();
      applySteerUi(0, 0);
      return;
    }
    stopHoldLoop();
    stepHoldRamp();
  }, [applySteerUi, stepHoldRamp, stopHoldLoop]);

  const pickSideOnTouch = useCallback((clientX: number): -1 | 1 => {
    const el = padRef.current;
    if (!el) return 1;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 1;
    return clientX <= rect.left + rect.width * 0.5 ? 1 : -1;
  }, []);

  useEffect(() => {
    const onUp = (e: PointerEvent) => {
      if (!pointersRef.current.has(e.pointerId)) return;
      pointersRef.current.delete(e.pointerId);
      syncSteer();
    };
    const onBlur = () => {
      if (pointersRef.current.size === 0) return;
      pointersRef.current.clear();
      syncSteer();
    };

    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('blur', onBlur);
      pointersRef.current.clear();
      stopHoldLoop();
      onSteerChange(0);
    };
  }, [onSteerChange, stopHoldLoop, syncSteer]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const dir = pickSideOnTouch(e.clientX);
    pointersRef.current.set(e.pointerId, { dir, startMs: performance.now() });
    triggerHaptic(8);
    syncSteer();
  };

  const leftActive = steerDir === 1;
  const rightActive = steerDir === -1;
  const isPressed = leftActive || rightActive;

  return (
    /* Invisible +14px hit-slop around the compact pad so slightly off-target taps still hit accurately */
    <div
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={handlePointerDown}
      aria-label="স্টিয়ারিং টাচপ্যাড"
      className="p-3.5 -m-3.5 touch-none cursor-pointer"
    >
      <div
        ref={padRef}
        className={`w-[126px] sm:w-[152px] rounded-xl p-1 border transition-[opacity,background-color] duration-75 pointer-events-none ${
          isPressed
            ? 'bg-[#0e1118]/75 border-white/25 opacity-100'
            : 'bg-[#0b0e14]/35 border-white/12 opacity-75'
        }`}
      >
        {/* Slim proportional hold-ramp indicator bar */}
        <div className="relative h-[3px] bg-white/10 rounded-full mb-1 overflow-hidden">
          <div
            ref={barDotRef}
            className="absolute top-0 bottom-0 w-5 -ml-2.5 rounded-full"
            style={{
              left: '50%',
              backgroundColor: 'rgba(255,255,255,0.28)',
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-1.5 h-[46px] sm:h-[54px]">
          <div
            className={`rounded-lg border flex flex-col items-center justify-center transition-[transform,background-color,border-color] duration-75 ${
              leftActive
                ? 'bg-[#252a36]/85 border-[#e2c275]/85 text-[#fafaf9] translate-y-[1px]'
                : 'bg-[#12151e]/45 border-white/12 text-[#d4d8e2]'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
            <span className="text-[0.6rem] font-medium leading-none opacity-85">বামে</span>
          </div>

          <div
            className={`rounded-lg border flex flex-col items-center justify-center transition-[transform,background-color,border-color] duration-75 ${
              rightActive
                ? 'bg-[#252a36]/85 border-[#e2c275]/85 text-[#fafaf9] translate-y-[1px]'
                : 'bg-[#12151e]/45 border-white/12 text-[#d4d8e2]'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
            <span className="text-[0.6rem] font-medium leading-none opacity-85">ডানে</span>
          </div>
        </div>
      </div>
    </div>
  );
}

interface OnFootMoveZoneProps {
  onMoveChange: (patch: Partial<AnalogControls>) => void;
}

function OnFootMoveZone({ onMoveChange }: OnFootMoveZoneProps) {
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const originRef = useRef<{ x: number; y: number } | null>(null);
  const [stickUi, setStickUi] = useState<{
    ox: number;
    oy: number;
    kx: number;
    ky: number;
    sprint: boolean;
  } | null>(null);

  const resetStick = useCallback(() => {
    pointerIdRef.current = null;
    originRef.current = null;
    setStickUi(null);
    onMoveChange({ footX: 0, footY: 0, footSprint: false });
  }, [onMoveChange]);

  const updateStick = useCallback(
    (clientX: number, clientY: number) => {
      const origin = originRef.current;
      const el = zoneRef.current;
      if (!origin || !el) return;
      const rect = el.getBoundingClientRect();
      const maxR = 56;
      const dx = clientX - origin.x;
      const dy = clientY - origin.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 5) {
        setStickUi({
          ox: origin.x - rect.left,
          oy: origin.y - rect.top,
          kx: 0,
          ky: 0,
          sprint: false,
        });
        onMoveChange({ footX: 0, footY: 0, footSprint: false });
        return;
      }

      const clamped = Math.min(dist, maxR);
      const kx = (dx / dist) * clamped;
      const ky = (dy / dist) * clamped;
      const sprint = -dy > maxR * 1.38;

      setStickUi({
        ox: origin.x - rect.left,
        oy: origin.y - rect.top,
        kx,
        ky,
        sprint,
      });
      onMoveChange({
        footX: kx / maxR,
        footY: -ky / maxR,
        footSprint: sprint,
      });
    },
    [onMoveChange]
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== pointerIdRef.current) return;
      updateStick(e.clientX, e.clientY);
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== pointerIdRef.current) return;
      resetStick();
    };
    const onBlur = () => {
      if (pointerIdRef.current !== null) resetStick();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('blur', onBlur);
      onMoveChange({ footX: 0, footY: 0, footSprint: false });
    };
  }, [onMoveChange, resetStick, updateStick]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (pointerIdRef.current !== null) return;
    pointerIdRef.current = e.pointerId;
    originRef.current = { x: e.clientX, y: e.clientY };
    updateStick(e.clientX, e.clientY);
  };

  return (
    <div
      ref={zoneRef}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={handlePointerDown}
      aria-label="হাঁটার ড্র্যাগ এলাকা"
      className="pointer-events-auto absolute inset-y-0 left-0 w-1/2 touch-none select-none z-10"
    >
      {stickUi && (
        <div
          className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[72px] h-[72px] rounded-full border transition-colors duration-75 ${
            stickUi.sprint
              ? 'border-[#e2c275]/70 bg-[#e2c275]/10'
              : 'border-white/25 bg-white/[0.04]'
          }`}
          style={{ left: stickUi.ox, top: stickUi.oy }}
        >
          <div
            className={`absolute left-1/2 top-1/2 w-6 h-6 -ml-3 -mt-3 rounded-full border ${
              stickUi.sprint
                ? 'bg-[#e2c275]/75 border-[#fef3c7]/90'
                : 'bg-white/45 border-white/75'
            }`}
            style={{ transform: `translate(${stickUi.kx}px, ${stickUi.ky}px)` }}
          />
        </div>
      )}
    </div>
  );
}

interface RacingPedalsProps {
  onAnalogChange: (patch: Partial<AnalogControls>) => void;
  speedKmh: number;
  isReverse: boolean;
}

function RacingPedals({ onAnalogChange, speedKmh, isReverse }: RacingPedalsProps) {
  const gasRef = useRef<HTMLDivElement | null>(null);
  const gasPointersRef = useRef<Map<number, boolean>>(new Map());
  const brakePointersRef = useRef<Set<number>>(new Set());
  const boostBtnPointersRef = useRef<Set<number>>(new Set());
  const prevStateRef = useRef({ gas: false, brake: false, boost: false });

  const [brakePressed, setBrakePressed] = useState(false);
  const [gasPressed, setGasPressed] = useState(false);
  const [boostActive, setBoostActive] = useState(false);

  const syncPedals = useCallback(() => {
    const gasDown = gasPointersRef.current.size > 0;
    const brakeDown = brakePointersRef.current.size > 0;
    let topZoneBoost = false;
    gasPointersRef.current.forEach((inBoost) => {
      if (inBoost) topZoneBoost = true;
    });
    const boostOn = topZoneBoost || boostBtnPointersRef.current.size > 0;

    const prev = prevStateRef.current;
    if (prev.gas === gasDown && prev.brake === brakeDown && prev.boost === boostOn) {
      return;
    }
    prevStateRef.current = { gas: gasDown, brake: brakeDown, boost: boostOn };

    setGasPressed(gasDown);
    setBrakePressed(brakeDown);
    setBoostActive(boostOn);

    onAnalogChange({
      gas: gasDown ? 1 : 0,
      brake: brakeDown ? 1 : 0,
      boost: boostOn,
    });
  }, [onAnalogChange]);

  const isPointInGasBoostZone = useCallback((clientY: number): boolean => {
    const el = gasRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    if (rect.height <= 0) return false;
    const relY = (clientY - rect.top) / rect.height;
    return relY <= 0.27;
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (gasPointersRef.current.has(e.pointerId)) {
        gasPointersRef.current.set(e.pointerId, isPointInGasBoostZone(e.clientY));
        syncPedals();
      }
    };
    const onUp = (e: PointerEvent) => {
      let changed = false;
      if (gasPointersRef.current.delete(e.pointerId)) changed = true;
      if (brakePointersRef.current.delete(e.pointerId)) changed = true;
      if (boostBtnPointersRef.current.delete(e.pointerId)) changed = true;
      if (changed) syncPedals();
    };
    const onBlur = () => {
      if (
        gasPointersRef.current.size === 0 &&
        brakePointersRef.current.size === 0 &&
        boostBtnPointersRef.current.size === 0
      ) {
        return;
      }
      gasPointersRef.current.clear();
      brakePointersRef.current.clear();
      boostBtnPointersRef.current.clear();
      syncPedals();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('blur', onBlur);
      gasPointersRef.current.clear();
      brakePointersRef.current.clear();
      boostBtnPointersRef.current.clear();
    };
  }, [isPointInGasBoostZone, syncPedals]);

  const handleGasDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    gasPointersRef.current.set(e.pointerId, isPointInGasBoostZone(e.clientY));
    syncPedals();
  };

  const handleBrakeDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    brakePointersRef.current.add(e.pointerId);
    syncPedals();
  };

  const handleBoostBtnDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    boostBtnPointersRef.current.add(e.pointerId);
    triggerHaptic(10);
    syncPedals();
  };

  return (
    <div className="flex flex-col items-end gap-1.5 touch-none">
      {/* Ultra-slim translucent Speed readout */}
      <div className="bg-[#0b0e14]/45 border border-white/12 rounded-lg px-2.5 py-1 pointer-events-none flex items-baseline justify-end gap-1.5">
        {isReverse && (
          <span className="text-[0.72rem] font-bold text-[#d97777] leading-none">R</span>
        )}
        <div className="text-[0.86rem] font-bold text-[#f3f4f6] tabular-nums leading-none">
          {speedKmh} <span className="text-[0.58rem] font-medium text-slate-400">km/h</span>
        </div>
      </div>

      {/* Compact, translucent brushed-metal pedals with forgiving invisible hit margins */}
      <div className="flex items-end gap-2">
        <div className="flex flex-col items-center gap-1.5">
          {/* Compact Overdrive Boost */}
          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={handleBoostBtnDown}
            aria-label="ওভারড্রাইভ টান"
            className={`w-[54px] sm:w-[64px] h-[26px] sm:h-[30px] rounded-lg border text-[0.65rem] font-semibold flex items-center justify-center gap-1 cursor-pointer touch-none transition-[transform,opacity,background-color,border-color] duration-75 ${
              boostActive
                ? 'bg-[#2c261a]/85 border-[#e2c275] text-[#f3d999] opacity-100 translate-y-[1px]'
                : 'bg-[#0b0e14]/38 border-white/15 text-[#cbd5e1] opacity-75'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className="w-3 h-3"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="17 11 12 6 7 11" />
              <polyline points="17 18 12 13 7 18" />
            </svg>
            <span>টান</span>
          </button>

          {/* Forgiving hit wrapper around compact Brake pedal */}
          <div
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={handleBrakeDown}
            aria-label="ব্রেক ও রিভার্স প্যাডেল"
            className="p-2 -m-2 touch-none cursor-pointer"
          >
            <div
              className={`w-[54px] sm:w-[64px] h-[52px] sm:h-[60px] rounded-xl border flex flex-col items-center justify-between py-1.5 px-1.5 pointer-events-none transition-[transform,opacity,background-color,border-color] duration-75 ${
                brakePressed
                  ? 'bg-[#26191b]/88 border-[#c76d6d]/90 text-[#f8e3e3] opacity-100 translate-y-[2px]'
                  : 'bg-[#0b0e14]/38 border-white/15 text-[#d4d8e2] opacity-75'
              }`}
            >
              <div className="w-full flex flex-col gap-1 px-1 opacity-40">
                <div className="h-[2px] rounded-full bg-white/35" />
                <div className="h-[2px] rounded-full bg-white/25" />
              </div>
              <div className="text-center">
                <div className="text-[0.7rem] sm:text-[0.76rem] font-semibold leading-none">
                  ব্রেক
                </div>
                <div className="text-[0.52rem] font-medium tracking-wider text-slate-400 mt-0.5">
                  BRAKE · R
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Forgiving hit wrapper around compact Accelerator pedal */}
        <div
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={handleGasDown}
          aria-label="অ্যাক্সিলারেটর গ্যাস প্যাডেল"
          className="p-2 -m-2 touch-none cursor-pointer"
        >
          <div
            ref={gasRef}
            className={`w-[60px] sm:w-[70px] h-[84px] sm:h-[96px] rounded-xl border flex flex-col items-center justify-between py-1.5 px-1.5 pointer-events-none transition-[transform,opacity,background-color,border-color] duration-75 ${
              boostActive && gasPressed
                ? 'bg-[#2b2518]/88 border-[#e2c275] text-[#faf5e6] opacity-100 translate-y-[2px]'
                : gasPressed
                  ? 'bg-[#252a36]/88 border-[#e2c275]/80 text-[#f8fafc] opacity-100 translate-y-[2px]'
                  : 'bg-[#0b0e14]/38 border-white/18 text-[#e2e6ef] opacity-75'
            }`}
          >
            <div className="w-full flex items-center justify-center pb-0.5 border-b border-white/10">
              <span
                className={`text-[0.5rem] font-semibold tracking-wider ${
                  boostActive ? 'text-[#e2c275]' : 'text-slate-400'
                }`}
              >
                OVERDRIVE
              </span>
            </div>

            <div className="flex gap-1.5 h-6 items-center opacity-40">
              <div className="w-[2px] h-full rounded-full bg-white/30" />
              <div className="w-[2px] h-full rounded-full bg-white/40" />
              <div className="w-[2px] h-full rounded-full bg-white/30" />
            </div>

            <div className="text-center">
              <div className="text-[0.78rem] sm:text-[0.86rem] font-semibold leading-none">
                গ্যাস
              </div>
              <div className="text-[0.5rem] font-medium tracking-wider text-slate-400 mt-0.5">
                ACCEL
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BaperRastaEngine | null>(null);
  const toastIdRef = useRef(0);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [contextLost, setContextLost] = useState(false);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [seatPanelOpen, setSeatPanelOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const pushToast = useCallback((text: string, color = '#ffd000') => {
    const id = ++toastIdRef.current;
    setToasts((prev) => [...prev.slice(-3), { id, text, color }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 1300);
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const preventContext = (e: Event) => e.preventDefault();
    window.addEventListener('contextmenu', preventContext);

    let engine: BaperRastaEngine;
    try {
      engine = createBaperRastaEngine(mount, {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onToast: pushToast,
        onContextLost: (lost) => setContextLost(lost),
      });
    } catch (err) {
      // Without this guard an engine/WebGL crash unmounts the whole React
      // tree (no error boundary), which shows up as a blank white page.
      console.error('Game engine failed to start:', err);
      setEngineError(err instanceof Error ? err.message : String(err));
      return () => window.removeEventListener('contextmenu', preventContext);
    }
    engineRef.current = engine;

    return () => {
      window.removeEventListener('contextmenu', preventContext);
      engine.dispose();
      engineRef.current = null;
    };
  }, [pushToast]);

  useEffect(() => {
    if (!hud.inVehicle) {
      setSeatPanelOpen(false);
    }
  }, [hud.inVehicle]);

  useEffect(() => {
    const syncFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFs);
    return () => document.removeEventListener('fullscreenchange', syncFs);
  }, []);

  const toggleLandscapeFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
        try {
          const orient = screen.orientation as { lock?: (mode: string) => Promise<void> } | undefined;
          await orient?.lock?.('landscape');
        } catch {
          pushToast('ফোনটি ঘুরিয়ে (Landscape) ধরে খেলুন!', '#e2c275');
        }
      } else {
        try {
          const orient = screen.orientation as { unlock?: () => void } | undefined;
          orient?.unlock?.();
        } catch {
          // ignore
        }
        await document.exitFullscreen?.();
      }
    } catch {
      pushToast('ফোনটি ঘুরিয়ে (Landscape) ধরে খেলুন!', '#e2c275');
    }
  }, [pushToast]);

  const handleAnalogControl = useCallback((patch: Partial<AnalogControls>) => {
    engineRef.current?.setAnalogControl(patch);
  }, []);

  const handleSteerChange = useCallback((steer: number) => {
    engineRef.current?.setAnalogControl({ steer });
  }, []);

  const updateSeat = (patch: Partial<SeatOffset>) => {
    engineRef.current?.setSeatOffset(patch);
  };

  const gameOverHeadline =
    hud.gameOverReason === 'bus'
      ? 'যবিপ্রবি গেটের সামনে বাসের নিচে "দেশি টেসলা": চালক বলছেন ব্রেক ছিল না!'
      : hud.gameOverReason === 'battery'
        ? 'যশোর-চুড়ামনকাটি রোডে চার্জ শেষ: লোডশেডিংয়ের মাঝে অটো আটক!'
        : 'যশোরে বেপরোয়া ভাঙচুরের পর অবশেষে ক্ষুব্ধ জনতার হাতে গণধোলাই!';

  const kacchiPlates = Math.floor(hud.loss / 320);
  const padmaMm = (hud.loss / 30000).toFixed(2);

  const timeIcon =
    hud.weather === 'overcast' && hud.timePhase !== 'night'
      ? '☁️'
      : hud.weather === 'partly_cloudy' && hud.timePhase === 'day'
        ? '⛅'
        : hud.weather === 'heatwave' && hud.timePhase === 'day'
          ? '🔆'
          : hud.timePhase === 'night'
            ? '🌙'
            : hud.timePhase === 'dusk'
              ? '🌆'
              : hud.timePhase === 'dawn'
                ? '🌅'
                : '☀️';
  const weatherIcon = hud.weather === 'storm' ? '⛈️' : hud.weather === 'rain' ? '🌧️' : '';

  const enterLabel = hud.nearbyVehicleName?.includes('বাস') ? '🚌 উঠুন!' : '🚘 উঠুন!';
  const vehicleBtnText = hud.inVehicle
    ? '🚪 নামুন'
    : hud.nearbyVehicleName
      ? enterLabel
      : '🚶 হাঁটা';

  const isBusVehicle =
    hud.activeVehicleKind === 'bus_local' ||
    hud.activeVehicleKind === 'bus_blue' ||
    hud.activeVehicleKind === 'bus_dd';
  const canOpenSeatPanel = hud.inVehicle && (hud.seats.length > 1 || hud.camMode === 2);
  const currentSeat = hud.seats[hud.activeSeatIndex] ?? null;

  // Group bus seats by row for the interactive 2+2 floorplan
  const busRowMap = new Map<number, Array<{ seat: (typeof hud.seats)[number]; index: number }>>();
  if (isBusVehicle) {
    hud.seats.forEach((seat, index) => {
      const r = seat.row ?? 0;
      const list = busRowMap.get(r) ?? [];
      list.push({ seat, index });
      busRowMap.set(r, list);
    });
  }

  // Preview camera presets (?view=roadside-gate etc.) render canvas only,
  // so screenshots show the world without HUD chrome.
  const isPreviewView =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).has('view');
  if (isPreviewView) {
    return (
      <div className="w-full h-[100dvh] bg-[#0a0c12] overflow-hidden">
        <div ref={canvasMountRef} className="w-full h-full" />
      </div>
    );
  }

  return (
    <div className="w-full h-[100dvh] sm:max-w-[1280px] mx-auto flex flex-col p-0 sm:p-1.5 gap-0 sm:gap-1 bg-[#0a0c12] text-white overflow-hidden [@media(max-height:480px)]:!p-0 [@media(max-height:480px)]:!gap-0 [@media(max-height:480px)]:!max-w-none">
      {/* COMPACT TOP HUD BAR */}
      <header className="bg-[#0e1118]/92 border-b border-white/15 sm:border sm:rounded-xl px-2 py-1 [@media(max-height:480px)]:py-0.5 [@media(max-height:480px)]:rounded-none [@media(max-height:480px)]:border-x-0 [@media(max-height:480px)]:border-t-0 flex flex-wrap [@media(max-height:480px)]:flex-nowrap items-center justify-between gap-1.5 z-10">
        <div className="flex items-center gap-2 flex-wrap [@media(max-height:480px)]:flex-nowrap">
          <div className="flex items-baseline gap-1">
            <span className="text-[0.68rem] text-slate-400 font-medium whitespace-nowrap hidden sm:inline">
              জাতীয় ক্ষতি
            </span>
            <span className="text-[0.92rem] sm:text-[1rem] font-bold text-[#e2c275] tabular-nums whitespace-nowrap">
              ৳ {hud.loss.toLocaleString('en-IN')}
            </span>
          </div>

          {hud.combo > 1 && (
            <span className="text-[#fbbf24] font-bold text-[0.72rem] tabular-nums whitespace-nowrap">
              ×{hud.combo}
            </span>
          )}

          {hud.wrongWay && (
            <span className="bg-[#991b1b] text-white font-semibold text-[0.68rem] px-1.5 py-0.5 rounded wrong-way-blink whitespace-nowrap">
              উল্টো দিক
            </span>
          )}

          <div className="flex items-center gap-1 text-[0.68rem]" title="দেশি টেসলার ব্যাটারি">
            <span className="text-slate-400">🔋</span>
            <div className="w-[34px] sm:w-[60px] h-[6px] bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-[width] duration-100 ease-linear"
                style={{
                  width: `${hud.battery}%`,
                  background: 'linear-gradient(90deg, #c76d6d, #e2c275, #4ade80)',
                }}
              />
            </div>
          </div>

          <div className="flex items-center gap-1 text-[0.68rem]" title="পাবলিকের ধাওয়া">
            <span className="text-slate-400">🏃</span>
            <div className="w-[34px] sm:w-[60px] h-[6px] bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-[width] duration-100 ease-linear"
                style={{
                  width: `${hud.crowdChase}%`,
                  background: 'linear-gradient(90deg, #d97706, #dc2626)',
                }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => engineRef.current?.cycleTimeWeather()}
            title={`${hud.timeLabel} · ${hud.clockTime} · ${hud.weatherLabel} (T চেপে বেলা পাল্টান)`}
            className="bg-[#161a24] border border-white/15 text-slate-200 px-2 py-0.5 rounded-lg text-[0.7rem] font-medium whitespace-nowrap cursor-pointer tabular-nums flex items-center gap-1"
          >
            <span>
              {timeIcon}
              {weatherIcon}
            </span>
            <span className="font-semibold text-[#faf5e6]">{hud.clockTime}</span>
            <span className="text-slate-400 hidden sm:inline">· {hud.timeLabel}</span>
            <span className="text-slate-300 text-[0.66rem]">· {hud.weatherLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => engineRef.current?.toggleEnterExitVehicle()}
            title="গাড়ি থেকে নামুন / উঠুন (F)"
            className={`px-1.5 py-0.5 rounded-lg text-[0.7rem] font-semibold border whitespace-nowrap cursor-pointer ${
              !hud.inVehicle && hud.nearbyVehicleName
                ? 'bg-[#252a36] border-[#e2c275] text-[#faf5e6]'
                : 'bg-[#161a24] border-white/15 text-slate-200'
            }`}
          >
            {vehicleBtnText}
          </button>
          <button
            type="button"
            onClick={() => engineRef.current?.cycleCameraMode()}
            title="ক্যামেরা পাল্টান (C)"
            className="bg-[#161a24] border border-white/15 text-slate-200 px-1.5 py-0.5 rounded-lg text-[0.7rem] font-medium whitespace-nowrap cursor-pointer"
          >
            {CAM_LABELS[hud.camMode] ?? CAM_LABELS[0]}
          </button>
          {hud.inVehicle && hud.hasDoor && (
            <button
              type="button"
              onClick={() => engineRef.current?.toggleVehicleDoor()}
              title="দরজা খুলুন / বন্ধ করুন (O)"
              className={`px-1.5 py-0.5 rounded-lg text-[0.7rem] font-medium border whitespace-nowrap cursor-pointer ${
                hud.doorOpen
                  ? 'bg-[#252a36] border-[#e2c275] text-[#faf5e6]'
                  : 'bg-[#161a24] border-white/15 text-slate-200'
              }`}
            >
              {hud.doorOpen ? 'দরজা খোলা' : 'দরজা'}
            </button>
          )}
          {canOpenSeatPanel && (
            <button
              type="button"
              onClick={() => setSeatPanelOpen((v) => !v)}
              title="যেকোনো সিটে বসুন / পজিশন এডজাস্ট করুন ( [ / ] )"
              className={`px-1.5 py-0.5 rounded-lg text-[0.7rem] font-semibold border whitespace-nowrap cursor-pointer ${
                seatPanelOpen
                  ? 'bg-[#e2c275] border-[#f5e3b0] text-[#111318]'
                  : 'bg-[#161a24] border-[#e2c275]/50 text-[#e2c275]'
              }`}
            >
              সিট{hud.seats.length > 1 && currentSeat ? ` · ${currentSeat.shortLabel}` : ''}
            </button>
          )}
          <button
            type="button"
            onClick={() => engineRef.current?.toggleSound()}
            title="সাউন্ড"
            className="bg-[#161a24] border border-white/15 text-slate-200 px-1.5 py-0.5 rounded-lg text-[0.7rem] cursor-pointer"
          >
            {hud.soundEnabled ? '🔊' : '🔇'}
          </button>
          <button
            type="button"
            onClick={toggleLandscapeFullscreen}
            title="ফুলস্ক্রিন ও ল্যান্ডস্কেপ মোড"
            className={`border px-1.5 py-0.5 rounded-lg text-[0.7rem] font-semibold cursor-pointer ${
              isFullscreen
                ? 'bg-[#252a36] border-[#e2c275] text-[#e2c275]'
                : 'bg-[#161a24] border-white/15 text-slate-200'
            }`}
          >
            ⛶
          </button>
          <button
            type="button"
            onClick={() => engineRef.current?.togglePause()}
            title="বিরতি (P)"
            className="bg-[#161a24] border border-white/15 text-slate-200 px-1.5 py-0.5 rounded-lg text-[0.7rem] cursor-pointer"
          >
            ⏸
          </button>
        </div>
      </header>

      {/* 3D GAME VIEWPORT */}
      <main className="flex-1 min-h-0 relative rounded-none sm:rounded-2xl overflow-hidden border-0 sm:border sm:border-white/15 [@media(max-height:480px)]:!rounded-none [@media(max-height:480px)]:!border-0 bg-[#1a2035] touch-none">
        <div ref={canvasMountRef} className="w-full h-full" />

        {/* FLOATING OVERLAY LAYER */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {hud.guidanceText && hud.mode === 'PLAYING' && (
            <div className="absolute top-1.5 left-1/2 -translate-x-1/2 bg-[#0b0e14]/75 border border-[#e2c275]/45 text-white px-2.5 py-0.5 rounded-lg text-[0.72rem] font-medium whitespace-nowrap max-w-[92%] truncate">
              {hud.guidanceText}
            </div>
          )}

          {/* VEHICLE SEAT PICKER & COCKPIT POSITION POPOVER */}
          {canOpenSeatPanel && seatPanelOpen && (
            <div className="pointer-events-auto absolute top-2.5 right-2.5 w-[274px] sm:w-[316px] max-h-[76dvh] overflow-y-auto bg-[#121628]/95 border border-[#ffd000]/75 rounded-xl p-3 text-[0.76rem] shadow-[0_10px_28px_rgba(0,0,0,0.6)] z-10">
              <div className="flex items-center justify-between gap-2 mb-2 pb-1.5 border-b border-white/15">
                <div className="min-w-0">
                  <div className="font-bold text-[#ffd000] truncate">
                    🪑 {hud.activeVehicleName ?? 'গাড়ির সিট'}
                  </div>
                  {currentSeat && (
                    <div className="text-[0.69rem] text-slate-300 truncate">
                      বর্তমান: {currentSeat.label}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSeatPanelOpen(false)}
                  className="text-[0.72rem] bg-white/10 hover:bg-white/20 text-white px-2 py-0.5 rounded cursor-pointer shrink-0"
                >
                  ✕
                </button>
              </div>

              {/* SEAT LAYOUT / PICKER */}
              {hud.seats.length > 1 && (
                <div className="mb-3 pb-2.5 border-b border-white/15">
                  {isBusVehicle ? (
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-[0.68rem] text-slate-400 px-0.5">
                        <span>🚪 বাম (প্রবেশ)</span>
                        <span>সামনে ↑</span>
                        <span>ড্রাইভার ডানে 🛞</span>
                      </div>

                      {/* Row 0: Front Bonnet / Helper + Driver */}
                      {(() => {
                        const row0 = busRowMap.get(0) ?? [];
                        const bonnet = row0.find((s) => s.seat.col === 0);
                        const driver = row0.find((s) => s.seat.col === 3);
                        return (
                          <div className="grid grid-cols-2 gap-1.5 pb-1 border-b border-white/10">
                            {bonnet ? (
                              <button
                                type="button"
                                onClick={() => engineRef.current?.setActiveSeat(bonnet.index)}
                                className={`px-2 py-1.5 rounded-lg text-[0.71rem] font-semibold border cursor-pointer transition-colors ${
                                  hud.activeSeatIndex === bonnet.index
                                    ? 'bg-[#ffd000] border-[#fff3b0] text-[#121628]'
                                    : 'bg-white/[0.06] hover:bg-white/[0.12] border-white/15 text-slate-200'
                                }`}
                              >
                                🚪 {bonnet.seat.shortLabel}
                              </button>
                            ) : (
                              <div />
                            )}
                            {driver && (
                              <button
                                type="button"
                                onClick={() => engineRef.current?.setActiveSeat(driver.index)}
                                className={`px-2 py-1.5 rounded-lg text-[0.71rem] font-semibold border cursor-pointer transition-colors ${
                                  hud.activeSeatIndex === driver.index
                                    ? 'bg-[#ffd000] border-[#fff3b0] text-[#121628]'
                                    : 'bg-white/[0.06] hover:bg-white/[0.12] border-white/15 text-slate-200'
                                }`}
                              >
                                🛞 {driver.seat.shortLabel}
                              </button>
                            )}
                          </div>
                        );
                      })()}

                      {/* Rows 1..4: Standard 2 + Aisle + 2 Coach Grid */}
                      {[1, 2, 3, 4].map((rowNum) => {
                        const rowItems = busRowMap.get(rowNum);
                        if (!rowItems || rowItems.length === 0) return null;
                        const c0 = rowItems.find((s) => s.seat.col === 0);
                        const c1 = rowItems.find((s) => s.seat.col === 1);
                        const c2 = rowItems.find((s) => s.seat.col === 2);
                        const c3 = rowItems.find((s) => s.seat.col === 3);

                        const renderBusSeatBtn = (
                          entry: { seat: (typeof hud.seats)[number]; index: number } | undefined,
                          fallbackText = 'সিঁড়ি'
                        ) =>
                          entry ? (
                            <button
                              type="button"
                              onClick={() => engineRef.current?.setActiveSeat(entry.index)}
                              title={entry.seat.label}
                              className={`px-1 py-1.5 rounded-md text-[0.67rem] font-semibold border cursor-pointer transition-colors truncate ${
                                hud.activeSeatIndex === entry.index
                                  ? 'bg-[#ffd000] border-[#fff3b0] text-[#121628]'
                                  : 'bg-white/[0.06] hover:bg-white/[0.12] border-white/15 text-slate-200'
                              }`}
                            >
                              {entry.seat.shortLabel}
                            </button>
                          ) : (
                            <div className="px-1 py-1.5 rounded-md text-[0.63rem] text-slate-500 bg-white/[0.02] border border-white/5 text-center">
                              {fallbackText}
                            </div>
                          );

                        return (
                          <div
                            key={rowNum}
                            className="grid grid-cols-[1fr_1fr_10px_1fr_1fr] gap-1 items-center"
                          >
                            {renderBusSeatBtn(c0)}
                            {renderBusSeatBtn(c1)}
                            <div className="h-4 border-x border-dashed border-white/15" />
                            {renderBusSeatBtn(c2)}
                            {renderBusSeatBtn(c3)}
                          </div>
                        );
                      })}

                      {/* Row 5: Rear 3-seat selectable bench */}
                      {(() => {
                        const backRow = busRowMap.get(5);
                        if (!backRow || backRow.length === 0) return null;
                        return (
                          <div className="grid grid-cols-3 gap-1 pt-1 border-t border-white/10">
                            {backRow.map(({ seat, index }) => (
                              <button
                                key={seat.id}
                                type="button"
                                onClick={() => engineRef.current?.setActiveSeat(index)}
                                title={seat.label}
                                className={`px-1.5 py-1.5 rounded-md text-[0.68rem] font-semibold border cursor-pointer transition-colors truncate ${
                                  hud.activeSeatIndex === index
                                    ? 'bg-[#ffd000] border-[#fff3b0] text-[#121628]'
                                    : 'bg-white/[0.06] hover:bg-white/[0.12] border-white/15 text-slate-200'
                                }`}
                              >
                                {seat.shortLabel}
                              </button>
                            ))}
                          </div>
                        );
                      })()}

                      {/* Row 6: Double-Decker Upper Deck Front Balcony */}
                      {(() => {
                        const upperRow = busRowMap.get(6);
                        if (!upperRow || upperRow.length === 0) return null;
                        return (
                          <div className="pt-1.5 mt-0.5 border-t border-white/15">
                            <div className="text-[0.67rem] text-[#74d4ff] font-semibold mb-1">
                              🪜 দোতলা (উপরের তলা)
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              {upperRow.map(({ seat, index }) => (
                                <button
                                  key={seat.id}
                                  type="button"
                                  onClick={() => engineRef.current?.setActiveSeat(index)}
                                  title={seat.label}
                                  className={`px-2 py-1.5 rounded-lg text-[0.71rem] font-semibold border cursor-pointer transition-colors ${
                                    hud.activeSeatIndex === index
                                      ? 'bg-[#ffd000] border-[#fff3b0] text-[#121628]'
                                      : 'bg-[#1b2944] hover:bg-[#24375a] border-[#74d4ff]/35 text-[#bfeaff]'
                                  }`}
                                >
                                  {seat.shortLabel}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5">
                      {hud.seats.map((seat, idx) => (
                        <button
                          key={seat.id}
                          type="button"
                          onClick={() => engineRef.current?.setActiveSeat(idx)}
                          className={`px-2 py-1.5 rounded-lg text-[0.72rem] font-semibold border text-left truncate cursor-pointer transition-colors ${
                            hud.activeSeatIndex === idx
                              ? 'bg-[#ffd000] border-[#fff3b0] text-[#121628]'
                              : 'bg-white/[0.07] hover:bg-white/[0.13] border-white/15 text-slate-200'
                          }`}
                        >
                          {seat.isDriver ? '🛞 ' : '💺 '}
                          {seat.shortLabel}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Passenger-seat Auto-Driver controls */}
                  {currentSeat && !currentSeat.isDriver && (
                    <div className="mt-2 pt-2 border-t border-white/10 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => engineRef.current?.toggleAutoDriver()}
                        className={`flex-1 px-2 py-1.5 rounded-lg text-[0.7rem] font-bold border cursor-pointer transition-colors ${
                          hud.autoDriverEnabled
                            ? 'bg-[#22c55e] border-[#86efac] text-[#052e16]'
                            : 'bg-white/10 hover:bg-white/15 border-white/20 text-white'
                        }`}
                      >
                        🧑‍✈️ অটো ড্রাইভার: {hud.autoDriverEnabled ? 'চালু' : 'বন্ধ'}
                      </button>
                      <button
                        type="button"
                        onClick={() => engineRef.current?.setActiveSeat(0)}
                        className="px-2 py-1.5 rounded-lg text-[0.7rem] font-bold bg-[#ffd000]/20 hover:bg-[#ffd000]/30 border border-[#ffd000]/50 text-[#ffd000] cursor-pointer whitespace-nowrap"
                      >
                        🛞 ড্রাইভার
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* SEAT POSITION FINE-TUNE */}
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-semibold text-[0.72rem] text-slate-300">সিট অ্যাডজাস্টমেন্ট</span>
                <button
                  type="button"
                  onClick={() => engineRef.current?.resetSeatOffset()}
                  className="text-[0.68rem] bg-white/10 hover:bg-white/20 text-white px-2 py-0.5 rounded cursor-pointer"
                >
                  রিসেট
                </button>
              </div>
              <div className="flex flex-col gap-2">
                <div>
                  <div className="flex justify-between text-slate-300 mb-0.5">
                    <span>ডানে / বামে</span>
                    <span className="tabular-nums text-white font-semibold">
                      {hud.seatOffset.x >= 0 ? '+' : ''}
                      {Math.round(hud.seatOffset.x * 100)} সে.মি.
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateSeat({ x: hud.seatOffset.x - 0.02 })}
                      className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 font-bold cursor-pointer"
                    >
                      −
                    </button>
                    <input
                      type="range"
                      min={-0.28}
                      max={0.28}
                      step={0.01}
                      value={hud.seatOffset.x}
                      onChange={(e) => updateSeat({ x: Number(e.target.value) })}
                      className="seat-range flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => updateSeat({ x: hud.seatOffset.x + 0.02 })}
                      className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-300 mb-0.5">
                    <span>উপরে / নিচে</span>
                    <span className="tabular-nums text-white font-semibold">
                      {hud.seatOffset.y >= 0 ? '+' : ''}
                      {Math.round(hud.seatOffset.y * 100)} সে.মি.
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateSeat({ y: hud.seatOffset.y - 0.02 })}
                      className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 font-bold cursor-pointer"
                    >
                      −
                    </button>
                    <input
                      type="range"
                      min={-0.18}
                      max={0.22}
                      step={0.01}
                      value={hud.seatOffset.y}
                      onChange={(e) => updateSeat({ y: Number(e.target.value) })}
                      className="seat-range flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => updateSeat({ y: hud.seatOffset.y + 0.02 })}
                      className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-300 mb-0.5">
                    <span>সামনে / পিছনে</span>
                    <span className="tabular-nums text-white font-semibold">
                      {hud.seatOffset.z >= 0 ? '+' : ''}
                      {Math.round(hud.seatOffset.z * 100)} সে.মি.
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateSeat({ z: hud.seatOffset.z - 0.02 })}
                      className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 font-bold cursor-pointer"
                    >
                      −
                    </button>
                    <input
                      type="range"
                      min={-0.25}
                      max={0.25}
                      step={0.01}
                      value={hud.seatOffset.z}
                      onChange={(e) => updateSeat({ z: Number(e.target.value) })}
                      className="seat-range flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => updateSeat({ z: hud.seatOffset.z + 0.02 })}
                      className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ON-SCREEN CONTROLS: ARK-MOBILE DUAL DRAG ON FOOT / RACING PEDALS IN VEHICLE */}
          {hud.mode === 'PLAYING' && hud.inVehicle && (
            <>
              {/* Bottom-Left: Minimal Horn & Look Back & Steering TouchPad */}
              <div className="pointer-events-auto absolute bottom-2 left-2 sm:bottom-3 sm:left-3 flex flex-col items-start gap-1.5 z-10">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onContextMenu={(e) => e.preventDefault()}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      engineRef.current?.triggerSoundBomb();
                    }}
                    title="হর্ন (Space / H)"
                    className="h-[28px] px-2 rounded-lg border border-white/15 bg-[#0b0e14]/42 opacity-75 active:opacity-100 active:translate-y-[1px] text-[#e2e6ef] font-medium text-[0.68rem] flex items-center gap-1 cursor-pointer touch-none"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="w-3.5 h-3.5 text-[#e2c275]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.85}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                    </svg>
                    <span>হর্ন</span>
                  </button>

                  <button
                    type="button"
                    onContextMenu={(e) => e.preventDefault()}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      engineRef.current?.toggleHeadlights();
                    }}
                    title="হেডলাইট অন / অফ (L)"
                    className={`h-[28px] px-2 rounded-lg border active:translate-y-[1px] font-medium text-[0.68rem] flex items-center gap-1 cursor-pointer touch-none transition-colors ${
                      hud.headlightsOn
                        ? 'border-[#e2c275] bg-[#2c2512]/90 text-[#fef08a] opacity-100'
                        : 'border-white/15 bg-[#0b0e14]/42 text-[#e2e6ef] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className={`w-3.5 h-3.5 ${hud.headlightsOn ? 'text-[#fef08a]' : 'text-slate-300'}`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.85}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M9 6a6 6 0 0 0 0 12h2.5V6H9Z" />
                      <path d="M14.5 8.5 20 7" />
                      <path d="M14.5 12H21" />
                      <path d="M14.5 15.5 20 17" />
                    </svg>
                    <span>লাইট</span>
                  </button>

                  <button
                    type="button"
                    onContextMenu={(e) => e.preventDefault()}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      engineRef.current?.setLookBack(true);
                    }}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      engineRef.current?.setLookBack(false);
                    }}
                    onPointerCancel={() => engineRef.current?.setLookBack(false)}
                    onPointerLeave={() => engineRef.current?.setLookBack(false)}
                    title="পেছনে দেখুন (B চেপে রাখুন)"
                    className="h-[28px] px-2 rounded-lg border border-white/15 bg-[#0b0e14]/42 opacity-75 active:opacity-100 active:translate-y-[1px] text-[#e2e6ef] font-medium text-[0.68rem] flex items-center gap-1 cursor-pointer touch-none"
                  >
                    <span>পেছনে</span>
                  </button>

                  {hud.camAdjusted && (
                    <button
                      type="button"
                      onContextMenu={(e) => e.preventDefault()}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        engineRef.current?.resetCameraView();
                      }}
                      title="ক্যামেরা সোজা করুন (R / ডাবল ট্যাপ)"
                      className="h-[28px] px-2 rounded-lg border border-[#e2c275]/65 bg-[#252a36]/75 opacity-90 active:opacity-100 active:translate-y-[1px] text-[#faf5e6] font-medium text-[0.68rem] flex items-center gap-1 cursor-pointer touch-none"
                    >
                      <span>সিধা</span>
                    </button>
                  )}
                </div>

                <SteeringTouchPad onSteerChange={handleSteerChange} />
              </div>

              {/* Bottom-Right: Translucent Speed Readout & Brake/Accelerate Pedals */}
              <div className="pointer-events-auto absolute bottom-2 right-2 sm:bottom-3 sm:right-3 z-10">
                <RacingPedals
                  onAnalogChange={handleAnalogControl}
                  speedKmh={hud.speedKmh}
                  isReverse={hud.isReverse}
                />
              </div>
            </>
          )}

          {hud.mode === 'PLAYING' && !hud.inVehicle && (
            <>
              {/* Left Half: Button-free full-height Ark-Mobile virtual drag-to-walk/sprint zone */}
              <OnFootMoveZone onMoveChange={handleAnalogControl} />

              {/* Bottom-Right: Compact contextual actions (Board nearest vehicle & quick camera glance) */}
              <div className="pointer-events-auto absolute bottom-3 right-3 flex items-center gap-1.5 z-20">
                <button
                  type="button"
                  onContextMenu={(e) => e.preventDefault()}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    engineRef.current?.setLookBack(true);
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    engineRef.current?.setLookBack(false);
                  }}
                  onPointerCancel={() => engineRef.current?.setLookBack(false)}
                  onPointerLeave={() => engineRef.current?.setLookBack(false)}
                  title="পেছনে দেখুন (B চেপে রাখুন)"
                  className="h-[32px] px-2.5 rounded-lg border border-white/15 bg-[#0b0e14]/45 opacity-80 active:opacity-100 active:translate-y-[1px] text-[#e2e6ef] font-medium text-[0.72rem] flex items-center gap-1 cursor-pointer touch-none"
                >
                  <span>পেছনে</span>
                </button>

                {hud.camAdjusted && (
                  <button
                    type="button"
                    onContextMenu={(e) => e.preventDefault()}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      engineRef.current?.resetCameraView();
                    }}
                    title="ক্যামেরা সোজা করুন (R / ডাবল ট্যাপ)"
                    className="h-[32px] px-2.5 rounded-lg border border-[#e2c275]/65 bg-[#252a36]/75 opacity-90 active:opacity-100 active:translate-y-[1px] text-[#faf5e6] font-medium text-[0.72rem] flex items-center gap-1 cursor-pointer touch-none"
                  >
                    <span>সিধা</span>
                  </button>
                )}

                {hud.nearbyVehicleName && (
                  <button
                    type="button"
                    onContextMenu={(e) => e.preventDefault()}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      engineRef.current?.toggleEnterExitVehicle();
                    }}
                    title="গাড়িতে উঠুন (F)"
                    className="h-[32px] px-3 rounded-lg border border-[#e2c275]/80 bg-[#252a36]/85 text-[#faf5e6] font-semibold text-[0.75rem] flex items-center gap-1 cursor-pointer touch-none"
                  >
                    <span>উঠুন</span>
                  </button>
                )}
              </div>
            </>
          )}

          {toasts.map((toast) => (
            <div key={toast.id} className="callout-toast" style={{ color: toast.color }}>
              {toast.text}
            </div>
          ))}
        </div>

        {/* ENGINE START FAILURE FALLBACK (e.g. WebGL unavailable) */}
        {engineError && (
          <div className="absolute inset-0 bg-[#0a0c16]/95 flex items-center justify-center p-4 z-30">
            <div className="bg-[#181e34] border-2 border-[#ff2a4b] rounded-2xl p-5 text-center max-w-sm">
              <p className="text-lg font-bold text-[#ff9eb0] mb-1">😢 গেম চালু করা গেল না</p>
              <p className="text-sm text-slate-300">
                আপনার ব্রাউজারে WebGL সাপোর্ট পাওয়া যায়নি। হার্ডওয়্যার অ্যাকসেলারেশন চালু করে পেজ রিলোড করুন।
              </p>
              <p className="text-xs text-slate-500 mt-2 break-all">{engineError}</p>
            </div>
          </div>
        )}

        {/* WEBGL CONTEXT LOST FALLBACK */}
        {contextLost && (
          <div className="absolute inset-0 bg-[#0a0c16]/95 flex items-center justify-center p-4 z-30">
            <div className="bg-[#181e34] border-2 border-[#ffd000] rounded-2xl p-5 text-center max-w-sm">
              <p className="text-lg font-bold text-[#ffd000] mb-1">গ্রাফিক্স রেন্ডারার পুনঃসংযোগ হচ্ছে...</p>
              <p className="text-sm text-slate-300">অনুগ্রহ করে কয়েক মুহূর্ত অপেক্ষা করুন অথবা পেজ রিলোড করুন।</p>
            </div>
          </div>
        )}

        {/* START MENU (landscape & portrait safe) */}
        {hud.mode === 'MENU' && (
          <div className="absolute inset-0 bg-[#0a0c16]/88 flex items-center [@media(max-height:520px)]:items-start justify-center p-2.5 sm:p-3.5 z-20 overflow-y-auto">
            <div className="my-auto w-full max-w-[490px] [@media(max-height:480px)]:max-w-[580px] bg-gradient-to-br from-[#21193d] to-[#131a2e] border-2 border-[#e2c275] rounded-[18px] p-3.5 sm:p-4.5 [@media(max-height:480px)]:p-3 text-center shadow-[0_16px_40px_rgba(0,0,0,0.65)]">
              <div className="art-ribbon mb-2 [@media(max-height:480px)]:hidden" />
              <h1 className="text-[1.65rem] sm:text-[1.95rem] [@media(max-height:480px)]:text-[1.35rem] font-bold text-[#ffd000] leading-tight drop-shadow-[0_3px_0_#b8144d]">
                বাপের রাস্তা: যশোর 🛺⚡
              </h1>
              <p className="text-[0.85rem] sm:text-[0.95rem] [@media(max-height:480px)]:text-[0.78rem] text-[#6effbe] mt-0.5 mb-2.5 [@media(max-height:480px)]:mb-2 font-semibold">
                যশোর-চুড়ামনকাটি রোড ও যবিপ্রবি গেট — পোর্ট্রেট ও ল্যান্ডস্কেপ উভয় মোডেই খেলুন!
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 [@media(max-height:480px)]:grid-cols-2 gap-1.5 sm:gap-2 text-left mb-3 [@media(max-height:480px)]:mb-2 text-[0.74rem] sm:text-[0.8rem]">
                <div className="bg-white/[0.07] border border-white/15 rounded-[10px] px-2.5 py-1.5 leading-snug">
                  <strong className="text-[#ffd000] block mb-0.5">🏎️ টাচপ্যাড ও কীবোর্ড কন্ট্রোল</strong>
                  বাম পাশে টাচ-এন্ড-হোল্ড স্টিয়ারিং প্যাড (চাপ দিয়ে ধরলে ধীরে পূর্ণ টার্ন), আর ডান পাশে গ্যাস-ব্রেক ও টান প্যাডেল! কীবোর্ডে WASD / Arrow দিয়েও চালাতে পারবেন।
                </div>
                <div className="bg-white/[0.07] border border-white/15 rounded-[10px] px-2.5 py-1.5 leading-snug">
                  <strong className="text-[#ffd000] block mb-0.5">🚘 GTA মোড: যেকোনো যান চালান!</strong>
                  F / E বা &quot;নামুন&quot; চেপে নামুন — বাইক, সিএনজি, কার, লোকাল বাস বা যবিপ্রবি বাসে উঠে যেকোনো সিটে বসুন!
                </div>
                <div className="bg-white/[0.07] border border-white/15 rounded-[10px] px-2.5 py-1.5 leading-snug">
                  <strong className="text-[#ffd000] block mb-0.5">🚌 স্মার্ট ট্রাফিক ও রিয়েল ড্রাইভিং</strong>
                  বাস ও গাড়ির আসল ওজন ও জড়তা অনুভব করুন! জ্যামে ফাঁক গলে ট্রাফিক চলবে, আর ধাক্কা দিলে বাস্তবের মতোই ক্ষতি হবে!
                </div>
                <div className="bg-white/[0.07] border border-white/15 rounded-[10px] px-2.5 py-1.5 leading-snug">
                  <strong className="text-[#ffd000] block mb-0.5">🌅 সকাল-দুপুর-সন্ধ্যা-রাত ও ⚡ চার্জ</strong>
                  সময় অনুযায়ী (T) আকাশ বদলাবে; রাতে লাইট বাটন বা (L) চেপে হেডলাইট অন করুন! হলুদ দাগে চার্জ, গোলাপি দাগে ধাওয়া থামান।
                </div>
              </div>

              <button
                type="button"
                onClick={() => engineRef.current?.startGame()}
                className="w-full py-2.5 sm:py-3 px-4 rounded-[12px] border-2 border-[#fff3b0] bg-gradient-to-b from-[#ffe047] to-[#ff9900] text-[#161426] text-[1.05rem] sm:text-[1.15rem] font-bold cursor-pointer shadow-[0_4px_0_#a85400] active:translate-y-[2px] transition-transform"
              >
                দেশি টেসলা স্টার্ট করুন! 🚀
              </button>
            </div>
          </div>
        )}

        {/* PAUSE OVERLAY */}
        {hud.mode === 'PAUSED' && (
          <div className="absolute inset-0 bg-[#0a0c16]/88 flex items-center justify-center p-3 z-20 overflow-y-auto">
            <div className="my-auto w-full max-w-[330px] bg-gradient-to-br from-[#21193d] to-[#131a2e] border-2 border-[#e2c275] rounded-[18px] p-4 text-center shadow-[0_16px_40px_rgba(0,0,0,0.65)]">
              <div className="art-ribbon mb-2.5" />
              <h2 className="text-[1.85rem] font-bold text-[#ffd000] leading-tight drop-shadow-[0_3px_0_#b8144d]">
                চা-বিরতি ☕
              </h2>
              <p className="text-[0.95rem] text-[#6effbe] mt-1 mb-4 font-semibold">
                একটু জিরিয়ে নিন, পাবলিক এখনও রাস্তায়!
              </p>
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="w-full py-3 px-4 rounded-[14px] border-2 border-[#fff3b0] bg-gradient-to-b from-[#ffe047] to-[#ff9900] text-[#161426] text-[1.12rem] font-bold cursor-pointer shadow-[0_5px_0_#a85400] active:translate-y-[3px] active:shadow-[0_2px_0_#a85400] transition-transform"
              >
                আবার চালান 🛺
              </button>
            </div>
          </div>
        )}

        {/* DAINIK JANJOT NEWSPAPER GAME OVER */}
        {hud.mode === 'GAMEOVER' && (
          <div className="absolute inset-0 bg-[#0a0c16]/90 flex items-center justify-center p-3.5 z-20 overflow-y-auto">
            <div className="w-full max-w-[450px] bg-[#f4ebd8] text-[#1a1714] border-4 border-double border-[#2a241e] rounded-[6px] px-4 py-3.5 shadow-[0_18px_45px_rgba(0,0,0,0.75)] font-newspaper text-center">
              <div className="border-b-[3px] border-double border-[#1a1714] pb-1.5 mb-2">
                <div className="text-[1.85rem] font-black tracking-wide text-[#111] leading-tight">
                  দৈনিক যানজট
                </div>
                <div className="flex justify-between text-[0.72rem] font-sans text-[#4a4035] mt-1 border-t border-[#8a7f70] pt-0.5">
                  <span>যশোর সংস্করণ</span>
                  <span>যবিপ্রবি গেট স্পেশাল</span>
                  <span>মূল্য: ৫ টাকা</span>
                </div>
              </div>

              <div className="text-[1.18rem] font-black leading-snug text-[#1a1714] mb-2.5">
                {gameOverHeadline}
              </div>

              <div className="grid grid-cols-2 gap-2 mb-2.5 font-sans">
                <div className="bg-[#1a1714]/[0.07] border border-[#5c5246] rounded-[6px] p-1.5">
                  <small className="block text-[0.72rem] text-[#5c5246]">মোট জাতীয় ক্ষতি</small>
                  <strong className="text-[1.15rem] text-[#b91c1c] tabular-nums">
                    ৳ {hud.loss.toLocaleString('en-IN')}
                  </strong>
                </div>
                <div className="bg-[#1a1714]/[0.07] border border-[#5c5246] rounded-[6px] p-1.5">
                  <small className="block text-[0.72rem] text-[#5c5246]">সর্বোচ্চ রেকর্ড</small>
                  <strong className="text-[1.15rem] text-[#b91c1c] tabular-nums">
                    ৳ {hud.bestLoss.toLocaleString('en-IN')}
                  </strong>
                </div>
              </div>

              <div className="text-[0.84rem] font-sans bg-[#e6dac2] border-l-4 border-[#b91c1c] px-2.5 py-1.5 mb-3 text-left font-semibold">
                এই টাকায় কেনা যেত: পদ্মা সেতুর {padmaMm} মি.মি. অথবা {kacchiPlates} প্লেট কাচ্চি বিরিয়ানি!
              </div>

              <button
                type="button"
                onClick={() => engineRef.current?.startGame()}
                className="w-full py-2.5 px-4 rounded-[12px] border-2 border-[#fff3b0] bg-gradient-to-b from-[#ffe047] to-[#ff9900] text-[#161426] font-sans text-[1.1rem] font-bold cursor-pointer shadow-[0_4px_0_#a85400] active:translate-y-[2px] active:shadow-[0_1px_0_#a85400] transition-transform"
              >
                আবার রাস্তায় নামুন 🛺⚡
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

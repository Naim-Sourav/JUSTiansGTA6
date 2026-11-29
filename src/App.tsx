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
  weather: 'clear',
  weatherLabel: 'পরিষ্কার',
  visibilityPct: 100,
  seatOffset: { x: 0, y: 0, z: 0 },
  seats: [],
  activeSeatIndex: 0,
  autoDriverEnabled: false,
  doorOpen: false,
  hasDoor: false,
  gear: 0,
  rpm: 0,
};

const CAM_LABELS = ['🎥 মাঝে', '🎥 দূরে', '🚘 ককপিট'] as const;

interface SteeringTouchPadProps {
  onSteerChange: (steer: number) => void;
}

function SteeringTouchPad({ onSteerChange }: SteeringTouchPadProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointersRef = useRef<Map<number, number>>(new Map());
  const [steerVal, setSteerVal] = useState(0);

  const syncSteer = useCallback(() => {
    let sum = 0;
    let count = 0;
    pointersRef.current.forEach((v) => {
      sum += v;
      count++;
    });
    const next = count > 0 ? Math.max(-1, Math.min(1, sum)) : 0;
    setSteerVal(next);
    onSteerChange(next);
  }, [onSteerChange]);

  const computeSteerFromX = useCallback((clientX: number): number => {
    const el = padRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    const rel = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    if (rel <= 0.41) return 1;
    if (rel >= 0.59) return -1;
    if (rel < 0.48) return (0.48 - rel) / 0.07;
    if (rel > 0.52) return -(rel - 0.52) / 0.07;
    return 0;
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!pointersRef.current.has(e.pointerId)) return;
      pointersRef.current.set(e.pointerId, computeSteerFromX(e.clientX));
      syncSteer();
    };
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

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('blur', onBlur);
      pointersRef.current.clear();
    };
  }, [computeSteerFromX, syncSteer]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    pointersRef.current.set(e.pointerId, computeSteerFromX(e.clientX));
    syncSteer();
  };

  const leftActive = steerVal > 0.08;
  const rightActive = steerVal < -0.08;
  const indicatorPct = 50 - steerVal * 38;

  return (
    <div
      ref={padRef}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={handlePointerDown}
      aria-label="স্টিয়ারিং টাচপ্যাড"
      className="w-[170px] sm:w-[208px] bg-[#0e1118]/86 border border-white/15 rounded-2xl p-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.55)] touch-none cursor-pointer"
    >
      {/* Subtle machined steering alignment bar */}
      <div className="relative h-1 bg-white/10 rounded-full mb-1.5 overflow-hidden pointer-events-none">
        <div
          className="absolute top-0 bottom-0 w-7 -ml-3.5 rounded-full transition-[left,background-color] duration-75"
          style={{
            left: `${indicatorPct}%`,
            backgroundColor: steerVal !== 0 ? '#e2c275' : 'rgba(255,255,255,0.28)',
          }}
        />
      </div>

      <div className="grid grid-cols-2 gap-2 h-[74px] sm:h-[84px] pointer-events-none">
        <div
          className={`rounded-xl border flex flex-col items-center justify-center transition-[transform,background-color,border-color] duration-75 ${
            leftActive
              ? 'bg-[#252a36]/95 border-[#e2c275]/85 text-[#fafaf9] translate-y-[2px]'
              : 'bg-[#161922]/92 border-white/12 text-[#cfd5e2]'
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            className="w-6 h-6 sm:w-7 sm:h-7"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
          <span className="text-[0.68rem] sm:text-[0.74rem] font-medium tracking-wide mt-0.5 opacity-90">
            বামে
          </span>
        </div>

        <div
          className={`rounded-xl border flex flex-col items-center justify-center transition-[transform,background-color,border-color] duration-75 ${
            rightActive
              ? 'bg-[#252a36]/95 border-[#e2c275]/85 text-[#fafaf9] translate-y-[2px]'
              : 'bg-[#161922]/92 border-white/12 text-[#cfd5e2]'
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            className="w-6 h-6 sm:w-7 sm:h-7"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
          <span className="text-[0.68rem] sm:text-[0.74rem] font-medium tracking-wide mt-0.5 opacity-90">
            ডানে
          </span>
        </div>
      </div>
    </div>
  );
}

interface RacingPedalsProps {
  onAnalogChange: (patch: Partial<AnalogControls>) => void;
  speedKmh: number;
  isReverse: boolean;
  gear: number;
  rpm: number;
}

function RacingPedals({ onAnalogChange, speedKmh, isReverse, gear, rpm }: RacingPedalsProps) {
  const gasRef = useRef<HTMLDivElement | null>(null);
  const gasPointersRef = useRef<Map<number, boolean>>(new Map()); // pointerId -> inTopBoostZone
  const brakePointersRef = useRef<Set<number>>(new Set());
  const boostBtnPointersRef = useRef<Set<number>>(new Set());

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
    return relY <= 0.25;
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
    syncPedals();
  };

  const gearText = isReverse || gear === -1 ? 'R' : gear <= 0 ? 'N' : String(gear);
  const rpmPct = Math.round(Math.max(0, Math.min(1, rpm)) * 100);

  return (
    <div className="flex flex-col items-end gap-2 touch-none">
      {/* Classic Automotive Instrument Cluster: Auto Gear + Speed + RPM Bar */}
      <div className="bg-[#0e1118]/88 border border-white/15 rounded-xl px-3 py-1.5 shadow-[0_8px_22px_rgba(0,0,0,0.5)] pointer-events-none min-w-[144px]">
        <div className="flex items-baseline justify-between gap-3">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[0.58rem] font-semibold tracking-wider text-slate-400">AUTO</span>
            <span
              className={`text-[1.05rem] font-bold tabular-nums leading-none ${
                gearText === 'R'
                  ? 'text-[#d97777]'
                  : gearText === 'N'
                    ? 'text-slate-300'
                    : 'text-[#e2c275]'
              }`}
            >
              {gearText}
            </span>
          </div>
          <div className="text-[1.02rem] font-bold text-[#f3f4f6] tabular-nums leading-none">
            {speedKmh}{' '}
            <span className="text-[0.66rem] font-medium text-slate-400">km/h</span>
          </div>
        </div>
        <div className="mt-1.5 h-[3px] w-full bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-[width,background-color] duration-75"
            style={{
              width: `${rpmPct}%`,
              backgroundColor: rpm > 0.84 ? '#d9a441' : '#cbd5e1',
            }}
          />
        </div>
      </div>

      {/* Classic Brushed-Metal Pedal Cluster */}
      <div className="flex items-end gap-2.5">
        <div className="flex flex-col items-center gap-2">
          {/* Turbo / Overdrive Boost Button */}
          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={handleBoostBtnDown}
            aria-label="ওভারড্রাইভ টান"
            className={`w-[74px] sm:w-[84px] h-[38px] rounded-xl border text-[0.75rem] font-semibold tracking-wide flex items-center justify-center gap-1.5 cursor-pointer touch-none transition-[transform,background-color,border-color] duration-75 ${
              boostActive
                ? 'bg-[#2c261a]/95 border-[#e2c275] text-[#f3d999] translate-y-[2px]'
                : 'bg-[#141720]/88 border-white/15 text-[#cbd5e1]'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="17 11 12 6 7 11" />
              <polyline points="17 18 12 13 7 18" />
            </svg>
            <span>টান</span>
          </button>

          {/* Brake / Reverse Pedal */}
          <div
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={handleBrakeDown}
            aria-label="ব্রেক ও রিভার্স প্যাডেল"
            className={`w-[74px] sm:w-[84px] h-[82px] sm:h-[92px] rounded-2xl border flex flex-col items-center justify-between py-2.5 px-2 cursor-pointer touch-none shadow-[0_10px_24px_rgba(0,0,0,0.55)] transition-[transform,background-color,border-color] duration-75 ${
              brakePressed
                ? 'bg-[#26191b]/95 border-[#c76d6d]/90 text-[#f8e3e3] translate-y-[2px]'
                : 'bg-gradient-to-b from-[#1a1e28]/92 to-[#10131a]/95 border-white/18 text-[#d4d8e2]'
            }`}
          >
            {/* Machined Horizontal Pedal Treads */}
            <div className="w-full flex flex-col gap-1.5 px-1.5 pointer-events-none opacity-45">
              <div className="h-[3px] rounded-full bg-white/35" />
              <div className="h-[3px] rounded-full bg-white/30" />
              <div className="h-[3px] rounded-full bg-white/25" />
            </div>
            <div className="text-center pointer-events-none">
              <div className="text-[0.8rem] sm:text-[0.86rem] font-semibold tracking-wide leading-tight">
                ব্রেক
              </div>
              <div className="text-[0.6rem] font-medium tracking-widest text-slate-400 mt-0.5">
                BRAKE · R
              </div>
            </div>
          </div>
        </div>

        {/* Classic Tall Accelerator Pedal */}
        <div
          ref={gasRef}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={handleGasDown}
          aria-label="অ্যাক্সিলারেটর গ্যাস প্যাডেল"
          className={`w-[84px] sm:w-[98px] h-[128px] sm:h-[144px] rounded-2xl border flex flex-col items-center justify-between py-2.5 px-2 cursor-pointer touch-none shadow-[0_12px_28px_rgba(0,0,0,0.6)] transition-[transform,background-color,border-color] duration-75 ${
            boostActive && gasPressed
              ? 'bg-gradient-to-b from-[#2b2518]/95 to-[#171920]/95 border-[#e2c275] text-[#faf5e6] translate-y-[2px]'
              : gasPressed
                ? 'bg-gradient-to-b from-[#252a36]/95 to-[#161922]/95 border-[#e2c275]/80 text-[#f8fafc] translate-y-[2px]'
                : 'bg-gradient-to-b from-[#1e222d]/92 to-[#11141c]/95 border-white/20 text-[#e2e6ef]'
          }`}
        >
          {/* Subtle top overdrive indicator strip */}
          <div className="w-full flex items-center justify-center pb-1 border-b border-white/10 pointer-events-none">
            <span
              className={`text-[0.58rem] font-semibold tracking-wider ${
                boostActive ? 'text-[#e2c275]' : 'text-slate-400'
              }`}
            >
              OVERDRIVE
            </span>
          </div>

          {/* Machined Vertical Sport Pedal Grooves */}
          <div className="flex gap-2 h-11 items-center pointer-events-none opacity-45">
            <div className="w-[3px] h-full rounded-full bg-white/30" />
            <div className="w-[3px] h-full rounded-full bg-white/40" />
            <div className="w-[3px] h-full rounded-full bg-white/30" />
          </div>

          <div className="text-center pointer-events-none">
            <div className="text-[0.9rem] sm:text-[0.98rem] font-semibold tracking-wide leading-tight">
              গ্যাস
            </div>
            <div className="text-[0.58rem] font-medium tracking-widest text-slate-400 mt-0.5">
              ACCEL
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
    hud.timePhase === 'night'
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

  return (
    <div className="w-full h-[100dvh] max-w-[1100px] mx-auto flex flex-col p-1.5 gap-1.5 bg-[#0d101b] text-white overflow-hidden">
      {/* TOP HUD BAR */}
      <header className="bg-gradient-to-br from-[#1b2038] to-[#121628] border-2 border-[#ffd000] rounded-[14px] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 shadow-[0_6px_18px_rgba(0,0,0,0.45)] z-10">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="bg-[#ff2a4b]/15 border border-[#ff2a4b] px-2.5 py-0.5 rounded-[10px] flex items-baseline gap-1.5">
            <span className="text-[0.78rem] text-[#ff9eb0] font-semibold whitespace-nowrap">জাতীয় ক্ষতি</span>
            <span className="text-[1.12rem] font-bold text-[#ffd000] tabular-nums whitespace-nowrap">
              ৳ {hud.loss.toLocaleString('en-IN')}
            </span>
          </div>

          {hud.combo > 1 && (
            <span className="bg-gradient-to-r from-[#ff2a4b] to-[#ff8800] text-white font-bold text-[0.8rem] px-2.5 py-0.5 rounded-full tabular-nums whitespace-nowrap">
              ×{hud.combo} কম্বো!
            </span>
          )}

          {hud.wrongWay && (
            <span className="bg-[#ff2a4b] text-white font-bold text-[0.78rem] px-2.5 py-0.5 rounded-full wrong-way-blink whitespace-nowrap">
              ⚠️ উল্টো দিক (1.5x)
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 flex-1 justify-end flex-wrap">
          <div className="flex items-center gap-1.5 text-[0.78rem] font-semibold" title="দেশি টেসলার ব্যাটারি">
            <span>🔋</span>
            <div className="w-[64px] sm:w-[82px] h-[11px] bg-black/55 border border-white/25 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-[width] duration-100 ease-linear"
                style={{
                  width: `${hud.battery}%`,
                  background: 'linear-gradient(90deg, #ff2a4b, #ffd000, #00e676)',
                }}
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[0.78rem] font-semibold" title="পাবলিকের ধাওয়া">
            <span>🏃</span>
            <div className="w-[64px] sm:w-[82px] h-[11px] bg-black/55 border border-white/25 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-[width] duration-100 ease-linear"
                style={{
                  width: `${hud.crowdChase}%`,
                  background: 'linear-gradient(90deg, #ff8800, #ff2a4b)',
                }}
              />
            </div>
          </div>

          <div className="flex gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => engineRef.current?.cycleTimeWeather()}
              title="দিন-রাত ও আবহাওয়া পাল্টান (T)"
              className="bg-gradient-to-b from-[#232b47] to-[#171c30] border border-white/25 text-white px-2 py-1 rounded-[9px] text-[0.76rem] font-semibold transition-transform active:scale-95 whitespace-nowrap cursor-pointer tabular-nums"
            >
              {timeIcon}
              {weatherIcon} {hud.timeLabel} · {hud.visibilityPct}%
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.toggleEnterExitVehicle()}
              title="গাড়ি থেকে নামুন / উঠুন (F)"
              className={`px-2 py-1 rounded-[9px] text-[0.78rem] font-semibold border transition-transform active:scale-95 whitespace-nowrap cursor-pointer ${
                hud.inVehicle
                  ? 'bg-gradient-to-b from-[#f59e0b] to-[#b45309] border-[#fde047] text-white'
                  : 'bg-gradient-to-b from-[#22c55e] to-[#15803d] border-[#86efac] text-white'
              }`}
            >
              {vehicleBtnText}
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.cycleCameraMode()}
              title="ক্যামেরা পাল্টান (C)"
              className="bg-gradient-to-b from-[#2d3454] to-[#1c2138] border border-white/25 text-white px-2 py-1 rounded-[9px] text-[0.78rem] font-semibold transition-transform active:scale-95 whitespace-nowrap cursor-pointer"
            >
              {CAM_LABELS[hud.camMode] ?? CAM_LABELS[0]}
            </button>
            {hud.inVehicle && hud.hasDoor && (
              <button
                type="button"
                onClick={() => engineRef.current?.toggleVehicleDoor()}
                title="দরজা খুলুন / বন্ধ করুন (O)"
                className={`px-2 py-1 rounded-[9px] text-[0.78rem] font-semibold border transition-transform active:scale-95 whitespace-nowrap cursor-pointer ${
                  hud.doorOpen
                    ? 'bg-[#22c55e] border-[#bbf7d0] text-[#052e16]'
                    : 'bg-gradient-to-b from-[#2d3454] to-[#1c2138] border-white/25 text-white'
                }`}
              >
                {hud.doorOpen ? '🚪 খোলা' : '🚪 দরজা'}
              </button>
            )}
            {canOpenSeatPanel && (
              <button
                type="button"
                onClick={() => setSeatPanelOpen((v) => !v)}
                title="যেকোনো সিটে বসুন / পজিশন এডজাস্ট করুন ( [ / ] )"
                className={`px-2 py-1 rounded-[9px] text-[0.78rem] font-semibold border transition-transform active:scale-95 whitespace-nowrap cursor-pointer ${
                  seatPanelOpen
                    ? 'bg-[#ffd000] border-[#fff3b0] text-[#121628]'
                    : 'bg-gradient-to-b from-[#2d3454] to-[#1c2138] border-[#ffd000]/70 text-[#ffd000]'
                }`}
              >
                🪑 সিট{hud.seats.length > 1 && currentSeat ? ` · ${currentSeat.shortLabel}` : ''}
              </button>
            )}
            <button
              type="button"
              onClick={() => engineRef.current?.toggleSound()}
              title="সাউন্ড"
              className="bg-gradient-to-b from-[#2d3454] to-[#1c2138] border border-white/25 text-white px-2 py-1 rounded-[9px] text-[0.78rem] font-semibold transition-transform active:scale-95 cursor-pointer"
            >
              {hud.soundEnabled ? '🔊' : '🔇'}
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              title="বিরতি (P)"
              className="bg-gradient-to-b from-[#2d3454] to-[#1c2138] border border-white/25 text-white px-2 py-1 rounded-[9px] text-[0.78rem] font-semibold transition-transform active:scale-95 cursor-pointer"
            >
              ⏸
            </button>
          </div>
        </div>
      </header>

      {/* 3D GAME VIEWPORT */}
      <main className="flex-1 min-h-0 relative rounded-2xl overflow-hidden border-[3px] border-[#ff2e93] shadow-[0_0_0_2px_#ffd000,0_12px_30px_rgba(0,0,0,0.6)] bg-[#1a2035] touch-none">
        <div ref={canvasMountRef} className="w-full h-full" />

        {/* FLOATING OVERLAY LAYER */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {hud.guidanceText && hud.mode === 'PLAYING' && (
            <div className="absolute top-2.5 left-1/2 -translate-x-1/2 bg-[#0f1220]/90 border border-[#ffd000] text-white px-3 py-1 rounded-full text-[0.82rem] font-bold whitespace-nowrap shadow-[0_4px_14px_rgba(0,0,0,0.45)] max-w-[94%] truncate">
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

          {/* ON-SCREEN CLASSIC RACING TOUCHPAD CONTROLS */}
          {hud.mode === 'PLAYING' && (
            <>
              {/* Bottom-Left: Classic Quick Actions (Horn + Enter/Exit) & Steering TouchPad */}
              <div className="pointer-events-auto absolute bottom-2.5 left-2.5 sm:bottom-3.5 sm:left-3.5 flex flex-col items-start gap-2 z-10">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onContextMenu={(e) => e.preventDefault()}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      engineRef.current?.triggerSoundBomb();
                    }}
                    title="হর্ন (Space / H)"
                    className="h-[38px] px-3 rounded-xl border border-white/15 bg-[#12151d]/88 hover:bg-[#1b202c] active:translate-y-[1px] text-[#e2e6ef] font-medium text-[0.76rem] sm:text-[0.8rem] flex items-center gap-1.5 cursor-pointer touch-none shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="w-4 h-4 text-[#e2c275]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.75}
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
                      engineRef.current?.toggleEnterExitVehicle();
                    }}
                    title="গাড়িতে উঠুন / নামুন (F)"
                    className={`h-[38px] px-3 rounded-xl border active:translate-y-[1px] font-medium text-[0.76rem] sm:text-[0.8rem] flex items-center gap-1.5 cursor-pointer touch-none shadow-[0_6px_16px_rgba(0,0,0,0.45)] ${
                      !hud.inVehicle && hud.nearbyVehicleName
                        ? 'bg-[#252a36]/95 border-[#e2c275]/80 text-[#faf5e6]'
                        : 'bg-[#12151d]/88 hover:bg-[#1b202c] border-white/15 text-[#e2e6ef]'
                    }`}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="w-4 h-4 text-[#cbd5e1]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.75}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M13 4h3a2 2 0 0 1 2 2v14" />
                      <path d="M2 20h3" />
                      <path d="M13 20h9" />
                      <path d="M10 12v.01" />
                      <path d="M13 4.562v16.157a1 1 0 0 1-1.242.97L5 20V5.562a2 2 0 0 1 1.515-1.94l4-1A2 2 0 0 1 13 4.561Z" />
                    </svg>
                    <span>{hud.inVehicle ? 'নামুন' : hud.nearbyVehicleName ? 'উঠুন' : 'হাঁটা'}</span>
                  </button>
                </div>

                <SteeringTouchPad onSteerChange={handleSteerChange} />
              </div>

              {/* Bottom-Right: Classic Auto Gear Cluster & Brake/Accelerate Pedals */}
              <div className="pointer-events-auto absolute bottom-2.5 right-2.5 sm:bottom-3.5 sm:right-3.5 z-10">
                <RacingPedals
                  onAnalogChange={handleAnalogControl}
                  speedKmh={hud.speedKmh}
                  isReverse={hud.isReverse}
                  gear={hud.gear}
                  rpm={hud.rpm}
                />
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

        {/* START MENU */}
        {hud.mode === 'MENU' && (
          <div className="absolute inset-0 bg-[#0a0c16]/88 flex items-center justify-center p-3.5 z-20 overflow-y-auto">
            <div className="w-full max-w-[470px] bg-gradient-to-br from-[#21193d] to-[#131a2e] border-[3px] border-[#ffd000] rounded-[20px] p-4.5 text-center shadow-[0_16px_40px_rgba(0,0,0,0.65)]">
              <div className="art-ribbon mb-2.5" />
              <h1 className="text-[1.95rem] font-bold text-[#ffd000] leading-tight drop-shadow-[0_3px_0_#b8144d]">
                বাপের রাস্তা: যশোর 🛺⚡
              </h1>
              <p className="text-[0.95rem] text-[#6effbe] mt-1 mb-3 font-semibold">
                যশোর-চুড়ামনকাটি রোড ও যবিপ্রবি গেট — নো লাইসেন্স, নো ব্রেক!
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left mb-3.5 text-[0.8rem]">
                <div className="bg-white/[0.07] border border-white/15 rounded-[10px] px-2.5 py-1.5 leading-snug">
                  <strong className="text-[#ffd000] block mb-0.5">🏎️ টাচপ্যাড ও কীবোর্ড কন্ট্রোল</strong>
                  বাম পাশে ডানে-বামে স্টিয়ারিং টাচপ্যাড, আর ডান পাশে গ্যাস-ব্রেক ও টান প্যাডেল! কীবোর্ডে WASD / Arrow দিয়েও চালাতে পারবেন।
                </div>
                <div className="bg-white/[0.07] border border-white/15 rounded-[10px] px-2.5 py-1.5 leading-snug">
                  <strong className="text-[#ffd000] block mb-0.5">🚘 GTA মোড: যেকোনো যান চালান!</strong>
                  F / E বা &quot;🚪 নামুন&quot; চেপে নামুন — বাইক, সিএনজি, প্রাইভেট কার, লোকাল বাস বা যবিপ্রবি বাস যেকোনোটায় উঠুন!
                </div>
                <div className="bg-white/[0.07] border border-white/15 rounded-[10px] px-2.5 py-1.5 leading-snug">
                  <strong className="text-[#ffd000] block mb-0.5">🚌 লোকাল বাস ও স্মার্ট ট্রাফিক</strong>
                  গাড়িগুলো জ্যামে থামবে ও ফাঁক গলে বের হবে, আর লোকাল বাস যাত্রী তুলবে। ধাক্কা দিলে যাত্রী ও সাক্ষীরাই ধাওয়া করবে!
                </div>
                <div className="bg-white/[0.07] border border-white/15 rounded-[10px] px-2.5 py-1.5 leading-snug">
                  <strong className="text-[#ffd000] block mb-0.5">⛈️ দিন-রাত, বৃষ্টি ও ⚡ চার্জ</strong>
                  রাত ও বৃষ্টির ঝাপটায় (T) দৃশ্যমানতা কমবে ও হেডলাইট জ্বলবে! হলুদ দাগে চার্জ, গোলাপি দাগে ধাওয়া থামান।
                </div>
              </div>

              <button
                type="button"
                onClick={() => engineRef.current?.startGame()}
                className="w-full py-3 px-4 rounded-[14px] border-2 border-[#fff3b0] bg-gradient-to-b from-[#ffe047] to-[#ff9900] text-[#161426] text-[1.15rem] font-bold cursor-pointer shadow-[0_5px_0_#a85400,0_10px_20px_rgba(255,153,0,0.35)] active:translate-y-[3px] active:shadow-[0_2px_0_#a85400] transition-transform"
              >
                দেশি টেসলা স্টার্ট করুন! 🚀
              </button>
            </div>
          </div>
        )}

        {/* PAUSE OVERLAY */}
        {hud.mode === 'PAUSED' && (
          <div className="absolute inset-0 bg-[#0a0c16]/88 flex items-center justify-center p-3.5 z-20">
            <div className="w-full max-w-[340px] bg-gradient-to-br from-[#21193d] to-[#131a2e] border-[3px] border-[#ffd000] rounded-[20px] p-4.5 text-center shadow-[0_16px_40px_rgba(0,0,0,0.65)]">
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

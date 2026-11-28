import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createBaperRastaEngine, type BaperRastaEngine } from './game/engine';
import type { HudSnapshot, KeyControlName, SeatOffset, ToastMessage } from './game/types';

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
};

const CAM_LABELS = ['🎥 মাঝে', '🎥 দূরে', '🚘 ককপিট'] as const;

interface HoldButtonProps {
  controlKey: KeyControlName;
  onHoldChange: (key: KeyControlName, pressed: boolean) => void;
  className: string;
  children: React.ReactNode;
}

function HoldButton({ controlKey, onHoldChange, className, children }: HoldButtonProps) {
  const pointersRef = useRef<Set<number>>(new Set());
  const [pressed, setPressed] = useState(false);

  const syncPressed = useCallback(() => {
    const isPressed = pointersRef.current.size > 0;
    setPressed(isPressed);
    onHoldChange(controlKey, isPressed);
  }, [controlKey, onHoldChange]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    pointersRef.current.add(e.pointerId);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    syncPressed();
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    pointersRef.current.delete(e.pointerId);
    syncPressed();
  };

  return (
    <button
      type="button"
      className={`ctrl-btn-base ${pressed ? 'pressed' : ''} ${className}`}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onLostPointerCapture={handlePointerEnd}
    >
      {children}
    </button>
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
    if (hud.camMode !== 2 || !hud.inVehicle) {
      setSeatPanelOpen(false);
    }
  }, [hud.camMode, hud.inVehicle]);

  const handleHoldControl = useCallback((key: KeyControlName, pressed: boolean) => {
    engineRef.current?.setKeyControl(key, pressed);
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

  const isCockpitActive = hud.camMode === 2 && hud.inVehicle;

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
            {isCockpitActive && (
              <button
                type="button"
                onClick={() => setSeatPanelOpen((v) => !v)}
                title="ড্রাইভার সিট এডজাস্ট করুন"
                className={`px-2 py-1 rounded-[9px] text-[0.78rem] font-semibold border transition-transform active:scale-95 whitespace-nowrap cursor-pointer ${
                  seatPanelOpen
                    ? 'bg-[#ffd000] border-[#fff3b0] text-[#121628]'
                    : 'bg-gradient-to-b from-[#2d3454] to-[#1c2138] border-[#ffd000]/70 text-[#ffd000]'
                }`}
              >
                🪑 সিট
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

          {/* COCKPIT SEAT ADJUSTMENT POPOVER */}
          {isCockpitActive && seatPanelOpen && (
            <div className="pointer-events-auto absolute top-2.5 right-2.5 w-[256px] sm:w-[280px] bg-[#121628]/95 border border-[#ffd000]/75 rounded-xl p-3 text-[0.76rem] shadow-[0_10px_28px_rgba(0,0,0,0.6)] z-10">
              <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-white/15">
                <span className="font-bold text-[#ffd000]">🪑 সিট পজিশন</span>
                <button
                  type="button"
                  onClick={() => engineRef.current?.resetSeatOffset()}
                  className="text-[0.7rem] bg-white/10 hover:bg-white/20 text-white px-2 py-0.5 rounded cursor-pointer"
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

          <div className="absolute bottom-2.5 right-2.5 bg-[#0f1220]/85 border border-white/20 rounded-[10px] px-2.5 py-1 text-[0.82rem] font-bold text-[#74d4ff] tabular-nums">
            {hud.isReverse ? `R ${hud.speedKmh}` : hud.speedKmh} km/h
          </div>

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
                  <strong className="text-[#ffd000] block mb-0.5">⬆️ চালান, 🛑 ব্রেক ও রিভার্স</strong>
                  W / ↑ চাপলে চলবে, S / ↓ চাপলে থামবে এবং চেপে রাখলে রিভার্সে চলবে! A / D দিয়ে ৩৬০° ঘুরুন।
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

      {/* BOTTOM EXTERNAL CONTROL DECK (ORIGINAL SPLIT LAYOUT) */}
      <section className="flex items-stretch justify-between gap-1.5 sm:gap-2 py-0.5 touch-none" aria-label="Controls">
        <div className="flex-[1.35] flex gap-1 sm:gap-1.5 items-stretch">
          <HoldButton
            controlKey="left"
            onHoldChange={handleHoldControl}
            className="flex-1 min-h-[54px] sm:min-h-[56px] rounded-[12px] sm:rounded-[14px] border-2 border-white/25 bg-gradient-to-b from-[#3b82f6] to-[#1d4ed8] shadow-[0_4px_0_#1e3a8a] text-white font-bold text-[0.9rem] sm:text-[1.05rem] flex flex-col items-center justify-center cursor-pointer"
          >
            <span>◀ বামে</span>
            <small className="hidden sm:block text-[0.62rem] opacity-85 font-medium">A / ←</small>
          </HoldButton>
          <HoldButton
            controlKey="right"
            onHoldChange={handleHoldControl}
            className="flex-1 min-h-[54px] sm:min-h-[56px] rounded-[12px] sm:rounded-[14px] border-2 border-white/25 bg-gradient-to-b from-[#3b82f6] to-[#1d4ed8] shadow-[0_4px_0_#1e3a8a] text-white font-bold text-[0.9rem] sm:text-[1.05rem] flex flex-col items-center justify-center cursor-pointer"
          >
            <span>ডানে ▶</span>
            <small className="hidden sm:block text-[0.62rem] opacity-85 font-medium">D / →</small>
          </HoldButton>
        </div>

        <div className="flex-[0.9] flex gap-1 sm:gap-1.5 items-stretch">
          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              e.preventDefault();
              engineRef.current?.triggerSoundBomb();
            }}
            className="ctrl-btn-base flex-1 min-h-[54px] sm:min-h-[56px] rounded-[12px] sm:rounded-[14px] border-2 border-[#ff9ec2] bg-gradient-to-b from-[#ff2e93] to-[#be125c] shadow-[0_4px_0_#7a0939] text-white font-bold text-[0.82rem] sm:text-[0.9rem] flex flex-col items-center justify-center cursor-pointer"
          >
            <span>📢</span>
            <small className="hidden sm:block text-[0.62rem] opacity-85 font-medium">হর্ন</small>
          </button>

          <button
            type="button"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              e.preventDefault();
              engineRef.current?.toggleEnterExitVehicle();
            }}
            className={`ctrl-btn-base flex-1 min-h-[54px] sm:min-h-[56px] rounded-[12px] sm:rounded-[14px] border-2 text-white font-bold text-[0.82rem] sm:text-[0.9rem] flex flex-col items-center justify-center cursor-pointer ${
              !hud.inVehicle && hud.nearbyVehicleName
                ? 'bg-gradient-to-b from-[#22c55e] to-[#15803d] border-[#86efac] shadow-[0_4px_0_#14532d]'
                : 'bg-gradient-to-b from-[#f59e0b] to-[#b45309] border-[#fde047] shadow-[0_4px_0_#78350f]'
            }`}
          >
            <span>{hud.inVehicle ? '🚪' : hud.nearbyVehicleName ? enterLabel : '🚶'}</span>
            <small className="hidden sm:block text-[0.62rem] opacity-85 font-medium">F</small>
          </button>
        </div>

        <div className="flex-[1.75] flex gap-1 sm:gap-1.5 items-stretch">
          <HoldButton
            controlKey="brake"
            onHoldChange={handleHoldControl}
            className="flex-1 min-h-[54px] sm:min-h-[56px] rounded-[12px] sm:rounded-[14px] border-2 border-[#fca5a5] bg-gradient-to-b from-[#ef4444] to-[#b91c1c] shadow-[0_4px_0_#7f1d1d] text-white font-bold text-[0.82rem] sm:text-[0.9rem] flex flex-col items-center justify-center cursor-pointer"
          >
            <span>🛑 R</span>
            <small className="hidden sm:block text-[0.62rem] opacity-85 font-medium">S / ↓</small>
          </HoldButton>
          <HoldButton
            controlKey="gas"
            onHoldChange={handleHoldControl}
            className="flex-[1.35] min-h-[54px] sm:min-h-[56px] rounded-[12px] sm:rounded-[14px] border-2 border-[#86efac] bg-gradient-to-b from-[#22c55e] to-[#15803d] shadow-[0_4px_0_#14532d] text-white font-bold text-[0.88rem] sm:text-[0.98rem] flex flex-col items-center justify-center cursor-pointer"
          >
            <span>⬆️ গ্যাস</span>
            <small className="hidden sm:block text-[0.62rem] opacity-85 font-medium">W / ↑</small>
          </HoldButton>
          <HoldButton
            controlKey="boost"
            onHoldChange={handleHoldControl}
            className="flex-[0.85] min-h-[54px] sm:min-h-[56px] rounded-[12px] sm:rounded-[14px] border-2 border-[#fef08a] bg-gradient-to-b from-[#eab308] to-[#b45309] shadow-[0_4px_0_#713f12] text-white font-bold text-[0.82rem] sm:text-[0.9rem] flex flex-col items-center justify-center cursor-pointer"
          >
            <span>⚡ টান</span>
            <small className="hidden sm:block text-[0.62rem] opacity-85 font-medium">SHIFT</small>
          </HoldButton>
        </div>
      </section>
    </div>
  );
}

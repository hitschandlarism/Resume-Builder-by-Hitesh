import React, { useEffect, useRef, useState } from 'react';
import { Upload, Sparkles, User, Image as ImageIcon } from 'lucide-react';
import type { FaceMode, PortraitSettings } from '../types/resume';
import { compressImageFile } from '../utils/storage';

interface InteractiveFaceProps {
  fullName: string;
  portrait: PortraitSettings;
  onModeChange: (mode: FaceMode) => void;
  onCustomImageUpload: (dataUrl: string) => void;
  onOpenEditor: () => void;
}

function shadeHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + amount));
  const b = Math.min(255, Math.max(0, (num & 255) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

export const InteractiveFace: React.FC<InteractiveFaceProps> = ({
  fullName,
  portrait,
  onModeChange,
  onCustomImageUpload,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Refs for direct 60fps compositor updates without triggering React re-renders
  const shellRef = useRef<HTMLDivElement | null>(null);
  const orbitArcRef = useRef<SVGGElement | null>(null);
  const photoInnerRef = useRef<HTMLDivElement | null>(null);
  const lightSweepRef = useRef<HTMLDivElement | null>(null);
  const rimGlowRef = useRef<HTMLDivElement | null>(null);
  const glassSheenRef = useRef<HTMLDivElement | null>(null);
  const angleReadoutRef = useRef<HTMLSpanElement | null>(null);

  // SVG 2.5D head-rig layer refs
  const rigHeadGroupRef = useRef<SVGGElement | null>(null);
  const rigBackHairRef = useRef<SVGGElement | null>(null);
  const rigFrontHairRef = useRef<SVGGElement | null>(null);
  const rigLeftEarRef = useRef<SVGGElement | null>(null);
  const rigRightEarRef = useRef<SVGGElement | null>(null);
  const rigNeckRef = useRef<SVGGElement | null>(null);
  const rigShouldersRef = useRef<SVGGElement | null>(null);
  const rigFaceFeaturesRef = useRef<SVGGElement | null>(null);
  const rigNoseRef = useRef<SVGGElement | null>(null);
  const rigMouthRef = useRef<SVGGElement | null>(null);
  const rigBrowsRef = useRef<SVGGElement | null>(null);
  const rigGlassesRef = useRef<SVGGElement | null>(null);
  const rigLeftPupilRef = useRef<SVGGElement | null>(null);
  const rigRightPupilRef = useRef<SVGGElement | null>(null);
  const rigBeardRef = useRef<SVGGElement | null>(null);
  const rigFaceShadeRef = useRef<SVGRadialGradientElement | null>(null);

  const [imgError, setImgError] = useState(false);
  const [isBlinking, setIsBlinking] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [winkSide, setWinkSide] = useState<'left' | 'none'>('none');
  const [uploadError, setUploadError] = useState('');

  const pointerTargetRef = useRef({ x: 0, y: 0, angle: -45, dist: 0 });
  const currentRef = useRef({ x: 0, y: 0, angle: -45, dist: 0 });
  const hoveredRef = useRef(false);

  useEffect(() => {
    hoveredRef.current = isHovered;
  }, [isHovered]);

  useEffect(() => {
    setImgError(false);
  }, [portrait.mode, portrait.presetImageUrl, portrait.customImageUrl]);

  // Subtle natural blink cadence for Interactive Rig mode
  useEffect(() => {
    if (portrait.mode !== 'rig') return;
    let timer = 0;
    const scheduleBlink = () => {
      const wait = 2600 + Math.random() * 2800;
      timer = window.setTimeout(() => {
        setIsBlinking(true);
        window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 145);
      }, wait);
    };
    scheduleBlink();
    return () => window.clearTimeout(timer);
  }, [portrait.mode]);

  // Main spring-damped pointer orbit loop
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let active = true;
    const startTime = performance.now();

    const handlePointerMove = (e: PointerEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const radius = Math.max(260, Math.min(window.innerWidth, window.innerHeight) * 0.45);

      const nx = Math.max(-1, Math.min(1, dx / radius));
      const ny = Math.max(-1, Math.min(1, dy / radius));
      const dist = Math.min(1, Math.hypot(dx, dy) / radius);
      const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;

      pointerTargetRef.current.x = nx;
      pointerTargetRef.current.y = ny;
      pointerTargetRef.current.dist = dist;
      pointerTargetRef.current.angle = angleDeg;
    };

    const handlePointerLeave = () => {
      pointerTargetRef.current.x = 0;
      pointerTargetRef.current.y = 0;
      pointerTargetRef.current.dist = 0;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);

    const shortestAngleDelta = (from: number, to: number) => {
      let delta = ((to - from + 540) % 360) - 180;
      if (delta < -180) delta += 360;
      return delta;
    };

    const tick = (now: number) => {
      if (!active) return;

      const t = (now - startTime) * 0.001;
      const ease = prefersReducedMotion ? 1 : 0.095;

      // Gentle breathing drift when cursor hasn't moved away far
      const idleScale = prefersReducedMotion ? 0 : 0.045;
      const targetX = pointerTargetRef.current.x + Math.sin(t * 0.9) * idleScale;
      const targetY = pointerTargetRef.current.y + Math.cos(t * 0.7) * idleScale;

      const cur = currentRef.current;
      cur.x += (targetX - cur.x) * ease;
      cur.y += (targetY - cur.y) * ease;
      cur.dist += (pointerTargetRef.current.dist - cur.dist) * ease;
      cur.angle += shortestAngleDelta(cur.angle, pointerTargetRef.current.angle) * (prefersReducedMotion ? 1 : 0.12);

      const x = cur.x;
      const y = cur.y;
      const deg = ((cur.angle % 360) + 360) % 360;

      // Update compass dial arc and angle readout
      if (orbitArcRef.current) {
        orbitArcRef.current.style.transform = `rotate(${deg.toFixed(2)}deg)`;
      }
      if (angleReadoutRef.current) {
        angleReadoutRef.current.textContent = `${String(Math.round(deg)).padStart(3, '0')}°`;
      }

      // 3D aperture shell tilt (shared across all modes)
      if (shellRef.current) {
        const rotY = x * 19;
        const rotX = -y * 15;
        const rotZ = x * y * 3.5;
        shellRef.current.style.transform = `perspective(1100px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`;
      }

      // Photo / 3D portrait parallax layers & dynamic studio light
      if (photoInnerRef.current) {
        const shiftX = x * 12;
        const shiftY = y * 9;
        const scale = hoveredRef.current ? 1.15 : 1.11;
        photoInnerRef.current.style.transform = `translate3d(${shiftX.toFixed(2)}px, ${shiftY.toFixed(2)}px, 0) scale(${scale}) rotateY(${(x * 7).toFixed(2)}deg) rotateX(${(-y * 5).toFixed(2)}deg)`;
      }

      if (lightSweepRef.current) {
        const lx = 50 + x * 36;
        const ly = 36 + y * 28;
        lightSweepRef.current.style.background = `radial-gradient(circle at ${lx.toFixed(1)}% ${ly.toFixed(1)}%, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.06) 38%, rgba(12,18,32,0.22) 100%)`;
      }

      if (rimGlowRef.current) {
        const rx = 50 - x * 44;
        const ry = 50 - y * 32;
        rimGlowRef.current.style.background = `radial-gradient(circle at ${rx.toFixed(1)}% ${ry.toFixed(1)}%, rgba(59,130,246,0.30) 0%, transparent 56%)`;
      }

      if (glassSheenRef.current) {
        const gx = x * 28;
        const gy = y * 20;
        glassSheenRef.current.style.transform = `translate3d(${gx.toFixed(1)}px, ${gy.toFixed(1)}px, 0) rotate(-18deg)`;
      }

      // Sculpted 2.5D animated vector head rig kinematics
      if (rigHeadGroupRef.current) {
        const headX = x * 8;
        const headY = y * 6 + Math.sin(t * 1.6) * (prefersReducedMotion ? 0 : 1.6);
        const headRot = x * 5.2;
        rigHeadGroupRef.current.style.transform = `translate3d(${headX.toFixed(2)}px, ${headY.toFixed(2)}px, 0) rotate(${headRot.toFixed(2)}deg)`;
      }

      if (rigShouldersRef.current) {
        rigShouldersRef.current.style.transform = `translate3d(${(x * 2.2).toFixed(2)}px, ${(y * 1.2 + Math.sin(t * 1.6) * (prefersReducedMotion ? 0 : 0.8)).toFixed(2)}px, 0)`;
      }

      if (rigNeckRef.current) {
        rigNeckRef.current.style.transform = `translate3d(${(x * 3.8).toFixed(2)}px, ${(y * 2).toFixed(2)}px, 0)`;
      }

      // Back hair moves slightly opposite for volumetric skull rotation
      if (rigBackHairRef.current) {
        rigBackHairRef.current.style.transform = `translate3d(${(-x * 7.5).toFixed(2)}px, ${(-y * 4.5).toFixed(2)}px, 0)`;
      }

      // Ears tuck asymmetrically as head turns left/right
      if (rigLeftEarRef.current) {
        const scaleX = Math.max(0.45, Math.min(1.18, 1 + x * 0.42));
        rigLeftEarRef.current.style.transform = `translate3d(${(-x * 9).toFixed(2)}px, ${(-y * 2.5).toFixed(2)}px, 0) scaleX(${scaleX.toFixed(2)})`;
      }
      if (rigRightEarRef.current) {
        const scaleX = Math.max(0.45, Math.min(1.18, 1 - x * 0.42));
        rigRightEarRef.current.style.transform = `translate3d(${(-x * 9).toFixed(2)}px, ${(-y * 2.5).toFixed(2)}px, 0) scaleX(${scaleX.toFixed(2)})`;
      }

      // Front hair volume sits slightly ahead of the skull
      if (rigFrontHairRef.current) {
        rigFrontHairRef.current.style.transform = `translate3d(${(x * 11.5).toFixed(2)}px, ${(y * 7.5).toFixed(2)}px, 0)`;
      }

      // Face feature plane shifts distinctly forward
      if (rigFaceFeaturesRef.current) {
        rigFaceFeaturesRef.current.style.transform = `translate3d(${(x * 14.5).toFixed(2)}px, ${(y * 10.5).toFixed(2)}px, 0)`;
      }

      // Pupils track even further toward the cursor
      if (rigLeftPupilRef.current) {
        rigLeftPupilRef.current.style.transform = `translate3d(${(x * 5.2).toFixed(2)}px, ${(y * 4.2).toFixed(2)}px, 0)`;
      }
      if (rigRightPupilRef.current) {
        rigRightPupilRef.current.style.transform = `translate3d(${(x * 5.2).toFixed(2)}px, ${(y * 4.2).toFixed(2)}px, 0)`;
      }

      // Nose bridge/tip projects farthest forward on Z axis
      if (rigNoseRef.current) {
        rigNoseRef.current.style.transform = `translate3d(${(x * 8.5).toFixed(2)}px, ${(y * 6.5).toFixed(2)}px, 0)`;
      }

      if (rigBrowsRef.current) {
        const lift = hoveredRef.current ? -4.5 : -y * 2.8;
        rigBrowsRef.current.style.transform = `translate3d(${(x * 2.8).toFixed(2)}px, ${lift.toFixed(2)}px, 0)`;
      }

      if (rigMouthRef.current) {
        rigMouthRef.current.style.transform = `translate3d(${(x * 3.5).toFixed(2)}px, ${(y * 2.5).toFixed(2)}px, 0)`;
      }

      if (rigBeardRef.current) {
        rigBeardRef.current.style.transform = `translate3d(${(x * 7.5).toFixed(2)}px, ${(y * 5.2).toFixed(2)}px, 0)`;
      }

      if (rigGlassesRef.current) {
        rigGlassesRef.current.style.transform = `translate3d(${(x * 19).toFixed(2)}px, ${(y * 13.5).toFixed(2)}px, 0)`;
      }

      if (rigFaceShadeRef.current) {
        rigFaceShadeRef.current.setAttribute('cx', `${(44 + x * 24).toFixed(1)}%`);
        rigFaceShadeRef.current.setAttribute('cy', `${(34 + y * 20).toFixed(1)}%`);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
    };
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    try {
      const dataUrl = await compressImageFile(file, 720, 0.86);
      onCustomImageUpload(dataUrl);
      onModeChange('custom');
    } catch {
      setUploadError('Please choose a valid JPG, PNG, or WebP image.');
    } finally {
      e.target.value = '';
    }
  };

  const triggerClickReaction = () => {
    if (portrait.mode !== 'rig') return;
    setWinkSide('left');
    window.setTimeout(() => setWinkSide('none'), 340);
  };

  const activePhotoUrl =
    portrait.mode === 'custom' ? portrait.customImageUrl : portrait.presetImageUrl;

  const { skinTone, hairColor, shirtColor, glasses, beard, hairStyle } = portrait.rig;
  const skinShadow = shadeHex(skinTone, -26);
  const skinHighlight = shadeHex(skinTone, 28);
  const hairHighlight = shadeHex(hairColor, 26);
  const shirtDark = shadeHex(shirtColor, -28);

  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="flex flex-col items-center">
      {/* Main Orbital Stage */}
      <div
        ref={containerRef}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={triggerClickReaction}
        className="relative flex items-center justify-center w-[300px] h-[300px] sm:w-[376px] sm:h-[376px] select-none cursor-pointer"
        aria-label={`Interactive portrait of ${fullName} that turns to follow your cursor`}
      >
        {/* Outer Precision Orbital Compass Dial */}
        <svg
          viewBox="0 0 400 400"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          {/* Outer hairline circle */}
          <circle
            cx="200"
            cy="200"
            r="192"
            fill="none"
            stroke="var(--hairline)"
            strokeWidth="1"
          />
          {/* Inner hairline ring */}
          <circle
            cx="200"
            cy="200"
            r="172"
            fill="none"
            stroke="var(--hairline)"
            strokeWidth="1"
            strokeDasharray="2 6"
          />

          {/* 36 architectural degree ticks */}
          {Array.from({ length: 36 }).map((_, i) => {
            const deg = i * 10;
            const isMajor = i % 9 === 0;
            const isMid = i % 3 === 0;
            const len = isMajor ? 11 : isMid ? 7 : 4;
            const rad = ((deg - 90) * Math.PI) / 180;
            const r1 = 192;
            const r2 = r1 - len;
            const x1 = 200 + Math.cos(rad) * r1;
            const y1 = 200 + Math.sin(rad) * r1;
            const x2 = 200 + Math.cos(rad) * r2;
            const y2 = 200 + Math.sin(rad) * r2;
            return (
              <line
                key={deg}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isMajor ? 'var(--ink)' : 'var(--hairline)'}
                strokeWidth={isMajor ? 1.5 : 1}
                opacity={isMajor ? 0.55 : 0.85}
              />
            );
          })}

          {/* Rotating Cobalt Tracking Arc pointing at the cursor */}
          <g
            ref={orbitArcRef}
            style={{ transformOrigin: '200px 200px' }}
          >
            <path
              d="M 152 14 A 192 192 0 0 1 248 14"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <polygon points="200,2 195,11 205,11" fill="var(--accent)" />
          </g>
        </svg>

        {/* Quiet Orbit Azimuth Readout at bottom tick */}
        <span
          ref={angleReadoutRef}
          className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 text-[11px] font-mono tabular-nums tracking-wider bg-[var(--canvas)] text-[var(--ink-muted)] pointer-events-none"
          aria-hidden="true"
        >
          000°
        </span>

        {/* 3D Tilting Portrait Aperture */}
        <div
          ref={shellRef}
          style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}
          className="relative w-[240px] h-[240px] sm:w-[300px] sm:h-[300px] rounded-full overflow-hidden border border-[var(--hairline)] bg-[var(--surface-subtle)] shadow-[0_24px_60px_-24px_rgba(17,19,24,0.22)] dark:shadow-[0_28px_70px_-24px_rgba(0,0,0,0.75)]"
        >
          {/* Mode: Animated 3D Portrait or User Custom Photo */}
          {(portrait.mode === 'portrait' || portrait.mode === 'custom') && (
            <>
              {activePhotoUrl && !imgError ? (
                <div
                  ref={photoInnerRef}
                  style={{ willChange: 'transform', transformOrigin: 'center center' }}
                  className="w-full h-full"
                >
                  <img
                    src={activePhotoUrl}
                    alt={`${fullName} portrait`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover object-center pointer-events-none"
                  />
                </div>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-3 px-6 text-center bg-gradient-to-br from-[var(--surface-subtle)] to-[var(--surface)]">
                  <div className="w-16 h-16 rounded-full border border-[var(--hairline)] flex items-center justify-center font-display text-2xl font-semibold text-[var(--ink)]">
                    {initials || <User className="w-7 h-7" />}
                  </div>
                  <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                    {portrait.mode === 'custom'
                      ? 'Add your own headshot to turn with the cursor.'
                      : 'Portrait unavailable — upload your own photo below.'}
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Choose Photo
                  </button>
                </div>
              )}

              {/* Dynamic spherical studio lighting overlay */}
              <div
                ref={lightSweepRef}
                className="absolute inset-0 pointer-events-none mix-blend-soft-light transition-opacity duration-300"
              />
              {/* Opposing cobalt rim-light sweep */}
              <div
                ref={rimGlowRef}
                className="absolute inset-0 pointer-events-none mix-blend-screen opacity-75"
              />
              {/* Subtle moving optical lens sheen */}
              <div
                ref={glassSheenRef}
                className="absolute -inset-12 pointer-events-none opacity-[0.14] bg-gradient-to-r from-transparent via-white to-transparent w-24 h-[140%] left-1/2 top-[-20%]"
              />
            </>
          )}

          {/* Mode: Sculpted 2.5D Interactive Turning Character Rig */}
          {portrait.mode === 'rig' && (
            <svg
              viewBox="0 0 300 300"
              className="w-full h-full"
              role="img"
              aria-label={`Animated turning face of ${fullName}`}
            >
              <defs>
                <radialGradient id="rigBackdrop" cx="50%" cy="32%" r="72%">
                  <stop offset="0%" stopColor="var(--surface)" />
                  <stop offset="100%" stopColor="var(--surface-subtle)" />
                </radialGradient>
                <radialGradient
                  ref={rigFaceShadeRef}
                  id="rigSkinGrad"
                  cx="44%"
                  cy="34%"
                  r="68%"
                >
                  <stop offset="0%" stopColor={skinHighlight} />
                  <stop offset="56%" stopColor={skinTone} />
                  <stop offset="100%" stopColor={skinShadow} />
                </radialGradient>
                <linearGradient id="rigShirtGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor={shirtColor} />
                  <stop offset="100%" stopColor={shirtDark} />
                </linearGradient>
                <linearGradient id="rigHairGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={hairHighlight} />
                  <stop offset="100%" stopColor={hairColor} />
                </linearGradient>
              </defs>

              <rect width="300" height="300" fill="url(#rigBackdrop)" />

              {/* Subtle architectural arc halo behind head */}
              <circle
                cx="150"
                cy="148"
                r="92"
                fill="none"
                stroke="var(--accent)"
                strokeOpacity="0.14"
                strokeWidth="1.5"
              />

              {/* Shoulders / Crewneck */}
              <g ref={rigShouldersRef} style={{ transformOrigin: '150px 270px' }}>
                <path
                  d="M 48 310 C 56 248, 92 224, 150 224 C 208 224, 244 248, 252 310 Z"
                  fill="url(#rigShirtGrad)"
                />
                {/* Crewneck collar rib */}
                <path
                  d="M 112 228 Q 150 256 188 228"
                  fill="none"
                  stroke={shirtDark}
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <path
                  d="M 116 229 Q 150 252 184 229"
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </g>

              {/* Neck */}
              <g ref={rigNeckRef}>
                <path
                  d="M 127 192 L 173 192 L 176 236 Q 150 250 124 236 Z"
                  fill={skinShadow}
                />
                <ellipse cx="150" cy="206" rx="22" ry="12" fill="rgba(0,0,0,0.12)" />
              </g>

              {/* Complete 2.5D Turning Head Hierarchy */}
              <g ref={rigHeadGroupRef} style={{ transformOrigin: '150px 142px' }}>
                {/* Back Hair Mass (moves opposite to head turn for skull volume) */}
                <g ref={rigBackHairRef}>
                  {hairStyle === 'wavy' ? (
                    <path
                      d="M 80 144 C 74 72, 110 46, 150 46 C 190 46, 226 72, 220 144 C 216 164, 206 166, 202 152 L 98 152 C 94 166, 84 164, 80 144 Z"
                      fill={hairColor}
                    />
                  ) : (
                    <path
                      d="M 87 132 C 84 74, 112 52, 150 52 C 188 52, 216 74, 213 132 Z"
                      fill={hairColor}
                    />
                  )}
                </g>

                {/* Left Ear */}
                <g ref={rigLeftEarRef} style={{ transformOrigin: '94px 146px' }}>
                  <ellipse cx="92" cy="146" rx="11" ry="18" fill={skinShadow} />
                  <ellipse cx="93" cy="146" rx="5.5" ry="10" fill={shadeHex(skinShadow, -14)} opacity="0.55" />
                </g>

                {/* Right Ear */}
                <g ref={rigRightEarRef} style={{ transformOrigin: '206px 146px' }}>
                  <ellipse cx="208" cy="146" rx="11" ry="18" fill={skinShadow} />
                  <ellipse cx="207" cy="146" rx="5.5" ry="10" fill={shadeHex(skinShadow, -14)} opacity="0.55" />
                </g>

                {/* Cranium / Sculpted Jaw */}
                <path
                  d="M 94 128 C 94 74, 120 62, 150 62 C 180 62, 206 74, 206 128 C 206 178, 178 214, 150 214 C 122 214, 94 178, 94 128 Z"
                  fill="url(#rigSkinGrad)"
                />

                {/* Optional Soft Beard / Jawline Shadow */}
                {beard && (
                  <g ref={rigBeardRef} opacity="0.28">
                    <path
                      d="M 103 158 C 106 191, 127 212, 150 212 C 173 212, 194 191, 197 158 C 188 176, 172 183, 150 183 C 128 183, 112 176, 103 158 Z"
                      fill={hairColor}
                    />
                    <path
                      d="M 129 175 Q 150 167 171 175 Q 150 179 129 175 Z"
                      fill={hairColor}
                      opacity="0.7"
                    />
                  </g>
                )}

                {/* Front Hair Volume (shifted forward for true 3D overlap) */}
                <g ref={rigFrontHairRef}>
                  {hairStyle === 'cropped' && (
                    <path
                      d="M 92 122 C 90 78, 114 54, 150 54 C 186 54, 210 78, 208 122 C 200 100, 186 91, 150 91 C 114 91, 100 100, 92 122 Z"
                      fill="url(#rigHairGrad)"
                    />
                  )}
                  {hairStyle === 'swept' && (
                    <path
                      d="M 91 124 C 89 72, 118 48, 154 50 C 188 52, 214 78, 209 124 C 194 94, 166 84, 128 96 C 112 101, 100 110, 91 124 Z"
                      fill="url(#rigHairGrad)"
                    />
                  )}
                  {hairStyle === 'wavy' && (
                    <path
                      d="M 90 124 C 88 76, 116 48, 150 48 C 184 48, 212 76, 210 124 C 198 104, 184 96, 168 102 C 154 90, 134 90, 118 104 C 106 98, 96 108, 90 124 Z"
                      fill="url(#rigHairGrad)"
                    />
                  )}
                  {/* Hair top highlight sheen */}
                  <path
                    d="M 118 68 Q 150 57 182 68"
                    fill="none"
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </g>

                {/* Primary Face Plane */}
                <g ref={rigFaceFeaturesRef}>
                  {/* Subtle cheek warmth */}
                  <ellipse cx="118" cy="156" rx="13" ry="7" fill="#e07a6d" opacity="0.16" />
                  <ellipse cx="182" cy="156" rx="13" ry="7" fill="#e07a6d" opacity="0.16" />

                  {/* Eyebrows */}
                  <g ref={rigBrowsRef}>
                    <path
                      d="M 111 124 Q 125 117 139 123"
                      fill="none"
                      stroke={hairColor}
                      strokeWidth="4.2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 161 123 Q 175 117 189 124"
                      fill="none"
                      stroke={hairColor}
                      strokeWidth="4.2"
                      strokeLinecap="round"
                    />
                  </g>

                  {/* Left Eye */}
                  <g transform="translate(125, 139)">
                    {isBlinking || winkSide === 'left' ? (
                      <path
                        d="M -11 1 Q 0 5 11 1"
                        fill="none"
                        stroke={hairColor}
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    ) : (
                      <>
                        <ellipse cx="0" cy="0" rx="11.5" ry="9" fill="#fdfdfd" />
                        <g ref={rigLeftPupilRef}>
                          <circle cx="0" cy="0" r="5.6" fill="#3a281f" />
                          <circle cx="0" cy="0" r="2.8" fill="#121216" />
                          <circle cx="-1.8" cy="-2" r="1.4" fill="#ffffff" />
                        </g>
                        <path
                          d="M -11.5 -1 Q 0 -10.5 11.5 -1"
                          fill="none"
                          stroke={shadeHex(skinShadow, -32)}
                          strokeWidth="2.1"
                          strokeLinecap="round"
                        />
                      </>
                    )}
                  </g>

                  {/* Right Eye */}
                  <g transform="translate(175, 139)">
                    {isBlinking ? (
                      <path
                        d="M -11 1 Q 0 5 11 1"
                        fill="none"
                        stroke={hairColor}
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    ) : (
                      <>
                        <ellipse cx="0" cy="0" rx="11.5" ry="9" fill="#fdfdfd" />
                        <g ref={rigRightPupilRef}>
                          <circle cx="0" cy="0" r="5.6" fill="#3a281f" />
                          <circle cx="0" cy="0" r="2.8" fill="#121216" />
                          <circle cx="-1.8" cy="-2" r="1.4" fill="#ffffff" />
                        </g>
                        <path
                          d="M -11.5 -1 Q 0 -10.5 11.5 -1"
                          fill="none"
                          stroke={shadeHex(skinShadow, -32)}
                          strokeWidth="2.1"
                          strokeLinecap="round"
                        />
                      </>
                    )}
                  </g>

                  {/* Sculpted 3D Nose */}
                  <g ref={rigNoseRef}>
                    <path
                      d="M 150 134 L 150 156 C 150 162, 142 164, 144 167 C 148 170, 152 170, 156 167"
                      fill="none"
                      stroke={skinShadow}
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <ellipse cx="150" cy="161" rx="7" ry="4.5" fill={skinHighlight} opacity="0.32" />
                  </g>

                  {/* Expressive Mouth */}
                  <g ref={rigMouthRef}>
                    <path
                      d={
                        isHovered || winkSide === 'left'
                          ? 'M 131 180 Q 150 197 169 180'
                          : 'M 134 181 Q 150 192 166 181'
                      }
                      fill="none"
                      stroke="#7e4a3d"
                      strokeWidth="3.4"
                      strokeLinecap="round"
                    />
                  </g>
                </g>

                {/* Minimalist Round Glasses (highest forward Z layer for crisp parallax) */}
                {glasses && (
                  <g ref={rigGlassesRef}>
                    <circle
                      cx="125"
                      cy="140"
                      r="18"
                      fill="rgba(255,255,255,0.08)"
                      stroke="#1e222b"
                      strokeWidth="3.4"
                    />
                    <circle
                      cx="175"
                      cy="140"
                      r="18"
                      fill="rgba(255,255,255,0.08)"
                      stroke="#1e222b"
                      strokeWidth="3.4"
                    />
                    <path
                      d="M 143 139 Q 150 134 157 139"
                      fill="none"
                      stroke="#1e222b"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                    <line x1="96" y1="138" x2="107" y2="139" stroke="#1e222b" strokeWidth="3" strokeLinecap="round" />
                    <line x1="193" y1="139" x2="204" y2="138" stroke="#1e222b" strokeWidth="3" strokeLinecap="round" />
                    {/* Crisp lens reflection streaks */}
                    <line
                      x1="115"
                      y1="130"
                      x2="122"
                      y2="126"
                      stroke="rgba(255,255,255,0.65)"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <line
                      x1="165"
                      y1="130"
                      x2="172"
                      y2="126"
                      stroke="rgba(255,255,255,0.65)"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </g>
                )}
              </g>
            </svg>
          )}
        </div>
      </div>

      {/* Interactive Portrait Mode Switcher (quiet segmented control beneath the dial) */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-1 p-1 rounded-xl border border-[var(--hairline)] bg-[var(--surface)] no-print">
        <button
          type="button"
          onClick={() => onModeChange('portrait')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            portrait.mode === 'portrait'
              ? 'bg-[var(--ink)] text-[var(--canvas)]'
              : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          3D Portrait
        </button>

        <button
          type="button"
          onClick={() => onModeChange('rig')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            portrait.mode === 'rig'
              ? 'bg-[var(--ink)] text-[var(--canvas)]'
              : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          Turning Rig
        </button>

        <button
          type="button"
          onClick={() => {
            if (portrait.customImageUrl) {
              onModeChange('custom');
            } else {
              fileInputRef.current?.click();
            }
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            portrait.mode === 'custom'
              ? 'bg-[var(--ink)] text-[var(--canvas)]'
              : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5" />
          {portrait.customImageUrl ? 'Your Photo' : 'Upload Photo'}
        </button>
      </div>

      <div className="mt-2.5 flex items-center gap-3 text-xs text-[var(--ink-muted)] no-print">
        <span>Move cursor around portrait to rotate</span>
        {portrait.mode === 'custom' && portrait.customImageUrl && (
          <>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-[var(--accent)] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Replace photo
            </button>
          </>
        )}
      </div>

      {uploadError && (
        <p className="mt-2 text-xs text-red-600 dark:text-red-400" role="alert">
          {uploadError}
        </p>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Upload custom face portrait"
      />
    </div>
  );
};

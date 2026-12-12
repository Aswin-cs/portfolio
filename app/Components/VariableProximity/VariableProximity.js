'use client';

import { forwardRef, useEffect, useMemo, useRef } from 'react';
import './VariableProximity.css';

/**
 * Parses a CSS `font-variation-settings` string into an axis-to-number map.
 * @param {string} settingsStr
 * @returns {Map<string, number>}
 */
function parseVariationSettings(settingsStr) {
  const map = new Map();
  settingsStr.split(',').forEach((part) => {
    const trimmed = part.trim();
    if (!trimmed) return;
    const [rawAxis, rawValue] = trimmed.split(/\s+/);
    const axis = rawAxis.replace(/['"]/g, '');
    const value = parseFloat(rawValue);
    if (axis && !Number.isNaN(value)) {
      map.set(axis, value);
    }
  });
  return map;
}

/**
 * Computes normalized [0, 1] proximity weight for a given distance.
 * @param {number} distance
 * @param {number} radius
 * @param {'linear' | 'exponential' | 'gaussian'} falloff
 * @returns {number}
 */
function computeFalloff(distance, radius, falloff) {
  if (distance >= radius) return 0;
  const norm = Math.max(0, 1 - distance / radius);
  if (falloff === 'exponential') return norm * norm;
  if (falloff === 'gaussian') return Math.exp(-((distance / (radius * 0.45)) ** 2) / 2);
  return norm;
}

/**
 * Applies interpolated variable-font axes, lift, scale, and glow to a letter element.
 */
function applyLetterStyle(el, intensity, parsedAxes, lift, scaleAmount) {
  const settings = parsedAxes
    .map(({ axis, fromValue, toValue }) => {
      const val = fromValue + (toValue - fromValue) * intensity;
      return `'${axis}' ${val.toFixed(1)}`;
    })
    .join(', ');

  const translateY = (-intensity * lift).toFixed(2);
  const scale = (1 + intensity * scaleAmount).toFixed(4);

  el.style.fontVariationSettings = settings;
  el.style.transform = `translate3d(0, ${translateY}px, 0) scale(${scale})`;
  el.style.color = `rgba(255, 255, 255, ${(0.6 + intensity * 0.4).toFixed(3)})`;
  el.style.textShadow =
    intensity > 0.01
      ? `0 0 ${(intensity * 20).toFixed(1)}px rgba(255, 255, 255, ${(intensity * 0.4).toFixed(3)})`
      : 'none';
}

/**
 * Renders text whose variable-font axes and elevation smoothly react to pointer proximity.
 */
const VariableProximity = forwardRef(function VariableProximity(
  {
    label,
    fromFontVariationSettings = "'wght' 340, 'opsz' 16",
    toFontVariationSettings = "'wght' 760, 'opsz' 72",
    radius = 140,
    falloff = 'gaussian',
    smoothing = 10,
    lift = 3.5,
    scaleAmount = 0.14,
    idleWave = true,
    className = '',
    style,
    ...restProps
  },
  forwardedRef
) {
  const localContainerRef = useRef(null);
  const letterRefs = useRef([]);
  const intensitiesRef = useRef([]);
  const pointerRef = useRef({ x: -9999, y: -9999, active: false });

  const setRefs = (node) => {
    localContainerRef.current = node;
    if (typeof forwardedRef === 'function') {
      forwardedRef(node);
    } else if (forwardedRef) {
      forwardedRef.current = node;
    }
  };

  const parsedAxes = useMemo(() => {
    const fromMap = parseVariationSettings(fromFontVariationSettings);
    const toMap = parseVariationSettings(toFontVariationSettings);
    return Array.from(fromMap.entries()).map(([axis, fromValue]) => ({
      axis,
      fromValue,
      toValue: toMap.get(axis) ?? fromValue
    }));
  }, [fromFontVariationSettings, toFontVariationSettings]);

  const words = useMemo(() => label.split(' '), [label]);
  const totalChars = useMemo(() => words.reduce((sum, w) => sum + w.length, 0), [words]);

  useEffect(() => {
    letterRefs.current.length = totalChars;
    intensitiesRef.current.length = totalChars;
  }, [totalChars]);

  useEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reducedMotion) return undefined;

    const handlePointerMove = (e) => {
      pointerRef.current = { x: e.clientX, y: e.clientY, active: true };
    };
    const handlePointerLeave = () => {
      pointerRef.current.active = false;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);

    let rafId = 0;
    const startTime = performance.now();
    let lastTime = startTime;

    const animate = (now) => {
      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;
      const lerpAlpha = 1 - Math.exp(-smoothing * dt);

      const container = localContainerRef.current;
      if (container) {
        const containerRect = container.getBoundingClientRect();
        const { x: px, y: py, active } = pointerRef.current;
        const isNearContainer =
          active &&
          px >= containerRect.left - radius &&
          px <= containerRect.right + radius &&
          py >= containerRect.top - radius &&
          py <= containerRect.bottom + radius;

        const elapsed = (now - startTime) * 0.001;
        const letters = letterRefs.current;
        const total = letters.length;

        // Pass 1: Read all bounding boxes together to avoid layout thrashing.
        const targets = new Array(total);
        if (isNearContainer) {
          for (let i = 0; i < total; i++) {
            const el = letters[i];
            if (!el) {
              targets[i] = 0;
              continue;
            }
            const rect = el.getBoundingClientRect();
            const dist = Math.hypot(px - (rect.left + rect.width * 0.5), py - (rect.top + rect.height * 0.5));
            targets[i] = computeFalloff(dist, radius, falloff);
          }
        } else if (idleWave) {
          for (let i = 0; i < total; i++) {
            const wave = (Math.sin(elapsed * 1.8 - i * 0.18) + 1) * 0.5;
            targets[i] = wave * wave * 0.32;
          }
        } else {
          targets.fill(0);
        }

        // Pass 2: Write smoothed styles together.
        for (let i = 0; i < total; i++) {
          const el = letters[i];
          if (!el) continue;

          const prev = intensitiesRef.current[i] ?? 0;
          const next = prev + (targets[i] - prev) * lerpAlpha;
          if (Math.abs(next - prev) > 0.0005 || (prev === 0 && next > 0)) {
            intensitiesRef.current[i] = next;
            applyLetterStyle(el, next, parsedAxes, lift, scaleAmount);
          }
        }
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
    };
  }, [parsedAxes, radius, falloff, smoothing, lift, scaleAmount, idleWave, label]);

  let runningIndex = 0;

  return (
    <span
      ref={setRefs}
      className={`variable-proximity ${className}`}
      style={style}
      aria-label={label}
      {...restProps}
    >
      {words.map((word, wordIdx) => (
        <span key={wordIdx} className="variable-proximity__word" aria-hidden="true">
          {word.split('').map((char) => {
            const idx = runningIndex++;
            return (
              <span
                key={idx}
                ref={(el) => {
                  letterRefs.current[idx] = el;
                }}
                className="variable-proximity__char"
                style={{ fontVariationSettings: fromFontVariationSettings }}
              >
                {char}
              </span>
            );
          })}
          {wordIdx < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </span>
  );
});

export default VariableProximity;

'use client';

import { useEffect, useRef, useState } from 'react';
import './DecryptedText.css';

const DEFAULT_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789_';

/**
 * Sequentially scrambles and reveals text characters on view and/or hover.
 */
export default function DecryptedText({
  text,
  speed = 45,
  scrambleSteps = 2,
  characters = DEFAULT_CHARS,
  animateOn = 'both', // 'view' | 'hover' | 'both'
  isInView = false,
  className = '',
  charClassName = '',
  encryptedClassName = 'decrypted-text__char--scrambling',
  charStyle,
  ...props
}) {
  const [displayChars, setDisplayChars] = useState(() => text.split(''));
  const [revealedCount, setRevealedCount] = useState(text.length);
  const [runId, setRunId] = useState(0);
  const hasViewedRef = useRef(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if ((animateOn === 'view' || animateOn === 'both') && isInView && !hasViewedRef.current) {
      hasViewedRef.current = true;
      const timer = setTimeout(() => {
        setRunId((id) => id + 1);
      }, 60);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isInView, animateOn]);

  useEffect(() => {
    if (runId === 0) return undefined;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reducedMotion) return undefined;

    const target = text.split('');
    let step = 0;
    const totalSteps = target.length * scrambleSteps;

    if (intervalRef.current) clearInterval(intervalRef.current);

    intervalRef.current = setInterval(() => {
      step += 1;
      const lockedCount = Math.floor(step / scrambleSteps);
      setRevealedCount(lockedCount);

      setDisplayChars(
        target.map((char, index) => {
          if (char === ' ') return ' ';
          if (index < lockedCount) return char;
          return characters[Math.floor(Math.random() * characters.length)];
        })
      );

      if (step >= totalSteps) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        setRevealedCount(target.length);
        setDisplayChars(target);
      }
    }, speed);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [runId, text, speed, scrambleSteps, characters]);

  const handleMouseEnter = () => {
    if (animateOn === 'hover' || animateOn === 'both') {
      setRunId((id) => id + 1);
    }
  };

  return (
    <span
      className={`decrypted-text ${className}`}
      onMouseEnter={handleMouseEnter}
      aria-label={text}
      {...props}
    >
      {displayChars.map((char, index) => {
        const isScrambling = index >= revealedCount;
        const resolvedStyle =
          typeof charStyle === 'function' ? charStyle(index, isScrambling) : charStyle;
        return (
          <span
            key={index}
            aria-hidden="true"
            className={`${charClassName} ${isScrambling ? encryptedClassName : ''}`.trim()}
            style={resolvedStyle}
          >
            {char}
          </span>
        );
      })}
    </span>
  );
}

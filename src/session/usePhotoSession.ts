import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import type { Shot, ShotCount } from './types';

interface State {
  count: ShotCount;
  shots: (Shot | null)[];
  /** Slot the next capture goes into. */
  target: number;
}

type Action =
  | { type: 'setCount'; count: ShotCount }
  | { type: 'capture'; shot: Shot }
  | { type: 'retake'; index: number }
  | { type: 'select'; index: number }
  | { type: 'reset' };

const firstEmpty = (shots: (Shot | null)[], from = 0) => {
  for (let k = 0; k < shots.length; k++) {
    const i = (from + k) % shots.length;
    if (!shots[i]) return i;
  }
  return -1;
};

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'setCount': {
      const filled = s.shots.filter(Boolean).length;
      if (a.count < filled && s.shots[a.count]) return s; // never silently drop a photo
      const shots = Array.from({ length: a.count }, (_, i) => s.shots[i] ?? null);
      const t = firstEmpty(shots);
      return { count: a.count, shots, target: t === -1 ? Math.min(s.target, a.count - 1) : t };
    }
    case 'capture': {
      const shots = s.shots.slice();
      shots[s.target] = a.shot;
      const next = firstEmpty(shots, s.target + 1);
      return { ...s, shots, target: next === -1 ? s.target : next };
    }
    case 'retake': {
      const shots = s.shots.slice();
      shots[a.index] = null;
      return { ...s, shots, target: a.index };
    }
    case 'select':
      return { ...s, target: a.index };
    case 'reset':
      return { ...s, shots: Array(s.count).fill(null), target: 0 };
  }
}

/**
 * Photo session state: how many frames, which are filled, which slot is next.
 * Owns the lifetime of thumbnail object URLs so nothing leaks between retakes.
 */
export function usePhotoSession(initial: ShotCount = 4) {
  const [state, dispatch] = useReducer(reducer, {
    count: initial,
    shots: Array(initial).fill(null),
    target: 0,
  });

  // Revoke thumbnail URLs for shots that have left the session.
  const live = useRef(new Set<string>());
  useEffect(() => {
    const current = new Set(state.shots.filter((s): s is Shot => !!s).map((s) => s.thumbUrl));
    live.current.forEach((url) => {
      if (!current.has(url)) URL.revokeObjectURL(url);
    });
    live.current = current;
  }, [state.shots]);
  useEffect(() => () => live.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const photos = useMemo(() => state.shots.filter((s): s is Shot => !!s), [state.shots]);
  const filled = photos.length;
  return {
    ...state,
    filled,
    complete: filled === state.count,
    photos,
    setCount: useCallback((count: ShotCount) => dispatch({ type: 'setCount', count }), []),
    capture: useCallback((shot: Shot) => dispatch({ type: 'capture', shot }), []),
    retake: useCallback((index: number) => dispatch({ type: 'retake', index }), []),
    select: useCallback((index: number) => dispatch({ type: 'select', index }), []),
    reset: useCallback(() => dispatch({ type: 'reset' }), []),
  };
}

export type PhotoSession = ReturnType<typeof usePhotoSession>;

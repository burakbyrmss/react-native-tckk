import type { SelfieQuality } from './qualityCheck';

/**
 * The steps of a Selfie capture:
 * - `looking`: live frames are checked until enough pass in a row.
 * - `capturing`: a still photo is being taken and checked.
 * - `done`: the still photo passed its Quality Check.
 */
export type SelfiePhase = 'looking' | 'capturing' | 'done';

export type SelfieState = {
  phase: SelfiePhase;
  /** How many live frames in a row passed. */
  streak: number;
  /** The latest live Quality Check, for hints. */
  live: SelfieQuality | null;
  /** The Quality Check of the accepted still photo. */
  result: SelfieQuality | null;
};

export type SelfieEvent =
  | { type: 'frame'; quality: SelfieQuality }
  | { type: 'captured'; quality: SelfieQuality }
  | { type: 'captureFailed' }
  | { type: 'restart' };

/** Live frames in a row that must pass before the still photo is taken. */
export const SELFIE_STABLE_FRAMES = 3;

export const initialSelfieState: SelfieState = {
  phase: 'looking',
  streak: 0,
  live: null,
  result: null,
};

export function selfieReducer(
  state: SelfieState,
  event: SelfieEvent
): SelfieState {
  switch (event.type) {
    case 'frame': {
      if (state.phase !== 'looking') {
        return state;
      }
      const streak = event.quality.passed ? state.streak + 1 : 0;
      return {
        ...state,
        live: event.quality,
        streak,
        phase: streak >= SELFIE_STABLE_FRAMES ? 'capturing' : 'looking',
      };
    }
    case 'captured':
      if (state.phase !== 'capturing') {
        return state;
      }
      // The still photo has the final say: a failing one sends us back to looking.
      return event.quality.passed
        ? { ...state, phase: 'done', result: event.quality }
        : { ...state, phase: 'looking', streak: 0, live: event.quality };
    case 'captureFailed':
      return state.phase === 'capturing'
        ? { ...state, phase: 'looking', streak: 0 }
        : state;
    case 'restart':
      return initialSelfieState;
  }
}

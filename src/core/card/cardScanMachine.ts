import type { IdentityCardMrz } from '../mrz/parseMrz';
import {
  isFrontSideComplete,
  mergeFrontSides,
  type FrontSide,
} from './frontSide';
import { isCombinable, type CombinableMrz } from './identityCard';

/**
 * The steps of a Card Scan:
 * - `front` / `back`: the camera looks at that side until it reads well enough.
 * - `capturingFront` / `capturingBack`: a still photo is being taken and read.
 * - `done`: both sides are read.
 */
export type CardScanPhase =
  'front' | 'capturingFront' | 'back' | 'capturingBack' | 'done';

export type CardScanState = {
  phase: CardScanPhase;
  /** The latest live reading of the Front Side, accumulated over agreeing frames. */
  liveFront: FrontSide | null;
  /** How many frames in a row read the same ID Number with both names. */
  frontStreak: number;
  front: FrontSide | null;
  mrz: CombinableMrz | null;
};

export type CardScanEvent =
  /** A live camera frame of the Front Side was read. */
  | { type: 'frontFrame'; front: FrontSide }
  /** The still photo of the Front Side was read. */
  | { type: 'frontCaptured'; front: FrontSide }
  /** A live camera frame of the Back Side was read; `mrz` is null when none was found. */
  | { type: 'backFrame'; mrz: IdentityCardMrz | null }
  | { type: 'backCaptured' }
  /** Taking or reading a still photo failed: go back to looking at the same side. */
  | { type: 'captureFailed' }
  | { type: 'restart' };

/** Frames in a row that must agree before the Front Side is captured. */
export const FRONT_STABLE_FRAMES = 2;

export const initialCardScanState: CardScanState = {
  phase: 'front',
  liveFront: null,
  frontStreak: 0,
  front: null,
  mrz: null,
};

export function cardScanReducer(
  state: CardScanState,
  event: CardScanEvent
): CardScanState {
  switch (event.type) {
    case 'frontFrame': {
      if (state.phase !== 'front') {
        return state;
      }
      const previous = state.liveFront;
      const sameCard =
        previous !== null &&
        event.front.idNumber !== null &&
        previous.idNumber === event.front.idNumber;
      const liveFront = sameCard
        ? mergeFrontSides(event.front, previous)
        : event.front;
      const frontStreak = !isFrontSideComplete(liveFront)
        ? 0
        : sameCard
          ? state.frontStreak + 1
          : 1;
      return {
        ...state,
        liveFront,
        frontStreak,
        phase: frontStreak >= FRONT_STABLE_FRAMES ? 'capturingFront' : 'front',
      };
    }
    case 'frontCaptured': {
      if (state.phase !== 'capturingFront') {
        return state;
      }
      // The still photo is sharper; live frames fill what it missed.
      const front = state.liveFront
        ? mergeFrontSides(event.front, state.liveFront)
        : event.front;
      return { ...state, phase: 'back', front };
    }
    case 'backFrame': {
      if (state.phase !== 'back' || !event.mrz || !isCombinable(event.mrz)) {
        return state;
      }
      return { ...state, phase: 'capturingBack', mrz: event.mrz };
    }
    case 'backCaptured':
      return state.phase === 'capturingBack'
        ? { ...state, phase: 'done' }
        : state;
    case 'captureFailed':
      if (state.phase === 'capturingFront') {
        return { ...state, phase: 'front', frontStreak: 0 };
      }
      if (state.phase === 'capturingBack') {
        return { ...state, phase: 'back', mrz: null };
      }
      return state;
    case 'restart':
      return initialCardScanState;
  }
}

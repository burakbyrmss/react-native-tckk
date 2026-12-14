import type { SelfieQuality } from '../qualityCheck';
import {
  initialSelfieState,
  SELFIE_STABLE_FRAMES,
  selfieReducer,
  type SelfieEvent,
  type SelfieState,
} from '../selfieMachine';

const quality = (passed: boolean): SelfieQuality => ({
  passed,
  issues: passed ? [] : ['blurry'],
  face: null,
  brightness: null,
  sharpness: null,
});
const PASS = quality(true);
const FAIL = quality(false);

const run = (events: SelfieEvent[], from = initialSelfieState) =>
  events.reduce<SelfieState>(selfieReducer, from);
const frames = (q: SelfieQuality, count: number): SelfieEvent[] =>
  Array.from({ length: count }, () => ({ type: 'frame', quality: q }));

describe('selfieReducer', () => {
  it('captures after enough passing frames in a row and accepts a passing still', () => {
    const capturing = run(frames(PASS, SELFIE_STABLE_FRAMES));
    expect(capturing.phase).toBe('capturing');
    const done = selfieReducer(capturing, { type: 'captured', quality: PASS });
    expect(done.phase).toBe('done');
    expect(done.result).toBe(PASS);
  });

  it('restarts the count on a failing frame and keeps it for hints', () => {
    const state = run([
      ...frames(PASS, SELFIE_STABLE_FRAMES - 1),
      { type: 'frame', quality: FAIL },
    ]);
    expect(state.phase).toBe('looking');
    expect(state.streak).toBe(0);
    expect(state.live).toBe(FAIL);
  });

  it('goes back to looking when the still fails or cannot be taken', () => {
    const capturing = run(frames(PASS, SELFIE_STABLE_FRAMES));
    const failed = selfieReducer(capturing, {
      type: 'captured',
      quality: FAIL,
    });
    expect(failed).toMatchObject({ phase: 'looking', streak: 0, live: FAIL });
    expect(selfieReducer(capturing, { type: 'captureFailed' }).phase).toBe(
      'looking'
    );
  });

  it('ignores events outside their phase and restarts', () => {
    const start = initialSelfieState;
    expect(selfieReducer(start, { type: 'captured', quality: PASS })).toBe(
      start
    );
    expect(selfieReducer(start, { type: 'captureFailed' })).toBe(start);
    const capturing = run(frames(PASS, SELFIE_STABLE_FRAMES));
    expect(selfieReducer(capturing, { type: 'frame', quality: PASS })).toBe(
      capturing
    );
    expect(selfieReducer(capturing, { type: 'restart' })).toBe(start);
  });
});

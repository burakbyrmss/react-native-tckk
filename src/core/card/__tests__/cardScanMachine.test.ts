import { buildTd1 } from '../../mrz/__fixtures__/buildTd1';
import { parseMrz } from '../../mrz/parseMrz';
import { syntheticFrontLines } from '../__fixtures__/syntheticFrontSide';
import {
  cardScanReducer,
  FRONT_STABLE_FRAMES,
  initialCardScanState,
  type CardScanEvent,
  type CardScanState,
} from '../cardScanMachine';
import { parseFrontSide, type FrontSide } from '../frontSide';

const NOW = new Date('2026-06-01T00:00:00Z');
const FRONT = parseFrontSide(syntheticFrontLines());
const MRZ = parseMrz(buildTd1(), { now: NOW });

const run = (events: CardScanEvent[], from = initialCardScanState) =>
  events.reduce<CardScanState>(cardScanReducer, from);

const frontFrames = (front: FrontSide, count = FRONT_STABLE_FRAMES) =>
  Array.from({ length: count }, (): CardScanEvent => ({
    type: 'frontFrame',
    front,
  }));

describe('cardScanReducer', () => {
  it('walks through a whole Card Scan', () => {
    const state = run([
      ...frontFrames(FRONT),
      { type: 'frontCaptured', front: FRONT },
      { type: 'backFrame', mrz: null },
      { type: 'backFrame', mrz: MRZ },
      { type: 'backCaptured' },
    ]);
    expect(state.phase).toBe('done');
    expect(state.front).toEqual(FRONT);
    expect(state.mrz).toBe(MRZ);
  });

  it('captures the Front Side only after agreeing frames', () => {
    const once = run(frontFrames(FRONT, FRONT_STABLE_FRAMES - 1));
    expect(once.phase).toBe('front');
    expect(
      cardScanReducer(once, { type: 'frontFrame', front: FRONT }).phase
    ).toBe('capturingFront');
  });

  it('starts counting again when the ID Number changes or names are missing', () => {
    const other = { ...FRONT, idNumber: '10000000000' };
    const incomplete = { ...FRONT, surname: null, idNumber: null };
    expect(
      run([
        { type: 'frontFrame', front: FRONT },
        { type: 'frontFrame', front: other },
      ]).frontStreak
    ).toBe(1);
    expect(run([...frontFrames(incomplete, 3)]).frontStreak).toBe(0);
  });

  it('accumulates fields across frames of the same card', () => {
    const state = run([
      { type: 'frontFrame', front: { ...FRONT, surname: null } },
      { type: 'frontFrame', front: { ...FRONT, givenNames: null } },
    ]);
    expect(state.liveFront?.surname).toBe(FRONT.surname);
    expect(state.liveFront?.givenNames).toBe(FRONT.givenNames);
    // The first frame alone was incomplete, so only one frame counts so far.
    expect(state.frontStreak).toBe(1);
  });

  it('fills gaps in the still photo with live readings', () => {
    const state = run([
      ...frontFrames(FRONT),
      { type: 'frontCaptured', front: { ...FRONT, expiryDate: null } },
    ]);
    expect(state.front?.expiryDate).toBe(FRONT.expiryDate);
  });

  it('uses the still photo alone when there is no live reading', () => {
    const state = cardScanReducer(
      { ...initialCardScanState, phase: 'capturingFront' },
      { type: 'frontCaptured', front: FRONT }
    );
    expect(state.front).toBe(FRONT);
  });

  it('ignores an MRZ that cannot be combined', () => {
    const atBack = run([
      ...frontFrames(FRONT),
      { type: 'frontCaptured', front: FRONT },
    ]);
    expect(
      cardScanReducer(atBack, {
        type: 'backFrame',
        mrz: { ...MRZ, valid: false },
      })
    ).toBe(atBack);
  });

  it('goes back to the same side when a capture fails', () => {
    const capturingFront = run(frontFrames(FRONT));
    const retryFront = cardScanReducer(capturingFront, {
      type: 'captureFailed',
    });
    expect(retryFront.phase).toBe('front');
    expect(retryFront.frontStreak).toBe(0);

    const capturingBack = run(
      [
        { type: 'frontCaptured', front: FRONT },
        { type: 'backFrame', mrz: MRZ },
      ],
      capturingFront
    );
    const retryBack = cardScanReducer(capturingBack, { type: 'captureFailed' });
    expect(retryBack.phase).toBe('back');
    expect(retryBack.mrz).toBeNull();
  });

  it('ignores events that do not belong to the current phase', () => {
    const start = initialCardScanState;
    for (const event of [
      { type: 'frontCaptured', front: FRONT },
      { type: 'backFrame', mrz: MRZ },
      { type: 'backCaptured' },
      { type: 'captureFailed' },
    ] as CardScanEvent[]) {
      expect(cardScanReducer(start, event)).toBe(start);
    }
    const capturing = run(frontFrames(FRONT));
    expect(
      cardScanReducer(capturing, { type: 'frontFrame', front: FRONT })
    ).toBe(capturing);
  });

  it('restarts from the Front Side', () => {
    const done = run([
      ...frontFrames(FRONT),
      { type: 'frontCaptured', front: FRONT },
      { type: 'backFrame', mrz: MRZ },
      { type: 'backCaptured' },
    ]);
    expect(cardScanReducer(done, { type: 'restart' })).toBe(
      initialCardScanState
    );
  });
});

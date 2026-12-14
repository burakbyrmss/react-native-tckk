import type { IdentityCardMrz } from '../mrz/parseMrz';
import type { Sex } from '../mrz/td1';
import type { FrontSide } from './frontSide';
import { foldTurkish } from './text';

/** A field read from both the Visual Zone and the MRZ. */
export type ConsistencyField =
  | 'idNumber'
  | 'documentNumber'
  | 'birthDate'
  | 'expiryDate'
  | 'sex'
  | 'surname'
  | 'givenNames';

/**
 * A value read from the Visual Zone disagrees with the same value in the MRZ.
 * Fields missing from the Visual Zone are not flagged.
 */
export type ConsistencyFlag = { field: ConsistencyField };

/** One combined reading of an Identity Card from a Card Scan. */
export type IdentityCard = {
  /** From the MRZ, which is protected by check digits (see docs/adr/0005). */
  idNumber: string;
  documentNumber: string;
  /** ISO `YYYY-MM-DD`. */
  birthDate: string;
  /** ISO `YYYY-MM-DD`. */
  expiryDate: string;
  sex: Sex;
  nationality: string;
  /** From the Visual Zone, with Turkish characters; from the MRZ when the Front Side had none. */
  surname: string;
  givenNames: string;
  /** Names are reduced to A-Z: Turkish characters may be missing. */
  diacriticsUnreliable: boolean;
  consistencyFlags: ConsistencyFlag[];
  frontSide: FrontSide;
  mrz: IdentityCardMrz;
};

/** MRZ names hold only A-Z; the name field of line 3 has room for 30 characters. */
const MRZ_NAME_ROOM = 30;

const nameKey = (value: string) =>
  foldTurkish(value)
    .replace(/[^A-Z]+/g, ' ')
    .trim();

function namesAgree(front: string, mrz: string, truncated: boolean): boolean {
  const a = nameKey(front);
  const b = nameKey(mrz);
  return a === b || (truncated && b.length > 0 && a.startsWith(b));
}

/** Compares every field present in both the Visual Zone and the MRZ. */
export function checkConsistency(
  front: FrontSide,
  mrz: IdentityCardMrz
): ConsistencyFlag[] {
  const flags: ConsistencyFlag[] = [];
  const compare = (field: ConsistencyField, agree: boolean) => {
    if (!agree) {
      flags.push({ field });
    }
  };
  const exact = (
    field: Exclude<ConsistencyField, 'surname' | 'givenNames'>
  ) => {
    const value = front[field];
    if (value !== null) {
      compare(field, value === mrz[field]);
    }
  };
  exact('idNumber');
  exact('documentNumber');
  exact('birthDate');
  exact('expiryDate');
  exact('sex');

  // A name that fills the MRZ's name field may have been cut short.
  const truncated =
    mrz.surname.length + 2 + mrz.givenNames.length >= MRZ_NAME_ROOM;
  if (front.surname !== null) {
    compare('surname', namesAgree(front.surname, mrz.surname, truncated));
  }
  if (front.givenNames !== null) {
    compare(
      'givenNames',
      namesAgree(front.givenNames, mrz.givenNames, truncated)
    );
  }
  return flags;
}

/**
 * Combines the two sides of a Card Scan. Fields with check digits come from the MRZ, names
 * from the Visual Zone, and every disagreement becomes a Consistency Flag (docs/adr/0005).
 * `mrz` must be valid: an MRZ that failed a check is never combined.
 */
export function combineCardSides(
  front: FrontSide,
  mrz: CombinableMrz
): IdentityCard {
  const hasNames = front.surname !== null && front.givenNames !== null;
  return {
    idNumber: mrz.idNumber,
    documentNumber: mrz.documentNumber,
    birthDate: mrz.birthDate,
    expiryDate: mrz.expiryDate,
    sex: mrz.sex,
    nationality: mrz.nationality,
    surname: hasNames ? front.surname! : mrz.surname,
    givenNames: hasNames ? front.givenNames! : mrz.givenNames,
    diacriticsUnreliable: !hasNames || front.diacriticsUnreliable,
    consistencyFlags: checkConsistency(front, mrz),
    frontSide: front,
    mrz,
  };
}

/** A valid MRZ with an ID Number and real dates: the only kind a Card Scan accepts. */
export type CombinableMrz = IdentityCardMrz & {
  idNumber: string;
  birthDate: string;
  expiryDate: string;
};

export function isCombinable(mrz: IdentityCardMrz): mrz is CombinableMrz {
  return (
    mrz.valid &&
    mrz.idNumber !== null &&
    mrz.birthDate !== null &&
    mrz.expiryDate !== null
  );
}

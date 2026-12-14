import { findValidMrz } from '../core/card/findMrz';
import { parseFrontSide, type FrontSide } from '../core/card/frontSide';
import type { IdentityCardMrz, ParseMrzOptions } from '../core/mrz/parseMrz';
import { recognizeText } from './nativeImages';

/**
 * Reads the Visual Zone from a photo of the Front Side, for apps that take their own photos.
 * Works best when the card fills the image.
 */
export async function readFrontSide(uri: string): Promise<FrontSide> {
  const text = await recognizeText(uri);
  return parseFrontSide(text.lines, {
    diacriticsUnreliable: text.diacriticsUnreliable,
  });
}

/**
 * Reads the MRZ from a photo of the Back Side, for apps that take their own photos.
 * Resolves null unless an MRZ passing every check digit was found.
 */
export async function readBackSide(
  uri: string,
  options: ParseMrzOptions = {}
): Promise<IdentityCardMrz | null> {
  const text = await recognizeText(uri);
  return findValidMrz(text.lines, options);
}

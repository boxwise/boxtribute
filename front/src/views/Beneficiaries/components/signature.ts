export type SignaturePoint = [number, number];
export type SignatureLine = SignaturePoint[];

export const SIGNATURE_WIDTH = 300;
export const SIGNATURE_HEIGHT = 170;

/**
 * Signatures are stored in the format of jquery.signature.js: `{"lines":[[[x,y],...],...]}`, a list
 * of strokes that consist of points. Returns an empty list for missing or malformed data.
 */
export const parseSignature = (value: string | null | undefined): SignatureLine[] => {
  if (!value) return [];
  try {
    const { lines } = JSON.parse(value);
    if (!Array.isArray(lines)) return [];
    return lines
      .filter(
        (line): line is SignatureLine =>
          Array.isArray(line) &&
          line.every(
            (point) =>
              Array.isArray(point) &&
              point.length >= 2 &&
              Number.isFinite(point[0]) &&
              Number.isFinite(point[1]),
          ),
      )
      .map((line) => line.map(([x, y]) => [x, y] as SignaturePoint));
  } catch {
    return [];
  }
};

/** A blank signature is `null` */
export const serializeSignature = (lines: SignatureLine[]): string | null =>
  lines.length ? JSON.stringify({ lines }) : null;

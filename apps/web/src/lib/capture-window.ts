/** How far past the selection the audio cut can go, in seconds: whole
 * neighboring lines until there is at least the minimum, but never beyond the
 * maximum. */
const MIN_REACH = 5;
const MAX_REACH = 10;

export type TimeRange = {
  start: number;
  end: number;
};

export type CaptureLine = TimeRange & {
  /** "1", "2" for selected lines; "−1" is the line before them, "+1" the line after. */
  label: string;
  selected: boolean;
};

export type CaptureWindow = {
  windowStart: number;
  windowEnd: number;
  /** The lines inside the window, in order. */
  windowLines: CaptureLine[];
};

/**
 * The range the audio cut can be moved in. It reaches past the selected lines
 * because transcripts are often slightly out of sync with the audio.
 */
export function getCaptureWindow(
  segments: readonly TimeRange[],
  startIndex: number,
  endIndex: number,
): CaptureWindow | null {
  const first = segments[startIndex];
  const last = segments[endIndex];
  if (!first || !last) return null;

  const before = segments.slice(0, startIndex).reverse();
  const after = segments.slice(endIndex + 1);
  const windowStart = Math.max(
    0,
    first.start - getReach(before.map((line) => first.start - line.start)),
  );
  const windowEnd = last.end + getReach(after.map((line) => line.end - last.end));

  return {
    windowStart,
    windowEnd,
    windowLines: [
      ...before
        .map((line, index) => ({
          start: Math.max(windowStart, line.start),
          end: Math.min(first.start, line.end),
          label: `−${index + 1}`,
          selected: false,
        }))
        .reverse(),
      ...segments.slice(startIndex, endIndex + 1).map((line, index) => ({
        start: line.start,
        end: line.end,
        label: String(index + 1),
        selected: true,
      })),
      ...after.map((line, index) => ({
        start: Math.max(last.end, line.start),
        end: Math.min(windowEnd, line.end),
        label: `+${index + 1}`,
        selected: false,
      })),
    ].filter((line) => line.end > line.start),
  };
}

/** `distances` run from the selection to the far edge of each line, nearest first. */
function getReach(distances: number[]) {
  const reach = distances.find((distance) => distance >= MIN_REACH) ?? MIN_REACH;
  return Math.min(reach, MAX_REACH);
}

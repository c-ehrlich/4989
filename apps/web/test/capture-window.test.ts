import { describe, expect, it } from "vitest";

import { getCaptureWindow } from "../src/lib/capture-window";

const lines = (...ranges: Array<[number, number]>) =>
  ranges.map(([start, end]) => ({ start, end }));

const summarize = (
  segments: ReturnType<typeof lines>,
  startIndex: number,
  endIndex = startIndex,
) => {
  const result = getCaptureWindow(segments, startIndex, endIndex)!;
  return {
    window: [result.windowStart, result.windowEnd],
    lines: result.windowLines.map((line) => [line.label, line.start, line.end]),
  };
};

describe("getCaptureWindow", () => {
  it("reaches through one neighboring line of 5 to 10 seconds", () => {
    expect(summarize(lines([20, 27], [27, 30], [30, 36]), 1)).toEqual({
      window: [20, 36],
      lines: [["−1", 20, 27], ["1", 27, 30], ["+1", 30, 36]],
    });
  });

  it("goes only 10 seconds into a long line", () => {
    expect(summarize(lines([0, 27], [27, 30], [30, 60]), 1)).toEqual({
      window: [17, 40],
      lines: [["−1", 17, 27], ["1", 27, 30], ["+1", 30, 40]],
    });
  });

  it("adds lines until there are 5 seconds on each side", () => {
    expect(
      summarize(
        lines([10, 20], [20, 24], [24, 27], [27, 30], [30, 33], [33, 36], [36, 38], [38, 50]),
        3,
        4,
      ),
    ).toEqual({
      window: [20, 38],
      lines: [["−2", 20, 24], ["−1", 24, 27], ["1", 27, 30], ["2", 30, 33], ["+1", 33, 36], ["+2", 36, 38]],
    });
  });

  it("counts silence between lines", () => {
    expect(summarize(lines([5, 7], [27, 30], [33, 36]), 1)).toEqual({
      window: [17, 36],
      lines: [["1", 27, 30], ["+1", 33, 36]],
    });
  });

  it("offers 5 seconds past the first and last line, but not before 0", () => {
    expect(summarize(lines([27, 30]), 0).window).toEqual([22, 35]);
    expect(summarize(lines([2, 30]), 0).window).toEqual([0, 35]);
  });

  it("returns null for lines that do not exist", () => {
    expect(getCaptureWindow([], 0, 0)).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { ROUTINE_SLOTS, dayNumber, routineSlotForDay } from "./journey.ts";

describe("routine tracker", () => {
  it("has 28 daily and 8 weekly check-ins", () => {
    expect(ROUTINE_SLOTS).toHaveLength(36);
    expect(ROUTINE_SLOTS[ROUTINE_SLOTS.length - 1]).toBe("w12");
  });

  it("maps programme days to the right check-in", () => {
    expect(routineSlotForDay(0)).toBeNull();
    expect(routineSlotForDay(1)).toBe("d1");
    expect(routineSlotForDay(28)).toBe("d28");
    expect(routineSlotForDay(29)).toBe("w5");
    expect(routineSlotForDay(35)).toBe("w5");
    expect(routineSlotForDay(84)).toBe("w12");
    expect(routineSlotForDay(85)).toBeNull();
  });

  it("counts calendar days with the start date as day 1, across month and DST boundaries", () => {
    expect(dayNumber("2026-03-01", "2026-03-01")).toBe(1);
    expect(dayNumber("2026-02-27", "2026-03-02")).toBe(4);
    expect(dayNumber("2026-03-28", "2026-03-30")).toBe(3);
    expect(dayNumber("2026-03-05", "2026-03-04")).toBe(0);
  });
});

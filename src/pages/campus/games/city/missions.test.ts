import { describe, expect, it } from "vitest";
import { buildCity, pushOut } from "./city-map.ts";
import { planMissions, splitAssignments, warningsFrom } from "./missions.ts";

const city = buildCity();

describe("Purpose City missions", () => {
  it("splits written assignments into separate tasks", () => {
    expect(splitAssignments("1. Teach youth\n2. Write books\n3. Host a podcast")).toEqual(["Teach youth", "Write books", "Host a podcast"]);
    expect(splitAssignments("Mentor students; build a school")).toEqual(["Mentor students", "build a school"]);
  });
  it("sends a teacher to Academy Hall first and ends at Purpose Tower", () => {
    const plan = planMissions({ calling: "Teacher and mentor of young people", purpose: "Raise a generation" }, city.landmarks);
    expect(plan.missions[0].targetName).toBe("Academy Hall");
    expect(plan.missions.at(-1)?.targetName).toBe("Purpose Tower");
    expect(plan.personal).toBe(true);
  });
  it("gives starter missions without a blueprint", () => {
    const plan = planMissions(null, city.landmarks);
    expect(plan.personal).toBe(false);
    expect(plan.missions.length).toBeGreaterThanOrEqual(5);
  });
  it("uses the player's own destiny warnings", () => {
    expect(warningsFrom({ warning: "Pride, Laziness" })).toEqual(["Pride", "Laziness"]);
  });
});

describe("Purpose City layout", () => {
  it("has ten districts and nothing spawning inside a building", () => {
    expect(city.landmarks).toHaveLength(10);
    expect(city.solids.some((b) => pushOut(city.spawn.x, city.spawn.z, 1.7, b))).toBe(false);
  });
  it("pushes a car out of a wall", () => {
    const out = pushOut(0, 0, 1, { x: 0, z: 0, w: 4, d: 4, h: 5, color: "" });
    expect(out).not.toBeNull();
  });
});

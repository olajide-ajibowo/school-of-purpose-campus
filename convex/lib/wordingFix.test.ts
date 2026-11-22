import { describe, expect, it } from "vitest";
import { fixText } from "../academics/wordingFix.ts";

describe("Stage 5 wording fixes", () => {
  it("corrects the brief's Scripture references without touching correct ones", () => {
    expect(fixText("see John 3:24 and 1 John 3:24")).toBe("see 1 John 3:24 and 1 John 3:24");
    expect(fixText("Scripture tells us in John 4:18 how")).toBe("Scripture tells us in Luke 4:18 how");
    expect(fixText("perfect love, 1 John 4:18")).toBe("perfect love, 1 John 4:18");
    expect(fixText("Matthew 5:3-18 and Matthew 5:13-16")).toBe("Matthew 5:3 and Matthew 5:13-16");
    expect(fixText("Jeremiah 29:11 (AMP): 'For I know")).toBe("Jeremiah 29:11 (NIV): 'For I know");
    expect(fixText("want.\" - Psalm 23:1. NIV.")).toBe("want.\" - Psalm 23:1. KJV.");
  });

  it("fixes Nazirite spelling and the routine outcome", () => {
    expect(fixText("the three Nazarene vows, like the Nazarenes")).toBe("the three Nazirite vows, like the Nazirites");
    expect(fixText("Routine audit complete, 30-day rebuilt routine")).toBe(
      "A routine audit and the first 28 days of a 12-week rebuild",
    );
  });

  it("leaves unrelated text unchanged", () => {
    const s = "Praise God for one hour daily for 30 days.";
    expect(fixText(s)).toBe(s);
  });
});

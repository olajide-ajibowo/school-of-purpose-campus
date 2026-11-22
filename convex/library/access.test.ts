import { describe, expect, it } from "vitest";
import type { Doc } from "../_generated/dataModel";
import { canOpen, canSee } from "./resources.ts";

const item = (access: Doc<"resources">["access"]) => ({ access, published: true, archived: false }) as Doc<"resources">;

describe("library free and Campus Pass items", () => {
  it("free items open for every signed-in member", () => {
    expect(canOpen(item("members"), false, false, false)).toBe(true);
  });
  it("Campus Pass items show to free users but stay locked", () => {
    expect(canSee(item("pass"), false, false)).toBe(true);
    expect(canOpen(item("pass"), false, false, false)).toBe(false);
  });
  it("Campus Pass items open for paid members and staff", () => {
    expect(canOpen(item("pass"), false, false, true)).toBe(true);
    expect(canOpen(item("pass"), true, true, false)).toBe(true);
  });
  it("staff-only items stay hidden from students", () => {
    expect(canSee(item("staff"), false, true)).toBe(false);
  });
});

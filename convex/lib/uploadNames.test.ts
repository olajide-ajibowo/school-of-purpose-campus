import { describe, expect, it } from "vitest";
import { parseUploadName } from "./uploadNames.ts";

describe("parseUploadName", () => {
  it("reads lesson files case-insensitively with - or _", () => {
    expect(parseUploadName("1.1.1-video.mp4")).toEqual({ ok: true, kind: "video", code: "1.1.1", ext: "mp4" });
    expect(parseUploadName("2.3.5_NOTE.TXT")).toEqual({ ok: true, kind: "noteText", code: "2.3.5", ext: "txt" });
    expect(parseUploadName("folder/3.3.1-notes-final draft.pdf")).toEqual({ ok: true, kind: "notePdf", code: "3.3.1", ext: "pdf" });
  });

  it("reads course resources into their slot", () => {
    expect(parseUploadName("1.2-resource-clean-sheet.pdf")).toMatchObject({ ok: true, kind: "resource", code: "1.2", slot: "clean-sheet" });
    expect(parseUploadName("4.4_resource_defence_rubric-v2.pdf")).toMatchObject({ ok: true, slot: "defence-rubric" });
  });

  it("flags wrong types, unknown slots and slots in the wrong course", () => {
    expect(parseUploadName("1.1.1-video.pdf").ok).toBe(false);
    expect(parseUploadName("1.1.1-note.docx").ok).toBe(false);
    expect(parseUploadName("1.2-resource-poster.pdf").ok).toBe(false);
    expect(parseUploadName("1.1-resource-clean-sheet.pdf").ok).toBe(false);
    expect(parseUploadName("intro.mp4")).toMatchObject({ ok: false, code: null });
  });
});

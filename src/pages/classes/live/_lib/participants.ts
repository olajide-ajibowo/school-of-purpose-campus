import type { Participant } from "livekit-client";

export const handUp = (p: Participant) => p.attributes.hand === "up";
export const isLecturer = (p: Participant) => p.attributes.role === "lecturer";

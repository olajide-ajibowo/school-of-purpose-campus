import { query } from "../_generated/server";

// BOWO AI needs the AI_API_KEY secret. Until it is set, the campus shows "Coming soon"
// instead of letting students send messages that cannot be answered.
export function bowoReady(): boolean {
  return !!process.env.AI_API_KEY;
}

export const status = query({
  args: {},
  handler: async () => ({ ready: bowoReady() }),
});

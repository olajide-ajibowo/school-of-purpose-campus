import { query } from "./_generated/server";

// Which extra sign-in options are switched on, so the sign-in page only shows working buttons.
export const providers = query({
  args: {},
  handler: async () => ({ google: !!(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) }),
});

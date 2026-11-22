// Tokens are issued by this backend's own sign-in (convex/auth.ts).
export default {
  providers: [
    {
      domain: process.env.CONVEX_SITE_URL,
      applicationID: "convex",
    },
  ],
};

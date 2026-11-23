import { convexAuth } from "@convex-dev/auth/server";
import { Password } from "@convex-dev/auth/providers/Password";
import { Email } from "@convex-dev/auth/providers/Email";
import Google from "@auth/core/providers/google";
import { ConvexError } from "convex/values";
import type { DataModel, Id } from "./_generated/dataModel";
import { defaultSender, sendEmail } from "./lib/mail.ts";

// Email + password sign-in, run entirely by our own backend (replaces the old Hercules login).
// New accounts confirm their email with an 8-digit code. Students who joined on the old
// platform sign up again with the same email; once the code proves the email is theirs,
// the new login is attached to their existing record, so their progress is kept.

export const normaliseEmail = (raw: unknown): string => String(raw ?? "").trim().toLowerCase();

function code8(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => String(b % 10)).join("");
}

function codeEmail(kind: "verify" | "reset") {
  return Email({
    id: kind === "verify" ? "email-code" : "password-reset-code",
    maxAge: 60 * 20,
    generateVerificationToken: async () => code8(),
    async sendVerificationRequest({ identifier, token }) {
      const subject = kind === "verify" ? `Your School of Purpose code: ${token}` : `Reset your School of Purpose password: ${token}`;
      const lead =
        kind === "verify"
          ? "Use this code to confirm your email and enter the Virtual Campus."
          : "Use this code to choose a new password for the Virtual Campus.";
      await sendEmail({
        from: defaultSender(),
        to: identifier,
        subject,
        text: `${lead}\n\n${token}\n\nThe code works for 20 minutes. If you did not ask for it, you can ignore this email.\n\nSchool of Purpose`,
        html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#2a1740">
          <h2 style="color:#4b1d7a;margin:0 0 12px">${kind === "verify" ? "Confirm your email" : "Reset your password"}</h2>
          <p>${lead}</p>
          <p style="font-size:30px;letter-spacing:6px;font-weight:bold;color:#4b1d7a;margin:18px 0">${token}</p>
          <p style="font-size:12px;color:#6b5a80">The code works for 20 minutes. If you did not ask for it, you can ignore this email.</p>
        </div>`,
      });
    },
  });
}

function checkPassword(password: string) {
  if (password.length < 8) throw new ConvexError({ code: "BAD_REQUEST", message: "Use at least 8 characters for your password." });
}

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    Password<DataModel>({
      id: "password",
      profile(params) {
        const email = normaliseEmail(params.email);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ConvexError({ code: "BAD_REQUEST", message: "Enter a valid email address." });
        const name = typeof params.name === "string" && params.name.trim() ? params.name.trim().slice(0, 80) : undefined;
        return { email, ...(name ? { name } : {}) };
      },
      validatePasswordRequirements: checkPassword,
      verify: codeEmail("verify"),
      reset: codeEmail("reset"),
    }),
    // "Continue with Google" switches on once AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET are set.
    ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET ? [Google] : []),
  ],
  callbacks: {
    async createOrUpdateUser(ctx, args) {
      const email = normaliseEmail(args.profile.email);
      if (args.existingUserId) {
        const userId = args.existingUserId as Id<"users">;
        // The email-code step: the person has just proved they own this email.
        if (args.type === "verification" && email) {
          const legacy = await unclaimedUserWithEmail(ctx, email, userId);
          if (legacy) {
            await ctx.db.patch(legacy, { email, emailVerificationTime: Date.now() });
            // The placeholder made at sign-up has no data yet, so it can go.
            const placeholder = await ctx.db.get(userId);
            if (placeholder && !placeholder.onboardedAt && !placeholder.role) await ctx.db.delete(userId);
            return legacy;
          }
          await ctx.db.patch(userId, { emailVerificationTime: Date.now() });
        }
        return userId;
      }
      // Google has already checked the email, so a Google sign-in joins the account that has it.
      if (args.type === "oauth" && email) {
        const db = ctx.db as unknown as import("./_generated/server").MutationCtx["db"];
        const match = await db.query("users").withIndex("email", (q) => q.eq("email", email)).first();
        if (match) {
          if (!match.emailVerificationTime) await db.patch(match._id, { emailVerificationTime: Date.now() });
          return match._id;
        }
        const name = typeof args.profile.name === "string" ? args.profile.name : undefined;
        return await ctx.db.insert("users", { email, emailVerificationTime: Date.now(), ...(name ? { name } : {}) });
      }
      // A brand-new sign-up. The role is set on first entry to the campus (users.updateCurrentUser).
      const name = typeof args.profile.name === "string" ? args.profile.name : undefined;
      return await ctx.db.insert("users", { email, ...(name ? { name } : {}) });
    },
  },
});

// A record from the old platform with this email that no new login has claimed yet.
async function unclaimedUserWithEmail(
  ctx: { db: import("./_generated/server").MutationCtx["db"] },
  email: string,
  exclude: Id<"users">,
): Promise<Id<"users"> | null> {
  const rows = await ctx.db
    .query("users")
    .withIndex("email", (q) => q.eq("email", email))
    .take(5);
  const candidates = rows.filter((u) => u._id !== exclude && u.tokenIdentifier !== undefined);
  for (const u of candidates) {
    const linked = await ctx.db
      .query("authAccounts")
      .withIndex("userIdAndProvider", (q) => q.eq("userId", u._id))
      .first();
    if (!linked) return u._id;
  }
  return null;
}

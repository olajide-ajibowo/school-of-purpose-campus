import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Checks unfinished Paystack payments. Does nothing (one small read) when none are waiting.
crons.interval("check pending payments", { minutes: 15 }, internal.payments.checkout.checkPending, {});

// Erases accounts 14 days after the student asked for deletion.
crons.daily("erase deleted accounts", { hourUTC: 2, minuteUTC: 17 }, internal.account.deletion.eraseDue, {});

export default crons;

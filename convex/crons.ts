import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Checks unfinished Paystack payments. Does nothing (one small read) when none are waiting.
crons.interval("check pending payments", { minutes: 15 }, internal.payments.checkout.checkPending, {});

export default crons;

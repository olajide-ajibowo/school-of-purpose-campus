import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Checks unfinished Paystack payments. Does nothing (one small read) when none are waiting.
crons.interval("check pending payments", { minutes: 15 }, internal.payments.checkout.checkPending, {});

// Erases accounts 14 days after the student asked for deletion.
crons.daily("erase deleted accounts", { hourUTC: 2, minuteUTC: 17 }, internal.account.deletion.eraseDue, {});

// Welcome series and the Monday Letter (each run keeps the quiet hours and daily email cap).
crons.hourly("engagement emails", { minuteUTC: 7 }, internal.engagement.engine.tick, {});
// Creates next Sunday's Purpose Hour and its reminders.
crons.weekly("schedule Purpose Hour", { dayOfWeek: "monday", hourUTC: 6, minuteUTC: 41 }, internal.engagement.purposeHour.ensureNext, {});

export default crons;

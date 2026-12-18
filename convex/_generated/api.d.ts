/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as chapel_lens from "../chapel/lens.js";
import type * as maintenance_storage from "../maintenance/storage.js";
import type * as vacancies from "../vacancies.js";
import type * as authOptions from "../authOptions.js";
import type * as auth from "../auth.js";
import type * as migration from "../migration.js";
import type * as lib_ai from "../lib/ai.js";
import type * as lib_mail from "../lib/mail.js";
import type * as academics_admission from "../academics/admission.js";
import type * as academics_programmes from "../academics/programmes.js";
import type * as academics_repeat from "../academics/repeat.js";
import type * as academics_catalog from "../academics/catalog.js";
import type * as academics_cohortDates from "../academics/cohortDates.js";
import type * as academics_enrolment from "../academics/enrolment.js";
import type * as academics_interviews from "../academics/interviews.js";
import type * as academics_letters from "../academics/letters.js";
import type * as academics_migrate from "../academics/migrate.js";
import type * as academics_pricing from "../academics/pricing.js";
import type * as academics_structure from "../academics/structure.js";
import type * as academics_uploads from "../academics/uploads.js";
import type * as academics_wordingFix from "../academics/wordingFix.js";
import type * as announcements from "../announcements.js";
import type * as assessments_submissions from "../assessments/submissions.js";
import type * as blueprint from "../blueprint.js";
import type * as blueprintExperience_avatarAction from "../blueprintExperience/avatarAction.js";
import type * as blueprintExperience_experience from "../blueprintExperience/experience.js";
import type * as blueprintExperience_prompt from "../blueprintExperience/prompt.js";
import type * as blueprintExperience_questions from "../blueprintExperience/questions.js";
import type * as bowo_attachments from "../bowo/attachments.js";
import type * as bowo_availability from "../bowo/availability.js";
import type * as bowo_consent from "../bowo/consent.js";
import type * as bowo_conversations from "../bowo/conversations.js";
import type * as bowo_knowledge from "../bowo/knowledge.js";
import type * as bowo_media from "../bowo/media.js";
import type * as bowo_profile from "../bowo/profile.js";
import type * as bowo_prompt from "../bowo/prompt.js";
import type * as bowo_referrals from "../bowo/referrals.js";
import type * as bowo_reply from "../bowo/reply.js";
import type * as bowo_teachings from "../bowo/teachings.js";
import type * as campus_chapel from "../campus/chapel.js";
import type * as campus_devotion from "../campus/devotion.js";
import type * as campus_noticeboard from "../campus/noticeboard.js";
import type * as certificates from "../certificates.js";
import type * as chat_threads from "../chat/threads.js";
import type * as contact from "../contact.js";
import type * as crons from "../crons.js";
import type * as dashboard from "../dashboard.js";
import type * as emails_admissionLetter from "../emails/admissionLetter.js";
import type * as emails_lookup from "../emails/lookup.js";
import type * as emails_receipt from "../emails/receipt.js";
import type * as emails_send from "../emails/send.js";
import type * as exams_attempts from "../exams/attempts.js";
import type * as exams_bulk from "../exams/bulk.js";
import type * as exams_load from "../exams/load.js";
import type * as exams_cleanup from "../exams/cleanup.js";
import type * as exams_generate from "../exams/generate.js";
import type * as exams_marking from "../exams/marking.js";
import type * as exams_staff from "../exams/staff.js";
import type * as games from "../games.js";
import type * as grades_scale from "../grades/scale.js";
import type * as grades_student from "../grades/student.js";
import type * as http from "../http.js";
import type * as insights_overview from "../insights/overview.js";
import type * as journey_capstone from "../journey/capstone.js";
import type * as journey_outcomes from "../journey/outcomes.js";
import type * as journey_pace from "../journey/pace.js";
import type * as journey_routine from "../journey/routine.js";
import type * as journey_tracker from "../journey/tracker.js";
import type * as lib_access from "../lib/access.js";
import type * as lib_examAllowance from "../lib/examAllowance.js";
import type * as lib_attendanceRules from "../lib/attendanceRules.js";
import type * as lib_admission from "../lib/admission.js";
import type * as lib_admissionLetterPdf from "../lib/admissionLetterPdf.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_classWindow from "../lib/classWindow.js";
import type * as lib_curriculum from "../lib/curriculum.js";
import type * as lib_curriculumData from "../lib/curriculumData.js";
import type * as lib_examKinds from "../lib/examKinds.js";
import type * as lib_journey from "../lib/journey.js";
import type * as lib_lessons from "../lib/lessons.js";
import type * as lib_notify from "../lib/notify.js";
import type * as lib_paymentFlow from "../lib/paymentFlow.js";
import type * as lib_payments from "../lib/payments.js";
import type * as lib_planSettings from "../lib/planSettings.js";
import type * as lib_pricing from "../lib/pricing.js";
import type * as lib_programmeCompletion from "../lib/programmeCompletion.js";
import type * as lib_progressCodes from "../lib/progressCodes.js";
import type * as lib_providers_paystack from "../lib/providers/paystack.js";
import type * as lib_providers_types from "../lib/providers/types.js";
import type * as lib_push from "../lib/push.js";
import type * as lib_receiptPdf from "../lib/receiptPdf.js";
import type * as lib_units from "../lib/units.js";
import type * as lib_uploadNames from "../lib/uploadNames.js";
import type * as lib_visibility from "../lib/visibility.js";
import type * as library_resources from "../library/resources.js";
import type * as live_classroom from "../live/classroom.js";
import type * as live_meetingLink from "../live/meetingLink.js";
import type * as live_register from "../live/register.js";
import type * as live_sessions from "../live/sessions.js";
import type * as live_token from "../live/token.js";
import type * as notifications from "../notifications.js";
import type * as payments_admin from "../payments/admin.js";
import type * as payments_certificate from "../payments/certificate.js";
import type * as payments_checkout from "../payments/checkout.js";
import type * as payments_plans from "../payments/plans.js";
import type * as payments_records from "../payments/records.js";
import type * as payments_student from "../payments/student.js";
import type * as progress_compute from "../progress/compute.js";
import type * as progress_overview from "../progress/overview.js";
import type * as progress_standing from "../progress/standing.js";
import type * as progress_streaks from "../progress/streaks.js";
import type * as push_actions from "../push/actions.js";
import type * as push_devices from "../push/devices.js";
import type * as push_reminders from "../push/reminders.js";
import type * as search_global from "../search/global.js";
import type * as seed from "../seed.js";
import type * as handbook from "../handbook.js";
import type * as review_contentFixes from "../review/contentFixes.js";
import type * as review_curriculumExport from "../review/curriculumExport.js";
import type * as review_lessonVideos from "../review/lessonVideos.js";
import type * as tour from "../tour.js";
import type * as engagement_content from "../engagement/content.js";
import type * as engagement_engine from "../engagement/engine.js";
import type * as engagement_letters from "../engagement/letters.js";
import type * as engagement_purposeHour from "../engagement/purposeHour.js";
import type * as rooms_rooms from "../rooms/rooms.js";
import type * as rooms_token from "../rooms/token.js";
import type * as account_deletion from "../account/deletion.js";
import type * as review_moveHerculesFiles from "../review/moveHerculesFiles.js";
import type * as review_siteAudit from "../review/siteAudit.js";
import type * as review_videoHistory from "../review/videoHistory.js";
import type * as settings from "../settings.js";
import type * as square_messages from "../square/messages.js";
import type * as square_posts from "../square/posts.js";
import type * as square_tribes from "../square/tribes.js";
import type * as site_content from "../site/content.js";
import type * as lib_tribes from "../lib/tribes.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  "chapel/lens": typeof chapel_lens;
  "maintenance/storage": typeof maintenance_storage;
  vacancies: typeof vacancies;
  authOptions: typeof authOptions;
  "auth": typeof auth;
  "migration": typeof migration;
  "lib/ai": typeof lib_ai;
  "lib/mail": typeof lib_mail;
  "academics/admission": typeof academics_admission;
  "academics/programmes": typeof academics_programmes;
  "academics/repeat": typeof academics_repeat;
  "academics/catalog": typeof academics_catalog;
  "academics/cohortDates": typeof academics_cohortDates;
  "academics/enrolment": typeof academics_enrolment;
  "academics/interviews": typeof academics_interviews;
  "academics/letters": typeof academics_letters;
  "academics/migrate": typeof academics_migrate;
  "academics/pricing": typeof academics_pricing;
  "academics/structure": typeof academics_structure;
  "academics/uploads": typeof academics_uploads;
  "academics/wordingFix": typeof academics_wordingFix;
  announcements: typeof announcements;
  "assessments/submissions": typeof assessments_submissions;
  blueprint: typeof blueprint;
  "blueprintExperience/avatarAction": typeof blueprintExperience_avatarAction;
  "blueprintExperience/experience": typeof blueprintExperience_experience;
  "blueprintExperience/prompt": typeof blueprintExperience_prompt;
  "blueprintExperience/questions": typeof blueprintExperience_questions;
  "bowo/attachments": typeof bowo_attachments;
  "bowo/availability": typeof bowo_availability;
  "bowo/consent": typeof bowo_consent;
  "bowo/conversations": typeof bowo_conversations;
  "bowo/knowledge": typeof bowo_knowledge;
  "bowo/media": typeof bowo_media;
  "bowo/profile": typeof bowo_profile;
  "bowo/prompt": typeof bowo_prompt;
  "bowo/referrals": typeof bowo_referrals;
  "bowo/reply": typeof bowo_reply;
  "bowo/teachings": typeof bowo_teachings;
  "campus/chapel": typeof campus_chapel;
  "campus/devotion": typeof campus_devotion;
  "campus/noticeboard": typeof campus_noticeboard;
  certificates: typeof certificates;
  "chat/threads": typeof chat_threads;
  contact: typeof contact;
  crons: typeof crons;
  dashboard: typeof dashboard;
  "emails/admissionLetter": typeof emails_admissionLetter;
  "emails/lookup": typeof emails_lookup;
  "emails/receipt": typeof emails_receipt;
  "emails/send": typeof emails_send;
  "exams/attempts": typeof exams_attempts;
  "exams/bulk": typeof exams_bulk;
  "exams/load": typeof exams_load;
  "exams/cleanup": typeof exams_cleanup;
  "exams/generate": typeof exams_generate;
  "exams/marking": typeof exams_marking;
  "exams/staff": typeof exams_staff;
  games: typeof games;
  "grades/scale": typeof grades_scale;
  "grades/student": typeof grades_student;
  http: typeof http;
  "insights/overview": typeof insights_overview;
  "journey/capstone": typeof journey_capstone;
  "journey/outcomes": typeof journey_outcomes;
  "journey/pace": typeof journey_pace;
  "journey/routine": typeof journey_routine;
  "journey/tracker": typeof journey_tracker;
  "lib/access": typeof lib_access;
  "lib/admission": typeof lib_admission;
  "lib/attendanceRules": typeof lib_attendanceRules;
  "lib/examAllowance": typeof lib_examAllowance;
  "lib/admissionLetterPdf": typeof lib_admissionLetterPdf;
  "lib/auth": typeof lib_auth;
  "lib/classWindow": typeof lib_classWindow;
  "lib/curriculum": typeof lib_curriculum;
  "lib/curriculumData": typeof lib_curriculumData;
  "lib/examKinds": typeof lib_examKinds;
  "lib/journey": typeof lib_journey;
  "lib/lessons": typeof lib_lessons;
  "lib/notify": typeof lib_notify;
  "lib/paymentFlow": typeof lib_paymentFlow;
  "lib/payments": typeof lib_payments;
  "lib/planSettings": typeof lib_planSettings;
  "lib/pricing": typeof lib_pricing;
  "lib/programmeCompletion": typeof lib_programmeCompletion;
  "lib/progressCodes": typeof lib_progressCodes;
  "lib/providers/paystack": typeof lib_providers_paystack;
  "lib/providers/types": typeof lib_providers_types;
  "lib/push": typeof lib_push;
  "lib/receiptPdf": typeof lib_receiptPdf;
  "lib/units": typeof lib_units;
  "lib/uploadNames": typeof lib_uploadNames;
  "lib/visibility": typeof lib_visibility;
  "library/resources": typeof library_resources;
  "live/classroom": typeof live_classroom;
  "live/meetingLink": typeof live_meetingLink;
  "live/register": typeof live_register;
  "live/sessions": typeof live_sessions;
  "live/token": typeof live_token;
  notifications: typeof notifications;
  "payments/admin": typeof payments_admin;
  "payments/certificate": typeof payments_certificate;
  "payments/checkout": typeof payments_checkout;
  "payments/plans": typeof payments_plans;
  "payments/records": typeof payments_records;
  "payments/student": typeof payments_student;
  "progress/compute": typeof progress_compute;
  "progress/overview": typeof progress_overview;
  "progress/standing": typeof progress_standing;
  "progress/streaks": typeof progress_streaks;
  "push/actions": typeof push_actions;
  "push/devices": typeof push_devices;
  "push/reminders": typeof push_reminders;
  "search/global": typeof search_global;
  seed: typeof seed;
  handbook: typeof handbook;
  "review/contentFixes": typeof review_contentFixes;
  "review/curriculumExport": typeof review_curriculumExport;
  "review/lessonVideos": typeof review_lessonVideos;
  tour: typeof tour;
  "engagement/content": typeof engagement_content;
  "engagement/engine": typeof engagement_engine;
  "engagement/letters": typeof engagement_letters;
  "engagement/purposeHour": typeof engagement_purposeHour;
  "rooms/rooms": typeof rooms_rooms;
  "rooms/token": typeof rooms_token;
  "account/deletion": typeof account_deletion;
  "review/moveHerculesFiles": typeof review_moveHerculesFiles;
  "review/siteAudit": typeof review_siteAudit;
  "review/videoHistory": typeof review_videoHistory;
  settings: typeof settings;
  "square/messages": typeof square_messages;
  "square/posts": typeof square_posts;
  "square/tribes": typeof square_tribes;
  "site/content": typeof site_content;
  "lib/tribes": typeof lib_tribes;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};

import { defineSchema, defineTable } from "convex/server";
import { authTables } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { accessSourceValidator, accessStatusValidator, pricingValidator } from "./lib/pricing.ts";

export const roleValidator = v.union(
  v.literal("student"),
  v.literal("lecturer"),
  v.literal("admin"),
  v.literal("owner"),
);

export const lessonKindValidator = v.union(
  v.literal("reading"),
  v.literal("video"),
  v.literal("audio"),
  v.literal("slides"),
  v.literal("scripture"),
  v.literal("flowchart"),
  v.literal("worksheet"),
  v.literal("reflection"),
);

export const blueprintStatusValidator = v.union(
  v.literal("draft"),
  v.literal("submitted"),
  v.literal("under_review"),
  v.literal("changes_requested"),
  v.literal("approved"),
  v.literal("rejected"),
);

// Class work = practice on what was taught, assignment = essay or group work, final = end of the whole curriculum.
export const examKindValidator = v.union(v.literal("classwork"), v.literal("assignment"), v.literal("final"));

// Programme courses form the four phases. Electives sit outside them. Archive keeps retired material.
export const courseSectionValidator = v.union(v.literal("programme"), v.literal("electives"), v.literal("archive"));

export const uploadKindValidator = v.union(v.literal("video"), v.literal("noteText"), v.literal("notePdf"), v.literal("resource"));

// The lesson item or resource fields an upload touched, before and after.
export const uploadSnapshotValidator = v.object({
  mediaUrl: v.optional(v.string()),
  // Notes text lives in noteBackups so history rows stay small.
  bodyBackupId: v.optional(v.id("noteBackups")),
  storageId: v.optional(v.id("_storage")),
  fileName: v.optional(v.string()),
  draft: v.optional(v.boolean()),
  unitStatus: v.optional(v.union(v.literal("draft"), v.literal("published"))),
  exists: v.optional(v.boolean()),
});

// Which of the three files a lesson has. Kept on the unit so the progress board never reads lesson bodies.
export const unitFilesValidator = v.object({ video: v.boolean(), noteText: v.boolean(), notePdf: v.boolean() });

export const questionValidator = v.object({
  prompt: v.string(),
  options: v.array(v.string()),
  correctIndex: v.number(),
});

export const itemStatusValidator = v.union(v.literal("not_started"), v.literal("drafted"), v.literal("finalised"));

export const capstoneStatusValidator = v.union(
  v.literal("draft"),
  v.literal("submitted"),
  v.literal("changes_requested"),
  v.literal("reviewed"),
  v.literal("defence_scheduled"),
  v.literal("commissioned"),
);

export default defineSchema({
  // Sign-in tables (sessions, accounts, codes). The users table below replaces the library's own.
  ...authTables,

  users: defineTable({
    // Sign-in id from the old Hercules login. Kept for the record; new accounts have none.
    tokenIdentifier: v.optional(v.string()),
    // Fields the sign-in library reads and writes.
    image: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    role: v.optional(roleValidator),
    // Chapel Leader: may post, edit and remove Chapel devotionals, prayers and teachings, and see
    // how many have read them. Nothing else beyond a normal account.
    chapelLeader: v.optional(v.boolean()),
    // Onboarding. Everything except the terms acceptance is optional.
    displayName: v.optional(v.string()),
    avatarStorageId: v.optional(v.id("_storage")),
    country: v.optional(v.string()),
    interests: v.optional(v.array(v.string())),
    reason: v.optional(v.string()),
    goals: v.optional(v.string()),
    termsAcceptedAt: v.optional(v.string()),
    // Account deletion: set when the student asks; everything is erased 14 days later unless restored.
    deletionRequestedAt: v.optional(v.string()),
    deletionRemoveCertificate: v.optional(v.boolean()),
    onboardedAt: v.optional(v.string()),
    // When the student finished or skipped the welcome tour.
    tourSeenAt: v.optional(v.string()),
    // When the student finished or skipped the "you're admitted" tour (Learn, Lecture Hall, Blueprint).
    admittedTourSeenAt: v.optional(v.string()),
    // Active learning days the student aims for each week (1-7). Defaults to 5 when unset.
    weeklyGoal: v.optional(v.number()),
    bio: v.optional(v.string()),
    // Contact details remembered from the admission form so the next form can be filled in one click.
    phone: v.optional(v.string()),
    whatsapp: v.optional(v.string()),
    // When the student gave explicit consent for BOWO AI to process what they share (NDPA). Cleared on withdrawal.
    bowoConsentAt: v.optional(v.string()),
  })
    .index("by_token", ["tokenIdentifier"])
    .index("email", ["email"])
    .index("phone", ["phone"]),

  // One row: the school's public contact details, edited by admins and shown on Contact and the footer.
  schoolSettings: defineTable({
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    whatsapp: v.optional(v.string()),
    address: v.optional(v.string()),
    rcNumber: v.optional(v.string()),
    // The student handbook (PDF), opened by students once they have final admission.
    handbookStorageId: v.optional(v.id("_storage")),
    handbookFileName: v.optional(v.string()),
    handbookUpdatedAt: v.optional(v.string()),
    // Printed on every certificate: the signatory's signature and the company stamp (transparent PNGs).
    signatureStorageId: v.optional(v.id("_storage")),
    stampStorageId: v.optional(v.id("_storage")),
    signatoryName: v.optional(v.string()),
    signatoryTitle: v.optional(v.string()),
    // Welcome series, Monday Letter and Purpose Hour reminders. Missing means "test":
    // everything goes only to the owner until it is switched to "live".
    engagementMode: v.optional(v.union(v.literal("off"), v.literal("test"), v.literal("live"))),
  }),

  // Every engagement email or push sent, so nobody gets the same one twice and the
  // one-email-every-two-days limit can be kept.
  engagementSends: defineTable({
    userId: v.id("users"),
    key: v.string(),
    channel: v.union(v.literal("email"), v.literal("push")),
    sentAt: v.number(),
  })
    .index("by_user_and_key", ["userId", "key"])
    .index("by_user_and_channel", ["userId", "channel", "sentAt"])
    .index("by_channel_and_sentAt", ["channel", "sentAt"]),

  // The founder's weekly letter, written in the admin area and emailed on Monday morning.
  mondayLetters: defineTable({
    title: v.string(),
    body: v.string(),
    status: v.union(v.literal("draft"), v.literal("scheduled"), v.literal("sending"), v.literal("sent")),
    sendAt: v.optional(v.number()),
    sentCount: v.optional(v.number()),
    authorId: v.id("users"),
    updatedAt: v.number(),
  }).index("by_status_and_sendAt", ["status", "sendAt"]),

  // The website guide video, one per language (en, yo, ig, fr, es), shown on Help, Welcome, Admissions and the home page.
  tourVideos: defineTable({
    lang: v.string(),
    videoId: v.id("_storage"),
    posterId: v.optional(v.id("_storage")),
    updatedAt: v.string(),
  }).index("by_lang", ["lang"]),

  // Website wording and pictures changed by admins. Missing keys use the text built into the page.
  siteContent: defineTable({
    key: v.string(),
    text: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
    updatedAt: v.string(),
    updatedBy: v.optional(v.string()),
  }).index("by_key", ["key"]),

  programmes: defineTable({
    title: v.string(),
    description: v.string(),
    isPublished: v.boolean(),
    tuition: v.optional(v.number()),
    // Archived programmes are kept for the record but never shown to students.
    archived: v.optional(v.boolean()),
    // How students get access and what it costs. Missing means free, 13 weeks.
    pricing: v.optional(pricingValidator),
    // What the certificate costs once the programme is complete, in kobo and cents. Missing or 0 = free.
    certificateFee: v.optional(v.object({ ngn: v.number(), usd: v.number() })),
  }),

  courses: defineTable({
    programmeId: v.id("programmes"),
    level: v.number(),
    order: v.number(),
    title: v.string(),
    description: v.string(),
    outcome: v.string(),
    source: v.string(),
    // New-curriculum courses carry a code like "2.3". Older courses have none.
    code: v.optional(v.string()),
    // Draft courses are hidden from students until the school publishes them.
    draft: v.optional(v.boolean()),
    section: v.optional(courseSectionValidator),
  }).index("by_programme", ["programmeId"]),

  // A curriculum lesson (e.g. 1.1.1). Students study it as two items in `lessons`: the video and the notes.
  units: defineTable({
    courseId: v.id("courses"),
    code: v.string(),
    title: v.string(),
    order: v.number(),
    worksheet: v.boolean(),
    learn: v.string(),
    books: v.array(v.object({ book: v.optional(v.string()), ref: v.string() })),
    // pending = the school has not approved this verse yet. Shown to staff only.
    scriptures: v.array(v.object({ ref: v.string(), pending: v.boolean() })),
    status: v.union(v.literal("draft"), v.literal("published")),
    files: v.optional(unitFilesValidator),
  })
    .index("by_course", ["courseId"])
    .index("by_code", ["code"]),

  phases: defineTable({
    level: v.number(),
    name: v.string(),
    tagline: v.string(),
    intro: v.string(),
  }).index("by_level", ["level"]),

  // The school's books, so "From the books" can show full names and a link to buy each one.
  books: defineTable({
    abbr: v.string(),
    title: v.string(),
    url: v.optional(v.string()),
  }).index("by_abbr", ["abbr"]),

  // Snapshots of curriculum data taken before any restructure, so nothing can be lost.
  curriculumBackups: defineTable({
    label: v.string(),
    createdAt: v.string(),
    counts: v.record(v.string(), v.number()),
    data: v.string(),
  }),

  // Files that belong to a whole course (clean sheet, sample blueprint, routine audit, defence rubric).
  courseResources: defineTable({
    courseId: v.id("courses"),
    slot: v.string(),
    fileName: v.string(),
    storageId: v.id("_storage"),
    url: v.string(),
    status: v.union(v.literal("draft"), v.literal("published")),
  }).index("by_course", ["courseId"]),

  // One Confirm on the Curriculum Uploads page. Each saved file inside it is an uploadVersion.
  uploadBatches: defineTable({
    authorId: v.id("users"),
    createdAt: v.string(),
  }),

  noteBackups: defineTable({ text: v.string() }),

  // What a file changed, so it can be undone. Old files are never deleted.
  uploadVersions: defineTable({
    batchId: v.id("uploadBatches"),
    courseId: v.id("courses"),
    code: v.string(),
    kind: uploadKindValidator,
    fileName: v.string(),
    size: v.number(),
    lessonId: v.optional(v.id("lessons")),
    resourceId: v.optional(v.id("courseResources")),
    before: uploadSnapshotValidator,
    after: uploadSnapshotValidator,
    createdAt: v.string(),
    undoneAt: v.optional(v.string()),
  })
    .index("by_batch", ["batchId"])
    .index("by_code", ["code"]),

  lessons: defineTable({
    courseId: v.id("courses"),
    order: v.number(),
    title: v.string(),
    kind: lessonKindValidator,
    body: v.string(),
    mediaUrl: v.optional(v.string()),
    steps: v.optional(v.array(v.string())),
    unitId: v.optional(v.id("units")),
    draft: v.optional(v.boolean()),
    // Preview lessons open to anyone signed in, even in paid or Campus Pass programmes.
    isPreview: v.optional(v.boolean()),
  }).index("by_course", ["courseId"]),

  cohorts: defineTable({
    programmeId: v.id("programmes"),
    name: v.string(),
    startDate: v.string(),
    endDate: v.string(),
    capacity: v.number(),
    isOpen: v.boolean(),
    // When true, a student must finish each lesson before the next one opens.
    lessonsInOrder: v.optional(v.boolean()),
    // Length of this intake. Missing means the programme's length.
    durationWeeks: v.optional(v.number()),
  })
    .index("by_programme", ["programmeId"])
    .index("by_isOpen", ["isOpen"]),

  enrolments: defineTable({
    userId: v.id("users"),
    cohortId: v.id("cohorts"),
    programmeId: v.id("programmes"),
    status: v.union(
      v.literal("pending"),
      v.literal("active"),
      v.literal("completed"),
      v.literal("withdrawn"),
    ),
    // Payment side of the place. Missing (older enrolments) counts as active.
    accessStatus: v.optional(accessStatusValidator),
    source: v.optional(accessSourceValidator),
    // An unpaid reserved place is released after this time.
    paymentDueAt: v.optional(v.string()),
    // A part-paid student keeps access until this time.
    graceUntil: v.optional(v.string()),
    // Fixed when the first payment succeeds, so later instalments always add up to the same fee.
    feeTotal: v.optional(v.number()),
    feeCurrency: v.optional(v.union(v.literal("NGN"), v.literal("USD"))),
    feeParts: v.optional(v.number()),
    partsPaid: v.optional(v.number()),
    firstPaidAt: v.optional(v.string()),
    nextPartDueAt: v.optional(v.string()),
    // Why the place ended, e.g. "Admission withdrawn" or "Repeating with Cohort 2".
    closedReason: v.optional(v.string()),
  })
    .index("by_user", ["userId"])
    .index("by_cohort", ["cohortId"])
    .index("by_user_and_cohort", ["userId", "cohortId"]),

  // Discount codes. Fixed amounts are in kobo.
  coupons: defineTable({
    code: v.string(),
    kind: v.union(v.literal("percent"), v.literal("fixed")),
    value: v.number(),
    maxUses: v.optional(v.number()),
    uses: v.number(),
    expiresAt: v.optional(v.string()),
    // Empty means every programme.
    programmeIds: v.array(v.id("programmes")),
    active: v.boolean(),
    createdAt: v.string(),
  }).index("by_code", ["code"]),

  // Every manual change to a student's access (scholarship, bank transfer, removal), kept as a record.
  accessGrants: defineTable({
    enrolmentId: v.id("enrolments"),
    userId: v.id("users"),
    action: v.union(v.literal("grant"), v.literal("revoke")),
    source: v.optional(accessSourceValidator),
    reason: v.string(),
    amount: v.optional(v.number()),
    proofStorageId: v.optional(v.id("_storage")),
    proofName: v.optional(v.string()),
    byUserId: v.id("users"),
    byName: v.string(),
    createdAt: v.string(),
  })
    .index("by_enrolment", ["enrolmentId"])
    .index("by_createdAt", ["createdAt"]),

  // One row per payment attempt. Amounts in the smallest unit (kobo or cents).
  payments: defineTable({
    userId: v.id("users"),
    offeringType: v.union(v.literal("programme"), v.literal("pass"), v.literal("addon"), v.literal("certificate")),
    offeringId: v.optional(v.string()),
    programmeId: v.optional(v.id("programmes")),
    cohortId: v.optional(v.id("cohorts")),
    enrolmentId: v.optional(v.id("enrolments")),
    provider: v.union(v.literal("paystack"), v.literal("offline")),
    reference: v.string(),
    amount: v.number(),
    currency: v.union(v.literal("NGN"), v.literal("USD")),
    status: v.union(v.literal("pending"), v.literal("success"), v.literal("failed"), v.literal("abandoned"), v.literal("refunded")),
    kind: v.union(v.literal("oneOff"), v.literal("instalment"), v.literal("subscription"), v.literal("donation")),
    instalmentNumber: v.optional(v.number()),
    couponCode: v.optional(v.string()),
    paidAt: v.optional(v.string()),
    providerData: v.optional(v.object({
      reference: v.optional(v.string()),
      channel: v.optional(v.string()),
      last4: v.optional(v.string()),
      paidAt: v.optional(v.string()),
      fees: v.optional(v.number()),
    })),
    // The whole fee and how many parts it is split into (set on part 1).
    planTotal: v.optional(v.number()),
    partsTotal: v.optional(v.number()),
    // Paystack's answer did not match what we expected; staff must check it before access opens.
    needsReview: v.optional(v.boolean()),
    reviewNote: v.optional(v.string()),
    receiptPdfId: v.optional(v.id("_storage")),
    receiptEmailedAt: v.optional(v.string()),
    // Recorded by staff after sending the money back from Paystack or the bank.
    refundedAt: v.optional(v.string()),
    refundNote: v.optional(v.string()),
    refundedByName: v.optional(v.string()),
    createdAt: v.string(),
  })
    .index("by_reference", ["reference"])
    .index("by_user", ["userId"])
    .index("by_enrolment", ["enrolmentId"])
    .index("by_createdAt", ["createdAt"])
    .index("by_status_and_createdAt", ["status", "createdAt"]),

  // One row: Campus Pass prices and rules set in the Staff portal. Missing fields use the defaults.
  planSettings: defineTable({
    monthlyNgn: v.optional(v.number()),
    termNgn: v.optional(v.number()),
    annualNgn: v.optional(v.number()),
    graceDays: v.optional(v.number()),
    bowoFreePerMonth: v.optional(v.number()),
    bowoPassPerDay: v.optional(v.number()),
    foundingCap: v.optional(v.number()),
    foundingLockMonths: v.optional(v.number()),
    certificateMinMonths: v.optional(v.number()),
  }),

  // Campus Pass subscriptions (filled in when the Campus Pass stage is built).
  subscriptions: defineTable({
    userId: v.id("users"),
    payerUserId: v.optional(v.id("users")),
    planCode: v.string(),
    subscriptionCode: v.optional(v.string()),
    emailToken: v.optional(v.string()),
    status: v.union(v.literal("active"), v.literal("nonRenewing"), v.literal("pastDue"), v.literal("paused"), v.literal("cancelled")),
    currentPeriodEnd: v.string(),
    consecutivePaidMonths: v.number(),
    foundingMember: v.boolean(),
    priceLockedUntil: v.optional(v.string()),
    pausesUsedThisYear: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"])
    .index("by_foundingMember", ["foundingMember"])
    .index("by_subscriptionCode", ["subscriptionCode"]),

  // The admission form a student fills in before joining a cohort. One per student per cohort.
  admissionApplications: defineTable({
    userId: v.id("users"),
    cohortId: v.id("cohorts"),
    programmeId: v.id("programmes"),
    fullName: v.string(),
    email: v.string(),
    phone: v.string(),
    whatsapp: v.string(),
    country: v.string(),
    occupation: v.optional(v.string()),
    church: v.optional(v.string()),
    howHeard: v.optional(v.string()),
    otherInfo: v.optional(v.string()),
    // Each agreement must be ticked; the time it was accepted is kept as a record.
    agreedAt: v.string(),
    // Under-18 applicants (NDPA s.31): the parent or guardian who consented. Unset on older forms.
    isAdult: v.optional(v.boolean()),
    guardian: v.optional(v.object({ name: v.string(), phone: v.string(), email: v.optional(v.string()), consentAt: v.string() })),
    // submitted = waiting for an admin; approved = provisional admission (enrolled, provisional letter, interview pending);
    // admitted = final admission after the interview, final letter issued.
    // withdrawn = the school took back a provisional or final admission.
    status: v.union(v.literal("submitted"), v.literal("approved"), v.literal("admitted"), v.literal("declined"), v.literal("withdrawn")),
    decidedAt: v.optional(v.string()),
    decidedByName: v.optional(v.string()),
    admittedAt: v.optional(v.string()),
    admittedByName: v.optional(v.string()),
    declineReason: v.optional(v.string()),
    withdrawnAt: v.optional(v.string()),
    withdrawnByName: v.optional(v.string()),
    withdrawReason: v.optional(v.string()),
    // How many times the person sent the form again after a decline or withdrawal.
    reapplications: v.optional(v.number()),
    reappliedAt: v.optional(v.string()),
    // Set when a student who did not pass asks to repeat the classes with this cohort.
    repeatOf: v.optional(v.id("enrolments")),
  })
    .index("by_user_and_cohort", ["userId", "cohortId"])
    .index("by_cohort", ["cohortId"])
    .index("by_status", ["status"]),

  // The admission letter issued automatically when an admin approves a form.
  admissionLetters: defineTable({
    applicationId: v.id("admissionApplications"),
    userId: v.id("users"),
    // Letters issued before this field existed were given at approval, so they count as provisional.
    kind: v.optional(v.union(v.literal("provisional"), v.literal("final"))),
    code: v.string(),
    fullName: v.string(),
    email: v.string(),
    programmeTitle: v.string(),
    cohortName: v.string(),
    startDate: v.string(),
    endDate: v.string(),
    issuedAt: v.string(),
    signerName: v.string(),
    signatureId: v.optional(v.id("_storage")),
    stampId: v.optional(v.id("_storage")),
    // Filled in once the PDF has been created on the server.
    pdfId: v.optional(v.id("_storage")),
    emailedAt: v.optional(v.string()),
    emailError: v.optional(v.string()),
    // Set when the admission is declined or withdrawn; the verify page then shows the letter as no longer valid.
    revokedAt: v.optional(v.string()),
  })
    .index("by_application", ["applicationId"])
    .index("by_code", ["code"]),

  // Admission interview times an admin offers for a cohort. Each slot is for one student.
  interviewSlots: defineTable({
    cohortId: v.id("cohorts"),
    startsAt: v.string(),
    durationMinutes: v.number(),
    // Meeting link or place, shown to the student once they book.
    location: v.optional(v.string()),
  }).index("by_cohort_and_startsAt", ["cohortId", "startsAt"]),

  interviewBookings: defineTable({
    slotId: v.id("interviewSlots"),
    cohortId: v.id("cohorts"),
    userId: v.id("users"),
    // Meeting link staff shared with this one person. Overrides the slot location.
    link: v.optional(v.string()),
    sharedAt: v.optional(v.string()),
  })
    .index("by_slot", ["slotId"])
    .index("by_user", ["userId"])
    .index("by_user_and_cohort", ["userId", "cohortId"])
    .index("by_cohort", ["cohortId"]),

  sessions: defineTable({
    cohortId: v.id("cohorts"),
    courseId: v.optional(v.id("courses")),
    title: v.string(),
    lecturerName: v.string(),
    startsAt: v.string(),
    durationMin: v.number(),
    notes: v.optional(v.string()),
    meetingUrl: v.optional(v.string()),
    // Link to the recording of the class (Zoom cloud recording, YouTube and so on), added afterwards.
    recordingUrl: v.optional(v.string()),
  }).index("by_cohort_and_startsAt", ["cohortId", "startsAt"]),

  attendance: defineTable({
    sessionId: v.id("sessions"),
    userId: v.id("users"),
    joinedAt: v.string(),
    // "link": the student tapped Join; "marked": the row was created by whoever took the register.
    joinedVia: v.optional(v.union(v.literal("link"), v.literal("marked"))),
    mode: v.optional(v.union(
      v.literal("camera"),
      v.literal("avatar"),
      v.literal("audio"),
    )),
    // Set by the lecturer; a self-joined row with no status counts as present.
    status: v.optional(v.union(v.literal("present"), v.literal("late"), v.literal("absent"), v.literal("excused"))),
    // Lecturer rating of class participation, 0 to 100.
    participation: v.optional(v.number()),
    markedBy: v.optional(v.id("users")),
  })
    .index("by_session", ["sessionId"])
    .index("by_user_and_session", ["userId", "sessionId"]),

  // Extra exam attempts for a student who is repeating the classes, so the new cohort starts afresh.
  examAllowances: defineTable({
    userId: v.id("users"),
    examId: v.id("exams"),
    extra: v.number(),
  }).index("by_user_and_exam", ["userId", "examId"]),

  // Students appointed by staff to take the register for their cohort's classes.
  classReps: defineTable({
    cohortId: v.id("cohorts"),
    userId: v.id("users"),
    addedBy: v.id("users"),
  })
    .index("by_cohort", ["cohortId"])
    .index("by_user", ["userId"])
    .index("by_user_and_cohort", ["userId", "cohortId"]),

  // Questions students ask during a live class, kept so the lecturer can answer them in order.
  classQuestions: defineTable({
    sessionId: v.id("sessions"),
    userId: v.id("users"),
    text: v.string(),
    answered: v.boolean(),
  }).index("by_session", ["sessionId"]),

  classRecordings: defineTable({
    sessionId: v.id("sessions"),
    storageId: v.id("_storage"),
    recordedBy: v.id("users"),
    durationSec: v.number(),
    size: v.number(),
    recordedAt: v.string(),
  }).index("by_session", ["sessionId"]),

  assessments: defineTable({
    courseId: v.id("courses"),
    title: v.string(),
    kind: v.union(
      v.literal("quiz"),
      v.literal("assignment"),
      v.literal("reflection"),
    ),
    instructions: v.string(),
    passMark: v.number(),
    questions: v.optional(v.array(questionValidator)),
  }).index("by_course", ["courseId"]),

  submissions: defineTable({
    assessmentId: v.id("assessments"),
    userId: v.id("users"),
    answers: v.optional(v.array(v.number())),
    text: v.optional(v.string()),
    status: v.union(v.literal("submitted"), v.literal("graded")),
    score: v.optional(v.number()),
    passed: v.optional(v.boolean()),
    feedback: v.optional(v.string()),
    submittedAt: v.string(),
  })
    .index("by_assessment", ["assessmentId"])
    .index("by_user", ["userId"])
    .index("by_user_and_assessment", ["userId", "assessmentId"])
    .index("by_status", ["status"]),

  lessonProgress: defineTable({
    userId: v.id("users"),
    lessonId: v.id("lessons"),
    courseId: v.id("courses"),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_lesson", ["userId", "lessonId"]),

  blueprints: defineTable({
    userId: v.id("users"),
    items: v.record(v.string(), v.string()),
    updatedAt: v.string(),
    // Rows created before the review workflow have no status and count as drafts.
    status: v.optional(blueprintStatusValidator),
    version: v.optional(v.number()),
    feedback: v.optional(v.string()),
    reviewerName: v.optional(v.string()),
    // Tracker status per item. Missing = worked out from the text (empty = not started, text = drafted).
    itemStatus: v.optional(v.record(v.string(), itemStatusValidator)),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"]),

  // A student's answer to a course Outcome task (e.g. 1.3 pursuit plan). One per student per course.
  outcomeSubmissions: defineTable({
    userId: v.id("users"),
    courseCode: v.string(),
    text: v.string(),
    fileId: v.optional(v.id("_storage")),
    fileName: v.optional(v.string()),
    // Private tasks (2.2, 3.5) stay hidden from staff unless the student shares them.
    sharedWithLecturer: v.boolean(),
    signedName: v.optional(v.string()),
    signedDate: v.optional(v.string()),
    partnerName: v.optional(v.string()),
    sharedPostId: v.optional(v.id("squarePosts")),
    submittedAt: v.optional(v.string()),
    updatedAt: v.string(),
    feedback: v.optional(v.string()),
    reviewerName: v.optional(v.string()),
  })
    .index("by_user_and_course", ["userId", "courseCode"])
    .index("by_course", ["courseCode"]),

  // Routine tracker (course 3.3). Slot is "d1".."d28" or "w5".."w12".
  routinePlans: defineTable({
    userId: v.id("users"),
    startDate: v.string(),
  }).index("by_user", ["userId"]),

  routineCheckins: defineTable({
    userId: v.id("users"),
    slot: v.string(),
    kept: v.boolean(),
    note: v.string(),
    at: v.string(),
  }).index("by_user_and_slot", ["userId", "slot"]),

  // Admin-editable prompt per routine slot. Missing slots use the built-in default.
  routinePrompts: defineTable({
    slot: v.string(),
    prompt: v.string(),
  }).index("by_slot", ["slot"]),

  // Capstone (course 4.4): portfolio, five-proof review, defence and commissioning.
  capstones: defineTable({
    userId: v.id("users"),
    status: capstoneStatusValidator,
    cleanSheetId: v.optional(v.id("_storage")),
    cleanSheetName: v.optional(v.string()),
    note: v.optional(v.string()),
    submittedAt: v.optional(v.string()),
    // Snapshot of the 13 items and launch plan at submission, so the review matches what was sent.
    items: v.optional(v.record(v.string(), v.string())),
    launchPlan: v.optional(v.string()),
    proofs: v.optional(v.array(v.object({ met: v.boolean(), feedback: v.string() }))),
    overallFeedback: v.optional(v.string()),
    reviewerId: v.optional(v.id("users")),
    reviewerName: v.optional(v.string()),
    defenceAt: v.optional(v.string()),
    defenceUrl: v.optional(v.string()),
    commissionedAt: v.optional(v.string()),
    certificateCode: v.optional(v.string()),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"]),

  blueprintVersions: defineTable({
    blueprintId: v.id("blueprints"),
    version: v.number(),
    items: v.record(v.string(), v.string()),
    submittedAt: v.string(),
    outcome: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("changes_requested"),
      v.literal("rejected"),
    ),
    feedback: v.optional(v.string()),
    reviewerName: v.optional(v.string()),
    reviewedAt: v.optional(v.string()),
  }).index("by_blueprint", ["blueprintId"]),

  blueprintApprovals: defineTable({
    blueprintId: v.id("blueprints"),
    versionId: v.id("blueprintVersions"),
    code: v.string(),
    studentName: v.string(),
    lecturerName: v.string(),
    approvedAt: v.string(),
    version: v.number(),
    signatureId: v.optional(v.id("_storage")),
    stampId: v.optional(v.id("_storage")),
  })
    .index("by_code", ["code"])
    .index("by_version", ["versionId"]),

  staffAssets: defineTable({
    kind: v.union(v.literal("signature"), v.literal("stamp")),
    userId: v.id("users"),
    storageId: v.id("_storage"),
  }).index("by_kind_and_user", ["kind", "userId"]),

  announcements: defineTable({
    title: v.string(),
    body: v.string(),
    createdAt: v.string(),
  }),

  devotions: defineTable({
    title: v.string(),
    scripture: v.string(),
    body: v.string(),
    publishedAt: v.string(),
    // Older rows have no kind and are shown as devotionals.
    kind: v.optional(
      v.union(v.literal("devotional"), v.literal("prayer"), v.literal("teaching"), v.literal("bible")),
    ),
    // Audio Bible study episodes (Bowo Bible Project).
    audioId: v.optional(v.id("_storage")),
    book: v.optional(v.string()),
    seq: v.optional(v.number()),
  })
    .searchIndex("search_body", { searchField: "body" })
    .index("by_title", ["title"]),

  // Olajide's "Purpose Lens" notes on Bible verses, shown first in the Chapel's verse study.
  purposeNotes: defineTable({
    osis: v.string(),
    chapter: v.number(),
    verse: v.number(),
    body: v.string(),
    authorId: v.id("users"),
    updatedAt: v.string(),
  }).index("by_osis_and_chapter", ["osis", "chapter"]),

  devotionNotes: defineTable({
    userId: v.id("users"),
    devotionId: v.id("devotions"),
    note: v.string(),
    updatedAt: v.string(),
  }).index("by_user_and_devotion", ["userId", "devotionId"]),

  canteenNotices: defineTable({
    kind: v.union(v.literal("notice"), v.literal("prompt")),
    title: v.string(),
    body: v.string(),
    authorId: v.id("users"),
  }),

  canteenPolls: defineTable({
    question: v.string(),
    options: v.array(v.string()),
    open: v.boolean(),
    authorId: v.id("users"),
  }).index("by_open", ["open"]),

  canteenVotes: defineTable({
    pollId: v.id("canteenPolls"),
    userId: v.id("users"),
    optionIndex: v.number(),
  })
    .index("by_poll", ["pollId"])
    .index("by_poll_and_user", ["pollId", "userId"]),

  accommodationListings: defineTable({
    ownerId: v.id("users"),
    title: v.string(),
    description: v.string(),
    location: v.string(),
    // Free text as entered by the owner, e.g. a monthly rent. Never invented by the app.
    price: v.string(),
    contact: v.string(),
    status: v.union(v.literal("pending"), v.literal("approved"), v.literal("rejected")),
    reviewNote: v.optional(v.string()),
  })
    .index("by_status", ["status"])
    .index("by_owner", ["ownerId"]),

  devotionReads: defineTable({
    userId: v.id("users"),
    devotionId: v.id("devotions"),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_devotion", ["userId", "devotionId"])
    .index("by_devotion", ["devotionId"]),

  hostels: defineTable({
    name: v.string(),
    description: v.string(),
    createdBy: v.id("users"),
  }),

  hostelMembers: defineTable({
    hostelId: v.id("hostels"),
    userId: v.id("users"),
  })
    .index("by_hostel", ["hostelId"])
    .index("by_user", ["userId"])
    .index("by_user_and_hostel", ["userId", "hostelId"]),

  hostelPosts: defineTable({
    hostelId: v.id("hostels"),
    userId: v.id("users"),
    authorName: v.string(),
    text: v.string(),
    createdAt: v.string(),
  }).index("by_hostel", ["hostelId"]),

  canteenSeats: defineTable({
    weekKey: v.string(),
    userId: v.id("users"),
    status: v.union(v.literal("waiting"), v.literal("paired")),
    partnerId: v.optional(v.id("users")),
  })
    .index("by_week_and_user", ["weekKey", "userId"])
    .index("by_week_and_status", ["weekKey", "status"]),

  certificates: defineTable({
    userId: v.id("users"),
    programmeId: v.id("programmes"),
    code: v.string(),
    studentName: v.string(),
    programmeTitle: v.string(),
    issuedAt: v.string(),
    // "commissioned" = the capstone sign-off certificate. Missing = programme completion.
    kind: v.optional(v.literal("commissioned")),
    cohortName: v.optional(v.string()),
    paymentId: v.optional(v.id("payments")),
  })
    .index("by_code", ["code"])
    .index("by_user", ["userId"]),

  resources: defineTable({
    title: v.string(),
    description: v.string(),
    kind: v.union(v.literal("pdf"), v.literal("ebook"), v.literal("note"), v.literal("article"), v.literal("video"), v.literal("audio"), v.literal("link")),
    category: v.string(),
    author: v.optional(v.string()),
    coverStorageId: v.optional(v.id("_storage")),
    // members = free for any signed-in student, pass = paid members (Campus Pass or paid place),
    // enrolled = active enrolment needed, staff = lecturers and admins only
    access: v.optional(v.union(v.literal("members"), v.literal("pass"), v.literal("enrolled"), v.literal("staff"))),
    archived: v.optional(v.boolean()),
    published: v.boolean(),
    // Either an uploaded file or an external link, never both required.
    storageId: v.optional(v.id("_storage")),
    url: v.optional(v.string()),
    createdBy: v.id("users"),
  })
    .index("by_published", ["published"])
    .index("by_published_and_kind", ["published", "kind"])
    .searchIndex("search_title", { searchField: "title", filterFields: ["published", "kind"] }),

  resourceBookmarks: defineTable({
    userId: v.id("users"),
    resourceId: v.id("resources"),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_resource", ["userId", "resourceId"]),

  resourceProgress: defineTable({
    userId: v.id("users"),
    resourceId: v.id("resources"),
    percent: v.number(),
    updatedAt: v.string(),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_resource", ["userId", "resourceId"]),

  squarePosts: defineTable({
    authorId: v.id("users"),
    body: v.string(),
    likeCount: v.number(),
    commentCount: v.number(),
    hidden: v.boolean(),
  })
    .index("by_hidden", ["hidden"])
    .index("by_author", ["authorId"])
    .searchIndex("search_body", { searchField: "body", filterFields: ["hidden"] }),

  // Tribes: groups of people with similar purpose, calling and assignment.
  // Purpose Rooms: live audio rooms (Clubhouse-style) run on LiveKit. Staff host campus rooms; tribe elders host tribe rooms.
  audioRooms: defineTable({
    title: v.string(),
    description: v.optional(v.string()),
    hostId: v.id("users"),
    hostName: v.string(),
    // Set for a room only that tribe's members (and staff) can enter.
    tribeId: v.optional(v.id("tribes")),
    status: v.union(v.literal("scheduled"), v.literal("live"), v.literal("ended")),
    startsAt: v.string(),
    startedAt: v.optional(v.string()),
    endedAt: v.optional(v.string()),
    // Besides the host, who may speak. Everyone else listens.
    speakerIds: v.array(v.id("users")),
    createdAt: v.string(),
  })
    .index("by_status_and_startsAt", ["status", "startsAt"]),

  audioRoomHands: defineTable({
    roomId: v.id("audioRooms"),
    userId: v.id("users"),
    name: v.string(),
    raisedAt: v.string(),
  })
    .index("by_room", ["roomId"])
    .index("by_room_and_user", ["roomId", "userId"]),

  // Who joined which room, for safety and attendance.
  audioRoomJoins: defineTable({
    roomId: v.id("audioRooms"),
    userId: v.id("users"),
    joinedAt: v.string(),
  }).index("by_room", ["roomId"]),

  tribes: defineTable({
    name: v.string(),
    sphere: v.string(),
    description: v.string(),
    // Words looked for in a member's blueprint when they allow automatic matching.
    keywords: v.array(v.string()),
    memberCount: v.number(),
    archived: v.boolean(),
    createdAt: v.string(),
  }).index("by_archived", ["archived"]),

  tribeMembers: defineTable({
    tribeId: v.id("tribes"),
    userId: v.id("users"),
    via: v.union(v.literal("auto"), v.literal("manual")),
    joinedAt: v.string(),
    // Elders shepherd the tribe: set challenges, pin posts, welcome people.
    role: v.optional(v.literal("elder")),
    // Accountability circle number inside the tribe (up to 5 people each).
    circle: v.optional(v.number()),
  })
    .index("by_tribe", ["tribeId"])
    .index("by_tribe_and_circle", ["tribeId", "circle"])
    .index("by_user", ["userId"])
    .index("by_tribe_and_user", ["tribeId", "userId"]),

  tribePosts: defineTable({
    tribeId: v.id("tribes"),
    authorId: v.id("users"),
    body: v.string(),
    hidden: v.boolean(),
    pinned: v.optional(v.boolean()),
  })
    .index("by_tribe_and_hidden", ["tribeId", "hidden"])
    .index("by_author", ["authorId"]),

  // A tribe's challenge for one week (weekStart is the Monday, YYYY-MM-DD). Missing weeks use a built-in one.
  tribeChallenges: defineTable({
    tribeId: v.id("tribes"),
    weekStart: v.string(),
    title: v.string(),
    detail: v.string(),
    setByName: v.string(),
  }).index("by_tribe_and_week", ["tribeId", "weekStart"]),

  tribeChallengeDone: defineTable({
    tribeId: v.id("tribes"),
    weekStart: v.string(),
    userId: v.id("users"),
    note: v.optional(v.string()),
  })
    .index("by_tribe_and_week", ["tribeId", "weekStart"])
    .index("by_tribe_week_and_user", ["tribeId", "weekStart", "userId"])
    .index("by_user", ["userId"]),

  // Weekly check-ins inside an accountability circle. Only the circle sees them.
  circleCheckins: defineTable({
    tribeId: v.id("tribes"),
    circle: v.number(),
    weekStart: v.string(),
    userId: v.id("users"),
    body: v.string(),
  })
    .index("by_circle_and_week", ["tribeId", "circle", "weekStart"])
    .index("by_user_and_week", ["userId", "weekStart"]),

  // A member's permission for tribes to be suggested from their blueprint.
  tribePrefs: defineTable({
    userId: v.id("users"),
    autoMatch: v.boolean(),
    updatedAt: v.string(),
  }).index("by_user", ["userId"]),

  squareComments: defineTable({
    postId: v.id("squarePosts"),
    authorId: v.id("users"),
    body: v.string(),
    hidden: v.boolean(),
  })
    .index("by_post", ["postId"])
    .index("by_author", ["authorId"]),

  squareReactions: defineTable({
    postId: v.id("squarePosts"),
    userId: v.id("users"),
  })
    .index("by_post_and_user", ["postId", "userId"])
    .index("by_user", ["userId"]),

  squareReports: defineTable({
    postId: v.optional(v.id("squarePosts")),
    commentId: v.optional(v.id("squareComments")),
    reporterId: v.id("users"),
    reason: v.string(),
    status: v.union(v.literal("open"), v.literal("resolved")),
  }).index("by_status", ["status"]),

  squareBlocks: defineTable({
    blockerId: v.id("users"),
    blockedId: v.id("users"),
  })
    .index("by_blocker", ["blockerId"])
    .index("by_blocker_and_blocked", ["blockerId", "blockedId"]),

  squareMessages: defineTable({
    threadKey: v.string(),
    fromId: v.id("users"),
    toId: v.id("users"),
    body: v.string(),
    read: v.boolean(),
  })
    .index("by_thread", ["threadKey"])
    .index("by_to_and_read", ["toId", "read"])
    .index("by_from", ["fromId"]),

  // One thread per student question. Staff pick it up by replying; admins see everything.
  conversations: defineTable({
    studentId: v.id("users"),
    subject: v.string(),
    programmeId: v.optional(v.id("programmes")),
    assignedTo: v.optional(v.id("users")),
    status: v.union(v.literal("open"), v.literal("resolved"), v.literal("escalated")),
    lastMessageAt: v.string(),
    lastPreview: v.string(),
    studentUnread: v.number(),
    staffUnread: v.number(),
    // Set when staff open the thread, so students only see "Seen" when it is true.
    staffLastReadAt: v.optional(v.string()),
  })
    .index("by_student_and_last", ["studentId", "lastMessageAt"])
    .index("by_status_and_last", ["status", "lastMessageAt"])
    .index("by_assignee_and_last", ["assignedTo", "lastMessageAt"]),

  chatMessages: defineTable({
    conversationId: v.id("conversations"),
    senderId: v.id("users"),
    fromStaff: v.boolean(),
    body: v.string(),
    sentAt: v.string(),
  }).index("by_conversation", ["conversationId"]),

  notifications: defineTable({
    userId: v.id("users"),
    category: v.union(v.literal("reviews"), v.literal("messages"), v.literal("classes")),
    title: v.string(),
    body: v.string(),
    link: v.string(),
    read: v.boolean(),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_read", ["userId", "read"]),

  notificationPrefs: defineTable({
    userId: v.id("users"),
    reviews: v.boolean(),
    messages: v.boolean(),
    // In-app and email class reminders. Missing means on.
    classes: v.optional(v.boolean()),
    // Email a copy of each notification. Missing means on.
    email: v.optional(v.boolean()),
    // Push reminder types. Missing means on; push itself is opt-in per device.
    pushClasses: v.optional(v.boolean()),
    pushAnnouncements: v.optional(v.boolean()),
    pushStreak: v.optional(v.boolean()),
    // Welcome emails and gentle nudges; the Monday Letter. Missing means on.
    engagement: v.optional(v.boolean()),
    weeklyLetter: v.optional(v.boolean()),
  }).index("by_user", ["userId"]),

  // One row per subscribed device. visitorId is the student's user id (older rows: the old Hercules id).
  pushIdentities: defineTable({
    secret: v.string(),
    visitorId: v.string(),
    userId: v.id("users"),
    // The browser's push subscription (JSON). Devices registered on the old platform have none.
    subscription: v.optional(v.string()),
  })
    .index("by_visitor", ["visitorId"])
    .index("by_secret", ["secret"])
    .index("by_user", ["userId"]),

  // The pending streak nudge for a student, rescheduled on each learning action.
  pushReminders: defineTable({
    userId: v.id("users"),
    nudgeJobId: v.id("_scheduled_functions"),
  }).index("by_user", ["userId"]),

  // Volunteer applications from the public Vacancies page.
  volunteerApplications: defineTable({
    role: v.string(),
    name: v.string(),
    email: v.string(),
    whatsapp: v.string(),
    connection: v.string(),
    answers: v.record(v.string(), v.string()),
    voiceId: v.optional(v.id("_storage")),
    status: v.union(v.literal("new"), v.literal("shortlisted"), v.literal("declined")),
    // When the "you've been shortlisted" email went out, or why it failed.
    shortlistEmailedAt: v.optional(v.number()),
    shortlistEmailError: v.optional(v.string()),
    // The same for the polite "not this time" email when an application is declined.
    declineEmailedAt: v.optional(v.number()),
    declineEmailError: v.optional(v.string()),
  })
    .index("by_email", ["email"])
    .index("by_status", ["status"]),

  contactMessages: defineTable({
    name: v.string(),
    email: v.string(),
    subject: v.string(),
    message: v.string(),
    status: v.union(v.literal("new"), v.literal("handled")),
  })
    .index("by_status", ["status"])
    .index("by_email", ["email"]),

  // Assessment centre: reusable questions, exams built from them, and timed attempts.
  questionBank: defineTable({
    courseId: v.id("courses"),
    type: v.union(v.literal("single"), v.literal("multi"), v.literal("truefalse"), v.literal("short"), v.literal("essay")),
    prompt: v.string(),
    options: v.array(v.string()),
    // Answer key. Option indexes as strings for choice types, accepted answers for short, empty for essay. Never sent to students.
    correct: v.array(v.string()),
    marks: v.number(),
    authorId: v.id("users"),
    // Which kind of exam this question is written for. Missing on older rows means class work.
    bucket: v.optional(examKindValidator),
    origin: v.optional(v.union(v.literal("lecturer"), v.literal("ai"))),
  }).index("by_course", ["courseId"]),

  exams: defineTable({
    courseId: v.id("courses"),
    title: v.string(),
    instructions: v.string(),
    durationMin: v.number(),
    passMark: v.number(),
    maxAttempts: v.number(),
    shuffleQuestions: v.boolean(),
    shuffleOptions: v.boolean(),
    published: v.boolean(),
    questionIds: v.array(v.id("questionBank")),
    // Missing on older rows means class work.
    kind: v.optional(examKindValidator),
    groupWork: v.optional(v.boolean()),
    // Always shown first, even when the other questions are shuffled.
    pinnedFirst: v.optional(v.id("questionBank")),
    // Always shown last.
    pinnedLast: v.optional(v.id("questionBank")),
    // Replaced by a newer set: hidden from students even when closed.
    retired: v.optional(v.boolean()),
  })
    .index("by_course", ["courseId"])
    .index("by_published", ["published"]),

  examAttempts: defineTable({
    examId: v.id("exams"),
    userId: v.id("users"),
    startedAt: v.string(),
    deadline: v.optional(v.string()),
    seed: v.number(),
    answers: v.record(v.string(), v.array(v.string())),
    status: v.union(v.literal("in_progress"), v.literal("submitted"), v.literal("graded")),
    marks: v.record(v.string(), v.number()),
    score: v.optional(v.number()),
    passed: v.optional(v.boolean()),
    feedback: v.optional(v.string()),
  })
    .index("by_exam", ["examId"])
    .index("by_user_and_exam", ["userId", "examId"])
    .index("by_status", ["status"]),

  // The Prophetic Blueprint Experience: one private reflection per student.
  blueprintExperiences: defineTable({
    userId: v.id("users"),
    answers: v.record(v.string(), v.string()),
    avatarStatus: v.union(v.literal("none"), v.literal("generating"), v.literal("ready"), v.literal("failed")),
    avatarStorageId: v.optional(v.id("_storage")),
    avatarError: v.optional(v.string()),
    // Caps how many images one student can generate, since each costs Hercules Cloud credits.
    avatarCount: v.number(),
    updatedAt: v.string(),
    generatingSince: v.optional(v.string()),
    // Result of the last walk through the story, kept so the student can revisit it.
    story: v.optional(v.object({ path: v.string(), connected: v.number(), aligned: v.number(), total: v.number(), future: v.string(), completedAt: v.string() })),
  }).index("by_user", ["userId"]),

  // Personal bests only. Games are single-player or same-device, so there are no shared rankings.
  gameScores: defineTable({
    userId: v.id("users"),
    game: v.union(v.literal("tictactoe"), v.literal("quiz"), v.literal("word"), v.literal("memory"), v.literal("racer"), v.literal("city")),
    best: v.number(),
    plays: v.number(),
  }).index("by_user_and_game", ["userId", "game"]).index("by_game_and_best", ["game", "best"]),

// BOWO AI: private purpose-discovery conversations. Only the owner can read them.
  bowoConversations: defineTable({
    userId: v.id("users"),
    title: v.string(),
    stage: v.string(),
    // True while a reply is being written, so a second message cannot overlap.
    pending: v.boolean(),
    lastError: v.optional(v.string()),
    updatedAt: v.string(),
  }).index("by_user_and_updatedAt", ["userId", "updatedAt"]),

  bowoMessages: defineTable({
    conversationId: v.id("bowoConversations"),
    role: v.union(v.literal("user"), v.literal("assistant")),
    content: v.string(),
    // Up to MAX_ATTACHMENTS images, documents or voice notes the student shared with this message.
    attachments: v.optional(v.array(v.object({
      storageId: v.id("_storage"),
      kind: v.union(v.literal("image"), v.literal("file"), v.literal("audio")),
      name: v.string(),
      contentType: v.string(),
      size: v.number(),
      // What was said in a voice note, filled in when BOWO first listens to it.
      transcript: v.optional(v.string()),
    }))),
    // Excerpts that were handed to the AI for this reply. Shown so the student can see what it drew on.
    sources: v.optional(v.array(v.object({ title: v.string(), section: v.string() }))),
    // Suggested next step shown under the reply: talk to a lecturer, use the Blueprint, or both.
    next: v.optional(v.union(v.literal("lecturer"), v.literal("blueprint"), v.literal("both"))),
  }).index("by_conversation", ["conversationId"]),

  // One counter per student per day, to keep AI cost bounded.
  bowoUsage: defineTable({
    userId: v.id("users"),
    day: v.string(),
    count: v.number(),
  }).index("by_user_and_day", ["userId", "day"]),

  // Who uploaded each BOWO file. A file can only be attached (and later deleted) by its uploader.
  bowoUploads: defineTable({
    userId: v.id("users"),
    storageId: v.id("_storage"),
  }).index("by_storage", ["storageId"]),
// Knowledge Centre: approved material BOWO AI may draw on. Only admins add or remove it.
  knowledgeSources: defineTable({
    title: v.string(),
    author: v.optional(v.string()),
    kind: v.union(v.literal("book"), v.literal("lecture"), v.literal("bible"), v.literal("other")),
    status: v.union(v.literal("indexing"), v.literal("indexed")),
    chunkCount: v.number(),
    updatedAt: v.string(),
  }).index("by_status", ["status"]),

  knowledgeChunks: defineTable({
    sourceId: v.id("knowledgeSources"),
    sourceTitle: v.string(),
    section: v.string(),
    order: v.number(),
    text: v.string(),
  })
    .index("by_source", ["sourceId"])
    .searchIndex("search_text", { searchField: "text" }),
// BOWO AI discovery profile. Nothing is saved unless the student chooses to save it.
  bowoProfileItems: defineTable({
    userId: v.id("users"),
    section: v.string(),
    text: v.string(),
    // "user" = the student reported it. "ai" = a tentative BOWO AI observation the student chose to keep.
    origin: v.union(v.literal("user"), v.literal("ai")),
    sensitive: v.boolean(),
    conversationId: v.optional(v.id("bowoConversations")),
    updatedAt: v.string(),
  }).index("by_user", ["userId"]),

  // Which journey themes the student has actually explored in conversation.
  bowoJourney: defineTable({
    userId: v.id("users"),
    stages: v.array(v.string()),
  }).index("by_user", ["userId"]),
// BOWO AI lecturer referrals. Contains only what the student chose to share at the moment of sending.
  bowoReferrals: defineTable({
    studentId: v.id("users"),
    studentName: v.string(),
    question: v.string(),
    preferredStep: v.string(),
    shared: v.array(v.object({ section: v.string(), text: v.string(), origin: v.union(v.literal("user"), v.literal("ai")) })),
    status: v.union(v.literal("submitted"), v.literal("under_review"), v.literal("feedback_received")),
    lecturerId: v.optional(v.id("users")),
    lecturerName: v.optional(v.string()),
    feedback: v.optional(v.string()),
    recommendation: v.optional(v.string()),
    createdAt: v.string(),
    reviewedAt: v.optional(v.string()),
  })
    .index("by_student_and_createdAt", ["studentId", "createdAt"])
    .index("by_status_and_createdAt", ["status", "createdAt"]),
});

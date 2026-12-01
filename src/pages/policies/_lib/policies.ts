// A paragraph, or a bulleted list when given as an array.
export type PolicyBlock = string | string[];
export type PolicySection = { heading: string; body: PolicyBlock[] };
export type Policy = { slug: string; title: string; summary: string; sections: PolicySection[]; effective?: string };

// Date this version of the policies was published in the app. A policy can override it with `effective`.
export const POLICY_EFFECTIVE_DATE = "15 October 2026";
export const SUPPORT_NOTE = "Questions about this policy can be sent through the Contact page.";

const NDPC = "Nigeria Data Protection Commission (NDPC), www.ndpc.gov.ng";
const SCHOOL_EMAIL = "hello@schoolofpurposeglobal.com";

export const POLICIES: Policy[] = [
  {
    slug: "privacy",
    title: "Privacy Policy",
    summary: "What personal data the School collects, why, who it is shared with, and your rights under Nigerian law.",
    effective: "23 November 2026",
    sections: [
      { heading: "Who we are", body: [
        "The School of Purpose Virtual Campus is run by The School of Purpose Global Ltd (RC 7706045), a company registered in Nigeria. We are the data controller for the personal data described here.",
        "We follow the Nigeria Data Protection Act 2023 (NDPA) and the General Application and Implementation Directive 2025 (GAID) issued by the Nigeria Data Protection Commission.",
        `You can reach us at ${SCHOOL_EMAIL} or through the Contact page.`,
      ] },
      { heading: "The data we collect", body: [
        [
          "Account details: your name and email address, a securely scrambled (hashed) copy of your password if you use one, your name, email and profile picture from Google if you sign in with Google, and the display name, country, interests and goals you add during welcome.",
          "Admission form: full name, email, phone number, WhatsApp number, country, occupation, church or fellowship, how you heard about us, whether you are 18 or older, and anything else you choose to tell us. For applicants under 18, the name, phone number and email of the parent or guardian who consents.",
          "Learning records: enrolments, lesson progress, quiz, exam and assignment answers, grades, lecturer feedback, Purpose Blueprint drafts, certificates and attendance.",
          "BOWO AI: the messages, pictures, documents and voice notes you share, the replies, and the items you save to your Discovery Profile.",
          "Live classes: your name and participation in a class room. Classes may be recorded by the lecturer, and you will see this in the class.",
          "Community and messages: Campus Square posts, replies, forum posts and messages you send to staff or through the Contact page.",
          "Device and notifications: if you turn on push notifications, a device token so we can send reminders.",
          "Payments, when online payment opens: the amount, reference and status of each payment. Card and bank details are entered on Paystack and never reach the School.",
        ],
      ] },
      { heading: "Sensitive data", body: [
        "Your church or fellowship, and some things you may share in BOWO AI, your Purpose Blueprint, prayer requests or chapel activities, can reveal your religious beliefs or other sensitive personal data under section 30 of the NDPA. We only process this with your explicit consent, which you give on the admission form and before your first BOWO AI conversation. Church details are always optional, and you can withdraw consent at any time.",
      ] },
      { heading: "Why we use it, and our legal basis", body: [
        [
          "To run your account and deliver your programme (contract): enrolment, lessons, assessments, feedback, certificates and live classes.",
          "To process admission, interviews and admission letters (contract, and consent for optional and sensitive details).",
          "To provide BOWO AI reflection conversations (consent).",
          "To contact you about your studies by email, WhatsApp or push notification (contract and legitimate interest; you can turn reminders off).",
          "To keep the campus safe, prevent cheating and abuse, and fix problems (legitimate interest).",
          "To keep financial and certificate records the law or verification requires (legal obligation and legitimate interest).",
        ],
        "We do not sell your personal data and we do not use it for advertising.",
      ] },
      { heading: "BOWO AI and artificial intelligence", body: [
        "When you talk with BOWO AI, your messages and the files you attach are sent to an AI model provider, currently OpenAI, so a reply can be written. Voice notes are converted to text the same way. The provider processes this for us and does not use it to train its models.",
        "BOWO AI helps you reflect. It does not make decisions about your admission, grades or certificates. Any AI help with marking is checked by a lecturer, and you can always ask for a person to review a decision.",
        "Your conversations are private to you. Staff only see what you choose to send them, for example through a referral to a lecturer. You can delete any or all of your conversations at any time.",
      ] },
      { heading: "Who we share it with", body: [
        "School staff (lecturers and administrators) see what they need to teach and support you. Other students see only what you post publicly and your display name on leaderboards.",
        "We use trusted service providers who process data on our behalf under contract:",
        [
          "Convex (the campus database, sign-in, file storage and backend)",
          "Google (only if you choose to sign in with Google)",
          "Hostinger (website hosting and the school's email inbox)",
          "Resend (sending school emails such as codes, letters and notifications)",
          "AI model providers such as OpenAI (BOWO AI and marking help)",
          "Paystack (payments, once online payment opens)",
        ],
        "We may also share data when the law requires it, for example with a court or regulator.",
      ] },
      { heading: "Transfers outside Nigeria", body: [
        "Some of these providers store or process data on servers outside Nigeria, for example in the United States or Europe. Where we transfer personal data abroad we rely on the safeguards allowed by Part VIII of the NDPA, such as contractual protections with the provider, and where needed your consent.",
      ] },
      { heading: "How long we keep it", body: [
        [
          "Account and learning records: while your account is open, and up to 2 years after your last activity or programme ends.",
          "Admission forms: for the cohort you applied to, and up to 2 years afterwards. Forms that were not approved, or admissions that were withdrawn, are kept for up to 1 year.",
          "Attendance records for live classes: with your learning records.",
          "BOWO AI conversations: until you delete them, or until your account is closed.",
          "Class recordings: for the length of the cohort and up to 1 year afterwards.",
          "Certificates: kept so that employers and others can still verify them.",
          "Payment records: for 6 years, as Nigerian tax and accounting law requires.",
          "Deleting your account: choose Delete my account in Settings. Your account closes at once and everything above is erased 14 days later, except payment records (kept as the law requires) and any certificate you chose to keep. Write to us within those 14 days to undo it.",
        ],
      ] },
      { heading: "How we protect it", body: [
        "Passwords are stored only as a one-way scrambled (hashed) value, so no one at the School can read them. New accounts confirm their email with a one-time code. Data is sent over encrypted connections, and staff access is limited by role: lecturers and class reps only see what they need for their own classes. If a breach is likely to put your rights at risk, we will tell the NDPC within 72 hours and tell you without delay.",
      ] },
      { heading: "Cookies and device storage", body: [
        "The campus keeps your sign-in session, and a few settings such as recent searches and notification choices, in your browser's storage so you stay signed in and the site works. These are needed for the service. We do not use advertising or tracking cookies.",
      ] },
      { heading: "Your rights", body: [
        "Under the NDPA you have the right to:",
        [
          "be told how your data is used (this policy)",
          "get a copy of your data",
          "have wrong or incomplete data corrected",
          "have your data deleted, unless we must keep it by law",
          "restrict or object to some uses",
          "receive your data in a common format to move it elsewhere",
          "withdraw consent at any time, without affecting what was done before",
          "not be subject to a decision based only on automated processing",
        ],
        `To use any of these rights, write to ${SCHOOL_EMAIL} or use the Contact page. We will reply within 30 days. You can delete your BOWO AI conversations yourself at any time.`,
      ] },
      { heading: "Data Protection Officer", body: [
        `Our Data Protection Officer can be reached at ${SCHOOL_EMAIL}. Please put "Data protection" in the subject line.`,
      ] },
      { heading: "Complaints", body: [
        `If you are not happy with how we handle your data, please tell us first so we can put it right. You also have the right to complain to the ${NDPC}.`,
      ] },
      { heading: "Under 18s", body: [
        "Applicants under 18 are welcome to apply with the consent and supervision of a parent or legal guardian, as section 31 of the NDPA requires.",
        "The admission form asks every applicant whether they are 18 or older. An applicant under 18 must give their parent or guardian's name and phone number, and the parent or guardian must tick their consent. If an email is given we write to the parent or guardian to confirm, and staff contact them before final admission.",
        "A parent or guardian can ask to see, correct or delete their child's data, or withdraw consent, by writing to the school email. If we learn that someone under 18 applied without consent, we will stop processing and delete their form.",
      ] },
      { heading: "Changes to this policy", body: [
        "If we change this policy we will update the effective date above, and tell you on the campus if the change is significant.",
      ] },
    ],
  },
  {
    slug: "terms",
    title: "Terms of Use",
    summary: "The rules for using the School of Purpose Virtual Campus.",
    effective: "1 December 2026",
    sections: [
      { heading: "Using the campus", body: [
        "By creating an account you agree to these terms and to the other policies listed in the Policy Centre.",
        "You are responsible for activity on your account. Do not share your sign-in with others.",
        "Students under 18 may use the campus with the consent of a parent or guardian, who agrees to these terms on their behalf and supervises their use of the campus.",
      ] },
      { heading: "Your work", body: ["You keep ownership of the work you write, including your Purpose Blueprint. You allow the School to store it and show it to the lecturers and administrators who review it."] },
      { heading: "Who the School is for", body: ["The School is open to everyone who wants to discover their purpose, whatever their background or beliefs. Its teaching draws on the Bible and the founder's books, and no one is required to hold any particular faith to enrol or to receive a certificate."] },
      { heading: "Programmes and certificates", body: [
        "Access to programme content depends on your enrolment. Certificates are issued only when a programme's requirements, as set by the School, are met and any certificate fee has been paid. Every certificate can be checked on the public verification page.",
        "Creating an account does not by itself give you paid or staff access.",
      ] },
      { heading: "Changes and suspension", body: ["The School may update these terms or suspend accounts that break them. The effective date at the top of each policy shows when it last changed."] },
    ],
  },
  {
    slug: "payments",
    title: "Payments, Fees, Refunds and Cancellations",
    summary: "Programme and certificate fees, how to pay, refunds and cancellations.",
    effective: "1 December 2026",
    sections: [
      { heading: "Free classes, paid certificates", body: [
        "The Purpose Programme's classes, lessons and live sessions are free. The official certificate is not: once you have met every requirement (lessons, exams and your Blueprint Defence), you can obtain it by paying the certificate fee shown on the website and in your Graduation Square, currently ₦5,000 in Nigeria or US$5 elsewhere.",
        "Other programmes may charge for their classes, their certificate, or both. The fee for each is set by the School, may change from time to time, and is always shown before you pay. A change never affects a fee you have already paid.",
        "Prices outside Nigeria are charged in US dollars; any figure shown in your own currency is an estimate, and your bank's exchange rate applies.",
      ] },
      { heading: "How to pay", body: ["Where online payment is available, you pay securely through Paystack, and your receipt is emailed to you. Until it is switched on, write to hello@schoolofpurposeglobal.com and the School will tell you how to pay by bank transfer. A certificate is issued as soon as payment is confirmed."] },
      { heading: "Fees", body: ["The fee for each programme or certificate, and what it includes, is set by the School and stated clearly before you pay. Enrolment is confirmed by the School, not automatically on account creation."] },
      { heading: "Refunds and cancellations", body: [
        "A certificate fee is not refundable once the certificate has been issued, because the certificate is delivered immediately. If you paid by mistake or were charged twice, contact the School and we will put it right.",
        "Refund and cancellation terms for programme fees are agreed with the School at the time of enrolment. Contact the School before paying if you need them in writing.",
        SUPPORT_NOTE,
      ] },
    ],
  },
  {
    slug: "acceptable-use",
    title: "Acceptable Use and Community Guidelines",
    summary: "How we expect everyone to behave on the campus.",
    sections: [
      { heading: "Be respectful", body: ["Treat students, lecturers and staff with respect. No harassment, hate speech, threats or bullying."] },
      { heading: "Keep it honest and safe", body: [
        "Do not post spam, scams or content that is unlawful or that you do not have the right to share.",
        "Do not cheat in quizzes or exams, share exam answers, impersonate others, or try to break or probe the platform.",
      ] },
      { heading: "Community spaces", body: ["Campus Square posts and replies are visible to other signed-in members. Staff may remove content that breaks these guidelines."] },
      { heading: "Consequences", body: ["Breaking these rules can lead to content removal, a warning, or suspension of your account."] },
    ],
  },
  {
    slug: "digital-resources",
    title: "Digital Resource and Intellectual Property Policy",
    summary: "How books, notes and lessons may be used.",
    sections: [
      { heading: "School materials", body: ["Lessons, notes, books and other resources in the Library and programmes belong to the School or their authors and are shared with you for personal study."] },
      { heading: "What you may not do", body: ["Do not copy, resell, republish or share downloaded materials or access links with people who are not entitled to them."] },
      { heading: "Restricted resources", body: ["Some resources are limited to enrolled students or staff. If you cannot open something, it may be restricted to a programme you are not enrolled in."] },
      { heading: "Rights concerns", body: ["If you believe something in the Library infringes your rights, tell us on the Contact page and we will review it."] },
    ],
  },
  {
    slug: "donations",
    title: "Donations Policy",
    summary: "How gifts to the School will be handled.",
    sections: [
      { heading: "Current status", body: ["Online donations are not yet available on this campus."] },
      { heading: "When donations open", body: ["Donations will be voluntary. The School will state clearly how gifts are used and whether they can be refunded before you give. Receipts and terms will be provided at the time of the gift."] },
      { heading: "Questions", body: [SUPPORT_NOTE] },
    ],
  },
];

export const POLICY_LIST = POLICIES.map(({ slug, title, summary }) => ({ slug, title, summary }));

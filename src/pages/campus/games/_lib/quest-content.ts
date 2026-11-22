// Every scenario below applies a teaching from "Prophetic Blueprint" by Olajide Ajibowo.
// Quoted lines are taken from the book; the rest paraphrases its points. Keep it that way.

export type QuestChoice = {
  text: string;
  feedback: string;
  // true when the choice leans toward what the book teaches; false when it drifts from it
  aligned: boolean;
};

export type QuestQuestion = {
  id: string;
  principle: string;
  scene: string;
  prompt: string;
  choices: QuestChoice[];
  book: string;
};

export type QuestStageId = "up" | "within" | "around" | "pca" | "walk";

export type QuestStage = {
  id: QuestStageId;
  title: string;
  subtitle: string;
  intro: string;
  questions: QuestQuestion[];
  reflection: string;
};

export const QUEST_STAGES: QuestStage[] = [
  {
    id: "up",
    title: "Look Up",
    subtitle: "Stage 1 of 5",
    intro: "The book begins with God: \"Man came from God, and in order for man to discover self, he must discover God.\"",
    reflection: "In your own words: what would it look like for you to pursue God for who He is, not only for answers?",
    questions: [
      {
        id: "up-silence",
        principle: "Purpose is found through pursuing God",
        scene: "For months you have asked about your purpose and it feels like heaven is quiet.",
        prompt: "What do you do next?",
        choices: [
          { text: "Keep taking career and personality tests until something fits", aligned: false, feedback: "Tools can raise useful questions, but the book says this \"isn't intellectual guesswork. It is something that you draw from the Holy Spirit in partnership with you.\"" },
          { text: "Spend time with God, in His word and in prayer, and follow what He leads", aligned: true, feedback: "This is Look Up. The book says looking up \"entails spending time with God, studying His word, praying, and following the leading of Christ.\"" },
          { text: "Wait and do nothing until everything is clear", aligned: false, feedback: "The book calls this \"a partnership\". If you fail to make aligned choices you may be \"anointed, gifted, or called yet not fulfilling your prophetic destiny.\"" },
          { text: "Adopt the purpose of someone you admire", aligned: false, feedback: "Personal purpose \"is singular and specific, and it varies from person to person.\" Your blueprint is something you uncover, not something you copy." },
        ],
        book: "Chapter 14, Look Up",
      },
      {
        id: "up-born",
        principle: "Everybody is born pregnant",
        scene: "Looking back, you notice the same concerns and desires have followed you since long before you took faith seriously.",
        prompt: "How do you read that?",
        choices: [
          { text: "It means nothing, only what came after I committed counts", aligned: false, feedback: "The book says \"Your purpose isn't missing; it's part of your being and, in fact, in your spirit.\" Early patterns are worth noticing." },
          { text: "It is a hint worth noticing, which I now bring to God to understand", aligned: true, feedback: "The book says what is in your spirit \"will begin to slip into your dispositions and desires\", but \"that's leaving things to chance\". Looking up is what unlocks the full picture." },
          { text: "It settles my purpose, so I need not look further", aligned: false, feedback: "Left to chance, you may \"at best\" discover \"some of your assignments\". The book asks about your purpose and calling too." },
        ],
        book: "Chapter 14, Look Up",
      },
      {
        id: "up-motive",
        principle: "God wants you more than He wants to use you",
        scene: "You notice your pursuit of God has become mostly about getting your purpose figured out.",
        prompt: "What do you adjust?",
        choices: [
          { text: "Pursue Him to know His love for me and mine for Him, and let purpose follow", aligned: true, feedback: "The book: \"Purpose will be the natural consequence of your pursuit of Him. God wants you more than He wants to use you.\"" },
          { text: "Push harder, since purpose is the most important thing", aligned: false, feedback: "The book says your pursuit of Christ \"should not be solely for the pursuit of purpose\", though purpose is why you were created." },
          { text: "Pause until I feel ready to be used", aligned: false, feedback: "The book does not ask you to wait to be useful. It asks you to pursue Him, and encounters then follow." },
        ],
        book: "Chapter 14, Look Up",
      },
    ],
  },
  {
    id: "within",
    title: "Look Within",
    subtitle: "Stage 2 of 5",
    intro: "As you pursue God, the book says He \"will shed light on you and show you what is within you.\"",
    reflection: "Write down one repeated experience, memory or dream you would like to bring before God.",
    questions: [
      {
        id: "within-pain",
        principle: "Repetitive pain can signal purpose",
        scene: "A certain kind of hardship keeps returning in your life, and you keep finding yourself helping others through the same thing.",
        prompt: "How do you read it?",
        choices: [
          { text: "Bad luck, best forgotten", aligned: false, feedback: "The book says \"the repetitive pain you go through is a signal to your purpose and other items in your prophetic blueprint.\"" },
          { text: "A pattern to bring to God and to note carefully", aligned: true, feedback: "Looking within \"also involves God placing light on your repetitive pain.\" The book also says purpose is a solution to a problem, so a recurring problem is worth studying." },
          { text: "A sign that I should avoid that area forever", aligned: false, feedback: "The book treats pain as something that can point toward purpose, not only something to run from." },
        ],
        book: "Chapter 14, Look Within; Chapter 1",
      },
      {
        id: "within-encounter",
        principle: "Document and vet your encounters",
        scene: "A friend tells you about a dream about you. It matches something you have been sensing for a while.",
        prompt: "What do you do with it?",
        choices: [
          { text: "Write it down with the date, bring it to God, and share it with people I trust", aligned: true, feedback: "The book says to \"document these various encounters\", and that they \"can be vetted revelations from others as well.\" Dates also feed your timelines." },
          { text: "Dismiss it, dreams are just dreams", aligned: false, feedback: "The book says encounters are \"the natural consequence of your pursuit of God\", and that some \"seem quite natural\", so stay sensitive." },
          { text: "Act on it immediately and tell everyone", aligned: false, feedback: "The book stresses documenting, prayer and \"good people around you\". Encounters solidify what you sense, and need to be understood." },
        ],
        book: "Chapter 7, Encounter",
      },
      {
        id: "within-talent",
        principle: "Trace, train and trade your talent",
        scene: "People keep praising a natural ability of yours. You have never been trained in it.",
        prompt: "What is your move?",
        choices: [
          { text: "Hide it, it is only a hobby", aligned: false, feedback: "The book quotes Proverbs 18:16: \"A man's gift makes room for him, And brings him before great men.\"" },
          { text: "Start selling it straight away", aligned: false, feedback: "The book warns: \"it's not enough to just trace and trade your talent; you must also train it.\"" },
          { text: "Trace it, train it through practice and service, and look for ways to trade it", aligned: true, feedback: "The 3 T's. The book adds that service is \"one of the most effective ways to develop your talent\", and that talents can help fund your purpose." },
        ],
        book: "Chapter 4, Talent",
      },
      {
        id: "within-gift",
        principle: "Spiritual gift is a resource, God is the source",
        scene: "People start offering to pay you for something you do through a spiritual gift.",
        prompt: "How do you think about it?",
        choices: [
          { text: "Spiritual gifts are used as the Holy Spirit directs, not traded for gain", aligned: true, feedback: "The book: spiritual gifts \"should not be used for financial gain. They should only be used in accordance with the direction of the Holy Spirit.\" Talent is the one that can sponsor purpose." },
          { text: "A gift is a gift, I can price it like any talent", aligned: false, feedback: "The book names this as a challenge today: \"many are trading their spiritual gifts for gain.\"" },
          { text: "I should hide the gift so I am not tempted", aligned: false, feedback: "The book does not say to hide it. It says to use it as the Spirit directs. \"Spiritual gift is a resource, God is the source.\"" },
        ],
        book: "Chapter 5, Spiritual Gifts",
      },
      {
        id: "within-warning",
        principle: "Destiny warning is consecration",
        scene: "You sense you should step back from something that is not even wrong. It just does not feel safe for what you are called to do.",
        prompt: "What do you do?",
        choices: [
          { text: "Ignore it, if it is not sin it is fine", aligned: false, feedback: "Warnings are \"certain things, not necessarily bad things\". Paul's point (1 Cor 6:12): \"All things are lawful unto me, but all things are not expedient.\"" },
          { text: "Ask the Holy Spirit about it and note it as a warning", aligned: true, feedback: "The book says to \"prayerfully ask the Holy Spirit to guide you on what the warning of your destiny is about.\" It adds: \"In destiny, prevention is better than cure.\"" },
          { text: "Make strict rules about everything to be safe", aligned: false, feedback: "The nature of your purpose determines your warnings. The book asks you to seek the Spirit's guidance rather than guess." },
        ],
        book: "Chapter 6, Destiny Warning",
      },
    ],
  },
  {
    id: "around",
    title: "Look Around You",
    subtitle: "Stage 3 of 5",
    intro: "\"Every purpose is targeted at someone, people, or places.\" Discovery is not only about you.",
    reflection: "Who or what place keeps coming to mind? Write what you notice, without deciding yet.",
    questions: [
      {
        id: "around-audience",
        principle: "Target audience is found in the Spirit",
        scene: "You have discovered an assignment in leadership. Someone says you should therefore serve everyone.",
        prompt: "How do you respond?",
        choices: [
          { text: "Yes, bigger is better", aligned: false, feedback: "The book: \"doesn't mean you're to serve over 8 billion people.\" Your target audience is your \"niche audience\"." },
          { text: "Ask God who I am sent to, and avoid assuming it from my background", aligned: true, feedback: "\"Just because you are born in Nigeria does not mean your target audience is Nigeria... it must be a journey in the spirit.\" Bezalel (Exodus 31) was shown where to use his gift." },
          { text: "Pick the group that is easiest to reach", aligned: false, feedback: "The book warns \"you cannot just make assumptions.\" God may point to people or places you would not choose." },
        ],
        book: "Chapter 12, Target Audience; Chapter 14, Look Around You",
      },
      {
        id: "around-helpers",
        principle: "Destiny helpers: focus on the Sender",
        scene: "Someone unexpected starts to open doors for you.",
        prompt: "How do you hold this?",
        choices: [
          { text: "Notice the pattern, stay flexible, and keep my eyes on God as the Sender", aligned: true, feedback: "The book: \"Focus on the Sender, God.\" Study patterns of who helps you \"while also being ready to adjust and be led by the Spirit.\"" },
          { text: "Attach myself to that person completely", aligned: false, feedback: "The book says \"your focus should never be on the messengers but on God, because that's really what men are, messengers.\"" },
          { text: "Ignore it, I should do this alone", aligned: false, feedback: "The book: \"if God wants to help you, He sends men. Everyone with a prophetic destiny has a helper.\" It is important to recognise who has been sent." },
        ],
        book: "Chapter 13, Destiny Helpers",
      },
      {
        id: "around-tribe",
        principle: "Biblical and contemporary tribe",
        scene: "You are struggling with a challenge and wonder whether anyone has walked a similar road.",
        prompt: "What do you do?",
        choices: [
          { text: "Compare myself with popular people online", aligned: false, feedback: "The tribe is people who share aspects of your blueprint. Comparison for status is different, and Galatians 6:4-5 warns against it." },
          { text: "Look in the Bible and at people ahead of me for lives that mirror aspects of mine", aligned: true, feedback: "The book: \"when you mirror your life with that of another, you can see the challenges they faced and how they overcame them or not, and then you begin to make adjustments.\"" },
          { text: "Assume nobody has faced this", aligned: false, feedback: "The book says \"There are people in the Bible that explain your life.\" You are \"a product of ancestral labours.\"" },
        ],
        book: "Chapter 9, Biblical Tribe / Contemporary Tribe",
      },
    ],
  },
  {
    id: "pca",
    title: "Purpose, Calling, Assignment",
    subtitle: "Stage 4 of 5",
    intro: "The book's key distinction: one purpose, several callings, several assignments. Place each statement where it belongs.",
    reflection: "Try writing one sentence for your purpose (the problem you are here to solve), then list a few assignments separately.",
    questions: [
      {
        id: "pca-1",
        principle: "Purpose is singular",
        scene: "\"Restore hope in the lives of young people.\"",
        prompt: "Is this a purpose, a calling, or an assignment?",
        choices: [
          { text: "Purpose", aligned: true, feedback: "Yes. The book uses this as its example of a purpose, with setting up a school, giving talks and writing books as assignments." },
          { text: "Calling", aligned: false, feedback: "A calling is the platform. This is the problem being solved, which makes it a purpose." },
          { text: "Assignment", aligned: false, feedback: "Assignments are the tasks. This is the overall problem being solved, which is the purpose." },
        ],
        book: "Chapter 1, Personal Purpose",
      },
      {
        id: "pca-2",
        principle: "Assignments express purpose",
        scene: "\"Writing books.\"",
        prompt: "Is this a purpose, a calling, or an assignment?",
        choices: [
          { text: "Assignment", aligned: true, feedback: "Right. The book warns that mistaking writing books for purpose \"will limit his entire purpose to just writing books\" and \"result in fulfilling an incomplete destiny.\"" },
          { text: "Purpose", aligned: false, feedback: "This is the trap the book describes: confusing an assignment for the purpose." },
          { text: "Calling", aligned: false, feedback: "Calling is the platform. A specific project like this is an assignment." },
        ],
        book: "Chapter 1, Personal Purpose",
      },
      {
        id: "pca-3",
        principle: "Calling is the platform",
        scene: "Medicine, as the platform a doctor uses to treat the sick.",
        prompt: "Is this a purpose, a calling, or an assignment?",
        choices: [
          { text: "Calling", aligned: true, feedback: "Yes. \"Medicine serves as her calling, a platform through which she fulfils her purpose of healing.\"" },
          { text: "Purpose", aligned: false, feedback: "In the book's example her purpose is to treat the sick, and medicine is the platform." },
          { text: "Assignment", aligned: false, feedback: "Assignments are tasks. Medicine as a whole is the platform, her calling." },
        ],
        book: "Chapter 2, Calling",
      },
      {
        id: "pca-4",
        principle: "Callings are not only sanctimonious roles",
        scene: "\"President, economist or CEO.\"",
        prompt: "In the book, these are examples of what?",
        choices: [
          { text: "Purposes", aligned: false, feedback: "The book says purpose is the problem you solve. These are roles." },
          { text: "Callings", aligned: true, feedback: "Yes. \"Callings can encompass roles such as president, economist, CEO, and more.\" You can have several callings, and accuracy with your purpose is key." },
          { text: "Assignments", aligned: false, feedback: "These are platforms, not tasks. They are the book's examples of callings." },
        ],
        book: "Chapter 2, Calling",
      },
      {
        id: "pca-5",
        principle: "Assignments are usually time-bound",
        scene: "A project God has you do for a particular season.",
        prompt: "What does the book say this is?",
        choices: [
          { text: "An assignment, they \"can be long-term or short-term\"", aligned: true, feedback: "Yes. Assignments \"are usually time-bound. Some assignments are for a season, others for a lifetime.\"" },
          { text: "Your purpose, which changes by season", aligned: false, feedback: "The book says purpose is lasting: \"Every purpose is for a lifetime. It's not a part-time job.\"" },
          { text: "A calling that you drop afterwards", aligned: false, feedback: "Callings are platforms. The time-bound tasks are assignments." },
        ],
        book: "Chapter 3, Assignment; Chapter 14, Proof of Prophetic Destiny",
      },
    ],
  },
  {
    id: "walk",
    title: "Prove it and walk it",
    subtitle: "Stage 5 of 5",
    intro: "The book gives marks to test what you have found, then asks you to begin, small and dated.",
    reflection: "What is one small, specific step you could take this month, and how would you date it?",
    questions: [
      {
        id: "walk-proof",
        principle: "Proof of prophetic destiny",
        scene: "You think you have found your purpose and want to test it.",
        prompt: "Which test comes from the book?",
        choices: [
          { text: "It makes me famous quickly", aligned: false, feedback: "Not one of the book's marks. The book says your blueprint is \"not to serve you\"." },
          { text: "It is lasting, spiritual, found in God, witnessed by the Spirit in me, and solves a problem", aligned: true, feedback: "These are the book's five proofs. The witness is \"a knowing that's beyond just your senses or intellectual ability\", and the book also says purpose \"is a solution to a problem or problems\"." },
          { text: "Everyone around me agrees", aligned: false, feedback: "Others can confirm things in a prophetic season, but the book's tests are lasting, spiritual, found in God, a witness in your spirit, and a solution to a problem." },
        ],
        book: "Chapter 14, Proof of Prophetic Destiny",
      },
      {
        id: "walk-timeline",
        principle: "Timelines are a purpose impact metre",
        scene: "You want to put dates on your next steps.",
        prompt: "How do you set them?",
        choices: [
          { text: "Copy the pace of people I follow", aligned: false, feedback: "Galatians 6:4-5: \"you won't need to compare yourself to anyone else.\" The book says comparison comes when you don't wait on God." },
          { text: "Ask for the Spirit's leading, then write specific, clear dates", aligned: true, feedback: "The book: timelines should be done \"by the leading of the Holy Spirit and not just by your own volition\" and be \"very specific and clear\"." },
          { text: "Keep it vague so I am never behind", aligned: false, feedback: "The book says timelines must be \"very specific and clear\". They reveal \"when you haven't done something\" so you can evaluate." },
        ],
        book: "Chapter 8, Timelines",
      },
      {
        id: "walk-small",
        principle: "The charm in smallness",
        scene: "Your assignment feels too small to matter.",
        prompt: "What does the book encourage?",
        choices: [
          { text: "Wait until the platform is big enough", aligned: false, feedback: "The book: \"that stage you crave will eat you up quickly if you lack\" humility." },
          { text: "Start small, in my locality, and see what grows", aligned: true, feedback: "\"Start small, very small if you can, and then see how big you will become.\" And: \"seeds are what drive roots, not fruits!\"" },
          { text: "Skip to the largest version at once", aligned: false, feedback: "The book: \"I am not saying don't be big, but start small; conquer your locality before you conquer the world.\"" },
        ],
        book: "The Charm in Smallness",
      },
    ],
  },
];

export const TOTAL_QUESTIONS = QUEST_STAGES.reduce((n, s) => n + s.questions.length, 0);

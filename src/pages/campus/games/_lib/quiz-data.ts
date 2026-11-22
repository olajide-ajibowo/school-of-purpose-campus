export type QuizQuestion = { q: string; options: [string, string, string, string]; answer: number };

// Answer is the index of the correct option in the list as written here; the game shuffles on display.
export const QUIZ: QuizQuestion[] = [
  { q: "Who built the ark?", options: ["Noah", "Moses", "Abraham", "David"], answer: 0 },
  { q: "How many disciples did Jesus choose?", options: ["7", "10", "12", "40"], answer: 2 },
  { q: "Who was swallowed by a great fish?", options: ["Elijah", "Jonah", "Peter", "Job"], answer: 1 },
  { q: "What is the first book of the Bible?", options: ["Exodus", "Psalms", "Matthew", "Genesis"], answer: 3 },
  { q: "Who defeated Goliath?", options: ["Saul", "Samson", "David", "Joshua"], answer: 2 },
  { q: "In which town was Jesus born?", options: ["Nazareth", "Bethlehem", "Jericho", "Capernaum"], answer: 1 },
  { q: "Who led the Israelites out of Egypt?", options: ["Moses", "Aaron", "Joseph", "Samuel"], answer: 0 },
  { q: "What is the last book of the Bible?", options: ["Jude", "Acts", "Revelation", "Malachi"], answer: 2 },
  { q: "Which disciple denied Jesus three times?", options: ["John", "Thomas", "Andrew", "Peter"], answer: 3 },
  { q: "Who was thrown into the lions' den?", options: ["Daniel", "Elisha", "Gideon", "Isaiah"], answer: 0 },
  { q: "On which day did God rest after creation?", options: ["The third", "The fifth", "The seventh", "The tenth"], answer: 2 },
  { q: "Who wrote most of the Psalms?", options: ["Solomon", "David", "Moses", "Asaph"], answer: 1 },
  { q: "By what earlier name was the apostle Paul known?", options: ["Silas", "Saul", "Simon", "Stephen"], answer: 1 },
  { q: "Who interpreted Pharaoh's dreams in Egypt?", options: ["Joseph", "Daniel", "Moses", "Benjamin"], answer: 0 },
  { q: "What did Jesus use to feed the five thousand?", options: ["Five loaves and two fish", "Seven loaves and a few fish", "Twelve loaves", "Manna"], answer: 0 },
  { q: "Which king asked God for wisdom?", options: ["Saul", "Hezekiah", "Solomon", "Ahab"], answer: 2 },
  { q: "In which garden did Jesus pray before his arrest?", options: ["Eden", "Gethsemane", "Carmel", "Bethany"], answer: 1 },
  { q: "Which of these is a fruit of the Spirit?", options: ["Ambition", "Self-control", "Pride", "Wealth"], answer: 1 },
  { q: "Which book comes right after Acts?", options: ["Romans", "Hebrews", "James", "Galatians"], answer: 0 },
  { q: "Who was the mother of Jesus?", options: ["Martha", "Ruth", "Mary", "Esther"], answer: 2 },
];

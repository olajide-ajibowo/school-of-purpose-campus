from lib import *
L1,L2,L3="4.4.1","4.4.2","4.4.3"
cw=[
S(L1,"What is a prophetic blueprint?","A comprehensive guide to everything the Lord has called you to do, including warnings and enablements","A building plan","A prediction of your future wealth","A list of your achievements"),
S(L1,"How many items does the prophetic blueprint in this programme have?","Thirteen","Five","Seven","Twenty"),
S(L1,"Why is the list of blueprint items not exhaustive?","Revelation is progressive, and God may reveal more","The author forgot some items","Students may add anything they like","It changes every year by rule"),
S(L1,"What structure should each item of your blueprint follow?","Your name, then the item, its definition and your response","Only the item name","A long essay for each item","Questions without answers"),
M(L1,"Which checks should a blueprint pass before you submit it?",["Consistent: every item connects to your purpose","Dated","Confirmed by Scripture, the Spirit's witness and godly people"],["Long and impressive","Copied from the Sample Blueprint"]),
S(L1,"In which course did you study destiny warnings?","Course 2.5","Course 1.1","Course 3.3","Course 4.2"),
S(L1,"What makes a blueprint strong, as the Sample Blueprint shows?","Its items hang together around its purpose","It has the most items","It uses difficult words","It is written quickly"),
S(L2,"What is the Blueprint Defence?","A testing of your blueprint before a panel, not an exam of perfection","A debate you must win","A test of memory","A formality with no feedback"),
S(L2,"What serves as the rubric for the defence?","The five Proofs of Prophetic Destiny","The number of items completed","The length of the presentation","The opinions of your friends"),
S(L2,"Under the proof 'purpose solves a problem', what might the panel ask?","What problem, and for whom?","How much money will it make?","How famous will you become?","Who taught you?"),
S(L2,"About how long should your defence presentation be?","Ten to fifteen minutes","Two minutes","One hour","As long as you like"),
S(L2,"How should you handle a question you cannot yet answer?","Be honest and say 'I don't know yet'","Make up an answer","Change the subject","Refuse to answer"),
SH(L2,"Complete the line: 'Receive counsel. Then ______ it.' (one word)","examine"),
M(L3,"What are the steps of defence day?",["Present","Listen","Revise","Sign off"],["Argue"]),
TF(L3,"Once your blueprint is signed off, discovery is finished.",False),
S(L3,"What does the Lionel Richie story in this lesson teach?","Delivering your assignment can help people in ways you may never see","Music is the only valid purpose","Day-dreaming is always wasteful","Fame is the goal of purpose"),
S(L3,"What is the 'only barrier' to delivering your purpose today, according to this lesson?","You","Distance","Money","Technology"),
SH(L3,"Complete the line: 'The sole goal of everyone should be to die ______.' (one word)","empty"),
S(L3,"What are the four phases of the journey, in order?","Awaken, Discover, Become, Deploy","Discover, Awaken, Deploy, Become","Deploy, Become, Discover, Awaken","Become, Awaken, Deploy, Discover"),
S(L3,"What does 'stay connected, and the Source will create the resource' mean?","As you stay connected to God, He provides what your purpose needs","You must find all resources before starting","Connections with rich people bring success","Resources come only from the internet"),
]
asg=[
E(L1,"Compile your full prophetic blueprint using the Clean Sheet format: your name, each of the thirteen items, its definition and your response. Note which items are still thin and how you will seek God and confirmation for them.",20),
E(L2,"Prepare your defence: for each of the five Proofs of Prophetic Destiny, write the evidence you will present. Write the three questions you most hope nobody asks, answer them honestly, and record the feedback from your rehearsal."),
E(L3,"After your defence, write your commissioning statement: who God made you and what you are going to deliver. Add the feedback you received and what you will change, your first 90 days of deployment, and who you will report back to."),
]
save("4.4",cw,asg)

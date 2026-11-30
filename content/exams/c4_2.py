from lib import *
L1,L2,L3="4.2.1","4.2.2","4.2.3"
cw=[
SH(L1,"Complete the line: 'If God must help man, it is through ______.' (one word)","man"),
S(L1,"How does the blueprint sheet define destiny helpers?","People God sends to assist you in fulfilling your prophetic blueprint","People who owe you favours","Only family members","Anyone with money"),
S(L1,"What does Ezekiel 22:30 show about how God works?","God looks for people to stand in the gap; He chooses to work through people","God never uses people","God works only through angels","God does not need anyone"),
S(L1,"Who can be a destiny helper?","Anyone God sends: men or women, businesspeople or children","Only pastors","Only wealthy people","Only people older than you"),
S(L1,"What should you do when you notice a pattern in who helps you?","Enquire of God about it, while staying flexible to the Spirit","Only accept help from that kind of person","Ignore the pattern","Avoid that kind of person"),
S(L1,"What balancing truth may come with a pattern of help?","A pattern of help can also point to a destiny warning","Helpers can never be a risk","Patterns are always coincidence","Warnings cancel your helpers"),
SH(L1,"Complete the line: 'People are messengers. Focus on the ______.' (one word)","sender"),
S(L2,"Who should you share your full vision with?","Confidants","Constituents","Comrades","Everyone you work with"),
S(L2,"Why should you not share your vision with constituents?","They care about what you stand for, not you, and may bypass you","They are always enemies","They never help with goals","They are too busy"),
S(L2,"How long do comrades usually stay?","Until the shared fight is won","For a lifetime","Only one day","They never leave"),
S(L2,"What does Mark 4:33-34 show about how Jesus shared Himself?","He taught the crowds in parables but explained everything to His own disciples","He told everyone everything","He told no one anything","He only spoke to the twelve"),
M(L2,"Which were Jesus' circles of trust, from widest to closest?",["The crowds","The seventy-two","The twelve","The three"],["The Pharisees"]),
TF(L2,"Sharing your full blueprint only with one or two confidants is a form of suspicion.",False),
S(L2,"What does Proverbs 18:24 say about a true friend?","There is a friend who sticks closer than a brother","All friends are unreliable","Friends always compete","Brothers are better than friends"),
S(L3,"What does Hebrews 10:24-25 ask believers to do?","Spur one another on towards love and good deeds and keep meeting together","Meet only on special occasions","Avoid one another","Compete in good deeds"),
M(L3,"What marked the first purpose community in Acts 2?",["Teaching","Fellowship and meals","Prayer and generosity"],["Competition","Private success only"]),
S(L3,"What is an accountability partner?","One trusted person who knows the full truth and meets with you weekly","An audience to perform for","A social media follower","A boss who supervises you"),
S(L3,"Why should accountability be two-way?","It works best between people who both want to grow","Only one person should be accountable","It is quicker","It avoids honesty"),
S(L3,"How does a purpose community differ from digital connections?","It requires something and gives something back","It requires nothing","It is always large","It replaces church"),
SH(L3,"Complete the line: 'Not hundreds who require nothing. A ______ who walk with you.' (one word)","few"),
]
asg=[
E(L1,"List the people who have helped you significantly: who, when and how. Describe the patterns you notice, any warning the pattern may suggest, and draft your Destiny Helper entry. Explain how you will keep your focus on the Sender."),
E(L2,"Map your launch circle without naming anyone who has not agreed: describe the constituents you will partner with, the comrades who share a cause with you, and your one or two confidants. Explain what you will share with each, using how Jesus shared Himself as your model."),
E(L3,"Describe your accountability partnership (your weekly day and time, and the questions you will ask each other) and the purposeful community you will commit to. Explain why deployment needs community, using Acts 2 and Hebrews 10:24-25."),
]
save("4.2",cw,asg)

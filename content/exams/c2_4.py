from lib import *
L1,L2,L3="2.4.1","2.4.2","2.4.3"
cw=[
S(L1,"What is a name code?","The decoding of the prophetic meaning of your name as it relates to your purpose","A secret password for prayer","The name your friends call you","A code used to verify certificates"),
S(L1,"Why does the lesson say names matter in the spirit?","Names are identities in the spirit and connect to your purpose","Names decide how wealthy you will be","Names have no spiritual meaning","Only biblical names have meaning"),
S(L1,"Who could not fulfil his purpose until God changed his name?","Jacob, who became Israel","Moses","Joseph","David"),
S(L1,"What did the name Peter (Cephas) signify about Simon's future?","His role as a foundational leader, like a rock, in the early Church","That he would become a fisherman again","That he would be a king","That he would write most of the New Testament"),
S(L1,"What does the name Jesus (Yeshua) mean, and how does it relate to His purpose?","'Yahweh saves': He came to save His people from their sins","'King of kings': He came to rule nations","'Teacher': He came to teach the law","'Healer': He came only to heal the sick"),
S(L1,"How are name codes discovered?","They are revealed by God, not calculated","By numerology","By choosing a new name you like","By asking a stranger"),
TF(L1,"If your name carries a hard meaning, it cancels your purpose.",False),
S(L1,"What role does a name code play in your blueprint?","It confirms what your encounters reveal; it is not the foundation","It replaces your encounters","It decides your purpose on its own","It has no role"),
S(L2,"Why could Peter correctly say who Jesus was?","It was revealed to him by the Father, not learned from people","He read it in a book","He guessed","The crowds told him"),
S(L2,"Why are people's opinions an unreliable source of your identity?","They judge by present realities and cannot see your destiny","People always lie","People are never kind","Opinions are always negative"),
SH(L2,"Complete the line: 'Your identity is in your ______.' (one word)","destiny"),
S(L2,"Which kind of person should you share your vision with?","Confidants","Constituents","Comrades","Anyone who asks"),
S(L2,"What is a 'comrade', in T.D. Jakes' description used in this lesson?","Someone who is against what you are against, helps you fight a cause, then leaves","Someone who loves you and supports your purpose","Someone interested only in what you stand for","A family member"),
S(L2,"What is a 'constituent'?","Someone interested only in what you stand for, not in you","Someone who loves you deeply","Someone who opposes you","A mentor"),
S(L2,"What does 1 Peter 2:9 say about who you are?","A chosen people, a royal priesthood, a holy nation, God's special possession","An average person","Someone defined by past failures","A servant with no inheritance"),
S(L2,"What does it mean to 'let your vision kill your desert'?","Don't let your present hardships define you; let your vision overcome them","Avoid all difficult places","Give up your vision in hard times","Move to a new country"),
S(L3,"What is your contemporary tribe?","People in today's world, such as mentors, who share aspects of your blueprint","Bible characters who mirror your destiny","Your ethnic group","Your followers on social media"),
TF(L3,"You can have more than one person in your tribe, each sharing a different aspect of your blueprint.",True),
S(L3,"What does Hebrews 13:7 encourage regarding leaders who spoke God's word to you?","Consider the outcome of their way of life and imitate their faith","Ignore them once you grow","Compete with them","Copy their exact careers"),
M(L3,"What do you look for when you mirror someone's life?",["Their challenges","How they overcame, or why they didn't","The adjustments and expectations for your own life"],["Their income","How to become exactly like them"]),
S(L3,"What is the danger the lesson warns of when studying your tribe?","Comparing yourself with them instead of learning from them","Learning too much from them","Studying too many Bible characters","Asking mentors for help"),
S(L3,"What does Galatians 6:4-5 encourage?","Pay attention to your own work, so you won't need to compare yourself with anyone","Compare your work with others to improve","Let others carry your responsibilities","Work only for recognition"),
]
asg=[
E(L1,"Write the meaning of each of your names and why your parents chose them. Then explain, from prayer, prophecy or Scripture, how these meanings connect to your purpose, calling or assignments, and draft your Name Code entry."),
E(L2,"List the labels people have given you based on your present or past. Contrast them with what God has said about you in Scripture, your encounters and your name code. Then explain who your confidants are and what you will share with them."),
E(L3,"Complete your Tribe item: name your biblical tribe and two to four people in your contemporary tribe, the aspect of your blueprint each one mirrors, one challenge one of them faced and how they handled it, and the adjustments and expectations you draw from it."),
]
save("2.4",cw,asg)

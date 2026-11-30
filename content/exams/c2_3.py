from lib import *
L1,L2,L3,L4,L5="2.3.1","2.3.2","2.3.3","2.3.4","2.3.5"
cw=[
M(L1,"What are the three Ts of talent?",["Trace","Train","Trade"],["Test","Tell"]),
S(L1,"What is a talent?","An innate ability from God designed for your unique assignments","A skill you can only learn at school","A spiritual gift from the Holy Spirit","A hobby with no link to purpose"),
M(L1,"Through what does your gift make room for your purpose?",["People","Places","Resources"],["Luck","Titles"]),
SH(L1,"Complete the line: 'If purpose is the lock, talent is the ______.' (one word)","key"),
S(L1,"Many people see their gift but do not recognise it. What is the problem, according to this lesson?","They are not looking with knowledge and understanding","They have no gifts","They are too young","Gifts are only for some people"),
S(L1,"What does 'What God calls for, He provides for' mean for your talents?","If God called you to a purpose, He has already placed the gifts for it inside you","God provides money before He calls you","You must provide your own gifts","Calling and gifts are unrelated"),
S(L2,"Why is it not enough just to trace and trade a talent?","Talents need training to reach their full potential and become marketable","Tracing a talent is a waste of time","Trading is sinful","Talents never change"),
S(L2,"How does a trained ability differ from a natural ability?","It shows up consistently and reliably, even under pressure","It is given at birth","It is raw and uneven","It cannot be useful to others"),
S(L2,"What does the parable of the talents (Matthew 25:15) teach about comparison?","People receive different amounts according to their abilities, so run your own race","Everyone receives exactly the same","Those with fewer talents are less loved","You should copy the person with the most talents"),
SH(L2,"Complete the line: 'If you do not grow something you want, something you don't ______ will grow.' (one word)","want"),
S(L2,"Someone wants to be a good public speaker but never practises speaking in public. What is happening?","Unintentional growth: their lack of skill and stage fright are growing","Nothing is happening","Their talent is growing naturally","They are being humble"),
S(L2,"What is one of the most effective ways to train a talent?","Service, even in unpaid roles","Waiting until you are paid","Comparing yourself with others","Keeping it to yourself"),
S(L3,"What does it mean that 'your talent sponsors your purpose'?","A trained talent can become a marketable skill that funds your purpose","Your purpose pays for your talent","Talents must be given away for free","Purpose has no financial needs"),
S(L3,"What was the problem of the servant who buried his master's money?","Fear","Laziness alone","He had too little to start with","He did not know the master"),
TF(L3,"Many talents are buried today because they are too small to matter.",False),
S(L3,"What lesson does the story of Jack Ma teach in this course?","Don't let a bad situation distract you from what is within you; problem solvers create value","Rejection proves you have no talent","Success comes without rejection","Only technology talents matter"),
S(L3,"What is the order from gift to sponsor?","Trace, train, trade, sponsor","Trade, trace, train, sponsor","Sponsor, trade, train, trace","Train, sponsor, trace, trade"),
S(L3,"Which of these may be traded for financial gain to sponsor your purpose?","Your talents","Your spiritual gifts","Both talents and spiritual gifts","Neither"),
S(L4,"How do spiritual gifts differ from talents?","They are supernatural, going beyond physical abilities","They are learned at school","They are weaker than talents","They are only for pastors"),
M(L4,"Which of these gifts appear in Romans 12 or 1 Corinthians 12?",["Prophecy","Word of knowledge","Administration"],["Baking","Beautifying spaces"]),
S(L4,"Why must spiritual gifts never be used for financial gain?","They are freely received and should be used only as the Holy Spirit directs","They are worth too little","Using them for gain is illegal","They stop working after one use"),
SH(L4,"Complete the line: 'A spiritual gift is a resource. God is the ______.' (one word)","source"),
S(L4,"How do you discover your spiritual gifts?","By looking up, within and around, and through mentorship and service","By taking an online quiz","By copying a famous preacher","By asking for gifts you admire"),
S(L5,"Before writing a spiritual gift on your blueprint sheet, what should you check?","Has it operated more than once, built others up, and been confirmed by mature believers?","Does it make you look impressive?","Can you earn money from it?","Do your friends have the same gift?"),
S(L5,"How should entries on your blueprint sheet be written?","Short, specific phrases, with dates where possible","Long essays about each gift","Only the gifts you wish you had","Without any evidence"),
S(L5,"According to 1 Peter 4:10, why were gifts given?","To serve others, as faithful stewards of God's grace","To make us famous","To compete with others","To keep for ourselves"),
]
asg=[
E(L2,"Choose one of your talents. Explain whether it is mostly natural or already trained, what is still raw about it, what you will learn in the next 90 days, and where you will serve in order to train it."),
E(L3,"Describe how one of your talents could become a marketable skill that sponsors your purpose. Who has a problem it solves, what would make it excellent enough to trade, and what is your first step this month?"),
E(L5,"Fill your Talent and Spiritual Gift items. List your talents and spiritual gifts with one piece of evidence or example for each, explain how you tested them, and say why talents may sponsor your purpose while spiritual gifts must never be traded."),
]
save("2.3",cw,asg)

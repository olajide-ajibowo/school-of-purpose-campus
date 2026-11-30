from lib import *
L1,L2,L3,L4,L5=[f"3.5.{i}" for i in range(1,6)]
cw=[
SH(L1,"Complete the line: 'Being ______ could be a gift.' (one word)","tired"),
S(L1,"When we feel tired or dissatisfied, what are we often too quick to conclude?","That it is laziness or a spiritual attack","That God is speaking","That we need to change something","That we need rest"),
M(L1,"What can tiredness be a signal to do?",["Rest","Re-evaluate how you spend your time and energy","Make a change"],["Give up on your purpose","Blame others"]),
S(L1,"What does the rice-and-stew lesson teach?","Change often comes when you grow tired of the same routine","Never change how you do things","Your parents are always wrong","Tiredness is always laziness"),
S(L1,"What did the sons of Issachar understand (1 Chronicles 12:32)?","The times, and what Israel should do","How to build the temple","How to fight wars","How to farm"),
S(L2,"What does 'everything you want is spelt T.I.M.E' mean?","Growth and the things you desire come through seasons and patience","Time is money","Everything comes instantly","Time is not important"),
S(L2,"What is the 'microwave generation' mindset?","Wanting answers instantly and worrying when they do not come","Cooking quickly","Being patient","Planning far ahead"),
S(L2,"What two reasons might explain why you do not yet have something you want?","It is either 'not meant' or 'not yet'","It is always 'never'","It is always 'now'","Other people are blocking it"),
S(L2,"What should you do with desires that are 'not meant' for you?","Bring them to God and let Him prune them","Pursue them harder","Blame God","Hide them"),
S(L2,"What does Romans 8:24 (MSG) say about waiting?","Waiting does not diminish us; we are enlarged in the waiting, like a pregnant mother","Waiting is wasted time","Waiting is a punishment","Waiting means you have failed"),
M(L2,"What are the stages of the pregnant mother's way of waiting?",["Conceive: be clear about what you want","Take steps","Wait patiently"],["Worry constantly","Give up when it takes long"]),
S(L3,"What do early leadership failures become, according to this lesson?","Training for later leadership","Proof you cannot lead","Reasons to avoid leadership","Nothing important"),
S(L3,"What made the difference at the next opportunity after a failure?","Being better prepared, more confident and enthusiastic","Luck","Having more money","Avoiding responsibility"),
SH(L3,"Complete the line: 'It is impossible until it's ______.' (one word)","done"),
S(L3,"What does 'the crown picks the scars' mean?","Those ready to persevere and push through their scars until they win are the ones crowned","Only people without scars succeed","Scars disqualify you","Crowns are given randomly"),
S(L3,"What does grit help you do?","Keep going uphill when you want to quit","Avoid all difficulty","Win without effort","Impress others"),
S(L4,"What can hype from friends set you up for?","Disappointment","Guaranteed success","Better skills","Humility"),
S(L4,"What does disappointment often tempt us to do?","Save face: pretend, blame or cover it up","Become more honest","Celebrate others","Pray more"),
S(L4,"What does Galatians 1:10 ask?","Whether we are trying to win human approval or God's","Whether we have enough friends","Whether we are rich","Whether we are famous"),
S(L4,"What is a personal 'award system'?","Celebrating your own wins, however small, without depending on people's praise","Giving yourself medals in public","Asking others to praise you","Replacing thanksgiving to God"),
TF(L4,"Creating your own award system replaces thanksgiving to God.",False),
S(L5,"What kind of friends are 'a weapon in your arsenal'?","Friends who tell you what you need, not just what you want to hear","Friends who agree with everything","Friends who are famous","Friends who never give advice"),
S(L5,"How should you treat counsel, according to this lesson?","Receive it, then examine it without prejudice","Accept all counsel blindly","Reject counsel from people who discourage you","Ignore all counsel"),
S(L5,"What does Matthew 10:16 ask believers to be?","As shrewd as snakes and as innocent as doves","As strong as lions","As quiet as mice","As fast as eagles"),
S(L5,"What does this lesson say about some fights?","Some victories are better won by walking away","Every fight must be won","Walking away is always cowardice","Fighting protects your purpose"),
M(L5,"What are the parts of a scars-to-stars testimony?",["The scar","The process","The star","The praise"],["The excuse"]),
]
asg=[
E(L2,"Describe something you want badly right now. Explain what steps you have taken, whether it feels like 'not yet' or 'not meant' and why, and how you will wait well: what you will keep doing and what you will stop worrying about."),
E(L4,"Describe a time you expected recognition and didn't receive it, and how you responded. Then design your personal award system: which wins you will celebrate, how you will celebrate them, and how you will keep God's approval above people's praise."),
E(L5,"Write your scars-to-stars testimony in about one page: the scar (a painful season, failure or disappointment), the process (what you learned and how God was at work), the star (what it is becoming), and the praise. Share only what you are comfortable sharing."),
]
save("3.5",cw,asg)

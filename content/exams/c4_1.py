from lib import *
L1,L2,L3,L4="4.1.1","4.1.2","4.1.3","4.1.4"
cw=[
S(L1,"How does the blueprint sheet define your target audience?","The people you are called to solve problems for","Your followers on social media","Your family members only","Everyone in the world"),
S(L1,"What does 'your prophetic blueprint is not to serve you' mean?","Your purpose is targeted at others: people, places, nations or families","You should not benefit from your purpose at all","Your blueprint belongs to your church","You are unimportant to God"),
S(L1,"What did God tell Abraham in Genesis 12:2-3?","He would be blessed and be a blessing to all peoples","He would be blessed only for himself","He would never leave home","He would rule the whole earth"),
S(L1,"How is your target audience related to your assignments?","It is your niche, directly proportional to your assignments","It is always the whole world","It is always your home country","It has no relationship to your assignments"),
TF(L1,"Being born in Nigeria automatically makes Nigeria your target audience.",False),
S(L1,"How is your target audience discovered?","Through a journey in the spirit, by asking God","By logical calculation","By choosing the largest group","By copying someone else's audience"),
S(L1,"Which earlier work can hold clues to your audience?","The people who share your repeated pain and appear in your encounters","Your exam results","Your favourite films","Your bank statements"),
S(L2,"What might 'the problem you cannot stand' be?","The problem you were born to solve","A sign you should avoid that area","Something to complain about online","Someone else's responsibility"),
S(L2,"How did Moses and Nehemiah respond differently to the same kind of burden?","Moses acted on impulse; Nehemiah prayed, waited and planned","Moses prayed; Nehemiah acted on impulse","Both acted immediately","Both ignored the burden"),
S(L2,"How long did Nehemiah carry his burden in prayer before acting?","About four months","One day","Forty years","He did not pray"),
S(L2,"What does Romans 8:6 say about the carnal and spiritual mind?","To be carnally minded is death; to be spiritually minded is life and peace","Both lead to the same place","The carnal mind is more practical","The spiritual mind is boring"),
S(L2,"Someone sees a loophole in the law and uses it for personal gain. What does this lesson say?","That is not what the Creator made you for; purpose solves problems, it does not cause them","That is wisdom","That is their purpose","It is acceptable if no one finds out"),
M(L2,"Which steps help you respond to a problem you keep seeing?",["Notice it","Pray about it","Identify who suffers from it"],["Ignore it","Exploit it"]),
S(L2,"What does the earmuffs story teach?","Purpose can surface in response to something around you","Only big problems matter","Inventions come only to adults","Friends' laughter means you are wrong"),
S(L3,"What did God reveal to Bezalel about his gift?","How, why and where to use it, and for whom","Only that he was talented","Only how much he would earn","Nothing beyond his name"),
S(L3,"Who did God appoint to work with Bezalel?","Oholiab","Aaron","Joshua","Caleb"),
S(L3,"What was Bezalel's gift of craftsmanship for?","Building the tabernacle, a dwelling place where God would meet His people","A private art collection","Selling to other nations","Decorating his own house"),
S(L3,"What does Psalm 119:105 suggest about discovering your audience?","God's word is a lamp for the next step, so He shows you step by step","You will see the whole road at once","Light is not needed","You must find it without God"),
TF(L3,"Your talents and spiritual gifts find their meaning among the people you are sent to.",True),
M(L4,"Which three things must you know well to walk in connection with others?",["The problem","The solution","The recipient"],["The profit","The competition"]),
SH(L4,"Complete the line: 'Locks don't open by ______.' (one word)","luck"),
S(L4,"What mentality does this lesson warn against?","'Me and my family only': working only for personal future gain","Serving others","Thinking about beneficiaries","Being part of the body of Christ"),
S(L4,"What does God's creation of light, sky, seas and land show?","He created with a sense of connection to the beneficiaries","He created only for Himself","Creation has no purpose","Only humans matter"),
S(L4,"What does Philippians 2:4 ask?","Look not only to your own interests but also to the interests of others","Look only to your own interests","Avoid other people's problems","Compete with others"),
]
asg=[
E(L2,"Name the problem in your society that burdens you most and keeps returning to you. Describe who suffers from it, and contrast how you might respond like Moses (impulse) or like Nehemiah (prayer, waiting and planning)."),
E(L3,"For seven days, ask God how, why, where and for whom you should use your gift, and who He has appointed to work with you. Record what you sensed each day from Scripture, prayer and circumstances, and what it suggests about your audience."),
E(L4,"Fill your Target Audience item: describe the problem as precisely as you can, the solution you bring through your purpose and gifts, your target audience in three to five short entries, and one way you will begin to serve them next month."),
]
save("4.1",cw,asg)

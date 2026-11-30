from lib import *
L1,L2,L3,L4="2.5.1","2.5.2","2.5.3","2.5.4"
cw=[
S(L1,"What are destiny warnings?","Red flags that could hinder the fulfilment of your purpose","Prophecies of disaster","Punishments for past sins","Warnings meant only for leaders"),
S(L1,"What determines the kind of destiny warnings a person has?","The nature of their purpose","Their age","Their country","Their income"),
TF(L1,"Destiny warnings are always about sinful or bad things.",False),
S(L1,"Which biblical example shows warnings that are not about bad things?","The Nazirite vow: no wine and no razor on the head","The Ten Commandments","The parable of the talents","The Lord's Prayer"),
S(L1,"What does 1 Corinthians 6:12 teach about destiny warnings?","Something can be lawful yet not expedient for you","Everything lawful is good for you","Nothing is lawful for believers","Only sinful things need to be avoided"),
SH(L1,"Complete the line: 'In destiny, prevention is better than ______.' (one word)","cure"),
S(L1,"How can you discover your destiny warnings?","Ask the Holy Spirit prayerfully, and notice patterns, people and situations He uses","Copy another person's warnings","Guess based on your fears","Ignore them until something goes wrong"),
SH(L2,"What is man's response to God's love, according to this lesson? (one word)","consecration"),
S(L2,"What does consecration mean?","Being set apart for God","Being famous in church","Being free to do anything","Being better than others"),
S(L2,"What determines the extent to which you fulfil your purpose?","The magnitude of your consecration","The size of your church","Your level of education","How many people follow you"),
S(L2,"Why is consecration described as a covenant rather than an ordinary agreement?","It is sealed with blood: Jesus shed His blood, and our response is to set ourselves apart","It can be broken at any time","It is a legal contract","It only lasts a year"),
S(L2,"What keeps a discovered purpose alive?","Consecration","Popularity","Money","Talent alone"),
M(L2,"What are the three levels of God's will?",["The general will","The permissive will","The perfect will"],["The popular will","The personal will"]),
S(L2,"Who walks in the perfect will of God?","The consecrated","Everyone who attends church","Those with the most gifts","Those who never struggle"),
S(L3,"What are the three parts in 'the Caller, the call and the called'?","God, what He calls you to, and you","Pastor, church and member","Parent, career and child","Teacher, lesson and student"),
S(L3,"What posture is needed to meet the Caller?","Brokenness: empty of ego, personal agendas and hidden motives","Pride in your achievements","Confidence in your own understanding","Silence about your weaknesses"),
S(L3,"What does Matthew 5:3 say about the poor in spirit?","Theirs is the kingdom of heaven","They will become rich","They will never suffer","They should try harder"),
M(L3,"Which are marks of alignment with God's will?",["Trusting God with all your heart","Seeking first His kingdom","Enduring to the end"],["Leaning on your own understanding","Seeking validation first"]),
TF(L3,"Consecration has an expiry date once your purpose is fulfilled.",False),
S(L3,"What does alignment with God's will help you recognise?","That the pain you endure is connected to your purpose and is never in vain","That you will never feel pain","That pain is always a punishment","That you no longer need God"),
S(L4,"How should each destiny warning be written on your blueprint sheet?","As a short, specific, personal red flag","As a long story","As a general rule for everyone","Without any evidence"),
S(L4,"What should each destiny warning be paired with?","A consecration response: what you will do or stay away from","A prophecy","A financial goal","A list of people to blame"),
SH(L4,"Complete the line: 'Your warnings tell you what to guard; your ______ is how you guard it.' (one word)","consecration"),
S(L4,"In the Sample Blueprint, why is 'a shut mouth' a warning for Methuselah John?","His purpose is to be a light bearer, so silence would threaten his destiny","Speaking is a sin for him","He is called to be silent","It is a general rule for all believers"),
]
asg=[
E(L1,"Explain how the nature of your purpose shapes your destiny warnings. Describe recurring patterns of temptation, betrayal or attack in your life, and permissible things the Holy Spirit has asked you to avoid."),
E(L2,"Answer the question 'What's your consecration?' Name the areas where God is asking you to be set apart, things that are permissible but not beneficial for your purpose, and whether you are living in the general, permissive or perfect will in each."),
E(L4,"Fill your Destiny Warning item: list three to six warnings, the evidence behind each one, the consecration response you pair with it, and who will review them with you and when."),
]
save("2.5",cw,asg)

from lib import *
L1,L2,L3,L4="2.2.1","2.2.2","2.2.3","2.2.4"
cw=[
S(L1,"What is the difference between 'the pain of purpose' and 'the purpose of pain'?","The first is the burden of pursuing purpose; the second is what God does with pain to shape you","They mean exactly the same thing","The first is from the devil; the second is from God","The first is physical pain; the second is emotional pain"),
S(L1,"A dream that once inspired you starts to feel bitter. What does this lesson suggest it may be?","The burden of purpose, not necessarily a curse","Proof that the dream was never from God","A sign to abandon the dream","Punishment for past sins"),
TF(L1,"God sends pain to afflict people who are pursuing their purpose.",False),
S(L1,"What does the story of Mary teach about favour?","Favour does not always arrive as breakthrough; it can be disguised as shame and pain","Favour always brings immediate comfort","Favour is only for priests","Shame means favour has been withdrawn"),
S(L1,"Why does the lesson say you cannot pray away the pain of purpose?","It is part of how God shapes you; instead, focus on God and He will show you the why","Prayer does not work","God does not hear prayers about pain","Fasting is more powerful than prayer"),
S(L1,"How is the magnitude of your pain related to your purpose?","It is directly proportional to the magnitude of your purpose","Bigger pain means a smaller purpose","There is no relationship","Pain only comes to people without purpose"),
S(L1,"What should you do if the pain you are carrying feels too heavy?","Speak to your pastor, a mentor or a trusted adult, and keep bringing it to God","Carry it alone in silence","Stop pursuing your purpose","Post about it on social media for validation"),
S(L2,"What does the picture of the potter teach?","Even while you are pressed and moulded, God never lets go of you","God throws away clay that looks formless","Pain means God has finished with you","You must shape yourself"),
SH(L2,"In the School of Purpose, we don't call pain, pain. What do we call it? (one word)","process"),
S(L2,"What does Genesis 50:20 show about painful experiences?","What others intended for harm, God can use for good","Painful experiences have no meaning","God causes harm to teach lessons","Joseph's brothers did nothing wrong"),
TF(L2,"God orchestrates our pain, but He can turn it into building blocks.",False),
M(L2,"What does pain give you, according to this lesson?",["A sharper mindset","Equipped hindsight","Foresight"],["Automatic wealth","Freedom from all future trouble"]),
S(L2,"What does understanding the purpose of pain keep you from doing?","Squandering the scars you bear","Ever feeling pain again","Needing God","Helping others"),
S(L2,"What does John 16:33 promise alongside trouble in this world?","Peace in Christ, who has overcome the world","A life without any trouble","Riches after suffering","That trouble only comes to unbelievers"),
S(L3,"When the same kind of pain keeps returning, what should you look for?","The theme that repeats, not just the event","Someone to blame","A way to avoid all pain","A new church"),
SH(L3,"Complete the line: 'Your scars will make you a ______.' (one word)","star"),
S(L3,"Who are often the people you are sent to?","People who share your repeated pain","People who have never suffered","Only famous people","Only your family"),
S(L3,"What does 2 Corinthians 1:3-4 teach about comfort?","God comforts us so that we can comfort others with the same comfort","Comfort should be kept for ourselves","Only pastors can comfort others","Comfort comes only after trouble ends"),
M(L3,"Which steps help you trace your repeated-pain pattern?",["List your painful seasons by age","Circle the themes that repeat","Notice who you relate to most easily because of what you have been through"],["Blame others for each season","Forget the painful seasons quickly"]),
TF(L3,"Every painful experience is a signal of your purpose.",False),
S(L4,"What is the 'backstage'?","The hidden season of preparation before your purpose is seen","A time of rest with no responsibilities","The period after you retire","A place to hide from God"),
S(L4,"Why should you resist hastily claiming your passions, talents and life issues as your purpose?","God needs to confirm what they mean in the backstage","They are never related to purpose","Claiming them is sinful","Others will copy them"),
M(L4,"What is the backstage for?",["Building foundations your purpose will stand on","Training through fasting, deep study and prayer"],["Seeking validation on social media","Performing for an audience"]),
SH(L4,"Complete the line: 'Your purpose is not a performance for an audience, but a ______ to fulfil.' (one word)","mission"),
S(L4,"What does Colossians 3:2 tell believers to set their minds on?","Things above, not earthly things","Earthly success","Other people's opinions","Their past failures"),
]
asg=[
E(L1,"Describe a dream or vision in your life that has started to feel heavy or bitter. Using this lesson, explain whether it may be the burden of purpose, and how favour has sometimes come to you dressed as shame or pain."),
E(L3,"Trace your repeated-pain pattern: list your painful seasons, name the themes that repeat, and write what each season built in you. Explain who you now relate to most easily, and what this may suggest about the people you are sent to. Share only what you are comfortable sharing."),
E(L4,"Write your 30-day backstage plan. Name the passions or talents you have been quick to call your purpose, where you have sought validation instead of preparation, the disciplines you will practise (when and for how long), and who will hold you accountable."),
]
save("2.2",cw,asg)

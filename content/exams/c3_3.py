from lib import *
L1,L2,L3,L4="3.3.1","3.3.2","3.3.3","3.3.4"
cw=[
S(L1,"What does a forensic Routine Audit reveal?","Whose agenda your time, attention, appetite and identity are really serving","How many friends you have","How much you earn","Which church you should attend"),
M(L1,"Which rules apply when doing the Routine Audit?",["Describe what is, not what you aspire to","Resist the urge to justify","Name the engineer honestly"],["Record only your best days","Defend each habit as you write it"]),
S(L1,"In the book's sample time audit, nine of eleven blocks were installed. How does the lesson describe this?","Not a character failure but an engineering success","Proof of laziness","A normal, healthy day","A sign the person has no purpose"),
S(L1,"What does the Engineering Access Score measure?","How much access outside systems have to ten key points in your day","Your income","Your exam results","How often you go to church"),
S(L1,"For most people, what is the single highest-leverage change?","The morning","Changing jobs","Moving house","Buying a new phone"),
SH(L1,"Complete the line: 'The audit is not the punishment. It is the ______.' (one word)","preparation"),
M(L2,"What are the three principles of the rebuild?",["Sequence over simultaneity","Architecture over willpower","Identity before behaviour"],["Change everything at once","Rely on motivation"]),
S(L2,"Why is 'architecture over willpower' important?","Willpower is finite, but structure persists and makes the right routine the easy path","Willpower is unlimited","Architecture means building a new house","Structure makes habits harder"),
M(L2,"What are the three non-negotiables of the guarded morning?",["No screen before the Spirit","The John 5:19 structure: silence, Scripture and prayer","A written daily intention"],["Checking news first","A long to-do list"]),
S(L2,"What is a 'deep work block'?","60 to 90 minutes of single-task work on your most important assignment, with your phone in another room","A gym session","A day off","An hour of social media"),
S(L2,"What does the notification audit require?","Turning off every non-essential notification","Reducing notifications slightly","Turning on more alerts","Deleting your phone"),
SH(L2,"Complete the line: 'You are not relaxing when you scroll. You are being ______.' (one word)","captured"),
S(L2,"How should you respond when the new routine feels hard in the first weeks?","Persist: it is the old engineering resisting the new","Stop, because it is not working","Add all the other pillars at once","Return to your old routine"),
S(L3,"What is the 'Daniel baseline' in Pillar 3?","A default of vegetables, whole grains, legumes, fruit, unprocessed protein and water","Fasting every day","Eating only once a week","Avoiding all food from markets"),
S(L3,"Why does identity change matter more than behaviour change alone?","Behaviour change without identity change is fragile; identity change produces behaviour change from inside","Behaviour does not matter","Identity cannot change","They are unrelated"),
M(L3,"Which practices belong to Pillar 4, the identity anchor?",["A daily declaration read aloud each morning","A prophetic purpose statement","A thirty-day comparison fast"],["A new wardrobe","A larger social media following"]),
S(L3,"What should you do with each shame story that fights your identity?","Write a reply to it from Scripture","Accept it as true","Share it online","Ignore it completely"),
SH(L3,"Complete the line: 'Counter-engineering alone is fragile. In community, it is ______.' (one word)","resilient"),
S(L3,"What does Ecclesiastes 4:12 say about a cord of three strands?","It is not quickly broken","It is too heavy to carry","It is weaker than one strand","It must be cut"),
S(L4,"Why does the rebuild run over twelve weeks in sequence?","Changing everything at once produces overwhelm and a retreat to old patterns","Twelve weeks is a holy number","It is the length of every course","Because routines never last"),
S(L4,"What should be the focus of weeks 1 to 4 of the twelve-week programme?","Pillar 1: the guarded morning","Pillar 5: community","Pillar 3: food","All five pillars together"),
M(L4,"Which are the three 'load-bearing walls' of your weekly architecture?",["The Sabbath","The guarded morning","The deep work investment"],["Daily entertainment","A long commute"]),
S(L4,"About how long do new routines take to become automatic, according to the research cited?","About 66 days on average","21 days exactly","One week","One year"),
S(L4,"What is the order of the progression as new routines take root?","Resistance, stabilisation, identity shift, then fruitfulness","Fruitfulness first, then resistance","Identity shift, then resistance","There is no progression"),
SH(L4,"Complete the question: 'Your routine will be engineered. The question is: by ______?' (one word)","whom"),
]
asg=[
E(L1,"Complete the Routine Audit and summarise it: how many of your time blocks are chosen and how many installed, your Engineering Access Score with your three highest invasion points, the installed belief that most contradicts Jeremiah 1:5 and where it came from, and your single highest-leverage change."),
E(L3,"Write your daily identity declaration (three or four sentences) and your one-paragraph prophetic purpose statement. Then explain who your accountability partner is, when you will meet, and which two engineered food items you will remove for thirty days."),
E(L4,"Plan your twelve-week rebuild: your start and review dates, your weekly architecture (deep work, relationships, learning and Sabbath days), how you will track your 28 days of the guarded morning, and how you will measure progress against your Routine Audit at week 12."),
]
save("3.3",cw,asg)

from lib import *
L1,L2,L3,L4,L5=[f"3.4.{i}" for i in range(1,6)]
cw=[
S(L1,"Why is the mind central to purpose?","It is the channel through which your purpose finds expression and generates ideas to solve problems","It decides your family background","It replaces the need for prayer","It has nothing to do with purpose"),
S(L1,"What does Hebrews 11:3 teach about the seen and the unseen?","What we see was created by what we don't see","Only the visible is real","The unseen is unimportant","The seen came before the unseen"),
S(L1,"Why should you guard your heart and mind with all diligence (Proverbs 4:23)?","Out of it flow the issues of life","It is easily lost","Others will steal your ideas","It makes you more popular"),
SH(L1,"Complete the line: 'If you do not know, your life will not ______.' (one word)","glow"),
S(L1,"How does your purpose act as a filter for your mind?","It tells you which information to accept and which to sieve out","It blocks all new information","It accepts everything","It has no effect on what you learn"),
S(L1,"What does Beethoven's story teach in this lesson?","A mind fed with deep knowledge can keep you going even when circumstances fail","Talent needs no knowledge","Losing a sense ends your purpose","Music is the only purpose that matters"),
S(L2,"Where do ideas ultimately come from, according to this lesson?","God, whether innate or learned from the environment","Only from school","Only from experience","Only from other people"),
M(L2,"What does a good idea attract?",["Resources","People","Places"],["Problems","Rivals only"]),
S(L2,"What do the 'God Wide Web' and the 'World Wide Web' represent?","Seeking direction in God's presence and researching information","Two social media platforms","Prayer and entertainment","Church websites"),
S(L2,"What does 'the trend is not always the purpose' mean?","Popular activities may not be what God made you for; purpose creates the trend you should follow","You should always follow trends","Trends are sinful","Purpose never changes"),
M(L2,"What must a good idea be, according to this lesson?",["Feasible","Reliable","Original"],["Expensive","Popular"]),
SH(L2,"Complete the line: 'Worry is a misuse of your ______.' (one word)","imagination"),
S(L3,"What is vision?","The ability to see where you are going through your inner sense, before you get there physically","Good eyesight","A plan for this week only","A dream you forget"),
S(L3,"Where are visions found, according to this lesson?","In stillness, meditation and understanding","In places of distraction","On social media","In crowds"),
S(L3,"In the story of the three bricklayers, what did the third one see?","The vision: building a cathedral","Only the task of laying bricks","Only a wall","Nothing at all"),
S(L3,"What is the difference between reality and vision?","Reality is what you saw; vision is what you are seeing","They are the same","Vision is fantasy; reality is truth","Reality is the future"),
TF(L3,"Choosing not to live a purpose-driven life is not a decision.",False),
S(L4,"What is the great secret to failure?","The lack of preparedness","Lack of money","Bad luck","Too much planning"),
S(L4,"What do ants teach in Proverbs 6:6-8?","They prepare in every season without needing a ruler","They work only when watched","They never plan","They rely on others for food"),
M(L4,"Which areas must you prepare holistically?",["Knowledge and skill","Character","A real written plan"],["Popularity","Luck"]),
S(L4,"What is intrinsic motivation?","Motivation born of what you love, rather than outside factors such as money","Motivation from rewards","Motivation from fear","Motivation from others' praise"),
S(L4,"What does the refrigerator in a hot place illustrate?","True self-motivation comes from a source within, from God, not from surrounding forces","Hot places are bad for purpose","Machines are better than people","Motivation depends on your environment"),
S(L5,"What does Joseph's time in prison teach?","Your gift can still work and open doors even when your situation contradicts your vision","Prison ends your purpose","Dreams of leadership are wrong","God forgets people in hard places"),
SH(L5,"Complete the line: 'Do not let your desert kill your vision; let your vision kill your ______.' (one word)","desert"),
TF(L5,"You can be too old or too young for God's purpose.",False),
S(L5,"Why do you need a strong 'why'?","Life will always demand a reason, and a strong why will move you through noise and difficulty","It impresses other people","It replaces planning","It guarantees an easy road"),
]
asg=[
E(L2,"List three ideas you have had and the problem each one solves. Explain which flows from your purpose and which are just trends, and test your strongest idea: is it feasible, reliable and original?"),
E(L4,"Write a first plan for your strongest idea: its vision (your 'cathedral'), what must be true for it to succeed, three milestones with dates, the character and skills you must prepare, and what you will do this week."),
E(L5,"Describe the desert season you are in, what your vision says about it, and your strong why for pursuing your purpose. Explain how Joseph's story and 1 John 4:4 speak to your situation."),
]
save("3.4",cw,asg)

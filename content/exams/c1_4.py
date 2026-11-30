from lib import *
L1,L2,L3="1.4.1","1.4.2","1.4.3"
cw=[
S(L1,"What is your 'biblical tribe'?","The Bible characters who mirror your destiny","The church denomination you belong to","The tribe your parents come from","The people in your Bible study group"),
S(L1,"What do the people in your tribe do for your prophetic blueprint?","They X-ray it: they share a similar purpose, calling, assignment, gifts or warnings","They decide your purpose for you","They replace your need to pray","They give you your calling"),
M(L1,"What does mirroring your life with a Bible character show you?",["Their challenges","Their victories","The adjustments you should make"],["Your exact date of success","Who you should marry"]),
S(L1,"What is the difference between your biblical tribe and your contemporary tribe?","Biblical tribe is Bible characters; contemporary tribe is people in today's world such as mentors","There is no difference","Biblical tribe is your family; contemporary tribe is your friends","Contemporary tribe is only famous people"),
S(L1,"According to 1 Corinthians 10:11, why were the Bible stories written down?","As examples and warnings for us","Only as history","For scholars only","To entertain readers"),
S(L1,"What does the life of Joseph teach in the books?","A dream of leadership can survive prison; let your vision kill your desert","Dreams always come true quickly","Prison means God has rejected you","Leaders should avoid hardship"),
S(L1,"What did Daniel model inside Babylon's system?","Governing his plate and keeping his prayer routine","Adopting Babylon's habits to fit in","Leaving Babylon to keep his faith","Hiding his faith from the king"),
SH(L1,"Complete the line: 'You are a product of ancestral ______.' (one word)","labours","labors"),
S(L2,"What is the first step in mirroring a Bible character?","Read the whole story slowly, from beginning to end","Write your adjustments","Pray for a sign","Choose the character with the most miracles"),
M(L2,"Which of these are steps in the six-step mirroring method?",["Name their blueprint: purpose, calling and assignments","List their challenges and warnings","Pray it through and write what the Holy Spirit shows you"],["Copy their exact life choices","Skip the parts where they failed"]),
S(L2,"What did Moses do when he first acted on his passion to free his people?","He acted in his own strength and timing, killed an Egyptian and fled","He waited patiently for God's directive","He went straight to Pharaoh","He gathered an army"),
SH(L2,"Complete the line: 'Egypt educated Moses. The ______ prepared him.' (one word)","wilderness"),
S(L2,"What adjustment does Moses' story give the student about passion?","Passion is a symptom of purpose, not permission; wait for God's directive","Passion is permission to act immediately","Passion should be ignored","Passion means you have found your calling"),
S(L2,"What expectation does Moses' story set for a believer?","A wilderness season may come before an assignment, as preparation rather than punishment","Assignments come without any delay","Wilderness seasons mean God has rejected you","Education alone is enough preparation"),
S(L2,"How did Moses finally overcome?","He met God at the burning bush and acted on God's directives, not his own","He relied on his Egyptian education","He found new connections in Pharaoh's palace","He gave up his assignment"),
TF(L2,"If you feel a strong push to solve a problem, you should act immediately even if it is not in line with God's word.",False),
S(L3,"Why has sustained Bible reading become hard for many people today?","Attention has been rewired by the attention economy, not because they love God less","People no longer love God","The Bible is out of date","Reading is not important for faith"),
S(L3,"Roughly how long does a chapter of Scripture usually need in sustained focus?","3 to 7 minutes","15 to 30 seconds","Two hours","It needs no focus"),
S(L3,"What does it mean to be 'fighting neurological rewiring with willpower'?","Relying on effort alone instead of changing the structures that fragment attention","Praying harder is the only answer","Your brain cannot change","Willpower is always enough"),
TF(L3,"The capacity for focused attention that has been rewired can be rebuilt.",True),
S(L3,"What does 'take captive every thought' (2 Corinthians 10:5) teach about the mind?","Disciplining the mind is a war, not a gentle exercise","Thoughts cannot be controlled","Only pastors need to control their thoughts","The mind does not affect faith"),
M(L3,"Which actions help rebuild your 'reading muscle'?",["Read 15 uninterrupted minutes daily","Put your phone in another room","Turn off non-essential notifications"],["Read only when you feel inspired","Read while watching videos"]),
S(L3,"What does Philippians 4:8 give you?","A filter for what you feed your mind","A reading plan","A prayer schedule","A list of Bible characters"),
S(L3,"What does the lesson say comparison, anxiety and restlessness are on social platforms?","What the platforms were designed to produce","Accidental side effects","Signs of spiritual maturity","Unrelated to the platforms"),
]
asg=[
E(L1,"Shortlist two or three Bible characters who may explain your life. For each, explain what in their challenges, assignment or gifts resembles what you sense in yourself."),
E(L2,"Mirror one Bible character using the six-step method: read, name their blueprint, list challenges and warnings, note how they overcame or failed, draw your adjustments and expectations, and pray it through. Write what you found at each step."),
E(L3,"Run the 15-minute daily reading experiment for one week. Report your screen-time before you started, what you changed, and what you noticed about your focus, your peace and your understanding of Scripture."),
]
save("1.4",cw,asg)

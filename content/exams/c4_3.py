from lib import *
L1,L2,L3="4.3.1","4.3.2","4.3.3"
cw=[
S(L1,"What are timelines in your prophetic blueprint?","Dates for when you discovered parts of your blueprint and when to start, pause and finish assignments","A history of your family","Your school calendar","A list of birthdays"),
S(L1,"Why are timelines called a 'purpose impact metre'?","They measure your impact and reveal when you have not done something","They measure how famous you are","They predict the future exactly","They show how much money you make"),
S(L1,"How should timelines be set?","By the leading of the Holy Spirit, not just your own will","By copying a friend's timeline","By choosing the earliest possible date","By your parents"),
S(L1,"What happens when you don't wait on God for the timing of things?","You begin to compare yourself with others","Everything happens faster","You become more patient","Nothing changes"),
S(L1,"Which is the better way to write a timeline?","'By 30 June, I will hold the first monthly meeting for 20 teenagers in my area.'","'Someday I'll start a ministry to young people.'","'I hope to help people eventually.'","'When I am ready, I will do something.'"),
S(L1,"Which servant in the parable of the talents lacked execution?","The one who hid his gold in the ground","The one given five talents","The one given two talents","The master"),
SH(L1,"Complete the line from Psalm 31:15: 'My times are in your ______.' (one word)","hands"),
S(L2,"In planning, how are purpose, calling and assignments arranged?","Purpose is the umbrella, calling the platform, assignments the breakdown","Assignments are the umbrella over purpose","Calling is the breakdown of assignments","They are all the same"),
S(L2,"What time frame do assignments usually have?","Yearly, monthly, weekly or daily: they are time-bound","A lifetime only","No time frame","One day only"),
S(L2,"What does Luke 14:28-30 teach?","Count the cost before you build, so you can finish","Never build anything","Build quickly before others do","Cost does not matter if you have faith"),
M(L2,"Which costs should you count for an assignment?",["Time","Money","Skills","People"],["Popularity"]),
TF(L2,"Counting the cost kills vision.",False),
S(L2,"What does 'the charm in smallness' teach about beginnings?","Start small and conquer your locality before you conquer the world","Small beginnings are failures","Only start when you can go big","Smallness means God is not with you"),
S(L2,"What does Zechariah 4:10 ask?","Who dares despise the day of small things?","Why are you so small?","When will you be great?","Who is the greatest?"),
M(L3,"Which columns belong in the launch plan template?",["Assignment","Audience","Helpers","Guardrails"],["Rivals"]),
S(L3,"How many major assignments can most people carry per quarter alongside work, study and family?","About one","Ten","None","As many as possible"),
S(L3,"What are 'guardrails' in the launch plan?","The destiny warnings and consecration that apply to the assignment","Physical fences","Your budget","Your critics"),
M(L3,"How often should you review your launch plan?",["Weekly, with your accountability partner","Monthly, against your timeline","Quarterly, in prayer"],["Only once a year","Never"]),
S(L3,"When a milestone has not happened, what should you do?","Evaluate what happened, adjust and keep going","Hide from it","Abandon the whole plan","Blame your helpers"),
SH(L3,"Complete Habakkuk 2:3: 'Though it linger, ______ for it; it will certainly come.' (one word)","wait"),
]
asg=[
E(L1,"Draft your timelines: date your past discoveries (purpose, calling, gifts, key encounters) and write specific start, pause or finish dates for the assignments God has set for this season. Explain how you sought the Spirit's leading rather than comparing with others."),
E(L2,"Write your purpose in one sentence, your calling or callings, and your assignments for the next twelve months. Count the cost of one assignment (time, money, skills and people) and name the smallest faithful first step you will take this week."),
E(L3,"Write your 12-month launch plan: Quarter 1 in full (assignment, audience, helpers, milestones with dates, cost and guardrails) and Quarters 2 to 4 in outline. Describe your weekly, monthly and quarterly review rhythm, and end with a one-sentence launch declaration."),
]
save("4.3",cw,asg)

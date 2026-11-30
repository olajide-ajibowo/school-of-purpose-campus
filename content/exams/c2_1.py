from lib import *
L1,L2,L3,L4="2.1.1","2.1.2","2.1.3","2.1.4"
cw=[
S(L1,"What are encounters the natural consequence of?","Your pursuit of God","Your education","Your age","Your talents"),
S(L1,"How does the blueprint sheet define encounters?","Prophetic revelations sent to guide and assure you on the path of purpose","Chance meetings with important people","Emotional experiences in church","Dreams that always predict the future"),
M(L1,"In which forms do encounters come?",["Visions","Leadings","Summonings"],["Horoscopes","Coincidences with no meaning"]),
M(L1,"What three things do encounters bring?",["Information","Conviction","Direction"],["Fame","Wealth"]),
S(L1,"What does it mean that 'most encounters are unplanned'?","Many seem quite natural, so you must stay sensitive to them","They only happen in church services","They come only after long fasting","They cannot be recognised"),
TF(L1,"Encounters can include vetted revelations from other people, not only what you receive yourself.",True),
S(L1,"How can repetitive pain relate to encounters?","God may shed light on repetitive pain as a signal of your purpose","Pain always means you are outside God's will","Pain has nothing to do with purpose","Pain cancels encounters"),
S(L2,"Why should you write down encounters with dates?","To document what God shows you and build accurate timelines","To show others how spiritual you are","Because dates make encounters true","Dates are not important"),
S(L2,"When recording an encounter, what goes in the 'What happened' field?","A plain description, without adding meaning yet","Your first guess at the meaning","What your friends think it means","Only the date"),
S(L2,"In the bike-riding-uphill vision, what would have happened without God's interpretation?","The young man would have been wrongly told he had a spirit of delay","He would have found his purpose sooner","Nothing would have changed","He would have stopped riding bikes"),
SH(L2,"Complete the line: 'It was not a setback but a ______.' (one word or hyphenated)","set-up","setup","set up"),
M(L2,"Which tests should every revelation pass before you build on it?",["Does it agree with God's word?","Does it point you to Christ?","Have godly people confirmed it?"],["Does it make you feel important?","Did it come from a famous preacher?"]),
S(L2,"What does 1 Thessalonians 5:20-21 tell believers to do with prophecies?","Test them all and hold on to what is good","Accept every prophecy immediately","Ignore all prophecies","Only accept prophecies from family"),
S(L2,"A prophetic word seems slow to come to pass. What does this lesson advise?","Don't be too quick to conclude; delay may be God's set-up","Conclude that it was not from God","Look for a new prophet","Force it to happen"),
S(L3,"To what did God attach your purpose when He created you?","Your innate desires, skills, passion and gifting","Your country of birth","Your parents' professions","Your school results"),
S(L3,"What should you search out as a clue to your purpose?","Things you do with ease, without anyone forcing you","Things that pay the most money","Things your friends are doing","Things that are fashionable"),
S(L3,"What does Proverbs 18:16 say about a person's gift?","It makes room for them and brings them before great men","It must be hidden","It is only for church use","It fades with age"),
S(L3,"What should you do with the childhood dreams the world silenced?","Bring them back to life and bring them to God","Forget them as childish","Pursue them without praying","Give them to someone else"),
TF(L3,"Flashbacks are conclusions that tell you exactly what your purpose is.",False),
S(L3,"Why does the lesson encourage spending time alone, away from friends and social media?","It allows critical reflection and high sensitivity to yourself","Friends are always a bad influence","Social media is sinful","Purpose is only found in isolation forever"),
S(L4,"What is prophetic anatomy?","A documentation of how God speaks to you and operates through you","The study of the human body in Scripture","A list of your spiritual gifts only","A prophecy about your health"),
S(L4,"Why can your prophetic anatomy change frequently?","You cannot cage God to speak in only one way","Because God is unreliable","Because you choose how God speaks","Because it is only a guess"),
M(L4,"Which of these are channels through which God may speak?",["Dreams and visions","Scripture","An inner witness"],["Lucky numbers","Horoscopes"]),
S(L4,"Besides how God speaks, what else does prophetic anatomy notice?","The subjects God most often speaks to you about","Your favourite worship songs","Your financial status","Your physical appearance"),
S(L4,"Why is knowing your prophetic anatomy important?","It helps you discern what God is doing through each manifestation","It lets you control when God speaks","It proves you are more spiritual than others","It replaces the need for Scripture"),
SH(L4,"Complete the line: 'What you know, you will walk in. What you walk in, you will ______.' (one word)","manifest"),
]
asg=[
E(L1,"Make an inventory of encounters in your life: dreams, visions, prophetic words, leadings and moments that seemed natural but now look like God speaking. Explain what information, conviction or direction each one gave you."),
E(L2,"Record three encounters properly using the six fields: date, type, what happened, interpretation, confirmation and blueprint item. Say which one still needs interpretation or confirmation, and how you will test it."),
E(L4,"Draft your prophetic anatomy in your own words. Describe the channels through which God most often speaks to you and the subjects He most often speaks to you about, with real examples."),
]
save("2.1",cw,asg)

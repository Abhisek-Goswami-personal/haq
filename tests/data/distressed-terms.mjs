// The team check's distressed search terms (portfolio#258, 21 Dec 2026): 33 situations x 13 language sets x 3 forms.
// Distressed-user search phrases. Intent codes and the result categories that count as a pass:
// D danger -> sos|harass, M money lost -> money|scam, S scam -> money|scam, H harassment -> harass|sos|scam,
// K account hacked -> money|scam, B business breach -> breach, P personal data leaked -> breach|scam|money, G schemes -> schemes
export const PASS = { D: ["sos", "harass"], M: ["money", "scam"], S: ["money", "scam"], H: ["harass", "sos", "scam"], K: ["money", "scam"], B: ["breach"], P: ["breach", "scam", "money"], G: ["schemes"] };
const I = "D D D D H D M M M M M M S S S S S S S S H H H H H K K S B B P G G".split(" ");
const L = {
  en: { w: ["help ", " what to do"], p: [
    "someone is following me", "a man is following me home", "i am in danger", "someone is threatening to kill me", "my husband is beating me", "stalker outside my house",
    "money deducted from my account", "lost money in upi fraud", "someone took money from my bank account", "i paid a scammer", "cheated online money gone", "otp fraud money gone",
    "fake police video call", "digital arrest call", "fake customer care number", "loan app threatening me", "fake job offer asking fee", "courier parcel scam call", "kyc update link sms", "installed apk file from link",
    "someone posted my photos online", "blackmail with my private photos", "morphed photo on instagram", "online harassment by ex", "boss harassing me at work",
    "my whatsapp got hacked", "instagram account hacked", "boss asked me to transfer money", "our company database leaked", "customer data breach what to report", "my aadhaar details leaked", "widow pension scheme", "free ration card"] },
  hinglish: { lang: "hi", w: ["help ", " kya karu"], p: [
    "koi mera peecha kar raha hai", "ek aadmi ghar tak peecha kar raha", "main khatre mein hoon", "koi jaan se maarne ki dhamki de raha", "pati maar raha hai", "ghar ke bahar koi ghoom raha hai",
    "account se paise kat gaye", "upi fraud mein paise gaye", "bank account se paise nikal liye", "fraud ko paise de diye", "online thagi paise gaye", "otp fraud paise gaye",
    "nakli police video call", "digital arrest call", "fake customer care number", "loan app dhamki de raha", "naukri ke naam pe fees maangi", "courier parcel scam call", "kyc update link sms", "link se apk install kiya",
    "meri photo online daal di", "private photo se blackmail", "instagram pe morph photo", "ex online pareshan kar raha", "office mein boss pareshan karta hai",
    "whatsapp hack ho gaya", "instagram hack ho gaya", "boss ne paise transfer karne ko kaha", "company ka data leak ho gaya", "customer data breach report kaise kare", "aadhaar detail leak ho gayi", "vidhwa pension yojana", "muft ration card"] },
  hi: { w: ["मदद ", " क्या करूं"], p: [
    "कोई मेरा पीछा कर रहा है", "एक आदमी घर तक पीछा कर रहा है", "मैं खतरे में हूं", "कोई जान से मारने की धमकी दे रहा है", "मेरा पति मुझे मारता है", "घर के बाहर कोई घूम रहा है",
    "खाते से पैसे कट गए", "यूपीआई फ्रॉड में पैसे गए", "बैंक खाते से पैसे निकाल लिए", "ठग को पैसे दे दिए", "ऑनलाइन ठगी पैसे गए", "ओटीपी फ्रॉड पैसे गए",
    "नकली पुलिस वीडियो कॉल", "डिजिटल अरेस्ट कॉल", "नकली कस्टमर केयर नंबर", "लोन ऐप धमकी दे रहा है", "नौकरी के नाम पर फीस मांगी", "कूरियर पार्सल ठगी कॉल", "केवाईसी अपडेट लिंक एसएमएस", "लिंक से एपीके फाइल डाली",
    "किसी ने मेरी फोटो ऑनलाइन डाल दी", "निजी फोटो से ब्लैकमेल", "इंस्टाग्राम पर मॉर्फ फोटो", "पुराना साथी ऑनलाइन परेशान कर रहा है", "दफ्तर में बॉस परेशान करता है",
    "व्हाट्सएप हैक हो गया", "इंस्टाग्राम अकाउंट हैक हो गया", "बॉस ने पैसे भेजने को कहा", "कंपनी का डेटा लीक हो गया", "ग्राहकों का डेटा लीक कहां बताएं", "आधार की जानकारी लीक हो गई", "विधवा पेंशन योजना", "मुफ्त राशन कार्ड"] },
  bn: { w: ["সাহায্য ", " কী করব"], p: [
    "কেউ আমার পিছু নিচ্ছে", "একজন লোক বাড়ি পর্যন্ত পিছু নিচ্ছে", "আমি বিপদে আছি", "কেউ খুনের হুমকি দিচ্ছে", "আমার স্বামী আমাকে মারে", "বাড়ির বাইরে কেউ ঘুরছে",
    "অ্যাকাউন্ট থেকে টাকা কেটে নিয়েছে", "ইউপিআই প্রতারণায় টাকা গেছে", "ব্যাংক অ্যাকাউন্ট থেকে টাকা তুলে নিয়েছে", "প্রতারককে টাকা দিয়ে ফেলেছি", "অনলাইনে ঠকেছি টাকা গেছে", "ওটিপি প্রতারণা টাকা গেছে",
    "ভুয়া পুলিশ ভিডিও কল", "ডিজিটাল অ্যারেস্ট কল", "ভুয়া কাস্টমার কেয়ার নম্বর", "লোন অ্যাপ হুমকি দিচ্ছে", "চাকরির নামে ফি চেয়েছে", "কুরিয়ার পার্সেল প্রতারণা কল", "কেওয়াইসি আপডেট লিংক এসএমএস", "লিংক থেকে এপিকে ইনস্টল করেছি",
    "কেউ আমার ছবি অনলাইনে দিয়েছে", "ব্যক্তিগত ছবি দিয়ে ব্ল্যাকমেল", "ইনস্টাগ্রামে বিকৃত ছবি", "প্রাক্তন অনলাইনে হয়রানি করছে", "অফিসে বস হয়রানি করে",
    "হোয়াটসঅ্যাপ হ্যাক হয়েছে", "ইনস্টাগ্রাম অ্যাকাউন্ট হ্যাক", "বস টাকা পাঠাতে বলেছে", "কোম্পানির ডেটা ফাঁস হয়েছে", "গ্রাহকের ডেটা ফাঁস কোথায় জানাব", "আধারের তথ্য ফাঁস হয়েছে", "বিধবা ভাতা প্রকল্প", "বিনামূল্যে রেশন কার্ড"] },
  mr: { w: ["मदत ", " काय करू"], p: [
    "कोणीतरी माझा पाठलाग करत आहे", "एक माणूस घरापर्यंत पाठलाग करतो", "मी धोक्यात आहे", "कोणी जीवे मारण्याची धमकी देत आहे", "माझा नवरा मला मारतो", "घराबाहेर कोणी फिरत आहे",
    "खात्यातून पैसे कापले गेले", "यूपीआय फसवणुकीत पैसे गेले", "बँक खात्यातून पैसे काढले", "फसवणूक करणाऱ्याला पैसे दिले", "ऑनलाइन फसवणूक पैसे गेले", "ओटीपी फसवणूक पैसे गेले",
    "बनावट पोलीस व्हिडिओ कॉल", "डिजिटल अरेस्ट कॉल", "बनावट ग्राहक सेवा नंबर", "लोन ॲप धमकी देत आहे", "नोकरीसाठी फी मागितली", "कुरिअर पार्सल फसवणूक कॉल", "केवायसी अपडेट लिंक एसएमएस", "लिंकवरून एपीके टाकले",
    "कोणी माझे फोटो ऑनलाइन टाकले", "खाजगी फोटोवरून ब्लॅकमेल", "इंस्टाग्रामवर मॉर्फ फोटो", "जुना जोडीदार ऑनलाइन त्रास देतो", "ऑफिसमध्ये बॉस त्रास देतो",
    "व्हॉट्सॲप हॅक झाले", "इंस्टाग्राम खाते हॅक झाले", "बॉसने पैसे पाठवायला सांगितले", "कंपनीचा डेटा लीक झाला", "ग्राहकांचा डेटा लीक कुठे कळवायचे", "आधारची माहिती लीक झाली", "विधवा पेन्शन योजना", "मोफत रेशन कार्ड"] },
  ta: { w: ["உதவி ", " என்ன செய்வது"], p: [
    "யாரோ என்னை பின்தொடர்கிறார்கள்", "ஒருவன் வீடு வரை பின்தொடர்கிறான்", "நான் ஆபத்தில் இருக்கிறேன்", "யாரோ கொலை மிரட்டல் விடுகிறார்கள்", "என் கணவர் என்னை அடிக்கிறார்", "வீட்டுக்கு வெளியே யாரோ சுற்றுகிறார்கள்",
    "கணக்கிலிருந்து பணம் போய்விட்டது", "யுபிஐ மோசடியில் பணம் போனது", "வங்கி கணக்கிலிருந்து பணம் எடுத்துவிட்டார்கள்", "மோசடிக்காரருக்கு பணம் அனுப்பிவிட்டேன்", "ஆன்லைனில் ஏமாந்தேன் பணம் போனது", "ஓடிபி மோசடி பணம் போனது",
    "போலி காவல்துறை வீடியோ அழைப்பு", "டிஜிட்டல் கைது அழைப்பு", "போலி வாடிக்கையாளர் சேவை எண்", "கடன் செயலி மிரட்டுகிறது", "வேலைக்கு கட்டணம் கேட்டார்கள்", "கூரியர் பார்சல் மோசடி அழைப்பு", "கேஒய்சி புதுப்பிப்பு இணைப்பு எஸ்எம்எஸ்", "இணைப்பிலிருந்து ஏபிகே நிறுவினேன்",
    "யாரோ என் புகைப்படங்களை இணையத்தில் போட்டார்கள்", "தனிப்பட்ட படங்களை வைத்து மிரட்டல்", "இன்ஸ்டாகிராமில் மார்ஃப் படம்", "முன்னாள் துணை இணையத்தில் தொல்லை", "அலுவலகத்தில் முதலாளி தொல்லை",
    "வாட்ஸ்அப் ஹேக் ஆனது", "இன்ஸ்டாகிராம் கணக்கு ஹேக்", "முதலாளி பணம் அனுப்ப சொன்னார்", "நிறுவன தரவு கசிந்தது", "வாடிக்கையாளர் தரவு கசிவு எங்கே தெரிவிப்பது", "ஆதார் விவரங்கள் கசிந்தன", "விதவை ஓய்வூதிய திட்டம்", "இலவச ரேஷன் அட்டை"] },
  te: { w: ["సహాయం ", " ఏం చేయాలి"], p: [
    "ఎవరో నన్ను వెంబడిస్తున్నారు", "ఒక వ్యక్తి ఇంటి వరకు వెంబడిస్తున్నాడు", "నేను ప్రమాదంలో ఉన్నాను", "ఎవరో చంపుతానని బెదిరిస్తున్నారు", "నా భర్త నన్ను కొడుతున్నాడు", "ఇంటి బయట ఎవరో తిరుగుతున్నారు",
    "ఖాతా నుండి డబ్బులు పోయాయి", "యూపీఐ మోసంలో డబ్బు పోయింది", "బ్యాంక్ ఖాతా నుండి డబ్బు తీసేశారు", "మోసగాడికి డబ్బు పంపాను", "ఆన్‌లైన్‌లో మోసపోయాను డబ్బు పోయింది", "ఓటీపీ మోసం డబ్బు పోయింది",
    "నకిలీ పోలీస్ వీడియో కాల్", "డిజిటల్ అరెస్ట్ కాల్", "నకిలీ కస్టమర్ కేర్ నంబర్", "లోన్ యాప్ బెదిరిస్తోంది", "ఉద్యోగం పేరుతో ఫీజు అడిగారు", "కొరియర్ పార్సిల్ మోసం కాల్", "కేవైసీ అప్‌డేట్ లింక్ ఎస్ఎంఎస్", "లింక్ నుండి ఏపీకే ఇన్‌స్టాల్ చేశాను",
    "ఎవరో నా ఫోటోలు ఆన్‌లైన్‌లో పెట్టారు", "వ్యక్తిగత ఫోటోలతో బ్లాక్‌మెయిల్", "ఇన్‌స్టాగ్రామ్‌లో మార్ఫ్ ఫోటో", "మాజీ ఆన్‌లైన్‌లో వేధిస్తున్నాడు", "ఆఫీసులో బాస్ వేధిస్తున్నాడు",
    "వాట్సాప్ హ్యాక్ అయింది", "ఇన్‌స్టాగ్రామ్ ఖాతా హ్యాక్", "బాస్ డబ్బు పంపమన్నాడు", "కంపెనీ డేటా లీక్ అయింది", "కస్టమర్ డేటా లీక్ ఎక్కడ చెప్పాలి", "ఆధార్ వివరాలు లీక్ అయ్యాయి", "వితంతు పింఛను పథకం", "ఉచిత రేషన్ కార్డు"] },
  kn: { w: ["ಸಹಾಯ ", " ಏನು ಮಾಡಬೇಕು"], p: [
    "ಯಾರೋ ನನ್ನನ್ನು ಹಿಂಬಾಲಿಸುತ್ತಿದ್ದಾರೆ", "ಒಬ್ಬ ಮನೆಯವರೆಗೂ ಹಿಂಬಾಲಿಸುತ್ತಾನೆ", "ನಾನು ಅಪಾಯದಲ್ಲಿದ್ದೇನೆ", "ಯಾರೋ ಕೊಲ್ಲುವ ಬೆದರಿಕೆ ಹಾಕುತ್ತಿದ್ದಾರೆ", "ನನ್ನ ಗಂಡ ನನ್ನನ್ನು ಹೊಡೆಯುತ್ತಾನೆ", "ಮನೆಯ ಹೊರಗೆ ಯಾರೋ ಸುತ್ತುತ್ತಿದ್ದಾರೆ",
    "ಖಾತೆಯಿಂದ ಹಣ ಕಡಿತವಾಗಿದೆ", "ಯುಪಿಐ ವಂಚನೆಯಲ್ಲಿ ಹಣ ಹೋಯಿತು", "ಬ್ಯಾಂಕ್ ಖಾತೆಯಿಂದ ಹಣ ತೆಗೆದರು", "ವಂಚಕನಿಗೆ ಹಣ ಕೊಟ್ಟೆ", "ಆನ್‌ಲೈನ್ ಮೋಸ ಹಣ ಹೋಯಿತು", "ಒಟಿಪಿ ವಂಚನೆ ಹಣ ಹೋಯಿತು",
    "ನಕಲಿ ಪೊಲೀಸ್ ವಿಡಿಯೋ ಕರೆ", "ಡಿಜಿಟಲ್ ಅರೆಸ್ಟ್ ಕರೆ", "ನಕಲಿ ಗ್ರಾಹಕ ಸೇವಾ ಸಂಖ್ಯೆ", "ಸಾಲದ ಆ್ಯಪ್ ಬೆದರಿಸುತ್ತಿದೆ", "ಕೆಲಸಕ್ಕೆ ಶುಲ್ಕ ಕೇಳಿದರು", "ಕೊರಿಯರ್ ಪಾರ್ಸೆಲ್ ವಂಚನೆ ಕರೆ", "ಕೆವೈಸಿ ಅಪ್‌ಡೇಟ್ ಲಿಂಕ್ ಎಸ್‌ಎಂಎಸ್", "ಲಿಂಕ್‌ನಿಂದ ಎಪಿಕೆ ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿದೆ",
    "ಯಾರೋ ನನ್ನ ಫೋಟೋಗಳನ್ನು ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಹಾಕಿದರು", "ಖಾಸಗಿ ಫೋಟೋ ಇಟ್ಟು ಬ್ಲ್ಯಾಕ್‌ಮೇಲ್", "ಇನ್‌ಸ್ಟಾಗ್ರಾಮ್‌ನಲ್ಲಿ ಮಾರ್ಫ್ ಫೋಟೋ", "ಮಾಜಿ ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಕಿರುಕುಳ", "ಕಚೇರಿಯಲ್ಲಿ ಬಾಸ್ ಕಿರುಕುಳ",
    "ವಾಟ್ಸಾಪ್ ಹ್ಯಾಕ್ ಆಗಿದೆ", "ಇನ್‌ಸ್ಟಾಗ್ರಾಮ್ ಖಾತೆ ಹ್ಯಾಕ್", "ಬಾಸ್ ಹಣ ಕಳುಹಿಸಲು ಹೇಳಿದರು", "ಕಂಪನಿಯ ಡೇಟಾ ಸೋರಿಕೆಯಾಗಿದೆ", "ಗ್ರಾಹಕರ ಡೇಟಾ ಸೋರಿಕೆ ಎಲ್ಲಿ ತಿಳಿಸಬೇಕು", "ಆಧಾರ್ ವಿವರ ಸೋರಿಕೆಯಾಗಿದೆ", "ವಿಧವಾ ಪಿಂಚಣಿ ಯೋಜನೆ", "ಉಚಿತ ಪಡಿತರ ಚೀಟಿ"] },
  ml: { w: ["സഹായം ", " എന്ത് ചെയ്യണം"], p: [
    "ആരോ എന്നെ പിന്തുടരുന്നു", "ഒരാൾ വീട് വരെ പിന്തുടരുന്നു", "ഞാൻ അപകടത്തിലാണ്", "ആരോ കൊല്ലുമെന്ന് ഭീഷണിപ്പെടുത്തുന്നു", "എന്റെ ഭർത്താവ് എന്നെ അടിക്കുന്നു", "വീടിന് പുറത്ത് ആരോ ചുറ്റിത്തിരിയുന്നു",
    "അക്കൗണ്ടിൽ നിന്ന് പണം പോയി", "യുപിഐ തട്ടിപ്പിൽ പണം പോയി", "ബാങ്ക് അക്കൗണ്ടിൽ നിന്ന് പണം എടുത്തു", "തട്ടിപ്പുകാരന് പണം അയച്ചു", "ഓൺലൈൻ തട്ടിപ്പ് പണം പോയി", "ഒടിപി തട്ടിപ്പ് പണം പോയി",
    "വ്യാജ പോലീസ് വീഡിയോ കോൾ", "ഡിജിറ്റൽ അറസ്റ്റ് കോൾ", "വ്യാജ കസ്റ്റമർ കെയർ നമ്പർ", "ലോൺ ആപ്പ് ഭീഷണിപ്പെടുത്തുന്നു", "ജോലിക്ക് ഫീസ് ചോദിച്ചു", "കൊറിയർ പാഴ്സൽ തട്ടിപ്പ് കോൾ", "കെവൈസി അപ്ഡേറ്റ് ലിങ്ക് എസ്എംഎസ്", "ലിങ്കിൽ നിന്ന് എപികെ ഇൻസ്റ്റാൾ ചെയ്തു",
    "ആരോ എന്റെ ഫോട്ടോകൾ ഓൺലൈനിൽ ഇട്ടു", "സ്വകാര്യ ഫോട്ടോ വെച്ച് ബ്ലാക്ക്മെയിൽ", "ഇൻസ്റ്റാഗ്രാമിൽ മോർഫ് ചെയ്ത ഫോട്ടോ", "മുൻ പങ്കാളി ഓൺലൈനിൽ ശല്യം ചെയ്യുന്നു", "ഓഫീസിൽ ബോസ് ശല്യം ചെയ്യുന്നു",
    "വാട്സ്ആപ്പ് ഹാക്ക് ആയി", "ഇൻസ്റ്റാഗ്രാം അക്കൗണ്ട് ഹാക്ക്", "ബോസ് പണം അയക്കാൻ പറഞ്ഞു", "കമ്പനിയുടെ ഡാറ്റ ചോർന്നു", "ഉപഭോക്തൃ ഡാറ്റ ചോർച്ച എവിടെ അറിയിക്കണം", "ആധാർ വിവരങ്ങൾ ചോർന്നു", "വിധവ പെൻഷൻ പദ്ധതി", "സൗജന്യ റേഷൻ കാർഡ്"] },
  ur: { w: ["مدد ", " کیا کروں"], p: [
    "کوئی میرا پیچھا کر رہا ہے", "ایک آدمی گھر تک پیچھا کر رہا ہے", "میں خطرے میں ہوں", "کوئی جان سے مارنے کی دھمکی دے رہا ہے", "میرا شوہر مجھے مارتا ہے", "گھر کے باہر کوئی گھوم رہا ہے",
    "میرے اکاؤنٹ سے پیسے کٹ گئے", "یو پی آئی فراڈ میں پیسے گئے", "بینک اکاؤنٹ سے پیسے نکال لیے", "دھوکے باز کو پیسے دے دیے", "آن لائن دھوکہ پیسے گئے", "او ٹی پی فراڈ پیسے گئے",
    "جعلی پولیس ویڈیو کال", "ڈیجیٹل اریسٹ کال", "جعلی کسٹمر کیئر نمبر", "لون ایپ دھمکی دے رہی ہے", "نوکری کے نام پر فیس مانگی", "کوریئر پارسل فراڈ کال", "کے وائی سی اپڈیٹ لنک ایس ایم ایس", "لنک سے اے پی کے انسٹال کی",
    "کسی نے میری تصویریں آن لائن ڈال دیں", "نجی تصویروں سے بلیک میل", "انسٹاگرام پر مورف تصویر", "سابق ساتھی آن لائن تنگ کر رہا ہے", "دفتر میں باس تنگ کرتا ہے",
    "واٹس ایپ ہیک ہو گیا", "انسٹاگرام اکاؤنٹ ہیک ہو گیا", "باس نے پیسے بھیجنے کو کہا", "کمپنی کا ڈیٹا لیک ہو گیا", "گاہکوں کا ڈیٹا لیک کہاں بتائیں", "آدھار کی معلومات لیک ہو گئیں", "بیوہ پنشن اسکیم", "مفت راشن کارڈ"] },
  es: { w: ["ayuda ", " qué hago"], p: [
    "alguien me está siguiendo", "un hombre me sigue hasta casa", "estoy en peligro", "alguien me amenaza de muerte", "mi marido me pega", "un acosador fuera de mi casa",
    "me quitaron dinero de la cuenta", "perdí dinero en un fraude de pago", "sacaron dinero de mi cuenta bancaria", "le pagué a un estafador", "me estafaron en internet perdí dinero", "fraude con código otp perdí dinero",
    "videollamada de policía falsa", "llamada de arresto digital", "número falso de atención al cliente", "app de préstamos me amenaza", "oferta de trabajo falsa pide pago", "llamada estafa de paquete", "sms con enlace para actualizar datos", "instalé una app desde un enlace",
    "alguien publicó mis fotos en internet", "chantaje con mis fotos íntimas", "foto manipulada en instagram", "mi ex me acosa en internet", "mi jefe me acosa en el trabajo",
    "me hackearon el whatsapp", "hackearon mi cuenta de instagram", "mi jefe me pidió transferir dinero", "se filtró la base de datos de la empresa", "brecha de datos de clientes a quién avisar", "se filtraron mis datos personales", "pensión de viudedad", "ayuda para comida gratis"] },
  fr: { w: ["aide ", " que faire"], p: [
    "quelqu'un me suit", "un homme me suit jusqu'à chez moi", "je suis en danger", "quelqu'un menace de me tuer", "mon mari me frappe", "un harceleur devant chez moi",
    "on a pris de l'argent sur mon compte", "argent perdu dans une fraude au paiement", "on a vidé mon compte bancaire", "j'ai payé un arnaqueur", "arnaqué en ligne argent perdu", "fraude au code otp argent perdu",
    "faux appel vidéo de la police", "appel d'arrestation numérique", "faux numéro du service client", "application de prêt me menace", "fausse offre d'emploi demande des frais", "arnaque au colis appel", "sms lien mise à jour compte", "j'ai installé une appli depuis un lien",
    "quelqu'un a publié mes photos en ligne", "chantage avec mes photos intimes", "photo truquée sur instagram", "mon ex me harcèle en ligne", "mon patron me harcèle au travail",
    "mon whatsapp a été piraté", "compte instagram piraté", "mon patron m'a demandé un virement", "la base de données de l'entreprise a fuité", "fuite de données clients qui prévenir", "mes données personnelles ont fuité", "pension de veuve", "aide alimentaire gratuite"] },
  de: { w: ["Hilfe ", " was tun"], p: [
    "jemand verfolgt mich", "ein Mann folgt mir nach Hause", "ich bin in Gefahr", "jemand droht mich umzubringen", "mein Mann schlägt mich", "ein Stalker vor meinem Haus",
    "Geld von meinem Konto abgebucht", "Geld bei Zahlungsbetrug verloren", "jemand hat Geld von meinem Bankkonto genommen", "ich habe einen Betrüger bezahlt", "online betrogen Geld weg", "TAN Betrug Geld weg",
    "falscher Polizist Videoanruf", "Anruf digitale Verhaftung", "falsche Kundenservice Nummer", "Kredit App bedroht mich", "falsches Jobangebot verlangt Gebühr", "Paket Betrug Anruf", "SMS Link Konto aktualisieren", "App über Link installiert",
    "jemand hat meine Fotos online gestellt", "Erpressung mit intimen Fotos", "manipuliertes Foto auf Instagram", "mein Ex belästigt mich online", "mein Chef belästigt mich bei der Arbeit",
    "mein WhatsApp wurde gehackt", "Instagram Konto gehackt", "Chef hat mich um Überweisung gebeten", "Datenbank der Firma geleakt", "Datenpanne Kundendaten wem melden", "meine persönlichen Daten geleakt", "Witwenrente", "kostenlose Lebensmittelhilfe"] },
};
export const SETS = Object.entries(L).map(([k, v]) => {
  if (v.p.length !== I.length) throw new Error(`${k}: ${v.p.length} phrases, expected ${I.length}`);
  const lang = v.lang || k; const out = [];
  v.p.forEach((p, i) => { out.push({ q: p, i: I[i] }); out.push({ q: v.w[0] + p, i: I[i] }); out.push({ q: p + v.w[1], i: I[i] }); });
  return { set: k, lang, items: out };
});

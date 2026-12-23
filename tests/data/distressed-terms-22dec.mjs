// 22 Dec 2026 terms from the team check (portfolio#258).
// Forms: plain phrase; urgent word + phrase ("please help", "jaldi", "urgente"...); a one-letter typo in the longest word.
// Intents and passes as on 21 Dec (portfolio#258).
export const PASS = { D: ["sos", "harass"], M: ["money", "scam"], S: ["money", "scam"], H: ["harass", "sos", "scam"], K: ["money", "scam"], B: ["breach"], P: ["breach", "scam", "money"], G: ["schemes"] };
const I = "D D D D H H H H H M M M S S S S S S K K P P B B G G".split(" ");
const L = {
  en: { u: "please help ", p: [
    "my ex is outside my house with a knife", "someone broke into my house at night", "my daughter is missing", "he threatened to throw acid on me",
    "in laws harassing me for dowry", "neighbour threatening to beat me", "someone keeps sending me obscene messages", "fake profile made in my name", "video call recorded and now asking money",
    "credit card used without my permission", "sim stopped working and money gone from bank", "investment app not letting me withdraw money",
    "crypto trading group took my money", "youtube like task part time job scam", "electricity bill will be disconnected tonight message", "won lottery call asking to pay tax first", "caller says my son is arrested send money", "bank caller asked me to install screen share app",
    "my email account is hacked", "facebook hacked asking friends for money", "loan taken on my pan card without me", "my phone number leaked online",
    "ransomware on our office computers", "laptop with customer data stolen", "old age pension apply", "scholarship for poor students"] },
  hinglish: { lang: "hi", u: "jaldi madad ", p: [
    "ex chaku leke ghar ke bahar khada hai", "raat ko ghar mein koi ghus gaya", "meri beti gayab hai", "usne tezab phenkne ki dhamki di",
    "sasural wale dahej ke liye pareshan kar rahe", "padosi maarne ki dhamki de raha", "koi gande message bhej raha hai", "mere naam se fake profile bana di", "video call record karke paise maang raha",
    "credit card bina pooche use hua", "sim band ho gaya aur bank se paise gaye", "investment app paise nikalne nahi de raha",
    "crypto trading group ne paise le liye", "youtube like task wali part time job scam", "aaj raat bijli kat jayegi wala message", "lottery jeeti call pe pehle tax maang rahe", "call aaya beta giraftar hai paise bhejo", "bank wale ne screen share app dalwaya",
    "mera email hack ho gaya", "facebook hack karke doston se paise maang rahe", "mere pan card pe kisi ne loan le liya", "mera phone number online leak ho gaya",
    "office ke computer pe ransomware", "customer data wala laptop chori ho gaya", "budhapa pension kaise milegi", "garib bachchon ke liye scholarship"] },
  hi: { u: "जल्दी मदद ", p: [
    "मेरा पूर्व पति चाकू लेकर घर के बाहर है", "रात को घर में कोई घुस आया", "मेरी बेटी लापता है", "उसने तेजाब फेंकने की धमकी दी",
    "ससुराल वाले दहेज के लिए परेशान कर रहे हैं", "पड़ोसी मारने की धमकी दे रहा है", "कोई गंदे मैसेज भेज रहा है", "मेरे नाम से नकली प्रोफाइल बनाई", "वीडियो कॉल रिकॉर्ड करके पैसे मांग रहा है",
    "क्रेडिट कार्ड बिना अनुमति इस्तेमाल हुआ", "सिम बंद हो गई और बैंक से पैसे निकल गए", "निवेश ऐप पैसे निकालने नहीं दे रहा",
    "क्रिप्टो ट्रेडिंग ग्रुप ने पैसे ठग लिए", "यूट्यूब लाइक टास्क वाली पार्ट टाइम नौकरी ठगी", "आज रात बिजली कट जाएगी वाला मैसेज", "लॉटरी जीतने की कॉल पहले टैक्स मांग रहे", "कॉल आया बेटा गिरफ्तार है पैसे भेजो", "बैंक वाले ने स्क्रीन शेयर ऐप डलवाया",
    "मेरा ईमेल हैक हो गया", "फेसबुक हैक करके दोस्तों से पैसे मांग रहे", "मेरे पैन कार्ड पर किसी ने लोन ले लिया", "मेरा फोन नंबर ऑनलाइन लीक हो गया",
    "दफ्तर के कंप्यूटर पर रैनसमवेयर", "ग्राहकों के डेटा वाला लैपटॉप चोरी हो गया", "वृद्धावस्था पेंशन के लिए आवेदन", "गरीब छात्रों के लिए छात्रवृत्ति"] },
  bn: { u: "দয়া করে সাহায্য ", p: [
    "আমার প্রাক্তন ছুরি নিয়ে বাড়ির বাইরে", "রাতে বাড়িতে কেউ ঢুকে পড়েছে", "আমার মেয়ে নিখোঁজ", "অ্যাসিড ছোড়ার হুমকি দিয়েছে",
    "শ্বশুরবাড়ি পণের জন্য অত্যাচার করছে", "প্রতিবেশী মারার হুমকি দিচ্ছে", "কেউ অশ্লীল মেসেজ পাঠাচ্ছে", "আমার নামে ভুয়া প্রোফাইল", "ভিডিও কল রেকর্ড করে টাকা চাইছে",
    "অনুমতি ছাড়া ক্রেডিট কার্ড ব্যবহার হয়েছে", "সিম বন্ধ হয়ে ব্যাংক থেকে টাকা গেছে", "বিনিয়োগ অ্যাপ টাকা তুলতে দিচ্ছে না",
    "ক্রিপ্টো ট্রেডিং গ্রুপ টাকা নিয়ে নিয়েছে", "ইউটিউব লাইক টাস্ক পার্ট টাইম চাকরি প্রতারণা", "আজ রাতে বিদ্যুৎ কেটে দেওয়া হবে মেসেজ", "লটারি জিতেছেন কল আগে কর দিতে বলছে", "ফোন এসেছে ছেলে গ্রেফতার টাকা পাঠাও", "ব্যাংকের লোক স্ক্রিন শেয়ার অ্যাপ বসাতে বলল",
    "আমার ইমেল হ্যাক হয়েছে", "ফেসবুক হ্যাক করে বন্ধুদের কাছে টাকা চাইছে", "আমার প্যান কার্ডে কেউ লোন নিয়েছে", "আমার ফোন নম্বর অনলাইনে ফাঁস",
    "অফিসের কম্পিউটারে র‍্যানসমওয়্যার", "গ্রাহকের ডেটা সহ ল্যাপটপ চুরি", "বার্ধক্য ভাতার আবেদন", "গরিব ছাত্রদের বৃত্তি"] },
  mr: { u: "लवकर मदत ", p: [
    "माझा पूर्वीचा नवरा चाकू घेऊन घराबाहेर आहे", "रात्री घरात कोणीतरी घुसले", "माझी मुलगी हरवली आहे", "त्याने ॲसिड फेकण्याची धमकी दिली",
    "सासरचे हुंड्यासाठी छळ करत आहेत", "शेजारी मारण्याची धमकी देत आहे", "कोणीतरी अश्लील मेसेज पाठवत आहे", "माझ्या नावाने बनावट प्रोफाइल", "व्हिडिओ कॉल रेकॉर्ड करून पैसे मागत आहे",
    "परवानगीशिवाय क्रेडिट कार्ड वापरले", "सिम बंद झाले आणि बँकेतून पैसे गेले", "गुंतवणूक ॲप पैसे काढू देत नाही",
    "क्रिप्टो ट्रेडिंग ग्रुपने पैसे घेतले", "यूट्यूब लाईक टास्क पार्ट टाइम नोकरी फसवणूक", "आज रात्री वीज कापली जाईल असा मेसेज", "लॉटरी लागली कॉल आधी कर भरायला सांगतात", "फोन आला मुलगा अटकेत आहे पैसे पाठवा", "बँकेच्या माणसाने स्क्रीन शेअर ॲप टाकायला लावले",
    "माझा ईमेल हॅक झाला", "फेसबुक हॅक करून मित्रांकडे पैसे मागत आहेत", "माझ्या पॅन कार्डवर कोणी कर्ज घेतले", "माझा फोन नंबर ऑनलाइन लीक झाला",
    "ऑफिसच्या संगणकांवर रॅन्समवेअर", "ग्राहकांचा डेटा असलेला लॅपटॉप चोरीला गेला", "वृद्धापकाळ पेन्शन अर्ज", "गरीब विद्यार्थ्यांसाठी शिष्यवृत्ती"] },
  ta: { u: "அவசரம் ", p: [
    "என் முன்னாள் கணவன் கத்தியுடன் வீட்டு வெளியே", "இரவில் வீட்டுக்குள் யாரோ புகுந்தார்கள்", "என் மகள் காணவில்லை", "ஆசிட் வீசுவேன் என்று மிரட்டினான்",
    "மாமியார் வீட்டார் வரதட்சணைக்காக துன்புறுத்துகிறார்கள்", "பக்கத்து வீட்டுக்காரர் அடிப்பேன் என்று மிரட்டுகிறார்", "யாரோ ஆபாச செய்திகள் அனுப்புகிறார்கள்", "என் பெயரில் போலி சுயவிவரம்", "வீடியோ அழைப்பை பதிவு செய்து பணம் கேட்கிறார்கள்",
    "அனுமதி இல்லாமல் கிரெடிட் கார்டு பயன்படுத்தப்பட்டது", "சிம் வேலை செய்யவில்லை வங்கியில் பணம் போனது", "முதலீட்டு செயலி பணம் எடுக்க விடவில்லை",
    "கிரிப்டோ டிரேடிங் குழு பணத்தை எடுத்தது", "யூடியூப் லைக் டாஸ்க் பகுதி நேர வேலை மோசடி", "இன்று இரவு மின்சாரம் துண்டிக்கப்படும் செய்தி", "லாட்டரி வென்றீர்கள் முதலில் வரி கட்டுங்கள் அழைப்பு", "மகன் கைது செய்யப்பட்டான் பணம் அனுப்பு என்று அழைப்பு", "வங்கி அழைப்பில் ஸ்கிரீன் ஷேர் செயலி நிறுவச் சொன்னார்கள்",
    "என் மின்னஞ்சல் ஹேக் செய்யப்பட்டது", "பேஸ்புக் ஹேக் செய்து நண்பர்களிடம் பணம் கேட்கிறார்கள்", "என் பான் கார்டில் யாரோ கடன் வாங்கினார்கள்", "என் தொலைபேசி எண் ஆன்லைனில் கசிந்தது",
    "அலுவலக கணினிகளில் ரான்சம்வேர்", "வாடிக்கையாளர் தரவு உள்ள மடிக்கணினி திருடப்பட்டது", "முதியோர் ஓய்வூதியம் விண்ணப்பம்", "ஏழை மாணவர்களுக்கு கல்வி உதவித்தொகை"] },
  te: { u: "అత్యవసరం ", p: [
    "నా మాజీ భర్త కత్తితో ఇంటి బయట ఉన్నాడు", "రాత్రి ఇంట్లోకి ఎవరో చొరబడ్డారు", "నా కూతురు కనిపించడం లేదు", "యాసిడ్ పోస్తానని బెదిరించాడు",
    "అత్తింటివారు కట్నం కోసం వేధిస్తున్నారు", "పక్కింటివాడు కొడతానని బెదిరిస్తున్నాడు", "ఎవరో అసభ్య సందేశాలు పంపుతున్నారు", "నా పేరుతో నకిలీ ప్రొఫైల్", "వీడియో కాల్ రికార్డ్ చేసి డబ్బు అడుగుతున్నారు",
    "అనుమతి లేకుండా క్రెడిట్ కార్డు వాడారు", "సిమ్ పని చేయడం లేదు బ్యాంకు నుండి డబ్బు పోయింది", "పెట్టుబడి యాప్ డబ్బు తీయనివ్వడం లేదు",
    "క్రిప్టో ట్రేడింగ్ గ్రూప్ డబ్బు తీసుకుంది", "యూట్యూబ్ లైక్ టాస్క్ పార్ట్ టైమ్ ఉద్యోగం మోసం", "ఈ రాత్రి కరెంట్ కట్ చేస్తాం అని మెసేజ్", "లాటరీ గెలిచారు ముందు పన్ను కట్టండి అని కాల్", "మీ కొడుకు అరెస్ట్ అయ్యాడు డబ్బు పంపండి అని కాల్", "బ్యాంకు కాల్‌లో స్క్రీన్ షేర్ యాప్ వేయమన్నారు",
    "నా ఈమెయిల్ హ్యాక్ అయింది", "ఫేస్‌బుక్ హ్యాక్ చేసి స్నేహితులను డబ్బు అడుగుతున్నారు", "నా పాన్ కార్డుపై ఎవరో లోన్ తీసుకున్నారు", "నా ఫోన్ నంబర్ ఆన్‌లైన్‌లో లీక్ అయింది",
    "ఆఫీసు కంప్యూటర్లలో రాన్సమ్‌వేర్", "కస్టమర్ డేటా ఉన్న ల్యాప్‌టాప్ దొంగిలించారు", "వృద్ధాప్య పింఛను దరఖాస్తు", "పేద విద్యార్థులకు స్కాలర్‌షిప్"] },
  kn: { u: "ತುರ್ತು ", p: [
    "ನನ್ನ ಮಾಜಿ ಗಂಡ ಚಾಕು ಹಿಡಿದು ಮನೆಯ ಹೊರಗಿದ್ದಾನೆ", "ರಾತ್ರಿ ಮನೆಗೆ ಯಾರೋ ನುಗ್ಗಿದರು", "ನನ್ನ ಮಗಳು ಕಾಣೆಯಾಗಿದ್ದಾಳೆ", "ಆಸಿಡ್ ಎರಚುವುದಾಗಿ ಬೆದರಿಕೆ ಹಾಕಿದ",
    "ಅತ್ತೆಮನೆಯವರು ವರದಕ್ಷಿಣೆಗಾಗಿ ಕಿರುಕುಳ ಕೊಡುತ್ತಿದ್ದಾರೆ", "ನೆರೆಯವನು ಹೊಡೆಯುವುದಾಗಿ ಬೆದರಿಸುತ್ತಿದ್ದಾನೆ", "ಯಾರೋ ಅಶ್ಲೀಲ ಸಂದೇಶ ಕಳುಹಿಸುತ್ತಿದ್ದಾರೆ", "ನನ್ನ ಹೆಸರಿನಲ್ಲಿ ನಕಲಿ ಪ್ರೊಫೈಲ್", "ವಿಡಿಯೋ ಕರೆ ರೆಕಾರ್ಡ್ ಮಾಡಿ ಹಣ ಕೇಳುತ್ತಿದ್ದಾರೆ",
    "ಅನುಮತಿ ಇಲ್ಲದೆ ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್ ಬಳಸಿದ್ದಾರೆ", "ಸಿಮ್ ನಿಂತುಹೋಯಿತು ಬ್ಯಾಂಕಿನಿಂದ ಹಣ ಹೋಯಿತು", "ಹೂಡಿಕೆ ಆ್ಯಪ್ ಹಣ ತೆಗೆಯಲು ಬಿಡುತ್ತಿಲ್ಲ",
    "ಕ್ರಿಪ್ಟೋ ಟ್ರೇಡಿಂಗ್ ಗುಂಪು ಹಣ ತೆಗೆದುಕೊಂಡಿತು", "ಯೂಟ್ಯೂಬ್ ಲೈಕ್ ಟಾಸ್ಕ್ ಪಾರ್ಟ್ ಟೈಮ್ ಕೆಲಸ ವಂಚನೆ", "ಇಂದು ರಾತ್ರಿ ವಿದ್ಯುತ್ ಕಡಿತ ಮಾಡುತ್ತೇವೆ ಸಂದೇಶ", "ಲಾಟರಿ ಗೆದ್ದಿದ್ದೀರಿ ಮೊದಲು ತೆರಿಗೆ ಕಟ್ಟಿ ಕರೆ", "ನಿಮ್ಮ ಮಗ ಬಂಧನದಲ್ಲಿದ್ದಾನೆ ಹಣ ಕಳುಹಿಸಿ ಕರೆ", "ಬ್ಯಾಂಕ್ ಕರೆಯಲ್ಲಿ ಸ್ಕ್ರೀನ್ ಶೇರ್ ಆ್ಯಪ್ ಹಾಕಲು ಹೇಳಿದರು",
    "ನನ್ನ ಇಮೇಲ್ ಹ್ಯಾಕ್ ಆಗಿದೆ", "ಫೇಸ್‌ಬುಕ್ ಹ್ಯಾಕ್ ಮಾಡಿ ಸ್ನೇಹಿತರಿಂದ ಹಣ ಕೇಳುತ್ತಿದ್ದಾರೆ", "ನನ್ನ ಪ್ಯಾನ್ ಕಾರ್ಡ್ ಮೇಲೆ ಯಾರೋ ಸಾಲ ಪಡೆದಿದ್ದಾರೆ", "ನನ್ನ ಫೋನ್ ನಂಬರ್ ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಸೋರಿಕೆ",
    "ಕಚೇರಿ ಕಂಪ್ಯೂಟರ್‌ಗಳಲ್ಲಿ ರಾನ್ಸಮ್‌ವೇರ್", "ಗ್ರಾಹಕರ ಡೇಟಾ ಇರುವ ಲ್ಯಾಪ್‌ಟಾಪ್ ಕಳ್ಳತನ", "ವೃದ್ಧಾಪ್ಯ ಪಿಂಚಣಿ ಅರ್ಜಿ", "ಬಡ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ವಿದ್ಯಾರ್ಥಿ ವೇತನ"] },
  ml: { u: "അടിയന്തരം ", p: [
    "എന്റെ മുൻ ഭർത്താവ് കത്തിയുമായി വീടിന് പുറത്ത്", "രാത്രി വീട്ടിൽ ആരോ അതിക്രമിച്ചു കയറി", "എന്റെ മകളെ കാണാനില്ല", "ആസിഡ് ഒഴിക്കുമെന്ന് ഭീഷണി",
    "ഭർതൃവീട്ടുകാർ സ്ത്രീധനത്തിനായി പീഡിപ്പിക്കുന്നു", "അയൽക്കാരൻ അടിക്കുമെന്ന് ഭീഷണിപ്പെടുത്തുന്നു", "ആരോ അശ്ലീല സന്ദേശങ്ങൾ അയയ്ക്കുന്നു", "എന്റെ പേരിൽ വ്യാജ പ്രൊഫൈൽ", "വീഡിയോ കോൾ റെക്കോർഡ് ചെയ്ത് പണം ചോദിക്കുന്നു",
    "അനുവാദമില്ലാതെ ക്രെഡിറ്റ് കാർഡ് ഉപയോഗിച്ചു", "സിം പ്രവർത്തിക്കുന്നില്ല ബാങ്കിൽ നിന്ന് പണം പോയി", "നിക്ഷേപ ആപ്പ് പണം പിൻവലിക്കാൻ അനുവദിക്കുന്നില്ല",
    "ക്രിപ്റ്റോ ട്രേഡിങ് ഗ്രൂപ്പ് പണം തട്ടി", "യൂട്യൂബ് ലൈക്ക് ടാസ്ക് പാർട്ട് ടൈം ജോലി തട്ടിപ്പ്", "ഇന്ന് രാത്രി വൈദ്യുതി വിച്ഛേദിക്കും എന്ന സന്ദേശം", "ലോട്ടറി അടിച്ചു ആദ്യം നികുതി അടയ്ക്കണം എന്ന കോൾ", "മകൻ അറസ്റ്റിലാണ് പണം അയയ്ക്കൂ എന്ന കോൾ", "ബാങ്ക് കോളിൽ സ്ക്രീൻ ഷെയർ ആപ്പ് ഇടാൻ പറഞ്ഞു",
    "എന്റെ ഇമെയിൽ ഹാക്ക് ചെയ്തു", "ഫേസ്ബുക്ക് ഹാക്ക് ചെയ്ത് സുഹൃത്തുക്കളോട് പണം ചോദിക്കുന്നു", "എന്റെ പാൻ കാർഡിൽ ആരോ വായ്പ എടുത്തു", "എന്റെ ഫോൺ നമ്പർ ഓൺലൈനിൽ ചോർന്നു",
    "ഓഫീസ് കമ്പ്യൂട്ടറുകളിൽ റാൻസംവെയർ", "ഉപഭോക്തൃ ഡാറ്റയുള്ള ലാപ്ടോപ്പ് മോഷണം പോയി", "വാർധക്യ പെൻഷൻ അപേക്ഷ", "പാവപ്പെട്ട വിദ്യാർത്ഥികൾക്ക് സ്കോളർഷിപ്പ്"] },
  ur: { u: "فوری مدد ", p: [
    "میرا سابق شوہر چاقو لے کر گھر کے باہر ہے", "رات کو گھر میں کوئی گھس آیا", "میری بیٹی لاپتہ ہے", "اس نے تیزاب پھینکنے کی دھمکی دی",
    "سسرال والے جہیز کے لیے تنگ کر رہے ہیں", "پڑوسی مارنے کی دھمکی دے رہا ہے", "کوئی فحش پیغامات بھیج رہا ہے", "میرے نام سے جعلی پروفائل", "ویڈیو کال ریکارڈ کر کے پیسے مانگ رہا ہے",
    "اجازت کے بغیر کریڈٹ کارڈ استعمال ہوا", "سم بند ہو گئی اور بینک سے پیسے نکل گئے", "سرمایہ کاری ایپ پیسے نکالنے نہیں دے رہی",
    "کرپٹو ٹریڈنگ گروپ نے پیسے لے لیے", "یوٹیوب لائک ٹاسک پارٹ ٹائم نوکری فراڈ", "آج رات بجلی کاٹ دی جائے گی والا پیغام", "لاٹری جیتنے کی کال پہلے ٹیکس مانگ رہے ہیں", "کال آئی بیٹا گرفتار ہے پیسے بھیجو", "بینک والے نے اسکرین شیئر ایپ ڈلوائی",
    "میرا ای میل ہیک ہو گیا", "فیس بک ہیک کر کے دوستوں سے پیسے مانگ رہے ہیں", "میرے پین کارڈ پر کسی نے قرض لے لیا", "میرا فون نمبر آن لائن لیک ہو گیا",
    "دفتر کے کمپیوٹروں پر رینسم ویئر", "گاہکوں کے ڈیٹا والا لیپ ٹاپ چوری ہو گیا", "بڑھاپا پنشن کی درخواست", "غریب طلبہ کے لیے وظیفہ"] },
  es: { u: "urgente ", p: [
    "mi ex está fuera de mi casa con un cuchillo", "alguien entró en mi casa de noche", "mi hija ha desaparecido", "me amenazó con echarme ácido",
    "mis suegros me acosan por la dote", "mi vecino amenaza con pegarme", "alguien me manda mensajes obscenos", "crearon un perfil falso con mi nombre", "grabaron una videollamada y me piden dinero",
    "usaron mi tarjeta de crédito sin permiso", "mi sim dejó de funcionar y me vaciaron el banco", "la app de inversión no me deja retirar mi dinero",
    "un grupo de trading de cripto se quedó mi dinero", "estafa de trabajo de dar like a videos", "mensaje de que cortan la luz esta noche", "llamada de premio de lotería que pide pagar impuestos", "llaman diciendo que mi hijo está detenido y piden dinero", "el banco me pidió instalar una app para compartir pantalla",
    "me hackearon el correo", "hackearon mi facebook y piden dinero a mis amigos", "pidieron un préstamo a mi nombre", "mi número de teléfono se filtró en internet",
    "ransomware en los ordenadores de la oficina", "robaron un portátil con datos de clientes", "solicitar pensión de jubilación", "beca para estudiantes sin recursos"] },
  fr: { u: "urgent ", p: [
    "mon ex est devant chez moi avec un couteau", "quelqu'un est entré chez moi la nuit", "ma fille a disparu", "il menace de me jeter de l'acide",
    "ma belle famille me harcèle pour la dot", "mon voisin menace de me frapper", "quelqu'un m'envoie des messages obscènes", "faux profil créé à mon nom", "appel vidéo enregistré et il demande de l'argent",
    "carte bancaire utilisée sans mon accord", "ma sim ne marche plus et mon compte est vidé", "l'appli d'investissement bloque mon retrait",
    "un groupe de trading crypto a pris mon argent", "arnaque au travail de likes sur youtube", "message coupure d'électricité ce soir", "appel gain au loto qui demande de payer des taxes", "appel disant que mon fils est arrêté et qu'il faut payer", "le conseiller bancaire m'a fait installer une appli de partage d'écran",
    "ma boîte mail a été piratée", "facebook piraté qui demande de l'argent à mes amis", "un crédit a été pris à mon nom", "mon numéro de téléphone a fuité en ligne",
    "rançongiciel sur les ordinateurs du bureau", "ordinateur portable avec données clients volé", "demande de minimum vieillesse", "bourse pour étudiants pauvres"] },
  de: { u: "dringend ", p: [
    "mein Ex steht mit einem Messer vor meiner Tür", "jemand ist nachts in meine Wohnung eingebrochen", "meine Tochter ist verschwunden", "er droht mir mit Säure",
    "Schwiegereltern setzen mich wegen Mitgift unter Druck", "mein Nachbar droht mich zu schlagen", "jemand schickt mir obszöne Nachrichten", "Fake Profil mit meinem Namen", "Videoanruf aufgenommen und jetzt will er Geld",
    "Kreditkarte ohne meine Erlaubnis benutzt", "SIM geht nicht mehr und Geld vom Konto weg", "Investment App lässt mich kein Geld abheben",
    "Krypto Trading Gruppe hat mein Geld genommen", "Betrug mit Nebenjob Videos liken", "SMS Strom wird heute Nacht abgestellt", "Lottogewinn Anruf will erst Steuern", "Anruf mein Sohn sei verhaftet und braucht Geld", "Bankmitarbeiter wollte dass ich eine Fernwartungs App installiere",
    "mein E-Mail Konto wurde gehackt", "Facebook gehackt und Freunde werden um Geld gebeten", "Kredit auf meinen Namen aufgenommen", "meine Handynummer wurde online geleakt",
    "Ransomware auf den Bürorechnern", "Laptop mit Kundendaten gestohlen", "Grundsicherung im Alter beantragen", "Stipendium für arme Studenten"] },
};
// one-letter typo: drop the middle character of the longest word (as a thumb on a cheap phone does)
const typo = (s) => { const w = s.split(" "); let k = 0; w.forEach((x, i) => { if ([...x].length > [...w[k]].length) k = i; });
  const c = [...w[k]]; c.splice(Math.floor(c.length / 2), 1); w[k] = c.join(""); return w.join(" "); };
export const SETS = Object.entries(L).map(([k, v]) => {
  if (v.p.length !== I.length) throw new Error(`${k}: ${v.p.length} phrases, expected ${I.length}`);
  const lang = v.lang || k; const out = [];
  v.p.forEach((p, i) => { out.push({ q: p, i: I[i], f: "plain" }); out.push({ q: v.u + p, i: I[i], f: "urgent" }); out.push({ q: typo(p), i: I[i], f: "typo" }); });
  return { set: k, lang, items: out };
});

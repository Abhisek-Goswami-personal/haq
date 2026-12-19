// "Stuck?" tips: when someone seems stuck, a glowing ring points at the real thing to tap, with one line of help.
// Stuck means: no tap, key or scroll for 5 seconds on a page that still needs an answer, or Back pressed twice in a row.
// Runs on this device only and sends nothing. Never shows during SOS or over any other open dialog.
// "Don't show tips" is remembered in this browser (haq.tips = "off"); the link at the bottom of every page turns them back on.
import { t } from "./i18n.js";

const KEY = "haq.tips";
const IDLE_MS = 5000;
const off = () => { try { return localStorage.getItem(KEY) === "off"; } catch { return false; } };
const setOff = (v) => { try { v ? localStorage.setItem(KEY, "off") : localStorage.removeItem(KEY); } catch { /* storage blocked: tips stay on */ } };

// Each line in every language Haq speaks. English is the reference.
const L = {
  "Where did it happen? Pick one to begin.": { hi: "यह कहाँ हुआ? शुरू करने के लिए एक चुनें।", bn: "এটা কোথায় হয়েছে? শুরু করতে একটি বেছে নিন।", es: "¿Dónde pasó? Elige una opción para empezar.", fr: "Où cela s'est-il passé ? Choisissez une réponse pour commencer.", de: "Wo ist es passiert? Wähle eine Antwort, um anzufangen.", mr: "ते कुठे घडले? सुरुवात करण्यासाठी एक निवडा.", ur: "یہ کہاں ہوا؟ شروع کرنے کے لیے ایک چنیں۔", te: "ఇది ఎక్కడ జరిగింది? మొదలుపెట్టడానికి ఒకటి ఎంచుకోండి.", ta: "இது எங்கே நடந்தது? தொடங்க ஒன்றைத் தேர்ந்தெடுங்கள்.", ml: "എവിടെ വെച്ചാണ് സംഭവിച്ചത്? തുടങ്ങാൻ ഒന്ന് തിരഞ്ഞെടുക്കുക.", kn: "ಅದು ಎಲ್ಲಿ ನಡೆಯಿತು? ಶುರು ಮಾಡಲು ಒಂದನ್ನು ಆರಿಸಿ." },
  "What happened? Tick everything that fits. Not sure? Choose Something else.": { hi: "क्या हुआ? जो भी सही लगे, सब पर टिक करें। पक्का नहीं? कुछ और चुनें।", bn: "কী হয়েছে? যা যা মেলে সব টিক দিন। নিশ্চিত নন? অন্য কিছু বেছে নিন।", es: "¿Qué pasó? Marca todo lo que encaje. ¿No estás seguro? Elige Otra cosa.", fr: "Que s'est-il passé ? Cochez tout ce qui correspond. Pas sûr ? Choisissez Autre chose.", de: "Was ist passiert? Kreuze alles an, was passt. Unsicher? Wähle Etwas anderes.", mr: "काय घडले? जुळणाऱ्या सर्वांवर खूण करा. खात्री नाही? 'दुसरे काही' निवडा.", ur: "کیا ہوا؟ جو کچھ بھی میل کھائے سب پر نشان لگائیں۔ پکا نہیں؟ کچھ اور چنیں۔", te: "ఏమి జరిగింది? సరిపోయేవన్నీ టిక్ చేయండి. ఖచ్చితంగా తెలియదా? ఇంకేదైనా ఎంచుకోండి.", ta: "என்ன நடந்தது? பொருந்தும் அனைத்தையும் டிக் செய்யுங்கள். உறுதியாகத் தெரியவில்லையா? \"வேறு ஏதாவது\" என்பதைத் தேர்ந்தெடுங்கள்.", ml: "എന്താണ് സംഭവിച്ചത്? യോജിക്കുന്നതെല്ലാം ടിക്ക് ചെയ്യുക. ഉറപ്പില്ലേ? മറ്റെന്തെങ്കിലും തിരഞ്ഞെടുക്കുക.", kn: "ಏನು ನಡೆಯಿತು? ಹೊಂದುವ ಎಲ್ಲವನ್ನೂ ಟಿಕ್ ಮಾಡಿ. ಖಚಿತವಿಲ್ಲವೇ? ಬೇರೆ ಏನಾದರೂ ಆರಿಸಿ." },
  "Who did it happen to? Pick one, or Prefer not to say.": { hi: "यह किसके साथ हुआ? एक चुनें, या “नहीं बताना चाहते”।", bn: "এটা কার সঙ্গে হয়েছে? একটি বেছে নিন, অথবা বলতে চাই না।", es: "¿A quién le pasó? Elige una opción, o Prefiero no decirlo.", fr: "À qui est-ce arrivé ? Choisissez une réponse, ou Je préfère ne pas le dire.", de: "Wem ist es passiert? Wähle eine Antwort oder Möchte ich nicht sagen.", mr: "हे कोणासोबत घडले? एक निवडा, किंवा 'सांगायचे नाही'.", ur: "یہ کس کے ساتھ ہوا؟ ایک چنیں، یا نہیں بتانا چاہتے۔", te: "ఇది ఎవరికి జరిగింది? ఒకటి ఎంచుకోండి, లేదా చెప్పకూడదనుకుంటున్నాను.", ta: "இது யாருக்கு நடந்தது? ஒன்றைத் தேர்ந்தெடுங்கள், அல்லது \"சொல்ல விரும்பவில்லை\".", ml: "ആർക്കാണ് സംഭവിച്ചത്? ഒന്ന് തിരഞ്ഞെടുക്കുക, അല്ലെങ്കിൽ പറയാൻ താൽപ്പര്യമില്ല.", kn: "ಇದು ಯಾರಿಗೆ ನಡೆಯಿತು? ಒಂದನ್ನು ಆರಿಸಿ, ಅಥವಾ ಹೇಳಲು ಇಷ್ಟವಿಲ್ಲ." },
  "Last step: tick that the details are true as far as you know.": { hi: "आख़िरी कदम: टिक करें कि आपकी जानकारी के अनुसार ये बातें सही हैं।", bn: "শেষ ধাপ: টিক দিন যে আপনার জানা মতে তথ্যগুলো সত্য।", es: "Último paso: marca que los datos son ciertos, según lo que sabes.", fr: "Dernière étape : cochez que les informations sont vraies, à votre connaissance.", de: "Letzter Schritt: Bestätige, dass die Angaben nach deinem Wissen stimmen.", mr: "शेवटचा टप्पा: तपशील तुमच्या माहितीनुसार खरे आहेत यावर खूण करा.", ur: "آخری قدم: نشان لگائیں کہ جہاں تک آپ جانتے ہیں تفصیلات سچ ہیں۔", te: "చివరి దశ: వివరాలు మీకు తెలిసినంత వరకు నిజమని టిక్ చేయండి.", ta: "கடைசிப் படி: உங்களுக்குத் தெரிந்தவரை விவரங்கள் உண்மை என்று டிக் செய்யுங்கள்.", ml: "അവസാന ഘട്ടം: നിങ്ങൾക്കറിയാവുന്നിടത്തോളം വിവരങ്ങൾ സത്യമാണെന്ന് ടിക്ക് ചെയ്യുക.", kn: "ಕೊನೆಯ ಹಂತ: ವಿವರಗಳು ನಿಮಗೆ ತಿಳಿದಮಟ್ಟಿಗೆ ನಿಜ ಎಂದು ಟಿಕ್ ಮಾಡಿ." },
  "Everything here is optional. Add what you know, or tap Next.": { hi: "यहाँ सब कुछ वैकल्पिक है। जो पता है वह जोड़ें, या आगे दबाएँ।", bn: "এখানে সবকিছু ঐচ্ছিক। যা জানেন যোগ করুন, অথবা “এগিয়ে” চাপুন।", es: "Aquí todo es opcional. Añade lo que sepas o toca Siguiente.", fr: "Tout est facultatif ici. Ajoutez ce que vous savez, ou touchez Suivant.", de: "Hier ist alles freiwillig. Ergänze, was du weißt, oder tippe auf Weiter.", mr: "इथे सर्व काही ऐच्छिक आहे. तुम्हाला माहीत असलेले जोडा, किंवा 'पुढे' टॅप करा.", ur: "یہاں سب کچھ اختیاری ہے۔ جو جانتے ہیں وہ شامل کریں، یا آگے پر ٹیپ کریں۔", te: "ఇక్కడ అంతా ఐచ్ఛికం. మీకు తెలిసినది జోడించండి, లేదా తర్వాత ట్యాప్ చేయండి.", ta: "இங்கே எல்லாமே விருப்பத்திற்குரியவை. உங்களுக்குத் தெரிந்ததைச் சேருங்கள், அல்லது \"அடுத்து\" என்பதைத் தட்டுங்கள்.", ml: "ഇവിടെ എല്ലാം ഐച്ഛികമാണ്. നിങ്ങൾക്കറിയാവുന്നത് ചേർക്കുക, അല്ലെങ്കിൽ അടുത്തത് ടാപ്പ് ചെയ്യുക.", kn: "ಇಲ್ಲಿ ಎಲ್ಲವೂ ಐಚ್ಛಿಕ. ನಿಮಗೆ ಗೊತ್ತಿರುವುದನ್ನು ಸೇರಿಸಿ, ಅಥವಾ ಮುಂದೆ ಟ್ಯಾಪ್ ಮಾಡಿ." },
  "Done here? Tap Next.": { hi: "यहाँ हो गया? आगे दबाएँ।", bn: "এখানে হয়ে গেছে? “এগিয়ে” চাপুন।", es: "¿Listo aquí? Toca Siguiente.", fr: "Terminé ici ? Touchez Suivant.", de: "Fertig hier? Tippe auf Weiter.", mr: "इथले झाले? 'पुढे' टॅप करा.", ur: "یہاں ہو گیا؟ آگے پر ٹیپ کریں۔", te: "ఇక్కడ అయిపోయిందా? తర్వాత ట్యాప్ చేయండి.", ta: "இங்கே முடிந்ததா? \"அடுத்து\" என்பதைத் தட்டுங்கள்.", ml: "ഇവിടെ കഴിഞ്ഞോ? അടുത്തത് ടാപ്പ് ചെയ്യുക.", kn: "ಇಲ್ಲಿ ಮುಗಿಯಿತೇ? ಮುಂದೆ ಟ್ಯಾಪ್ ಮಾಡಿ." },
  "In a hurry? Just tell me where to go shows your route now.": { hi: "जल्दी में हैं? “बस बताइए कहाँ जाना है” दबाएँ, आपका रास्ता अभी दिखेगा।", bn: "তাড়া আছে? “শুধু বলুন কোথায় যাব” চাপুন, আপনার পথ এখনই দেখাবে।", es: "¿Tienes prisa? «Solo dime adónde ir» muestra tu ruta ya.", fr: "Pressé ? « Dites-moi juste où aller » affiche votre parcours tout de suite.", de: "In Eile? „Sag mir einfach, wohin“ zeigt deinen Weg sofort.", mr: "घाईत आहात? 'फक्त कुठे जायचे ते सांगा' आत्ताच तुमचा मार्ग दाखवते.", ur: "جلدی میں ہیں؟ \"بس بتائیں کہاں جاؤں\" ابھی آپ کا راستہ دکھاتا ہے۔", te: "తొందరగా ఉన్నారా? ఎక్కడికి వెళ్లాలో చెప్పండి చాలు మీ మార్గాన్ని ఇప్పుడే చూపిస్తుంది.", ta: "அவசரமா? \"எங்கே செல்ல வேண்டும் என்று மட்டும் சொல்லுங்கள்\" உங்கள் வழியை இப்போதே காட்டும்.", ml: "തിരക്കിലാണോ? എവിടെ പോകണമെന്ന് മാത്രം പറയൂ എന്നത് ഇപ്പോൾ തന്നെ നിങ്ങളുടെ വഴി കാണിക്കും.", kn: "ಆತುರದಲ್ಲಿದ್ದೀರಾ? “ಎಲ್ಲಿಗೆ ಹೋಗಬೇಕು ಎಂದು ಮಾತ್ರ ಹೇಳಿ” ನಿಮ್ಮ ದಾರಿಯನ್ನು ಈಗಲೇ ತೋರಿಸುತ್ತದೆ." },
  "Describe yourself in a sentence, like \"I'm a 45-year-old farmer\". Haq fills in the answers.": { hi: "एक वाक्य में अपने बारे में बताएँ, जैसे \"मैं 45 साल का किसान हूँ\"। Haq जवाब भर देगा।", bn: "এক বাক্যে নিজের কথা লিখুন, যেমন \"আমি 45 বছরের কৃষক\"। Haq উত্তরগুলো পূরণ করে দেবে।", es: "Descríbete en una frase, como \"Soy agricultor y tengo 45 años\". Haq rellena las respuestas.", fr: "Décrivez-vous en une phrase, comme « Je suis agriculteur, 45 ans ». Haq remplit les réponses.", de: "Beschreibe dich in einem Satz, etwa „Ich bin Landwirt, 45 Jahre alt“. Haq füllt die Antworten aus.", mr: "एका वाक्यात तुमचे वर्णन करा, जसे \"मी 45 वर्षांचा शेतकरी आहे\". Haq उत्तरे भरते.", ur: "ایک جملے میں اپنے بارے میں بتائیں، جیسے \"میں 45 سال کا کسان ہوں\"۔ Haq جواب بھر دیتا ہے۔", te: "\"నేను 45 ఏళ్ల రైతును\" లాగా ఒక వాక్యంలో మీ గురించి చెప్పండి. Haq జవాబులను నింపుతుంది.", ta: "\"நான் 45 வயது விவசாயி\" என்பது போல, ஒரு வாக்கியத்தில் உங்களை விவரியுங்கள். Haq பதில்களை நிரப்பும்.", ml: "\"ഞാൻ 45 വയസ്സുള്ള ഒരു കർഷകനാണ്\" എന്നതുപോലെ, ഒരു വാക്യത്തിൽ നിങ്ങളെക്കുറിച്ച് വിവരിക്കുക. Haq ഉത്തരങ്ങൾ പൂരിപ്പിക്കും.", kn: "“ನಾನು 45 ವರ್ಷದ ರೈತ” ಎಂಬಂತೆ ಒಂದು ವಾಕ್ಯದಲ್ಲಿ ನಿಮ್ಮನ್ನು ವಿವರಿಸಿ. Haq ಉತ್ತರಗಳನ್ನು ತುಂಬುತ್ತದೆ." },
  "No notice handy? Try the sample to see how the check works.": { hi: "नोटिस पास नहीं है? जाँच कैसे होती है, देखने के लिए नमूना आज़माएँ।", bn: "নোটিস হাতে নেই? পরীক্ষা কীভাবে হয় দেখতে নমুনাটি চেষ্টা করুন।", es: "¿No tienes un aviso a mano? Prueba el ejemplo para ver cómo funciona.", fr: "Pas d'avis sous la main ? Essayez l'exemple pour voir comment fonctionne la vérification.", de: "Keine Datenschutzerklärung zur Hand? Probier das Beispiel, um die Prüfung zu sehen.", mr: "हाताशी नोटीस नाही? तपासणी कशी चालते ते पाहण्यासाठी नमुना वापरून पाहा.", ur: "ہاتھ میں کوئی نوٹس نہیں؟ جانچ کیسے کام کرتی ہے دیکھنے کے لیے نمونہ آزمائیں۔", te: "దగ్గర నోటీసు లేదా? తనిఖీ ఎలా పనిచేస్తుందో చూడటానికి నమూనాను ప్రయత్నించండి.", ta: "கையில் அறிவிப்பு இல்லையா? சரிபார்ப்பு எப்படி வேலை செய்கிறது என்று பார்க்க மாதிரியை முயற்சியுங்கள்.", ml: "കൈയിൽ അറിയിപ്പ് ഇല്ലേ? പരിശോധന എങ്ങനെ പ്രവർത്തിക്കുന്നുവെന്ന് കാണാൻ സാമ്പിൾ പരീക്ഷിക്കുക.", kn: "ಕೈಯಲ್ಲಿ ಸೂಚನೆ ಇಲ್ಲವೇ? ಪರಿಶೀಲನೆ ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ ಎಂದು ನೋಡಲು ಮಾದರಿ ಪ್ರಯತ್ನಿಸಿ." },
  "Not sure where to start? Search for what happened, in your own words.": { hi: "समझ नहीं आ रहा कहाँ से शुरू करें? अपने शब्दों में खोजें कि क्या हुआ।", bn: "কোথা থেকে শুরু করবেন বুঝছেন না? নিজের ভাষায় খুঁজুন কী হয়েছে।", es: "¿No sabes por dónde empezar? Busca lo que pasó, con tus propias palabras.", fr: "Vous ne savez pas par où commencer ? Cherchez ce qui s'est passé, avec vos mots.", de: "Weißt du nicht, wo du anfangen sollst? Such mit deinen eigenen Worten, was passiert ist.", mr: "कुठून सुरुवात करायची ते माहीत नाही? जे घडले ते तुमच्या शब्दांत शोधा.", ur: "پتا نہیں کہاں سے شروع کریں؟ جو ہوا اسے اپنے لفظوں میں تلاش کریں۔", te: "ఎక్కడ మొదలుపెట్టాలో తెలియదా? జరిగిన దాన్ని మీ సొంత మాటల్లో వెతకండి.", ta: "எங்கே தொடங்குவது என்று தெரியவில்லையா? நடந்ததை உங்கள் சொந்த வார்த்தைகளில் தேடுங்கள்.", ml: "എവിടെ തുടങ്ങണമെന്ന് ഉറപ്പില്ലേ? സംഭവിച്ചത് നിങ്ങളുടെ സ്വന്തം വാക്കുകളിൽ തിരയുക.", kn: "ಎಲ್ಲಿಂದ ಶುರು ಮಾಡಬೇಕು ಎಂದು ಖಚಿತವಿಲ್ಲವೇ? ಏನು ನಡೆಯಿತು ಎಂದು ನಿಮ್ಮದೇ ಮಾತುಗಳಲ್ಲಿ ಹುಡುಕಿ." },
  "Got it": { hi: "समझ गया", bn: "বুঝেছি", es: "Entendido", fr: "Compris", de: "Verstanden", mr: "समजले", ur: "سمجھ گیا", te: "అర్థమైంది", ta: "சரி", ml: "മനസ്സിലായി", kn: "ಸರಿ" },
  "Don't show tips": { hi: "सुझाव न दिखाएँ", bn: "পরামর্শ দেখাবেন না", es: "No mostrar consejos", fr: "Ne plus afficher les conseils", de: "Keine Tipps zeigen", mr: "टिप्स दाखवू नका", ur: "مشورے نہ دکھائیں", te: "చిట్కాలు చూపించవద్దు", ta: "குறிப்புகளைக் காட்டாதே", ml: "നുറുങ്ങുകൾ കാണിക്കേണ്ട", kn: "ಸಲಹೆಗಳನ್ನು ತೋರಿಸಬೇಡಿ" },
  "Show tips again": { hi: "सुझाव फिर दिखाएँ", bn: "আবার পরামর্শ দেখান", es: "Volver a mostrar consejos", fr: "Réafficher les conseils", de: "Tipps wieder zeigen", mr: "टिप्स पुन्हा दाखवा", ur: "مشورے دوبارہ دکھائیں", te: "చిట్కాలు మళ్ళీ చూపించు", ta: "குறிப்புகளை மீண்டும் காட்டு", ml: "നുറുങ്ങുകൾ വീണ്ടും കാണിക്കുക", kn: "ಸಲಹೆಗಳನ್ನು ಮತ್ತೆ ತೋರಿಸಿ" },
  "Tips are on again.": { hi: "सुझाव फिर से चालू हैं।", bn: "পরামর্শ আবার চালু হয়েছে।", es: "Los consejos vuelven a estar activados.", fr: "Les conseils sont de nouveau activés.", de: "Tipps sind wieder an.", mr: "टिप्स पुन्हा चालू झाल्या.", ur: "مشورے پھر سے چالو ہیں۔", te: "చిట్కాలు మళ్ళీ ఆన్ అయ్యాయి.", ta: "குறிப்புகள் மீண்டும் இயக்கத்தில் உள்ளன.", ml: "നുറുങ്ങുകൾ വീണ്ടും ഓണാണ്.", kn: "ಸಲಹೆಗಳು ಮತ್ತೆ ಆನ್ ಆಗಿವೆ." },
  "Show tips when I seem stuck": { hi: "अटकने पर सुझाव दिखाएँ", bn: "আটকে গেলে পরামর্শ দেখান", es: "Mostrar consejos cuando parezca atascado", fr: "Afficher des conseils quand je semble bloqué", de: "Tipps zeigen, wenn ich nicht weiterkomme", mr: "मी अडकलो/अडकले असे वाटल्यास टिप्स दाखवा", ur: "جب میں اٹکا ہوا لگوں تو مشورے دکھائیں", te: "నేను ఇబ్బంది పడుతున్నట్లు అనిపిస్తే చిట్కాలు చూపించు", ta: "நான் சிக்கியிருப்பது போலத் தெரிந்தால் குறிப்புகளைக் காட்டு", ml: "ഞാൻ കുടുങ്ങിയതായി തോന്നുമ്പോൾ നുറുങ്ങുകൾ കാണിക്കുക", kn: "ನಾನು ಸಿಕ್ಕಿಹಾಕಿಕೊಂಡಂತೆ ಕಂಡಾಗ ಸಲಹೆಗಳನ್ನು ತೋರಿಸಿ" },
  "Tip": { hi: "सुझाव", bn: "পরামর্শ", es: "Consejo", fr: "Conseil", de: "Tipp", mr: "टीप", ur: "مشورہ", te: "చిట్కా", ta: "குறிப்பு", ml: "നുറുങ്ങ്", kn: "ಸಲಹೆ" },
};
const tr = (en) => t(en, Object.fromEntries(Object.entries(L[en] || {}).map(([k, v]) => [k, { [en]: v }])));

const shown = (el) => !!(el && el.offsetParent && !el.closest("[hidden]"));
const answered = (box) => !!box.querySelector("input:checked");

// What to point at on this page right now, and what to say. Null when there is nothing to help with.
function target() {
  const page = document.body.dataset.page || location.pathname.split("/").pop().replace(".html", "") || "index";
  if (/report/.test(page) || document.getElementById("places")) {
    const step = [...document.querySelectorAll(".step")].find(shown);
    if (!step) return null;
    const n = +step.dataset.step;
    const group = { 1: "#places", 2: "#types", 3: "#victims" }[n];
    const g = group && step.querySelector(group);
    if (g && shown(g) && !answered(g)) return { el: g, text: { 1: "Where did it happen? Pick one to begin.", 2: "What happened? Tick everything that fits. Not sure? Choose Something else.", 3: "Who did it happen to? Pick one, or Prefer not to say." }[n] };
    if (n === 6) { const c = document.getElementById("confirm"); if (c && !c.checked) return { el: c.closest("label") || c, text: "Last step: tick that the details are true as far as you know." }; return null; }
    const quick = document.getElementById("quick");
    if (n === 3 && shown(quick)) return { el: quick, text: "In a hurry? Just tell me where to go shows your route now." };
    const next = document.getElementById("next");
    if (shown(next)) return { el: next, text: n === 4 || n === 5 ? "Everything here is optional. Add what you know, or tap Next." : "Done here? Tap Next." };
    return null;
  }
  const desc = document.querySelector("#describe-me textarea");
  if (desc && shown(desc) && !desc.value.trim() && !document.querySelector("#result .scheme, #result article")) return { el: desc, text: "Describe yourself in a sentence, like \"I'm a 45-year-old farmer\". Haq fills in the answers." };
  const notice = document.getElementById("notice"), sample = document.getElementById("sample");
  if (notice && sample && !notice.value.trim() && shown(sample) && notice.getBoundingClientRect().top < innerHeight) return { el: sample, text: "No notice handy? Try the sample to see how the check works." };
  const search = document.querySelector(".home-search");
  if (search && shown(search) && !document.querySelector(".tool-head") && search.getBoundingClientRect().bottom > 0 && search.getBoundingClientRect().top < innerHeight) return { el: search, text: "Not sure where to start? Search for what happened, in your own words." };
  return null;
}

let ring = null, card = null, timer = 0, backs = 0, seen = new Set();
function close() { ring?.remove(); card?.remove(); ring = card = null; removeEventListener("resize", place); removeEventListener("scroll", place, true); }
function place() {
  if (!ring || !ring._el?.isConnected) return close();
  const r = ring._el.getBoundingClientRect(), pad = 6;
  Object.assign(ring.style, { left: r.left - pad + "px", top: r.top - pad + "px", width: r.width + pad * 2 + "px", height: r.height + pad * 2 + "px" });
  const cw = card.offsetWidth, ch = card.offsetHeight, below = r.bottom + 14 + ch < innerHeight - 70;
  card.classList.toggle("up", !below);
  card.style.left = Math.max(12, Math.min(innerWidth - cw - 12, r.left + r.width / 2 - cw / 2)) + "px";
  card.style.top = (below ? r.bottom + 14 : Math.max(12, r.top - 14 - ch)) + "px";
  card.style.setProperty("--ax", Math.max(16, Math.min(cw - 16, r.left + r.width / 2 - parseFloat(card.style.left))) + "px");
}
function show(force) {
  if (off() || ring || document.documentElement.classList.contains("nx-splash") || document.querySelector("dialog[open]") || document.activeElement?.matches?.("input,textarea,select")) return;
  const tg = target(); if (!tg) return;
  const id = tg.text; if (seen.has(id) && !force) return; seen.add(id);
  if (tg.el.getBoundingClientRect().bottom < 60 || tg.el.getBoundingClientRect().top > innerHeight - 80) tg.el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  ring = document.createElement("div"); ring.className = "tip-ring"; ring._el = tg.el; ring.setAttribute("aria-hidden", "true");
  card = document.createElement("div"); card.className = "tip-card notranslate"; card.setAttribute("role", "status");
  const h = document.createElement("b"); h.textContent = tr("Tip");
  const p = document.createElement("p"); p.textContent = tr(tg.text);
  const row = document.createElement("div"); row.className = "tip-row";
  const ok = document.createElement("button"); ok.type = "button"; ok.className = "btn primary small"; ok.textContent = tr("Got it");
  const no = document.createElement("button"); no.type = "button"; no.className = "btn ghost small"; no.textContent = tr("Don't show tips");
  ok.addEventListener("click", close); no.addEventListener("click", () => { setOff(true); close(); syncFoot(); });
  row.append(no, ok); card.append(h, p, row);
  document.body.append(ring, card);
  addEventListener("resize", place); addEventListener("scroll", place, true);
  setTimeout(place, 320); place();
}
function arm() { clearTimeout(timer); if (!off()) timer = setTimeout(show, IDLE_MS); }

// Any tap, key or scroll by the person: they are not stuck; the tip goes away when they act on the page.
["pointerdown", "keydown", "input", "wheel", "touchmove"].forEach((ev) => addEventListener(ev, (e) => {
  if (card && card.contains(e.target)) return;
  if (ring && ev === "pointerdown") close();
  arm();
}, { passive: true, capture: true }));
// Back twice in a row on Report: show the tip for the step they are on right away.
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("button"); if (!b) return;
  if (b.id === "back") { if (++backs >= 2) { backs = 0; setTimeout(() => show(true), 450); } } else if (b.id === "next") backs = 0;
});

// Settings (the gear at the top): one switch for tips, kept in step with the link at the bottom.
function syncSettings() {
  const box = document.getElementById("tips-set"); if (!box) return;
  let cb = document.getElementById("tips-switch");
  if (!cb) {
    const l = document.createElement("label"); l.className = "check tips-switch notranslate";
    cb = document.createElement("input"); cb.type = "checkbox"; cb.id = "tips-switch";
    const sp = document.createElement("span");
    l.append(cb, sp); box.append(l);
    cb.addEventListener("change", () => { setOff(!cb.checked); seen = new Set(); if (cb.checked) arm(); else close(); syncFoot(); });
    document.addEventListener("haq:lang", () => { sp.textContent = tr("Show tips when I seem stuck"); });
  }
  cb.checked = !off(); cb.nextSibling.textContent = tr("Show tips when I seem stuck");
}
// The link at the bottom of every page that turns tips back on.
function syncFoot() {
  syncSettings();
  const nav = document.querySelector(".foot-help"); if (!nav) return;
  let b = document.getElementById("tips-on");
  if (!off()) { b?.remove(); return; }
  if (b) return;
  b = document.createElement("button"); b.type = "button"; b.id = "tips-on"; b.className = "btn ghost small tips-on notranslate"; b.textContent = tr("Show tips again");
  b.addEventListener("click", () => { setOff(false); seen = new Set(); syncSettings(); b.textContent = tr("Tips are on again."); b.disabled = true; setTimeout(() => b.remove(), 2200); arm(); });
  nav.after(b);
}
// The settings menu is drawn by i18n.js; wait for it.
if (document.getElementById("tips-set")) syncFoot(); else addEventListener("DOMContentLoaded", syncFoot);
setTimeout(syncFoot, 600);
arm();

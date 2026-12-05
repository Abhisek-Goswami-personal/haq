import { TEXT } from "./i18n-text.js";

// Haq languages.
//
// 1. Built in, offline: the app's own labels in English, Hindi and Bengali
//    (elements marked data-i18n). Nothing is sent anywhere.
// 2. Optional machine translation of everything else on the page, through a
//    LibreTranslate server you choose (free and open source; you can run your
//    own). Only the page's text is sent, never your typed details, drafts or
//    files. English stays the reference text.

const STRINGS = {
  hi: {
    "ben.worth": "देखने लायक",
    "ben.mayfit": "मेल खा सकती हैं",
    "ben.answered": "जवाब दिए",
    "tag.privacy": "प्राइवेसी",
    "tag.compliance": "अनुपालन",
    "tag.home": "आपका हक़, आपका डेटा",
    "em.sos": "SOS खोलें",
    "em.children": "बच्चे:",
    "em.women": "महिलाएँ:",
    "em.call": "कॉल करें",
    "sos.efir.3": "तीन दिन के अंदर थाने जाकर उस पर हस्ताक्षर करें। ऑनलाइन दी गई जानकारी पर कानून आपके हस्ताक्षर माँगता है (धारा 173(1)(ii), BNSS)।",
    "sos.efir.2": "बाकी सब: अपना राज्य चुनें और राज्य पुलिस पोर्टल पर शिकायत दर्ज करें:",
    "sos.efir.1": "ऑनलाइन दुर्व्यवहार, धमकी, बदली गई फ़ोटो या पैसों की धोखाधड़ी:",
    "sos.efir.title": "इसके बजाय ऑनलाइन रिपोर्ट करें (डिजिटल FIR)",
    "eb.cases.text": "हर नमूना मामला नियमों का एक अलग हिस्सा दिखाने के लिए चुना गया है: आमने-सामने या किसी ऐप पर (Instagram, Facebook, LinkedIn, Uber, Rapido, Zomato, Zepto, Urban Company), दुर्व्यवहार का प्रकार (यौन, शारीरिक, ज़ुबानी, ऑनलाइन), और किसके साथ हुआ (महिला, पुरुष, बच्चा, ट्रांसजेंडर व्यक्ति, LGBTQ+ जोड़ा, बुज़ुर्ग, डिलीवरी पार्टनर, घर पर सेवा देने वाली पेशेवर)। साथ में ये हक़ के लगभग हर कानून और शिकायत की लगभग हर जगह को कवर करते हैं। ये काल्पनिक मामले हैं, असली नहीं।",
    "eb.cases.about": "इन नमूना मामलों को कैसे चुना गया?",
    "launch.tag": "1.0.1 में नया",
    "launch.h": "हक़ 1.0.1 आ गया है",
    "launch.short": "SOS, लाइव लोकेशन, स्रोतों के साथ आपके चुने हुए कानून, और योजनाओं में मदद।",
    "launch.b1": "SOS:",
    "launch.t1": "एक टैप में 112 कॉल करें और अपनी लाइव लोकेशन किसी भरोसेमंद व्यक्ति को भेजें",
    "launch.b2": "लाइव लोकेशन रिकॉर्ड",
    "launch.t2": "सही समय और फ़िंगरप्रिंट के साथ, सबूत के लिए",
    "launch.b3": "कानून आप चुनें:",
    "launch.t3": "हर कानून उसके आधिकारिक स्रोत के साथ पढ़ें, फिर जो लागू हो उस पर टिक करें",
    "launch.b4": "योजनाएँ:",
    "launch.t4": "ज़रूरी कागज़ात, आवेदन कैसे करें और शिकायत कहाँ करें",
    "launch.sos": "SOS आज़माएँ",
    "launch.notes": "रिलीज़ नोट्स",
    "paths.short.report": "लागू हो सकने वाले कानून, कहाँ जाएँ, तैयार शिकायतें",
    "paths.short.benefits": "पेंशन, बीमा, इलाज, छात्रवृत्ति",
    "paths.short.compliance": "भारत के DPDP कानून और GDPR के हिसाब से",
    "faq.title": "लोग जो पूछते हैं",
    "faq.q1": "हक़ क्या है?",
    "faq.a1": "हक़ भारत के लोगों के लिए एक मुफ़्त वेब ऐप है। आप बताते हैं कि क्या हुआ या आपको क्या चाहिए, और हक़ दिखाता है कि कौन से कानून लागू हो सकते हैं और शिकायत कहाँ करें, जैसे ऐप का शिकायत अधिकारी, साइबर क्राइम पोर्टल, पुलिस या हेल्पलाइन। यह वे सरकारी योजनाएँ भी ढूँढता है जिनसे आप जुड़ सकते हैं, और जाँचता है कि कोई प्राइवेसी नोटिस भारत के DPDP कानून और GDPR के हिसाब से है या नहीं। हक़ कानूनी जानकारी देता है, कानूनी सलाह नहीं।",
    "faq.q2": "क्या हक़ मुफ़्त है, और क्या साइन अप करना होगा?",
    "faq.a2": "हाँ, हक़ सबके लिए मुफ़्त है। किसी खाते की ज़रूरत नहीं, और न कोई ट्रैकिंग, न विज्ञापन।",
    "faq.q3": "क्या हक़ मेरी शिकायत या मेरा डेटा कहीं भेजता है?",
    "faq.a3": "नहीं। हक़ आपके अपने फ़ोन या कंप्यूटर पर चलता है, और आप जो लिखते हैं वह हक़ को नहीं भेजा जाता। हक़ कभी आपकी ओर से शिकायत या संदेश नहीं भेजता: यह टेक्स्ट तैयार करता है, और आप उसे जाँचकर खुद भेजते हैं।",
    "faq.q4": "अगर कोई मुझे Instagram, Uber, Rapido या Zomato पर परेशान करे, तो मैं क्या करूँ?",
    "faq.a4": "शिकायत (Report) खोलें और ऐप चुनें। हक़ दिखाता है कि ऐप में रिपोर्ट कैसे करें और ऐप के शिकायत अधिकारी तक कैसे पहुँचें। कानून के अनुसार, Instagram जैसे सोशल मीडिया ऐप के शिकायत अधिकारी को 7 दिनों में, और Uber, Rapido या Zomato जैसे राइड या डिलीवरी ऐप के शिकायत अधिकारी को एक महीने में आपकी शिकायत का हल करना होता है। हक़ लागू हो सकने वाले कानून और शिकायत की दूसरी जगहें भी दिखाता है, जैसे साइबर क्राइम पोर्टल और पुलिस, भेजने के लिए तैयार शिकायतों के साथ।",
    "faq.q5": "अगर मैं अभी खतरे में हूँ तो क्या करूँ?",
    "faq.a5": "पहले 112 पर कॉल करें। अगर हक़ खुला है, तो शिकायत पेज पर SOS दबाएँ: यह एक टैप में 112 कॉल करता है, आपकी लोकेशन दिखाता है ताकि आप पढ़कर बता सकें, और किसी भरोसेमंद व्यक्ति के लिए आपकी लोकेशन के साथ संदेश तैयार करता है। महिलाएँ 181 और बच्चे 1098 पर भी कॉल कर सकते हैं।",
    "faq.q6": "हक़ किन सरकारी योजनाओं की जाँच करता है?",
    "faq.a6": "हक़ केंद्र सरकार की 14 योजनाएँ जाँचता है, जैसे ई-श्रम, प्रधानमंत्री श्रम योगी मानधन, अटल पेंशन योजना, PMJJBY, PMSBY, आयुष्मान भारत PM-JAY, आयुष्मान वय वंदना, पीएम-किसान, PMMVY, नेशनल स्कॉलरशिप पोर्टल और ट्रांसजेंडर व्यक्तियों की योजनाएँ। हर योजना के लिए यह ज़रूरी कागज़ात, आवेदन का तरीका और कुछ गड़बड़ होने पर शिकायत की जगह बताता है। राज्य की योजनाओं के लिए यह आपको myScheme पर भेजता है।",
    "faq.q7": "क्या हक़ कानूनी सलाह है?",
    "faq.a7": "नहीं। हक़ बताता है कि कानून क्या कहता है और कहाँ जाएँ, पर अपराध हुआ या नहीं, यह सिर्फ़ पुलिस और अदालत तय करते हैं। भारत में मुफ़्त कानूनी सलाह के लिए NALSA हेल्पलाइन 15100 पर कॉल करें।",
    "faq.q8": "हक़ किन भाषाओं में है?",
    "faq.a8": "अंग्रेज़ी, हिंदी और बांग्ला। किसी भी पेज के ऊपर EN · हि · বা स्विच का इस्तेमाल करें।",
    "sos.title": "आप अकेले नहीं हैं। चलिए, आपको मदद दिलाते हैं।",
    "sos.call": "अभी 112 पर कॉल करें",
    "sos.callnote": "आपके फ़ोन का डायलर 112 के साथ खुलता है। आपके टैप के बिना हक़ किसी को कॉल या संदेश नहीं कर सकता। सुझाव: कई स्मार्टफ़ोन में पावर बटन जल्दी-जल्दी 3 बार दबाने से 112 पैनिक कॉल शुरू हो जाती है।",
    "sos.loc.title": "बताएँ कि आप कहाँ हैं",
    "sos.opt": "आपकी मर्ज़ी",
    "sos.loc.text": "हक़ आपके फ़ोन का GPS पढ़ता है, ताकि आप 112 ऑपरेटर या किसी भरोसेमंद व्यक्ति को ठीक-ठीक बता सकें कि आप कहाँ हैं। यह इसी फ़ोन पर रहता है।",
    "sos.loc.go": "हाँ, मेरी लोकेशन इस्तेमाल करें",
    "sos.tell.title": "किसी भरोसेमंद को बताएँ",
    "sos.tell.name": "उनका नाम",
    "sos.tell.phone": "उनका फ़ोन",
    "sos.tell.remember": "यह संपर्क इस फ़ोन पर याद रखें",
    "sos.tell.call": "कॉल करें",
    "sos.tell.sms": "मेरी लोकेशन SMS करें",
    "sos.tell.share": "शेयर करें…",
    "sos.tell.note": "हर बटन आपके फ़ोन का अपना ऐप संदेश के साथ खोलता है। भेजना है या नहीं, यह आप तय करते हैं।",
    "sos.tell.see": "संदेश देखें",
    "sos.fir.title": "किसी भी थाने में रिपोर्ट करें",
    "sos.fir.text": "आप पास के थाने में रिपोर्ट कर सकते हैं, चाहे घटना कहीं और हुई हो। कानून के अनुसार पुलिस को इसे दर्ज करना होगा (\"ज़ीरो FIR\") और आपको मुफ़्त कॉपी देनी होगी। हक़ आपकी लिखित जानकारी FIR फ़ॉर्म के क्रम में बनाता है, आपकी लाइव लोकेशन के साथ अगर आपने शेयर की हो, साथ ले जाने के लिए।",
    "sos.fir.name": "आपका नाम",
    "sos.fir.phone": "आपका फ़ोन",
    "sos.fir.what": "क्या हुआ, कुछ शब्दों में (वैकल्पिक)",
    "sos.fir.woman": "मैं महिला हूँ और यह यौन अपराध था (इसे महिला अधिकारी को दर्ज करना चाहिए)",
    "sos.fir.go": "FIR की जानकारी डाउनलोड करें (PDF)",
    "anyapp.title": "किसी भी ऐप पर शिकायत कैसे करें, कदम-दर-कदम",
    "anyapp.1": "पहले सबूत सेव करें: अकाउंट का नाम या प्रोफ़ाइल, मैसेज या पोस्ट, और ऑर्डर या बुकिंग के स्क्रीनशॉट लें, जिनमें तारीख़ और समय दिखे। हो सके तो प्रोफ़ाइल का लिंक कॉपी करें।",
    "anyapp.2": "ऐप के अंदर रिपोर्ट करें: प्रोफ़ाइल, पोस्ट, चैट, ऑर्डर या बुकिंग खोलें और Report, Help या ⋯ मेन्यू दबाएँ। न मिले, तो Settings में जाएँ, फिर Help या Support में। टिकट या रेफ़रेंस नंबर सेव करें।",
    "anyapp.3": "शिकायत अधिकारी ढूँढें: भारत में इस्तेमाल होने वाले हर ऐप को भारत के लिए एक शिकायत अधिकारी का नाम बताना होता है। ऐप की Settings, Help, Legal, Terms या Privacy पेज में, या उसकी वेबसाइट के सबसे नीचे देखें। बड़े सोशल मीडिया ऐप सरकार की सूची gac.gov.in पर भी हैं।",
    "anyapp.4": "शिकायत अधिकारी को लिखें: क्या हुआ, कब, कौन-सा अकाउंट या ऑर्डर, और अपना टिकट नंबर बताएँ, और सबूत पैक लगाएँ। हक़ यह शिकायत कॉपी करने के लिए तैयार करता है।",
    "anyapp.5": "समय-सीमा जानें: सोशल मीडिया और मैसेजिंग ऐप को 24 घंटे में जवाब देना और 7 दिनों में शिकायत का हल करना होता है। शॉपिंग, राइड, डिलीवरी और बुकिंग ऐप को 48 घंटे में जवाब देना और एक महीने में हल करना होता है।",
    "anyapp.6": "अगर ऐप मदद न करे: सोशल मीडिया के लिए 30 दिनों के अंदर gac.gov.in पर शिकायत अपील समिति में अपील करें। जिस चीज़ के पैसे दिए, उसके लिए राष्ट्रीय उपभोक्ता हेल्पलाइन 1915 पर कॉल करें या consumerhelpline.gov.in पर शिकायत करें।",
    "anyapp.7": "अगर यह अपराध है, तो ऐप का इंतज़ार ज़रूरी नहीं: ऑनलाइन गाली-गलौज, धमकी, नकली प्रोफ़ाइल या तस्वीरों के ग़लत इस्तेमाल की शिकायत cybercrime.gov.in पर करें (पैसों की ठगी में तुरंत 1930 पर कॉल करें), या हक़ की तैयार FIR जानकारी लेकर किसी भी थाने जाएँ।",
    "anyapp.unsure": "पक्का नहीं पता कि पैसे दिए या नहीं? हक़ सामान्य रास्ता दिखाता है। आप कभी भी जवाब बदल सकते हैं।",
    "sos.fir.note": "कुछ भी कहीं नहीं भेजा जाता। अगर पुलिस मना करे, तो इसे डाक से पुलिस अधीक्षक (SP) को भेजें (धारा 173(4), BNSS)।",
    "sos.more": "और मदद",
    "sos.181": "महिला हेल्पलाइन 181",
    "sos.1098": "चाइल्ड हेल्पलाइन 1098",
    "sos.108": "एम्बुलेंस 108",
    "sos.safety": "अगर कोई आपका पीछा कर रहा है और आप सुरक्षित रूप से ऐसा कर सकें, तो किसी भीड़-भाड़ वाली, रोशनी वाली जगह जैसे दुकान की ओर जाएँ, और फ़ोन पर बने रहें।",
    "sos.app.title": "अगली बार के लिए तैयार रहें: 112 India इंस्टॉल करें",
    "sos.app.text": "भारत सरकार का मुफ़्त 112 India ऐप आपकी लोकेशन के साथ अलर्ट आपातकालीन कंट्रोल रूम और आपके सेव किए संपर्कों को अपने-आप भेज सकता है, जैसे पावर बटन 3 बार दबाने पर। इसे अभी सेट करें, जब आप सुरक्षित हैं। हक़ इससे जुड़ा नहीं है।",
    "sos.app.about": "112 India के बारे में",
    "sos.done": "मैं अब सुरक्षित हूँ: जो हुआ उसे दर्ज करें",
    "eb.about": "ये नमूना लोग कैसे चुने गए?",
    "eb.person": "नमूना व्यक्ति आज़माएँ",
    "eb.person.sub": "एक टैप में नमूना प्रोफ़ाइल के नतीजे देखें",
    "eb.person.choose": "नमूना व्यक्ति चुनें…",
    "eb.case": "नमूना मामला आज़माएँ",
    "eb.case.sub": "एक टैप में असली जैसा मामला भरें",
    "eb.case.choose": "नमूना मामला चुनें…",
    "eb.reset": "फिर से शुरू करें",
    "nav.community": "💬 समुदाय",
    "tag.community": "समुदाय",
    "community.title": "आपके साथ, खुले में बना",
    "community.open": "चर्चाएँ खोलें →",
    "home.community.title": "समुदाय से जुड़ें",
    "home.community.go": "चर्चा खोलें →",
    "lang.label": "भाषा",
    "lang.machine": "पूरा पेज अनुवाद करें (मशीन अनुवाद)",
    "lang.settings": "अनुवाद सेटिंग्स",
    "lang.note": "पेज का टेक्स्ट आपके चुने हुए LibreTranslate सर्वर पर भेजा जाता है। आपके भरे हुए विवरण, ड्राफ़्ट और फ़ाइलें नहीं भेजी जातीं। सही अर्थ के लिए अंग्रेज़ी पाठ ही मान्य है।",
    "lang.server": "सर्वर",
    "lang.key": "API कुंजी (यदि ज़रूरी हो)",
    "lang.save": "सहेजें",
    "lang.help.btn": "अनुवाद कैसे होता है",
    "lang.help.title": "हक़ को अपनी भाषा में पढ़ें",
    "lang.help.builtin": "हिंदी और बांग्ला पहले से मौजूद हैं। ऊपर हि या বা दबाएँ। यह बिना इंटरनेट के भी चलता है, और कुछ भी कहीं नहीं भेजा जाता।",
    "lang.help.other": "कोई और भाषा? सबसे आसान तरीका है आपके फ़ोन या ब्राउज़र का अपना Translate:",
    "lang.help.chromephone": "फ़ोन पर Chrome: ऊपर दाईं ओर ⋮ दबाएँ, फिर Translate, और अपनी भाषा चुनें।",
    "lang.help.chromepc": "कंप्यूटर पर Chrome या Edge: पेज पर राइट-क्लिक करें और Translate चुनें।",
    "lang.help.safari": "iPhone पर Safari: एड्रेस बार में aA बटन दबाएँ, फिर Translate (अगर आपका iPhone यह देता हो)।",
    "lang.help.warn": "ध्यान दें: ब्राउज़र का Translate पेज का टेक्स्ट ब्राउज़र की कंपनी को भेज सकता है। इसे पढ़ने के लिए इस्तेमाल करें, और निजी जानकारी भरने से पहले बंद कर दें।",
    "lang.help.own": "हक़ का अपना पेज अनुवाद आपकी भरी जानकारी को निजी रखता है: ⚙ अनुवाद सेटिंग्स खोलें, एक LibreTranslate सर्वर और उसकी API कुंजी डालें, फिर पूरा पेज अनुवाद करें दबाएँ। कुंजी libretranslate.com से ख़रीदी जा सकती है, या कोई तकनीकी जानकार आपके लिए मुफ़्त LibreTranslate सर्वर बना सकता है।",
    "lang.help.ref": "अगर कोई बात ज़रूरी है, तो अंग्रेज़ी में जाँच लें। वही मूल पाठ है।",
    "emergency.text": "अभी खतरे में हैं?",
    "notice.strong": "कानून के अनुसार कानूनी जानकारी, कानूनी सलाह नहीं।",
    "home.lede": "कानून के अनुसार मुफ़्त कानूनी और अनुपालन जानकारी। हक़ आपको उन अधिकारों, मदद और अधिकारियों तक पहुँचाता है जो पहले से मौजूद हैं। सब कुछ आपके डिवाइस पर चलता है।",
    "home.report.title": "दुर्व्यवहार या उत्पीड़न की शिकायत",
    "home.report.go": "शिकायत शुरू करें →",
    "home.benefits.title": "सरकारी योजनाएँ खोजें",
    "home.benefits.text": "पेंशन, बीमा, मुफ़्त इलाज, किसान सहायता, मातृत्व लाभ और छात्रवृत्ति। कुछ सवालों के जवाब दें और देखें कि आप किन केंद्रीय योजनाओं से जुड़ सकते हैं।",
    "home.benefits.go": "योजनाएँ देखें →",
    "home.compliance.title": "प्राइवेसी नोटिस जाँचें",
    "home.compliance.go": "नोटिस जाँचें →",
    "home.aid.title": "मुफ़्त कानूनी मदद",
    "nav.home": "होम",
    "nav.report": "शिकायत",
    "nav.schemes": "योजनाएँ",
    "nav.check": "जाँच",
    "nav.forum": "समुदाय",
    "hero.eyebrow": "मुफ़्त · कोई साइन-अप नहीं · भारत में सबके लिए",
    "hero.title1": "अपने अधिकार जानें।",
    "hero.title2": "अपना डेटा अपने पास रखें।",
    "hero.sub": "हक़ एक मुफ़्त मददगार है। बताइए क्या हुआ या आपको क्या चाहिए, और यह दिखाता है कि क़ानून क्या कहता है और कहाँ जाना है। फ़ैसला आपका: हक़ आपकी ओर से कुछ नहीं भेजता।",
    "trust.device": "आप जो लिखते हैं, वह आपके डिवाइस से बाहर नहीं जाता",
    "trust.sources": "हर नियम एक आधिकारिक स्रोत से जुड़ा है",
    "paths.title": "आपको क्या चाहिए?",
    "paths.when": "इसका इस्तेमाल करें जब",
    "paths.get": "आपको मिलेगा",
    "paths.time5": "लगभग 5 मिनट",
    "paths.time2": "लगभग 2 मिनट",
    "paths.time1": "लगभग 1 मिनट",
    "paths.report.when": "किसी ने आपको या आपके किसी जानने वाले को परेशान किया, धमकाया, चोट पहुँचाई या दुर्व्यवहार किया: आमने-सामने, या Instagram, Uber, Zomato जैसे ऐप पर।",
    "paths.report.get": "कौन से क़ानून लागू हो सकते हैं, पहले और फिर कहाँ जाना है, और भेजने के लिए तैयार शिकायतें।",
    "paths.benefits.when": "आप जानना चाहते हैं कि आपको कौन सी सरकारी योजनाएँ मिल सकती हैं: पेंशन, बीमा, मुफ़्त इलाज, मातृत्व लाभ या छात्रवृत्ति।",
    "paths.benefits.get": "योग्यता के हिसाब से क्रम में योजनाएँ, ज़रूरी दस्तावेज़ और आधिकारिक लिंक।",
    "paths.compliance.when": "आप कोई वेबसाइट, ऐप या व्यवसाय चलाते हैं और जानना चाहते हैं कि आपका प्राइवेसी नोटिस DPDP क़ानून और GDPR के अनुसार है या नहीं।",
    "paths.compliance.get": "हर नियम का नतीजा, मिला हुआ वाक्य, और हर कमी का सुधार।",
    "flow.title": "हक़ कैसे काम करता है, 3 कदमों में",
    "flow.1": "आप जवाब देते हैं",
    "flow.1t": "कुछ आसान सवाल। जो न बताना चाहें, छोड़ दें।",
    "flow.2": "हक़ नियम जाँचता है",
    "flow.2t": "प्रकाशित नियम, हर एक आधिकारिक स्रोत से जुड़ा।",
    "flow.3": "आप तय करते हैं",
    "flow.3t": "आप रास्ता और कारण देखते हैं। भेजना या आवेदन करना आपके हाथ में।",
    "home.community.tag": "सबके लिए",
    "how.title": "देखें Haq कैसे काम करता है",
    "how.lead": "एक उदाहरण चुनें और कदम-दर-कदम देखें। यह आपके ब्राउज़र में Haq के असली नियम चलाता है।",
    "tag.benefits": "लाभ · भारत",
    "tag.report": "शिकायत · भारत",
    "benefits.lede": "कुछ सवालों के जवाब दें और देखें कि आप किन केंद्रीय सरकारी योजनाओं से जुड़ सकते हैं। आपके जवाब इसी डिवाइस पर रहते हैं।",
    "benefits.about": "आपके बारे में",
    "benefits.skip": "जो जवाब न देना चाहें, उसे छोड़ दें। हक़ बताएगा कि क्या जाँचना है।",
    "benefits.go": "योजनाएँ दिखाएँ",
    "benefits.results": "आपके लिए योजनाएँ",
    "benefits.notice": "योजनाओं के नियम बदलते रहते हैं। आवेदन से पहले हमेशा आधिकारिक पेज पर पुष्टि करें, और मुफ़्त योजना में पंजीकरण के लिए किसी एजेंट को पैसे न दें।",
    "report.s1": "क्या हुआ?",
    "report.where": "यह कहाँ हुआ?",
    "report.service": "कौन सी सेवा?",
    "report.s2": "कुछ छोटे सवाल",
    "report.s3": "ड्राफ़्ट के लिए विवरण",
    "report.s4": "अपने सबूत जोड़ें",
    "report.go": "मेरा रास्ता दिखाएँ",
    "report.route": "आपका रास्ता"
  },
  bn: {
    "ben.worth": "দেখার মতো",
    "ben.mayfit": "মিলতে পারে",
    "ben.answered": "উত্তর দেওয়া",
    "tag.privacy": "গোপনীয়তা",
    "tag.compliance": "কমপ্লায়েন্স",
    "tag.home": "আপনার অধিকার, আপনার ডেটা",
    "em.sos": "SOS খুলুন",
    "em.children": "শিশু:",
    "em.women": "মহিলা:",
    "em.call": "ফোন করুন",
    "sos.efir.3": "তিন দিনের মধ্যে থানায় গিয়ে তাতে সই করুন। অনলাইনে দেওয়া তথ্যে আইন আপনার সই চায় (ধারা 173(1)(ii), BNSS)।",
    "sos.efir.2": "বাকি সব: আপনার রাজ্য বেছে রাজ্য পুলিশ পোর্টালে অভিযোগ জানান:",
    "sos.efir.1": "অনলাইন হয়রানি, হুমকি, বিকৃত ছবি বা টাকার প্রতারণা:",
    "sos.efir.title": "বদলে অনলাইনে জানান (ডিজিটাল FIR)",
    "eb.cases.text": "প্রতিটি নমুনা ঘটনা নিয়মের আলাদা একটি দিক দেখানোর জন্য বাছা হয়েছে: সামনাসামনি বা কোনও অ্যাপে (Instagram, Facebook, LinkedIn, Uber, Rapido, Zomato, Zepto, Urban Company), হয়রানির ধরন (যৌন, শারীরিক, মৌখিক, অনলাইন), আর কার সঙ্গে ঘটেছে (মহিলা, পুরুষ, শিশু, ট্রান্সজেন্ডার ব্যক্তি, LGBTQ+ যুগল, বয়স্ক মানুষ, ডেলিভারি পার্টনার, বাড়িতে পরিষেবা দেওয়া পেশাদার)। সব মিলিয়ে এগুলি হক-এর প্রায় প্রতিটি আইন আর অভিযোগের প্রায় প্রতিটি জায়গা দেখায়। এগুলি কাল্পনিক ঘটনা, আসল নয়।",
    "eb.cases.about": "এই নমুনা ঘটনাগুলি কীভাবে বাছা হয়েছে?",
    "launch.tag": "1.0.1-এ নতুন",
    "launch.h": "হক 1.0.1 চালু হয়েছে",
    "launch.short": "SOS, লাইভ লোকেশন, উৎস সহ আপনার বাছাই করা আইন, আর প্রকল্পে সাহায্য।",
    "launch.b1": "SOS:",
    "launch.t1": "এক ট্যাপে 112-এ ফোন করুন আর আপনার লাইভ লোকেশন বিশ্বস্ত কাউকে পাঠান",
    "launch.b2": "লাইভ লোকেশন রেকর্ড",
    "launch.t2": "সঠিক সময় ও ফিঙ্গারপ্রিন্ট সহ, প্রমাণের জন্য",
    "launch.b3": "আইন আপনি বাছুন:",
    "launch.t3": "প্রতিটি আইন তার সরকারি উৎস সহ পড়ুন, তারপর যা মেলে তাতে টিক দিন",
    "launch.b4": "প্রকল্প:",
    "launch.t4": "প্রয়োজনীয় কাগজপত্র, কীভাবে আবেদন করবেন আর কোথায় অভিযোগ করবেন",
    "launch.sos": "SOS চেষ্টা করুন",
    "launch.notes": "রিলিজ নোট",
    "paths.short.report": "প্রযোজ্য হতে পারে এমন আইন, কোথায় যাবেন, তৈরি অভিযোগ",
    "paths.short.benefits": "পেনশন, বিমা, চিকিৎসা, স্কলারশিপ",
    "paths.short.compliance": "ভারতের DPDP আইন ও GDPR অনুযায়ী",
    "faq.title": "মানুষ যা জানতে চান",
    "faq.q1": "হক কী?",
    "faq.a1": "হক ভারতের মানুষের জন্য একটি বিনামূল্যের ওয়েব অ্যাপ। কী ঘটেছে বা আপনার কী দরকার তা বলুন, আর হক দেখায় কোন আইন প্রযোজ্য হতে পারে এবং কোথায় অভিযোগ করবেন, যেমন অ্যাপের অভিযোগ অফিসার, সাইবার ক্রাইম পোর্টাল, পুলিশ বা হেল্পলাইন। এটি সেই সরকারি প্রকল্পও খুঁজে দেয় যাতে আপনি যোগ দিতে পারেন, আর দেখে কোনও প্রাইভেসি নোটিস ভারতের DPDP আইন ও GDPR মেনে চলে কি না। হক আইনি তথ্য দেয়, আইনি পরামর্শ নয়।",
    "faq.q2": "হক কি বিনামূল্যে, আর সাইন আপ করতে হবে কি?",
    "faq.a2": "হ্যাঁ, হক সবার জন্য বিনামূল্যে। কোনও অ্যাকাউন্ট লাগে না, আর কোনও ট্র্যাকিং বা বিজ্ঞাপন নেই।",
    "faq.q3": "হক কি আমার অভিযোগ বা তথ্য কোথাও পাঠায়?",
    "faq.a3": "না। হক আপনার নিজের ফোন বা কম্পিউটারে চলে, আর আপনি যা লেখেন তা হক-এর কাছে যায় না। হক কখনও আপনার হয়ে অভিযোগ বা বার্তা পাঠায় না: এটি লেখাটি তৈরি করে, আর আপনি দেখে নিয়ে নিজে পাঠান।",
    "faq.q4": "কেউ Instagram, Uber, Rapido বা Zomato-তে হয়রানি করলে কী করব?",
    "faq.a4": "রিপোর্ট খুলুন আর অ্যাপটি বাছুন। হক দেখায় অ্যাপে কীভাবে রিপোর্ট করবেন আর অ্যাপের অভিযোগ অফিসারের কাছে কীভাবে পৌঁছাবেন। আইন অনুযায়ী, Instagram-এর মতো সোশ্যাল মিডিয়া অ্যাপের অভিযোগ অফিসারকে 7 দিনের মধ্যে, আর Uber, Rapido বা Zomato-র মতো রাইড বা ডেলিভারি অ্যাপের অভিযোগ অফিসারকে এক মাসের মধ্যে আপনার অভিযোগের নিষ্পত্তি করতে হয়। হক প্রযোজ্য হতে পারে এমন আইন আর অভিযোগের অন্য জায়গাও দেখায়, যেমন সাইবার ক্রাইম পোর্টাল ও পুলিশ, পাঠানোর জন্য তৈরি অভিযোগ সহ।",
    "faq.q5": "আমি যদি এখনই বিপদে থাকি তাহলে কী করব?",
    "faq.a5": "আগে 112-এ ফোন করুন। হক খোলা থাকলে রিপোর্ট পাতায় SOS চাপুন: এটি এক ট্যাপে 112-এ ফোন করে, আপনার লোকেশন দেখায় যাতে পড়ে বলতে পারেন, আর বিশ্বস্ত কারও জন্য আপনার লোকেশন সহ বার্তা তৈরি করে। মহিলারা 181 আর শিশুরা 1098-এও ফোন করতে পারে।",
    "faq.q6": "হক কোন সরকারি প্রকল্পগুলি দেখে?",
    "faq.a6": "হক কেন্দ্র সরকারের 14টি প্রকল্প দেখে, যেমন ই-শ্রম, প্রধানমন্ত্রী শ্রম যোগী মানধন, অটল পেনশন যোজনা, PMJJBY, PMSBY, আয়ুষ্মান ভারত PM-JAY, আয়ুষ্মান বয় বন্দনা, পিএম-কিষাণ, PMMVY, ন্যাশনাল স্কলারশিপ পোর্টাল ও ট্রান্সজেন্ডার ব্যক্তিদের প্রকল্প। প্রতিটির জন্য এটি প্রয়োজনীয় কাগজপত্র, আবেদনের উপায় আর কিছু ভুল হলে কোথায় অভিযোগ করবেন তা জানায়। রাজ্যের প্রকল্পের জন্য এটি আপনাকে myScheme-এ পাঠায়।",
    "faq.q7": "হক কি আইনি পরামর্শ?",
    "faq.a7": "না। হক জানায় আইন কী বলে আর কোথায় যাবেন, কিন্তু অপরাধ হয়েছে কি না তা শুধু পুলিশ ও আদালত ঠিক করে। ভারতে বিনামূল্যে আইনি পরামর্শের জন্য NALSA হেল্পলাইন 15100-এ ফোন করুন।",
    "faq.q8": "হক কোন কোন ভাষায় আছে?",
    "faq.a8": "ইংরেজি, হিন্দি ও বাংলা। যে কোনও পাতার ওপরে EN · हि · বা সুইচ ব্যবহার করুন।",
    "sos.title": "আপনি একা নন। চলুন, আপনাকে সাহায্য পাইয়ে দিই।",
    "sos.call": "এখনই 112-এ ফোন করুন",
    "sos.callnote": "আপনার ফোনের ডায়ালার 112 সহ খোলে। আপনার ট্যাপ ছাড়া হক কাউকে ফোন বা বার্তা পাঠাতে পারে না। পরামর্শ: অনেক স্মার্টফোনে পাওয়ার বোতাম তাড়াতাড়ি 3 বার চাপলে 112 প্যানিক কল শুরু হয়।",
    "sos.loc.title": "আপনি কোথায় আছেন জানান",
    "sos.opt": "আপনার ইচ্ছা",
    "sos.loc.text": "হক আপনার ফোনের GPS পড়ে, যাতে আপনি 112 অপারেটর বা বিশ্বস্ত কাউকে ঠিক কোথায় আছেন বলতে পারেন। এটি এই ফোনেই থাকে।",
    "sos.loc.go": "হ্যাঁ, আমার লোকেশন ব্যবহার করুন",
    "sos.tell.title": "বিশ্বস্ত কাউকে জানান",
    "sos.tell.name": "তাঁর নাম",
    "sos.tell.phone": "তাঁর ফোন",
    "sos.tell.remember": "এই নম্বরটি এই ফোনে মনে রাখুন",
    "sos.tell.call": "ফোন করুন",
    "sos.tell.sms": "আমার লোকেশন SMS করুন",
    "sos.tell.share": "শেয়ার করুন…",
    "sos.tell.note": "প্রতিটি বোতাম আপনার ফোনের নিজের অ্যাপ বার্তা সহ খোলে। পাঠাবেন কি না, আপনি ঠিক করবেন।",
    "sos.tell.see": "বার্তাটি দেখুন",
    "sos.fir.title": "যে কোনও থানায় জানান",
    "sos.fir.text": "ঘটনা অন্য কোথাও ঘটলেও আপনি কাছের থানায় জানাতে পারেন। আইন অনুযায়ী পুলিশকে এটি নথিভুক্ত করতে হবে (\"জিরো FIR\") আর আপনাকে বিনামূল্যে একটি কপি দিতে হবে। হক আপনার লিখিত তথ্য FIR ফর্মের ক্রমে তৈরি করে, আপনি শেয়ার করলে আপনার লাইভ লোকেশন সহ, সঙ্গে নিয়ে যাওয়ার জন্য।",
    "sos.fir.name": "আপনার নাম",
    "sos.fir.phone": "আপনার ফোন",
    "sos.fir.what": "কী ঘটেছে, কয়েকটি কথায় (ঐচ্ছিক)",
    "sos.fir.woman": "আমি মহিলা এবং এটি যৌন অপরাধ ছিল (এটি একজন মহিলা অফিসারের লেখা উচিত)",
    "sos.fir.go": "FIR-এর তথ্য ডাউনলোড করুন (PDF)",
    "anyapp.title": "যে কোনও অ্যাপে কীভাবে রিপোর্ট করবেন, ধাপে ধাপে",
    "anyapp.1": "আগে প্রমাণ রাখুন: অ্যাকাউন্টের নাম বা প্রোফাইল, মেসেজ বা পোস্ট, আর অর্ডার বা বুকিংয়ের স্ক্রিনশট নিন, যাতে তারিখ ও সময় দেখা যায়। পারলে প্রোফাইলের লিঙ্ক কপি করুন।",
    "anyapp.2": "অ্যাপের ভেতরে রিপোর্ট করুন: প্রোফাইল, পোস্ট, চ্যাট, অর্ডার বা বুকিং খুলে Report, Help বা ⋯ মেনু চাপুন। না পেলে Settings-এ যান, তারপর Help বা Support-এ। টিকিট বা রেফারেন্স নম্বর রেখে দিন।",
    "anyapp.3": "অভিযোগ অফিসার খুঁজুন: ভারতে ব্যবহৃত প্রতিটি অ্যাপকে ভারতের জন্য একজন অভিযোগ অফিসারের নাম জানাতে হয়। অ্যাপের Settings, Help, Legal, Terms বা Privacy পাতায়, বা তার ওয়েবসাইটের একেবারে নিচে দেখুন। বড় সোশ্যাল মিডিয়া অ্যাপগুলি সরকারের তালিকা gac.gov.in-এও আছে।",
    "anyapp.4": "অভিযোগ অফিসারকে লিখুন: কী ঘটেছে, কখন, কোন অ্যাকাউন্ট বা অর্ডার, আর আপনার টিকিট নম্বর জানান, আর প্রমাণ প্যাক যোগ করুন। হক এই অভিযোগ কপি করার জন্য তৈরি করে দেয়।",
    "anyapp.5": "সময়সীমা জানুন: সোশ্যাল মিডিয়া ও মেসেজিং অ্যাপকে 24 ঘণ্টার মধ্যে উত্তর দিতে আর 7 দিনের মধ্যে অভিযোগের নিষ্পত্তি করতে হয়। কেনাকাটা, রাইড, ডেলিভারি ও বুকিং অ্যাপকে 48 ঘণ্টার মধ্যে উত্তর দিতে আর এক মাসের মধ্যে নিষ্পত্তি করতে হয়।",
    "anyapp.6": "অ্যাপ সাহায্য না করলে: সোশ্যাল মিডিয়ার ক্ষেত্রে 30 দিনের মধ্যে gac.gov.in-এ অভিযোগ আপিল কমিটিতে আপিল করুন। যে জিনিসের জন্য টাকা দিয়েছেন, তার জন্য জাতীয় উপভোক্তা হেল্পলাইন 1915-এ ফোন করুন বা consumerhelpline.gov.in-এ অভিযোগ করুন।",
    "anyapp.7": "অপরাধ হলে অ্যাপের জন্য অপেক্ষা করতে হবে না: অনলাইনে গালিগালাজ, হুমকি, নকল প্রোফাইল বা ছবির অপব্যবহারের রিপোর্ট cybercrime.gov.in-এ করুন (টাকার প্রতারণায় সঙ্গে সঙ্গে 1930-এ ফোন করুন), বা হক-এর তৈরি FIR তথ্য নিয়ে যে কোনও থানায় যান।",
    "anyapp.unsure": "টাকা দিয়েছিলেন কি না নিশ্চিত নন? হক সাধারণ পথ দেখায়। আপনি যে কোনও সময় উত্তর বদলাতে পারেন।",
    "sos.fir.note": "কিছুই কোথাও পাঠানো হয় না। পুলিশ রাজি না হলে এটি ডাকে পুলিশ সুপারকে (SP) পাঠান (ধারা 173(4), BNSS)।",
    "sos.more": "আরও সাহায্য",
    "sos.181": "মহিলা হেল্পলাইন 181",
    "sos.1098": "শিশু হেল্পলাইন 1098",
    "sos.108": "অ্যাম্বুলেন্স 108",
    "sos.safety": "কেউ আপনাকে অনুসরণ করলে এবং নিরাপদে পারলে, দোকানের মতো ভিড়ের, আলোকিত জায়গার দিকে যান, আর ফোনে থাকুন।",
    "sos.app.title": "পরের বারের জন্য তৈরি থাকুন: 112 India ইনস্টল করুন",
    "sos.app.text": "ভারত সরকারের বিনামূল্যের 112 India অ্যাপ আপনার লোকেশন সহ সতর্কবার্তা জরুরি কন্ট্রোল রুম আর আপনার সেভ করা নম্বরগুলিতে নিজে থেকে পাঠাতে পারে, যেমন পাওয়ার বোতাম 3 বার চাপলে। এখনই সেট করুন, যখন আপনি নিরাপদ। হক এর সঙ্গে যুক্ত নয়।",
    "sos.app.about": "112 India সম্পর্কে",
    "sos.done": "আমি এখন নিরাপদ: যা ঘটেছে তা লিখে রাখুন",
    "eb.about": "এই নমুনা মানুষদের কীভাবে বাছা হয়েছে?",
    "eb.person": "একজন নমুনা মানুষ দেখুন",
    "eb.person.sub": "এক ট্যাপে নমুনা প্রোফাইলের ফল দেখুন",
    "eb.person.choose": "নমুনা মানুষ বাছুন…",
    "eb.case": "একটি নমুনা ঘটনা দেখুন",
    "eb.case.sub": "এক ট্যাপে আসলের মতো একটি ঘটনা ভরুন",
    "eb.case.choose": "নমুনা ঘটনা বাছুন…",
    "eb.reset": "আবার শুরু করুন",
    "nav.community": "💬 কমিউনিটি",
    "tag.community": "কমিউনিটি",
    "community.title": "আপনার সঙ্গে, খোলাখুলি তৈরি",
    "community.open": "আলোচনা খুলুন →",
    "home.community.title": "কমিউনিটিতে যোগ দিন",
    "home.community.go": "আলোচনা খুলুন →",
    "lang.label": "ভাষা",
    "lang.machine": "পুরো পাতা অনুবাদ করুন (মেশিন অনুবাদ)",
    "lang.settings": "অনুবাদের সেটিংস",
    "lang.note": "পাতার লেখা আপনার বেছে নেওয়া LibreTranslate সার্ভারে পাঠানো হয়। আপনার লেখা বিবরণ, খসড়া আর ফাইল পাঠানো হয় না। সঠিক অর্থের জন্য ইংরেজি লেখাই গ্রাহ্য।",
    "lang.server": "সার্ভার",
    "lang.key": "API কী (দরকার হলে)",
    "lang.save": "সেভ করুন",
    "lang.help.btn": "অনুবাদ কীভাবে হয়",
    "lang.help.title": "হক নিজের ভাষায় পড়ুন",
    "lang.help.builtin": "হিন্দি আর বাংলা আগে থেকেই আছে। ওপরে हि বা বা চাপুন। ইন্টারনেট ছাড়াও চলে, আর কিছুই কোথাও পাঠানো হয় না।",
    "lang.help.other": "অন্য ভাষা? সবচেয়ে সহজ উপায় হল আপনার ফোন বা ব্রাউজারের নিজের Translate:",
    "lang.help.chromephone": "ফোনে Chrome: ওপরে ডান দিকে ⋮ চাপুন, তারপর Translate, আর আপনার ভাষা বাছুন।",
    "lang.help.chromepc": "কম্পিউটারে Chrome বা Edge: পাতায় রাইট-ক্লিক করে Translate বাছুন।",
    "lang.help.safari": "iPhone-এ Safari: অ্যাড্রেস বারে aA বোতাম চাপুন, তারপর Translate (আপনার iPhone-এ থাকলে)।",
    "lang.help.warn": "খেয়াল রাখুন: ব্রাউজারের Translate পাতার লেখা ব্রাউজারের সংস্থার কাছে পাঠাতে পারে। পড়ার জন্য ব্যবহার করুন, আর ব্যক্তিগত তথ্য লেখার আগে বন্ধ করে দিন।",
    "lang.help.own": "হক-এর নিজের পাতা অনুবাদ আপনার লেখা তথ্য গোপন রাখে: ⚙ অনুবাদের সেটিংস খুলুন, একটি LibreTranslate সার্ভার আর তার API কী দিন, তারপর পুরো পাতা অনুবাদ করুন চাপুন। কী libretranslate.com থেকে কেনা যায়, বা কোনও প্রযুক্তি-জানা মানুষ আপনার জন্য বিনামূল্যে LibreTranslate সার্ভার বানিয়ে দিতে পারেন।",
    "lang.help.ref": "কোনও কথা জরুরি হলে ইংরেজিতে মিলিয়ে নিন। সেটাই মূল লেখা।",
    "emergency.text": "এখনই বিপদে আছেন?",
    "notice.strong": "আইন অনুযায়ী আইনি তথ্য, আইনি পরামর্শ নয়।",
    "home.lede": "আইন অনুযায়ী বিনামূল্যে আইনি ও কমপ্লায়েন্স তথ্য। হক আপনাকে আগে থেকেই থাকা অধিকার, সাহায্য আর কর্তৃপক্ষের কাছে পৌঁছে দেয়। সবকিছু আপনার ডিভাইসেই চলে।",
    "home.report.title": "দুর্ব্যবহার বা হয়রানির অভিযোগ",
    "home.report.go": "অভিযোগ শুরু করুন →",
    "home.benefits.title": "সরকারি প্রকল্প খুঁজুন",
    "home.benefits.text": "পেনশন, বিমা, বিনামূল্যে চিকিৎসা, কৃষক সহায়তা, মাতৃত্বকালীন সুবিধা আর বৃত্তি। কয়েকটি প্রশ্নের উত্তর দিন, দেখুন কোন কেন্দ্রীয় প্রকল্পে যোগ দিতে পারেন।",
    "home.benefits.go": "প্রকল্প দেখুন →",
    "home.compliance.title": "প্রাইভেসি নোটিস যাচাই করুন",
    "home.compliance.go": "নোটিস যাচাই করুন →",
    "home.aid.title": "বিনামূল্যে আইনি সাহায্য",
    "nav.home": "হোম",
    "nav.report": "অভিযোগ",
    "nav.schemes": "প্রকল্প",
    "nav.check": "যাচাই",
    "nav.forum": "কমিউনিটি",
    "hero.eyebrow": "বিনামূল্যে · সাইন-আপ নেই · ভারতের সবার জন্য",
    "hero.title1": "আপনার অধিকার জানুন।",
    "hero.title2": "আপনার ডেটা নিজের কাছে রাখুন।",
    "hero.sub": "হক একটি বিনামূল্যের সহায়ক। কী হয়েছে বা কী দরকার বলুন, আর এটি দেখায় আইন কী বলে এবং কোথায় যেতে হবে। সিদ্ধান্ত আপনার: হক আপনার হয়ে কিছু পাঠায় না।",
    "trust.device": "আপনি যা লেখেন তা আপনার ডিভাইসের বাইরে যায় না",
    "trust.sources": "প্রতিটি নিয়ম একটি সরকারি উৎসের সঙ্গে যুক্ত",
    "paths.title": "আপনার কী দরকার?",
    "paths.when": "এটি ব্যবহার করুন যখন",
    "paths.get": "আপনি পাবেন",
    "paths.time5": "প্রায় ৫ মিনিট",
    "paths.time2": "প্রায় ২ মিনিট",
    "paths.time1": "প্রায় ১ মিনিট",
    "paths.report.when": "কেউ আপনাকে বা আপনার পরিচিত কাউকে হয়রানি করেছে, হুমকি দিয়েছে, আঘাত করেছে বা দুর্ব্যবহার করেছে: সামনাসামনি, বা Instagram, Uber, Zomato-র মতো অ্যাপে।",
    "paths.report.get": "কোন আইন প্রযোজ্য হতে পারে, আগে ও পরে কোথায় যেতে হবে, আর পাঠানোর জন্য তৈরি অভিযোগ।",
    "paths.benefits.when": "আপনি জানতে চান কোন সরকারি প্রকল্প পেতে পারেন: পেনশন, বিমা, বিনামূল্যে চিকিৎসা, মাতৃত্বকালীন সুবিধা বা বৃত্তি।",
    "paths.benefits.get": "যোগ্যতার সম্ভাবনা অনুযায়ী সাজানো প্রকল্প, দরকারি কাগজপত্র আর সরকারি লিংক।",
    "paths.compliance.when": "আপনি ওয়েবসাইট, অ্যাপ বা ব্যবসা চালান এবং জানতে চান আপনার প্রাইভেসি নোটিস DPDP আইন ও GDPR মানে কিনা।",
    "paths.compliance.get": "প্রতিটি নিয়মের ফলাফল, মিলে যাওয়া বাক্য, আর প্রতিটি ঘাটতির সমাধান।",
    "flow.title": "হক কীভাবে কাজ করে, ৩ ধাপে",
    "flow.1": "আপনি উত্তর দেন",
    "flow.1t": "কয়েকটি সহজ প্রশ্ন। যা বলতে চান না, বাদ দিন।",
    "flow.2": "হক নিয়ম যাচাই করে",
    "flow.2t": "প্রকাশিত নিয়ম, প্রতিটি সরকারি উৎসের সঙ্গে যুক্ত।",
    "flow.3": "আপনি সিদ্ধান্ত নেন",
    "flow.3t": "আপনি পথ আর কারণ দেখেন। পাঠানো বা আবেদন আপনিই করেন।",
    "home.community.tag": "সবার জন্য",
    "how.title": "দেখুন Haq কীভাবে কাজ করে",
    "how.lead": "একটি উদাহরণ বেছে নিন এবং ধাপে ধাপে দেখুন। এটি আপনার ব্রাউজারে Haq-এর আসল নিয়ম চালায়।",
    "tag.benefits": "সুবিধা · ভারত",
    "tag.report": "অভিযোগ · ভারত",
    "benefits.lede": "কয়েকটি প্রশ্নের উত্তর দিন, দেখুন কোন কেন্দ্রীয় সরকারি প্রকল্পে যোগ দিতে পারেন। আপনার উত্তর এই ডিভাইসেই থাকে।",
    "benefits.about": "আপনার সম্পর্কে",
    "benefits.skip": "যে প্রশ্নের উত্তর দিতে চান না, বাদ দিন। হক বলে দেবে কী যাচাই করতে হবে।",
    "benefits.go": "প্রকল্প দেখান",
    "benefits.results": "আপনার জন্য প্রকল্প",
    "benefits.notice": "প্রকল্পের নিয়ম বদলায়। আবেদনের আগে সবসময় সরকারি পাতায় মিলিয়ে নিন, আর বিনামূল্যের প্রকল্পে নাম লেখাতে কোনো এজেন্টকে টাকা দেবেন না।",
    "report.s1": "কী হয়েছিল?",
    "report.where": "কোথায় হয়েছিল?",
    "report.service": "কোন পরিষেবা?",
    "report.s2": "কয়েকটি ছোট প্রশ্ন",
    "report.s3": "খসড়ার জন্য বিবরণ",
    "report.s4": "আপনার প্রমাণ যোগ করুন",
    "report.go": "আমার পথ দেখান",
    "report.route": "আপনার পথ"
  }
};

const LANGS = [["en", "English"], ["hi", "हिन्दी"], ["bn", "বাংলা"]];
const DEFAULT_SERVER = "https://libretranslate.com";

// Light, optional per-browser memory; the app works the same without it.
const store = {
  get(k, d) { try { return localStorage.getItem(`haq.${k}`) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`haq.${k}`, v); } catch { /* private mode */ } },
};

const safeServer = () => { const s = store.get("lt.server", DEFAULT_SERVER); return /^https?:\/\/[^\s]+$/i.test(s) ? s : DEFAULT_SERVER; };

const english = new WeakMap(); // original English of each translated node

// The current language, and a lookup for text that scripts draw (keyed by the
// English). Pages listen for "haq:lang" to redraw that text.
export const currentLang = () => store.get("lang", "en");
// Only a dictionary's own text counts, so words like "toString" or "__proto__"
// that someone types are never swapped for something built into JavaScript.
const own = (o, k) => (o && typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k) && typeof o[k] === "string" ? o[k] : undefined);
export const t = (en, extra) => (currentLang() !== "en" && (own(extra?.[currentLang()], en) || own(TEXT[currentLang()], en))) || en;

// Offline translation of text that scripts and rule packs draw: any text on the
// page that matches the dictionary (keyed by the English) is swapped, also when
// it appears later, and English comes back when English is chosen. Text people
// type is never touched.
const pageOriginal = new Map(); // text node or element -> English
const NO = "script,style,textarea,pre,code,input,#pack-print,.notranslate,[data-i18n]";
const PACKLINE = /^Rule pack: (.*), (v[\d.]+), (community draft|verified)\. Written from official sources; not yet reviewed by a lawyer \(last checked ([\d-]+)\)\.$/;
const PACKLINE_T = { hi: "नियम पैक: $1, $2, $3। आधिकारिक स्रोतों से लिखा गया; अभी किसी वकील ने नहीं जाँचा (आख़िरी जाँच $4)।", bn: "নিয়ম প্যাক: $1, $2, $3। সরকারি উৎস থেকে লেখা; এখনও কোনও উকিল যাচাই করেননি (শেষ যাচাই $4)।" };
// Route titles that carry any app's name, so apps outside the full list read well too.
const NAMED = [
  [/^Report it on (.+)$/, { hi: "$1 पर रिपोर्ट करें", bn: "$1-এ রিপোর্ট করুন" }],
  [/^Escalate to (.+)'s grievance officer$/, { hi: "$1 के शिकायत अधिकारी तक ले जाएँ", bn: "$1-এর অভিযোগ অফিসারের কাছে নিয়ে যান" }],
];
const GRIEV = /^Grievance officer: (.*) · rule pack (v[\d.]+), Written from official sources; not yet reviewed by a lawyer \(last checked ([\d-]+)\)$/;
const GRIEV_T = { hi: "शिकायत अधिकारी: $1 · नियम पैक $2, आधिकारिक स्रोतों से लिखा गया; अभी किसी वकील ने नहीं जाँचा (आख़िरी जाँच $3)", bn: "অভিযোগ অফিসার: $1 · নিয়ম প্যাক $2, সরকারি উৎস থেকে লেখা; এখনও কোনও উকিল যাচাই করেননি (শেষ যাচাই $3)" };
function lookup(en, lang) {
  const dict = TEXT[lang] || {};
  const d = new Proxy(dict, { get: (o, k) => own(o, k) });
  if (d[en]) return d[en];
  const pre = en.match(/^([:·,.]\s*)(.+)$/);
  if (pre && d[pre[2]]) return pre[1] + d[pre[2]];
  if (en.endsWith(":") && d[en.slice(0, -1)]) return d[en.slice(0, -1)] + ":";
  for (const [re, tr] of NAMED) { const m = en.match(re); if (m && tr[lang]) return tr[lang].replace("$1", m[1]); }
  const pl = en.match(PACKLINE);
  if (pl && PACKLINE_T[lang]) return PACKLINE_T[lang].replace("$1", d[pl[1]] || pl[1]).replace("$2", pl[2]).replace("$3", d[pl[3]] || pl[3]).replace("$4", pl[4]);
  const g = en.match(GRIEV);
  if (g && GRIEV_T[lang]) return en.replace(GRIEV, GRIEV_T[lang].replace("$1", d[g[1]] || g[1]));
  for (const sep of [" · ", ", "]) {
    if (!en.includes(sep)) continue;
    const parts = en.split(sep).map((p) => d[p.trim()] || d[p.trim().replace(/:$/, "")] && d[p.trim().replace(/:$/, "")] + ":");
    if (parts.every(Boolean)) return parts.join(sep);
  }
  return null;
}
function translateNode(n, lang) {
  const en = pageOriginal.has(n) ? pageOriginal.get(n) : n.nodeValue;
  const key = en.trim();
  if (!key || !/[A-Za-z]/.test(key)) return;
  const out = lang === "en" ? null : lookup(key, lang);
  if (out) { pageOriginal.set(n, en); n.nodeValue = en.replace(key, out); }
  else if (pageOriginal.has(n)) { n.nodeValue = en; if (lang === "en") pageOriginal.delete(n); }
}
let translating = false;
function translatePage(root, lang) {
  if (!root || typeof document === "undefined") return;
  translating = true;
  const els = root.nodeType === 1 ? [root, ...root.querySelectorAll("*")] : [];
  for (const el of els) {
    if (el.closest(NO) && !el.matches("input,textarea")) continue;
    if (el.matches("input[placeholder],textarea[placeholder]")) {
      // A placeholder the page changed since we translated it is new English.
      const en = el.placeholder !== el.dataset.trPlaceholder ? el.placeholder : el.dataset.enPlaceholder || el.placeholder;
      const t = lang === "en" ? null : lookup(en.trim(), lang);
      const want = t || en;
      el.dataset.enPlaceholder = en;
      el.dataset.trPlaceholder = want;
      if (el.placeholder !== want) el.placeholder = want;
    }
    for (const n of el.childNodes) if (n.nodeType === 3) translateNode(n, lang);
  }
  if (root.nodeType === 3 && !root.parentElement?.closest(NO)) translateNode(root, lang);
  translating = false;
}
let watching = false;
function watchPage() {
  if (watching || typeof MutationObserver === "undefined") return;
  watching = true;
  new MutationObserver((list) => {
    const lang = store.get("lang", "en");
    if (translating || lang === "en") return;
    for (const m of list) {
      if (m.type === "attributes") { if (m.target.placeholder !== m.target.dataset.trPlaceholder) translatePage(m.target, lang); continue; }
      for (const n of m.addedNodes) translatePage(n, lang);
    }
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["placeholder"] });
}

function applyBuiltIn(lang) {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    if (!english.has(el)) english.set(el, el.textContent);
    const t = lang !== "en" && own(STRINGS[lang], el.dataset.i18n);
    el.textContent = t || english.get(el);
  });
  translatePage(document.body, lang);
  watchPage();
}

// ----- Machine translation -----
const SKIP = new Set(["SCRIPT", "STYLE", "PRE", "CODE", "TEXTAREA", "INPUT", "SELECT", "OPTION"]);

// What the person typed or picked (names, places, phone numbers, file names).
// Page text that contains any of it is never sent to a translation server.
function typedValues() {
  const vals = [];
  for (const el of document.querySelectorAll("input, textarea")) {
    if (["checkbox", "radio", "button", "submit", "hidden", "range", "color"].includes(el.type)) continue;
    if (el.type === "file") { for (const f of el.files || []) vals.push(f.name); continue; }
    const v = (el.value || "").trim();
    if (v.length >= 3) vals.push(v);
  }
  return vals.flatMap((v) => [v, ...v.split(/[\n,]+/).map((x) => x.trim()).filter((x) => x.length >= 4)]);
}
function textNodes(root) {
  const nodes = [];
  const typed = typedValues();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      if (!/\p{L}/u.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
      if (typed.some((v) => n.nodeValue.includes(v))) return NodeFilter.FILTER_REJECT;
      for (let el = n.parentElement; el && el !== root.parentElement; el = el.parentElement) {
        if (SKIP.has(el.tagName) || el.closest("[data-i18n],.notranslate,#langbar,#pack-print")) return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  while (walker.nextNode()) nodes.push(walker.currentNode);
  return nodes;
}

const machineOriginal = new Map(); // text node -> English

function restoreMachine() {
  for (const [node, text] of machineOriginal) node.nodeValue = text;
  machineOriginal.clear();
}

export async function machineTranslate(lang, { server = safeServer(), key = store.get("lt.key", ""), fetchImpl = fetch } = {}) {
  restoreMachine();
  if (lang === "en") return 0;
  const nodes = textNodes(document.body);
  let done = 0;
  for (let i = 0; i < nodes.length; i += 40) {
    const batch = nodes.slice(i, i + 40);
    const q = batch.map((n) => n.nodeValue.trim());
    const res = await fetchImpl(`${server.replace(/\/$/, "")}/translate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q, source: "en", target: lang, format: "text", ...(key ? { api_key: key } : {}) }),
    });
    if (!res.ok) throw new Error(`The translation server answered ${res.status}. Check the server address and API key in translation settings.`);
    const out = (await res.json()).translatedText;
    batch.forEach((n, j) => {
      if (!out?.[j]) return;
      machineOriginal.set(n, n.nodeValue);
      const lead = n.nodeValue.match(/^\s*/)[0], trail = n.nodeValue.match(/\s*$/)[0];
      n.nodeValue = lead + out[j] + trail;
      done++;
    });
  }
  return done;
}

// ----- Language bar -----
function langBar() {
  const bar = document.getElementById("langbar");
  if (!bar) return;
  const lang = store.get("lang", "en");
  bar.innerHTML = `
    <label class="lang sr"><span data-i18n="lang.label">Language</span>
      <select id="lang-select" tabindex="-1">${LANGS.map(([id, name]) => `<option value="${id}"${id === lang ? " selected" : ""}>${name}</option>`).join("")}</select></label>
    <div class="lang-seg notranslate" role="radiogroup" aria-label="Language">${LANGS.map(([id, name]) => `<button type="button" role="radio" data-lang="${id}" aria-checked="${id === lang}" lang="${id}" title="${name}">${{ en: "EN", hi: "हि", bn: "বা" }[id] || name}</button>`).join("")}<span class="lang-glider" aria-hidden="true"></span></div>
    <details class="mt-help"><summary aria-label="How translation works" title="How translation works"><span aria-hidden="true">i</span></summary><div class="mt-pop">
      <h3 data-i18n="lang.help.title">Read Haq in your language</h3>
      <p data-i18n="lang.help.builtin">Hindi and Bengali are built in. Tap हि or বা at the top. It works even without internet, and nothing is sent anywhere.</p>
      <p data-i18n="lang.help.other">Another language? The easiest way is your phone's or browser's own Translate:</p>
      <ul><li data-i18n="lang.help.chromephone">Chrome on a phone: tap ⋮ at the top right, then Translate, and pick your language.</li><li data-i18n="lang.help.chromepc">Chrome or Edge on a computer: right-click the page and choose Translate.</li><li data-i18n="lang.help.safari">Safari on iPhone: tap the aA button in the address bar, then Translate (if your iPhone offers it).</li></ul>
      <p class="mt-tip" data-i18n="lang.help.warn">Tip: your browser's Translate may send the page's text to the company behind the browser. Use it to read, and turn it off before you type personal details.</p>
      <p data-i18n="lang.help.own">Haq's own page translation keeps what you type private: open ⚙ Translation settings, add a LibreTranslate server and its API key, then tap Translate the whole page. A key can be bought from libretranslate.com, or someone technical can set up a free LibreTranslate server for you.</p>
      <p class="muted" data-i18n="lang.help.ref">If something matters, check the English. It is the reference.</p>
    </div></details>
    <details class="mt-settings"><summary data-i18n="lang.settings">Translation settings</summary><div class="mt-pop">
      <button type="button" class="btn ghost small" id="mt-go" data-i18n="lang.machine"${lang === "en" ? " hidden" : ""}>Translate the whole page (machine translation)</button>
      <p class="muted" data-i18n="lang.note">The page's text is sent to the LibreTranslate server you choose. Your typed details, drafts and files are not sent. The English text is the reference.</p>
      <label><span data-i18n="lang.server">Server</span><input id="mt-server" type="url"></label>
      <label><span data-i18n="lang.key">API key (if needed)</span><input id="mt-key" type="password" autocomplete="off" value=""></label>
      <button type="button" class="btn ghost small" id="mt-save" data-i18n="lang.save">Save</button>
      <p id="mt-msg" class="muted" aria-live="polite"></p>
    </div></details>`;
  const pops = [...bar.querySelectorAll("details")];
  pops.forEach((d) => d.addEventListener("toggle", () => { if (d.open) pops.forEach((o) => { if (o !== d) o.open = false; }); }));
  document.getElementById("mt-key").value = store.get("lt.key", "");
  document.getElementById("mt-server").value = store.get("lt.server", DEFAULT_SERVER);
  const select = document.getElementById("lang-select");
  const seg = bar.querySelector(".lang-seg");
  const markSeg = () => seg.querySelectorAll("[data-lang]").forEach((b, i) => {
    const on = b.dataset.lang === select.value;
    b.setAttribute("aria-checked", String(on));
    b.tabIndex = on ? 0 : -1;
    if (on) seg.style.setProperty("--i", i);
  });
  seg.addEventListener("click", (e) => {
    const b = e.target.closest("[data-lang]");
    if (!b || b.dataset.lang === select.value) return;
    select.value = b.dataset.lang;
    select.dispatchEvent(new Event("change"));
  });
  seg.addEventListener("keydown", (e) => {
    const btns = [...seg.querySelectorAll("[data-lang]")];
    const i = btns.findIndex((b) => b.dataset.lang === select.value);
    const n = e.key === "ArrowRight" ? (i + 1) % btns.length : e.key === "ArrowLeft" ? (i - 1 + btns.length) % btns.length : -1;
    if (n < 0) return;
    e.preventDefault();
    btns[n].focus();
    btns[n].click();
  });
  markSeg();
  select.addEventListener("change", () => {
    store.set("lang", select.value);
    restoreMachine();
    applyBuiltIn(select.value);
    document.getElementById("mt-go").hidden = select.value === "en";
    markSeg();
    document.dispatchEvent(new CustomEvent("haq:lang", { detail: select.value }));
  });
  document.getElementById("mt-save").addEventListener("click", () => {
    const server = document.getElementById("mt-server").value.trim() || DEFAULT_SERVER;
    if (!/^https?:\/\/[^\s]+$/i.test(server)) { document.getElementById("mt-msg").textContent = "Enter a server address starting with https://"; return; }
    store.set("lt.server", server);
    store.set("lt.key", document.getElementById("mt-key").value.trim());
    document.getElementById("mt-msg").textContent = "Saved on this device.";
  });
  document.getElementById("mt-go").addEventListener("click", async () => {
    const msg = document.getElementById("mt-msg");
    try {
      const n = await machineTranslate(select.value);
      msg.textContent = `${n} text blocks translated by machine. Check important details against the English.`;
    } catch (e) {
      msg.textContent = `${e.message} (A public server may need an API key, or you can run your own LibreTranslate.)`;
      bar.querySelector(".mt-settings").open = true;
    }
  });
  applyBuiltIn(lang);
}

if (typeof document !== "undefined") langBar();

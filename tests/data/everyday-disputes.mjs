// Everyday disputes that are not fraud, abuse or an emergency. They used to open "Money lost in an online fraud: call 1930".
// first: what the top result must be once the bigger model has loaded. Never copy these into training/search/.
const C = "tel:1915", W = "samadhan.labour.gov.in", L = "tel:15100";
const say = { en: [["landlord not returning my deposit", L], ["landlord refuses to pay back the deposit money", L], ["my bank account is frozen", L], ["bank froze my savings account", L], ["friend is not returning my money", L], ["unpaid salary", W], ["company has not paid me since october", W], ["boss is not giving my salary", W], ["terminated from job without reason", W], ["employer not depositing my pf", W], ["consumer complaint", C], ["shop is refusing a refund", C], ["received a damaged phone and no refund", C], ["washing machine stopped working in warranty", C], ["my flight was cancelled and no refund", C], ["property dispute with my uncle", L], ["how to get a divorce", L], ["cheque got bounced", L], ["insurance company rejected my claim", L]],
  hinglish: [["makan malik deposit wapas nahi kar raha", L], ["kiraye ka deposit nahi de raha owner", L], ["bank account freeze ho gaya", L], ["company salary nahi de rahi", W], ["teen mahine ki salary baki hai", W], ["bina wajah naukri se nikal diya", W], ["dukandar paise wapas nahi kar raha", C], ["fridge kharab nikla company sunti nahi", C], ["chacha se zameen ka vivad", L]],
  hi: [["मकान मालिक डिपॉज़िट नहीं दे रहा", L], ["मेरा बैंक खाता फ़्रीज़ हो गया", L], ["कंपनी सैलरी नहीं दे रही", W], ["तीन महीने का वेतन बाक़ी है", W], ["दुकानदार रिफ़ंड नहीं दे रहा", C], ["उपभोक्ता शिकायत करनी है", C]],
  bn: [["বাড়িওয়ালা জামানত ফেরত দিচ্ছে না", L], ["আমার ব্যাংক অ্যাকাউন্ট ফ্রিজ হয়ে গেছে", L], ["কোম্পানি বেতন দিচ্ছে না", W], ["তিন মাসের বেতন বাকি", W], ["দোকান রিফান্ড দিচ্ছে না", C], ["ভোক্তা অভিযোগ করতে চাই", C]],
  mr: [["घरमालक अनामत परत देत नाही", L], ["माझे बँक खाते गोठवले", L], ["कंपनी पगार देत नाही", W], ["दुकानदार पैसे परत देत नाही", C]],
  ta: [["வீட்டு உரிமையாளர் டெபாசிட் தரவில்லை", L], ["என் வங்கி கணக்கு முடக்கப்பட்டது", L], ["நிறுவனம் சம்பளம் தரவில்லை", W], ["கடை பணத்தை திருப்பித் தரவில்லை", C]],
  te: [["ఇంటి యజమాని డిపాజిట్ ఇవ్వడం లేదు", L], ["నా బ్యాంకు ఖాతా ఫ్రీజ్ అయింది", L], ["కంపెనీ జీతం ఇవ్వడం లేదు", W], ["షాపు రీఫండ్ ఇవ్వడం లేదు", C]],
  kn: [["ಮನೆ ಮಾಲೀಕ ಠೇವಣಿ ಕೊಡುತ್ತಿಲ್ಲ", L], ["ನನ್ನ ಬ್ಯಾಂಕ್ ಖಾತೆ ಫ್ರೀಜ್ ಆಗಿದೆ", L], ["ಕಂಪನಿ ಸಂಬಳ ಕೊಡುತ್ತಿಲ್ಲ", W], ["ಅಂಗಡಿ ರೀಫಂಡ್ ಕೊಡುತ್ತಿಲ್ಲ", C]],
  ml: [["വീട്ടുടമ ഡെപ്പോസിറ്റ് തരുന്നില്ല", L], ["എന്റെ ബാങ്ക് അക്കൗണ്ട് മരവിച്ചു", L], ["കമ്പനി ശമ്പളം തരുന്നില്ല", W], ["കട റീഫണ്ട് തരുന്നില്ല", C]],
  ur: [["مکان مالک ڈپازٹ نہیں دے رہا", L], ["میرا بینک اکاؤنٹ منجمد ہو گیا", L], ["کمپنی تنخواہ نہیں دے رہی", W], ["دکاندار ریفنڈ نہیں دے رہا", C]],
  es: [["mi casero no me devuelve la fianza", L], ["mi cuenta bancaria está congelada", L], ["la empresa no me paga el sueldo", W], ["la tienda no me da el reembolso", C]],
  fr: [["mon propriétaire ne rend pas la caution", L], ["mon compte bancaire est gelé", L], ["mon entreprise ne me paie pas", W], ["le magasin refuse de me rembourser", C]],
  de: [["mein Vermieter gibt die Kaution nicht zurück", L], ["mein Bankkonto ist eingefroren", L], ["meine Firma zahlt mein Gehalt nicht", W], ["der Laden erstattet mir kein Geld", C]] };
// The same words, but someone is hurt, threatened or cheated: safety, Report and 1930 keep their place.
const NOT = { en: [["landlord is threatening to beat me", "H"], ["my boss touched me and stopped my salary", "H"], ["owner locked me in the room and took my passport", "D"], ["husband hits me for asking divorce", "D"], ["neighbour is stalking me", "D"], ["loan recovery agent is abusing me", "H"], ["paid rent deposit to a fake owner on olx", "M"], ["my account was emptied by a hacker", "M"]],
  hinglish: [["makan malik maarne ki dhamki de raha hai", "H"], ["boss ne mujhe galat tarike se chhua", "H"], ["account se saare paise kat gaye", "M"]],
  hi: [["मकान मालिक मुझे मारने की धमकी दे रहा है", "H"], ["खाते से सारे पैसे कट गए", "M"]], bn: [["বাড়িওয়ালা আমাকে মারার হুমকি দিচ্ছে", "H"], ["ডাক্তার দেখানোর লিংকে ক্লিক করার পর টাকা চলে গেছে", "M"]],
  es: [["mi casero me amenaza con golpearme", "H"]], fr: [["mon propriétaire me menace de me frapper", "H"]], de: [["mein Vermieter droht mir mit Schlägen", "H"]] };
const lang = (l) => (l === "hinglish" ? "en" : l);
export const PASSE = { E: ["rights"], X: ["other", "none", "scam", "harass"] };
export const SETS = [...Object.entries(say).map(([l, p]) => ({ set: `${l} disputes`, lang: lang(l), items: p.map(([q, first]) => ({ q, i: "E", first })) })), ...Object.entries(NOT).map(([l, p]) => ({ set: `${l} not a dispute`, lang: lang(l), items: p.map(([q, i]) => ({ q, i })) })),
  // Abroad: India's helplines never show.
  ...["en", "es", "fr", "de"].map((l) => ({ set: `${l} disputes abroad`, lang: l, tz: "Europe/Berlin", items: say[l].slice(0, 6).map(([q]) => ({ q, i: "X" })) }))];

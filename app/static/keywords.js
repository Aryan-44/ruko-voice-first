// Keyword lists for Ruko's deterministic scam-signal detector.
// Each signal has native-script words (hi/te/ta) and Latin words (English plus
// Hinglish / Tenglish / Tanglish spellings), because people speak and type mixed language.
// Matching is done against ALL lists whatever language is selected (code-mixing is normal).
// NOTE: Telugu and Tamil lists are first drafts and need native-speaker review.

export const KEYWORDS = {
  // Claims to be an authority: police, CBI, customs, court, bank, TRAI
  authority: {
    latin: ['police', 'pulis', 'cbi', 'customs', 'custom officer', 'court', 'judge', 'cyber crime', 'cybercrime',
      'narcotics', 'rbi', 'trai', 'bank officer', 'bank manager', 'bank se', 'bank nundi', 'bank lo nundi',
      'enforcement directorate', 'income tax', 'officer', 'inspector', 'sim block', 'sim will be blocked'],
    hi: ['पुलिस', 'सीबीआई', 'कस्टम', 'कोर्ट', 'अदालत', 'जज', 'साइबर क्राइम', 'नारकोटिक्स', 'आरबीआई', 'ट्राई',
      'बैंक', 'अफसर', 'अधिकारी', 'इंस्पेक्टर', 'इनकम टैक्स'],
    te: ['పోలీస్', 'పోలీసు', 'సీబీఐ', 'కస్టమ్స్', 'కోర్టు', 'జడ్జి', 'సైబర్ క్రైమ్', 'ఆర్బీఐ', 'ట్రాయ్',
      'బ్యాంక్', 'బ్యాంకు', 'అధికారి', 'ఇన్స్పెక్టర్'],
    ta: ['போலீஸ்', 'காவல்', 'சிபிஐ', 'சுங்கத்துறை', 'சுங்க', 'நீதிமன்ற', 'நீதிபதி', 'சைபர் கிரைம்', 'ஆர்பிஐ',
      'டிராய்', 'வங்கி', 'பேங்க்', 'அதிகாரி', 'இன்ஸ்பெக்டர்'],
  },
  // Threat: arrest, warrant, parcel, drugs, legal case
  threat: {
    latin: ['arrest', 'arrested', 'girftar', 'giraftar', 'warrant', 'parcel', 'courier', 'drugs', 'drug', 'narcotic',
      'digital arrest', 'fir', 'legal action', 'case file', 'case registered', 'jail', 'seized', 'money laundering',
      'kesu', 'kaidhu', 'kaithu', 'vazhakku'],
    hi: ['गिरफ्तार', 'गिरफ़्तार', 'वारंट', 'पार्सल', 'कूरियर', 'ड्रग', 'नशीले', 'मुकदमा', 'केस दर्ज', 'जेल',
      'एफआईआर', 'मनी लॉन्ड्रिंग'],
    te: ['అరెస్ట్', 'అరెస్టు', 'వారెంట్', 'పార్సిల్', 'కొరియర్', 'డ్రగ్స్', 'డ్రగ్', 'కేసు', 'జైలు', 'ఎఫ్ఐఆర్'],
    ta: ['கைது', 'வாரண்ட்', 'பார்சல்', 'கூரியர்', 'போதைப்பொருள்', 'போதை', 'வழக்கு', 'சிறை', 'எஃப்ஐஆர்'],
  },
  // Demand to send / pay / transfer money
  money: {
    latin: ['send money', 'send me money', 'send the money', 'transfer money', 'money transfer', 'transfer', 'pay now',
      'pay', 'payment', 'deposit', 'rupees', 'upi', 'gpay', 'google pay', 'phonepe', 'paytm', 'paise', 'paisa',
      'bhejo', 'bhej do', 'bhejna', 'dabbulu', 'dabbu', 'pampandi', 'pampu', 'panam', 'anuppu', 'anuppunga',
      'penalty', 'fee'],
    hi: ['पैसे', 'पैसा', 'रुपये', 'रुपए', 'भेजो', 'भेज दो', 'भेजना', 'ट्रांसफर', 'जमा करो', 'जुर्माना', 'फीस',
      'भुगतान'],
    te: ['డబ్బు', 'డబ్బులు', 'పంపు', 'పంపండి', 'పంపించు', 'ట్రాన్స్‌ఫర్', 'ట్రాన్స్ఫర్', 'రూపాయలు', 'జరిమానా', 'ఫీజు', 'చెల్లించ'],
    ta: ['பணம்', 'ரூபாய்', 'அனுப்பு', 'அனுப்ப', 'டிரான்ஸ்பர்', 'செலுத்து', 'அபராதம்', 'கட்டணம்'],
  },
  // Sub-signal of money: transfer to a "safe", "verification" or unknown account (immediate STOP)
  unknownAcct: {
    latin: ['safe account', 'secure account', 'rbi account', 'verification account', 'government account',
      'unknown account'],
    hi: ['सेफ अकाउंट', 'सुरक्षित खाते', 'सुरक्षित अकाउंट', 'वेरिफिकेशन अकाउंट', 'सरकारी खाते', 'अनजान खाते'],
    te: ['సేఫ్ అకౌంట్', 'సురక్షిత ఖాతా', 'వెరిఫికేషన్ అకౌంట్', 'ప్రభుత్వ ఖాతా', 'తెలియని ఖాతా'],
    ta: ['பாதுகாப்பு கணக்கு', 'சேஃப் அக்கவுண்ட்', 'சரிபார்ப்பு கணக்கு', 'அரசு கணக்கு', 'தெரியாத கணக்கு'],
  },
  // Asks for OTP, PIN, CVV, Aadhaar, card or password (immediate STOP)
  otp: {
    latin: ['otp', 'pin', 'cvv', 'aadhaar', 'aadhar', 'adhar', 'card number', 'card details', 'password',
      'verification code', 'one time password', 'security code', 'atm pin', 'upi pin', 'kyc'],
    hi: ['ओटीपी', 'ओ टी पी', 'पिन', 'सीवीवी', 'आधार', 'कार्ड नंबर', 'कार्ड की जानकारी', 'पासवर्ड', 'केवाईसी'],
    te: ['ఓటీపీ', 'ఓ టి పి', 'పిన్', 'సీవీవీ', 'ఆధార్', 'కార్డ్ నంబర్', 'కార్డ్ వివరాలు', 'పాస్‌వర్డ్', 'పాస్వర్డ్', 'కేవైసీ'],
    ta: ['ஓடிபி', 'ஓ டி பி', 'பின்', 'சிவிவி', 'ஆதார்', 'கார்டு எண்', 'கார்டு விவரங்கள்', 'கடவுச்சொல்', 'கேஒய்சி'],
  },
  // Asks to install a remote-control app / APK / share screen (immediate STOP)
  remote: {
    latin: ['anydesk', 'any desk', 'teamviewer', 'team viewer', 'quicksupport', 'quick support', 'rustdesk', 'apk',
      'install app', 'install the app', 'download app', 'download the app', 'screen share', 'share screen',
      'share your screen', 'remote access', 'remote app'],
    hi: ['एनीडेस्क', 'एनी डेस्क', 'टीमव्यूअर', 'टीम व्यूअर', 'क्विकसपोर्ट', 'एपीके', 'ऐप इंस्टॉल', 'एप इंस्टॉल',
      'ऐप डाउनलोड', 'स्क्रीन शेयर', 'स्क्रीन दिखा'],
    te: ['ఎనీడెస్క్', 'ఎనీ డెస్క్', 'టీమ్ వ్యూయర్', 'టీమ్‌వ్యూయర్', 'ఏపీకే', 'యాప్ ఇన్‌స్టాల్', 'యాప్ ఇన్స్టాల్', 'యాప్ డౌన్‌లోడ్', 'యాప్ డౌన్లోడ్', 'స్క్రీన్ షేర్'],
    ta: ['எனிடெஸ்க்', 'எனி டெஸ்க்', 'டீம்வியூவர்', 'டீம் வியூவர்', 'ஏபிகே', 'ஆப் நிறுவ', 'ஆப் டவுன்லோட்', 'ஸ்கிரீன் ஷேர்', 'திரையைப் பகிர'],
  },
  // Stay on a video call / do not hang up
  video: {
    latin: ['video call', 'skype', 'whatsapp video', 'stay on the line', 'stay on line', 'stay on call',
      'do not hang up', "don't hang up", 'dont hang up', 'do not disconnect', "don't disconnect", 'camera on',
      'phone mat kaatna', 'call mat kaatna', 'call cut cheyoddu', 'call kattu cheyyaddu', 'call cut pannaadhe'],
    hi: ['वीडियो कॉल', 'स्काइप', 'लाइन पर', 'फोन मत काट', 'फ़ोन मत काट', 'कॉल मत काट', 'कैमरा चालू', 'कैमरा ऑन'],
    te: ['వీడియో కాల్', 'స్కైప్', 'లైన్‌లో', 'లైన్లో', 'కాల్ కట్ చేయొద్దు', 'ఫోన్ కట్ చేయొద్దు', 'కెమెరా ఆన్'],
    ta: ['வீடியோ கால்', 'ஸ்கைப்', 'லைனில்', 'அழைப்பைத் துண்டிக்க', 'கால் கட் பண்ண', 'கேமரா ஆன்'],
  },
  // Do not tell anyone / keep it secret
  secret: {
    latin: ['tell no one', 'tell nobody', 'do not tell', "don't tell", 'dont tell', 'keep it secret', 'keep secret',
      'secret', 'confidential', 'do not inform', 'no one should know', 'kisi ko mat batana', 'kisi ko mat bolna',
      'kisi ko nahi batana', 'evariki cheppoddu', 'evarikee cheppakandi', 'evariki cheppaku',
      'yaridamum sollaadhe', 'yaridamum solla vendaam'],
    hi: ['किसी को मत बताना', 'किसी को मत बोलना', 'किसी को न बताना', 'किसी को नहीं बताना', 'गोपनीय', 'राज़ रखो', 'राज रखो', 'सीक्रेट'],
    te: ['ఎవరికీ చెప్పొద్దు', 'ఎవరికీ చెప్పకండి', 'ఎవరికీ చెప్పకూడదు', 'ఎవరికి చెప్పకు', 'గోప్యం', 'రహస్యం', 'సీక్రెట్'],
    ta: ['யாரிடமும் சொல்லாதீர்கள்', 'யாரிடமும் சொல்லாதே', 'யாரிடமும் சொல்ல வேண்டாம்', 'யாருக்கும் சொல்ல', 'ரகசியம்', 'சீக்ரெட்'],
  },
  // Pressure to act immediately
  urgency: {
    latin: ['right now', 'immediately', 'urgent', 'urgently', 'hurry', 'quickly', 'within one hour', 'within 1 hour',
      'within 30 minutes', 'last chance', 'today only', 'abhi', 'turant', 'jaldi', 'foran', 'ventane',
      'ippude', 'ippudu', 'twaraga', 'udane', 'ippove', 'seekiram'],
    hi: ['अभी', 'तुरंत', 'फौरन', 'जल्दी', 'अभी के अभी', 'एक घंटे में', 'आखिरी मौका'],
    te: ['ఇప్పుడే', 'ఇప్పుడు', 'వెంటనే', 'త్వరగా', 'అర్జెంట్', 'ఒక గంటలో', 'చివరి అవకాశం'],
    ta: ['இப்போதே', 'இப்பொழுதே', 'உடனே', 'உடனடியாக', 'சீக்கிரம்', 'அவசரம்', 'ஒரு மணி நேரத்தில்', 'கடைசி வாய்ப்பு'],
  },
  // Prize, lottery, refund, guaranteed returns
  prize: {
    latin: ['prize', 'lottery', 'lucky draw', 'you have won', 'you won', 'refund', 'cashback', 'cash back', 'returns',
      'guaranteed return', 'investment', 'profit', 'double your money', 'kbc', 'bonus', 'reward',
      'inaam', 'inam', 'bahumati', 'labham', 'laabam', 'parisu'],
    hi: ['इनाम', 'पुरस्कार', 'लॉटरी', 'लकी ड्रॉ', 'जीत', 'रिफंड', 'कैशबैक', 'मुनाफा', 'मुनाफ़ा', 'निवेश', 'रिटर्न', 'केबीसी', 'बोनस'],
    te: ['బహుమతి', 'లాటరీ', 'లక్కీ డ్రా', 'గెలిచారు', 'రీఫండ్', 'క్యాష్‌బ్యాక్', 'లాభం', 'పెట్టుబడి', 'రిటర్న్', 'బోనస్'],
    ta: ['பரிசு', 'லாட்டரி', 'அதிர்ஷ்ட குலுக்கல்', 'வென்றீர்கள்', 'ரீஃபண்ட்', 'கேஷ்பேக்', 'லாபம்', 'முதலீடு', 'ரிட்டர்ன்', 'போனஸ்'],
  },
};

// Spoken yes / no words for the read-back confirmation (all four languages).
export const YES_WORDS = {
  latin: ['yes', 'yeah', 'yep', 'correct', 'right', 'sahi', 'theek', 'thik', 'haan', 'han', 'ha', 'avunu', 'avnu', 'aama', 'aam', 'ok'],
  native: ['हाँ', 'हां', 'सही', 'ठीक', 'अवును', 'అవును', 'ఔను', 'ஆம்', 'ஆமா', 'ஆமாம்'],
};
export const NO_WORDS = {
  latin: ['no', 'nope', 'wrong', 'galat', 'nahi', 'nahin', 'na', 'kaadu', 'kadu', 'illai', 'illa'],
  native: ['नहीं', 'नही', 'ग़लत', 'गलत', 'కాదు', 'లేదు', 'இல்லை', 'இல்ல', 'தவறு'],
};

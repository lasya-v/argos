import React, { createContext, useContext, useState } from 'react';

export type LangCode = 'en' | 'kn' | 'hi';

export interface GuideItem {
  id: string;
  title: string;
  steps: string[];
}

export const LOCALIZED_GUIDELINES: Record<LangCode, GuideItem[]> = {
  en: [
    {
      id: 'flood',
      title: 'Flood Preparedness',
      steps: [
        'Move immediately to higher ground; avoid walking or driving through floodwater.',
        'Turn off main electricity and gas if water enters your home.',
        'Keep drinking water, medicines, and phone power bank in a waterproof bag.',
      ],
    },
    {
      id: 'earthquake',
      title: 'Earthquake Safety',
      steps: [
        'DROP, COVER, and HOLD ON under a sturdy table away from windows.',
        'Do not use elevators; evacuate to an open area once shaking stops.',
        'If trapped, cover your mouth and tap on pipes or use Argos Trapped Mode.',
      ],
    },
    {
      id: 'heatwave',
      title: 'Heatwave Tips',
      steps: [
        'Stay hydrated with ORS/water even if not thirsty; avoid peak sun (12 PM – 4 PM).',
        'Wear light-colored, loose cotton clothing and check on elderly neighbors.',
      ],
    },
    {
      id: 'first_aid',
      title: 'First Aid',
      steps: [
        'Apply firm, direct pressure with a clean cloth to stop heavy bleeding.',
        'Do not move someone with a suspected neck or spine injury unless in immediate danger.',
      ],
    },
  ],
  kn: [
    {
      id: 'flood',
      title: 'ಪ್ರವಾಹ ಮುನ್ನೆಚ್ಚರಿಕೆ',
      steps: [
        'ತಕ್ಷಣ ಎತ್ತರದ ಪ್ರದೇಶಕ್ಕೆ ತೆರಳಿ; ಪ್ರವಾಹದ ನೀರಿನಲ್ಲಿ ನಡೆಯಬೇಡಿ ಅಥವಾ ವಾಹನ ಚಲಾಯಿಸಬೇಡಿ.',
        'ಮನೆಗೆ ನೀರು ನುಗ್ಗಿದರೆ ಮುಖ್ಯ ವಿದ್ಯುತ್ ಮತ್ತು ಗ್ಯಾಸ್ ಆಫ್ ಮಾಡಿ.',
        'ಕುಡಿಯುವ ನೀರು, ಔಷಧಿಗಳು ಮತ್ತು ಪವರ್ ಬ್ಯಾಂಕ್ ಅನ್ನು ಜಲನಿರೋಧಕ ಚೀಲದಲ್ಲಿ ಇಡಿ.',
      ],
    },
    {
      id: 'earthquake',
      title: 'ಭೂಕಂಪ ಸುರಕ್ಷತೆ',
      steps: [
        'ಕಿಟಕಿಗಳಿಂದ ದೂರವಿರುವ ಗಟ್ಟಿಯಾದ ಮೇಜಿನ ಕೆಳಗೆ ಬಗ್ಗಿ, ಮುಚ್ಚಿ ಹಿಡಿದುಕೊಳ್ಳಿ.',
        'ಲಿಫ್ಟ್ ಬಳಸಬೇಡಿ; ಕಂಪನ ನಿಂತ ನಂತರ ತೆರೆದ ಪ್ರದೇಶಕ್ಕೆ ಹೋಗಿ.',
        'ಸಿಲುಕಿಕೊಂಡರೆ ಬಾಯಿಯನ್ನು ಮುಚ್ಚಿ, ಪೈಪ್‌ಗಳ ಮೇಲೆ ತಟ್ಟಿ ಅಥವಾ Argos Trapped Mode ಬಳಸಿ.',
      ],
    },
    {
      id: 'heatwave',
      title: 'ಬಿಸಿಗಾಳಿ ಸಲಹೆಗಳು',
      steps: [
        'ಬಾಯಾರಿಕೆ ಇಲ್ಲದಿದ್ದರೂ ORS/ನೀರು ಕುಡಿಯಿರಿ; ಮಧ್ಯಾಹ್ನ 12 ರಿಂದ 4 ರವರೆಗೆ ಬಿಸಿಲನ್ನು ತಪ್ಪಿಸಿ.',
        'ತಿಳಿ ಬಣ್ಣದ ಸಡಿಲವಾದ ಹತ್ತಿ ಬಟ್ಟೆ ಧರಿಸಿ ಮತ್ತು ಹಿರಿಯರನ್ನು ಗಮನಿಸಿ.',
      ],
    },
    {
      id: 'first_aid',
      title: 'ಪ್ರಥಮ ಚಿಕಿತ್ಸೆ',
      steps: [
        'ತೀವ್ರ ರಕ್ತಸ್ರಾವವನ್ನು ನಿಲ್ಲಿಸಲು ಸ್ವಚ್ಛವಾದ ಬಟ್ಟೆಯಿಂದ ನೇರವಾಗಿ ಒತ್ತಡ ಹಾಕಿ.',
        'ಕುತ್ತಿಗೆ ಅಥವಾ ಬೆನ್ನುಮೂಳೆಗೆ ಗಾಯವಾಗಿದ್ದರೆ ತಕ್ಷಣದ ಅಪಾಯವಿಲ್ಲದಿದ್ದರೆ ಅವರನ್ನು ಚಲಿಸಬೇಡಿ.',
      ],
    },
  ],
  hi: [
    {
      id: 'flood',
      title: 'बाढ़ से बचाव',
      steps: [
        'तुरंत ऊँचे स्थान पर जाएँ; बाढ़ के पानी में पैदल या गाड़ी से न चलें।',
        'घर में पानी घुसने पर मुख्य बिजली और गैस बंद कर दें।',
        'पीने का पानी, दवाइयाँ और पावर बैंक वाटरप्रूफ बैग में रखें।',
      ],
    },
    {
      id: 'earthquake',
      title: 'भूकंप सुरक्षा',
      steps: [
        'खिड़कियों से दूर किसी मज़बूत मेज़ के नीचे झुकें, ढकें और पकड़ कर रखें।',
        'लिफ्ट का उपयोग न करें; झटके रुकने के बाद खुले मैदान में जाएँ।',
        'फँसने पर मुँह ढकें और पाइप पर थपथपाएँ या Argos Trapped Mode चालू करें।',
      ],
    },
    {
      id: 'heatwave',
      title: 'लू (हीटवेव) से बचाव',
      steps: [
        'प्यास न लगने पर भी ORS/पानी पिएँ; दोपहर 12 से 4 बजे तक धूप से बचें।',
        'हल्के रंग के ढीले सूती कपड़े पहनें और बुजुर्गों का ध्यान रखें।',
      ],
    },
    {
      id: 'first_aid',
      title: 'प्राथमिक चिकित्सा',
      steps: [
        'तेज़ रक्तस्राव रोकने के लिए साफ कपड़े से सीधा दबाव डालें।',
        'गर्दन या रीढ़ की चोट के संदेह में व्यक्ति को तब तक न हिलाएँ जब तक तत्काल खतरा न हो।',
      ],
    },
  ],
};

const TRANSLATIONS: Record<LangCode, Record<string, string>> = {
  en: {
    tagline: 'Be Safe. Always.',
    sos: 'SOS',
    feed: 'Feed',
    help: 'Help',
    funds: 'Funds',
    alertAuthorities: 'Alert Authorities',
    civicFeed: 'Civic Feed',
    feedSub: 'Stay informed. Stay connected.',
    helpSafety: 'Help & Safety',
    helpSub: 'Get help. Stay informed.',
    emergencyHelplines: 'Emergency Helplines',
    nearbyShelters: 'Nearby Shelters',
    viewHeatmap: 'View Heatmap',
    safetyGuides: 'Safety Guides',
    reliefFunds: 'Relief Funds',
    fundsSub: 'See how much support is available and where to apply.',
    totalReceived: 'Total Received',
    totalSpent: 'Total Spent',
    remainingBalance: 'Remaining Balance',
    spendingByCategory: 'Spending by Category',
    recentActivity: 'Recent Activity',
    darkMode: 'Dark Mode',
    language: 'Language',
    logout: 'Log Out',
    close: 'Close',
  },
  kn: {
    tagline: 'ಸುರಕ್ಷಿತವಾಗಿರಿ. ಯಾವಾಗಲೂ.',
    sos: 'ತುರ್ತು',
    feed: 'ಫೀಡ್',
    help: 'ಸಹಾಯ',
    funds: 'ನಿಧಿ',
    alertAuthorities: 'ಅಧಿಕಾರಿಗಳಿಗೆ ಎಚ್ಚರಿಸಿ',
    civicFeed: 'ನಾಗರಿಕ ಫೀಡ್',
    feedSub: 'ಮಾಹಿತಿ ಪಡೆಯಿರಿ. ಸಂಪರ್ಕದಲ್ಲಿರಿ.',
    helpSafety: 'ಸಹಾಯ ಮತ್ತು ಸುರಕ್ಷತೆ',
    helpSub: 'ಸಹಾಯ ಪಡೆಯಿರಿ. ಮಾಹಿತಿ ಇರಲಿ.',
    emergencyHelplines: 'ತುರ್ತು ಸಹಾಯವಾಣಿ',
    nearbyShelters: 'ಹತ್ತಿರದ ಆಶ್ರಯಗಳು',
    viewHeatmap: 'ಹೀಟ್‌ಮ್ಯಾಪ್ ನೋಡಿ',
    safetyGuides: 'ಸುರಕ್ಷತಾ ಮಾರ್ಗದರ್ಶಿ',
    reliefFunds: 'ಪರಿಹಾರ ನಿಧಿ',
    fundsSub: 'ಲಭ್ಯವಿರುವ ಸಹಾಯ ಮತ್ತು ಖರ್ಚಿನ ವಿವರ ನೋಡಿ.',
    totalReceived: 'ಒಟ್ಟು ಸ್ವೀಕೃತ',
    totalSpent: 'ಒಟ್ಟು ಖರ್ಚು',
    remainingBalance: 'ಉಳಿದ ಮೊತ್ತ',
    spendingByCategory: 'ವರ್ಗವಾರು ಖರ್ಚು',
    recentActivity: 'ಇತ್ತೀಚಿನ ಚಟುವಟಿಕೆ',
    darkMode: 'ಡಾರ್ಕ್ ಮೋಡ್',
    language: 'ಭಾಷೆ',
    logout: 'ಲಾಗ್ ಔಟ್',
    close: 'ಮುಚ್ಚಿ',
  },
  hi: {
    tagline: 'सुरक्षित रहें। हमेशा।',
    sos: 'एसओएस',
    feed: 'फ़ीड',
    help: 'मदद',
    funds: 'राहत कोष',
    alertAuthorities: 'अधिकारियों को सूचित करें',
    civicFeed: 'नागरिक फ़ीड',
    feedSub: 'जानकारी रखें। जुड़े रहें।',
    helpSafety: 'मदद और सुरक्षा',
    helpSub: 'मदद पाएँ। सतर्क रहें।',
    emergencyHelplines: 'आपातकालीन हेल्पलाइन',
    nearbyShelters: 'नज़दीकी आश्रय स्थल',
    viewHeatmap: 'हीटमैप देखें',
    safetyGuides: 'सुरक्षा मार्गदर्शिका',
    reliefFunds: 'राहत कोष',
    fundsSub: 'उपलब्ध सहायता और खर्च का विवरण देखें।',
    totalReceived: 'कुल प्राप्त',
    totalSpent: 'कुल खर्च',
    remainingBalance: 'शेष राशि',
    spendingByCategory: 'श्रेणी के अनुसार खर्च',
    recentActivity: 'हाल की गतिविधि',
    darkMode: 'डार्क मोड',
    language: 'भाषा',
    logout: 'लॉग आउट',
    close: 'बंद करें',
  },
};

interface LanguageContextType {
  lang: LangCode;
  setLang: (l: LangCode) => void;
  t: (key: string) => string;
  guidelines: GuideItem[];
}

const LanguageContext = createContext<LanguageContextType>({
  lang: 'en',
  setLang: () => {},
  t: (k) => k,
  guidelines: LOCALIZED_GUIDELINES.en,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLang] = useState<LangCode>('en');
  const t = (key: string) => TRANSLATIONS[lang][key] || TRANSLATIONS.en[key] || key;
  const guidelines = LOCALIZED_GUIDELINES[lang] || LOCALIZED_GUIDELINES.en;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, guidelines }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);

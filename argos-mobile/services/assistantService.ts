import { File, UploadTask, UploadType } from 'expo-file-system';
import { LangCode } from '../context/LanguageContext';

const GROQ_API_KEY = process.env.EXPO_PUBLIC_GROQ_API_KEY || '';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  locale?: string;
}

/** Detect the best Indian TTS locale from the reply text script. */
export function detectTtsLocale(text: string, fallbackLang: LangCode): string {
  if (/[\u0A00-\u0A7F]/.test(text)) return 'pa-IN'; // Punjabi (Gurmukhi)
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn-IN'; // Kannada
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta-IN'; // Tamil
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN'; // Telugu
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml-IN'; // Malayalam
  if (/[\u0980-\u09FF]/.test(text)) return 'bn-IN'; // Bengali
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu-IN'; // Gujarati
  if (/[\u0900-\u097F]/.test(text)) {
    // Distinguish Marathi vs Hindi in Devanagari
    if (/(आहे|नाही|तुम्ही|तुमच्या|तुम्हाला|मला|आम्ही|काय|कसे|होते|असते|येथे|साठी|पासून|झाले|मध्ये|करा|घ्या|मदत|पाहिजे|शकता)/.test(text)) {
      return 'mr-IN';
    }
    return 'hi-IN';
  }
  if (fallbackLang === 'kn') return 'kn-IN';
  if (fallbackLang === 'hi') return 'hi-IN';
  return 'en-IN';
}

function offlineFallbackReply(query: string, lang: LangCode): string {
  const q = query.toLowerCase();
  if (lang === 'kn') {
    if (q.includes('fund') || q.includes('money') || q.includes('ನಿಧಿ') || q.includes('ಪರಿಹಾರ')) {
      return 'ಚಿಂತಿಸಬೇಡಿ, ಕೆಳಗಿನ "ನಿಧಿ" ಟ್ಯಾಬ್‌ನಲ್ಲಿ ನಿಮ್ಮ ಪ್ರದೇಶದ ಪರಿಹಾರ ಹಣದ ಸಂಪೂರ್ಣ ಮಾಹಿತಿ ಇದೆ. ತಕ್ಷಣದ ಸಹಾಯಕ್ಕೆ 1070 ಗೆ ಕರೆ ಮಾಡಿ.';
    }
    if (q.includes('shelter') || q.includes('camp') || q.includes('ಆಶ್ರಯ')) {
      return 'ಹತ್ತಿರದ ಆಶ್ರಯ ಕೇಂದ್ರಗಳನ್ನು ನೋಡಲು "ಹೀಟ್‌ಮ್ಯಾಪ್ ನೋಡಿ" ಒತ್ತಿರಿ. ಅಲ್ಲಿ ಖಾಲಿ ಇರುವ ಸ್ಥಳ ಮತ್ತು ದಾರಿ ಎರಡೂ ಸಿಗುತ್ತವೆ.';
    }
    return 'ನಾನು ನಿಮ್ಮ ಜೊತೆಗಿದ್ದೇನೆ. ಪರಿಹಾರ ನಿಧಿ, ಹತ್ತಿರದ ಆಶ್ರಯ ಕೇಂದ್ರ ಅಥವಾ ಕುಡಿಯುವ ನೀರಿನ ಸುರಕ್ಷತೆಯ ಬಗ್ಗೆ ಏನಾದರೂ ಕೇಳಿ.';
  }
  if (lang === 'hi') {
    if (q.includes('fund') || q.includes('money') || q.includes('कोष') || q.includes('पैसा')) {
      return 'चिंता मत कीजिए, नीचे "राहत कोष" टैब में आप सारा हिसाब देख सकते हैं। सीधे मदद के लिए 1070 पर बात करें।';
    }
    if (q.includes('shelter') || q.includes('camp') || q.includes('आश्रय')) {
      return 'नज़दीकी आश्रय देखने के लिए "हीटमैप देखें" दबाएँ, वहाँ आपको खाली जगह और रास्ता दोनों मिल जाएँगे।';
    }
    return 'मैं आपकी मदद के लिए यहीं हूँ। राहत कोष, आश्रय या किसी भी परेशानी के बारे में आराम से पूछिए।';
  }
  if (q.includes('fund') || q.includes('claim') || q.includes('money') || q.includes('relief')) {
    return "Don't worry, you can check all live relief allocations right in the Funds tab below. If you need to file a direct claim, please dial 1070 or visit your local ward office and they'll guide you step by step.";
  }
  if (q.includes('shelter') || q.includes('camp') || q.includes('stay')) {
    return 'You can tap "View Heatmap" right here on the Help page to find open relief camps near you with live bed availability and directions.';
  }
  return "Hey, I'm right here with you. Ask me anything about relief funds, nearby shelters, clean water, or lost documents in whatever language you're most comfortable with.";
}

/**
 * Speech-to-Text via native Expo UploadTask -> Groq Whisper (whisper-large-v3).
 * Passing explicit ISO language code (e.g. 'kn', 'pa', 'mr', 'hi', 'gu', 'en') prevents
 * cross-language confusion like Kannada->Tamil or Punjabi->Marathi.
 */
export async function transcribeSpeechToText(
  audioUri: string,
  languageHint?: string
): Promise<{ text: string; error?: string }> {
  if (!GROQ_API_KEY) {
    return { text: '', error: 'Missing EXPO_PUBLIC_GROQ_API_KEY in .env' };
  }
  if (!audioUri) {
    return { text: '', error: 'No audio recorded' };
  }
  try {
    const parameters: Record<string, string> = {
      model: 'whisper-large-v3',
      prompt: 'Indian citizen asking post-disaster help in English, Kannada, Hindi, Punjabi, Marathi, Gujarati, Tamil, or Telugu.',
    };
    if (languageHint && languageHint !== 'auto') {
      parameters.language = languageHint;
    }

    const task = new UploadTask(
      new File(audioUri),
      'https://api.groq.com/openai/v1/audio/transcriptions',
      {
        httpMethod: 'POST',
        uploadType: UploadType.MULTIPART,
        fieldName: 'file',
        mimeType: 'audio/m4a',
        headers: {
          Authorization: `Bearer ${GROQ_API_KEY}`,
        },
        parameters,
      }
    );
    const res = await task.uploadAsync();
    const json = JSON.parse(res.body || '{}');
    if (res.status >= 400) {
      return { text: '', error: json?.error?.message || `HTTP ${res.status}` };
    }
    return { text: (json?.text || '').trim() };
  } catch (err: any) {
    return { text: '', error: err?.message || 'Upload failed' };
  }
}

/**
 * Warm, human-friendly Post-Crisis Assistant via Groq (openai/gpt-oss-120b).
 */
export async function askArgosAssistant(
  prompt: string,
  lang: LangCode,
  preferredVoiceLang?: string
): Promise<{ reply: string; locale: string }> {
  const effectiveLang =
    preferredVoiceLang && preferredVoiceLang !== 'auto' ? preferredVoiceLang : lang;
  if (!GROQ_API_KEY) {
    const reply = `${offlineFallbackReply(prompt, lang)} (Restart Expo with "npx expo start -c" to load .env API key.)`;
    return { reply, locale: detectTtsLocale(reply, lang) };
  }

  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-120b',
        temperature: 0.7,
        max_tokens: 700,
        messages: [
          {
            role: 'system',
            content: `You are Argos, a warm, caring local friend and post-crisis community helper in India.
Speak like a real, compassionate human being—NOT a robot or system manual:
1. NEVER use bullet points, numbered lists, bold markdown (**), or headings. Write in natural, conversational sentences like you're talking gently to a neighbor.
2. ${
              preferredVoiceLang && preferredVoiceLang !== 'auto'
                ? `Reply in language code "${preferredVoiceLang}" using its native script (e.g., kn=Kannada, pa=Punjabi Gurmukhi, mr=Marathi Devanagari, gu=Gujarati, hi=Hindi, ta=Tamil, te=Telugu, en=English).`
                : `Always match the user's exact language and script naturally. If unsure, use ${effectiveLang}.`
            }
3. Keep it brief and comforting (2–3 natural sentences) so it sounds warm when read aloud.
4. Help with relief claims (Argos Funds tab), nearby shelters (Argos Help tab), clean water/first aid, lost documents, and helplines (112 Emergency, 1070 Disaster, 108 Ambulance).`,
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
      }),
    });

    const json = await res.json();
    if (!res.ok) {
      const errMsg = json?.error?.message || `HTTP ${res.status}`;
      const fallback = `${offlineFallbackReply(prompt, lang)} (API: ${errMsg})`;
      return { reply: fallback, locale: detectTtsLocale(fallback, lang) };
    }
    const raw = json?.choices?.[0]?.message?.content?.trim();
    const cleanReply = (raw || offlineFallbackReply(prompt, lang)).replace(/[*#_`]/g, '');
    const forcedLocale =
      preferredVoiceLang && preferredVoiceLang !== 'auto'
        ? `${preferredVoiceLang}-IN`
        : detectTtsLocale(cleanReply, lang);
    return { reply: cleanReply, locale: forcedLocale };
  } catch (e: any) {
    const fallback = offlineFallbackReply(prompt, lang);
    return { reply: fallback, locale: detectTtsLocale(fallback, lang) };
  }
}

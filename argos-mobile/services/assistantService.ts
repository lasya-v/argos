import { LangCode } from '../context/LanguageContext';

const GROQ_API_KEY = process.env.EXPO_PUBLIC_GROQ_API_KEY || '';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

function offlineFallbackReply(query: string, lang: LangCode): string {
  const q = query.toLowerCase();
  if (lang === 'kn') {
    if (q.includes('fund') || q.includes('money') || q.includes('ನಿಧಿ') || q.includes('ಪರಿಹಾರ')) {
      return 'ಪರಿಹಾರ ನಿಧಿ ವಿವರಗಳನ್ನು ನೋಡಲು ಕೆಳಗಿನ "ನಿಧಿ" (Funds) ಟ್ಯಾಬ್ ತೆರೆಯಿರಿ. ತಕ್ಷಣದ ಸಹಾಯಕ್ಕಾಗಿ 1070 ಗೆ ಕರೆ ಮಾಡಿ.';
    }
    if (q.includes('shelter') || q.includes('camp') || q.includes('ಆಶ್ರಯ')) {
      return 'ಹತ್ತಿರದ ಆಶ್ರಯ ಕೇಂದ್ರಗಳನ್ನು ನೋಡಲು "ಹೀಟ್‌ಮ್ಯಾಪ್ ನೋಡಿ" ಒತ್ತಿರಿ. ಅಲ್ಲಿ ಲಭ್ಯವಿರುವ ಹಾಸಿಗೆಗಳು ಮತ್ತು ದಾರಿ ಲಭ್ಯವಿದೆ.';
    }
    return 'ನಾನು ನಿಮ್ಮ ಆರ್ಗೋಸ್ ಸಹಾಯಕ. ವಿಪತ್ತಿನ ನಂತರದ ಪರಿಹಾರ ನಿಧಿ, ಆಶ್ರಯ ಕೇಂದ್ರಗಳು ಅಥವಾ ಸುರಕ್ಷತೆಯ ಬಗ್ಗೆ ಕೇಳಿ.';
  }
  if (lang === 'hi') {
    if (q.includes('fund') || q.includes('money') || q.includes('कोष') || q.includes('पैसा')) {
      return 'राहत कोष का पूरा विवरण देखने के लिए नीचे "राहत कोष" (Funds) टैब खोलें। किसी भी सहायता के लिए 1070 पर कॉल करें।';
    }
    if (q.includes('shelter') || q.includes('camp') || q.includes('आश्रय')) {
      return 'नज़दीकी आश्रय स्थल देखने के लिए "हीटमैप देखें" पर टैप करें। वहाँ खाली स्थान और Google Maps रास्ता दोनों मिलेंगे।';
    }
    return 'मैं आपका आर्गोस सहायक हूँ। आपदा के बाद राहत कोष, आश्रय स्थल या सुरक्षा के बारे में बेझिझक पूछें।';
  }
  if (q.includes('fund') || q.includes('claim') || q.includes('money') || q.includes('relief')) {
    return 'You can check live relief allocations in the Funds tab below. For direct post-crisis aid claims, visit your nearest Ward Office or dial 1070 with your Citizen Report ID.';
  }
  if (q.includes('shelter') || q.includes('camp') || q.includes('stay')) {
    return 'Tap "View Heatmap" on this Help & Safety page to see open relief camps, live bed capacity, and turn-by-turn Google Maps directions—even offline.';
  }
  return 'I am here to help you recover safely. Ask me about relief fund claims, nearby shelters, safe water, or lost documents in any language.';
}

/**
 * Speech-to-Text via Groq Whisper (whisper-large-v3-turbo).
 * Supports English, Kannada, Hindi, Tamil, Telugu, Marathi, and 90+ languages.
 */
export async function transcribeSpeechToText(audioUri: string): Promise<string> {
  if (!GROQ_API_KEY || !audioUri) return '';
  try {
    const formData = new FormData();
    formData.append('file', {
      uri: audioUri,
      name: 'speech.m4a',
      type: 'audio/m4a',
    } as any);
    formData.append('model', 'whisper-large-v3-turbo');

    const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: formData,
    });
    const json = await res.json();
    return (json?.text || '').trim();
  } catch {
    return '';
  }
}

/**
 * Human-friendly, empathetic Post-Crisis Assistant via Groq (Llama 3.3 70B).
 * Responds naturally in any regional language the user writes or speaks in.
 */
export async function askArgosAssistant(
  prompt: string,
  lang: LangCode
): Promise<{ reply: string }> {
  if (!GROQ_API_KEY) {
    return { reply: offlineFallbackReply(prompt, lang) };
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
        temperature: 0.6,
        max_tokens: 700,
        messages: [
          {
            role: 'system',
            content: `You are Argos Assistant, a warm, empathetic, calm, and human-friendly post-crisis disaster recovery helper in India.
Rules:
1. Always detect and reply in the EXACT SAME language (and script/style) the user used—supporting any regional Indian language (Kannada, Hindi, Tamil, Telugu, Malayalam, Marathi, Bengali, Hinglish, English, etc.). If the input is ambiguous, use ${lang}.
2. Sound caring, reassuring, and human—like a helpful local coordinator—keeping answers concise (2-4 short sentences) so they sound clear when read aloud via Text-to-Speech.
3. Guide citizens on post-crisis relief funds (Argos Funds tab), nearby shelters & directions (Argos Help tab), clean water/health tips, lost documents, and emergency helplines (112 Emergency, 1070 Disaster, 108 Ambulance).`,
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
      }),
    });

    const json = await res.json();
    const reply = json?.choices?.[0]?.message?.content?.trim();
    return { reply: reply || offlineFallbackReply(prompt, lang) };
  } catch {
    return { reply: offlineFallbackReply(prompt, lang) };
  }
}

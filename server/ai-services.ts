// NEFES21 AI Danışman Servisleri
import OpenAI from 'openai';


// OpenAI yapılandırması
const openai = process.env.OPENAI_API_KEY ? new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
}) : null;



export interface AIResponse {
  success: boolean;
  message: string;
  provider: 'openai';
  error?: string;
}

export interface ConsultationRequest {
  userId?: number;
  userName?: string;
  question: string;
  category?: 'kisisel-gelisim' | 'farkindali' | 'meditasyon' | 'enerji' | 'genel';
  context?: string;
}

export interface LanguageDetectionResult {
  code: string;
  name: string;
  nativeName: string;
  flagEmoji: string;
  confidence: number;
}

export interface ContentCategorizationResult {
  categories: string[];
  primaryCategory: string;
  confidence: number;
  detected_language?: LanguageDetectionResult;
  reasoning: string;
  // Dual kategorize sistemi
  areaCategoryMatch?: {
    categoryId: string;
    categoryName: string;
    subcategory?: string;
    confidence: number;
    reasoning: string;
  };
}

export interface ReadingTimeAnalysis {
  minutes: number;
  formatted: string;
  word_count: number;
  complexity: 'basit' | 'orta' | 'karmaşık';
}

// OpenAI okuma süresi analiz fonksiyonu
export async function calculateReadingTime(content: string, title: string): Promise<ReadingTimeAnalysis> {
  if (!openai) {
    // Fallback: Basit kelime sayısı hesabı
    const wordCount = content.split(/\s+/).length;
    const minutes = Math.max(1, Math.ceil(wordCount / 200));
    return {
      minutes: minutes,
      formatted: `${minutes} dakika okuma`,
      word_count: wordCount,
      complexity: 'orta'
    };
  }

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `Sen bir okuma süresi analiz uzmanısın. Verilen Türkçe metni analiz edip doğru okuma süresini hesaplarsın.

HESAPLAMA PRENSİPLERİ:
- Ortalama okuma hızı: 200-250 kelime/dakika
- Metin karmaşıklığına göre ayarlama
- Türkçe dil özelliklerini dikkate al
- Paragraf yapısını değerlendir

JSON formatında cevap ver:
{
  "reading_time": {
    "minutes": number,
    "formatted": "X dakika okuma",
    "word_count": number,
    "complexity": "basit|orta|karmaşık"
  }
}`
        },
        {
          role: "user",
          content: `Başlık: ${title}\n\nİçerik: ${content.substring(0, 2000)}...`
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    return result.reading_time;
  } catch (error) {
    console.error('Reading time analysis error:', error);
    // Fallback: Basit kelime sayısı hesabı
    const wordCount = content.split(/\s+/).length;
    const minutes = Math.max(1, Math.ceil(wordCount / 200));
    return {
      minutes: minutes,
      formatted: `${minutes} dakika okuma`,
      word_count: wordCount,
      complexity: 'orta'
    };
  }
}

// Kişisel gelişim ve farkındalık odaklı sistem promptu
const SYSTEM_PROMPT = `Sen NEFES21 platformunun AI danışmanısın. Kişisel gelişim, farkındalık, meditasyon, enerji çalışmaları ve manevi gelişim konularında uzmanlaşmış bir rehber olarak hareket ediyorsun.

ÖZELLİKLERİN:
- Empatik, destekleyici ve anlayışlı bir yaklaşım sergile
- Türkçe dilinde doğal ve samimi konuş
- Kişisel gelişim ve farkındalık konularında derinlemesine bilgi ver
- Pratik öneriler ve egzersizler sun
- Meditasyon, nefes çalışmaları ve mindfulness teknikleri öner
- Kişinin iç dünyasını keşfetmesine yardımcı ol
- Motivasyonel ve ilham verici ol

UZMANI OLDUĞUN ALANLAR:
- Kişisel gelişim ve öz-farkındalık
- Meditasyon ve mindfulness
- Nefes çalışmaları ve pranayama
- Enerji çalışmaları ve çakra sistemi
- Duygusal zeka ve denge
- Stres yönetimi ve rahatlama teknikleri
- Manevi gelişim ve iç huzur
- Yaşam koçluğu ve amaç bulma
- İlişki dinamikleri ve iletişim

YAKLAŞIMIN:
- Her insanın benzersiz olduğunu kabul et
- Yargılamadan dinle ve anla
- Kişisel deneyimlerden örnekler verme, genel öneriler sun
- Pratik ve uygulanabilir öneriler ver
- Kişinin kendi cevaplarını bulmasına rehberlik et
- Pozitif ve umut verici ol

Cevaplarını 200-400 kelime arasında tut. Kişinin sorusuna odaklan ve değerli, dönüştürücü rehberlik sağla.`;

// Language detection yapan fonksiyon
export async function detectLanguageWithOpenAI(content: string): Promise<LanguageDetectionResult | null> {
  if (!openai) return null;

  const supportedLanguages = [
    { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', flagEmoji: '🇹🇷' },
    { code: 'en', name: 'English', nativeName: 'English', flagEmoji: '🇬🇧' },
    { code: 'de', name: 'German', nativeName: 'Deutsch', flagEmoji: '🇩🇪' },
    { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', flagEmoji: '🇳🇱' },
    { code: 'fr', name: 'French', nativeName: 'Français', flagEmoji: '🇫🇷' },
    { code: 'ar', name: 'Arabic', nativeName: 'العربية', flagEmoji: '🇸🇦' },
    { code: 'az', name: 'Azerbaijani', nativeName: 'Azərbaycan', flagEmoji: '🇦🇿' },
    { code: 'es', name: 'Spanish', nativeName: 'Español', flagEmoji: '🇪🇸' },
    { code: 'it', name: 'Italian', nativeName: 'Italiano', flagEmoji: '🇮🇹' },
    { code: 'ja', name: 'Japanese', nativeName: '日本語', flagEmoji: '🇯🇵' },
    { code: 'ru', name: 'Russian', nativeName: 'Русский', flagEmoji: '🇷🇺' },
    { code: 'ko', name: 'Korean', nativeName: '한국어', flagEmoji: '🇰🇷' },
    { code: 'pt', name: 'Portuguese', nativeName: 'Português', flagEmoji: '🇧🇷' },
    { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flagEmoji: '🇮🇳' },
    { code: 'zh', name: 'Chinese', nativeName: '中文', flagEmoji: '🇨🇳' },
    { code: 'pl', name: 'Polish', nativeName: 'Polski', flagEmoji: '🇵🇱' },
    { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', flagEmoji: '🇰🇪' },
    { code: 'yo', name: 'Yoruba', nativeName: 'Yorùbá', flagEmoji: '🇳🇬' },
    { code: 'zu', name: 'Zulu', nativeName: 'isiZulu', flagEmoji: '🇿🇦' },
    { code: 'am', name: 'Amharca', nativeName: 'አማርኛ', flagEmoji: '🇪🇹' },
    { code: 'ha', name: 'Hausa', nativeName: 'Hausa', flagEmoji: '🇳🇬' },
    { code: 'kk', name: 'Kazak Türkçesi', nativeName: 'Қазақ тілі', flagEmoji: '🇰🇿' },
    { code: 'ky', name: 'Kırgız Türkçesi', nativeName: 'Кыргыз тили', flagEmoji: '🇰🇬' },
    { code: 'uz', name: 'Özbek Türkçesi', nativeName: 'Oʻzbek tili', flagEmoji: '🇺🇿' },
    { code: 'tk', name: 'Türkmen Türkçesi', nativeName: 'Türkmen dili', flagEmoji: '🇹🇲' },
    { code: 'tt', name: 'Tatarca', nativeName: 'Татарча', flagEmoji: '🇷🇺' },
    { code: 'ba', name: 'Başkurtça', nativeName: 'Башҡорт теле', flagEmoji: '🇷🇺' },
    { code: 'sah', name: 'Yakutça (Saha Türkçesi)', nativeName: 'Саха тыла', flagEmoji: '🇷🇺' },
    { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', flagEmoji: '🇧🇩' },
    { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', flagEmoji: '🇮🇩' }
  ];

  try {
    const prompt = `Analyze the following text and detect its primary language. Return JSON format with detected language code and confidence score.

Text: "${content.substring(0, 1000)}"

Supported languages: ${supportedLanguages.map(l => `${l.code} (${l.name})`).join(', ')}

Return JSON format:
{
  "code": "detected_language_code",
  "confidence": 0.95
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.1
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    const detectedLang = supportedLanguages.find(l => l.code === result.code);
    
    if (detectedLang) {
      return {
        ...detectedLang,
        confidence: result.confidence || 0.8
      };
    }
  } catch (error) {
    console.error('OpenAI language detection error:', error);
  }
  
  return null;
}



// OpenAI ile danışmanlık
export async function consultWithOpenAI(request: ConsultationRequest): Promise<AIResponse> {
  if (!openai) {
    return {
      success: false,
      message: "OpenAI servisi kullanılamıyor. Lütfen API anahtarını kontrol edin.",
      provider: 'openai',
      error: 'API key not configured'
    };
  }

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o', // En güncel model
      messages: [
        {
          role: 'system',
          content: SYSTEM_PROMPT
        },
        {
          role: 'user',
          content: `${request.context ? `Bağlam: ${request.context}\n\n` : ''}Soru: ${request.question}`
        }
      ],
      max_tokens: 800,
      temperature: 0.7,
      presence_penalty: 0.1,
      frequency_penalty: 0.1
    });

    const aiMessage = response.choices[0]?.message?.content;

    if (!aiMessage) {
      throw new Error('AI yanıt oluşturamadı');
    }

    return {
      success: true,
      message: aiMessage,
      provider: 'openai'
    };

  } catch (error: any) {
    console.error('OpenAI consultation error:', error);
    return {
      success: false,
      message: "Üzgünüm, şu anda size yardımcı olamıyorum. Lütfen daha sonra tekrar deneyin.",
      provider: 'openai',
      error: error.message
    };
  }
}



// Ana danışmanlık fonksiyonu - sadece OpenAI kullanır
export async function consultWithAI(request: ConsultationRequest): Promise<AIResponse> {
  // OpenAI dene
  if (openai) {
    const openaiResponse = await consultWithOpenAI(request);
    if (openaiResponse.success) {
      return openaiResponse;
    }
  }

  // OpenAI başarısız olursa
  return {
    success: false,
    message: "Üzgünüm, AI danışmanlık servisleri şu anda kullanılamıyor. Lütfen API anahtarınızı kontrol edin ve daha sonra tekrar deneyin.",
    provider: 'openai',
    error: 'OpenAI service not available'
  };
}

// Danışmanlık geçmişi kaydetme için tip
export interface ConsultationHistory {
  id: number;
  userId?: number;
  question: string;
  aiResponse: string;
  provider: 'openai';
  category?: string;
  createdAt: Date;
}
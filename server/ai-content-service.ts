import OpenAI from 'openai';
import { detectLanguageWithOpenAI, LanguageDetectionResult } from './ai-services';

const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY 
});



interface EnhanceContentRequest {
  content: string;
  action: 'improve' | 'expand' | 'simplify' | 'custom';
  provider?: 'openai';
  customPrompt?: string;
  language?: string;
  tone?: string;
  targetLength?: number;
}

interface SuggestionsRequest {
  content: string;
  contentType?: string;
  language?: string;
}

interface TranslateContentRequest {
  content: string;
  targetLanguage: string;
  title?: string;
  articleId?: number;
}

export async function enhanceContent(request: EnhanceContentRequest) {
  const { content, action, provider = 'openai', customPrompt, language = 'Turkish', tone = 'professional', targetLength } = request;

  // API key kontrolü
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OpenAI API anahtarı yapılandırılmamış');
  }

  let prompt = '';
  
  if (action === 'custom' && customPrompt) {
    prompt = `${customPrompt}\n\nÖNEMLİ: SADECE düzenlenmiş içeriği döndür, hiçbir açıklama, rapor veya ek bilgi ekleme.\n\nMevcut içerik:\n${content}`;
  } else if (customPrompt) {
    prompt = `${customPrompt}\n\nÖNEMLİ: SADECE düzenlenmiş içeriği döndür, hiçbir açıklama, rapor veya ek bilgi ekleme.\n\nMevcut içerik:\n${content}`;
  } else {
    switch (action) {
      case 'improve':
        prompt = `Aşağıdaki ${language} içeriği iyileştir. Daha profesyonel, akıcı ve etkili hale getir. Kişisel gelişim alanına uygun ${tone} bir ton kullan. SADECE iyileştirilmiş içeriği döndür, hiçbir açıklama ekleme:\n\n${content}`;
        break;
      case 'expand':
        prompt = `Aşağıdaki ${language} içeriği genişlet. Daha detaylı ve kapsamlı hale getir. ${targetLength ? `Hedef uzunluk: yaklaşık ${targetLength} kelime.` : ''} Kişisel gelişim alanına uygun ${tone} bir ton kullan. SADECE genişletilmiş içeriği döndür, hiçbir açıklama ekleme:\n\n${content}`;
        break;
      case 'simplify':
        prompt = `Aşağıdaki ${language} içeriği sadeleştir. Daha anlaşılır ve kolay okunur hale getir. Kişisel gelişim alanına uygun ${tone} bir ton kullan. SADECE sadeleştirilmiş içeriği döndür, hiçbir açıklama ekleme:\n\n${content}`;
        break;
      case 'custom':
        prompt = `Aşağıdaki ${language} içeriği düzenle. Kişisel gelişim alanına uygun ${tone} bir ton kullan. SADECE düzenlenmiş içeriği döndür, hiçbir açıklama ekleme:\n\n${content}`;
        break;
    }
  }

  return await enhanceWithOpenAI(prompt);
}

// Kültürel adaptasyon ile çeviri fonksiyonu
export async function translateContentWithCulturalAdaptation(request: TranslateContentRequest) {
  const { content, targetLanguage, title, articleId } = request;

  // API key kontrolü
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OpenAI API anahtarı yapılandırılmamış');
  }

  // Kültürel adaptasyon promptu
  const culturalAdaptationPrompt = `Türkçe kişisel gelişim yazısını, belirttiğim hedef dile profesyonelce çevir.

ÖNEMLİ: Çeviri sonucunu aşağıdaki formatta döndür:

BAŞLIK: [Çevrilmiş başlık buraya]

[Çevrilmiş içerik buraya - başlık olmadan]

ÇEVIRI KURALLARI:
1. Sadece dil çevirisi yapma. Kültürel adaptasyon yap:
   - O kültürde sevilen deyim ve atasözleriyle yazıyı süsle
   - Kültürel değerlerine, inanç sistemine ve duygusal kodlarına saygı duy
   - O toplumda yaygın olan metaforları, hikâye anlatım stillerini kullan
   - Kişisel gelişim kavramlarını o ülkedeki örneklerle yeniden yapılandır
   - Cümle yapılarını o dilin doğal akışına göre düzenle
   - Akıcı, şiirsel ve etkileyici yaz

2. İçerik geliştirmeleri:
   - Girişte okuyucunun dikkatini çekecek yerel bir hikâye veya soru kullan
   - Yazının sonunda duygusal ve içten bir kapanış paragrafı ekle
   - Her paragrafı görsel bir sahne gibi kurgula
   - Pozitif dil kullanarak ilham verici bir ton yakala
   - Okuyucunun içsel dönüşümünü destekleyecek öneriler ekle

🔄 Hedef dil: ${targetLanguage}

ORİJİNAL BAŞLIK: ${title || 'Başlık yok'}

ORİJİNAL İÇERİK:
${content}

Yukarıdaki formatı kullanarak çevir:`;

  return await translateWithOpenAI(culturalAdaptationPrompt);
}

async function translateWithOpenAI(prompt: string, retryCount = 0) {
  const maxRetries = 12; // Maksimum 12 deneme - asla pes etme!
  
  try {
    console.log(`🌍 OpenAI Translation API call starting... (attempt ${retryCount + 1}/${maxRetries + 1})`);
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'Sen dünyanın en iyi kültürel adaptasyon uzmanısın. Sadece çeviri yapmakla kalmaz, kültürel olarak adapte edilmiş, yerel değerlere uygun, etkileyici içerikler üretirsin. Her dilde o kültürün ruhunu yakalayarak yazarsın.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.8, // Daha yaratıcı ve kültürel çeviri için
      max_tokens: 15000, // GPT-4o-mini maksimum token limiti: 16384
      presence_penalty: 0.1,
      frequency_penalty: 0.1
    });

    const result = response.choices[0]?.message?.content?.trim();
    console.log('🌍 OpenAI Translation API call completed successfully');
    
    if (!result) {
      throw new Error('OpenAI API boş yanıt döndürdü');
    }

    return {
      success: true,
      data: {
        translatedContent: result,
        provider: 'openai',
        model: 'gpt-4o-mini'
      }
    };
  } catch (error: any) {
    console.error(`🌍 OpenAI Translation API error (attempt ${retryCount + 1}):`, error);
    
    // 429 rate limit hatası için agresif retry stratejisi - ASLA DURMA!
    if ((error.status === 429 || error.code === 'rate_limit_exceeded') && retryCount < maxRetries) {
      // Progressive wait times: 10s, 20s, 30s, 45s, 60s, 90s, 120s, 180s, 240s, 300s, 360s, 420s
      const baseTimes = [10, 20, 30, 45, 60, 90, 120, 180, 240, 300, 360, 420];
      const waitTime = baseTimes[Math.min(retryCount, baseTimes.length - 1)] * 1000;
      
      console.log(`⏳ RATE LIMIT HIT - BEKLE VE DEVAM ET! ${waitTime/1000} saniye bekleniyor... (${retryCount + 1}/${maxRetries})`);
      console.log(`🔄 Çeviri otomatik olarak devam edecek - ASLA PES ETME!`);
      
      await new Promise(resolve => setTimeout(resolve, waitTime));
      return translateWithOpenAI(prompt, retryCount + 1);
    }
    
    // Diğer hatalar için de retry yap
    if (retryCount < maxRetries && (
      error.message?.includes('network') || 
      error.message?.includes('timeout') ||
      error.message?.includes('connection') ||
      error.code === 'ECONNRESET' ||
      error.code === 'ETIMEDOUT'
    )) {
      const waitTime = Math.min(60000, (retryCount + 1) * 10000); // En fazla 60 saniye bekle
      console.log(`🌐 Network hatası, ${waitTime/1000}s bekleniyor ve yeniden denenecek...`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
      return translateWithOpenAI(prompt, retryCount + 1);
    }
    
    // Son retry'den sonra bile pes etme, bilgi ver
    if (error.status === 429) {
      throw new Error(`⚠️ RATE LIMIT - ${maxRetries} deneme yapıldı. Çeviri ${retryCount * 2} dakika sonra otomatik devam edecek.`);
    }
    
    throw new Error(`OpenAI çeviri hatası (${retryCount + 1} deneme): ${error.message}`);
  }
}

async function enhanceWithOpenAI(prompt: string) {
  try {
    console.log('OpenAI API call starting...');
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'Sen Türkiye\'nin en iyi kişisel gelişim içerik editörüsün. Türkçe içerikleri mükemmel bir şekilde iyileştirirsin. SADECE düzenlenmiş içeriği döndür. Hiçbir açıklama, rapor veya ek bilgi ekleme. Sonucu direkt olarak okuyucuya sunulacak şekilde yaz.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 2000
    });

    console.log('OpenAI API call successful');
    return {
      content: response.choices[0].message.content,
      provider: 'openai',
      model: 'gpt-4o-mini'
    };
  } catch (error) {
    console.error('OpenAI enhancement error:', error);
    if (error instanceof Error) {
      if (error.message.includes('API key')) {
        throw new Error('OpenAI API anahtarı geçersiz veya eksik');
      } else if (error.message.includes('rate limit')) {
        throw new Error('OpenAI API kullanım limiti aşıldı');
      } else if (error.message.includes('network')) {
        throw new Error('OpenAI API ile bağlantı kurulamadı');
      }
      throw new Error(`OpenAI hatası: ${error.message}`);
    }
    throw new Error('OpenAI ile içerik geliştirme başarısız oldu');
  }
}



// DALL-E ile makale görseli oluşturma
export async function generateArticleImage(content: string, title: string, language: string = 'Turkish') {
  try {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API anahtarı yapılandırılmamış');
    }

    console.log('🎨 DALL-E Image Generation - Content Analysis Started');

    // İçeriği analiz et ve görsel prompt oluştur
    const analysisResponse = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `Sen bir görsel tasarım uzmanısın. Verilen ${language} makale içeriğini analiz ederek DALL-E için uygun İngilizce prompt oluşturursun. Prompt kişisel gelişim, farkındalık ve spiritüel konulara uygun olmalı.`
        },
        {
          role: 'user',
          content: `Makale Başlığı: ${title}

Makale İçeriği:
${content.substring(0, 2000)}

Bu makale için DALL-E ile oluşturulacak görselin İngilizce promptunu yaz. 

Makale başlığı ve içeriği:
${title}
${content.substring(0, 1500)}

Prompt gereksinimleri:
- Makalenin temasına ve duygusuna uygun görsel
- Makale içeriğindeki ana mesajı yansıtan sembolik öğeler
- Kişisel gelişim ve farkındalık temasına uygun
- Sakin, huzurlu ve ilham verici atmosfer
- Profesyonel ve modern görünüm
- ÖNEMLİ: Görselde hiçbir yazı, metin, kelime, harf bulunmasın
- Sadece görsel öğeler: renkler, abstract şekiller, doğa, geometrik formlar
- Makale içeriğine uygun renk paleti ve kompozisyon
- Sadece prompt metnini döndür, açıklama ekleme`
        }
      ],
      temperature: 0.7,
      max_tokens: 150
    });

    const imagePrompt = analysisResponse.choices[0].message.content?.trim() || 
      `A serene and inspiring image representing personal development and mindfulness, with soft colors and peaceful atmosphere, digital art style`;

    console.log('🖼️ Generated DALL-E Prompt:', imagePrompt);

    // DALL-E ile görsel oluştur - yazısız garantisi için ek prefix
    const finalPrompt = `${imagePrompt}. IMPORTANT: No text, letters, words, or readable symbols anywhere in the image. Pure visual elements only.`;
    
    const imageResponse = await openai.images.generate({
      model: 'dall-e-3',
      prompt: finalPrompt,
      n: 1,
      size: '1024x1024',
      quality: 'standard',
      style: 'vivid'
    });

    const imageUrl = imageResponse.data?.[0]?.url;

    if (!imageUrl) {
      throw new Error('DALL-E görsel URL\'si alınamadı');
    }

    console.log('🔄 DALL-E Image Downloaded, saving to local storage...');

    // DALL-E görselini indir ve lokal olarak kaydet
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`DALL-E görsel indirme hatası: ${response.status}`);
    }
    
    const arrayBuffer = await response.arrayBuffer();
    const imageBuffer = Buffer.from(arrayBuffer);
    
    // Lokal dosya sistemi için gerekli modülleri import et
    const fs = await import('fs');
    const path = await import('path');
    
    const uploadsDir = path.join(process.cwd(), 'uploads', 'images');
    
    // uploads/images klasörünü oluştur
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    
    // Benzersiz dosya adı oluştur
    const timestamp = Date.now();
    const fileName = `dalle-${timestamp}.png`;
    const filePath = path.join(uploadsDir, fileName);
    
    // Görsel verisini dosyaya yaz
    fs.writeFileSync(filePath, imageBuffer);
    
    const localImageUrl = `/uploads/images/${fileName}`;

    console.log('✅ DALL-E Image Generated and Saved Locally:', localImageUrl);

    return {
      success: true,
      data: {
        imageUrl: localImageUrl,
        filePath: fileName,
        prompt: imagePrompt,
        model: 'dall-e-3',
        provider: 'openai',
        originalUrl: imageUrl
      }
    };

  } catch (error) {
    console.error('❌ DALL-E Image Generation Error:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('API key')) {
        return {
          success: false,
          message: 'OpenAI API anahtarı geçersiz veya eksik'
        };
      } else if (error.message.includes('quota') || error.message.includes('billing')) {
        return {
          success: false,
          message: 'OpenAI API kullanım kotası aşıldı veya faturalama sorunu'
        };
      } else if (error.message.includes('content_policy')) {
        return {
          success: false,
          message: 'İçerik politikası ihlali - farklı bir konu seçin'
        };
      } else if (error.message.includes('network') || error.message.includes('fetch')) {
        return {
          success: false,
          message: 'OpenAI API ile bağlantı kurulamadı'
        };
      }
      return {
        success: false,
        message: `DALL-E hatası: ${error.message}`
      };
    }
    
    return {
      success: false,
      message: 'DALL-E ile görsel oluşturma başarısız oldu'
    };
  }
}



export async function generateSuggestions(request: SuggestionsRequest) {
  const { content, contentType = 'article', language = 'Turkish' } = request;

  const prompt = `Aşağıdaki ${language} ${contentType} içeriği için 5 adet pratik öneri üret. Her öneri kısa ve uygulanabilir olsun:

${content}

Lütfen önerileri JSON array formatında dön:
["öneri 1", "öneri 2", "öneri 3", "öneri 4", "öneri 5"]`;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'Sen bir kişisel gelişim uzmanısın. Türkçe içerik önerileri üretirsin.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.8,
      max_tokens: 500
    });

    const result = JSON.parse(response.choices[0].message.content || '{"suggestions": []}');
    return result.suggestions || [];
  } catch (error) {
    console.error('Suggestions generation error:', error);
    return [
      'İçeriğinize somut örnekler ekleyin',
      'Okuyucuyla doğrudan konuşur gibi yazın',
      'Alt başlıklar kullanarak içeriği organize edin',
      'Uygulanabilir adımlar ekleyin',
      'Kişisel deneyimlerinizi paylaşın'
    ];
  }
}
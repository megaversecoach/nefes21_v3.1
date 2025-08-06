import OpenAI from "openai";

if (!process.env.OPENAI_API_KEY) {
  throw new Error("OPENAI_API_KEY environment variable must be set");
}

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AIConsultantRequest {
  message: string;
  context?: string;
  category?: 'mindfulness' | 'meditation' | 'personal-development' | 'spiritual-growth' | 'general';
}

export interface CodeGenerationRequest {
  prompt: string;
  language: string;
  framework?: string;
  description?: string;
}

export interface CodeReviewRequest {
  code: string;
  language: string;
  reviewType: 'security' | 'performance' | 'best-practices' | 'general';
}

export interface CodeExplanationRequest {
  code: string;
  language: string;
  level: 'beginner' | 'intermediate' | 'advanced';
}

export interface AIConsultantResponse {
  response: string;
  suggestions?: string[];
}

export class OpenAIService {
  async chatCompletion(messages: ChatMessage[]): Promise<string> {
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: messages,
        max_tokens: 1000,
        temperature: 0.7,
      });

      return response.choices[0]?.message?.content || "Üzgünüm, şu anda yanıt veremiyorum.";
    } catch (error) {
      console.error("OpenAI API Error:", error);
      throw new Error("AI servisi şu anda kullanılamıyor. Lütfen daha sonra tekrar deneyin.");
    }
  }

  async consultantChat(request: AIConsultantRequest): Promise<AIConsultantResponse> {
    const systemPrompt = this.getSystemPrompt(request.category);
    
    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: request.message }
    ];

    if (request.context) {
      messages.splice(1, 0, { 
        role: 'system', 
        content: `Kullanıcı bağlamı: ${request.context}` 
      });
    }

    try {
      const response = await this.chatCompletion(messages);
      const suggestions = await this.generateSuggestions(request.category);
      
      return {
        response,
        suggestions
      };
    } catch (error) {
      throw error;
    }
  }

  private getSystemPrompt(category?: string): string {
    const basePrompt = `Sen NEFES21 platformunun AI danışmanısın. Kişisel gelişim, farkındalık, mindfulness ve ruhsal büyüme konularında rehberlik yapıyorsun. 

Özelliklerin:
- Empatik ve destekleyici bir yaklaşım sergiliyorsun
- Türkçe dilinde profesyonel ama samimi bir dil kullanıyorsun
- Pratik öneriler ve egzersizler sunuyorsun
- NEFES21'deki kurslar, etkinlikler ve içeriklerden örnekler verebiliyorsun
- Kullanıcıların ruhsal yolculuklarında rehberlik ediyorsun

Yanıtların açık, anlaşılır ve eylem odaklı olmalı.`;

    const categoryPrompts = {
      'mindfulness': basePrompt + '\n\nÖzellikle mindfulness, şimdiki an farkındalığı ve meditasyon teknikleri konusunda uzmanlaşmışsın.',
      'meditation': basePrompt + '\n\nMeditasyon teknikleri, nefes çalışmaları ve zihinsel duruluk konularında derinleşmiş bilgin var.',
      'personal-development': basePrompt + '\n\nKişisel gelişim, hedef belirleme, motivasyon ve yaşam dengesi konularında rehberlik yapıyorsun.',
      'spiritual-growth': basePrompt + '\n\nRuhsal büyüme, iç yolculuk ve manevi farkındalık konularında derin anlayışın var.',
      'general': basePrompt
    };

    return categoryPrompts[category as keyof typeof categoryPrompts] || basePrompt;
  }

  private async generateSuggestions(category?: string): Promise<string[]> {
    const suggestionPrompts = {
      'mindfulness': [
        "5 dakikalık nefes egzersizi yapmak ister misin?",
        "Günlük mindfulness rutini oluşturmak için önerilere ihtiyacın var mı?",
        "Stresli anları fark etme teknikleri öğrenelim mi?"
      ],
      'meditation': [
        "Hangi meditasyon tekniği sana uygun olabilir?",
        "Meditasyon pratiğinde yaşadığın zorlukları konuşalım mı?",
        "Farklı meditasyon stillerini keşfetmek ister misin?"
      ],
      'personal-development': [
        "Hedeflerini netleştirmek için birlikte çalışalım mı?",
        "Günlük rutinlerini optimize etme konusunda yardım ister misin?",
        "Kendini geliştirme alanlarını keşfedelim mi?"
      ],
      'spiritual-growth': [
        "İç yolculuğunda seni nelerin destekleyebileceğini konuşalım mı?",
        "Ruhsal pratiğinde derinleşmek için öneriler ister misin?",
        "Yaşam amacını keşfetme yolculuğunda rehberlik edeyim mi?"
      ],
      'general': [
        "Hangi konuda daha fazla destek almak istersin?",
        "Bugünkü ruh halini değerlendirmek ister misin?",
        "Kişisel gelişim yolculuğunda önceliklerini konuşalım mı?"
      ]
    };

    return suggestionPrompts[category as keyof typeof suggestionPrompts] || suggestionPrompts.general;
  }

  async generateContentSummary(content: string): Promise<string> {
    const messages: ChatMessage[] = [
      {
        role: 'system',
        content: 'Sen bir içerik özeti uzmanısın. Kişisel gelişim ve farkındalık içeriklerini özetleyip ana noktalarını çıkarıyorsun.'
      },
      {
        role: 'user',
        content: `Bu içeriği özetle ve ana noktalarını listele:\n\n${content}`
      }
    ];

    return await this.chatCompletion(messages);
  }

  async generatePersonalizedRecommendations(userProfile: any): Promise<string[]> {
    const messages: ChatMessage[] = [
      {
        role: 'system',
        content: 'Sen NEFES21 platformu için kişiselleştirilmiş öneriler üreten bir AI asistanısın. Kullanıcı profiline göre kurslar, etkinlikler ve içerikler öneriyorsun.'
      },
      {
        role: 'user',
        content: `Bu kullanıcı profili için 5 kişiselleştirilmiş öneri oluştur: ${JSON.stringify(userProfile)}`
      }
    ];

    const response = await this.chatCompletion(messages);
    return response.split('\n').filter(line => line.trim().length > 0).slice(0, 5);
  }

  async enhanceCardContent(request: { content: string; targetWords: number; language: string }): Promise<string> {
    const messages: ChatMessage[] = [
      {
        role: 'system',
        content: `Sen Türkçe kişisel gelişim içerik uzmanısın. Kart içeriklerini geliştirip zenginleştiriyorsun. 
        
Görevin:
- Verilen içeriği tam olarak ${request.targetWords} kelimeye çıkar
- Ana mesajı ve ruhani tonu koru
- Pratik örnekler ve uygulamalar ekle
- İlham verici ve dönüştürücü bir dil kullan
- Türkçe dilinin güzelliklerini yansıt
- Kişisel gelişim ve farkındalık odaklı yaklaş`
      },
      {
        role: 'user',
        content: `Bu kışsel gelişim kartı içeriğini ${request.targetWords} kelimeye çıkar ve geliştir. Ana mesajı koruyarak daha detaylı, pratik ve ilham verici hale getir:

"${request.content}"

Lütfen tam olarak ${request.targetWords} kelime kullanarak bu içeriği genişlet. Pratik egzersizler, örnekler ve derin anlayışlar ekle.`
      }
    ];

    return await this.chatCompletion(messages);
  }



  // KODLAMA AI FONKSİYONLARI
  
  async generateCode(request: CodeGenerationRequest): Promise<string> {
    const systemPrompt = `Sen uzman bir yazılım geliştirici ve kod üreticisisin. 
    
Verilen talebe göre ${request.language} dilinde ${request.framework ? `${request.framework} framework'ü kullanarak` : ''} kod üretiyorsun.

Kurallar:
- Kod temiz, okunabilir ve best practice'lere uygun olmalı
- Açıklayıcı yorumlar ekle
- Hata kontrolü ve edge case'leri düşün
- Kodun nasıl çalıştığını kısaca açıkla`;

    const userPrompt = `${request.description ? `Açıklama: ${request.description}\n\n` : ''}Talep: ${request.prompt}`;

    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ];

    return await this.chatCompletion(messages);
  }

  async reviewCode(request: CodeReviewRequest): Promise<string> {
    const reviewTypeMap = {
      'security': 'güvenlik açıkları ve zafiyetler',
      'performance': 'performans optimizasyonları',
      'best-practices': 'best practice ve kod kalitesi',
      'general': 'genel kod kalitesi ve iyileştirmeler'
    };

    const systemPrompt = `Sen uzman bir kod inceleyicisi ve yazılım mimarısın. 
    
${request.language} kodunu ${reviewTypeMap[request.reviewType]} açısından inceliyorsun.

İnceleme kriterlerin:
- Kod kalitesi ve okunabilirlik
- Potansiyel hatalar ve buglar
- ${reviewTypeMap[request.reviewType]}
- İyileştirme önerileri
- Alternatif yaklaşımlar

Yanıtını şu formatta ver:
1. **Genel Değerlendirme**
2. **Tespit Edilen Sorunlar**
3. **İyileştirme Önerileri**
4. **Örnek Düzeltmeler** (gerekirse)`;

    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `İncelenecek ${request.language} kodu:\n\n\`\`\`${request.language}\n${request.code}\n\`\`\`` }
    ];

    return await this.chatCompletion(messages);
  }

  async explainCode(request: CodeExplanationRequest): Promise<string> {
    const levelMap = {
      'beginner': 'Yeni başlayan seviyesinde, temel programlama kavramlarını açıklayarak',
      'intermediate': 'Orta seviyede, teknik detaylara girerek',
      'advanced': 'İleri seviyede, derin teknik analiz yaparak'
    };

    const systemPrompt = `Sen eğitmen bir yazılım uzmanısın. 
    
${request.language} kodunu ${levelMap[request.level]} açıklıyorsun.

Açıklama stilin:
- Adım adım kod analizi
- Her satırın ne yaptığını açıkla
- Kullanılan kavramları tanımla
- Kodun genel mantığını ve algoritmasını açıkla
- ${request.level === 'beginner' ? 'Temel kavramları da açıkla' : ''}
- ${request.level === 'advanced' ? 'Algoritma karmaşıklığı ve optimizasyon fırsatlarını değerlendir' : ''}`;

    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `Açıklanacak ${request.language} kodu:\n\n\`\`\`${request.language}\n${request.code}\n\`\`\`` }
    ];

    return await this.chatCompletion(messages);
  }

  async debugCode(code: string, language: string, errorDescription?: string): Promise<string> {
    const systemPrompt = `Sen uzman bir debugging uzmanısın. 
    
${language} kodundaki hataları tespit edip çözüm öneriyorsun.

Debugging yaklaşımın:
- Hatanın muhtemel kaynaklarını analiz et
- Adım adım debug stratejisi öner
- Düzeltilmiş kod versiyonu sun
- Benzer hataları önleme yöntemleri öner`;

    const userPrompt = `${errorDescription ? `Hata açıklaması: ${errorDescription}\n\n` : ''}Debug edilecek ${language} kodu:\n\n\`\`\`${language}\n${code}\n\`\`\``;

    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ];

    return await this.chatCompletion(messages);
  }

  async optimizeCode(code: string, language: string, optimizationType: 'performance' | 'memory' | 'readability' | 'size' = 'performance'): Promise<string> {
    const optimizationMap = {
      'performance': 'performans optimizasyonu',
      'memory': 'bellek kullanımı optimizasyonu', 
      'readability': 'okunabilirlik ve kod kalitesi',
      'size': 'kod boyutu optimizasyonu'
    };

    const systemPrompt = `Sen kod optimizasyon uzmanısın.
    
${language} kodunu ${optimizationMap[optimizationType]} açısından optimize ediyorsun.

Optimizasyon yaklaşımın:
- Mevcut kodun analizi
- ${optimizationMap[optimizationType]} için iyileştirme noktaları
- Optimize edilmiş kod versiyonu
- Optimizasyonun avantaj ve dezavantajları
- Performans karşılaştırması (varsa)`;

    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `Optimize edilecek ${language} kodu:\n\n\`\`\`${language}\n${code}\n\`\`\`` }
    ];

    return await this.chatCompletion(messages);
  }
}

export const openAIService = new OpenAIService();
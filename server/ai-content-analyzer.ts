import OpenAI from 'openai';
import fs from 'fs';
import path from 'path';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

export interface AudioAnalysisResult {
  transcript: string;
  summary: string;
  description: string;
  keywords: string[];
  duration: number;
}

export interface AlbumAnalysisResult {
  title: string;
  description: string;
  mainTheme: string;
  keywords: string[];
  totalDuration: number;
}

export class AIContentAnalyzer {
  
  // Ses dosyasını Whisper ile yazıya çevir ve analiz et
  async analyzeAudioFile(filePath: string, fileName: string): Promise<AudioAnalysisResult> {
    try {
      console.log('🎵 AI analizi başlıyor:', fileName);
      
      // 1. Whisper ile transkripsiyon
      const audioFile = fs.createReadStream(filePath);
      const transcription = await openai.audio.transcriptions.create({
        file: audioFile,
        model: "whisper-1",
        language: "tr", // Türkçe
        response_format: "json"
      });

      const transcript = transcription.text;
      console.log('📝 Transkripsiyon tamamlandı, uzunluk:', transcript.length);

      // 2. İçerik analizi ve özet
      const analysisPrompt = `
Aşağıdaki Türkçe ses kaydının transkripsiyon metnini analiz et ve şunları üret:

TRANSKRIP: "${transcript}"

GÖREVLER:
1. Bu içeriğin ana temasını ve konusunu belirle
2. 300 karakter maksimum bir açıklama yaz (tam olarak bu içeriğe özgü olsun)
3. İçeriği en iyi anlatan 5 anahtar kelime belirle
4. Bu içeriğin hangi kişisel gelişim kategorisine ait olduğunu belirle

KURAL: Türkçe karakter kullan, kısa ve öz ol, içerik pazarlaması için uygun dil kullan.

JSON formatında yanıtla:
{
  "summary": "Ana konu özeti",
  "description": "300 karakter maks açıklama", 
  "keywords": ["kelime1", "kelime2", "kelime3", "kelime4", "kelime5"],
  "category": "kişisel gelişim kategorisi"
}`;

      const analysis = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system", 
            content: "Sen Türkçe kişisel gelişim içeriklerini analiz eden uzman bir AI'sın. Her zaman Türkçe yanıt verirsin."
          },
          { role: "user", content: analysisPrompt }
        ],
        response_format: { type: "json_object" },
        temperature: 0.3
      });

      const result = JSON.parse(analysis.choices[0].message.content || '{}');
      
      return {
        transcript,
        summary: result.summary || '',
        description: result.description || '',
        keywords: result.keywords || [],
        duration: transcription.duration || 0
      };

    } catch (error) {
      console.error('❌ AI analiz hatası:', error);
      throw new Error(`AI analizi başarısız: ${error.message}`);
    }
  }

  // Albüm/playlist için toplu analiz
  async analyzeAlbum(audioAnalyses: AudioAnalysisResult[], playlistName: string): Promise<AlbumAnalysisResult> {
    try {
      console.log('📚 Albüm analizi başlıyor:', playlistName);
      
      const allSummaries = audioAnalyses.map(a => a.summary).join('\n\n');
      const allKeywords = audioAnalyses.flatMap(a => a.keywords);
      const totalDuration = audioAnalyses.reduce((sum, a) => sum + a.duration, 0);

      const albumPrompt = `
Bu podcast albümü/serisindeki tüm içeriklerin özetlerini analiz et ve genel bir albüm açıklaması oluştur:

ALBÜM ADI: "${playlistName}"

İÇERİK ÖZETLERİ:
${allSummaries}

GÖREVLER:
1. Bu albümün ana temasını ve amacını belirle
2. 2000 karakter maksimum genel bir albüm açıklaması yaz
3. Albümü en iyi anlatan genel başlık öner
4. Bu albümün hedef kitlesini belirle

KURAL: Türkçe, profesyonel ama samimi dil kullan. Kişisel gelişim alanında pazarlama için uygun olsun.

JSON formatında yanıtla:
{
  "title": "Önerilen albüm başlığı",
  "description": "2000 karakter maks genel açıklama",
  "mainTheme": "Ana tema",
  "targetAudience": "Hedef kitle tanımı"
}`;

      const albumAnalysis = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "Sen Türkçe kişisel gelişim albümlerini analiz eden uzman bir AI'sın. Her zaman Türkçe yanıt verirsin."
          },
          { role: "user", content: albumPrompt }
        ],
        response_format: { type: "json_object" },
        temperature: 0.4
      });

      const result = JSON.parse(albumAnalysis.choices[0].message.content || '{}');
      
      return {
        title: result.title || playlistName,
        description: result.description || '',
        mainTheme: result.mainTheme || '',
        keywords: [...new Set(allKeywords)].slice(0, 10), // Benzersiz kelimeler, max 10
        totalDuration
      };

    } catch (error) {
      console.error('❌ Albüm analiz hatası:', error);
      throw new Error(`Albüm analizi başarısız: ${error.message}`);
    }
  }

  // Tekil dosya hızlı analizi (sadece açıklama)
  async quickAnalyzeFile(filePath: string): Promise<string> {
    try {
      const audioFile = fs.createReadStream(filePath);
      const transcription = await openai.audio.transcriptions.create({
        file: audioFile,
        model: "whisper-1",
        language: "tr",
        response_format: "text"
      });

      const quickPrompt = `
Bu ses kaydının içeriğini 300 karakter maksimumda özetle:

"${transcription}"

Türkçe, kısa ve çekici bir açıklama yaz. Kişisel gelişim içeriği için uygun olsun.`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "Sen kısa ve etkili Türkçe açıklamalar yazan bir AI'sın." },
          { role: "user", content: quickPrompt }
        ],
        max_tokens: 100,
        temperature: 0.3
      });

      return response.choices[0].message.content?.trim() || '';

    } catch (error) {
      console.error('❌ Hızlı analiz hatası:', error);
      return '';
    }
  }
}

export const aiContentAnalyzer = new AIContentAnalyzer();
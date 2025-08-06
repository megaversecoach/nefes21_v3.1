// NEFES21 Unified Platform - Database Seeding
import { db } from "./db";
import { users, categories, courses, events, blogPosts, contentArticles } from "@shared/schema";
import bcrypt from "bcrypt";

async function seedDatabase() {
  console.log('🌱 Starting database seeding...');

  try {
    // Create demo users
    const hashedPassword = await bcrypt.hash('123456', 10);
    
    const [adminUser] = await db.insert(users).values({
      email: 'admin@nefes21.com',
      passwordHash: hashedPassword,
      fullName: 'Platform Administrator',
      role: 'admin',
      isActive: true,
      emailVerified: true
    }).returning();

    const [authorUser] = await db.insert(users).values({
      email: 'author@nefes21.com',
      passwordHash: hashedPassword,
      fullName: 'Content Author',
      role: 'author',
      isActive: true,
      emailVerified: true
    }).returning();

    const [instructorUser] = await db.insert(users).values({
      email: 'instructor@nefes21.com',
      passwordHash: hashedPassword,
      fullName: 'Course Instructor',
      role: 'instructor',
      isActive: true,
      emailVerified: true
    }).returning();

    const [memberUser] = await db.insert(users).values({
      email: 'member@nefes21.com',
      passwordHash: hashedPassword,
      fullName: 'Platform Member',
      role: 'member',
      isActive: true,
      emailVerified: true
    }).returning();

    console.log('✅ Demo users created');

    // Create categories
    const [astroCategory] = await db.insert(categories).values({
      name: 'Astroloji',
      slug: 'astroloji',
      description: 'Astroloji ve burç analizi konuları'
    }).returning();

    const [numeroCategory] = await db.insert(categories).values({
      name: 'Numeroloji',
      slug: 'numeroloji',
      description: 'Sayıların gücü ve numeroloji analizleri'
    }).returning();

    const [energyCategory] = await db.insert(categories).values({
      name: 'Enerji Analizi',
      slug: 'enerji-analizi',
      description: 'Kişisel enerji ve çakra analizleri'
    }).returning();

    const [personalCategory] = await db.insert(categories).values({
      name: 'Kişisel Gelişim',
      slug: 'kisisel-gelisim',
      description: 'Kişisel gelişim ve motivasyon'
    }).returning();

    console.log('✅ Categories created');

    // Create demo courses
    await db.insert(courses).values([
      {
        title: 'Astroloji Temelleri',
        slug: 'astroloji-temelleri',
        description: 'Astrolojinin temel kavramları ve uygulama alanları',
        longDescription: 'Bu kursta astrolojinin temel kavramlarını öğrenecek, kendi doğum haritanızı okumayı öğreneceksiniz.',
        instructorId: instructorUser.id,
        categoryId: astroCategory.id,
        level: 'beginner',
        price: '299.00',
        durationHours: 8,
        status: 'published',
        isFeatured: true,
        tags: ['astroloji', 'burçlar', 'doğum haritası'],
        requirements: ['Astrolojiye ilgi duymak', 'Açık fikirli olmak'],
        whatYouLearn: ['Burçların özellikleri', 'Doğum haritası okuma', 'Gezegen etkileri']
      },
      {
        title: 'İleri Numeroloji Teknikleri',
        slug: 'ileri-numeroloji-teknikleri',
        description: 'Numerolojinin derinliklerine dalın ve profesyonel analiz yapın',
        longDescription: 'Bu kursta numerolojinin ileri tekniklerini öğrenecek, profesyonel analiz yapabileceksiniz.',
        instructorId: instructorUser.id,
        categoryId: numeroCategory.id,
        level: 'advanced',
        price: '499.00',
        durationHours: 12,
        status: 'published',
        isFeatured: true,
        tags: ['numeroloji', 'sayılar', 'analiz'],
        requirements: ['Temel numeroloji bilgisi', 'Matematik yeteneği'],
        whatYouLearn: ['İleri hesaplama teknikleri', 'Profesyonel analiz', 'Danışmanlık becerileri']
      },
      {
        title: 'Çakra Dengeleme ve Enerji Çalışması',
        slug: 'cakra-dengeleme-enerji-calismasi',
        description: 'Çakralarınızı dengeleyin ve enerji akışınızı optimize edin',
        longDescription: 'Bu kursta çakra sistemi hakkında derinlemesine bilgi edinecek ve enerji dengeleme teknikleri öğreneceksiniz.',
        instructorId: instructorUser.id,
        categoryId: energyCategory.id,
        level: 'intermediate',
        price: '399.00',
        durationHours: 10,
        status: 'published',
        tags: ['çakra', 'enerji', 'meditasyon'],
        requirements: ['Meditasyon deneyimi', 'Enerji çalışmasına açıklık'],
        whatYouLearn: ['7 çakra sistemi', 'Enerji dengeleme', 'Koruyucu teknikler']
      }
    ]);

    console.log('✅ Demo courses created');

    // Create demo events
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);

    await db.insert(events).values([
      {
        title: 'Yeni Ay Ritüeli - Canli Atölye',
        slug: 'yeni-ay-ritueli-canli-atolye',
        description: 'Yeni ayın enerjisi ile güçlü niyetler belirleyin',
        longDescription: 'Bu canlı atölyede yeni ayın güçlü enerjisi ile niyetlerinizi belirleyecek ve manifestasyon tekniklerini öğreneceksiniz.',
        instructorId: instructorUser.id,
        categoryId: astroCategory.id,
        eventType: 'live',
        price: '99.00',
        maxParticipants: 50,
        eventDate: nextWeek,
        durationMinutes: 90,
        status: 'scheduled',
        isFeatured: true,
        agenda: ['Yeni ay enerjisi', 'Niyet belirleme', 'Manifestasyon teknikleri', 'Soru-cevap'],
        tags: ['yeni ay', 'ritual', 'manifestasyon']
      },
      {
        title: 'Numeroloji ile Yaşam Yolu Keşfi',
        slug: 'numeroloji-yasam-yolu-kesfi',
        description: 'Numeroloji ile yaşam yolunuzu keşfedin',
        longDescription: 'Bu workshopta numeroloji kullanarak yaşam yolunuzu keşfedecek ve kaderinizi anlayacaksınız.',
        instructorId: instructorUser.id,
        categoryId: numeroCategory.id,
        eventType: 'workshop',
        price: '149.00',
        maxParticipants: 30,
        eventDate: nextMonth,
        durationMinutes: 120,
        status: 'scheduled',
        agenda: ['Numeroloji temelleri', 'Yaşam yolu hesaplama', 'Kişisel analiz', 'Gelecek planlaması'],
        tags: ['numeroloji', 'yaşam yolu', 'kader']
      }
    ]);

    console.log('✅ Demo events created');

    // Create demo blog posts
    await db.insert(blogPosts).values([
      {
        title: '2025 Astroloji Tahminleri: Bu Yıl Sizi Neler Bekliyor?',
        slug: '2025-astroloji-tahminleri',
        excerpt: '2025 yılının astrolojik enerjileri ve burçlar üzerindeki etkileri hakkında detaylı analiz.',
        content: `
# 2025 Astroloji Tahminleri

2025 yılı astrolojik açıdan çok önemli bir yıl olacak. Jupiter'in Gemini'ye geçişi...

## Koç Burcu (21 Mart - 19 Nisan)
Bu yıl sizin için yeni başlangıçlar yılı olacak...

## Boğa Burcu (20 Nisan - 20 Mayıs)
Mali konularda büyük fırsatlar sizi bekliyor...

*Bu tahminler genel astrolojik hareketlere dayalıdır. Kişisel analiz için doğum haritanızı incelettirmenizi öneririz.*
        `,
        authorId: authorUser.id,
        categoryId: astroCategory.id,
        status: 'published',
        isFeatured: true,
        readingTime: 5,
        tags: ['2025', 'astroloji', 'tahminler', 'burçlar'],
        seoTitle: '2025 Astroloji Tahminleri - Tüm Burçlar için Yıllık Analiz',
        seoDescription: '2025 yılının astrolojik enerjileri ve tüm burçlar için detaylı tahminler. Jupiter, Saturn ve diğer gezegen hareketlerinin etkileri.',
        publishedAt: new Date()
      },
      {
        title: 'Numeroloji ile Yaşam Yolunuzu Keşfedin',
        slug: 'numeroloji-yasam-yolu-kesfi',
        excerpt: 'Doğum tarihinizden yaşam yolunuzu hesaplama ve yorumlama rehberi.',
        content: `
# Numeroloji ile Yaşam Yolunuzu Keşfedin

Numeroloji, sayıların gücünü kullanarak yaşamımızdaki desenleri anlamamızı sağlayan antik bir bilimdir...

## Yaşam Yolu Sayısı Nasıl Hesaplanır?

Doğum tarihinizi tek haneli bir sayıya indirgeyerek yaşam yolu sayınızı bulabilirsiniz...

### Örnek Hesaplama
15/07/1990 doğumlu bir kişi için:
1+5 = 6
0+7 = 7  
1+9+9+0 = 19 → 1+9 = 10 → 1+0 = 1
6+7+1 = 14 → 1+4 = 5

Bu kişinin yaşam yolu sayısı 5'tir.
        `,
        authorId: authorUser.id,
        categoryId: numeroCategory.id,
        status: 'published',
        readingTime: 7,
        tags: ['numeroloji', 'yaşam yolu', 'hesaplama'],
        seoTitle: 'Numeroloji ile Yaşam Yolunuzu Keşfedin - Detaylı Rehber',
        seoDescription: 'Numeroloji kullanarak yaşam yolu sayınızı hesaplama ve yorumlama. Adım adım rehber ve örnekler.',
        publishedAt: new Date()
      }
    ]);

    console.log('✅ Demo blog posts created');

    // Create demo content articles for author panel
    await db.insert(contentArticles).values([
      {
        title: 'Yeni Başlayanlar için Astroloji Rehberi',
        content: `Bu yazıda astrolojinin temellerini öğreneceksiniz. Burçlar, gezegenler ve evler hakkında bilgi edineceksiniz.`,
        authorId: authorUser.id,
        categoryId: astroCategory.id,
        mediaType: 'text',
        status: 'published',
        tags: ['astroloji', 'temel', 'rehber']
      },
      {
        title: 'Çakra Meditasyonu Rehberi',
        content: `Bu ses kaydında çakra dengeleme meditasyonu yapacağız. Rahat bir pozisyonda oturun ve beni takip edin.`,
        authorId: authorUser.id,
        categoryId: energyCategory.id,
        mediaType: 'audio',
        externalMediaUrl: 'https://example.com/chakra-meditation.mp3',
        status: 'published',
        tags: ['çakra', 'meditasyon', 'ses']
      },
      {
        title: 'Numeroloji Hesaplama Video Dersi',
        content: `Bu videoda numeroloji hesaplamalarını adım adım göstereceğim. İzleyerek öğrenebilirsiniz.`,
        authorId: authorUser.id,
        categoryId: numeroCategory.id,
        mediaType: 'video',
        externalMediaUrl: 'https://youtube.com/watch?v=example',
        status: 'draft',
        tags: ['numeroloji', 'video', 'ders']
      }
    ]);

    console.log('✅ Demo content articles created');

    console.log('🎉 Database seeding completed successfully!');
    console.log('\n📝 Demo login credentials:');
    console.log('Admin: admin@nefes21.com / 123456');
    console.log('Author: author@nefes21.com / 123456');
    console.log('Instructor: instructor@nefes21.com / 123456');
    console.log('Member: member@nefes21.com / 123456');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  }
}

// Run seeding if called directly
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

if (process.argv[1] === __filename) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

export { seedDatabase };
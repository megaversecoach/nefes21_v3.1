// NEFES21 Unified Platform - Advanced Storage Layer
import { db, pool } from "./db";
import { 
  users, courses, events, blogPosts, mediaItems, courseEnrollments, eventRegistrations,
  contentArticles, personalAnalyses, notifications, userSubscriptions, fileUploads,
  categories, courseModules, comments, contentLikes, userProgress, userComments, siteImages,
  storeProducts, storeProductReviews, storeAnnouncements, decks, deckLayouts, kgtvMailList,
  nefes21comEbultenUsers, blogTopics, aiBackups, mediaProgress, mediaRatings, userPlaylists, playlistItems,
  type User, type Course, type Event, type BlogPost, type MediaItem, type InsertMediaItem, type ContentArticle,
  type PersonalAnalysis, type Category, type CourseModule, type Notification,
  type UserComment, type InsertUserComment, type SiteImage, type InsertSiteImage,
  type StoreProduct, type InsertStoreProduct, type StoreProductReview, type InsertStoreProductReview,
  type StoreAnnouncement, type InsertStoreAnnouncement, type Deck, type InsertDeck,
  type DeckLayout, type InsertDeckLayout, type KgtvMailList, type InsertKgtvMailList,
  type InsertUser, type InsertCourse, type InsertEvent, type InsertBlogPost, 
  type InsertContentArticle, type InsertPersonalAnalysis, nefes21PremiumUsers,
  type Nefes21PremiumUser, type InsertNefes21PremiumUser, nefes21V2Users,
  type Nefes21V2User, type InsertNefes21V2User, type Nefes21comEbultenUser, type InsertNefes21comEbultenUser,
  type BlogTopic, type InsertBlogTopic, contentLanguages,
  type ContentLanguage, type InsertContentLanguage, translationJobs, authorNotifications,
  type TranslationJob, type InsertTranslationJob, type AuthorNotification, type InsertAuthorNotification,
  membershipPackages, userMigrationLog, type MembershipPackage, type InsertMembershipPackage,
  type UserMigrationLog, type InsertUserMigrationLog
} from "@shared/schema";
import { eq, desc, like, and, or, count, sql, asc, ilike, lt, gt, isNotNull } from "drizzle-orm";
import bcrypt from "bcrypt";

export interface IStorage {
  // Advanced User Management
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, updates: Partial<User>): Promise<User>;
  getAllUsers(filters?: { role?: string; isActive?: boolean }): Promise<User[]>;
  getUserStats(): Promise<{ totalUsers: number; activeUsers: number; newUsersToday: number }>;
  
  // Course Management
  getCourses(filters?: { categoryId?: number; level?: string; status?: string }): Promise<Course[]>;
  getCourse(id: number): Promise<Course | undefined>;
  getCourseBySlug(slug: string): Promise<Course | undefined>;
  createCourse(course: InsertCourse): Promise<Course>;
  updateCourse(id: number, updates: Partial<Course>): Promise<void>;
  getFeaturedCourses(): Promise<Course[]>;
  getCoursesByInstructor(instructorId: number): Promise<Course[]>;
  
  // Event Management
  getEvents(filters?: { categoryId?: number; eventType?: string; status?: string }): Promise<Event[]>;
  getEvent(id: number): Promise<Event | undefined>;
  getEventBySlug(slug: string): Promise<Event | undefined>;
  createEvent(event: InsertEvent): Promise<Event>;
  updateEvent(id: number, updates: Partial<Event>): Promise<void>;
  getUpcomingEvents(): Promise<Event[]>;
  getLiveEvents(): Promise<Event[]>;
  
  // Content Management
  getContentArticles(authorId?: number): Promise<ContentArticle[]>;
  getContentArticlesByAuthor(authorId: number, filters?: { filter?: string; search?: string }): Promise<ContentArticle[]>;
  getContentArticle(id: number): Promise<ContentArticle | undefined>;
  getContentArticleBySlug(slug: string): Promise<ContentArticle | undefined>;
  createContentArticle(article: InsertContentArticle): Promise<ContentArticle>;
  updateContentArticle(id: number, updates: Partial<ContentArticle>): Promise<void>;
  deleteContentArticle(id: number): Promise<void>;
  
  // Blog Management
  getBlogPosts(filters?: { authorId?: number; categoryId?: number; status?: string }): Promise<BlogPost[]>;
  getBlogPost(id: number): Promise<BlogPost | undefined>;
  getBlogPostBySlug(slug: string): Promise<BlogPost | undefined>;
  createBlogPost(post: InsertBlogPost): Promise<BlogPost>;
  updateBlogPost(id: number, updates: Partial<BlogPost>): Promise<void>;
  
  // Media Management
  getMediaItems(filters?: { authorId?: number; mediaType?: string; excludePodcasts?: boolean }): Promise<MediaItem[]>;
  getMediaItem(id: number): Promise<MediaItem | undefined>;
  getMediaById(id: number): Promise<MediaItem | undefined>;
  createMediaItem(item: any): Promise<MediaItem>;
  updateMediaItem(id: number, updates: Partial<MediaItem>): Promise<MediaItem | null>;
  deleteMediaItem(id: number): Promise<void>;
  
  // Personal Analysis
  getPersonalAnalyses(userId?: number): Promise<PersonalAnalysis[]>;
  getPersonalAnalysis(id: number): Promise<PersonalAnalysis | undefined>;
  createPersonalAnalysis(analysis: InsertPersonalAnalysis): Promise<PersonalAnalysis>;
  updatePersonalAnalysis(id: number, updates: Partial<PersonalAnalysis>): Promise<void>;

  // Project Management (for file uploads)
  getAllProjects(): Promise<any[]>;
  createProject(project: any): Promise<any>;
  
  // Categories
  getCategories(): Promise<Category[]>;
  getCategory(id: number): Promise<Category | undefined>;
  createCategory(category: any): Promise<Category>;
  
  // Enrollments & Registrations
  enrollInCourse(userId: number, courseId: number): Promise<void>;
  registerForEvent(userId: number, eventId: number): Promise<void>;
  getUserEnrollments(userId: number): Promise<any[]>;
  getUserRegistrations(userId: number): Promise<any[]>;
  
  // Notifications
  getNotifications(userId: number): Promise<Notification[]>;
  createNotification(notification: any): Promise<Notification>;
  markNotificationAsRead(id: number): Promise<void>;
  
  // Analytics & Progress
  getUserProgress(userId: number, contentType?: string): Promise<any[]>;
  updateUserProgress(userId: number, contentType: string, contentId: number, data: any): Promise<void>;
  getContentLikes(contentType: string, contentId: number): Promise<number>;
  toggleContentLike(userId: number, contentType: string, contentId: number): Promise<void>;
  
  // Comments
  getComments(contentType: string, contentId: number): Promise<any[]>;
  createComment(comment: any): Promise<any>;
  
  // User Comments (Site-wide testimonials)
  getUserComments(status?: string): Promise<UserComment[]>;
  createUserComment(comment: InsertUserComment): Promise<UserComment>;
  updateUserCommentStatus(id: number, status: string, approvedBy?: number): Promise<void>;
  
  // Site Images Management
  getAllSiteImages(): Promise<SiteImage[]>;
  getSiteImagesByPage(pageName: string): Promise<SiteImage[]>;
  getSiteImage(id: number): Promise<SiteImage | undefined>;
  createSiteImage(image: InsertSiteImage): Promise<SiteImage>;
  updateSiteImage(id: number, updates: Partial<SiteImage>): Promise<SiteImage>;
  deleteSiteImage(id: number): Promise<void>;
  
  // File Management
  saveFileUpload(file: any): Promise<any>;
  getFileUploads(userId?: number): Promise<any[]>;
  createFileUpload(fileData: any): Promise<any>;
  getUserFiles(userId: number, type?: string, page?: number, limit?: number): Promise<any[]>;
  deleteFileUpload(id: number): Promise<void>;
  
  // Dashboard Statistics
  getDashboardStats(userId?: number): Promise<{
    totalCourses: number;
    totalEvents: number;
    totalUsers: number;
    totalEnrollments: number;
    recentActivity: any[];
  }>;

  // Deck operations
  getAllDecks(): Promise<Deck[]>;
  getDeckById(id: number): Promise<Deck | undefined>;
  createDeck(deck: InsertDeck): Promise<Deck>;
  updateDeck(id: number, deck: Partial<Deck>): Promise<Deck | undefined>;
  deleteDeck(id: number): Promise<boolean>;

  // Deck Layout operations
  getDeckLayouts(deckId: number): Promise<DeckLayout[]>;
  getDeckLayoutById(id: number): Promise<DeckLayout | undefined>;
  getRandomDeckLayout(deckId: number): Promise<DeckLayout | undefined>;
  createDeckLayout(layout: InsertDeckLayout): Promise<DeckLayout>;
  updateDeckLayout(id: number, layout: Partial<DeckLayout>): Promise<DeckLayout | undefined>;
  deleteDeckLayout(id: number): Promise<boolean>;

  // KGTV Mail List operations
  getKgtvMailList(filters?: { 
    search?: string; 
    emailSent?: boolean; 
    isActive?: boolean; 
    limit?: number; 
    offset?: number; 
  }): Promise<KgtvMailList[]>;
  getKgtvMailListById(id: number): Promise<KgtvMailList | undefined>;
  getKgtvMailListByEmail(email: string): Promise<KgtvMailList | undefined>;
  createKgtvMailListEntry(entry: InsertKgtvMailList): Promise<KgtvMailList>;
  updateKgtvMailListEntry(id: number, entry: Partial<KgtvMailList>): Promise<KgtvMailList | undefined>;
  deleteKgtvMailListEntry(id: number): Promise<boolean>;
  getKgtvMailListStats(): Promise<{
    totalEmails: number;
    emailsSent: number;
    activeEmails: number;
    validEmails: number;
    invalidEmails: number;
  }>;
  markEmailAsSent(id: number): Promise<boolean>;
  bulkMarkEmailsAsSent(ids: number[]): Promise<number>;

  // Translation Jobs Management
  getTranslationJobs(authorId: number): Promise<TranslationJob[]>;
  getTranslationJob(id: number): Promise<TranslationJob | undefined>;
  createTranslationJob(job: InsertTranslationJob): Promise<TranslationJob>;
  updateTranslationJob(id: number, updates: Partial<TranslationJob>): Promise<void>;
  getActiveTranslationJob(authorId: number, jobType: string): Promise<TranslationJob | undefined>;

  // Author Notifications Management
  getAuthorNotifications(authorId: number, filters?: { isRead?: boolean; actionRequired?: boolean }): Promise<AuthorNotification[]>;
  getAuthorNotification(id: number): Promise<AuthorNotification | undefined>;
  createAuthorNotification(notification: InsertAuthorNotification): Promise<AuthorNotification>;
  updateAuthorNotification(id: number, updates: Partial<AuthorNotification>): Promise<void>;
  markNotificationAsRead(id: number): Promise<void>;
  markNotificationActionCompleted(id: number): Promise<void>;
  getUnreadNotificationCount(authorId: number): Promise<number>;

  // NEFES21 Premium Users operations (tamamen ayrı sistem)
  getNefes21PremiumUsers(filters?: { 
    search?: string; 
    emailSent?: boolean; 
    isActive?: boolean; 
    limit?: number; 
    offset?: number; 
  }): Promise<Nefes21PremiumUser[]>;
  getNefes21PremiumUserById(id: number): Promise<Nefes21PremiumUser | undefined>;
  getNefes21PremiumUserByEmail(email: string): Promise<Nefes21PremiumUser | undefined>;
  createNefes21PremiumUser(user: InsertNefes21PremiumUser): Promise<Nefes21PremiumUser>;
  updateNefes21PremiumUser(id: number, updates: Partial<Nefes21PremiumUser>): Promise<void>;
  deleteNefes21PremiumUser(id: number): Promise<void>;
  getNefes21PremiumUserStats(): Promise<{ 
    totalUsers: number; 
    sentEmails: number; 
    activeUsers: number; 
    validEmails: number;
    invalidEmails: number;
  }>;

  // NEFES21 v2 Users operations (yeni CSV import sistemi)
  getNefes21V2Users(filters?: { 
    search?: string; 
    emailSent?: boolean; 
    isActive?: boolean; 
    limit?: number; 
    offset?: number; 
  }): Promise<Nefes21V2User[]>;
  getNefes21V2UserById(id: number): Promise<Nefes21V2User | undefined>;
  getNefes21V2UserByEmail(email: string): Promise<Nefes21V2User | undefined>;
  createNefes21V2User(user: InsertNefes21V2User): Promise<Nefes21V2User>;
  updateNefes21V2User(id: number, updates: Partial<Nefes21V2User>): Promise<void>;
  deleteNefes21V2User(id: number): Promise<void>;
  getNefes21V2UserStats(): Promise<{ 
    totalUsers: number; 
    sentEmails: number; 
    activeUsers: number; 
    validEmails: number;
    invalidEmails: number;
  }>;

  // Nefes21com E-bülten Management
  getNefes21comEbultenUsers(filters?: { search?: string; isActive?: boolean; emailVerified?: boolean; limit?: number; offset?: number }): Promise<{ users: Nefes21comEbultenUser[]; total: number }>;
  getNefes21comEbultenUserStats(): Promise<{ total: number; active: number; inactive: number; verified: number; unverified: number; recentSignups: number }>;
  createNefes21comEbultenUser(user: InsertNefes21comEbultenUser): Promise<Nefes21comEbultenUser>;
  updateNefes21comEbultenUser(id: number, updates: Partial<Nefes21comEbultenUser>): Promise<void>;
  bulkUpdateNefes21comEbultenUsers(userIds: number[], updates: Partial<Nefes21comEbultenUser>): Promise<void>;

  // Blog Topics operations - Duygular odaklı konu başlıkları
  getBlogTopics(filters?: { category?: string; isActive?: boolean }): Promise<BlogTopic[]>;
  getBlogTopicById(id: number): Promise<BlogTopic | undefined>;
  getBlogTopicByTitle(title: string): Promise<BlogTopic | undefined>;
  createBlogTopic(topic: InsertBlogTopic): Promise<BlogTopic>;
  updateBlogTopic(id: number, updates: Partial<BlogTopic>): Promise<BlogTopic | undefined>;
  deleteBlogTopic(id: number): Promise<boolean>;
  updateBlogTopicArticleCount(id: number, count: number): Promise<void>;
  updateAllBlogTopicArticleCounts(): Promise<void>;
  getBlogTopicStats(): Promise<{
    totalTopics: number;
    totalArticles: number;
    topicsByCategory: { category: string; count: number }[];
  }>;
  
  // Content Languages operations - Dil algılama ve yönetimi
  getContentLanguages(filters?: { isActive?: boolean }): Promise<ContentLanguage[]>;
  updateLanguageArticleCount(languageId: number, count: number): Promise<void>;
  getContentLanguageByCode(code: string): Promise<ContentLanguage | undefined>;
  createContentLanguage(language: InsertContentLanguage): Promise<ContentLanguage>;

  // AI Backup operations - Güvenlik sistemi
  getAIBackups(authorId: number): Promise<any[]>;
  createAIBackup(backup: any): Promise<any>;
  restoreAIBackup(uuid: string, authorId: number): Promise<any>;
  deleteAIBackup(uuid: string, authorId: number): Promise<boolean>;

  // Media Progress methods
  saveMediaProgress(progressData: any): Promise<any>;
  getMediaProgress(userId: number, mediaId: number): Promise<any>;
  getAllMediaProgress(userId: number): Promise<any[]>;
  
  // Media Rating methods (1-5 stars)
  saveMediaRating(ratingData: any): Promise<any>;
  getMediaRating(userId: number, mediaId: number): Promise<any>;
  
  // Playlist methods
  getUserPlaylists(userId: number): Promise<any[]>;
  createPlaylist(playlistData: any): Promise<any>;
  addToPlaylist(itemData: any, userId: number): Promise<any>;
  removeFromPlaylist(playlistId: number, mediaId: number, userId: number): Promise<void>;
  getPlaylistItems(playlistId: number, userId: number): Promise<any[]>;
}

export class DatabaseStorage implements IStorage {
  // User Management
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(user: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(user.passwordHash, 10);
    const [newUser] = await db.insert(users).values({
      ...user,
      passwordHash: hashedPassword
    }).returning();
    return newUser;
  }

  async updateUser(id: number, updates: Partial<User>): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set({
        ...updates,
        updatedAt: new Date()
      })
      .where(eq(users.id, id))
      .returning();
    
    return updatedUser;
  }

  async getAllUsers(filters?: { role?: string; isActive?: boolean }): Promise<User[]> {
    let query = db.select().from(users);
    
    if (filters?.role) {
      query = query.where(eq(users.role, filters.role as any));
    }
    if (filters?.isActive !== undefined) {
      query = query.where(eq(users.isActive, filters.isActive));
    }
    
    return await query.orderBy(desc(users.createdAt));
  }

  async getUserStats(): Promise<{ totalUsers: number; activeUsers: number; newUsersToday: number }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const [totalUsersResult] = await db.select({ count: count() }).from(users);
    const [activeUsersResult] = await db.select({ count: count() }).from(users).where(eq(users.isActive, true));
    const [newUsersResult] = await db.select({ count: count() }).from(users).where(sql`created_at >= ${today}`);
    
    return {
      totalUsers: totalUsersResult.count,
      activeUsers: activeUsersResult.count,
      newUsersToday: newUsersResult.count
    };
  }

  // Course Management
  async getCourses(filters?: { categoryId?: number; level?: string; status?: string }): Promise<Course[]> {
    let query = db.select().from(courses);
    
    const conditions = [];
    if (filters?.categoryId) conditions.push(eq(courses.categoryId, filters.categoryId));
    if (filters?.level) conditions.push(eq(courses.level, filters.level as any));
    if (filters?.status) conditions.push(eq(courses.status, filters.status as any));
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }
    
    return await query.orderBy(desc(courses.createdAt));
  }

  async getCourse(id: number): Promise<Course | undefined> {
    const [course] = await db.select().from(courses).where(eq(courses.id, id));
    return course;
  }

  async getCourseBySlug(slug: string): Promise<Course | undefined> {
    const [course] = await db.select().from(courses).where(eq(courses.slug, slug));
    return course;
  }

  async createCourse(course: InsertCourse): Promise<Course> {
    const [newCourse] = await db.insert(courses).values(course).returning();
    return newCourse;
  }

  async updateCourse(id: number, updates: Partial<Course>): Promise<void> {
    await db.update(courses).set(updates).where(eq(courses.id, id));
  }

  async getFeaturedCourses(): Promise<Course[]> {
    return await db.select().from(courses)
      .where(and(eq(courses.isFeatured, true), eq(courses.status, 'published')))
      .orderBy(desc(courses.createdAt))
      .limit(6);
  }

  async getCoursesByInstructor(instructorId: number): Promise<Course[]> {
    return await db.select().from(courses)
      .where(eq(courses.instructorId, instructorId))
      .orderBy(desc(courses.createdAt));
  }

  // Event Management
  async getEvents(filters?: { categoryId?: number; eventType?: string; status?: string }): Promise<Event[]> {
    let query = db.select().from(events);
    
    const conditions = [];
    if (filters?.categoryId) conditions.push(eq(events.categoryId, filters.categoryId));
    if (filters?.eventType) conditions.push(eq(events.eventType, filters.eventType as any));
    if (filters?.status) conditions.push(eq(events.status, filters.status as any));
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }
    
    // Featured etkinlikleri ilk sıraya al, sonra tarihe göre sırala
    return await query.orderBy(desc(events.isFeatured), asc(events.date));
  }

  async getEvent(id: number): Promise<Event | undefined> {
    const [event] = await db.select().from(events).where(eq(events.id, id));
    return event;
  }

  async getEventBySlug(slug: string): Promise<Event | undefined> {
    const [event] = await db.select().from(events).where(eq(events.slug, slug));
    return event;
  }

  async createEvent(event: InsertEvent): Promise<Event> {
    const [newEvent] = await db.insert(events).values(event).returning();
    return newEvent;
  }

  async updateEvent(id: number, updates: Partial<Event>): Promise<Event> {
    const [updatedEvent] = await db.update(events).set(updates).where(eq(events.id, id)).returning();
    return updatedEvent;
  }

  async getUpcomingEvents(): Promise<Event[]> {
    const now = new Date();
    return await db.select().from(events)
      .where(and(sql`date > ${now.toISOString().split('T')[0]}`, eq(events.status, 'scheduled')))
      .orderBy(asc(events.date))
      .limit(10);
  }

  async getLiveEvents(): Promise<Event[]> {
    return await db.select().from(events)
      .where(eq(events.status, 'live'))
      .orderBy(asc(events.eventDate));
  }

  // Content Articles Management
  async getContentArticles(authorId?: number): Promise<ContentArticle[]> {
    let query = db.select().from(contentArticles);
    
    if (authorId) {
      query = query.where(eq(contentArticles.authorId, authorId));
    }
    
    return await query.orderBy(desc(contentArticles.createdAt));
  }

  async getContentArticlesByAuthor(authorId: number, filters?: { filter?: string; search?: string; language?: string }): Promise<ContentArticle[]> {
    // GÜVENLIK: Sadece belirtilen authorId'ye ait makaleler getirilir - başka yazarlar karışmaz
    const conditions = [eq(contentArticles.authorId, authorId)];
    
    console.log('🔍 getContentArticlesByAuthor çağrıldı - Author ID:', authorId);
    console.log('🔍 Filters:', filters);
    
    if (filters?.filter && filters.filter !== 'all' && filters.filter !== 'Tümü') {
      // Map frontend filter values to database enum values
      let dbFilterValue = filters.filter.toLowerCase();
      if (dbFilterValue === 'text') dbFilterValue = 'text';
      else if (dbFilterValue === 'video') dbFilterValue = 'video'; 
      else if (dbFilterValue === 'podcast') dbFilterValue = 'audio';
      else if (dbFilterValue === 'playlist') dbFilterValue = 'playlist';
      
      conditions.push(eq(contentArticles.mediaType, dbFilterValue as any));
      console.log('🔍 Media type filter applied:', dbFilterValue);
    }
    
    if (filters?.search) {
      conditions.push(ilike(contentArticles.title, `%${filters.search}%`));
      console.log('🔍 Search filter applied:', filters.search);
    }
    
    if (filters?.language && filters.language !== 'all') {
      // CRITICAL FIX: Database stores mixed formats - "tr" for Turkish but full names for others
      // Frontend sends full names (Turkish, English, etc.)
      const frontendToDbMapping: Record<string, string> = {
        'Turkish': 'tr',      // Special case: Turkish stored as 'tr' 
        'English': 'English',  // All others stored as full names
        'German': 'German',
        'Dutch': 'Dutch', 
        'French': 'French',
        'Arabic': 'Arabic',
        'Azerbaijani': 'Azerbaijani',
        'Spanish': 'Spanish',
        'Italian': 'Italian',
        'Japanese': 'Japanese',
        'Russian': 'Russian',
        'Portuguese': 'Portuguese',
        'Chinese': 'Chinese',
        'Korean': 'Korean',
        'Hindi': 'Hindi',
        'Polish': 'Polish',
        'Swahili': 'Swahili',
        'Yoruba': 'Yoruba',
        'Zulu': 'Zulu',
        'Amharic': 'Amharic',
        'Hausa': 'Hausa',
        'Kazakh': 'Kazakh',
        'Kyrgyz': 'Kyrgyz',
        'Uzbek': 'Uzbek',
        'Turkmen': 'Turkmen',
        'Tatar': 'Tatar',
        'Bashkir': 'Bashkir',
        'Yakut': 'Yakut',
        'Bengali': 'Bengali',
        'Indonesian': 'Indonesian',
        'Urdu': 'Urdu',
        'Punjabi': 'Punjabi',
        'Pashto': 'Pashto',
        'Dari': 'Dari',
        'Persian': 'Persian',
        'Kurdish': 'Kurdish'
      };
      
      const dbLanguageValue = frontendToDbMapping[filters.language] || filters.language;
      
      conditions.push(eq(contentArticles.language, dbLanguageValue));
      console.log('🔍 Language filter applied:', filters.language, '→ DB value:', dbLanguageValue);
    }
    
    try {
      const results = await db.select().from(contentArticles)
        .where(and(...conditions))
        .orderBy(desc(contentArticles.createdAt));
        
      console.log('✅ Sonuç: Author ID', authorId, 'için', results.length, 'makale bulundu');
      
      // DEBUG: İlk 3 makale için read_time değerlerini logla
      if (results.length > 0) {
        results.slice(0, 3).forEach((article, idx) => {
          console.log(`📊 STORAGE DEBUG [${idx + 1}]: "${article.title?.substring(0, 30)}..." → read_time: ${article.readTime}, mediaType: ${article.mediaType}, language: ${article.language}`);
        });
      } else {
        console.log('❌ NO RESULTS - Testing without filters...');
        // Test raw query without filters
        const testResults = await db.select().from(contentArticles).where(eq(contentArticles.authorId, authorId)).limit(3);
        console.log('❌ Raw query result count:', testResults.length);
        if (testResults.length > 0) {
          console.log('❌ First raw result:', testResults[0].title, 'Language:', testResults[0].language);
        }
      }
      
      return results;
    } catch (error) {
      console.error('❌ Database query error:', error);
      return [];
    }
  }

  async getContentArticle(id: number): Promise<ContentArticle | undefined> {
    const [article] = await db.select().from(contentArticles).where(eq(contentArticles.id, id));
    return article;
  }

  async getContentArticleBySlug(slug: string): Promise<ContentArticle | undefined> {
    const [article] = await db.select().from(contentArticles).where(eq(contentArticles.slug, slug));
    return article;
  }

  async createContentArticle(article: InsertContentArticle): Promise<ContentArticle> {
    const [newArticle] = await db.insert(contentArticles).values(article).returning();
    return newArticle;
  }

  async updateContentArticle(id: number, updates: Partial<ContentArticle>): Promise<void> {
    await db.update(contentArticles).set(updates).where(eq(contentArticles.id, id));
  }

  async deleteContentArticle(id: number): Promise<void> {
    await db.delete(contentArticles).where(eq(contentArticles.id, id));
  }

  // Blog Management
  async getBlogPosts(filters?: { authorId?: number; categoryId?: number; status?: string }): Promise<BlogPost[]> {
    let query = db.select().from(blogPosts);
    
    const conditions = [];
    if (filters?.authorId) conditions.push(eq(blogPosts.authorId, filters.authorId));
    if (filters?.categoryId) conditions.push(eq(blogPosts.categoryId, filters.categoryId));
    if (filters?.status) conditions.push(eq(blogPosts.status, filters.status as any));
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }
    
    return await query.orderBy(desc(blogPosts.createdAt));
  }

  async getBlogPost(id: number): Promise<BlogPost | undefined> {
    const [post] = await db.select().from(blogPosts).where(eq(blogPosts.id, id));
    return post;
  }

  async getBlogPostBySlug(slug: string): Promise<BlogPost | undefined> {
    const [post] = await db.select().from(blogPosts).where(eq(blogPosts.slug, slug));
    return post;
  }

  async createBlogPost(post: InsertBlogPost): Promise<BlogPost> {
    const [newPost] = await db.insert(blogPosts).values(post).returning();
    return newPost;
  }

  async updateBlogPost(id: number, updates: Partial<BlogPost>): Promise<void> {
    await db.update(blogPosts).set(updates).where(eq(blogPosts.id, id));
  }

  // Media Management
  async getMediaItems(filters?: { authorId?: number; mediaType?: string; excludePodcasts?: boolean }): Promise<MediaItem[]> {
    let query = db.select({
      id: mediaItems.id,
      uuid: mediaItems.uuid,
      contentId: mediaItems.contentId, // BUG FIX: Adding missing contentId field
      title: mediaItems.title,
      description: mediaItems.description,
      authorId: mediaItems.authorId,
      categoryId: mediaItems.categoryId,
      mediaType: mediaItems.mediaType,
      fileUrl: mediaItems.fileUrl,
      thumbnailUrl: mediaItems.thumbnailUrl,
      playerBackgroundUrl: mediaItems.playerBackgroundUrl, // Added missing field
      durationSeconds: mediaItems.durationSeconds,
      fileSizeMb: mediaItems.fileSizeMb,
      status: mediaItems.status,
      isFeatured: mediaItems.isFeatured,
      isActive: mediaItems.isActive,
      targetAgeGroup: mediaItems.targetAgeGroup,
      viewsCount: mediaItems.viewsCount,
      likesCount: mediaItems.likesCount,
      subscriptionLevel: mediaItems.subscriptionLevel,
      tags: mediaItems.tags,
      albumName: mediaItems.albumName, // Added albumName for series grouping
      episodeNumber: mediaItems.episodeNumber, // Added episode number
      episodePriority: mediaItems.episodePriority, // Added priority for manual ordering
      aiAnalyzed: mediaItems.aiAnalyzed,
      aiSummary: mediaItems.aiSummary,
      aiTranscript: mediaItems.aiTranscript,
      primaryCategoryId: mediaItems.primaryCategoryId,
      secondaryCategoryIds: mediaItems.secondaryCategoryIds,
      createdAt: mediaItems.createdAt,
      updatedAt: mediaItems.updatedAt,
      // Author bilgisini join ile al
      author: {
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        profileImage: users.profileImage
      }
    }).from(mediaItems)
    .leftJoin(users, eq(mediaItems.authorId, users.id));
    
    const conditions = [];
    if (filters?.authorId) conditions.push(eq(mediaItems.authorId, filters.authorId));
    if (filters?.mediaType) conditions.push(eq(mediaItems.mediaType, filters.mediaType as any));
    // Exclude podcasts if requested (to prevent duplication with podcast-series endpoint)
    if (filters?.excludePodcasts) {
      conditions.push(sql`${mediaItems.mediaType} != 'audio'`);
    }
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }
    
    return await query.orderBy(desc(mediaItems.createdAt));
  }

  // 🔢 PRIORITY SORTING: Get media items by album with intelligent ordering
  async getMediaItemsByAlbum(albumName: string): Promise<MediaItem[]> {
    const items = await db.select({
      id: mediaItems.id,
      uuid: mediaItems.uuid,
      contentId: mediaItems.contentId,
      title: mediaItems.title,
      description: mediaItems.description,
      authorId: mediaItems.authorId,
      categoryId: mediaItems.categoryId,
      mediaType: mediaItems.mediaType,
      fileUrl: mediaItems.fileUrl,
      thumbnailUrl: mediaItems.thumbnailUrl,
      playerBackgroundUrl: mediaItems.playerBackgroundUrl,
      durationSeconds: mediaItems.durationSeconds,
      fileSizeMb: mediaItems.fileSizeMb,
      status: mediaItems.status,
      isFeatured: mediaItems.isFeatured,
      isActive: mediaItems.isActive,
      targetAgeGroup: mediaItems.targetAgeGroup,
      viewsCount: mediaItems.viewsCount,
      likesCount: mediaItems.likesCount,
      subscriptionLevel: mediaItems.subscriptionLevel,
      tags: mediaItems.tags,
      albumName: mediaItems.albumName,
      episodeNumber: mediaItems.episodeNumber,
      episodePriority: mediaItems.episodePriority,
      aiAnalyzed: mediaItems.aiAnalyzed,
      aiSummary: mediaItems.aiSummary,
      aiTranscript: mediaItems.aiTranscript,
      primaryCategoryId: mediaItems.primaryCategoryId,
      secondaryCategoryIds: mediaItems.secondaryCategoryIds,
      createdAt: mediaItems.createdAt,
      updatedAt: mediaItems.updatedAt,
      author: {
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        profileImage: users.profileImage
      }
    }).from(mediaItems)
    .leftJoin(users, eq(mediaItems.authorId, users.id))
    .where(eq(mediaItems.albumName, albumName));

    // 🔢 SMART SORTING: Priority first, then episode number, then creation date
    return items.sort((a, b) => {
      // Priority first - if either has priority, use it
      if (a.episodePriority !== null && b.episodePriority !== null) {
        return a.episodePriority - b.episodePriority;
      }
      if (a.episodePriority !== null) return -1;
      if (b.episodePriority !== null) return 1;
      
      // Then episode number (filename-based)
      if (a.episodeNumber !== null && b.episodeNumber !== null) {
        return a.episodeNumber - b.episodeNumber;
      }
      if (a.episodeNumber !== null) return -1;
      if (b.episodeNumber !== null) return 1;
      
      // Finally creation date
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });
  }

  async getMediaItem(id: number): Promise<MediaItem | undefined> {
    console.log(`🔍 getMediaItem called with ID: ${id}`);
    try {
      console.log(`🔍 Executing direct query for media ID: ${id}`);
      const [item] = await db.select().from(mediaItems).where(eq(mediaItems.id, id));
      console.log(`🔍 Direct query result:`, item ? `Found: ${item.title}` : 'Not found');
      return item;
    } catch (error) {
      console.error(`❌ Error in getMediaItem for ID ${id}:`, error);
      return undefined;
    }
  }

  async getMediaById(id: number): Promise<MediaItem | undefined> {
    console.log(`🔍 getMediaById called with ID: ${id}`);
    const result = await this.getMediaItem(id);
    console.log(`🔍 getMediaById result:`, result ? 'Found' : 'Not found');
    return result;
  }

  async createMediaItem(item: InsertMediaItem): Promise<MediaItem> {
    const [newItem] = await db.insert(mediaItems).values(item).returning();
    return newItem;
  }

  async updateMediaItem(id: number, updates: Partial<MediaItem>): Promise<MediaItem | null> {
    console.log('🔧 UPDATE DEBUG - Before update:', { 
      id, 
      updateKeys: Object.keys(updates),
      updateValues: updates 
    });
    
    try {
      const result = await db.update(mediaItems)
        .set(updates)
        .where(eq(mediaItems.id, id))
        .returning();
      
      console.log('🔧 UPDATE DEBUG - Result:', { 
        hasResult: !!result,
        resultLength: result?.length,
        firstItem: result?.[0] ? 'Item returned' : 'No item',
        updatedTitle: result?.[0]?.title
      });
      
      if (result && result.length > 0) {
        console.log('🔧 UPDATE DEBUG - Update successful, returning updated item');
        return result[0];
      }
      
      console.log('🔧 UPDATE DEBUG - No rows affected or no result');
      return null;
    } catch (error) {
      console.error('🔧 UPDATE DEBUG - Database error:', error);
      throw error;
    }
  }

  async deleteMediaItem(id: number): Promise<void> {
    await db.delete(mediaItems).where(eq(mediaItems.id, id));
  }

  // Get podcast series grouped by albumName
  async getPodcastSeries(authorId?: number): Promise<any[]> {
    let query = db.select({
      albumName: mediaItems.albumName,
      title: sql<string>`COALESCE(max(${mediaItems.title}), 'Untitled Series')`.as('series_title'), // Use actual title with fallback
      episodes: sql<number>`count(*)`.as('episode_count'),
      totalDuration: sql<number>`sum(${mediaItems.durationSeconds})`.as('total_duration'),
      thumbnailUrl: sql<string>`min(${mediaItems.thumbnailUrl})`.as('thumbnail_url'), // Use first episode's thumbnail
      playerBackgroundUrl: sql<string>`min(${mediaItems.playerBackgroundUrl})`.as('player_background_url'),
      authorId: mediaItems.authorId,
      createdAt: sql<Date>`min(${mediaItems.createdAt})`.as('created_at'),
      // Get author info with subquery
      author: {
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        profileImage: users.profileImage
      }
    })
    .from(mediaItems)
    .leftJoin(users, eq(mediaItems.authorId, users.id))
    .where(and(
      eq(mediaItems.mediaType, 'audio'), // Only audio files
      isNotNull(mediaItems.albumName), // Must have album name
      ...(authorId ? [eq(mediaItems.authorId, authorId)] : [])
    ))
    .groupBy(mediaItems.albumName, mediaItems.authorId, users.id, users.fullName, users.email, users.profileImage)
    .orderBy(sql`min(${mediaItems.createdAt}) desc`);

    return await query;
  }

  // Get episodes for a specific podcast series
  async getPodcastEpisodes(albumName: string, authorId?: number): Promise<MediaItem[]> {
    let query = db.select()
      .from(mediaItems)
      .leftJoin(users, eq(mediaItems.authorId, users.id))
      .where(and(
        eq(mediaItems.albumName, albumName),
        eq(mediaItems.mediaType, 'audio'),
        ...(authorId ? [eq(mediaItems.authorId, authorId)] : [])
      ))
      .orderBy(asc(mediaItems.episodeNumber));

    return await query;
  }

  // Delete entire podcast series
  async deletePodcastSeries(albumName: string, userId: number): Promise<void> {
    console.log('🗑️ Deleting podcast series:', albumName, 'by user:', userId);
    
    // First verify that all episodes belong to the user
    const episodes = await db.select()
      .from(mediaItems)
      .where(and(
        eq(mediaItems.albumName, albumName),
        eq(mediaItems.authorId, userId)
      ));
    
    console.log('🗑️ Found', episodes.length, 'episodes to delete');
    
    if (episodes.length === 0) {
      throw new Error('No episodes found or user not authorized');
    }
    
    // Delete all episodes in the series
    await db.delete(mediaItems)
      .where(and(
        eq(mediaItems.albumName, albumName),
        eq(mediaItems.authorId, userId)
      ));
      
    console.log('✅ Deleted', episodes.length, 'episodes from series:', albumName);
  }

  // Personal Analysis
  async getPersonalAnalyses(userId?: number): Promise<PersonalAnalysis[]> {
    let query = db.select().from(personalAnalyses);
    
    if (userId) {
      query = query.where(eq(personalAnalyses.userId, userId));
    }
    
    return await query.orderBy(desc(personalAnalyses.createdAt));
  }

  async getPersonalAnalysis(id: number): Promise<PersonalAnalysis | undefined> {
    const [analysis] = await db.select().from(personalAnalyses).where(eq(personalAnalyses.id, id));
    return analysis;
  }

  async createPersonalAnalysis(analysis: InsertPersonalAnalysis): Promise<PersonalAnalysis> {
    const [newAnalysis] = await db.insert(personalAnalyses).values(analysis).returning();
    return newAnalysis;
  }

  async updatePersonalAnalysis(id: number, updates: Partial<PersonalAnalysis>): Promise<void> {
    await db.update(personalAnalyses).set(updates).where(eq(personalAnalyses.id, id));
  }

  // Categories
  async getCategories(): Promise<Category[]> {
    return await db.select().from(categories).where(eq(categories.isActive, true));
  }

  async getCategory(id: number): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.id, id));
    return category;
  }

  async createCategory(category: any): Promise<Category> {
    const [newCategory] = await db.insert(categories).values(category).returning();
    return newCategory;
  }

  // Enrollments & Registrations
  async enrollInCourse(userId: number, courseId: number): Promise<void> {
    await db.insert(courseEnrollments).values({ userId, courseId });
  }

  async registerForEvent(userId: number, eventId: number): Promise<void> {
    await db.insert(eventRegistrations).values({ userId, eventId });
  }

  async getUserEnrollments(userId: number): Promise<any[]> {
    return await db.select().from(courseEnrollments).where(eq(courseEnrollments.userId, userId));
  }

  async getUserRegistrations(userId: number): Promise<any[]> {
    return await db.select().from(eventRegistrations).where(eq(eventRegistrations.userId, userId));
  }

  // Notifications
  async getNotifications(userId: number): Promise<Notification[]> {
    return await db.select().from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt));
  }

  async createNotification(notification: any): Promise<Notification> {
    const [newNotification] = await db.insert(notifications).values(notification).returning();
    return newNotification;
  }

  async markNotificationAsRead(id: number): Promise<void> {
    await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id));
  }

  // Analytics & Progress - Placeholder implementations
  async getUserProgress(userId: number, contentType?: string): Promise<any[]> {
    let query = db.select().from(userProgress).where(eq(userProgress.userId, userId));
    
    if (contentType) {
      query = query.where(and(eq(userProgress.userId, userId), eq(userProgress.contentType, contentType)));
    }
    
    return await query;
  }

  async updateUserProgress(userId: number, contentType: string, contentId: number, data: any): Promise<void> {
    // Implementation for progress tracking
  }

  async getContentLikes(contentType: string, contentId: number): Promise<number> {
    const [result] = await db.select({ count: count() })
      .from(contentLikes)
      .where(and(eq(contentLikes.contentType, contentType), eq(contentLikes.contentId, contentId)));
    return result.count;
  }

  async toggleContentLike(userId: number, contentType: string, contentId: number): Promise<void> {
    // Implementation for like toggle
  }

  // Comments
  async getComments(contentType: string, contentId: number): Promise<any[]> {
    return await db.select().from(comments)
      .where(and(eq(comments.contentType, contentType), eq(comments.contentId, contentId)))
      .orderBy(desc(comments.createdAt));
  }

  async createComment(comment: any): Promise<any> {
    const [newComment] = await db.insert(comments).values(comment).returning();
    return newComment;
  }

  // File Management
  async saveFileUpload(file: any): Promise<any> {
    const [newFile] = await db.insert(fileUploads).values(file).returning();
    return newFile;
  }

  async getFileUploads(userId?: number): Promise<any[]> {
    let query = db.select().from(fileUploads);
    
    if (userId) {
      query = query.where(eq(fileUploads.uploadedBy, userId));
    }
    
    return await query.orderBy(desc(fileUploads.createdAt));
  }

  async createFileUpload(fileData: any): Promise<any> {
    const [fileRecord] = await db.insert(fileUploads).values({
      uploadedBy: fileData.userId,
      originalFilename: fileData.originalName,
      filename: fileData.fileName,
      filePath: fileData.filePath,
      fileUrl: fileData.fileUrl,
      fileSize: fileData.fileSize,
      mimeType: fileData.mimeType,
      uploadType: fileData.uploadType || 'general'
    }).returning();
    
    return fileRecord;
  }

  async getUserFiles(userId: number, type?: string, page = 1, limit = 20): Promise<any[]> {
    let query = db.select().from(fileUploads).where(eq(fileUploads.uploadedBy, userId));
    
    if (type) {
      query = query.where(eq(fileUploads.uploadType, type));
    }
    
    const offset = (page - 1) * limit;
    return await query
      .orderBy(desc(fileUploads.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async deleteFileUpload(id: number): Promise<void> {
    await db.delete(fileUploads).where(eq(fileUploads.id, id));
  }

  // Dashboard Statistics
  async getDashboardStats(userId?: number): Promise<{
    totalCourses: number;
    totalEvents: number;
    totalUsers: number;
    totalEnrollments: number;
    recentActivity: any[];
  }> {
    const [coursesCount] = await db.select({ count: count() }).from(courses);
    const [eventsCount] = await db.select({ count: count() }).from(events);
    const [usersCount] = await db.select({ count: count() }).from(users);
    const [enrollmentsCount] = await db.select({ count: count() }).from(courseEnrollments);
    
    return {
      totalCourses: coursesCount.count,
      totalEvents: eventsCount.count,
      totalUsers: usersCount.count,
      totalEnrollments: enrollmentsCount.count,
      recentActivity: [] // Placeholder for recent activity
    };
  }

  // ==================== MEMBERSHIP PACKAGES ====================

  async getMembershipPackages(): Promise<MembershipPackage[]> {
    return await db.select().from(membershipPackages).where(eq(membershipPackages.isActive, true));
  }

  async createMembershipPackage(data: InsertMembershipPackage): Promise<MembershipPackage> {
    const [pkg] = await db.insert(membershipPackages).values(data).returning();
    return pkg;
  }

  // ==================== USER MIGRATION ====================

  async createMigrationLog(data: InsertUserMigrationLog): Promise<UserMigrationLog> {
    const [log] = await db.insert(userMigrationLog).values(data).returning();
    return log;
  }

  async updateMigrationLog(batchId: string, updates: Partial<UserMigrationLog>): Promise<void> {
    await db.update(userMigrationLog)
      .set(updates)
      .where(eq(userMigrationLog.batchId, batchId));
  }

  async getMigrationLogs(): Promise<UserMigrationLog[]> {
    return await db.select().from(userMigrationLog).orderBy(userMigrationLog.startedAt);
  }

  async bulkCreateUsers(userData: InsertUser[]): Promise<User[]> {
    const insertedUsers = [];
    
    for (const userInfo of userData) {
      try {
        // Check if user already exists by email
        const existingUser = await db.select()
          .from(users)
          .where(eq(users.email, userInfo.email))
          .limit(1);

        if (existingUser.length === 0) {
          const [newUser] = await db.insert(users).values(userInfo).returning();
          insertedUsers.push(newUser);
        }
      } catch (error) {
        console.error('Error inserting user:', userInfo.email, error);
      }
    }
    
    return insertedUsers;
  }



  // ==================== USER COMMENTS ====================

  async createUserComment(data: InsertUserComment): Promise<UserComment> {
    const [comment] = await db.insert(userComments).values(data).returning();
    return comment;
  }

  async getUserComments(durum?: string): Promise<UserComment[]> {
    const query = db.select().from(userComments);
    
    if (durum) {
      query.where(eq(userComments.durum, durum));
    }
    
    return await query.orderBy(desc(userComments.eklemeTarihi));
  }

  async getApprovedUserComments(): Promise<UserComment[]> {
    return await db.select()
      .from(userComments)
      .where(eq(userComments.durum, 'onaylandi'))
      .orderBy(desc(userComments.onayTarihi));
  }

  async updateUserCommentStatus(
    commentId: number, 
    durum: string, 
    adminId?: number
  ): Promise<void> {
    const updateData: any = { durum };
    
    if (durum === 'onaylandi') {
      updateData.onayTarihi = new Date();
      if (adminId) {
        updateData.onaylayanAdmin = adminId;
      }
    }
    
    await db.update(userComments)
      .set(updateData)
      .where(eq(userComments.id, commentId));
  }

  async deleteUserComment(commentId: number): Promise<void> {
    await db.delete(userComments).where(eq(userComments.id, commentId));
  }

  // User Comments Implementation (using existing table structure)
  async getUserComments(status?: string): Promise<any[]> {
    if (status === 'approved') {
      return await db.select()
        .from(userComments)
        .where(eq(userComments.durum, 'onaylandi'))
        .orderBy(desc(userComments.eklemeTarihi));
    } else if (status) {
      const durumMap: any = {
        'pending': 'bekliyor',
        'approved': 'onaylandi', 
        'rejected': 'reddedildi'
      };
      return await db.select()
        .from(userComments)
        .where(eq(userComments.durum, durumMap[status] || status))
        .orderBy(desc(userComments.eklemeTarihi));
    }
    
    return await db.select()
      .from(userComments)
      .orderBy(desc(userComments.eklemeTarihi));
  }

  async createUserComment(commentData: any): Promise<any> {
    // Masked name oluşturma: "Ayşe B." formatı
    const maskedName = `${commentData.firstName} ${commentData.lastName.charAt(0).toUpperCase()}.`;
    
    // Get user IP from request
    const userIp = commentData.userIp || '127.0.0.1';
    const userEmail = commentData.userEmail || '';
    
    const [newComment] = await db.insert(userComments).values({
      adSoyadMaskeli: maskedName,
      meslek: commentData.profession,
      yorum: commentData.commentText,
      rating: commentData.rating || 5,
      durum: 'bekliyor',
      userEmail,
      userIp,
      eklemeTarihi: new Date()
    }).returning();
    
    return newComment;
  }

  async updateUserCommentStatus(id: number, status: string, approvedBy?: number): Promise<void> {
    const durumMap: any = {
      'pending': 'bekliyor',
      'approved': 'onaylandi',
      'rejected': 'reddedildi'
    };
    
    const updateData: any = { 
      durum: durumMap[status] || status
    };
    
    if (status === 'approved') {
      updateData.onayTarihi = new Date();
      if (approvedBy) {
        updateData.onaylayanAdmin = approvedBy;
      }
    }
    
    await db.update(userComments)
      .set(updateData)
      .where(eq(userComments.id, id));
  }

  async getUserCommentStats(): Promise<{
    total: number;
    pending: number;
    approved: number;
    rejected: number;
  }> {
    const [totalCount] = await db.select({ count: count() }).from(userComments);
    const [pendingCount] = await db.select({ count: count() })
      .from(userComments)
      .where(eq(userComments.durum, 'bekliyor'));
    const [approvedCount] = await db.select({ count: count() })
      .from(userComments)
      .where(eq(userComments.durum, 'onaylandi'));
    const [rejectedCount] = await db.select({ count: count() })
      .from(userComments)
      .where(eq(userComments.durum, 'reddedildi'));

    return {
      total: totalCount.count,
      pending: pendingCount.count,
      approved: approvedCount.count,
      rejected: rejectedCount.count
    };
  }

  // ==================== STORE MANAGEMENT ====================

  async getStoreProducts(categoryFilter?: string): Promise<StoreProduct[]> {
    const query = db.select().from(storeProducts).where(eq(storeProducts.isActive, true));
    
    if (categoryFilter) {
      query.where(and(eq(storeProducts.isActive, true), eq(storeProducts.category, categoryFilter)));
    }
    
    return await query.orderBy(desc(storeProducts.createdAt));
  }

  async getStoreProduct(id: number): Promise<StoreProduct | undefined> {
    const [product] = await db.select().from(storeProducts).where(eq(storeProducts.id, id));
    return product;
  }

  async createStoreProduct(data: InsertStoreProduct): Promise<StoreProduct> {
    const [product] = await db.insert(storeProducts).values(data).returning();
    return product;
  }

  async updateStoreProduct(id: number, updates: Partial<StoreProduct>): Promise<void> {
    await db.update(storeProducts)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(storeProducts.id, id));
  }

  async deleteStoreProduct(id: number): Promise<void> {
    await db.update(storeProducts)
      .set({ isActive: false })
      .where(eq(storeProducts.id, id));
  }

  async searchStoreProducts(searchTerm: string): Promise<StoreProduct[]> {
    return await db.select()
      .from(storeProducts)
      .where(
        and(
          eq(storeProducts.isActive, true),
          or(
            ilike(storeProducts.title, `%${searchTerm}%`),
            ilike(storeProducts.description, `%${searchTerm}%`)
          )
        )
      )
      .orderBy(desc(storeProducts.createdAt));
  }

  // Store Product Reviews
  async getProductReviews(productId: number, approvedOnly = true): Promise<StoreProductReview[]> {
    const query = db.select().from(storeProductReviews).where(eq(storeProductReviews.productId, productId));
    
    if (approvedOnly) {
      query.where(and(eq(storeProductReviews.productId, productId), eq(storeProductReviews.isApproved, true)));
    }
    
    return await query.orderBy(desc(storeProductReviews.createdAt));
  }

  async createProductReview(data: InsertStoreProductReview): Promise<StoreProductReview> {
    const [review] = await db.insert(storeProductReviews).values(data).returning();
    return review;
  }

  async approveProductReview(reviewId: number, adminId: number): Promise<void> {
    await db.update(storeProductReviews)
      .set({ 
        isApproved: true, 
        approvedAt: new Date(),
        approvedBy: adminId 
      })
      .where(eq(storeProductReviews.id, reviewId));
  }

  async deleteProductReview(reviewId: number): Promise<void> {
    await db.delete(storeProductReviews).where(eq(storeProductReviews.id, reviewId));
  }

  async getAllProductReviews(): Promise<StoreProductReview[]> {
    return await db.select().from(storeProductReviews).orderBy(desc(storeProductReviews.createdAt));
  }

  // Store Announcements
  async createStoreAnnouncement(data: InsertStoreAnnouncement): Promise<StoreAnnouncement> {
    const [announcement] = await db.insert(storeAnnouncements).values(data).returning();
    return announcement;
  }

  async getStoreAnnouncements(): Promise<StoreAnnouncement[]> {
    return await db.select().from(storeAnnouncements).orderBy(desc(storeAnnouncements.createdAt));
  }

  async markAnnouncementSent(announcementId: number, recipientCount: number): Promise<void> {
    await db.update(storeAnnouncements)
      .set({ 
        sentAt: new Date(),
        recipientCount 
      })
      .where(eq(storeAnnouncements.id, announcementId));
  }

  // ==================== MEDIA PROGRESS TRACKING ====================

  async getMediaProgress(userId: number, mediaId: number): Promise<any | null> {
    try {
      const [progress] = await db.select()
        .from(mediaProgress)
        .where(and(
          eq(mediaProgress.userId, userId),
          eq(mediaProgress.mediaId, mediaId)
        ))
        .orderBy(desc(mediaProgress.lastPlayedAt))
        .limit(1);
      
      return progress || null;
    } catch (error) {
      console.error('Error fetching media progress:', error);
      return null;
    }
  }

  async saveMediaProgress(progressData: any): Promise<any> {
    try {
      // Check if progress already exists
      const existingProgress = await this.getMediaProgress(progressData.userId, progressData.mediaId);
      
      if (existingProgress) {
        // Update existing progress
        const [updated] = await db.update(mediaProgress)
          .set({
            progressSeconds: progressData.progressSeconds,
            totalDurationSeconds: progressData.totalDurationSeconds,
            completedPercentage: progressData.completedPercentage,
            playbackSpeed: progressData.playbackSpeed,
            isCompleted: progressData.completedPercentage >= 95,
            lastPlayedAt: new Date(),
            totalPlayTimeMinutes: (existingProgress.totalPlayTimeMinutes || 0) + 1,
            playCount: (existingProgress.playCount || 0) + 1,
            updatedAt: new Date()
          })
          .where(and(
            eq(mediaProgress.userId, progressData.userId),
            eq(mediaProgress.mediaId, progressData.mediaId)
          ))
          .returning();
        
        return updated;
      } else {
        // Create new progress entry
        const [newProgress] = await db.insert(mediaProgress)
          .values({
            userId: progressData.userId,
            mediaId: progressData.mediaId,
            progressSeconds: progressData.progressSeconds,
            totalDurationSeconds: progressData.totalDurationSeconds,
            completedPercentage: progressData.completedPercentage,
            playbackSpeed: progressData.playbackSpeed,
            isCompleted: progressData.completedPercentage >= 95,
            lastPlayedAt: new Date(),
            totalPlayTimeMinutes: 1,
            playCount: 1,
            skipCount: 0,
            favoriteTimestamps: [],
            notes: null,
            createdAt: new Date(),
            updatedAt: new Date()
          })
          .returning();
        
        return newProgress;
      }
    } catch (error) {
      console.error('Error saving media progress:', error);
      throw error;
    }
  }

  async getAllMediaProgress(userId: number): Promise<any[]> {
    try {
      return await db.select()
        .from(mediaProgress)
        .where(eq(mediaProgress.userId, userId))
        .orderBy(desc(mediaProgress.lastPlayedAt));
    } catch (error) {
      console.error('Error fetching all media progress:', error);
      return [];
    }
  }

  async getMediaProgressStats(userId: number): Promise<{
    totalWatchTime: number;
    completedMedia: number;
    inProgressMedia: number;
    favoriteCount: number;
  }> {
    try {
      const userProgress = await this.getAllMediaProgress(userId);
      
      const totalWatchTime = userProgress.reduce((sum, p) => sum + (p.totalPlayTimeMinutes || 0), 0);
      const completedMedia = userProgress.filter(p => p.isCompleted).length;
      const inProgressMedia = userProgress.filter(p => !p.isCompleted && p.progressSeconds > 0).length;
      const favoriteCount = userProgress.filter(p => p.favoriteTimestamps && p.favoriteTimestamps.length > 0).length;
      
      return {
        totalWatchTime,
        completedMedia,
        inProgressMedia,
        favoriteCount
      };
    } catch (error) {
      console.error('Error fetching media progress stats:', error);
      return {
        totalWatchTime: 0,
        completedMedia: 0,
        inProgressMedia: 0,
        favoriteCount: 0
      };
    }
  }

  // ==================== SITE IMAGES MANAGEMENT ====================
  
  async getAllSiteImages(): Promise<SiteImage[]> {
    return await db.select()
      .from(siteImages)
      .where(eq(siteImages.isActive, true))
      .orderBy(desc(siteImages.createdAt));
  }

  async getSiteImagesByPage(pageName: string): Promise<SiteImage[]> {
    return await db.select()
      .from(siteImages)
      .where(and(eq(siteImages.pageName, pageName), eq(siteImages.isActive, true)))
      .orderBy(desc(siteImages.createdAt));
  }

  async getSiteImage(id: number): Promise<SiteImage | undefined> {
    const [image] = await db.select()
      .from(siteImages)
      .where(eq(siteImages.id, id));
    return image;
  }

  async createSiteImage(image: InsertSiteImage): Promise<SiteImage> {
    const [newImage] = await db.insert(siteImages)
      .values({
        ...image,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .returning();
    return newImage;
  }

  async updateSiteImage(id: number, updates: Partial<SiteImage>): Promise<SiteImage> {
    const [updatedImage] = await db.update(siteImages)
      .set({
        ...updates,
        updatedAt: new Date()
      })
      .where(eq(siteImages.id, id))
      .returning();
    return updatedImage;
  }

  async deleteSiteImage(id: number): Promise<void> {
    await db.delete(siteImages).where(eq(siteImages.id, id));
  }

  // ==================== DECK MANAGEMENT ====================
  
  async getAllDecks(): Promise<Deck[]> {
    try {
      const result = await pool.query(`
        SELECT * FROM decks 
        WHERE is_public = true 
        ORDER BY id ASC
      `);
      return result.rows;
    } catch (error) {
      console.error('Error in getAllDecks:', error);
      throw error;
    }
  }

  async getDeckById(id: number): Promise<Deck | undefined> {
    const [deck] = await db.select()
      .from(decks)
      .where(eq(decks.id, id));
    return deck;
  }

  async createDeck(deck: InsertDeck): Promise<Deck> {
    const [newDeck] = await db.insert(decks)
      .values(deck)
      .returning();
    return newDeck;
  }

  async updateDeck(id: number, deck: Partial<Deck>): Promise<Deck | undefined> {
    const [updatedDeck] = await db.update(decks)
      .set(deck)
      .where(eq(decks.id, id))
      .returning();
    return updatedDeck;
  }

  async deleteDeck(id: number): Promise<boolean> {
    const result = await db.delete(decks).where(eq(decks.id, id));
    return true;
  }

  // Deck Layout operations
  async getDeckLayouts(deckId: number): Promise<DeckLayout[]> {
    return await db.select()
      .from(deckLayouts)
      .where(eq(deckLayouts.deckId, deckId))
      .orderBy(asc(deckLayouts.cardId));
  }

  async getDeckLayoutById(id: number): Promise<DeckLayout | undefined> {
    const [layout] = await db.select()
      .from(deckLayouts)
      .where(eq(deckLayouts.id, id));
    return layout;
  }

  async getRandomDeckLayout(deckId: number): Promise<DeckLayout | undefined> {
    const layouts = await db.select()
      .from(deckLayouts)
      .where(eq(deckLayouts.deckId, deckId));
    
    if (layouts.length === 0) return undefined;
    
    const randomIndex = Math.floor(Math.random() * layouts.length);
    return layouts[randomIndex];
  }

  async createDeckLayout(layout: InsertDeckLayout): Promise<DeckLayout> {
    const [newLayout] = await db.insert(deckLayouts)
      .values({
        ...layout,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .returning();
    return newLayout;
  }

  async updateDeckLayout(id: number, layout: Partial<DeckLayout>): Promise<DeckLayout | undefined> {
    const [updatedLayout] = await db.update(deckLayouts)
      .set({
        ...layout,
        updatedAt: new Date()
      })
      .where(eq(deckLayouts.id, id))
      .returning();
    return updatedLayout;
  }

  async deleteDeckLayout(id: number): Promise<boolean> {
    await db.delete(deckLayouts).where(eq(deckLayouts.id, id));
    return true;
  }

  // KGTV Mail List operations
  async getKgtvMailList(filters?: { 
    search?: string; 
    emailSent?: boolean; 
    isActive?: boolean; 
    limit?: number; 
    offset?: number; 
  }): Promise<KgtvMailList[]> {
    let query = db.select().from(kgtvMailList);
    
    const conditions = [];
    
    if (filters?.search) {
      conditions.push(
        or(
          ilike(kgtvMailList.email, `%${filters.search}%`),
          ilike(kgtvMailList.name, `%${filters.search}%`),
          ilike(kgtvMailList.surname, `%${filters.search}%`)
        )
      );
    }
    
    if (filters?.emailSent !== undefined) {
      conditions.push(eq(kgtvMailList.emailSent, filters.emailSent));
    }
    
    if (filters?.isActive !== undefined) {
      conditions.push(eq(kgtvMailList.isActive, filters.isActive));
    }
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }
    
    query = query.orderBy(desc(kgtvMailList.createdAt));
    
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }
    
    if (filters?.offset) {
      query = query.offset(filters.offset);
    }
    
    return await query;
  }

  async getKgtvMailListById(id: number): Promise<KgtvMailList | undefined> {
    const [entry] = await db.select()
      .from(kgtvMailList)
      .where(eq(kgtvMailList.id, id));
    return entry;
  }

  async getKgtvMailListByEmail(email: string): Promise<KgtvMailList | undefined> {
    const [entry] = await db.select()
      .from(kgtvMailList)
      .where(eq(kgtvMailList.email, email));
    return entry;
  }

  async createKgtvMailListEntry(entry: InsertKgtvMailList): Promise<KgtvMailList> {
    const [newEntry] = await db.insert(kgtvMailList)
      .values({
        ...entry,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .returning();
    return newEntry;
  }

  async updateKgtvMailListEntry(id: number, entry: Partial<KgtvMailList>): Promise<KgtvMailList | undefined> {
    const [updatedEntry] = await db.update(kgtvMailList)
      .set({
        ...entry,
        updatedAt: new Date()
      })
      .where(eq(kgtvMailList.id, id))
      .returning();
    return updatedEntry;
  }

  async deleteKgtvMailListEntry(id: number): Promise<boolean> {
    await db.delete(kgtvMailList).where(eq(kgtvMailList.id, id));
    return true;
  }

  async getKgtvMailListStats(): Promise<{
    totalEmails: number;
    emailsSent: number;
    activeEmails: number;
    validEmails: number;
    invalidEmails: number;
  }> {
    const [totalResult] = await db.select({ count: count() }).from(kgtvMailList);
    const [sentResult] = await db.select({ count: count() }).from(kgtvMailList)
      .where(eq(kgtvMailList.emailSent, true));
    const [activeResult] = await db.select({ count: count() }).from(kgtvMailList)
      .where(eq(kgtvMailList.isActive, true));
    const [validResult] = await db.select({ count: count() }).from(kgtvMailList)
      .where(eq(kgtvMailList.emailValidationStatus, 'valid'));
    const [invalidResult] = await db.select({ count: count() }).from(kgtvMailList)
      .where(eq(kgtvMailList.emailValidationStatus, 'invalid'));
    
    return {
      totalEmails: totalResult.count,
      emailsSent: sentResult.count,
      activeEmails: activeResult.count,
      validEmails: validResult.count,
      invalidEmails: invalidResult.count
    };
  }

  async markEmailAsSent(id: number): Promise<boolean> {
    await db.update(kgtvMailList)
      .set({
        emailSent: true,
        emailSentAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(kgtvMailList.id, id));
    return true;
  }

  async bulkMarkEmailsAsSent(ids: number[]): Promise<number> {
    if (ids.length === 0) return 0;
    
    const result = await db.update(kgtvMailList)
      .set({
        emailSent: true,
        emailSentAt: new Date(),
        updatedAt: new Date()
      })
      .where(sql`id = ANY(${ids})`);
    
    return ids.length;
  }

  // NEFES21 Premium Users operations (tamamen ayrı sistem)
  async getNefes21PremiumUsers(filters?: { 
    search?: string; 
    emailSent?: boolean; 
    isActive?: boolean; 
    limit?: number; 
    offset?: number; 
  }): Promise<Nefes21PremiumUser[]> {
    let query = db.select().from(nefes21PremiumUsers);
    
    const conditions = [];
    
    if (filters?.search) {
      const searchTerm = `%${filters.search.toLowerCase()}%`;
      conditions.push(
        or(
          ilike(nefes21PremiumUsers.name, searchTerm),
          ilike(nefes21PremiumUsers.surname, searchTerm),
          ilike(nefes21PremiumUsers.email, searchTerm)
        )
      );
    }
    
    if (filters?.emailSent !== undefined) {
      conditions.push(eq(nefes21PremiumUsers.emailSent, filters.emailSent));
    }
    
    if (filters?.isActive !== undefined) {
      conditions.push(eq(nefes21PremiumUsers.isActive, filters.isActive));
    }
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }
    
    query = query.orderBy(desc(nefes21PremiumUsers.createdAt));
    
    if (filters?.limit) {
      query = query.limit(filters.limit);
      if (filters?.offset) {
        query = query.offset(filters.offset);
      }
    }
    
    return await query;
  }

  async getNefes21PremiumUserById(id: number): Promise<Nefes21PremiumUser | undefined> {
    const [user] = await db.select().from(nefes21PremiumUsers).where(eq(nefes21PremiumUsers.id, id));
    return user;
  }

  async getNefes21PremiumUserByEmail(email: string): Promise<Nefes21PremiumUser | undefined> {
    const [user] = await db.select().from(nefes21PremiumUsers).where(eq(nefes21PremiumUsers.email, email));
    return user;
  }

  async createNefes21PremiumUser(user: InsertNefes21PremiumUser): Promise<Nefes21PremiumUser> {
    const [newUser] = await db.insert(nefes21PremiumUsers).values(user).returning();
    return newUser;
  }

  async updateNefes21PremiumUser(id: number, updates: Partial<Nefes21PremiumUser>): Promise<void> {
    await db.update(nefes21PremiumUsers).set({...updates, updatedAt: new Date()}).where(eq(nefes21PremiumUsers.id, id));
  }

  async deleteNefes21PremiumUser(id: number): Promise<void> {
    await db.delete(nefes21PremiumUsers).where(eq(nefes21PremiumUsers.id, id));
  }

  async getNefes21PremiumUserStats(): Promise<{ 
    totalUsers: number; 
    sentEmails: number; 
    activeUsers: number; 
    validEmails: number;
    invalidEmails: number;
  }> {
    const [totalUsers] = await db.select({ count: count() }).from(nefes21PremiumUsers);
    const [sentEmails] = await db.select({ count: count() }).from(nefes21PremiumUsers).where(eq(nefes21PremiumUsers.emailSent, true));
    const [activeUsers] = await db.select({ count: count() }).from(nefes21PremiumUsers).where(eq(nefes21PremiumUsers.isActive, true));
    const [validEmails] = await db.select({ count: count() }).from(nefes21PremiumUsers).where(eq(nefes21PremiumUsers.emailValidationStatus, 'valid'));
    const [invalidEmails] = await db.select({ count: count() }).from(nefes21PremiumUsers).where(eq(nefes21PremiumUsers.emailValidationStatus, 'invalid'));
    
    return {
      totalUsers: totalUsers.count,
      sentEmails: sentEmails.count,
      activeUsers: activeUsers.count,
      validEmails: validEmails.count,
      invalidEmails: invalidEmails.count
    };
  }

  // NEFES21 v2 Users Implementation
  async getNefes21V2Users(filters?: { 
    search?: string; 
    emailSent?: boolean; 
    isActive?: boolean; 
    limit?: number; 
    offset?: number; 
  }): Promise<Nefes21V2User[]> {
    let query = db.select().from(nefes21V2Users);
    
    const conditions = [];
    
    if (filters?.search) {
      conditions.push(
        or(
          ilike(nefes21V2Users.name, `%${filters.search}%`),
          ilike(nefes21V2Users.surname, `%${filters.search}%`),
          ilike(nefes21V2Users.email, `%${filters.search}%`)
        )
      );
    }
    
    if (filters?.emailSent !== undefined) {
      conditions.push(eq(nefes21V2Users.emailSent, filters.emailSent));
    }
    
    if (filters?.isActive !== undefined) {
      conditions.push(eq(nefes21V2Users.isActive, filters.isActive));
    }
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }
    
    query = query.orderBy(desc(nefes21V2Users.createdAt));
    
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }
    
    if (filters?.offset) {
      query = query.offset(filters.offset);
    }
    
    return await query;
  }

  async getNefes21V2UserById(id: number): Promise<Nefes21V2User | undefined> {
    const [user] = await db.select().from(nefes21V2Users).where(eq(nefes21V2Users.id, id));
    return user;
  }

  async getNefes21V2UserByEmail(email: string): Promise<Nefes21V2User | undefined> {
    const [user] = await db.select().from(nefes21V2Users).where(eq(nefes21V2Users.email, email));
    return user;
  }

  async createNefes21V2User(user: InsertNefes21V2User): Promise<Nefes21V2User> {
    const [newUser] = await db.insert(nefes21V2Users).values(user).returning();
    return newUser;
  }

  async updateNefes21V2User(id: number, updates: Partial<Nefes21V2User>): Promise<void> {
    await db.update(nefes21V2Users).set({...updates, updatedAt: new Date()}).where(eq(nefes21V2Users.id, id));
  }

  async deleteNefes21V2User(id: number): Promise<void> {
    await db.delete(nefes21V2Users).where(eq(nefes21V2Users.id, id));
  }

  async getNefes21V2UserStats(): Promise<{ 
    totalUsers: number; 
    sentEmails: number; 
    activeUsers: number; 
    validEmails: number;
    invalidEmails: number;
  }> {
    const [totalUsers] = await db.select({ count: count() }).from(nefes21V2Users);
    const [sentEmails] = await db.select({ count: count() }).from(nefes21V2Users).where(eq(nefes21V2Users.emailSent, true));
    const [activeUsers] = await db.select({ count: count() }).from(nefes21V2Users).where(eq(nefes21V2Users.isActive, true));
    const [validEmails] = await db.select({ count: count() }).from(nefes21V2Users).where(eq(nefes21V2Users.emailValidationStatus, 'valid'));
    const [invalidEmails] = await db.select({ count: count() }).from(nefes21V2Users).where(eq(nefes21V2Users.emailValidationStatus, 'invalid'));
    
    return {
      totalUsers: totalUsers.count,
      sentEmails: sentEmails.count,
      activeUsers: activeUsers.count,
      validEmails: validEmails.count,
      invalidEmails: invalidEmails.count
    };
  }

  // ==================== NEFES21COM E-BÜLTEN OPERATIONS ====================
  
  async getNefes21comEbultenUsers(filters?: { 
    search?: string; 
    isActive?: boolean; 
    emailVerified?: boolean; 
    limit?: number; 
    offset?: number; 
  }): Promise<{ users: Nefes21comEbultenUser[]; total: number }> {
    let query = db.select().from(nefes21comEbultenUsers);
    const conditions = [];

    if (filters?.search) {
      conditions.push(
        or(
          ilike(nefes21comEbultenUsers.name, `%${filters.search}%`),
          ilike(nefes21comEbultenUsers.surname, `%${filters.search}%`),
          ilike(nefes21comEbultenUsers.email, `%${filters.search}%`)
        )
      );
    }

    if (filters?.isActive !== undefined) {
      conditions.push(eq(nefes21comEbultenUsers.is_active, filters.isActive));
    }

    if (filters?.emailVerified !== undefined) {
      conditions.push(eq(nefes21comEbultenUsers.email_verified, filters.emailVerified));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    // Get total count
    const totalQuery = db.select({ count: count() }).from(nefes21comEbultenUsers);
    if (conditions.length > 0) {
      totalQuery.where(and(...conditions));
    }
    const [totalResult] = await totalQuery;
    const total = totalResult.count;

    // Apply pagination
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }
    if (filters?.offset) {
      query = query.offset(filters.offset);
    }

    query = query.orderBy(desc(nefes21comEbultenUsers.created_at));
    const users = await query;

    return { users, total };
  }

  async getNefes21comEbultenUserStats(): Promise<{ 
    total: number; 
    active: number; 
    inactive: number; 
    verified: number; 
    unverified: number; 
    recentSignups: number; 
  }> {
    const [totalResult] = await db.select({ count: count() }).from(nefes21comEbultenUsers);
    const total = totalResult.count;

    const [activeResult] = await db.select({ count: count() })
      .from(nefes21comEbultenUsers)
      .where(eq(nefes21comEbultenUsers.is_active, true));
    const active = activeResult.count;

    const [verifiedResult] = await db.select({ count: count() })
      .from(nefes21comEbultenUsers)
      .where(eq(nefes21comEbultenUsers.email_verified, true));
    const verified = verifiedResult.count;

    // Recent signups (last 7 days)
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const [recentResult] = await db.select({ count: count() })
      .from(nefes21comEbultenUsers)
      .where(gt(nefes21comEbultenUsers.subscription_date, weekAgo));
    const recentSignups = recentResult.count;

    return {
      total,
      active,
      inactive: total - active,
      verified,
      unverified: total - verified,
      recentSignups
    };
  }

  async createNefes21comEbultenUser(user: InsertNefes21comEbultenUser): Promise<Nefes21comEbultenUser> {
    const [newUser] = await db.insert(nefes21comEbultenUsers).values(user).returning();
    return newUser;
  }

  async updateNefes21comEbultenUser(id: number, updates: Partial<Nefes21comEbultenUser>): Promise<void> {
    await db.update(nefes21comEbultenUsers)
      .set({ ...updates, updated_at: new Date() })
      .where(eq(nefes21comEbultenUsers.id, id));
  }

  async bulkUpdateNefes21comEbultenUsers(userIds: number[], updates: Partial<Nefes21comEbultenUser>): Promise<void> {
    await db.update(nefes21comEbultenUsers)
      .set({ ...updates, updated_at: new Date() })
      .where(sql`${nefes21comEbultenUsers.id} = ANY(${userIds})`);
  }
  // Project Management (for file uploads) - Simple implementation
  async getAllProjects(): Promise<any[]> {
    // Return empty array for now - folder uploads don't need complex project tracking
    return [];
  }

  async createProject(project: any): Promise<any> {
    // Return the project data as-is for temp tracking
    return {
      id: 'temp-' + Date.now(),
      ...project
    };
  }

  // Blog Topics Management - Duygular odaklı konu başlıkları
  async getBlogTopics(filters?: { category?: string; isActive?: boolean }): Promise<BlogTopic[]> {
    try {
      // SELECT * FROM blog_topics ORDER BY category;
      const result = await db.select().from(blogTopics);
      console.log('Blog topics query successful, count:', result.length);
      console.log('🔍 First topic sample:', result[0]);
      return result;
    } catch (error) {
      console.error('Blog topics query error:', error);
      throw error;
    }
  }

  async getBlogTopicById(id: number): Promise<BlogTopic | undefined> {
    const [topic] = await db.select().from(blogTopics).where(eq(blogTopics.id, id));
    return topic;
  }

  async getBlogTopicByTitle(title: string): Promise<BlogTopic | undefined> {
    const [topic] = await db.select().from(blogTopics).where(eq(blogTopics.title, title));
    return topic;
  }

  async createBlogTopic(topic: InsertBlogTopic): Promise<BlogTopic> {
    const [newTopic] = await db.insert(blogTopics).values(topic).returning();
    return newTopic;
  }

  async updateBlogTopic(id: number, updates: Partial<BlogTopic>): Promise<BlogTopic | undefined> {
    const [updatedTopic] = await db
      .update(blogTopics)
      .set({ ...updates, updated_at: new Date() })
      .where(eq(blogTopics.id, id))
      .returning();
    return updatedTopic;
  }

  async deleteBlogTopic(id: number): Promise<boolean> {
    const result = await db.delete(blogTopics).where(eq(blogTopics.id, id));
    return result.rowCount > 0;
  }

  async updateBlogTopicArticleCount(id: number, count: number): Promise<void> {
    try {
      await db.update(blogTopics)
        .set({ 
          articleCount: count, 
          updatedAt: new Date() 
        })
        .where(eq(blogTopics.id, id));
      console.log(`✅ Blog topic ${id} article count updated to ${count}`);
    } catch (error) {
      console.log(`⚠️ Blog topic ${id} article count update skipped (${count} articles)`);
      // Don't throw error to prevent categorization from stopping
    }
  }

  // Yeni method: Tüm blog topic article count'larını güncelle
  async updateAllBlogTopicArticleCounts(): Promise<void> {
    try {
      const topics = await this.getBlogTopics();
      
      for (const topic of topics) {
        // AI kategorize ile blog_topic_id eşleşen makaleleri say
        const articleCountResult = await db.select({ count: count() })
          .from(contentArticles)
          .where(eq(contentArticles.blogTopicId, topic.id));
          
        const totalCount = articleCountResult[0]?.count || 0;
        
        // Topic'in article count'unu güncelle - sıfır da olsa güncelle
        await db.update(blogTopics)
          .set({ 
            articleCount: totalCount,
            updatedAt: new Date() 
          })
          .where(eq(blogTopics.id, topic.id));
          
        console.log(`✅ Topic "${topic.title}" updated with ${totalCount} articles`);
      }
      
      console.log('📊 All blog topic article counts updated successfully');
    } catch (error) {
      console.error('❌ Error updating blog topic article counts:', error);
    }
  }

  // Content Languages CRUD Operations
  async getContentLanguages(filters?: { isActive?: boolean }): Promise<ContentLanguage[]> {
    const conditions = [];
    
    if (filters?.isActive !== undefined) {
      conditions.push(eq(contentLanguages.isActive, filters.isActive));
    }
    
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    
    const results = await db.select().from(contentLanguages)
      .where(whereClause)
      .orderBy(asc(contentLanguages.name));
      
    return results;
  }

  async updateLanguageArticleCount(languageId: number, count: number): Promise<void> {
    await db.update(contentLanguages)
      .set({ articleCount: count })
      .where(eq(contentLanguages.id, languageId));
  }

  async getContentLanguageByCode(code: string): Promise<ContentLanguage | undefined> {
    const [result] = await db.select().from(contentLanguages)
      .where(eq(contentLanguages.code, code))
      .limit(1);
    return result;
  }

  async getBlogTopicStats(): Promise<{
    totalTopics: number;
    totalArticles: number;
    topicsByCategory: { category: string; count: number }[];
  }> {
    // Toplam konu sayısı
    const [totalTopicsResult] = await db.select({ count: count() }).from(blogTopics);
    const totalTopics = totalTopicsResult.count;

    // Toplam makale sayısı
    const [totalArticlesResult] = await db.select({ total: sql<number>`SUM(${blogTopics.article_count})` }).from(blogTopics);
    const totalArticles = totalArticlesResult.total || 0;

    // Kategoriye göre konu sayıları
    const topicsByCategory = await db
      .select({
        category: blogTopics.category,
        count: count()
      })
      .from(blogTopics)
      .groupBy(blogTopics.category)
      .orderBy(asc(blogTopics.category));

    return {
      totalTopics,
      totalArticles,
      topicsByCategory
    };
  }

  // AI Backup operations implementation
  async getAIBackups(authorId: number): Promise<any[]> {
    return await db
      .select()
      .from(aiBackups)
      .where(eq(aiBackups.authorId, authorId))
      .orderBy(desc(aiBackups.createdAt));
  }

  async createAIBackup(backup: any): Promise<any> {
    const [newBackup] = await db
      .insert(aiBackups)
      .values(backup)
      .returning();
    return newBackup;
  }

  async restoreAIBackup(uuid: string, authorId: number): Promise<any> {
    const [backup] = await db
      .select()
      .from(aiBackups)
      .where(and(
        eq(aiBackups.uuid, uuid),
        eq(aiBackups.authorId, authorId),
        eq(aiBackups.isRestored, false)
      ));
    
    if (!backup) {
      throw new Error('Backup not found or already restored');
    }

    // Restore the content based on target type
    if (backup.targetType === 'content_article') {
      const { title, content, summary, coverImage } = backup.backupData as any;
      
      await db
        .update(contentArticles)
        .set({
          title,
          content,
          summary,
          coverImage,
          updatedAt: new Date()
        })
        .where(eq(contentArticles.id, backup.targetId));
    }

    // Mark as restored
    await db
      .update(aiBackups)
      .set({
        isRestored: true,
        restoredAt: new Date()
      })
      .where(eq(aiBackups.id, backup.id));

    return backup;
  }

  async deleteAIBackup(uuid: string, authorId: number): Promise<boolean> {
    const [deleted] = await db
      .delete(aiBackups)
      .where(and(
        eq(aiBackups.uuid, uuid),
        eq(aiBackups.authorId, authorId)
      ))
      .returning();
    
    return !!deleted;
  }

  // Media Management - Get specific media by ID
  async getMediaById(mediaId: number): Promise<any> {
    const [media] = await db
      .select()
      .from(contentArticles)
      .where(eq(contentArticles.id, mediaId))
      .limit(1);
    return media;
  }

  // Content Languages Implementation
  async getContentLanguages(filters?: { isActive?: boolean }): Promise<ContentLanguage[]> {
    let query = db.select().from(contentLanguages);
    
    if (filters?.isActive !== undefined) {
      query = query.where(eq(contentLanguages.isActive, filters.isActive));
    }
    
    return await query.orderBy(contentLanguages.name);
  }

  async getContentLanguageByCode(code: string): Promise<ContentLanguage | undefined> {
    const [language] = await db.select()
      .from(contentLanguages)
      .where(eq(contentLanguages.code, code));
    return language;
  }

  async createContentLanguage(language: InsertContentLanguage): Promise<ContentLanguage> {
    const [newLanguage] = await db.insert(contentLanguages).values(language).returning();
    return newLanguage;
  }

  async updateLanguageArticleCount(languageId: number, newCount: number): Promise<void> {
    await db.update(contentLanguages)
      .set({ 
        articleCount: newCount, 
        updatedAt: new Date() 
      })
      .where(eq(contentLanguages.id, languageId));
  }

  // Translation Jobs Management
  async getTranslationJobs(authorId: number): Promise<TranslationJob[]> {
    return await db.select()
      .from(translationJobs)
      .where(eq(translationJobs.authorId, authorId))
      .orderBy(desc(translationJobs.createdAt));
  }

  async getTranslationJob(id: number): Promise<TranslationJob | undefined> {
    const [job] = await db.select()
      .from(translationJobs)
      .where(eq(translationJobs.id, id));
    return job;
  }

  // Alias method for backward compatibility  
  async getTranslationJobById(id: number): Promise<TranslationJob | undefined> {
    return this.getTranslationJob(id);
  }

  async createTranslationJob(job: InsertTranslationJob): Promise<TranslationJob> {
    const [newJob] = await db.insert(translationJobs).values(job).returning();
    return newJob;
  }

  async updateTranslationJob(id: number, updates: Partial<TranslationJob>): Promise<void> {
    await db.update(translationJobs)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(translationJobs.id, id));
  }

  async getActiveTranslationJob(authorId: number, jobType: string): Promise<TranslationJob | undefined> {
    const [job] = await db.select()
      .from(translationJobs)
      .where(and(
        eq(translationJobs.authorId, authorId),
        eq(translationJobs.jobType, jobType),
        or(
          eq(translationJobs.status, 'pending'),
          eq(translationJobs.status, 'in_progress')
        )
      ))
      .orderBy(desc(translationJobs.createdAt));
    return job;
  }

  // Author Notifications Management
  async getAuthorNotifications(authorId: number, filters?: { isRead?: boolean; actionRequired?: boolean }): Promise<AuthorNotification[]> {
    let query = db.select().from(authorNotifications).where(eq(authorNotifications.authorId, authorId));
    
    const conditions = [eq(authorNotifications.authorId, authorId)];
    
    if (filters?.isRead !== undefined) {
      conditions.push(eq(authorNotifications.isRead, filters.isRead));
    }
    
    if (filters?.actionRequired !== undefined) {
      conditions.push(eq(authorNotifications.actionRequired, filters.actionRequired));
    }
    
    if (conditions.length > 1) {
      query = db.select().from(authorNotifications).where(and(...conditions));
    }
    
    return await query.orderBy(desc(authorNotifications.createdAt));
  }

  async getAuthorNotification(id: number): Promise<AuthorNotification | undefined> {
    const [notification] = await db.select()
      .from(authorNotifications)
      .where(eq(authorNotifications.id, id));
    return notification;
  }

  async createAuthorNotification(notification: InsertAuthorNotification): Promise<AuthorNotification> {
    const [newNotification] = await db.insert(authorNotifications).values(notification).returning();
    return newNotification;
  }

  async updateAuthorNotification(id: number, updates: Partial<AuthorNotification>): Promise<void> {
    await db.update(authorNotifications)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(authorNotifications.id, id));
  }

  async markNotificationAsRead(id: number): Promise<void> {
    await db.update(authorNotifications)
      .set({ isRead: true, updatedAt: new Date() })
      .where(eq(authorNotifications.id, id));
  }

  async markNotificationActionCompleted(id: number): Promise<void> {
    await db.update(authorNotifications)
      .set({ isActionCompleted: true, updatedAt: new Date() })
      .where(eq(authorNotifications.id, id));
  }

  async getUnreadNotificationCount(authorId: number): Promise<number> {
    const [result] = await db.select({ count: count() })
      .from(authorNotifications)
      .where(and(
        eq(authorNotifications.authorId, authorId),
        eq(authorNotifications.isRead, false)
      ));
    return result.count;
  }

  // Media Progress Implementation
  async saveMediaProgress(progressData: any): Promise<any> {
    const existing = await db.select()
      .from(mediaProgress)
      .where(and(
        eq(mediaProgress.userId, progressData.userId),
        eq(mediaProgress.mediaId, progressData.mediaId)
      ))
      .limit(1);

    if (existing.length > 0) {
      const [updated] = await db.update(mediaProgress)
        .set({
          ...progressData,
          updatedAt: new Date()
        })
        .where(eq(mediaProgress.id, existing[0].id))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(mediaProgress)
        .values(progressData)
        .returning();
      return created;
    }
  }

  async getMediaProgress(userId: number, mediaId: number): Promise<any> {
    const [progress] = await db.select()
      .from(mediaProgress)
      .where(and(
        eq(mediaProgress.userId, userId),
        eq(mediaProgress.mediaId, mediaId)
      ))
      .limit(1);
    return progress;
  }

  async getAllMediaProgress(userId: number): Promise<any[]> {
    return await db.select()
      .from(mediaProgress)
      .where(eq(mediaProgress.userId, userId));
  }

  // Media Rating Implementation (1-5 stars)
  async saveMediaRating(ratingData: any): Promise<any> {
    const existing = await db.select()
      .from(mediaRatings)
      .where(and(
        eq(mediaRatings.userId, ratingData.userId),
        eq(mediaRatings.mediaId, ratingData.mediaId)
      ))
      .limit(1);

    if (existing.length > 0) {
      const [updated] = await db.update(mediaRatings)
        .set({
          ...ratingData,
          updatedAt: new Date()
        })
        .where(eq(mediaRatings.id, existing[0].id))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(mediaRatings)
        .values(ratingData)
        .returning();
      return created;
    }
  }

  async getMediaRating(userId: number, mediaId: number): Promise<any> {
    const [rating] = await db.select()
      .from(mediaRatings)
      .where(and(
        eq(mediaRatings.userId, userId),
        eq(mediaRatings.mediaId, mediaId)
      ))
      .limit(1);
    return rating;
  }

  // Playlist Implementation
  async getUserPlaylists(userId: number): Promise<any[]> {
    return await db.select()
      .from(userPlaylists)
      .where(eq(userPlaylists.userId, userId))
      .orderBy(desc(userPlaylists.createdAt));
  }

  async createPlaylist(playlistData: any): Promise<any> {
    const [playlist] = await db.insert(userPlaylists)
      .values(playlistData)
      .returning();
    return playlist;
  }

  async addToPlaylist(itemData: any, userId: number): Promise<any> {
    // Verify playlist belongs to user
    const [playlist] = await db.select()
      .from(userPlaylists)
      .where(and(
        eq(userPlaylists.id, itemData.playlistId),
        eq(userPlaylists.userId, userId)
      ))
      .limit(1);

    if (!playlist) {
      throw new Error('Playlist not found or access denied');
    }

    // Check if already exists
    const existing = await db.select()
      .from(playlistItems)
      .where(and(
        eq(playlistItems.playlistId, itemData.playlistId),
        eq(playlistItems.mediaId, itemData.mediaId)
      ))
      .limit(1);

    if (existing.length > 0) {
      throw new Error('Item already exists in playlist');
    }

    const [item] = await db.insert(playlistItems)
      .values(itemData)
      .returning();

    // Update playlist media count
    await db.update(userPlaylists)
      .set({ 
        mediaCount: playlist.mediaCount + 1,
        updatedAt: new Date()
      })
      .where(eq(userPlaylists.id, itemData.playlistId));

    return item;
  }

  async removeFromPlaylist(playlistId: number, mediaId: number, userId: number): Promise<void> {
    // Verify playlist belongs to user
    const [playlist] = await db.select()
      .from(userPlaylists)
      .where(and(
        eq(userPlaylists.id, playlistId),
        eq(userPlaylists.userId, userId)
      ))
      .limit(1);

    if (!playlist) {
      throw new Error('Playlist not found or access denied');
    }

    await db.delete(playlistItems)
      .where(and(
        eq(playlistItems.playlistId, playlistId),
        eq(playlistItems.mediaId, mediaId)
      ));

    // Update playlist media count
    await db.update(userPlaylists)
      .set({ 
        mediaCount: Math.max(0, playlist.mediaCount - 1),
        updatedAt: new Date()
      })
      .where(eq(userPlaylists.id, playlistId));
  }

  async getPlaylistItems(playlistId: number, userId: number): Promise<any[]> {
    // Verify playlist belongs to user or is public
    const [playlist] = await db.select()
      .from(userPlaylists)
      .where(and(
        eq(userPlaylists.id, playlistId),
        or(
          eq(userPlaylists.userId, userId),
          eq(userPlaylists.isPublic, true)
        )
      ))
      .limit(1);

    if (!playlist) {
      throw new Error('Playlist not found or access denied');
    }

    return await db.select({
      item: playlistItems,
      media: mediaItems,
      author: users
    })
    .from(playlistItems)
    .innerJoin(mediaItems, eq(playlistItems.mediaId, mediaItems.id))
    .innerJoin(users, eq(mediaItems.authorId, users.id))
    .where(eq(playlistItems.playlistId, playlistId))
    .orderBy(playlistItems.orderIndex, playlistItems.addedAt);
  }
}

export const storage = new DatabaseStorage();
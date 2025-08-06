// NEFES21 Unified Platform - Complete Database Schema
// Kişisel gelişim + içerik paylaşım + analiz sistemi
import { relations, sql } from "drizzle-orm";
import { boolean, integer, pgTable, text, timestamp, decimal, pgEnum, json, serial, uuid, date, varchar, bigint } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Enums - Genişletilmiş Platform İçin
export const userRoleEnum = pgEnum('user_role', ['admin', 'author', 'instructor', 'member', 'premium']);
export const contentStatusEnum = pgEnum('content_status', ['draft', 'review', 'published', 'archived', 'featured']);
export const eventStatusEnum = pgEnum('event_status', ['scheduled', 'live', 'completed', 'cancelled', 'recording']);
export const eventTypeEnum = pgEnum('event_type', ['live', 'workshop', 'recorded', 'webinar', 'consultation']);
export const paymentStatusEnum = pgEnum('payment_status', ['pending', 'completed', 'failed', 'refunded', 'cancelled']);
export const mediaTypeEnum = pgEnum('media_type', ['text', 'audio', 'video', 'image', 'document', 'interactive']);
export const courseLevelEnum = pgEnum('course_level', ['beginner', 'intermediate', 'advanced', 'expert']);
export const analysisTypeEnum = pgEnum('analysis_type', ['astrology', 'numerology', 'energy', 'personality', 'career', 'relationship']);
export const notificationTypeEnum = pgEnum('notification_type', ['system', 'course', 'event', 'message', 'analysis', 'payment']);
export const subscriptionStatusEnum = pgEnum('subscription_status', ['active', 'inactive', 'suspended', 'cancelled', 'expired']);
export const aiOperationTypeEnum = pgEnum('ai_operation_type', ['enhance', 'expand', 'simplify', 'edit', 'categorize', 'generate_image', 'language_detect']);

// Users table
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  uuid: uuid("uuid").defaultRandom().unique(),
  email: varchar("email", { length: 255 }).unique().notNull(),
  passwordHash: text("password_hash").notNull(),
  fullName: text("full_name").notNull(),
  profileImage: text("profile_image"),
  bio: text("bio"),
  phone: varchar("phone", { length: 20 }),
  whatsappNumber: varchar("whatsapp_number", { length: 20 }),
  socialMediaLinks: json("social_media_links").$type<{
    instagram?: string;
    twitter?: string;
    youtube?: string;
    facebook?: string;
    linkedin?: string;
    website?: string;
  }>(),
  birthDate: date("birth_date"),
  role: userRoleEnum("role").default('member'),
  isActive: boolean("is_active").default(true),
  emailVerified: boolean("email_verified").default(false),
  emailVerificationToken: text("email_verification_token"),
  passwordResetToken: text("password_reset_token"), 
  passwordResetExpires: timestamp("password_reset_expires"),
  lastLogin: timestamp("last_login"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Site Images table - Tüm sayfaların resimlerini yönetmek için
export const siteImages = pgTable("site_images", {
  id: serial("id").primaryKey(),
  imageKey: text("image_key").unique().notNull(), // hero_courses, hero_events, featured_course_1 vb.
  pageName: text("page_name").notNull(), // home, courses, events, blogs, store vb.
  imageUrl: text("image_url").notNull(),
  altText: text("alt_text"),
  title: text("title"),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Categories table
export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").unique().notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow()
});

// Courses table
export const courses = pgTable("courses", {
  id: serial("id").primaryKey(),
  uuid: uuid("uuid").defaultRandom().unique(),
  title: text("title").notNull(),
  slug: text("slug").unique().notNull(),
  description: text("description").notNull(),
  longDescription: text("long_description"),
  instructorId: integer("instructor_id").references(() => users.id),
  categoryId: integer("category_id").references(() => categories.id),
  level: courseLevelEnum("level").default('beginner'),
  price: decimal("price", { precision: 10, scale: 2 }).default('0'),
  durationHours: integer("duration_hours"),
  imageUrl: text("image_url"),
  videoUrl: text("video_url"),
  status: contentStatusEnum("status").default('draft'),
  isFeatured: boolean("is_featured").default(false),
  enrollmentCount: integer("enrollment_count").default(0),
  ratingAverage: decimal("rating_average", { precision: 3, scale: 2 }).default('0'),
  ratingCount: integer("rating_count").default(0),
  tags: text("tags").array(),
  requirements: text("requirements").array(),
  whatYouLearn: text("what_you_learn").array(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Course modules table
export const courseModules = pgTable("course_modules", {
  id: serial("id").primaryKey(),
  courseId: integer("course_id").references(() => courses.id),
  title: text("title").notNull(),
  description: text("description"),
  content: text("content"),
  videoUrl: text("video_url"),
  duration: integer("duration"),
  order: integer("order").notNull(),
  isPreview: boolean("is_preview").default(false),
  createdAt: timestamp("created_at").defaultNow()
});

// Events table
export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  uuid: uuid("uuid").defaultRandom().unique(),
  title: text("title").notNull(),
  slug: text("slug").unique(),
  description: text("description").notNull(),
  longDescription: text("long_description"),
  instructorId: integer("instructor_id").references(() => users.id),
  categoryId: integer("category_id").references(() => categories.id),
  type: eventTypeEnum("type").default('workshop'), // Shortened from eventType
  category: text("category"), // Event category string field 
  price: decimal("price", { precision: 10, scale: 2 }).default('0'),
  maxParticipants: integer("max_participants"),
  currentParticipants: integer("current_participants").default(0),
  date: text("date"), // Event date as string
  startTime: text("start_time"), // Start time as string
  endTime: text("end_time"), // End time as string
  duration: text("duration"), // Duration as string (e.g., "2 saat")
  timezone: text("timezone").default('Europe/Istanbul'),
  location: text("location"),
  zoomLink: text("zoom_link"),
  coverImage: text("cover_image"), // Cover image URL
  imageUrl: text("image_url"), // Legacy field for compatibility
  status: eventStatusEnum("status").default('scheduled'),
  isFeatured: boolean("is_featured").default(false),
  agenda: text("agenda").array(),
  requirements: text("requirements").array(),
  tags: text("tags").array(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Blog authors (imported from nefes21org)
export const blogAuthors = pgTable("blog_authors", {
  id: serial("id").primaryKey(),
  originalId: integer("original_id").unique(), // Original admin ID from nefes21org
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  email: varchar("email", { length: 255 }).unique(),
  bio: text("bio"),
  profileImageUrl: varchar("profile_image_url", { length: 500 }),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Blog posts
export const blogPosts = pgTable("blog_posts", {
  id: serial("id").primaryKey(),
  uuid: uuid("uuid").defaultRandom().unique(),
  originalId: integer("original_id").unique(), // Original content ID from nefes21org
  title: text("title").notNull(),
  slug: text("slug").unique().notNull(),
  excerpt: text("excerpt"),
  content: text("content").notNull(),
  authorId: integer("author_id").references(() => blogAuthors.id), // Changed to reference blogAuthors
  categoryId: integer("category_id").references(() => categories.id),
  featuredImage: text("featured_image"),
  showcaseImage: text("showcase_image"), // Added for nefes21org compatibility
  contentType: text("content_type"), // Course, Single, Podcast, etc.
  status: contentStatusEnum("status").default('published'), // Changed default to published
  isFeatured: boolean("is_featured").default(false),
  isFree: boolean("is_free").default(true),
  isNew: boolean("is_new").default(false),
  isValid: boolean("is_valid").default(true),
  gender: varchar("gender", { length: 20 }), // General, Male, Female  
  ageGroup: varchar("age_group", { length: 20 }), // General, 12-18, 19-26, etc.
  duration: varchar("duration", { length: 50 }),
  viewsCount: integer("views_count").default(0),
  readingTime: integer("reading_time"),
  tags: text("tags").array(),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  publishedAt: timestamp("published_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Podcast Series - Her podcast konusu/serisi için ana tablo
export const podcastSeries = pgTable("podcast_series", {
  id: serial("id").primaryKey(),
  uuid: uuid("uuid").defaultRandom().unique(),
  title: text("title").notNull(), // Genel Podcast Başlığı, İptal Etkisisizlemek, vb.
  description: text("description"),
  authorId: integer("author_id").references(() => users.id),
  categoryId: integer("category_id").references(() => categories.id),
  podcastCategoryId: integer("podcast_category_id").references(() => podcastCategories.id), // Netflix-style kategorileri
  albumName: text("album_name"), // Album adı 
  thumbnailUrl: text("thumbnail_url"), // Ana seri görseli
  playerBackgroundUrl: text("player_background_url"), // Player arkaplan görseli
  status: contentStatusEnum("status").default('draft'),
  isFeatured: boolean("is_featured").default(false),
  isActive: boolean("is_active").default(true),
  targetAgeGroup: text("target_age_group"),
  subscriptionLevel: integer("subscription_level").default(0), // 0=free, 1-5=paid levels
  totalEpisodes: integer("total_episodes").default(0),
  totalDurationSeconds: integer("total_duration_seconds").default(0),
  tags: text("tags").array(),
  aiSummary: text("ai_summary"), // 2000 karakter AI özeti
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Media items - Her individual MP3/MP4 dosyası için
export const mediaItems = pgTable("media_items", {
  id: serial("id").primaryKey(),
  uuid: uuid("uuid").defaultRandom().unique(),
  contentId: text("content_id").notNull().unique(), // Unique content ID for MP3/MP4 files
  podcastSeriesId: integer("podcast_series_id").references(() => podcastSeries.id), // Hangi seriye ait
  title: text("title").notNull(),
  description: text("description"), // 300 karakter AI açıklaması
  authorId: integer("author_id").references(() => users.id),
  categoryId: integer("category_id").references(() => categories.id),
  podcastCategoryId: integer("podcast_category_id").references(() => podcastCategories.id), // Netflix-style kategorileri
  primaryCategoryId: integer("primary_category_id").references(() => podcastCategories.id), // Ana kategori
  secondaryCategoryIds: integer("secondary_category_ids").array(), // İkincil kategoriler
  mediaType: mediaTypeEnum("media_type"),
  fileUrl: text("file_url").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  playerBackgroundUrl: text("player_background_url"), // İkinci podcast görseli
  durationSeconds: integer("duration_seconds"),
  fileSizeMb: decimal("file_size_mb", { precision: 8, scale: 2 }),
  episodeNumber: integer("episode_number"), // Bölüm numarası
  episodePriority: integer("episode_priority"), // Manuel sıralama için (boş ise fileName sıralaması kullanılır)
  status: contentStatusEnum("status").default('draft'),
  isFeatured: boolean("is_featured").default(false),
  isActive: boolean("is_active").default(true), // Active/inactive content visibility
  targetAgeGroup: text("target_age_group"), // Age group targeting
  viewsCount: integer("views_count").default(0),
  likesCount: integer("likes_count").default(0),
  subscriptionLevel: integer("subscription_level").default(0), // 0=free, 1-5=paid levels
  tags: text("tags").array(),
  albumName: text("album_name"), // Album adı for series grouping
  aiAnalyzed: boolean("ai_analyzed").default(false),
  aiSummary: text("ai_summary"), // 300 karakter MP3 özeti
  aiTranscript: text("ai_transcript"), // Whisper transkripti
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Personal analysis results
export const personalAnalyses = pgTable("personal_analyses", {
  id: serial("id").primaryKey(),
  uuid: uuid("uuid").defaultRandom().unique(),
  userId: integer("user_id").references(() => users.id),
  analysisType: analysisTypeEnum("analysis_type"),
  title: text("title").notNull(),
  summary: text("summary"),
  detailedResults: json("detailed_results"),
  birthData: json("birth_data"), // For astrology
  numerologyData: json("numerology_data"), // For numerology
  energyData: json("energy_data"), // For energy analysis
  recommendations: text("recommendations").array(),
  pdfReportUrl: text("pdf_report_url"),
  isPublic: boolean("is_public").default(false),
  viewsCount: integer("views_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Course enrollments
export const courseEnrollments = pgTable("course_enrollments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  courseId: integer("course_id").references(() => courses.id),
  enrolledAt: timestamp("enrolled_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  progressPercentage: integer("progress_percentage").default(0),
  lastAccessed: timestamp("last_accessed"),
  certificateIssued: boolean("certificate_issued").default(false)
});

// Module progress
export const moduleProgress = pgTable("module_progress", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  moduleId: integer("module_id").references(() => courseModules.id),
  completed: boolean("completed").default(false),
  watchedDurationSeconds: integer("watched_duration_seconds").default(0),
  completedAt: timestamp("completed_at")
});

// Event registrations
export const eventRegistrations = pgTable("event_registrations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  eventId: integer("event_id").references(() => events.id),
  registeredAt: timestamp("registered_at").defaultNow(),
  attended: boolean("attended").default(false),
  paymentStatus: paymentStatusEnum("payment_status").default('pending')
});

// Notifications
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  type: notificationTypeEnum("type"),
  title: text("title").notNull(),
  message: text("message").notNull(),
  actionUrl: text("action_url"),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow()
});

// User subscriptions
export const userSubscriptions = pgTable("user_subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  planName: text("plan_name").notNull(),
  status: subscriptionStatusEnum("status").default('active'),
  startDate: timestamp("start_date").defaultNow(),
  endDate: timestamp("end_date"),
  autoRenew: boolean("auto_renew").default(true),
  price: decimal("price", { precision: 10, scale: 2 }),
  stripeSubscriptionId: text("stripe_subscription_id"),
  createdAt: timestamp("created_at").defaultNow()
});

// Content likes/reactions
export const contentLikes = pgTable("content_likes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  contentType: text("content_type").notNull(), // 'course', 'event', 'blog', 'media'
  contentId: integer("content_id").notNull(),
  likedAt: timestamp("liked_at").defaultNow()
});

// Media Progress Tracking - Akıllı Player için (Storyteller tarzı)
export const mediaProgress = pgTable("media_progress", {
  id: serial("id").primaryKey(),
  uuid: uuid("uuid").defaultRandom().unique(),
  userId: integer("user_id").references(() => users.id).notNull(),
  mediaId: integer("media_id").references(() => mediaItems.id).notNull(),
  progressSeconds: integer("progress_seconds").default(0), // Nerede kaldı (resume için)
  totalDurationSeconds: integer("total_duration_seconds"), // Toplam süre
  completedPercentage: decimal("completed_percentage", { precision: 5, scale: 2 }).default('0.00'),
  playbackSpeed: decimal("playback_speed", { precision: 3, scale: 2 }).default('1.00'), // 1x, 1.25x, 1.5x, 1.75x, 2x
  isCompleted: boolean("is_completed").default(false),
  lastPlayedAt: timestamp("last_played_at").defaultNow(),
  totalPlayTimeMinutes: integer("total_play_time_minutes").default(0), // Toplam dinleme süresi
  playCount: integer("play_count").default(0), // Kaç kez başlattı
  skipCount: integer("skip_count").default(0), // Kaç kez atladı
  favoriteTimestamps: json("favorite_timestamps").$type<number[]>().default([]), // Favori anlar
  notes: text("notes"), // Kullanıcı notları
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Comments system
export const comments = pgTable("comments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  contentType: text("content_type").notNull(),
  contentId: integer("content_id").notNull(),
  parentId: integer("parent_id"), // For replies
  content: text("content").notNull(),
  isApproved: boolean("is_approved").default(true),
  likesCount: integer("likes_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// User progress tracking
export const userProgress = pgTable("user_progress", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  contentType: text("content_type").notNull(),
  contentId: integer("content_id").notNull(),
  progressPercentage: integer("progress_percentage").default(0),
  timeSpentMinutes: integer("time_spent_minutes").default(0),
  lastAccessed: timestamp("last_accessed").defaultNow(),
  completed: boolean("completed").default(false),
  completedAt: timestamp("completed_at")
});

// File uploads
export const fileUploads = pgTable("file_uploads", {
  id: serial("id").primaryKey(),
  uuid: text("uuid").default(sql`gen_random_uuid()`).unique(),
  filename: text("filename").notNull(),
  originalFilename: text("original_filename").notNull(),
  filePath: text("file_path").notNull(),
  fileUrl: text("file_url").notNull(),
  fileSize: integer("file_size").notNull(),
  mimeType: text("mime_type").notNull(),
  uploadedBy: integer("uploaded_by").references(() => users.id),
  uploadType: text("upload_type").default('general'),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Decks table for card system
export const decks = pgTable('decks', {
  id: serial('id').primaryKey(),
  uuid: uuid('uuid').defaultRandom().unique(),
  title: text('title').notNull(),
  description: text('description'),
  categoryId: integer('category_id').references(() => categories.id),
  authorId: integer('author_id').references(() => users.id),
  coverImage: text('cover_image'),
  cardCount: integer('card_count').default(0),
  isPublic: boolean('is_public').default(true),
  tags: text('tags').array(),
  createdAt: timestamp('created_at').defaultNow()
});

// Deck layouts (cards) table
export const deckLayouts = pgTable('deck_layouts', {
  id: serial('id').primaryKey(),
  cardId: varchar('card_id', { length: 10 }).notNull(),
  deckId: integer('deck_id').references(() => decks.id),
  title: text('title').notNull(),
  content: text('content').notNull(), // Changed from description to content
  img: text('img'), // Image path for card
  isActive: boolean('is_active').default(true), // Added is_active field
  createdBy: integer('created_by').references(() => users.id),
  updatedBy: integer('updated_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow()
});

// Blog Categories - Dinamik kategori yönetimi
export const blogCategories = pgTable("blog_categories", {
  id: serial("id").primaryKey(),
  uuid: uuid("uuid").defaultRandom().unique(),
  name: text("name").notNull(),
  slug: text("slug").unique().notNull(),
  description: text("description"),
  iconName: text("icon_name"), // Lucide icon adı (Brain, Users, Smartphone vb.)
  color: text("color"), // Tailwind CSS sınıfı
  isActive: boolean("is_active").default(true),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Blog Subcategories - Alt kategoriler
export const blogSubcategories = pgTable("blog_subcategories", {
  id: serial("id").primaryKey(),
  uuid: uuid("uuid").defaultRandom().unique(),
  categoryId: integer("category_id").references(() => blogCategories.id),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Podcast Categories - Podcast kategorileri ve öne çıkanlar
export const podcastCategories = pgTable("podcast_categories", {
  id: serial("id").primaryKey(),
  uuid: uuid("uuid").defaultRandom().unique(),
  name: text("name").notNull(), // "Zihinsel Sağlık", "Meditasyon", "Üretkenlik", "Öne Çıkanlar"
  slug: text("slug").unique().notNull(),
  description: text("description"),
  iconName: text("icon_name"), // Lucide icon adı (Brain, Heart, Zap vb.)
  color: text("color"), // Tailwind CSS sınıfı (bg-purple-500)
  isFeatured: boolean("is_featured").default(false),
  isSpecial: boolean("is_special").default(false), // "Öne Çıkanlar" için true
  trending: boolean("trending").default(false),
  episodes: integer("episodes").default(0), // Episode sayısı
  isActive: boolean("is_active").default(true),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Podcast Episodes - Podcast bölümleri ve kategori etiketleme
export const podcastEpisodes = pgTable("podcast_episodes", {
  id: serial("id").primaryKey(),
  uuid: uuid("uuid").defaultRandom().unique(),
  title: text("title").notNull(),
  slug: text("slug").unique().notNull(),
  description: text("description"),
  summary: text("summary"),
  creator: text("creator"),
  authorId: integer("author_id").references(() => users.id),
  authorEmail: varchar("author_email", { length: 255 }),
  
  // Media dosya bilgileri
  fileUrl: text("file_url"),
  fileSize: bigint("file_size", { mode: "number" }),
  mimeType: text("mime_type"),
  durationSeconds: integer("duration_seconds"),
  
  // Görsel içerikler
  thumbnailUrl: text("thumbnail_url"),
  playerImageUrl: text("player_image_url"),
  coverImageUrl: text("cover_image_url"),
  
  // Kategori ve etiketleme
  primaryCategoryId: integer("primary_category_id").references(() => podcastCategories.id),
  secondaryCategoryIds: integer("secondary_category_ids").array(), // Çoklu kategori
  tags: text("tags").array(), // Serbest etiketler
  contentTypes: text("content_types").array(), // ASMR, Meditasyon, Eğitim vb.
  
  // İçerik özellikleri
  targetAgeGroup: text("target_age_group"), // Hedef yaş grubu
  difficultyLevel: text("difficulty_level"), // Başlangıç, Orta, İleri
  subscriptionLevel: integer("subscription_level").default(0), // 0=free, 1-5=paid levels
  language: varchar("language", { length: 50 }).default('tr'),
  
  // Durum ve istatistikler
  status: contentStatusEnum("status").default('published'),
  isActive: boolean("is_active").default(true),
  isFeatured: boolean("is_featured").default(false),
  isPremium: boolean("is_premium").default(false),
  views: integer("views").default(0),
  likes: integer("likes").default(0),
  downloads: integer("downloads").default(0),
  
  // Sıralama ve organizasyon
  sortOrder: integer("sort_order").default(0),
  seriesName: text("series_name"), // Dizi adı
  episodeNumber: integer("episode_number"), // Bölüm numarası
  seasonNumber: integer("season_number"), // Sezon numarası
  
  publishedAt: timestamp("published_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Podcast Category Assignments - Many-to-many relationship
export const podcastCategoryAssignments = pgTable("podcast_category_assignments", {
  id: serial("id").primaryKey(),
  episodeId: integer("episode_id").references(() => mediaItems.id, { onDelete: 'cascade' }),
  categoryId: integer("category_id").references(() => podcastCategories.id, { onDelete: 'cascade' }),
  assignedBy: integer("assigned_by").references(() => users.id),
  isPrimary: boolean("is_primary").default(false), // Ana kategori mi?
  assignedAt: timestamp("assigned_at").defaultNow()
});

// Content articles (for author panel) - Enhanced with category management
export const contentArticles = pgTable("content_articles", {
  id: serial("id").primaryKey(),
  uuid: uuid("uuid").defaultRandom().unique(),
  authorId: integer("author_id").references(() => users.id),
  title: text("title").notNull(),
  slug: text("slug"),
  content: text("content").notNull(),
  summary: text("summary"),
  excerpt: text("excerpt"),
  authorEmail: varchar("author_email", { length: 255 }).notNull(),
  authorName: text("author_name"),
  mediaType: mediaTypeEnum("media_type").default('text'),
  mediaUrl: text("media_url"), // Video/Audio URL
  isExternalMedia: boolean("is_external_media").default(false), // YouTube, etc.
  coverImage: text("cover_image"),
  blogTopicId: integer("blog_topic_id").references(() => blogTopics.id), // AI tarafından atanan blog topic ID
  aiCategories: text("ai_categories"), // AI kategorize sonuçları JSON string
  categoryId: integer("category_id").references(() => blogCategories.id), // Reference to blog categories
  category: text("category"), // Blog kategorisi slug'ı
  subcategory: text("subcategory"), // Blog alt kategori adı
  // Note: selectedAreaCategoryId removed - using categoryId for dual categorization
  status: contentStatusEnum("status").default('published'),
  language: varchar("language", { length: 50 }).default('tr'), // Support full language names
  languageId: integer("language_id").references(() => contentLanguages.id), // AI tarafından tespit edilen dil
  detectedLanguage: varchar("detected_language", { length: 50 }), // AI tarafından tespit edilen dil kodu
  views: integer("views").default(0),
  likes: integer("likes").default(0),
  featured: boolean("featured").default(false),
  readTime: integer("read_time"),
  originalTurkishArticleId: integer("original_turkish_article_id"), // Türkçe orijinal makale referansı
  tags: text("tags").array(),
  publishedAt: timestamp("published_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// System settings
export const systemSettings = pgTable("system_settings", {
  id: serial("id").primaryKey(),
  key: text("key").unique().notNull(),
  value: text("value"),
  description: text("description"),
  type: text("type").default('string'), // 'string', 'number', 'boolean', 'json'
  isPublic: boolean("is_public").default(false),
  updatedAt: timestamp("updated_at").defaultNow()
});

// KGTV Mail List for bulk email invitations
// KGTV Mail List - sadece KGTV TV için email listesi
export const kgtvMailList = pgTable("kgtv_mail_list", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  surname: text("surname").notNull(),
  email: text("email").unique().notNull(),
  phone: text("phone"),
  isActive: boolean("is_active").default(true),
  emailSent: boolean("email_sent").default(false),
  emailSentAt: timestamp("email_sent_at"),
  
  // Email validation fields
  emailFormatValid: boolean("email_format_valid"),
  emailDomainValid: boolean("email_domain_valid"),
  emailValidationStatus: text("email_validation_status").default('pending'), // 'pending', 'valid', 'invalid', 'error'
  emailValidationError: text("email_validation_error"),
  emailValidatedAt: timestamp("email_validated_at"),
  
  // Unsubscribe system
  unsubscribed: boolean("unsubscribed").default(false),
  unsubscribeToken: text("unsubscribe_token"),
  unsubscribedAt: timestamp("unsubscribed_at"),
  emailSentCount: integer("email_sent_count").default(0),
  lastEmailSentAt: timestamp("last_email_sent_at"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// NEFES21 Premium Users - tamamen ayrı tablo (N21 v2'den gelen premium kullanıcılar)
export const nefes21PremiumUsers = pgTable("nefes21_premium_users", {
  id: serial("id").primaryKey(),
  uuid: text("uuid").unique().notNull(),
  name: text("name").notNull(),
  surname: text("surname").notNull(),
  email: text("email").unique().notNull(),
  phone: text("phone"),
  age: integer("age"),
  gender: text("gender"), // 'male', 'female', 'unspecified'
  
  // Premium membership details
  membershipLevel: text("membership_level").default('premium'),
  membershipStartDate: timestamp("membership_start_date"),
  membershipEndDate: timestamp("membership_end_date"),
  
  // Email management
  isActive: boolean("is_active").default(true),
  emailSent: boolean("email_sent").default(false),
  emailSentAt: timestamp("email_sent_at"),
  emailSentCount: integer("email_sent_count").default(0),
  lastEmailSentAt: timestamp("last_email_sent_at"),
  
  // Email validation fields
  emailFormatValid: boolean("email_format_valid"),
  emailDomainValid: boolean("email_domain_valid"),
  emailValidationStatus: text("email_validation_status").default('pending'),
  emailValidationError: text("email_validation_error"),
  emailValidatedAt: timestamp("email_validated_at"),
  
  // Unsubscribe system
  unsubscribed: boolean("unsubscribed").default(false),
  unsubscribeToken: text("unsubscribe_token"),
  unsubscribedAt: timestamp("unsubscribed_at"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Content languages table for automatic language detection
export const contentLanguages = pgTable("content_languages", {
  id: serial("id").primaryKey(),
  code: varchar("code", { length: 10 }).unique().notNull(),
  name: text("name").notNull(),
  nativeName: text("native_name").notNull(),
  flagEmoji: varchar("flag_emoji", { length: 10 }).default(''),
  isActive: boolean("is_active").default(true),
  articleCount: integer("article_count").default(0),
  createdAt: timestamp("created_at").defaultNow()
});

// NEFES21 v2 Users - yeni CSV import sistemi için
export const nefes21V2Users = pgTable("nefes21_v2_users", {
  id: serial("id").primaryKey(),
  uuid: text("uuid").unique().notNull(),
  name: text("name").notNull(),
  surname: text("surname").notNull(),
  email: text("email").unique().notNull(),
  phone: text("phone"),
  age: integer("age"),
  gender: text("gender"), // 'male', 'female', 'unspecified'
  platform: text("platform"), // 'IOS', 'ANDROID'
  
  // Premium membership details
  membershipLevel: text("membership_level").default('premium'),
  membershipStartDate: timestamp("membership_start_date"),
  membershipEndDate: timestamp("membership_end_date"),
  
  // Email management
  isActive: boolean("is_active").default(true),
  emailSent: boolean("email_sent").default(false),
  emailSentAt: timestamp("email_sent_at"),
  emailSentCount: integer("email_sent_count").default(0),
  lastEmailSentAt: timestamp("last_email_sent_at"),
  
  // Email validation fields
  emailFormatValid: boolean("email_format_valid"),
  emailDomainValid: boolean("email_domain_valid"),
  emailValidationStatus: text("email_validation_status").default('pending'),
  emailValidationError: text("email_validation_error"),
  emailValidatedAt: timestamp("email_validated_at"),
  
  // Unsubscribe system
  unsubscribed: boolean("unsubscribed").default(false),
  unsubscribeToken: text("unsubscribe_token"),
  unsubscribedAt: timestamp("unsubscribed_at"),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Database relations
export const decksRelations = relations(decks, ({ many, one }) => ({
  layouts: many(deckLayouts),
  author: one(users, { fields: [decks.authorId], references: [users.id] }),
  category: one(categories, { fields: [decks.categoryId], references: [categories.id] })
}));

export const deckLayoutsRelations = relations(deckLayouts, ({ one }) => ({
  deck: one(decks, { fields: [deckLayouts.deckId], references: [decks.id] }),
  creator: one(users, { fields: [deckLayouts.createdBy], references: [users.id] }),
  updater: one(users, { fields: [deckLayouts.updatedBy], references: [users.id] })
}));

export const usersRelations = relations(users, ({ many, one }) => ({
  courses: many(courses),
  events: many(events),
  mediaItems: many(mediaItems),
  podcastSeries: many(podcastSeries),
  contentArticles: many(contentArticles),
  enrollments: many(courseEnrollments),
  eventRegistrations: many(eventRegistrations),
  personalAnalyses: many(personalAnalyses),
  notifications: many(notifications),
  subscription: one(userSubscriptions),
  uploads: many(fileUploads)
}));

export const podcastSeriesRelations = relations(podcastSeries, ({ one, many }) => ({
  author: one(users, { fields: [podcastSeries.authorId], references: [users.id] }),
  category: one(categories, { fields: [podcastSeries.categoryId], references: [categories.id] }),
  podcastCategory: one(podcastCategories, { fields: [podcastSeries.podcastCategoryId], references: [podcastCategories.id] }),
  episodes: many(mediaItems)
}));

export const mediaItemsRelations = relations(mediaItems, ({ one }) => ({
  author: one(users, { fields: [mediaItems.authorId], references: [users.id] }),
  category: one(categories, { fields: [mediaItems.categoryId], references: [categories.id] }),
  podcastCategory: one(podcastCategories, { fields: [mediaItems.podcastCategoryId], references: [podcastCategories.id] }),
  podcastSeries: one(podcastSeries, { fields: [mediaItems.podcastSeriesId], references: [podcastSeries.id] })
}));

export const podcastCategoriesRelations = relations(podcastCategories, ({ many }) => ({
  podcastSeries: many(podcastSeries),
  mediaItems: many(mediaItems),
  episodes: many(podcastEpisodes),
  categoryAssignments: many(podcastCategoryAssignments)
}));

export const podcastEpisodesRelations = relations(podcastEpisodes, ({ one, many }) => ({
  author: one(users, { fields: [podcastEpisodes.authorId], references: [users.id] }),
  primaryCategory: one(podcastCategories, { fields: [podcastEpisodes.primaryCategoryId], references: [podcastCategories.id] }),
  categoryAssignments: many(podcastCategoryAssignments)
}));

export const podcastCategoryAssignmentsRelations = relations(podcastCategoryAssignments, ({ one }) => ({
  episode: one(podcastEpisodes, { fields: [podcastCategoryAssignments.episodeId], references: [podcastEpisodes.id] }),
  category: one(podcastCategories, { fields: [podcastCategoryAssignments.categoryId], references: [podcastCategories.id] }),
  assignedByUser: one(users, { fields: [podcastCategoryAssignments.assignedBy], references: [users.id] })
}));

export const blogAuthorsRelations = relations(blogAuthors, ({ many }) => ({
  blogPosts: many(blogPosts)
}));

export const blogPostsRelations = relations(blogPosts, ({ one }) => ({
  author: one(blogAuthors, { fields: [blogPosts.authorId], references: [blogAuthors.id] }),
  category: one(categories, { fields: [blogPosts.categoryId], references: [categories.id] })
}));

export const coursesRelations = relations(courses, ({ one, many }) => ({
  instructor: one(users, { fields: [courses.instructorId], references: [users.id] }),
  category: one(categories, { fields: [courses.categoryId], references: [categories.id] }),
  modules: many(courseModules),
  enrollments: many(courseEnrollments)
}));

export const eventsRelations = relations(events, ({ one, many }) => ({
  instructor: one(users, { fields: [events.instructorId], references: [users.id] }),
  category: one(categories, { fields: [events.categoryId], references: [categories.id] }),
  registrations: many(eventRegistrations)
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  courses: many(courses),
  events: many(events),
  blogPosts: many(blogPosts),
  mediaItems: many(mediaItems),
  podcastSeries: many(podcastSeries),
  contentArticles: many(contentArticles)
}));

export const siteImagesRelations = relations(siteImages, ({}) => ({}));

// User Favorites table - Kullanıcıların favori içerikleri
export const userFavorites = pgTable("user_favorites", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  contentType: text("content_type").notNull(), // 'podcast', 'blog', 'course', 'event'
  contentId: integer("content_id").notNull(),
  createdAt: timestamp("created_at").defaultNow()
});

export const userFavoritesRelations = relations(userFavorites, ({ one }) => ({
  user: one(users, { fields: [userFavorites.userId], references: [users.id] })
}));

// Zod schemas for validation
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  uuid: true,
  createdAt: true,
  updatedAt: true,
  lastLogin: true
});

export const insertCourseSchema = createInsertSchema(courses).omit({
  id: true,
  uuid: true,
  createdAt: true,
  updatedAt: true,
  enrollmentCount: true,
  ratingAverage: true,
  ratingCount: true
});

export const insertEventSchema = createInsertSchema(events).omit({
  id: true,
  uuid: true,
  createdAt: true,
  updatedAt: true,
  currentParticipants: true
});

export const insertBlogAuthorSchema = createInsertSchema(blogAuthors).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const insertBlogPostSchema = createInsertSchema(blogPosts).omit({
  id: true,
  uuid: true,
  createdAt: true,
  updatedAt: true,
  viewsCount: true,
  publishedAt: true
});

export const insertBlogCategorySchema = createInsertSchema(blogCategories).omit({
  id: true,
  uuid: true,
  createdAt: true,
  updatedAt: true
});

export const insertBlogSubcategorySchema = createInsertSchema(blogSubcategories).omit({
  id: true,
  uuid: true,
  createdAt: true,
  updatedAt: true
});

export const insertContentArticleSchema = createInsertSchema(contentArticles).omit({
  id: true,
  uuid: true,
  createdAt: true,
  updatedAt: true,
  views: true,
  likes: true,
  publishedAt: true
});

export const insertPersonalAnalysisSchema = createInsertSchema(personalAnalyses).omit({
  id: true,
  uuid: true,
  createdAt: true,
  updatedAt: true,
  viewsCount: true
});

export const insertSiteImageSchema = createInsertSchema(siteImages).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const insertUserFavoriteSchema = createInsertSchema(userFavorites).omit({
  id: true,
  createdAt: true
});

export const insertKgtvMailListSchema = createInsertSchema(kgtvMailList).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  emailValidatedAt: true,
  emailSentAt: true,
  unsubscribedAt: true,
  lastEmailSentAt: true
});

export const insertNefes21PremiumUserSchema = createInsertSchema(nefes21PremiumUsers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  emailValidatedAt: true,
  emailSentAt: true,
  unsubscribedAt: true,
  lastEmailSentAt: true
});

export const insertNefes21V2UserSchema = createInsertSchema(nefes21V2Users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  emailValidatedAt: true,
  emailSentAt: true,
  unsubscribedAt: true,
  lastEmailSentAt: true
});

export const insertPodcastSeriesSchema = createInsertSchema(podcastSeries).omit({
  id: true,
  uuid: true,
  createdAt: true,
  updatedAt: true,
  totalEpisodes: true,
  totalDurationSeconds: true
});

export const insertMediaItemSchema = createInsertSchema(mediaItems).omit({
  id: true,
  uuid: true,
  createdAt: true,
  updatedAt: true,
  viewsCount: true,
  likesCount: true
});

export const insertPodcastCategorySchema = createInsertSchema(podcastCategories).omit({
  id: true,
  uuid: true,
  episodes: true,
  createdAt: true,
  updatedAt: true
});

export const insertPodcastEpisodeSchema = createInsertSchema(podcastEpisodes).omit({
  id: true,
  uuid: true,
  views: true,
  likes: true,
  downloads: true,
  publishedAt: true,
  createdAt: true,
  updatedAt: true
});

export const insertPodcastCategoryAssignmentSchema = createInsertSchema(podcastCategoryAssignments).omit({
  id: true,
  assignedAt: true
});

export const insertContentLanguageSchema = createInsertSchema(contentLanguages).omit({
  id: true,
  createdAt: true,
  articleCount: true
});

export const insertMediaProgressSchema = createInsertSchema(mediaProgress).omit({
  id: true,
  uuid: true,
  createdAt: true,
  updatedAt: true
});

// Type exports
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type MediaProgress = typeof mediaProgress.$inferSelect;
export type InsertMediaProgress = z.infer<typeof insertMediaProgressSchema>;
export type Course = typeof courses.$inferSelect;
export type InsertCourse = z.infer<typeof insertCourseSchema>;
export type Event = typeof events.$inferSelect;
export type InsertEvent = z.infer<typeof insertEventSchema>;
export type BlogAuthor = typeof blogAuthors.$inferSelect;
export type InsertBlogAuthor = z.infer<typeof insertBlogAuthorSchema>;
export type BlogPost = typeof blogPosts.$inferSelect;
export type InsertBlogPost = z.infer<typeof insertBlogPostSchema>;
export type ContentArticle = typeof contentArticles.$inferSelect;
export type InsertContentArticle = z.infer<typeof insertContentArticleSchema>;
export type PersonalAnalysis = typeof personalAnalyses.$inferSelect;
export type InsertPersonalAnalysis = z.infer<typeof insertPersonalAnalysisSchema>;
export type Category = typeof categories.$inferSelect;
export type CourseModule = typeof courseModules.$inferSelect;
export type PodcastSeries = typeof podcastSeries.$inferSelect;
export type InsertPodcastSeries = z.infer<typeof insertPodcastSeriesSchema>;
export type MediaItem = typeof mediaItems.$inferSelect;
export type InsertMediaItem = z.infer<typeof insertMediaItemSchema>;
export type Notification = typeof notifications.$inferSelect;
export type UserSubscription = typeof userSubscriptions.$inferSelect;
export type FileUpload = typeof fileUploads.$inferSelect;
export type SiteImage = typeof siteImages.$inferSelect;
export type InsertSiteImage = z.infer<typeof insertSiteImageSchema>;
export type PodcastCategory = typeof podcastCategories.$inferSelect;
export type InsertPodcastCategory = z.infer<typeof insertPodcastCategorySchema>;
export type Deck = typeof decks.$inferSelect;
export type InsertDeck = typeof decks.$inferInsert;
export type DeckLayout = typeof deckLayouts.$inferSelect;
export type InsertDeckLayout = typeof deckLayouts.$inferInsert;
export type KgtvMailList = typeof kgtvMailList.$inferSelect;
export type InsertKgtvMailList = z.infer<typeof insertKgtvMailListSchema>;
export type Nefes21PremiumUser = typeof nefes21PremiumUsers.$inferSelect;
export type InsertNefes21PremiumUser = z.infer<typeof insertNefes21PremiumUserSchema>;
export type Nefes21V2User = typeof nefes21V2Users.$inferSelect;
export type InsertNefes21V2User = z.infer<typeof insertNefes21V2UserSchema>;
export type BlogCategory = typeof blogCategories.$inferSelect;
export type InsertBlogCategory = z.infer<typeof insertBlogCategorySchema>;
export type BlogSubcategory = typeof blogSubcategories.$inferSelect;
export type InsertBlogSubcategory = z.infer<typeof insertBlogSubcategorySchema>;
export type PodcastEpisode = typeof podcastEpisodes.$inferSelect;
export type InsertPodcastEpisode = z.infer<typeof insertPodcastEpisodeSchema>;
export type PodcastCategoryAssignment = typeof podcastCategoryAssignments.$inferSelect;
export type InsertPodcastCategoryAssignment = z.infer<typeof insertPodcastCategoryAssignmentSchema>;
export type ContentLanguage = typeof contentLanguages.$inferSelect;
export type InsertContentLanguage = z.infer<typeof insertContentLanguageSchema>;

// Membership packages for user subscriptions
export const membershipPackages = pgTable("membership_packages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  price: decimal("price", { precision: 10, scale: 2 }),
  duration: integer("duration"), // in days
  features: text("features").array(),
  isActive: boolean("is_active").default(true),
  maxCourses: integer("max_courses"),
  maxEvents: integer("max_events"),
  hasPersonalAnalysis: boolean("has_personal_analysis").default(false),
  hasPremiumContent: boolean("has_premium_content").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// User migration log
export const userMigrationLog = pgTable("user_migration_log", {
  id: serial("id").primaryKey(),
  batchId: text("batch_id").notNull(),
  sourceWebsite: text("source_website").notNull(),
  totalUsers: integer("total_users"),
  successfulMigrations: integer("successful_migrations"),
  failedMigrations: integer("failed_migrations"),
  migrationData: json("migration_data"),
  errors: text("errors").array(),
  status: text("status").default('pending'), // pending, processing, completed, failed
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at")
});

// User comments/testimonials table
export const userComments = pgTable("user_comments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  adSoyadMaskeli: text("ad_soyad_maskeli").notNull(), // e.g., "Ayşe B."
  meslek: text("meslek").notNull(), // profession
  yorum: text("yorum").notNull(), // comment text
  durum: text("durum").default('bekliyor').notNull(), // 'bekliyor', 'onaylandi', 'reddedildi'
  rating: integer("rating"), // 1-5 stars (optional)
  userEmail: text("user_email"), // for admin tracking
  userIp: text("user_ip"), // for admin tracking
  eklemeTarihi: timestamp("ekleme_tarihi").defaultNow(),
  onayTarihi: timestamp("onay_tarihi"),
  onaylayanAdmin: integer("onaylayan_admin").references(() => users.id)
});

export const userCommentsRelations = relations(userComments, ({ one }) => ({
  user: one(users, {
    fields: [userComments.userId],
    references: [users.id],
  }),
  approvedBy: one(users, {
    fields: [userComments.onaylayanAdmin],
    references: [users.id],
  }),
}));

// AI Backup system table for undo functionality
export const aiBackups = pgTable("ai_backups", {
  id: serial("id").primaryKey(),
  uuid: uuid("uuid").defaultRandom().unique(),
  operationType: aiOperationTypeEnum("operation_type").notNull(),
  targetType: text("target_type").notNull(), // 'content_article', 'blog_post', etc.
  targetId: integer("target_id").notNull(),
  authorId: integer("author_id").references(() => users.id).notNull(),
  backupData: json("backup_data").notNull(), // Complete backup of original data
  operationDetails: json("operation_details"), // AI provider, custom prompt, etc.
  createdAt: timestamp("created_at").defaultNow(),
  restoredAt: timestamp("restored_at"),
  isRestored: boolean("is_restored").default(false)
});

export const aiBackupsRelations = relations(aiBackups, ({ one }) => ({
  author: one(users, {
    fields: [aiBackups.authorId],
    references: [users.id],
  }),
}));

export type MembershipPackage = typeof membershipPackages.$inferSelect;
export type InsertMembershipPackage = typeof membershipPackages.$inferInsert;
export type UserMigrationLog = typeof userMigrationLog.$inferSelect;
export type InsertUserMigrationLog = typeof userMigrationLog.$inferInsert;
export type UserComment = typeof userComments.$inferSelect;
export type InsertUserComment = typeof userComments.$inferInsert;
export type AIBackup = typeof aiBackups.$inferSelect;
export type InsertAIBackup = typeof aiBackups.$inferInsert;


export const insertMembershipPackageSchema = createInsertSchema(membershipPackages);
export const insertUserMigrationLogSchema = createInsertSchema(userMigrationLog);
export const insertUserCommentSchema = createInsertSchema(userComments).omit({
  id: true,
  eklemeTarihi: true,
  onayTarihi: true,
  onaylayanAdmin: true
});

export const insertAIBackupSchema = createInsertSchema(aiBackups).omit({
  id: true,
  uuid: true,
  createdAt: true,
  restoredAt: true,
  isRestored: true
});



// Store/Shop products table
export const storeProducts = pgTable("store_products", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  category: text("category"), // 'Kişisel Gelişim', 'Kişisel Gelişim ve Farkındalık', 'Kuantum', 'Aile İlişkileri'
  price: decimal("price", { precision: 10, scale: 2 }),
  currency: text("currency").default('TRY'),
  
  // Purchase links
  internalLink: text("internal_link"), // Site içi ödeme
  externalLink: text("external_link"), // Harici mağaza
  turkeyPurchaseLink: text("turkey_purchase_link"),
  europePurchaseLink: text("europe_purchase_link"),
  
  // Status and metadata
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  createdBy: integer("created_by").references(() => users.id)
});

// Store product reviews/comments
export const storeProductReviews = pgTable("store_product_reviews", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").references(() => storeProducts.id).notNull(),
  userId: integer("user_id").references(() => users.id),
  userName: text("user_name").notNull(), // Masked name like "Ayşe B."
  rating: integer("rating"), // 1-5 stars
  comment: text("comment").notNull(),
  isApproved: boolean("is_approved").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  approvedAt: timestamp("approved_at"),
  approvedBy: integer("approved_by").references(() => users.id)
});

// Store announcements for email marketing
export const storeAnnouncements = pgTable("store_announcements", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  targetAudience: text("target_audience").default('all'), // 'all', 'members', 'customers'
  sentAt: timestamp("sent_at"),
  sentBy: integer("sent_by").references(() => users.id),
  recipientCount: integer("recipient_count").default(0),
  createdAt: timestamp("created_at").defaultNow()
});



// Relations for store tables
export const storeProductsRelations = relations(storeProducts, ({ one, many }) => ({
  creator: one(users, {
    fields: [storeProducts.createdBy],
    references: [users.id],
  }),
  reviews: many(storeProductReviews),
}));

export const storeProductReviewsRelations = relations(storeProductReviews, ({ one }) => ({
  product: one(storeProducts, {
    fields: [storeProductReviews.productId],
    references: [storeProducts.id],
  }),
  user: one(users, {
    fields: [storeProductReviews.userId],
    references: [users.id],
  }),
  approver: one(users, {
    fields: [storeProductReviews.approvedBy],
    references: [users.id],
  }),
}));

export const storeAnnouncementsRelations = relations(storeAnnouncements, ({ one }) => ({
  sender: one(users, {
    fields: [storeAnnouncements.sentBy],
    references: [users.id],
  }),
}));

// Types for store
export type StoreProduct = typeof storeProducts.$inferSelect;
export type InsertStoreProduct = typeof storeProducts.$inferInsert;
export type StoreProductReview = typeof storeProductReviews.$inferSelect;
export type InsertStoreProductReview = typeof storeProductReviews.$inferInsert;
export type StoreAnnouncement = typeof storeAnnouncements.$inferSelect;
export type InsertStoreAnnouncement = typeof storeAnnouncements.$inferInsert;

export const insertStoreProductSchema = createInsertSchema(storeProducts).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const insertStoreProductReviewSchema = createInsertSchema(storeProductReviews).omit({
  id: true,
  createdAt: true,
  approvedAt: true,
  approvedBy: true
});

export const insertStoreAnnouncementSchema = createInsertSchema(storeAnnouncements).omit({
  id: true,
  createdAt: true,
  sentAt: true,
  recipientCount: true
});

// Nefes21com E-bülten Users Table
export const nefes21comEbultenUsers = pgTable('nefes21com_ebulten_users', {
  id: serial('id').primaryKey(),
  uuid: uuid('uuid').defaultRandom().notNull(),
  name: varchar('name', { length: 100 }),
  surname: varchar('surname', { length: 100 }),
  email: varchar('email', { length: 255 }).notNull().unique(),
  phone: varchar('phone', { length: 50 }),
  subscription_date: timestamp('subscription_date').defaultNow().notNull(),
  is_active: boolean('is_active').default(true).notNull(),
  email_verified: boolean('email_verified').default(false).notNull(),
  last_activity: timestamp('last_activity'),
  unsubscribe_reason: text('unsubscribe_reason'),
  import_source: varchar('import_source', { length: 100 }).default('manual').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Nefes21com E-bülten User types
export type Nefes21comEbultenUser = typeof nefes21comEbultenUsers.$inferSelect;
export type InsertNefes21comEbultenUser = typeof nefes21comEbultenUsers.$inferInsert;

export const insertNefes21comEbultenUserSchema = createInsertSchema(nefes21comEbultenUsers).omit({
  id: true,
  uuid: true,
  created_at: true,
  updated_at: true
});

// Blog Topics table - Duygular odaklı konu başlıkları için
export const blogTopics = pgTable("blog_topics", {
  id: serial("id").primaryKey(),
  title: text("title").notNull().unique(),
  category: text("category").notNull(), // Ana kategori (Zihin ve Duyguların Dansı, Farkındalık ve Ruhsal Derinlik, vb.)
  articleCount: integer("article_count").default(0), // Gerçek makale sayısı
  isActive: boolean("is_active").default(true),
  colorScheme: text("color_scheme"), // JSON string for color scheme
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Blog Topics Relations
export const blogTopicsRelations = relations(blogTopics, ({ many }) => ({
  articles: many(contentArticles),
}));

// Blog Topics Types
export type BlogTopic = typeof blogTopics.$inferSelect;
export type InsertBlogTopic = typeof blogTopics.$inferInsert;

export const insertBlogTopicSchema = createInsertSchema(blogTopics).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

// Translation Jobs table - Çeviri işlerini takip etmek için
export const translationJobs = pgTable("translation_jobs", {
  id: serial("id").primaryKey(),
  uuid: uuid("uuid").defaultRandom().unique(),
  authorId: integer("author_id").references(() => users.id).notNull(),
  authorEmail: varchar("author_email", { length: 255 }).notNull(),
  jobType: varchar("job_type", { length: 50 }).default('batch_translation').notNull(), // batch_translation, ai_categorization, etc.
  status: varchar("status", { length: 50 }).default('pending').notNull(), // pending, in_progress, completed, failed, paused
  targetLanguage: text("target_language"), // For translation jobs - can store multiple languages
  totalArticles: integer("total_articles").default(0),
  processedArticles: integer("processed_articles").default(0),
  successfulArticles: integer("successful_articles").default(0),
  failedArticles: integer("failed_articles").default(0),
  duplicateArticles: integer("duplicate_articles").default(0),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  lastProcessedAt: timestamp("last_processed_at"),
  errorMessage: text("error_message"),
  progressData: json("progress_data"), // Store detailed progress info
  userFriendlyDescription: text("user_friendly_description"), // Easy to understand description
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Author Notifications table - Yazar bildirimleri için
export const authorNotifications = pgTable("author_notifications", {
  id: serial("id").primaryKey(),
  uuid: uuid("uuid").defaultRandom().unique(),
  authorId: integer("author_id").references(() => users.id).notNull(),
  authorEmail: varchar("author_email", { length: 255 }).notNull(),
  type: varchar("type", { length: 50 }).notNull(), // translation_completed, translation_failed, ai_categorization_completed, etc.
  title: text("title").notNull(), // User-friendly title
  message: text("message").notNull(), // User-friendly message
  actionRequired: boolean("action_required").default(false), // Whether user can click to continue
  actionUrl: text("action_url"), // URL to continue incomplete task
  actionData: json("action_data"), // Data needed to continue task
  relatedJobId: integer("related_job_id").references(() => translationJobs.id),
  isRead: boolean("is_read").default(false),
  isActionCompleted: boolean("is_action_completed").default(false),
  priority: varchar("priority", { length: 20 }).default('normal'), // high, normal, low
  expiresAt: timestamp("expires_at"), // For temporary notifications
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Translation Jobs Relations
export const translationJobsRelations = relations(translationJobs, ({ one, many }) => ({
  author: one(users, { fields: [translationJobs.authorId], references: [users.id] }),
  notifications: many(authorNotifications)
}));

// Author Notifications Relations
export const authorNotificationsRelations = relations(authorNotifications, ({ one }) => ({
  author: one(users, { fields: [authorNotifications.authorId], references: [users.id] }),
  relatedJob: one(translationJobs, { fields: [authorNotifications.relatedJobId], references: [translationJobs.id] })
}));

// Types
export type TranslationJob = typeof translationJobs.$inferSelect;
export type InsertTranslationJob = typeof translationJobs.$inferInsert;
export type AuthorNotification = typeof authorNotifications.$inferSelect;
export type InsertAuthorNotification = typeof authorNotifications.$inferInsert;

// Insert schemas
export const insertTranslationJobSchema = createInsertSchema(translationJobs).omit({
  id: true,
  uuid: true,
  createdAt: true,
  updatedAt: true
});

export const insertAuthorNotificationSchema = createInsertSchema(authorNotifications).omit({
  id: true,
  uuid: true,
  createdAt: true,
  updatedAt: true
});

// Content Likes Types
export type ContentLike = typeof contentLikes.$inferSelect;
export type InsertContentLike = typeof contentLikes.$inferInsert;

export const insertContentLikeSchema = createInsertSchema(contentLikes).omit({
  id: true
});

// User Playlists - Podcast ve medya için playlist sistemi
export const userPlaylists = pgTable("user_playlists", {
  id: serial("id").primaryKey(),
  uuid: uuid("uuid").defaultRandom().unique(),
  userId: integer("user_id").references(() => users.id).notNull(),
  name: text("name").notNull(),
  description: text("description"),
  isPublic: boolean("is_public").default(false),
  coverImageUrl: text("cover_image_url"),
  mediaCount: integer("media_count").default(0),
  totalDurationMinutes: integer("total_duration_minutes").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Playlist Items - Playlist içindeki medya öğeleri
export const playlistItems = pgTable("playlist_items", {
  id: serial("id").primaryKey(),
  playlistId: integer("playlist_id").references(() => userPlaylists.id).notNull(),
  mediaId: integer("media_id").references(() => mediaItems.id).notNull(),
  addedAt: timestamp("added_at").defaultNow(),
  orderIndex: integer("order_index").default(0)
});

// Media Ratings - 1-5 yıldız değerlendirme sistemi
export const mediaRatings = pgTable("media_ratings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  mediaId: integer("media_id").references(() => mediaItems.id).notNull(),
  rating: integer("rating").notNull(), // 1-5 yıldız
  review: text("review"), // İsteğe bağlı yorum
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Playlist Types
export type UserPlaylist = typeof userPlaylists.$inferSelect;
export type InsertUserPlaylist = typeof userPlaylists.$inferInsert;
export type PlaylistItem = typeof playlistItems.$inferSelect;
export type InsertPlaylistItem = typeof playlistItems.$inferInsert;
export type MediaRating = typeof mediaRatings.$inferSelect;
export type InsertMediaRating = typeof mediaRatings.$inferInsert;

export const insertUserPlaylistSchema = createInsertSchema(userPlaylists).omit({
  id: true,
  uuid: true,
  createdAt: true,
  updatedAt: true
});

export const insertPlaylistItemSchema = createInsertSchema(playlistItems).omit({
  id: true
});

export const insertMediaRatingSchema = createInsertSchema(mediaRatings).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});



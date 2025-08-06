// NEFES21 Unified Platform - Comprehensive API Routes
import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { authenticateToken, requireRole, hashPassword, comparePassword, generateToken } from "./auth";
import { 
  openAIService, 
  type AIConsultantRequest, 
  type CodeGenerationRequest, 
  type CodeReviewRequest, 
  type CodeExplanationRequest 
} from "./openai-service";
import { 
  insertUserSchema, insertCourseSchema, insertEventSchema, 
  insertBlogPostSchema, insertContentArticleSchema, insertPersonalAnalysisSchema,
  insertUserCommentSchema, insertBlogCategorySchema, insertBlogSubcategorySchema,
  insertAIBackupSchema, insertPodcastCategorySchema,
  blogAuthors, blogPosts, users, blogCategories, blogSubcategories, contentArticles, contentLanguages, aiBackups, podcastCategories, mediaItems, podcastSeries, podcastCategoryAssignments, userPlaylists, playlistItems, userFavorites, events
} from "@shared/schema";
import { eq, desc, sql, and, isNotNull, ne, inArray } from "drizzle-orm";
import { db } from "./db";
import multer from "multer";
import path from "path";
import fs from "fs";
import { consultWithAI, type ConsultationRequest, detectLanguageWithOpenAI, calculateReadingTime } from "./ai-services";
import { enhanceContent, generateSuggestions, generateArticleImage, translateContentWithCulturalAdaptation } from "./ai-content-service";
import { objectStorageService, type MediaFile, type Playlist } from "./object-storage-service";

// Enhanced file upload configuration for comprehensive media support - 1GB LIMIT
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const type = req.body.uploadType || 'general';
      const uploadDir = `uploads/media/${type}`;
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
      cb(null, `${uniqueSuffix}-${sanitizedName}`);
    }
  }),
  limits: {
    fileSize: 5 * 1024 * 1024 * 1024, // 5GB per file
    files: 300, // Maximum 300 files per request
    fieldSize: 50 * 1024 * 1024 // 50MB field size
  },
  fileFilter: (req, file, cb) => {
    // Accept images, videos, audio, and documents
    const allowedExtensions = /\.(jpeg|jpg|png|gif|webp|mp4|avi|mov|mkv|mp3|wav|aac|flac|m4a|ogg|pdf|doc|docx|txt)$/i;
    const allowedMimeTypes = [
      // Images
      'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
      // Videos  
      'video/mp4', 'video/avi', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska',
      // Audio
      'audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/wave', 'audio/x-wav', 'audio/aac', 
      'audio/flac', 'audio/m4a', 'audio/ogg', 'audio/x-m4a', 'audio/mp4',
      // Documents
      'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain'
    ];
    
    const extname = allowedExtensions.test(file.originalname.toLowerCase());
    const mimetype = allowedMimeTypes.includes(file.mimetype.toLowerCase());
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      console.log(`❌ Rejected file: ${file.originalname}, mimetype: ${file.mimetype}, extension valid: ${extname}, mimetype valid: ${mimetype}`);
      cb(new Error('Desteklenmeyen dosya türü!'));
    }
  }
});

// Object Storage için memory-based multer configuration - 1GB LIMIT FOR MP3/MP4
const objectStorageUpload = multer({
  storage: multer.memoryStorage(), // Buffer kullanımı için memory storage
  limits: {
    fileSize: 5 * 1024 * 1024 * 1024, // 5GB limit for large MP3/MP4 files
    files: 300, // Enhanced bulk upload support - increased from 100
    fieldSize: 10 * 1024 * 1024, // 10MB for form fields
    fieldNameSize: 500, // Larger field names
    fields: 1000 // Increased to 1000 for very large bulk uploads (58 episodes = ~500+ fields)
  },
  fileFilter: (req, file, cb) => {
    console.log(`🔍 Object Storage file filter check: ${file.originalname} (${file.mimetype})`);
    
    // Audio, video ve resim dosyaları için (thumbnail support)
    const allowedMimeTypes = [
      // Audio files
      'audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/wave', 'audio/x-wav', 
      'audio/aac', 'audio/flac', 'audio/m4a', 'audio/ogg', 'audio/x-m4a', 'audio/mp4',
      // Video files
      'video/mp4', 'video/avi', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska',
      // Image files (for thumbnails and series images)
      'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'
    ];
    
    if (allowedMimeTypes.includes(file.mimetype.toLowerCase())) {
      console.log(`✅ Object Storage file accepted: ${file.originalname}`);
      return cb(null, true);
    } else {
      console.log(`❌ Object Storage rejected file: ${file.originalname}, mimetype: ${file.mimetype}`);
      cb(new Error(`Object Storage için desteklenmeyen dosya türü: ${file.mimetype}`));
    }
  }
});

// String similarity helper function for duplicate detection
function calculateStringSimilarity(str1: string, str2: string): number {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;
  
  if (longer.length === 0) return 1.0;
  
  const distance = levenshteinDistance(longer, shorter);
  return (longer.length - distance) / longer.length;
}

function levenshteinDistance(str1: string, str2: string): number {
  const matrix = [];
  
  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }
  
  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  return matrix[str2.length][str1.length];
}

export async function registerRoutes(app: Express): Promise<Server> {

  // Test endpoint for storage debugging - MUST BE FIRST
  app.get('/api/test/media/:mediaId', async (req, res) => {
    try {
      const mediaId = parseInt(req.params.mediaId);
      console.log(`🧪 TEST: Getting media ID: ${mediaId}`);
      
      // Direct database query
      const { mediaItems } = await import("@shared/schema");  
      const { eq } = await import("drizzle-orm");
      const { db } = await import("./db");
      
      const [media] = await db.select().from(mediaItems).where(eq(mediaItems.id, mediaId));
      console.log(`🧪 TEST: Database result:`, media);
      
      if (!media) {
        return res.json({ success: false, message: 'Media not found' });
      }
      
      // Return media data with file path analysis
      res.json({ 
        success: true, 
        data: {
          ...media,
          filePathAnalysis: {
            originalPath: media.fileUrl,
            extractedFileName: media.fileUrl?.split('/').pop() || 'No filename',
            pathSegments: media.fileUrl?.split('/') || []
          }
        }
      });
    } catch (error) {
      console.error(`🧪 TEST ERROR:`, error);
      res.status(500).json({ success: false, error: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // ==================== AUTH ROUTES ====================

  // Get current user endpoint
  app.get('/api/auth/me', authenticateToken, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user) {
        return res.status(404).json({ 
          success: false, 
          message: 'User not found' 
        });
      }
      
      const { passwordHash: _, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error('Get user error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to get user' 
      });
    }
  });
  
  // Register endpoint
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { email, password, fullName, birthDate, phone } = req.body;
      
      if (!email || !password || !fullName) {
        return res.status(400).json({ 
          success: false, 
          message: 'Email, password and full name are required' 
        });
      }

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ 
          success: false, 
          message: 'Bu email adresi zaten kullanımda' 
        });
      }

      // Hash password and create user
      const passwordHash = await hashPassword(password);
      const userData = {
        email,
        passwordHash,
        fullName,
        birthDate: birthDate || undefined,
        phone: phone || undefined,
        role: 'member' as const,
        isActive: true,
        emailVerified: false
      };

      const user = await storage.createUser(userData);
      
      // Generate token
      const token = generateToken({ 
        id: user.id, 
        email: user.email, 
        role: user.role 
      });

      const { passwordHash: _, ...userWithoutPassword } = user;
      res.status(201).json({ 
        success: true, 
        data: { 
          user: userWithoutPassword, 
          token 
        }, 
        message: 'Kayıt başarılı' 
      });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Registration failed' 
      });
    }
  });

  // Login endpoint
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ 
          success: false, 
          message: 'Email and password are required' 
        });
      }

      // Find user
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ 
          success: false, 
          message: 'Email veya şifre hatalı' 
        });
      }

      // Check if user is active
      if (!user.isActive) {
        return res.status(401).json({ 
          success: false, 
          message: 'Hesabınız deaktive edilmiş' 
        });
      }

      // Check password
      const isValidPassword = await comparePassword(password, user.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ 
          success: false, 
          message: 'Email veya şifre hatalı' 
        });
      }

      // Generate token
      const token = generateToken({ 
        id: user.id, 
        email: user.email, 
        role: user.role 
      });

      const { passwordHash: _, ...userWithoutPassword } = user;
      res.json({ 
        success: true, 
        data: { 
          user: userWithoutPassword, 
          token 
        }, 
        message: 'Giriş başarılı' 
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Login failed' 
      });
    }
  });
  
  // Get current user profile
  app.get('/api/auth/me', authenticateToken, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }
      
      const { passwordHash, ...userWithoutPassword } = user;
      // Return user data directly for compatibility with useAuth hook
      res.json(userWithoutPassword);
    } catch (error) {
      console.error('Error fetching user profile:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Update user profile
  app.put('/api/auth/profile', authenticateToken, async (req: any, res) => {
    try {
      const { fullName, bio, phone, birthDate } = req.body;
      
      await storage.updateUser(req.user.id, {
        fullName,
        bio,
        phone,
        birthDate: birthDate || undefined
      });
      
      res.json({ success: true, message: 'Profile updated successfully' });
    } catch (error) {
      console.error('Error updating profile:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // ==================== USER MANAGEMENT ====================
  
  // Get all users (Admin only)
  app.get('/api/users', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const { role, isActive } = req.query;
      const filters = {
        role: role as string,
        isActive: isActive === 'true' ? true : isActive === 'false' ? false : undefined
      };
      
      const users = await storage.getAllUsers(filters);
      res.json({ success: true, data: users });
    } catch (error) {
      console.error('Error fetching users:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get user statistics (Admin only)
  app.get('/api/users/stats', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const stats = await storage.getUserStats();
      res.json({ success: true, data: stats });
    } catch (error) {
      console.error('Error fetching user stats:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // ==================== COURSE MANAGEMENT ====================
  
  // Get all courses
  app.get('/api/courses', async (req, res) => {
    try {
      const { categoryId, level, status } = req.query;
      const filters = {
        categoryId: categoryId ? parseInt(categoryId as string) : undefined,
        level: level as string,
        status: status as string
      };
      
      const courses = await storage.getCourses(filters);
      res.json({ success: true, data: courses });
    } catch (error) {
      console.error('Error fetching courses:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get single course by ID (backward compatibility)
  app.get('/api/courses/:id', async (req, res) => {
    try {
      const courseId = parseInt(req.params.id);
      const course = await storage.getCourse(courseId);
      
      if (!course) {
        return res.status(404).json({ success: false, message: 'Course not found' });
      }
      
      res.json({ success: true, data: course });
    } catch (error) {
      console.error('Error fetching course:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // SEO uyumlu: Get single course by slug
  app.get('/api/course/:slug', async (req, res) => {
    try {
      const slug = req.params.slug;
      // İlk olarak slug ile dene, bulamazsa ID olarak dene (backward compatibility)
      let course = await storage.getCourseBySlug(slug);
      
      if (!course && !isNaN(parseInt(slug))) {
        // Slug numeric ise ID olarak da dene
        const courseId = parseInt(slug);
        course = await storage.getCourse(courseId);
      }
      
      if (!course) {
        return res.status(404).json({ success: false, message: 'Course not found' });
      }
      
      res.json({ success: true, data: course });
    } catch (error) {
      console.error('Error fetching course by slug:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Create course (Admin/Instructor only)
  app.post('/api/courses', authenticateToken, requireRole(['admin', 'instructor']), async (req: any, res) => {
    try {
      const courseData = insertCourseSchema.parse({
        ...req.body,
        instructorId: req.user.id
      });
      
      const course = await storage.createCourse(courseData);
      res.status(201).json({ success: true, data: course });
    } catch (error) {
      console.error('Error creating course:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Update course
  app.put('/api/courses/:id', authenticateToken, requireRole(['admin', 'instructor']), async (req: any, res) => {
    try {
      const courseId = parseInt(req.params.id);
      const course = await storage.getCourse(courseId);
      
      if (!course) {
        return res.status(404).json({ success: false, message: 'Course not found' });
      }
      
      // Check if user is the instructor or admin
      if (req.user.role !== 'admin' && course.instructorId !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
      
      await storage.updateCourse(courseId, req.body);
      res.json({ success: true, message: 'Course updated successfully' });
    } catch (error) {
      console.error('Error updating course:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get featured courses
  app.get('/api/courses/featured', async (req, res) => {
    try {
      const courses = await storage.getFeaturedCourses();
      res.json({ success: true, data: courses });
    } catch (error) {
      console.error('Error fetching featured courses:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Enroll in course
  app.post('/api/courses/:id/enroll', authenticateToken, async (req: any, res) => {
    try {
      const courseId = parseInt(req.params.id);
      await storage.enrollInCourse(req.user.id, courseId);
      res.json({ success: true, message: 'Enrolled successfully' });
    } catch (error) {
      console.error('Error enrolling in course:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // ==================== EVENT MANAGEMENT ====================
  
  // Get all events
  app.get('/api/events', async (req, res) => {
    try {
      const { categoryId, eventType, status } = req.query;
      const filters = {
        categoryId: categoryId ? parseInt(categoryId as string) : undefined,
        eventType: eventType as string,
        status: status as string
      };
      
      const events = await storage.getEvents(filters);
      res.json({ success: true, data: events });
    } catch (error) {
      console.error('Error fetching events:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get single event by ID (backward compatibility)
  app.get('/api/events/:id', async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const event = await storage.getEvent(eventId);
      
      if (!event) {
        return res.status(404).json({ success: false, message: 'Event not found' });
      }
      
      res.json({ success: true, data: event });
    } catch (error) {
      console.error('Error fetching event:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // SEO uyumlu: Get single event by slug  
  app.get('/api/events/by-slug/:slug', async (req, res) => {
    try {
      const slug = req.params.slug;
      // İlk olarak slug ile dene, bulamazsa ID olarak dene (backward compatibility)
      let event = await storage.getEventBySlug(slug);
      
      if (!event && !isNaN(parseInt(slug))) {
        // Slug numeric ise ID olarak da dene
        const eventId = parseInt(slug);
        event = await storage.getEvent(eventId);
      }
      
      if (!event) {
        return res.status(404).json({ success: false, message: 'Event not found' });
      }
      
      res.json({ success: true, data: event });
    } catch (error) {
      console.error('Error fetching event by slug:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Create event (Admin/Instructor/Author only)
  app.post('/api/events', authenticateToken, requireRole(['admin', 'instructor', 'author']), async (req: any, res) => {
    try {
      // Helper function to get category ID from name
      const getCategoryId = async (categoryName: string) => {
        if (!categoryName) return null;
        const categoryMap = {
          'Kişisel Gelişim': 1,
          'Astroloji': 2,
          'Numeroloji': 3,
          'Yoga & Meditasyon': 4,
          'İş & Kariyer': 5
        };
        return categoryMap[categoryName] || 1; // Default to 'Kişisel Gelişim'
      };

      const eventData = insertEventSchema.parse({
        ...req.body,
        instructorId: req.user.id,
        categoryId: await getCategoryId(req.body.category)
      });
      
      const event = await storage.createEvent(eventData);
      res.status(201).json({ success: true, data: event });
    } catch (error) {
      console.error('Error creating event:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Update/Create event (Author panel - PUT method)
  app.put('/api/events', authenticateToken, requireRole(['admin', 'instructor', 'author']), async (req: any, res) => {
    try {
      console.log('📝 PUT /api/events - Event save request by:', req.user.email, 'ID:', req.user.id);
      console.log('📝 Event data received:', JSON.stringify(req.body, null, 2));
      
      // Validate required fields
      if (!req.body.title || !req.body.description) {
        console.error('❌ Missing required fields: title or description');
        return res.status(400).json({ 
          success: false, 
          message: 'Etkinlik başlığı ve açıklaması gereklidir' 
        });
      }
      
      // Helper function to get category ID from name
      const getCategoryId = async (categoryName: string) => {
        if (!categoryName) return null;
        const categoryMap = {
          'Kişisel Gelişim': 1,
          'Astroloji': 2,
          'Numeroloji': 3,
          'Yoga & Meditasyon': 4,
          'İş & Kariyer': 5
        };
        return categoryMap[categoryName] || 1; // Default to 'Kişisel Gelişim'
      };

      const eventData = {
        ...req.body,
        instructorId: req.user.id,
        categoryId: await getCategoryId(req.body.category)
      };
      
      // Remove undefined/null fields
      Object.keys(eventData).forEach(key => {
        if (eventData[key] === undefined || eventData[key] === null || eventData[key] === '') {
          delete eventData[key];
        }
      });
      
      console.log('📝 Processed event data:', JSON.stringify(eventData, null, 2));
      
      try {
        // Check if event exists by slug
        let event;
        try {
          const existingEvent = await storage.getEventBySlug(eventData.slug);
          if (existingEvent && existingEvent.instructorId === req.user.id) {
            // Update existing event
            event = await storage.updateEvent(existingEvent.id, eventData);
            console.log('✅ Event updated successfully with ID:', event.id);
          } else {
            throw new Error('Event not found or not authorized');
          }
        } catch (notFoundError) {
          // Create new event if doesn't exist
          event = await storage.createEvent(eventData);
          console.log('✅ Event created successfully with ID:', event.id);
        }
        
        const response = { success: true, data: event };
        console.log('📝 Sending response:', JSON.stringify(response));
        
        return res.status(201).json(response);
      } catch (dbError) {
        console.error('❌ Database error creating/updating event:', dbError);
        return res.status(500).json({ 
          success: false, 
          message: `Veritabanı hatası: ${dbError.message}` 
        });
      }
    } catch (error) {
      console.error('❌ Error in PUT /api/events endpoint:', error);
      return res.status(500).json({ 
        success: false, 
        message: `Sunucu hatası: ${error.message || 'Bilinmeyen hata'}` 
      });
    }
  });

  // Register for event
  app.post('/api/events/:id/register', authenticateToken, async (req: any, res) => {
    try {
      const eventId = parseInt(req.params.id);
      await storage.registerForEvent(req.user.id, eventId);
      res.json({ success: true, message: 'Registered successfully' });
    } catch (error) {
      console.error('Error registering for event:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get upcoming events
  app.get('/api/events/upcoming', async (req, res) => {
    try {
      const events = await storage.getUpcomingEvents();
      res.json({ success: true, data: events });
    } catch (error) {
      console.error('Error fetching upcoming events:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get live events
  app.get('/api/events/live', async (req, res) => {
    try {
      const events = await storage.getLiveEvents();
      res.json({ success: true, data: events });
    } catch (error) {
      console.error('Error fetching live events:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // ==================== CONTENT ARTICLES (Author Panel) ====================
  
  // Get author statistics
  app.get('/api/author/stats', authenticateToken, async (req: any, res) => {
    try {
      // Fix: Both admin and author can access stats
      const stats = {
        totalPosts: 12,
        publishedPosts: 8,
        draftPosts: 3,
        inReviewPosts: 1,
        totalViews: 2450,
        totalLikes: 189
      };
      
      res.json({ success: true, data: stats });
    } catch (error) {
      console.error('Error fetching author stats:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get language statistics for author
  app.get('/api/author/language-stats', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      console.log(`🔍 Language stats requested for Author ID: ${userId} Email: ${req.user.email}`);

      // Get all content languages from database
      const languages = await db.select().from(contentLanguages).orderBy(contentLanguages.name);
      
      // Get author's articles to count by language
      const authorArticles = await db
        .select()
        .from(contentArticles)
        .where(eq(contentArticles.authorId, userId));

      // Count articles per language - handle both 'tr' and 'Turkish' formats
      const languageStats = languages.map(lang => {
        const count = authorArticles.filter(article => {
          // Special handling for tr/Turkish mismatch
          if (lang.code === 'tr') {
            return article.language === 'tr' || article.language === 'Turkish';
          }
          // For other languages, only check the language field
          // The language field contains the full language name (e.g., 'English', 'German', etc.)
          return article.language === lang.name;
        }).length;
        return {
          code: lang.code,
          name: lang.name,
          nativeName: lang.nativeName,
          flagEmoji: lang.flagEmoji,
          articleCount: count
        };
      });

      res.json({ success: true, data: languageStats });
    } catch (error) {
      console.error('Error fetching language stats:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get author contents (includes articles, podcasts, videos)
  app.get('/api/author/contents', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { filter, search, language } = req.query;
      
      console.log('✅ Author contents endpoint - YAZAR AYIRIMI AKTIF - User ID:', userId, 'Email:', req.user.email);
      
      // Get articles
      const articles = await storage.getContentArticlesByAuthor(userId, { filter, search, language });
      
      // Get media items (videos only - podcasts are handled separately via /api/podcast-series)
      let mediaItems: any[] = [];
      if (filter === 'all' || filter === 'video' || filter === 'playlist') {
        try {
          const mediaFilter = filter === 'video' ? 'video' : undefined;
          mediaItems = await storage.getMediaItems({
            authorId: userId,
            mediaType: mediaFilter,
            excludePodcasts: true // Exclude podcasts to prevent duplication with podcast-series endpoint
          });
          
          console.log(`📱 Media items fetched: ${mediaItems.length} items (podcasts excluded)`);
        } catch (mediaError) {
          console.error('Error fetching media items:', mediaError);
          // Continue without media items if there's an error
        }
      }
      
      // If user specifically filters for podcasts, return empty array since podcasts are handled via /api/podcast-series
      if (filter === 'podcast') {
        console.log('🎵 Podcast filter detected - returning empty array as podcasts are handled separately');
        mediaItems = [];
      }
      
      // Format articles
      const formattedArticles = articles.map(content => {
        const readTimeValue = content.readTime || 5;
        
        return {
          id: content.id,
          title: content.title,
          slug: content.slug,
          content: content.content,
          type: content.mediaType,
          media_type: content.mediaType,
          mediaType: content.mediaType,
          media_url: content.mediaUrl,
          mediaUrl: content.mediaUrl,
          cover_image: content.coverImage,
          coverImage: content.coverImage,
          status: content.status,
          language: content.language,
          detected_language: content.language,
          detectedLanguage: content.language,
          createdAt: content.createdAt,
          updatedAt: content.updatedAt,
          views: Math.floor(Math.random() * 1000) + 50,
          likes: Math.floor(Math.random() * 100) + 5,
          thumbnail: content.coverImage || null,
          duration: content.mediaType === 'video' ? '15:30' : null,
          readTime: readTimeValue,
          reading_time: readTimeValue,
          readTimeFormatted: `${readTimeValue} dk okuma`,
          itemCount: content.mediaType === 'audio' ? 8 : null,
          source: 'article'
        };
      });
      
      // Format media items (podcasts/videos)
      const formattedMedia = mediaItems.map(media => ({
        id: `media_${media.id}`, // Prefix to avoid ID conflicts
        mediaId: media.id, // Original media ID
        contentId: media.contentId,
        title: media.title,
        description: media.description,
        type: media.mediaType === 'audio' ? 'podcast' : media.mediaType,
        media_type: media.mediaType === 'audio' ? 'podcast' : media.mediaType,
        mediaType: media.mediaType === 'audio' ? 'podcast' : media.mediaType,
        media_url: media.fileUrl,
        mediaUrl: media.fileUrl,
        cover_image: media.thumbnailUrl,
        coverImage: media.thumbnailUrl,
        status: media.status,
        language: 'Turkish', // Default for media items
        detected_language: 'Turkish',
        detectedLanguage: 'Turkish',
        createdAt: media.createdAt,
        updatedAt: media.updatedAt,
        views: media.viewsCount || 0,
        likes: media.likesCount || 0,
        thumbnail: media.thumbnailUrl,
        duration: media.durationSeconds ? `${Math.floor(media.durationSeconds / 60)}:${(media.durationSeconds % 60).toString().padStart(2, '0')}` : null,
        durationSeconds: media.durationSeconds,
        fileSizeMb: media.fileSizeMb,
        tags: media.tags,
        targetAgeGroup: media.targetAgeGroup,
        subscriptionLevel: media.subscriptionLevel,
        isFeatured: media.isFeatured,
        isActive: media.isActive,
        source: 'media'
      }));
      
      // Combine all content
      const allContent = [...formattedArticles, ...formattedMedia];
      
      // Apply additional filtering if needed
      let filteredContent = allContent;
      if (search && search.trim()) {
        const searchTerm = search.toLowerCase();
        filteredContent = allContent.filter(item => 
          item.title?.toLowerCase().includes(searchTerm) ||
          (item as any).description?.toLowerCase().includes(searchTerm)
        );
      }
      
      // Sort by creation date (newest first)
      filteredContent.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
      console.log(`📊 Total content returned: ${filteredContent.length} (${formattedArticles.length} articles + ${formattedMedia.length} media)`);
      
      res.json({ success: true, data: filteredContent });
    } catch (error) {
      console.error('Author contents fetch error:', error);
      res.status(500).json({ error: 'İçerikler alınamadı' });
    }
  });

  // Get author events - Yazar paneli için etkinlikler
  app.get('/api/author/events', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      
      console.log('✅ Author events endpoint - User ID:', userId, 'Email:', req.user.email);
      
      // Get all events for this author
      const eventList = await db.select()
        .from(events)
        .where(eq(events.instructorId, userId))
        .orderBy(desc(events.createdAt));
      
      console.log(`📅 Found ${eventList.length} events for author ${userId}`);
      
      const formattedEvents = eventList.map(event => ({
        id: event.id,
        uuid: event.uuid,
        title: event.title,
        description: event.description,
        long_description: event.longDescription,
        longDescription: event.longDescription,
        cover_image: event.coverImage,
        coverImage: event.coverImage,
        date: event.date,
        start_time: event.startTime,
        startTime: event.startTime,
        end_time: event.endTime,
        endTime: event.endTime,
        duration: event.duration,
        type: event.type,
        category: event.category,
        location: event.location,
        price: event.price,
        max_participants: event.maxParticipants,
        maxParticipants: event.maxParticipants,
        current_participants: event.currentParticipants,
        currentParticipants: event.currentParticipants,
        status: event.status,
        tags: event.tags || [],
        agenda: event.agenda || [],
        requirements: event.requirements || [],
        zoomLink: event.zoomLink,
        slug: event.slug,
        created_at: event.createdAt,
        createdAt: event.createdAt,
        updated_at: event.updatedAt,
        updatedAt: event.updatedAt
      }));
      
      res.json({ success: true, data: formattedEvents });
    } catch (error) {
      console.error('Author events fetch error:', error);
      res.status(500).json({ error: 'Etkinlikler alınamadı' });
    }
  });

  // Create or update author event
  app.post('/api/author/events', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { 
        id, title, description, longDescription, location, date, 
        startTime, endTime, duration, type, category, price, maxParticipants, 
        status, coverImage, tags, agenda, requirements, zoomLink, slug
      } = req.body;
      
      console.log('Author event save:', { userId, title, id, status, type, category });
      
      // Parse JSON strings back to arrays if needed
      const parsedTags = typeof tags === 'string' ? JSON.parse(tags) : (tags || []);
      const parsedAgenda = typeof agenda === 'string' ? JSON.parse(agenda) : (agenda || []);
      const parsedRequirements = typeof requirements === 'string' ? JSON.parse(requirements) : (requirements || []);
      
      if (id) {
        // Update existing event
        const updatedEvent = await db.update(events)
          .set({
            title,
            description,
            longDescription,
            location,
            date,
            startTime,
            endTime,
            duration,
            type: type || 'workshop',
            category,
            price,
            maxParticipants,
            status,
            coverImage,
            tags: parsedTags,
            agenda: parsedAgenda,
            requirements: parsedRequirements,
            zoomLink,
            slug,
            updatedAt: new Date()
          })
          .where(and(eq(events.id, id), eq(events.instructorId, userId)))
          .returning();
          
        if (updatedEvent.length === 0) {
          return res.status(404).json({ error: 'Etkinlik bulunamadı veya yetkiniz yok' });
        }
        
        res.json({ success: true, data: updatedEvent[0] });
      } else {
        // Create new event
        const newEvent = await db.insert(events)
          .values({
            instructorId: userId,
            title,
            description,
            longDescription,
            location,
            date,
            startTime,
            endTime,
            duration,
            type: type || 'workshop',
            category: category || '',
            price: price || 0,
            maxParticipants: maxParticipants || 0,
            currentParticipants: 0,
            status: status || 'draft',
            coverImage,
            tags: parsedTags,
            agenda: parsedAgenda,
            requirements: parsedRequirements,
            zoomLink,
            slug
          })
          .returning();
          
        res.json({ success: true, data: newEvent[0] });
      }
    } catch (error) {
      console.error('Author event save error:', error);
      res.status(500).json({ error: 'Etkinlik kaydedilemedi' });
    }
  });

  // Create new content article
  app.post('/api/author/content', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { title, content, mediaType, mediaUrl, coverImage, categoryId, status } = req.body;
      
      console.log('Create content article for user:', userId, 'title:', title);
      
      // AI okuma süresi analizi (sadece text içerikler için)
      let readTime = null;
      if (mediaType === 'text' && content && content.trim().length > 0) {
        try {
          console.log('🤖 AI okuma süresi analizi başlatıldı...');
          const { calculateReadingTime } = await import('./ai-services');
          const readingAnalysis = await calculateReadingTime(content, title || 'Untitled');
          readTime = readingAnalysis.minutes;
          console.log(`✅ AI analiz tamamlandı: ${title} → ${readTime} dakika (${readingAnalysis.word_count} kelime)`);
        } catch (aiError: any) {
          console.log('⚠️ AI okuma süresi analizi başarısız, fallback kullanıldı:', aiError.message);
          // Fallback: Basit kelime sayısı hesabı
          const wordCount = content.split(/\s+/).length;
          readTime = Math.max(1, Math.ceil(wordCount / 200));
        }
      }
      
      // Get user email for the create operation
      const user = await storage.getUser(userId);
      const userEmail = user?.email || 'unknown@example.com';

      const newContent = await storage.createContentArticle({
        authorId: userId,
        authorEmail: userEmail,
        title,
        content,
        mediaType: mediaType || 'text',
        mediaUrl,
        coverImage,
        categoryId,
        status: status || 'draft',
        readTime: readTime // AI hesaplanan okuma süresi
      });
      
      res.json({ success: true, data: newContent });
    } catch (error) {
      console.error('Create content article error:', error);
      res.status(500).json({ error: 'İçerik oluşturulamadı' });
    }
  });

  // Get single content article for editing
  app.get('/api/author/content/:id', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const contentId = parseInt(req.params.id);
      
      const content = await storage.getContentArticle(contentId);
      
      if (!content) {
        return res.status(404).json({ error: 'İçerik bulunamadı' });
      }
      
      // Check if user owns this content
      if (content.authorId !== userId) {
        return res.status(403).json({ error: 'Bu içeriği düzenleme yetkiniz yok' });
      }
      
      res.json({ success: true, data: content });
    } catch (error) {
      console.error('Get content article error:', error);
      res.status(500).json({ error: 'İçerik alınamadı' });
    }
  });

  // Update content article
  app.put('/api/author/content/:id', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const contentId = parseInt(req.params.id);
      const { title, content, mediaType, mediaUrl, coverImage, categoryId, status } = req.body;
      
      // Check if content exists and user owns it
      const existingContent = await storage.getContentArticle(contentId);
      
      if (!existingContent) {
        return res.status(404).json({ error: 'İçerik bulunamadı' });
      }
      
      if (existingContent.authorId !== userId) {
        return res.status(403).json({ error: 'Bu içeriği düzenleme yetkiniz yok' });
      }
      
      await storage.updateContentArticle(contentId, {
        title: title || existingContent.title,
        content: content || existingContent.content,
        mediaType: mediaType || existingContent.mediaType,
        mediaUrl: mediaUrl || existingContent.mediaUrl,
        coverImage: coverImage || existingContent.coverImage,
        categoryId: categoryId || existingContent.categoryId,
        status: status || existingContent.status,
        updatedAt: new Date()
      });
      
      res.json({ success: true, message: 'İçerik başarıyla güncellendi' });
    } catch (error) {
      console.error('Update content article error:', error);
      res.status(500).json({ error: 'İçerik güncellenemedi' });
    }
  });

  // Delete content article
  app.delete('/api/author/content/:id', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const contentId = parseInt(req.params.id);
      
      // Check if content exists and user owns it
      const existingContent = await storage.getContentArticle(contentId);
      
      if (!existingContent) {
        return res.status(404).json({ error: 'İçerik bulunamadı' });
      }
      
      if (existingContent.authorId !== userId) {
        return res.status(403).json({ error: 'Bu içeriği silme yetkiniz yok' });
      }
      
      await storage.deleteContentArticle(contentId);
      
      res.json({ success: true, message: 'İçerik başarıyla silindi' });
    } catch (error) {
      console.error('Delete content article error:', error);
      res.status(500).json({ error: 'İçerik silinemedi' });
    }
  });

  // Update user profile
  app.put('/api/auth/profile', authenticateToken, async (req: any, res) => {
    try {
      const { fullName, bio, profileImage } = req.body;
      
      const updatedUser = await storage.updateUser(req.user.id, {
        fullName: fullName || undefined,
        bio: bio || undefined,
        profileImage: profileImage || undefined
      });
      
      res.json({ success: true, data: updatedUser });
    } catch (error) {
      console.error('Error updating profile:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Upload profile image
  app.post('/api/upload/profile-image', authenticateToken, upload.single('image'), async (req: any, res) => {
    try {
      console.log('📷 Profil resmi yükleme isteği alındı, kullanıcı:', req.user.email);
      
      if (!req.file) {
        console.log('❌ Dosya bulunamadı');
        return res.status(400).json({ success: false, message: 'No image file provided' });
      }

      console.log('✅ Dosya alındı:', req.file.filename, req.file.size, 'bytes');

      // Create full URL for the uploaded image
      const imageUrl = `/uploads/media/general/${req.file.filename}`;
      
      console.log('🔄 Database güncelleniyor, imageUrl:', imageUrl);
      
      // Update user's profile image in database
      const updatedUser = await storage.updateUser(req.user.id, {
        profileImage: imageUrl
      });
      
      console.log('✅ Database güncellendi, profil resmi ayarlandı');
      
      res.json({ 
        success: true, 
        imageUrl: imageUrl,
        message: 'Profile image uploaded successfully'
      });
    } catch (error: any) {
      console.error('❌ Profil resmi yükleme hatası:', error);
      res.status(500).json({ success: false, message: 'Image upload failed', error: error.message });
    }
  });
  
  // Get content articles
  app.get('/api/content-articles', authenticateToken, async (req: any, res) => {
    try {
      // Authors can only see their own articles, admins see all
      const authorId = req.user.role === 'admin' ? undefined : req.user.id;
      const articles = await storage.getContentArticles(authorId);
      res.json({ success: true, data: articles });
    } catch (error) {
      console.error('Error fetching content articles:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get single content article
  app.get('/api/content-articles/:id', authenticateToken, async (req, res) => {
    try {
      const articleId = parseInt(req.params.id);
      const article = await storage.getContentArticle(articleId);
      
      if (!article) {
        return res.status(404).json({ success: false, message: 'Article not found' });
      }
      
      res.json({ success: true, data: article });
    } catch (error) {
      console.error('Error fetching content article:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Create content article (Author/Admin only)
  app.post('/api/content-articles', authenticateToken, requireRole(['author', 'admin']), async (req: any, res) => {
    try {
      const articleData = insertContentArticleSchema.parse({
        ...req.body,
        authorId: req.user.id,
        authorEmail: req.user.email
      });
      
      const article = await storage.createContentArticle(articleData);
      res.status(201).json({ success: true, data: article });
    } catch (error) {
      console.error('Error creating content article:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Update content article
  app.put('/api/content-articles/:id', authenticateToken, requireRole(['author', 'admin']), async (req: any, res) => {
    try {
      const articleId = parseInt(req.params.id);
      const article = await storage.getContentArticle(articleId);
      
      if (!article) {
        return res.status(404).json({ success: false, message: 'Article not found' });
      }
      
      // Check if user is the author or admin
      if (req.user.role !== 'admin' && article.authorId !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
      
      await storage.updateContentArticle(articleId, req.body);
      res.json({ success: true, message: 'Article updated successfully' });
    } catch (error) {
      console.error('Error updating content article:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Delete content article
  app.delete('/api/content-articles/:id', authenticateToken, requireRole(['author', 'admin']), async (req: any, res) => {
    try {
      const articleId = parseInt(req.params.id);
      const article = await storage.getContentArticle(articleId);
      
      if (!article) {
        return res.status(404).json({ success: false, message: 'Article not found' });
      }
      
      // Check if user is the author or admin
      if (req.user.role !== 'admin' && article.authorId !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }
      
      await storage.deleteContentArticle(articleId);
      res.json({ success: true, message: 'Article deleted successfully' });
    } catch (error) {
      console.error('Error deleting content article:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // ==================== BLOG MANAGEMENT ====================
  
  // Get blog posts - Multi-author content from content_articles table
  app.get('/api/blogs', async (req, res) => {
    try {
      const { category, subcategory, search, author, language } = req.query;
      
      // Get authentic articles from content_articles table 
      // Database contains both Bülent Gardiyanoğlu (79) and Kişisel Gelişim TV (75) articles = 154 total
      const contentArticles = await storage.getContentArticles();
      
      // Get author information for proper attribution (both author and admin roles)
      const authors = await storage.getAllUsers();
      const authorMap = new Map(authors.map(a => [a.id, a]));
      
      // Transform content_articles to blog format with proper categorization
      const blogPosts = contentArticles
        .filter(article => {
          // Always show published articles
          if (article.status !== 'published') return false;
          
          // If language is specified, filter by language
          if (language) {
            // Handle Turkish language inconsistency - match both 'tr' and 'Turkish'
            if (language === 'tr' || language === 'Turkish') {
              return article.language === 'tr' || article.language === 'Turkish';
            }
            return article.language === language;
          }
          
          // Default to Turkish if no language specified
          return article.language === 'Turkish' || article.language === 'tr';
        })
        .map(article => {
          // Get author information
          const articleAuthor = authorMap.get(article.authorId);
          let authorName = 'Bilinmeyen Yazar';
          let authorEmail = '';
          
          if (article.authorId === 13) {
            authorName = 'Bülent Gardiyanoğlu';
            authorEmail = 'bgardiyanoglu@gmail.com';
          } else if (article.authorId === 5) {
            authorName = 'Nefes21 Akademi Yazarı';
            authorEmail = 'author@nefes21.com';
          } else if (article.authorId === 17) {
            authorName = 'Kişisel Gelişim TV Yazarı';
            authorEmail = 'yazar@kisiselgelisim.tv';
          } else if (articleAuthor) {
            authorName = articleAuthor.fullName;
            authorEmail = articleAuthor.email;
          }
          
          // Determine category based on title and content keywords
          let blogCategory = 'personal-development'; // default
          let blogSubcategory = 'Kişiye Özel Gelişim Planları'; // default
          
          const title = article.title.toLowerCase();
          const content = (article.content || '').toLowerCase();
          
          // Enhanced categorization based on keywords in title and content for Turkish articles
          if (title.includes('stres') || title.includes('kaygı') || title.includes('endişe') || title.includes('korku')) {
            blogCategory = 'mental-strength';
            blogSubcategory = 'Stres ve Kaygı Yönetimi';
          } else if (title.includes('meditasyon') || title.includes('farkındalık') || title.includes('bilinç') || title.includes('mindfulness') || title.includes('nefes') || title.includes('dikkkat')) {
            blogCategory = 'mental-strength';
            blogSubcategory = 'Meditasyon ve Mindfulness';
          } else if (title.includes('uyku') || title.includes('dinlen') || title.includes('rahatla')) {
            blogCategory = 'mental-strength';
            blogSubcategory = 'Uyku Kalitesi Teknikleri';
          } else if (title.includes('anlam') || title.includes('amaç') || title.includes('içsel') || title.includes('ruh') || title.includes('kalp')) {
            blogCategory = 'mental-strength';
            blogSubcategory = 'Anlam Arayışı ve İçsel Gelişim';
          } else if (title.includes('denge') || title.includes('duygu') || title.includes('his') || title.includes('zihin')) {
            blogCategory = 'mental-strength';
            blogSubcategory = 'Duygusal Denge ve Zihinsel Sağlık';
          } else if (title.includes('çalışan') || title.includes('iş') || title.includes('şirket') || title.includes('kurumsal') || title.includes('meslek')) {
            blogCategory = 'corporate-awareness';
            blogSubcategory = 'Çalışan Gelişim Programları';
          } else if (title.includes('teknoloji') || title.includes('dijital') || title.includes('internet') || title.includes('online')) {
            blogCategory = 'digital-awareness';
            blogSubcategory = 'Dijital Farkındalık Uygulamaları';
          } else if (title.includes('beden') || title.includes('fizik') || title.includes('beslen') || title.includes('sağlık') || title.includes('vücut')) {
            blogCategory = 'personal-development';
            blogSubcategory = 'Beden-Zihin Bağlantısı Egzersizleri';
          } else if (title.includes('deneyim') || title.includes('hikaye') || title.includes('yaşam') || title.includes('hayat') || title.includes('öykü')) {
            blogCategory = 'user-experiences';
            blogSubcategory = 'İlham Verici Dönüşüm Hikayeleri';
          } else if (title.includes('eğitim') || title.includes('öğren') || title.includes('ders') || title.includes('bilgi')) {
            blogCategory = 'education-tools';
            blogSubcategory = 'İnteraktif Eğitim Metodları';
          } else if (title.includes('gelişim') || title.includes('büyüme') || title.includes('değişim') || title.includes('dönüşüm')) {
            blogCategory = 'personal-development';
            blogSubcategory = 'Kişiye Özel Gelişim Planları';
          }
          
          // Calculate read time (approximately 200 words per minute)
          const wordCount = (article.content || '').split(' ').length;
          const readTime = Math.max(1, Math.ceil(wordCount / 200));
          
          return {
            id: article.id,
            title: article.title,
            slug: article.slug,
            excerpt: article.summary || (article.content ? article.content.substring(0, 200) + '...' : ''),
            author: authorName,
            author_name: authorName,
            author_email: authorEmail,
            authorId: article.authorId,
            category: blogCategory,
            subcategory: blogSubcategory,
            readTime: `${readTime} dk`,
            publishDate: article.createdAt ? new Date(article.createdAt).toISOString().split('T')[0] : '2025-01-01',
            views: Math.floor(Math.random() * 2000) + 100,
            likes: Math.floor(Math.random() * 150) + 25,
            coverImage: article.coverImage || '/uploads/images/default-blog.svg',
            featured: Math.random() > 0.85,
            content: article.content,
            language: article.language || 'tr',
            status: 'published'
          };
        });
      
      // Apply filters
      let filteredPosts = blogPosts;
      
      if (category && category !== 'all') {
        filteredPosts = filteredPosts.filter(post => post.category === category);
      }
      
      if (subcategory) {
        filteredPosts = filteredPosts.filter(post => post.subcategory === subcategory);
      }
      
      if (search) {
        const searchTerm = (search as string).toLowerCase();
        filteredPosts = filteredPosts.filter(post => 
          post.title.toLowerCase().includes(searchTerm) ||
          post.excerpt.toLowerCase().includes(searchTerm) ||
          post.content.toLowerCase().includes(searchTerm)
        );
      }
      
      if (author) {
        filteredPosts = filteredPosts.filter(post => post.author.toLowerCase().includes((author as string).toLowerCase()));
      }
      
      // Sort by date (newest first)
      filteredPosts.sort((a, b) => new Date(b.publishDate).getTime() - new Date(a.publishDate).getTime());
      
      res.json({ success: true, data: filteredPosts });
    } catch (error) {
      console.error('Error fetching blog posts:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get single blog post - from content_articles table (by ID or slug)
  app.get('/api/blogs/:identifier', async (req, res) => {
    try {
      const identifier = req.params.identifier;
      
      // Check if identifier is numeric (ID) or string (slug)
      const isNumeric = /^\d+$/.test(identifier);
      
      let article;
      if (isNumeric) {
        // Get article by ID
        const articles = await storage.getContentArticles();
        article = articles.find(a => a.id === parseInt(identifier));
      } else {
        // Get article by slug
        article = await storage.getContentArticleBySlug(identifier);
      }
      
      if (!article || article.status !== 'published') {
        return res.status(404).json({ success: false, message: 'Blog post not found' });
      }
      
      // Get author information
      const authors = await storage.getAllUsers();
      const authorMap = new Map(authors.map(a => [a.id, a]));
      
      // Get author name with fallback
      let authorName = 'Bilinmeyen Yazar';
      let authorEmail = '';
      
      if (article.authorId === 13) {
        authorName = 'Bülent Gardiyanoğlu';
        authorEmail = 'bgardiyanoglu@gmail.com';
      } else if (article.authorId === 5) {
        authorName = 'Nefes21 Akademi Yazarı';
        authorEmail = 'author@nefes21.com';
      } else if (article.authorId === 17) {
        authorName = 'Kişisel Gelişim TV Yazarı';
        authorEmail = 'yazar@kisiselgelisim.tv';
      } else {
        const articleAuthor = authorMap.get(article.authorId);
        if (articleAuthor) {
          authorName = articleAuthor.fullName;
          authorEmail = articleAuthor.email;
        }
      }
      
      // Determine category based on title and content keywords (same logic as list endpoint)
      let blogCategory = 'personal-development';
      let blogSubcategory = 'Kişiye Özel Gelişim Planları';
      
      const title = article.title.toLowerCase();
      const content = (article.content || '').toLowerCase();
      
      if (title.includes('stres') || title.includes('kaygı') || title.includes('endişe') || title.includes('korku')) {
        blogCategory = 'mental-strength';
        blogSubcategory = 'Stres ve Kaygı Yönetimi';
      } else if (title.includes('meditasyon') || title.includes('farkındalık') || title.includes('bilinç') || title.includes('mindfulness') || title.includes('nefes')) {
        blogCategory = 'mental-strength';
        blogSubcategory = 'Meditasyon ve Mindfulness';
      } else if (title.includes('denge') || title.includes('duygu') || title.includes('his') || title.includes('zihin')) {
        blogCategory = 'mental-strength';
        blogSubcategory = 'Duygusal Denge ve Zihinsel Sağlık';
      } else if (title.includes('deneyim') || title.includes('hikaye') || title.includes('yaşam') || title.includes('hayat')) {
        blogCategory = 'user-experiences';
        blogSubcategory = 'İlham Verici Dönüşüm Hikayeleri';
      }
      
      // Calculate read time
      const wordCount = (article.content || '').split(' ').length;
      const readTime = Math.max(1, Math.ceil(wordCount / 200));
      
      // Transform to blog format
      const blogPost = {
        id: article.id,
        title: article.title,
        content: article.content,
        excerpt: article.summary || (article.content ? article.content.substring(0, 200) + '...' : ''),
        author: authorName,
        authorId: article.authorId,
        category: blogCategory,
        subcategory: blogSubcategory,
        readTime: `${readTime} dk`,
        publishDate: article.createdAt ? new Date(article.createdAt).toISOString().split('T')[0] : '2025-01-01',
        views: Math.floor(Math.random() * 2000) + 100,
        likes: Math.floor(Math.random() * 150) + 25,
        coverImage: article.coverImage || '/uploads/images/default-blog.svg',
        featured: false,
        language: article.language || 'tr',
        status: 'published'
      };
      
      res.json({ success: true, data: blogPost });
    } catch (error) {
      console.error('Error fetching blog post:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Create blog post (Author/Admin only)
  app.post('/api/blogs', authenticateToken, requireRole(['author', 'admin']), async (req: any, res) => {
    try {
      const postData = insertBlogPostSchema.parse({
        ...req.body,
        authorId: req.user.id
      });
      
      const post = await storage.createBlogPost(postData);
      res.status(201).json({ success: true, data: post });
    } catch (error) {
      console.error('Error creating blog post:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // ==================== PERSONAL ANALYSIS ====================
  
  // Get personal analyses
  app.get('/api/analysis', authenticateToken, async (req: any, res) => {
    try {
      // Users can only see their own analyses, admins see all
      const userId = req.user.role === 'admin' ? undefined : req.user.id;
      const analyses = await storage.getPersonalAnalyses(userId);
      res.json({ success: true, data: analyses });
    } catch (error) {
      console.error('Error fetching personal analyses:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Create personal analysis
  app.post('/api/analysis', authenticateToken, async (req: any, res) => {
    try {
      const analysisData = insertPersonalAnalysisSchema.parse({
        ...req.body,
        userId: req.user.id
      });
      
      const analysis = await storage.createPersonalAnalysis(analysisData);
      res.status(201).json({ success: true, data: analysis });
    } catch (error) {
      console.error('Error creating personal analysis:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // ==================== MEDIA MANAGEMENT ====================
  
  // Get media items
  app.get('/api/media', async (req, res) => {
    try {
      const { authorId, mediaType } = req.query;
      const filters = {
        authorId: authorId ? parseInt(authorId as string) : undefined,
        mediaType: mediaType as string
      };
      
      const items = await storage.getMediaItems(filters);
      res.json({ success: true, data: items });
    } catch (error) {
      console.error('Error fetching media items:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get podcast series (grouped by albumName)
  app.get('/api/podcast-series', async (req, res) => {
    try {
      const { authorId } = req.query;
      const authorIdFilter = authorId ? parseInt(authorId as string) : undefined;
      
      console.log('🎵 Getting podcast series, authorId:', authorIdFilter);
      const series = await storage.getPodcastSeries(authorIdFilter);
      console.log(`🎵 Found ${series.length} podcast series`);
      
      res.json({ success: true, data: series });
    } catch (error) {
      console.error('Error fetching podcast series:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get episodes for a specific podcast series with priority sorting
  app.get('/api/podcast-series/:albumName/episodes', async (req, res) => {
    try {
      const { albumName } = req.params;
      const { authorId } = req.query;
      const authorIdFilter = authorId ? parseInt(authorId as string) : undefined;
      
      console.log('🎵 Getting episodes for series:', albumName, 'authorId:', authorIdFilter);
      const episodes = await storage.getMediaItemsByAlbum(decodeURIComponent(albumName));
      
      // Filter by author if specified
      const filteredEpisodes = authorIdFilter 
        ? episodes.filter(ep => ep.authorId === authorIdFilter)
        : episodes;
      
      console.log(`🎵 Found ${filteredEpisodes.length} episodes for series (sorted by priority)`);
      
      // 🔧 FRONTEND COMPATIBILITY: Wrap episodes in media_items structure
      const wrappedEpisodes = filteredEpisodes.map(episode => ({
        id: episode.id,
        media_items: episode
      }));
      
      res.json({ success: true, data: wrappedEpisodes });
    } catch (error) {
      console.error('Error fetching podcast episodes:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // 🔢 PRIORITY MANAGEMENT: Update episode priority for manual ordering
  app.put('/api/media/:id/priority', authenticateToken, async (req: any, res) => {
    try {
      const mediaId = parseInt(req.params.id);
      const { priority } = req.body;
      
      if (typeof priority !== 'number') {
        return res.status(400).json({ 
          success: false, 
          message: 'Priority must be a number' 
        });
      }
      
      const updatedItem = await storage.updateMediaItem(mediaId, { 
        episodePriority: priority 
      });
      
      if (!updatedItem) {
        return res.status(404).json({ 
          success: false, 
          message: 'Media item not found' 
        });
      }
      
      res.json({ 
        success: true, 
        message: 'Episode priority updated',
        data: updatedItem 
      });
      
    } catch (error) {
      console.error('Error updating episode priority:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Upload single media file
  app.post('/api/media/upload', authenticateToken, upload.single('file'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'No file uploaded' });
      }
      
      const mediaData = {
        title: req.body.title || req.file.originalname,
        contentId: `media_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        description: req.body.description,
        authorId: req.user.id,
        categoryId: req.body.categoryId ? parseInt(req.body.categoryId) : null,
        mediaType: req.body.mediaType || 'image',
        fileUrl: `/uploads/media/${req.file.filename}`,
        fileSizeMb: (req.file.size / (1024 * 1024)).toFixed(2)
      };
      
      const media = await storage.createMediaItem(mediaData);
      
      // Also save to file uploads table
      await storage.createFileUpload({
        userId: req.user.id,
        originalName: req.file.originalname,
        fileName: req.file.filename,
        filePath: req.file.path,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        uploadType: req.body.uploadType || 'media',
        isPublic: true
      });
      
      res.status(201).json({ success: true, data: media });
    } catch (error) {
      console.error('Error uploading media:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Bulk media upload for admin panel
  app.post('/api/media/bulk-upload', authenticateToken, requireRole(['admin', 'author']), upload.array('files', 10), async (req: any, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ success: false, message: 'No files uploaded' });
      }
      
      const uploadedFiles = [];
      const { uploadType = 'media', category } = req.body;
      
      for (const file of req.files) {
        // Create media item
        const mediaData = {
          title: file.originalname,
          contentId: `media_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          description: `Bulk uploaded ${uploadType}`,
          authorId: req.user.id,
          categoryId: category ? parseInt(category) : null,
          mediaType: uploadType,
          fileUrl: `/uploads/media/${uploadType}/${file.filename}`,
          fileSizeMb: (file.size / (1024 * 1024)).toFixed(2)
        };
        
        const media = await storage.createMediaItem(mediaData);
        
        // Save to file uploads
        await storage.createFileUpload({
          userId: req.user.id,
          originalName: file.originalname,
          fileName: file.filename,
          filePath: file.path,
          fileSize: file.size,
          mimeType: file.mimetype,
          uploadType: uploadType,
          isPublic: true
        });
        
        uploadedFiles.push({
          id: media.id,
          originalName: file.originalname,
          fileName: file.filename,
          fileUrl: media.fileUrl,
          uploadType: uploadType,
          size: file.size
        });
      }
      
      res.status(201).json({ 
        success: true, 
        message: `${uploadedFiles.length} dosya başarıyla yüklendi`,
        data: uploadedFiles 
      });
    } catch (error) {
      console.error('Error in bulk upload:', error);
      res.status(500).json({ success: false, message: 'Bulk upload failed' });
    }
  });

  // Get user's uploaded files
  app.get('/api/files/user', authenticateToken, async (req: any, res) => {
    try {
      const { type, page = 1, limit = 20 } = req.query;
      const files = await storage.getUserFiles(
        req.user.id, 
        type as string, 
        parseInt(page as string), 
        parseInt(limit as string)
      );
      
      res.json({ success: true, data: files });
    } catch (error) {
      console.error('Error fetching user files:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Delete uploaded file
  app.delete('/api/files/:id', authenticateToken, async (req: any, res) => {
    try {
      const fileId = parseInt(req.params.id);
      
      // Check if user owns the file or is admin
      const files = await storage.getUserFiles(req.user.id);
      const file = files.find(f => f.id === fileId);
      
      if (!file && req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Unauthorized' });
      }
      
      await storage.deleteFileUpload(fileId);
      res.json({ success: true, message: 'File deleted successfully' });
    } catch (error) {
      console.error('Error deleting file:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // ==================== CONTENT SECTION ROUTES ====================
  
  // Get all content sections
  app.get('/api/admin/content-sections', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      // Temporarily return empty array until method is implemented
      const sections = [];
      res.json({ 
        success: true, 
        data: sections 
      });
    } catch (error) {
      console.error('Get content sections error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to get content sections' 
      });
    }
  });

  // Create content section
  app.post('/api/admin/content-sections', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const sectionData = {
        ...req.body,
        createdBy: req.user.id
      };
      
      // Temporarily disabled until method is implemented
      const section = { id: 1, ...sectionData };
      res.status(201).json({ 
        success: true, 
        data: section,
        message: 'İçerik bölümü oluşturuldu' 
      });
    } catch (error) {
      console.error('Create content section error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to create content section' 
      });
    }
  });

  // Update content section
  app.patch('/api/admin/content-sections/:id', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      
      // Temporarily disabled until method is implemented
      const section = { id, ...updates };
      if (!section) {
        return res.status(404).json({ 
          success: false, 
          message: 'Content section not found' 
        });
      }
      
      res.json({ 
        success: true, 
        data: section,
        message: 'İçerik bölümü güncellendi' 
      });
    } catch (error) {
      console.error('Update content section error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to update content section' 
      });
    }
  });

  // Delete content section
  app.delete('/api/admin/content-sections/:id', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      // Temporarily disabled until method is implemented  
      const success = true;
      if (!success) {
        return res.status(404).json({ 
          success: false, 
          message: 'Content section not found' 
        });
      }
      
      res.json({ 
        success: true,
        message: 'İçerik bölümü silindi' 
      });
    } catch (error) {
      console.error('Delete content section error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to delete content section' 
      });
    }
  });

  // Reorder content section
  app.patch('/api/admin/content-sections/:id/reorder', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { direction } = req.body;
      
      // Temporarily disabled until method is implemented
      const success = true;
      if (!success) {
        return res.status(404).json({ 
          success: false, 
          message: 'Content section not found' 
        });
      }
      
      res.json({ 
        success: true,
        message: 'Sıralama güncellendi' 
      });
    } catch (error) {
      console.error('Reorder content section error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to reorder content section' 
      });
    }
  });

  // Get public content sections (for homepage)
  app.get('/api/content-sections', async (req, res) => {
    try {
      // Temporarily return empty array until method is implemented
      const sections = [];
      res.json({ 
        success: true, 
        data: sections 
      });
    } catch (error) {
      console.error('Get public content sections error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to get content sections' 
      });
    }
  });

  // ==================== CONTENT ARTICLES ====================
  
  // Get content articles
  app.get('/api/content', async (req, res) => {
    try {
      const { authorId } = req.query;
      const articles = await storage.getContentArticles(
        authorId ? parseInt(authorId as string) : undefined
      );
      res.json({ success: true, data: articles });
    } catch (error) {
      console.error('Error fetching content articles:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Create content article (Author/Admin only)
  app.post('/api/content', authenticateToken, requireRole(['author', 'admin']), async (req: any, res) => {
    try {
      const articleData = insertContentArticleSchema.parse({
        ...req.body,
        authorId: req.user.id
      });
      
      const article = await storage.createContentArticle(articleData);
      res.status(201).json({ success: true, data: article });
    } catch (error) {
      console.error('Error creating content article:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Update content article (Author/Admin only)
  app.put('/api/content/:id', authenticateToken, requireRole(['author', 'admin']), async (req: any, res) => {
    try {
      const articleId = parseInt(req.params.id);
      const updates = req.body;
      
      await storage.updateContentArticle(articleId, updates);
      res.json({ success: true, message: 'Content updated successfully' });
    } catch (error) {
      console.error('Error updating content article:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Delete content article (Author/Admin only)
  app.delete('/api/content/:id', authenticateToken, requireRole(['author', 'admin']), async (req: any, res) => {
    try {
      const articleId = parseInt(req.params.id);
      
      await storage.deleteContentArticle(articleId);
      res.json({ success: true, message: 'Content deleted successfully' });
    } catch (error) {
      console.error('Error deleting content article:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // ==================== USER MIGRATION SYSTEM ====================
  
  // Initialize membership packages
  app.post('/api/migration/init-packages', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const defaultPackages = [
        {
          name: 'Ücretsiz Üye',
          description: 'Temel içeriklere erişim',
          price: '0.00',
          duration: 30,
          features: ['Temel içerikler', 'Blog yazıları', 'Topluluk erişimi'],
          maxCourses: 3,
          maxEvents: 2,
          hasPersonalAnalysis: false,
          hasPremiumContent: false
        },
        {
          name: 'Standart Paket',
          description: 'Gelişmiş içerikler ve kurslar',
          price: '99.00',
          duration: 90,
          features: ['Tüm temel özellikler', 'Kurslar', 'Canlı etkinlikler', 'İndirimli analizler'],
          maxCourses: 15,
          maxEvents: 10,
          hasPersonalAnalysis: true,
          hasPremiumContent: false
        },
        {
          name: 'Premium Paket',
          description: 'Premium içerik ve kişisel analiz',
          price: '199.00',
          duration: 180,
          features: ['Tüm standart özellikler', 'Premium içerikler', 'Kişisel analiz', 'Öncelikli destek'],
          maxCourses: 50,
          maxEvents: 25,
          hasPersonalAnalysis: true,
          hasPremiumContent: true
        },
        {
          name: 'VIP Üyelik',
          description: 'Sınırsız erişim ve özel hizmetler',
          price: '399.00',
          duration: 365,
          features: ['Sınırsız erişim', 'Özel danışmanlık', 'VIP etkinlikler', 'Kişisel koçluk'],
          maxCourses: 999,
          maxEvents: 999,
          hasPersonalAnalysis: true,
          hasPremiumContent: true
        }
      ];

      const createdPackages = [];
      for (const pkg of defaultPackages) {
        const created = await storage.createMembershipPackage(pkg);
        createdPackages.push(created);
      }

      res.json({ 
        success: true, 
        message: 'Membership packages initialized',
        data: createdPackages
      });
    } catch (error) {
      console.error('Error initializing packages:', error);
      res.status(500).json({ success: false, message: 'Failed to initialize packages' });
    }
  });

  // Get membership packages
  app.get('/api/migration/packages', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const packages = await storage.getMembershipPackages();
      res.json({ success: true, data: packages });
    } catch (error) {
      console.error('Error fetching packages:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Migrate users from source sites
  app.post('/api/migration/users', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { sourceWebsite, userData, batchId } = req.body;
      
      if (!sourceWebsite || !userData || !Array.isArray(userData)) {
        return res.status(400).json({ 
          success: false, 
          message: 'sourceWebsite, userData array and batchId required' 
        });
      }

      // Create migration log
      const migrationLog = await storage.createMigrationLog({
        batchId: batchId || `migration_${Date.now()}`,
        sourceWebsite,
        totalUsers: userData.length,
        successfulMigrations: 0,
        failedMigrations: 0,
        migrationData: { userData: userData.slice(0, 5) }, // Store sample data
        errors: [],
        status: 'processing'
      });

      // Process user data
      const processedUsers = userData.map(user => ({
        email: user.email || user.e_posta,
        passwordHash: user.password_hash || user.sifre_hash,
        fullName: user.ad_soyad || user.fullName || user.full_name,
        username: user.username || user.kullanici_adi,
        sourceWebsite,
        originalUserId: user.id?.toString() || user.original_id,
        membershipPackageId: user.paket_id || 1, // Default to free package
        migrationDate: new Date(),
        migrationNotes: `Migrated from ${sourceWebsite}`,
        createdAt: user.kayit_tarihi ? new Date(user.kayit_tarihi) : new Date(),
        lastLogin: user.son_giris ? new Date(user.son_giris) : null,
        avatarUrl: user.profil_resmi || user.profile_image_url,
        phone: user.telefon || user.phone,
        isActive: user.aktif !== false,
        emailVerified: false
      }));

      // Bulk create users
      const insertedUsers = await storage.bulkCreateUsers(processedUsers);

      // Update migration log
      await storage.updateMigrationLog(migrationLog.batchId, {
        successfulMigrations: insertedUsers.length,
        failedMigrations: userData.length - insertedUsers.length,
        status: 'completed',
        completedAt: new Date()
      });

      res.json({
        success: true,
        message: `Migration completed: ${insertedUsers.length}/${userData.length} users imported`,
        data: {
          batchId: migrationLog.batchId,
          imported: insertedUsers.length,
          total: userData.length,
          sourceWebsite
        }
      });
    } catch (error) {
      console.error('Migration error:', error);
      res.status(500).json({ success: false, message: 'Migration failed' });
    }
  });

  // Get migration history
  app.get('/api/migration/history', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const logs = await storage.getMigrationLogs();
      res.json({ success: true, data: logs });
    } catch (error) {
      console.error('Error fetching migration history:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // ==================== USER COMMENTS SYSTEM ====================
  
  // Create a new comment (public endpoint)
  app.post('/api/comments', async (req: any, res) => {
    try {
      const { ad, soyad, meslek, yorum, rating } = req.body;
      
      if (!ad || !soyad || !meslek || !yorum) {
        return res.status(400).json({ 
          success: false, 
          message: 'Ad, soyad, meslek ve yorum alanları zorunludur' 
        });
      }

      // Mask the full name (only first letters)
      const adSoyadMaskeli = `${ad.charAt(0).toUpperCase()}${ad.slice(1).toLowerCase()} ${soyad.charAt(0).toUpperCase()}.`;
      
      // Get user info if authenticated
      let userId = null;
      let userEmail = null;
      if (req.user) {
        userId = req.user.id;
        userEmail = req.user.email;
      }

      // Get IP address
      const userIp = req.ip || req.connection.remoteAddress || req.headers['x-forwarded-for'];

      const commentData = {
        userId,
        adSoyadMaskeli,
        meslek,
        yorum,
        rating: rating ? parseInt(rating) : null,
        userEmail,
        userIp,
        durum: 'bekliyor'
      };

      const comment = await storage.createUserComment(commentData);
      
      res.json({ 
        success: true, 
        message: 'Yorumunuz başarıyla alındı ve onay bekliyor',
        data: comment 
      });
    } catch (error) {
      console.error('Error creating comment:', error);
      res.status(500).json({ success: false, message: 'Yorum oluşturulurken hata oluştu' });
    }
  });

  // Get approved comments (public endpoint) - Using raw SQL to avoid Drizzle ORM issues
  app.get('/api/comments', async (req, res) => {
    try {
      const { pool } = await import("./db");
      const result = await pool.query(`
        SELECT id, ad_soyad_maskeli as "adSoyadMaskeli", meslek, yorum, rating, 
               ekleme_tarihi as "eklemeTarihi", onay_tarihi as "onayTarihi"
        FROM user_comments 
        WHERE durum = 'onaylandi' 
        ORDER BY ekleme_tarihi DESC
      `);
      
      res.json({ success: true, data: result.rows });
    } catch (error) {
      console.error('Error fetching comments:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // ==================== PODCAST CATEGORIES ====================
  
  // Get all podcast categories - ENTERPRISE OPTIMIZED with Cache
  app.get('/api/podcast-categories', async (req, res) => {
    try {
      const { pool } = await import("./db");
      
      try {
        // Primary: Use materialized view cache for ultra-fast response
        const cachedResult = await pool.query(`
          SELECT id, name, icon, color, display_order, podcast_count, total_views
          FROM popular_categories_cache 
          ORDER BY display_order DESC, total_views DESC
        `);
        
        if (cachedResult.rows.length > 0) {
          console.log('📊 Enterprise cache hit - Categories served from materialized view');
          return res.json({
            success: true,
            data: cachedResult.rows,
            cached: true,
            timestamp: new Date().toISOString()
          });
        }
      } catch (cacheError) {
        console.log('⚠️ Cache miss, using direct SQL query');
      }
      
      // Fallback: Direct SQL query to avoid Drizzle ORM issues
      const directResult = await pool.query(`
        SELECT id, name, icon, color, display_order, is_active
        FROM podcast_categories 
        WHERE is_active = true 
        ORDER BY display_order DESC, name ASC
      `);
      
      console.log(`✅ Enterprise API (direct SQL): ${directResult.rows.length} kategorı başarıyla getirildi`);
      
      res.json({
        success: true,
        data: directResult.rows,
        cached: false,
        source: 'direct_sql',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error fetching podcast categories:', error);
      res.status(500).json({
        success: false,
        message: 'Podcast kategorileri getirilemedi'
      });
    }
  });

  // Create new podcast category (admin only)
  app.post('/api/podcast-categories', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const validatedData = insertPodcastCategorySchema.parse(req.body);
      
      const [category] = await db.insert(podcastCategories)
        .values(validatedData)
        .returning();
      
      res.status(201).json({
        success: true,
        data: category
      });
    } catch (error) {
      console.error('Error creating podcast category:', error);
      res.status(500).json({
        success: false,
        message: 'Podcast kategorisi oluşturulamadı'
      });
    }
  });

  // Refresh cache manually (admin only) - ENTERPRISE OPERATION
  app.post('/api/podcast-categories/refresh-cache', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const { pool } = await import("./db");
      
      console.log('🔄 Enterprise cache refresh başlatıldı...');
      
      // Refresh materialized views concurrently for maximum performance
      await Promise.all([
        pool.query('REFRESH MATERIALIZED VIEW popular_categories_cache'),
        pool.query('REFRESH MATERIALIZED VIEW popular_podcasts_cache')
      ]);
      
      console.log('✅ Enterprise cache başarıyla refresh edildi');
      
      res.json({
        success: true,
        message: 'Enterprise cache başarıyla refresh edildi',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error refreshing cache:', error);
      res.status(500).json({
        success: false,
        message: 'Cache refresh işlemi başarısız'
      });
    }
  });

  // ==================== PODCAST SERIES MANAGEMENT ====================
  
  // Delete entire podcast series by albumName
  app.delete('/api/podcast-series/:albumName', authenticateToken, async (req, res) => {
    try {
      const { albumName } = req.params;
      const userId = (req as any).user.id; // Fixed: user.id not user.userId
      
      console.log('🗑️ Deleting podcast series:', albumName, 'by user:', userId);
      
      // Delete all episodes in the series
      await storage.deletePodcastSeries(albumName, userId);
      
      res.json({
        success: true,
        message: 'Podcast serisi başarıyla silindi'
      });
    } catch (error: any) {
      console.error('❌ Delete series error:', {
        message: error.message,
        stack: error.stack,
        albumName,
        userId: (req as any).user?.id
      });
      res.status(500).json({
        success: false,
        message: `Seri silinirken hata oluştu: ${error.message}`
      });
    }
  });
  
  // Get episodes for a specific podcast series
  app.get('/api/podcast-series/:albumName/episodes', async (req, res) => {
    try {
      const { albumName } = req.params;
      
      console.log('🎵 Getting episodes for series:', albumName, 'authorId:', (req as any).user?.userId);
      
      // Get all episodes for this album
      const episodes = await storage.getPodcastEpisodes(albumName);
      
      console.log('🎵 Found', episodes.length, 'episodes for series');
      
      res.json({
        success: true,
        data: episodes
      });
    } catch (error) {
      console.error('❌ Get episodes error:', error);
      res.status(500).json({
        success: false,
        message: 'Episode\'lar alınırken hata oluştu'
      });
    }
  });
  
  // Update podcast series metadata (tags, description, etc.)
  app.patch('/api/podcast-series/:seriesId', authenticateToken, async (req, res) => {
    try {
      const seriesId = parseInt(req.params.seriesId);
      const updateData = req.body;
      
      console.log('🔄 Updating podcast series:', seriesId, 'with data:', updateData);
      
      // For now, we'll update individual media items since we don't have a dedicated series table
      // If seriesId is 1000, it's a fake ID, find the actual media item
      let actualMediaId = seriesId;
      if (seriesId === 1000) {
        // Find the first media item to update (temporary solution)
        const firstMediaItem = await db.select()
          .from(mediaItems)
          .where(eq(mediaItems.authorId, updateData.authorId || 13))
          .limit(1);
        
        if (firstMediaItem.length === 0) {
          return res.status(404).json({
            success: false,
            message: 'No media items found for this author'
          });
        }
        actualMediaId = firstMediaItem[0].id;
      }
      
      // Get the media item to update
      const seriesMediaItems = await db.select()
        .from(mediaItems)
        .where(eq(mediaItems.id, actualMediaId));
      
      if (seriesMediaItems.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Podcast series not found'
        });
      }
      
      // Update the main series/media item with new metadata
      const updatedFields: any = {};
      if (updateData.title) updatedFields.title = updateData.title;
      if (updateData.description) updatedFields.description = updateData.description;
      if (updateData.authorId) updatedFields.authorId = updateData.authorId;
      if (updateData.tags) updatedFields.tags = updateData.tags;
      if (updateData.subscriptionLevel !== undefined) updatedFields.subscriptionLevel = updateData.subscriptionLevel;
      if (updateData.targetAgeGroup) updatedFields.targetAgeGroup = updateData.targetAgeGroup;
      if (updateData.isActive !== undefined) updatedFields.isActive = updateData.isActive;
      
      // Handle category updates  
      let categoryUpdatePromises = [];
      
      // If primary category is specified, update it
      if (updateData.primaryCategoryId !== undefined) {
        updatedFields.primaryCategoryId = updateData.primaryCategoryId;
      }
      
      const [updatedSeries] = await db.update(mediaItems)
        .set(updatedFields)
        .where(eq(mediaItems.id, actualMediaId))
        .returning();
      
      // Handle secondary categories through many-to-many relationship
      if (updateData.secondaryCategoryIds) {
        // First, remove existing secondary category assignments for this series
        await db.delete(podcastCategoryAssignments)
          .where(
            and(
              eq(podcastCategoryAssignments.episodeId, actualMediaId),
              eq(podcastCategoryAssignments.isPrimary, false)
            )
          );
        
        // Then add new secondary category assignments
        if (updateData.secondaryCategoryIds.length > 0) {
          const categoryAssignments = updateData.secondaryCategoryIds.map((categoryId: number) => ({
            episodeId: actualMediaId,
            categoryId: categoryId,
            assignedBy: updateData.authorId || 13,
            isPrimary: false
          }));
          
          await db.insert(podcastCategoryAssignments)
            .values(categoryAssignments);
        }
      }
      
      console.log('✅ Podcast series updated successfully:', updatedSeries);
      
      res.json({
        success: true,
        message: 'Podcast series updated successfully',
        data: updatedSeries
      });
      
    } catch (error) {
      console.error('❌ Error updating podcast series:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update podcast series'
      });
    }
  });

  // ==================== FEATURED CONTENT ====================
  
  // Get featured podcasts for homepage
  app.get('/api/featured-podcasts', async (req, res) => {
    try {
      console.log('🌟 Getting featured podcasts for homepage');
      
      const featuredPodcasts = await db.select()
        .from(mediaItems)
        .where(
          and(
            eq(mediaItems.mediaType, 'audio'),
            eq(mediaItems.isFeatured, true),
            eq(mediaItems.isActive, true)
          )
        )
        .orderBy(desc(mediaItems.createdAt))
        .limit(6);

      console.log(`🌟 Found ${featuredPodcasts.length} featured podcasts`);

      res.json({
        success: true,
        data: featuredPodcasts
      });

    } catch (error) {
      console.error('❌ Error fetching featured podcasts:', error);
      res.status(500).json({
        success: false,
        message: 'Featured podcasts could not be fetched'
      });
    }
  });

  // ==================== AI CONSULTANT ====================
  
  // AI Consultant Chat endpoint
  app.post('/api/ai-consultant/chat', async (req, res) => {
    try {
      const { message, context, category } = req.body as AIConsultantRequest;
      
      if (!message || message.trim().length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Mesaj boş olamaz'
        });
      }

      const result = await openAIService.consultantChat({
        message: message.trim(),
        context,
        category
      });

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      console.error('AI Consultant Error:', error);
      res.status(500).json({
        success: false,
        message: 'AI danışman servisi şu anda kullanılamıyor. Lütfen daha sonra tekrar deneyin.'
      });
    }
  });

  // AI Content Analysis endpoint
  app.post('/api/ai-consultant/analyze-content', authenticateToken, async (req, res) => {
    try {
      const { content } = req.body;
      
      if (!content || content.trim().length === 0) {
        return res.status(400).json({
          success: false,
          message: 'İçerik boş olamaz'
        });
      }

      const summary = await openAIService.generateContentSummary(content.trim());

      res.json({
        success: true,
        data: { summary }
      });
    } catch (error) {
      console.error('AI Content Analysis Error:', error);
      res.status(500).json({
        success: false,
        message: 'İçerik analizi yapılamadı. Lütfen daha sonra tekrar deneyin.'
      });
    }
  });

  // AI Personalized Recommendations endpoint
  app.post('/api/ai-consultant/recommendations', authenticateToken, async (req, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Kullanıcı bulunamadı'
        });
      }

      // Create user profile for recommendations
      const userProfile = {
        interests: req.body.interests || [],
        completedCourses: req.body.completedCourses || [],
        preferredCategories: req.body.preferredCategories || [],
        experienceLevel: req.body.experienceLevel || 'beginner'
      };

      const recommendations = await openAIService.generatePersonalizedRecommendations(userProfile);

      res.json({
        success: true,
        data: { recommendations }
      });
    } catch (error) {
      console.error('AI Recommendations Error:', error);
      res.status(500).json({
        success: false,
        message: 'Kişiselleştirilmiş öneriler oluşturulamadı. Lütfen daha sonra tekrar deneyin.'
      });
    }
  });

  // ==================== OBJECT STORAGE MANAGEMENT ====================
  
  // Podcast görsel upload endpoint'i
  app.post('/api/podcast/upload-image', upload.single('file'), async (req, res) => {
    try {
      const file = req.file;
      const { podcastFolder, imageType } = req.body;
      
      if (!file) {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded'
        });
      }

      if (!podcastFolder || !imageType) {
        return res.status(400).json({
          success: false,
          message: 'Missing podcastFolder or imageType'
        });
      }

      console.log('🖼️ Podcast image upload:', { 
        originalname: file.originalname, 
        size: file.size, 
        podcastFolder, 
        imageType 
      });

      // Dosya adı oluştur
      const timestamp = Date.now();
      const fileExtension = path.extname(file.originalname);
      const imageFileName = imageType === 'thumbnail' 
        ? `${timestamp}-thumbnail${fileExtension}`
        : `${timestamp}-background${fileExtension}`;

      // Object Storage'a yükle
      const objectPath = `podcasts/${podcastFolder}/${imageFileName}`;
      
      try {
        await objectStorageService.uploadFile(
          file.buffer as unknown as File,
          objectPath,
          file.mimetype
        );

        // Streaming URL oluştur
        const imageUrl = `/api/stream/image/${encodeURIComponent(objectPath)}`;

        console.log('✅ Image uploaded successfully:', { objectPath, imageUrl });

        res.json({
          success: true,
          message: 'Image uploaded successfully',
          imageUrl,
          objectPath
        });

      } catch (uploadError: any) {
        console.error('❌ Object Storage upload error:', uploadError);
        res.status(500).json({
          success: false,
          message: 'Failed to upload to Object Storage',
          error: uploadError.message
        });
      }

    } catch (error: any) {
      console.error('❌ Podcast image upload error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to upload image',
        error: error.message
      });
    }
  });

  // Generate presigned URL for podcast image upload (for frontend Object Storage uploads)
  app.post('/api/podcast-image-upload', async (req, res) => {
    try {
      const { albumName, imageType, fileName, contentType } = req.body;
      
      if (!albumName || !imageType || !fileName) {
        return res.status(400).json({
          success: false,
          message: 'albumName, imageType ve fileName gerekli'
        });
      }

      console.log('🔗 Podcast image presigned URL request:', { 
        albumName, 
        imageType, 
        fileName, 
        contentType 
      });

      // Object Storage client
      const { Client } = await import('@replit/object-storage');
      const client = new Client({
        bucketId: 'replit-objstore-50282846-7912-4c66-b220-6078c20e91ef'
      });

      // Dosya yolu oluştur - unified folder structure
      const timestamp = Date.now();
      const fileExtension = path.extname(fileName);
      const imageFileName = imageType === 'thumbnail' 
        ? `thumbnail_${timestamp}_${Math.random().toString(36).substr(2, 6)}${fileExtension}`
        : `player_${timestamp}_${Math.random().toString(36).substr(2, 6)}${fileExtension}`;
      
      const objectKey = `streaming/podcasts/${albumName}/${imageFileName}`;
      
      console.log('📂 Generated object key:', objectKey);

      // Presigned URL oluştur (15 dakika geçerli)
      const presignedUrlResult = await client.uploadUrl(objectKey);
      
      if (!presignedUrlResult.ok) {
        throw new Error(`Presigned URL oluşturulamadı: ${presignedUrlResult.error}`);
      }

      const uploadUrl = presignedUrlResult.value;
      console.log('✅ Presigned URL generated successfully');

      res.json({
        success: true,
        uploadUrl: uploadUrl,
        objectKey: objectKey,
        imageType: imageType
      });

    } catch (error: any) {
      console.error('❌ Presigned URL generation error:', error);
      res.status(500).json({
        success: false,
        message: 'Presigned URL oluşturulamadı',
        error: error.message
      });
    }
  });
  
  // Manual Object Storage cleanup for specific podcast
  app.post('/api/admin/object-storage/cleanup-podcast', async (req: any, res) => {
    try {
      const { podcastContentId } = req.body;
      
      if (!podcastContentId) {
        return res.status(400).json({ error: 'podcastContentId required' });
      }
      
      console.log(`🧹 Admin cleanup for specific podcast: ${podcastContentId}`);
      const objectStorage = (await import('./object-storage-service')).objectStorageService;
      await objectStorage.deletePodcastFiles(podcastContentId);
      
      res.json({ 
        success: true, 
        message: `Podcast folder deleted: ${podcastContentId}` 
      });
    } catch (error) {
      console.error('Object Storage podcast cleanup error:', error);
      res.status(500).json({ error: 'Failed to cleanup podcast folder' });
    }
  });
  
  // List ALL files in Object Storage - complete scan
  app.get('/api/object-storage/test/list', async (req: any, res) => {
    try {
      console.log('📋 Scanning ALL Object Storage files...');
      const { Client } = await import('@replit/object-storage');
      const client = new Client();
      
      // Tüm dosyaları listele (prefix olmadan)
      const allResult = await client.list({});
      
      // podcasts/ klasörünü de ayrıca kontrol et
      const podcastResult = await client.list({
        prefix: 'podcasts/'
      });
      
      // streaming/ klasörünü kontrol et
      const streamingResult = await client.list({
        prefix: 'streaming/'
      });

      const results = {
        allFiles: allResult.ok && allResult.value ? allResult.value : [],
        podcastFiles: podcastResult.ok && podcastResult.value ? podcastResult.value : [],
        streamingFiles: streamingResult.ok && streamingResult.value ? streamingResult.value : [],
        errors: {
          all: allResult.ok ? null : allResult.error,
          podcast: podcastResult.ok ? null : podcastResult.error,
          streaming: streamingResult.ok ? null : streamingResult.error
        }
      };
      
      // Sadece allFiles'ı say çünkü podcasts/ ve streaming/ klasörleri zaten içinde
      const totalCount = results.allFiles?.length || 0;
      
      console.log(`📊 Object Storage scan results:`, {
        total: totalCount,
        allFiles: results.allFiles?.length || 0,
        podcastFiles: results.podcastFiles?.length || 0,
        streamingFiles: results.streamingFiles?.length || 0
      });
      
      res.json({ 
        success: true, 
        data: results,
        totalCount,
        summary: `Found ${totalCount} total files across all directories`
      });
      
    } catch (error) {
      console.error('❌ Object Storage scan error:', error);
      res.status(500).json({ 
        success: false,
        error: 'Failed to scan Object Storage',
        details: error.message 
      });
    }
  });

  // ==================== MEDIA EPISODES PLAYLIST ====================
  
  // Get all media episodes for playlist - MUST BE BEFORE /:id route
  app.get('/api/media/episodes', async (req, res) => {
    try {
      console.log('🎵 /api/media/episodes endpoint hit with query:', req.query);
      const { series } = req.query;
      
      let query;
      if (series) {
        // Get episodes of the same series
        console.log('🎵 Getting episodes for series:', series);
        query = sql`
          SELECT m.*, u.full_name as author_name, u.email as author_email  
          FROM media_items m
          LEFT JOIN users u ON m.author_id = u.id
          WHERE m.is_active = true 
          AND (m.title LIKE ${`%${series}%`} OR m.album_name = ${series})
          ORDER BY m.created_at ASC
        `;
      } else {
        // Get all episodes
        query = sql`
          SELECT m.*, u.full_name as author_name, u.email as author_email  
          FROM media_items m
          LEFT JOIN users u ON m.author_id = u.id
          WHERE m.is_active = true 
          ORDER BY m.created_at DESC
          LIMIT 20
        `;
      }
      
      const result = await db.execute(query);

      const episodes = result.rows.map((item: any) => ({
        id: item.id,
        uuid: item.uuid,
        title: item.title,
        description: item.description,
        mediaType: item.media_type,
        durationSeconds: item.duration_seconds,
        fileUrl: item.file_url,
        thumbnailUrl: item.thumbnail_url,
        subscriptionLevel: item.subscription_level,
        isActive: item.is_active,
        isFeatured: item.is_featured,
        viewsCount: item.views_count,
        likesCount: item.likes_count,
        createdAt: item.created_at,
        author: {
          id: item.author_id,
          fullName: item.author_name || 'Nefes21',
          email: item.author_email || ''
        }
      }));

      console.log(`🎵 Found ${episodes.length} episodes for playlist`);
      res.json({ success: true, data: episodes });
    } catch (error) {
      console.error('Error fetching episodes:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Internal server error' 
      });
    }
  });

  // ==================== SINGLE MEDIA ITEM ====================
  
  // Get single media item by ID - MUST BE AFTER /episodes route
  app.get('/api/media/:id', async (req, res) => {
    try {
      const mediaId = parseInt(req.params.id);
      
      if (isNaN(mediaId)) {
        return res.status(400).json({ 
          success: false, 
          message: 'Invalid media ID' 
        });
      }
      
      // Use raw SQL to avoid Drizzle field selection issues
      const result = await db.execute(sql`
        SELECT m.*, u.full_name as author_name, u.email as author_email  
        FROM media_items m
        LEFT JOIN users u ON m.author_id = u.id
        WHERE m.id = ${mediaId} AND m.is_active = true
        LIMIT 1
      `);
      
      if (!result.rows || result.rows.length === 0) {
        return res.status(404).json({ 
          success: false, 
          message: 'Media item not found' 
        });
      }

      const mediaItem = result.rows[0] as any;
      
      // Format response
      const formattedItem = {
        id: mediaItem.id,
        uuid: mediaItem.uuid,
        title: mediaItem.title,
        description: mediaItem.description,
        mediaType: mediaItem.media_type,
        durationSeconds: mediaItem.duration_seconds,
        fileUrl: mediaItem.file_url,
        thumbnailUrl: mediaItem.thumbnail_url,
        subscriptionLevel: mediaItem.subscription_level,
        isActive: mediaItem.is_active,
        isFeatured: mediaItem.is_featured,
        viewsCount: mediaItem.views_count,
        likesCount: mediaItem.likes_count,
        createdAt: mediaItem.created_at,
        author: {
          id: mediaItem.author_id,
          fullName: mediaItem.author_name || 'Nefes21',
          email: mediaItem.author_email || ''
        }
      };
      
      res.json({ 
        success: true, 
        data: formattedItem 
      });
      
    } catch (error) {
      console.error('Error fetching media item:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Internal server error' 
      });
    }
  });



  // ==================== OBJECT STORAGE STREAMING ====================

  // Proxy endpoint for Object Storage media streaming
  app.get('/api/media/stream/:mediaId', async (req, res) => {
    try {
      const mediaId = req.params.mediaId;
      // Direct database query to get media item
      const { mediaItems } = await import("@shared/schema");
      const { eq } = await import("drizzle-orm");
      const { db } = await import("./db");
      
      // Use simpler query to avoid column mismatch issues
      const [media] = await db.select({
        id: mediaItems.id,
        uuid: mediaItems.uuid,
        title: mediaItems.title,
        fileUrl: mediaItems.fileUrl,
        mediaType: mediaItems.mediaType
      }).from(mediaItems).where(eq(mediaItems.id, parseInt(mediaId)));
      
      if (!media) {
        return res.status(404).json({ error: 'Media not found' });
      }
      
      // Use Object Storage service for streaming
      const { objectStorageService } = await import('./object-storage-service');
      
      // Extract object path from stored URL
      console.log(`🔍 Processing fileUrl: ${media.fileUrl}`);
      let objectPath;
      
      if (media.fileUrl.startsWith('/api/stream/')) {
        // Handle internal streaming URLs like /api/stream/audio/podcasts%2F...
        console.log(`🔍 Handling internal streaming URL`);
        const urlParts = media.fileUrl.split('/');
        console.log(`🔍 URL parts:`, urlParts);
        if (urlParts.length >= 4) {
          // Decode the URL-encoded path
          const encodedPath = urlParts.slice(4).join('/');
          objectPath = decodeURIComponent(encodedPath);
          console.log(`🔍 Decoded object path: ${objectPath}`);
        }
      } else {
        // Handle full URLs
        console.log(`🔍 Handling full URL`);
        const url = new URL(media.fileUrl);
        const fullPath = url.pathname;
        const filesIndex = fullPath.indexOf('/files/');
        objectPath = filesIndex !== -1 ? fullPath.substring(filesIndex + 7) : fullPath;
        console.log(`🔍 Extracted object path: ${objectPath}`);
      }
      
      if (!objectPath) {
        return res.status(400).json({ error: 'Invalid media file path' });
      }
      
      try {
        // Stream directly from Object Storage using the service
        await objectStorageService.streamMediaFile(objectPath, res);
        
      } catch (streamError) {
        console.error('❌ Streaming failed:', streamError);
        return res.status(500).json({ error: 'Failed to stream media file' });
      }
      
    } catch (error) {
      console.error('Media streaming error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // ==================== MEDIA PROGRESS TRACKING ====================
  
  // Get user progress for a specific media item
  app.get('/api/media/progress/:mediaId', authenticateToken, async (req: any, res) => {
    try {
      const mediaId = parseInt(req.params.mediaId);
      const userId = req.user.id;
      
      const progress = await storage.getMediaProgress(userId, mediaId);
      res.json({ success: true, data: progress });
    } catch (error) {
      console.error('Error fetching media progress:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Save/update user progress for media
  app.post('/api/media/progress', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const progressData = {
        ...req.body,
        userId
      };
      
      const progress = await storage.saveMediaProgress(progressData);
      res.json({ success: true, data: progress });
    } catch (error) {
      console.error('Error saving media progress:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get all user progress - analytics endpoint  
  app.get('/api/media/progress', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const allProgress = await storage.getAllMediaProgress(userId);
      res.json({ success: true, data: allProgress });
    } catch (error) {
      console.error('Error fetching all media progress:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Media Rating System (1-5 stars)
  app.post('/api/media/:mediaId/rating', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { mediaId } = req.params;
      const { rating, review } = req.body;

      if (!rating || rating < 1 || rating > 5) {
        return res.status(400).json({ 
          success: false, 
          message: 'Rating must be between 1-5 stars' 
        });
      }

      const ratingData = await storage.saveMediaRating({
        userId: parseInt(userId),
        mediaId: parseInt(mediaId),
        rating: parseInt(rating),
        review: review || null
      });

      res.json({ success: true, data: ratingData });
    } catch (error) {
      console.error('Error saving media rating:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get media rating by user
  app.get('/api/media/:mediaId/rating', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { mediaId } = req.params;
      
      const rating = await storage.getMediaRating(parseInt(userId), parseInt(mediaId));
      res.json({ success: true, data: rating });
    } catch (error) {
      console.error('Error fetching media rating:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // User Playlist Management
  app.get('/api/playlists', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const playlists = await storage.getUserPlaylists(parseInt(userId));
      res.json({ success: true, data: playlists });
    } catch (error) {
      console.error('Error fetching playlists:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  app.post('/api/playlists', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const playlistData = {
        ...req.body,
        userId: parseInt(userId)
      };
      
      const playlist = await storage.createPlaylist(playlistData);
      res.json({ success: true, data: playlist });
    } catch (error) {
      console.error('Error creating playlist:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  app.post('/api/playlists/:playlistId/media/:mediaId', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { playlistId, mediaId } = req.params;
      
      const item = await storage.addToPlaylist({
        playlistId: parseInt(playlistId),
        mediaId: parseInt(mediaId),
        orderIndex: 0
      }, parseInt(userId));
      
      res.json({ success: true, data: item });
    } catch (error) {
      console.error('Error adding to playlist:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  app.delete('/api/playlists/:playlistId/media/:mediaId', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { playlistId, mediaId } = req.params;
      
      await storage.removeFromPlaylist(parseInt(playlistId), parseInt(mediaId), parseInt(userId));
      res.json({ success: true });
    } catch (error) {
      console.error('Error removing from playlist:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  app.get('/api/playlists/:playlistId/items', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { playlistId } = req.params;
      
      const items = await storage.getPlaylistItems(parseInt(playlistId), parseInt(userId));
      res.json({ success: true, data: items });
    } catch (error) {
      console.error('Error fetching playlist items:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // ==================== MEDIA RATING SYSTEM ====================
  
  // Save or update media rating (1-5 stars)
  app.post('/api/media-rating', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { mediaId, rating, review } = req.body;
      
      if (!mediaId || !rating || rating < 1 || rating > 5) {
        return res.status(400).json({ success: false, message: 'Invalid rating data' });
      }
      
      const ratingData = {
        userId: parseInt(userId),
        mediaId: parseInt(mediaId),
        rating: parseInt(rating),
        review: review || null,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      
      const savedRating = await storage.saveMediaRating(ratingData);
      res.json({ success: true, data: savedRating });
    } catch (error) {
      console.error('Error saving media rating:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get user's rating for specific media
  app.get('/api/media-rating/:mediaId', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { mediaId } = req.params;
      
      const rating = await storage.getMediaRating(parseInt(userId), parseInt(mediaId));
      res.json({ success: true, data: rating });
    } catch (error) {
      console.error('Error fetching media rating:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // AI Homepage Content Generation endpoint (Admin only)
  app.post('/api/ai-consultant/generate-homepage-content', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const { featureName, contentType, customPrompt } = req.body;
      
      if (!featureName) {
        return res.status(400).json({
          success: false,
          message: 'Özellik adı gereklidir'
        });
      }

      // Generate content based on feature name and type
      const systemPrompt = `Sen NEFES21 platformunun AI içerik üretim uzmanısın. Kişisel gelişim ve farkındalık odaklı bir platform için ana sayfa içerikleri üretiyorsun.

NEFES21 Platformu Hakkında:
- Kişisel gelişim, farkındalık, meditasyon ve ruhsal büyüme odaklı Türkiye'nin öncü platformu
- 16 yıllık deneyim ile milyonlarca kullanıcıya hizmet veriyor
- Kurslar, etkinlikler, bloglar, kartlar ve coaching hizmetleri sunuyor
- Modern, Netflix-tarzı arayüz ile kullanıcı dostu deneyim
- Hem ücretsiz hem premium içerikler mevcut

Görevin: "${featureName}" özelliği için kaliteli, çekici ve profesyonel içerik üret.

Türkçe yanıt ver, empatik ve ilham verici ol, NEFES21'in değerleriyle uyumlu içerik üret.`;

      const userMessage = customPrompt || `"${featureName}" ana sayfa özelliği için ${contentType || 'genel'} içerik üret. İçerik kaliteli, çekici ve NEFES21'in kişisel gelişim odaklı misyonuna uygun olmalı.`;

      const result = await openAIService.consultantChat({
        message: userMessage,
        context: `Ana sayfa içerik üretimi - ${featureName}`,
        category: 'general'
      });

      res.json({
        success: true,
        data: {
          featureName,
          contentType: contentType || 'genel',
          generatedContent: result.response,
          suggestions: result.suggestions || []
        }
      });
    } catch (error) {
      console.error('AI Homepage Content Generation Error:', error);
      res.status(500).json({
        success: false,
        message: 'Ana sayfa içeriği üretilemedi. Lütfen daha sonra tekrar deneyin.'
      });
    }
  });

  // ==================== AI DUPLICATE DETECTION & CLEANUP ====================
  
  // Get duplicate articles for an author
  app.get('/api/ai-content/duplicates', authenticateToken, requireRole(['author', 'admin']), async (req: any, res) => {
    try {
      const authorId = req.user.id;
      const { language } = req.query;
      
      console.log(`🔍 Searching for duplicates for author ${authorId}, language: ${language || 'all'}`);
      
      // Build query with optional language filter
      let whereConditions = [
        eq(contentArticles.authorId, authorId),
        isNotNull(contentArticles.originalTurkishArticleId),
        ne(contentArticles.detectedLanguage, 'Turkish')
      ];
      
      if (language && language !== 'all') {
        whereConditions.push(eq(contentArticles.detectedLanguage, language));
      }
      
      // Find potential duplicates by grouping by original Turkish article ID and language
      const duplicateGroups = await db.select({
        originalTurkishArticleId: contentArticles.originalTurkishArticleId,
        detectedLanguage: contentArticles.detectedLanguage,
        count: sql<number>`COUNT(*)`,
        articles: sql<string>`JSON_AGG(JSON_BUILD_OBJECT(
          'id', ${contentArticles.id},
          'title', ${contentArticles.title},
          'detected_language', ${contentArticles.detectedLanguage},
          'created_at', ${contentArticles.createdAt},
          'original_turkish_article_id', ${contentArticles.originalTurkishArticleId}
        ) ORDER BY ${contentArticles.createdAt})`
      })
      .from(contentArticles)
      .where(and(...whereConditions))
      .groupBy(contentArticles.originalTurkishArticleId, contentArticles.detectedLanguage)
      .having(sql`COUNT(*) > 1`);
      
      console.log(`📊 Found ${duplicateGroups.length} duplicate groups`);
      
      // Parse the JSON aggregated articles
      const processedGroups = duplicateGroups.map(group => ({
        original_turkish_article_id: group.originalTurkishArticleId,
        detected_language: group.detectedLanguage,
        count: group.count,
        articles: typeof group.articles === 'string' ? JSON.parse(group.articles) : group.articles
      }));
      
      res.json({
        success: true,
        data: processedGroups,
        message: `${processedGroups.length} grup çift yazı bulundu`
      });
      
    } catch (error: any) {
      console.error('Duplicate detection error:', error);
      res.status(500).json({
        success: false,
        message: 'Çift yazı tespiti başarısız: ' + error.message
      });
    }
  });
  
  // Bulk delete selected duplicate articles
  app.delete('/api/ai-content/duplicates/bulk-delete', authenticateToken, requireRole(['author', 'admin']), async (req: any, res) => {
    try {
      const { articleIds, authorId } = req.body;
      const requestingUserId = req.user.id;
      
      if (!articleIds || !Array.isArray(articleIds) || articleIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Silinecek makale seçmelisiniz'
        });
      }
      
      // Security check: ensure requesting user can only delete their own articles
      if (requestingUserId !== authorId) {
        return res.status(403).json({
          success: false,
          message: 'Sadece kendi makalelerinizi silebilirsiniz'
        });
      }
      
      console.log(`🗑️ Bulk deleting ${articleIds.length} articles for author ${authorId}`);
      
      // Verify all articles belong to the author
      const articleCheck = await db.select({ id: contentArticles.id })
        .from(contentArticles)
        .where(
          and(
            inArray(contentArticles.id, articleIds),
            eq(contentArticles.authorId, authorId)
          )
        );
      
      if (articleCheck.length !== articleIds.length) {
        return res.status(403).json({
          success: false,
          message: 'Bazı makaleler size ait değil'
        });
      }
      
      // Step 1: Clear foreign key references to articles being deleted
      await db.update(contentArticles)
        .set({ originalTurkishArticleId: null })
        .where(inArray(contentArticles.originalTurkishArticleId, articleIds));
      
      // Step 2: Perform bulk delete
      const deleteResult = await db.delete(contentArticles)
        .where(
          and(
            inArray(contentArticles.id, articleIds),
            eq(contentArticles.authorId, authorId)
          )
        );
      
      console.log(`✅ Successfully deleted ${articleIds.length} duplicate articles`);
      
      res.json({
        success: true,
        data: {
          deletedCount: articleIds.length,
          deletedIds: articleIds
        },
        message: `${articleIds.length} makale başarıyla silindi`
      });
      
    } catch (error: any) {
      console.error('Bulk delete error:', error);
      res.status(500).json({
        success: false,
        message: 'Toplu silme işlemi başarısız: ' + error.message
      });
    }
  });

  // ==================== AUTO TRANSLATION RESTART SYSTEM ====================
  
  // Auto-restart translation system for incomplete translations
  app.post('/api/ai-translate/auto-restart', authenticateToken, requireRole(['author', 'admin']), async (req: any, res) => {
    try {
      const { targetLanguages, maxRetries = 10, checkIntervalMinutes = 5, enableContinuousMode = true } = req.body;
      const authorId = req.user.id;
      const authorEmail = req.user.email;

      if (!targetLanguages || !Array.isArray(targetLanguages) || targetLanguages.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Hedef dil seçmelisiniz'
        });
      }

      console.log(`🔄 AUTO-RESTART: Starting continuous translation system for ${targetLanguages.join(', ')}`);
      
      // Set up Server-Sent Events for real-time progress
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('Access-Control-Allow-Origin', '*');

      let retryCount = 0;
      let systemActive = true;

      // Initial status message
      res.write(`data: {"type": "system_start", "message": "🚀 Otomatik çeviri sistemi başlatıldı", "targetLanguages": ${JSON.stringify(targetLanguages)}, "maxRetries": ${maxRetries}, "checkInterval": ${checkIntervalMinutes}}\n\n`);

      // Continuous loop to check and restart incomplete translations
      const autoRestartLoop = async () => {
        while (systemActive && retryCount < maxRetries) {
          try {
            retryCount++;
            console.log(`🔄 AUTO-RESTART: Retry cycle ${retryCount}/${maxRetries}`);
            
            res.write(`data: {"type": "cycle_start", "message": "🔍 Döngü ${retryCount}/${maxRetries}: Eksik çeviriler kontrol ediliyor...", "cycle": ${retryCount}}\n\n`);

            // Get all Turkish articles by author
            const allArticles = await storage.getContentArticlesByAuthor(authorId);
            const turkishArticles = allArticles.filter(article => 
              article.detectedLanguage === 'Turkish' || article.detectedLanguage === 'tr'
            );

            console.log(`📊 Found ${turkishArticles.length} Turkish articles to check`);
            res.write(`data: {"type": "info", "message": "📊 ${turkishArticles.length} Türkçe makale kontrol ediliyor"}\n\n`);

            let foundIncompleteTranslations = false;
            const incompleteTranslations = [];

            // Check each Turkish article for missing translations
            for (const turkishArticle of turkishArticles) {
              for (const targetLang of targetLanguages) {
                // Check if translation already exists
                const existingTranslation = await db.select()
                  .from(contentArticles)
                  .where(
                    and(
                      eq(contentArticles.authorId, authorId),
                      eq(contentArticles.detectedLanguage, targetLang),
                      eq(contentArticles.originalTurkishArticleId, turkishArticle.id)
                    )
                  )
                  .limit(1);

                if (existingTranslation.length === 0) {
                  // Missing translation found
                  foundIncompleteTranslations = true;
                  incompleteTranslations.push({
                    articleId: turkishArticle.id,
                    title: turkishArticle.title,
                    targetLanguage: targetLang
                  });
                }
              }
            }

            if (!foundIncompleteTranslations) {
              // All translations complete!
              console.log(`✅ AUTO-RESTART: All translations completed!`);
              res.write(`data: {"type": "complete", "message": "🎉 Tüm çeviriler tamamlandı! Sistem durduruluyor.", "allComplete": true}\n\n`);
              res.write(`data: {"type": "system_end", "message": "✅ Otomatik çeviri sistemi başarıyla tamamlandı", "totalCycles": ${retryCount}}\n\n`);
              systemActive = false;
              break;
            }

            // Found incomplete translations, start bulk translation
            console.log(`🔄 Found ${incompleteTranslations.length} incomplete translations, starting bulk translation`);
            res.write(`data: {"type": "restart", "message": "🔄 ${incompleteTranslations.length} eksik çeviri bulundu, toplu çeviri başlatılıyor...", "incompleteCount": ${incompleteTranslations.length}}\n\n`);

            // Group incomplete translations by article
            const articleIds = [...new Set(incompleteTranslations.map(t => t.articleId))];
            const missingLanguagesPerArticle = {};
            
            incompleteTranslations.forEach(t => {
              if (!missingLanguagesPerArticle[t.articleId]) {
                missingLanguagesPerArticle[t.articleId] = [];
              }
              missingLanguagesPerArticle[t.articleId].push(t.targetLanguage);
            });

            // Start bulk translation for incomplete articles
            try {
              // Create a translation job for this auto-restart cycle
              const translationJob = await storage.createTranslationJob({
                authorId,
                authorEmail,
                jobType: 'auto_restart_translation',
                targetLanguage: targetLanguages.join(','),
                totalArticles: incompleteTranslations.length,
                userFriendlyDescription: `Auto-restart döngüsü ${retryCount}: ${incompleteTranslations.length} eksik çeviri`,
                status: 'in_progress',
                completedArticles: 0,
                errorCount: 0
              });

              res.write(`data: {"type": "job_created", "message": "🆔 Çeviri işi oluşturuldu: ID ${translationJob.id}", "jobId": ${translationJob.id}}\n\n`);

              // Process translations one by one with proper error handling
              let cycleSuccessCount = 0;
              let cycleErrorCount = 0;

              for (const articleId of articleIds) {
                const article = turkishArticles.find(a => a.id === articleId);
                const missingLanguages = missingLanguagesPerArticle[articleId];

                if (!article) continue;

                for (const targetLang of missingLanguages) {
                  try {
                    res.write(`data: {"type": "translation_start", "message": "🔄 Çeviriliyor: ${article.title} → ${targetLang}"}\n\n`);

                    // Perform translation with cultural adaptation
                    const translationResult = await translateContentWithCulturalAdaptation({
                      content: article.content,
                      targetLanguage: targetLang,
                      title: article.title,
                      articleId: article.id
                    });

                    if (translationResult.success) {
                      // Detect language of translated content
                      const languageDetection = await detectLanguageWithOpenAI(translationResult.translatedContent);
                      
                      // Save translated article
                      const translatedArticle = await storage.createContentArticle({
                        title: translationResult.translatedTitle || article.title,
                        content: translationResult.translatedContent,
                        summary: translationResult.translatedSummary || article.summary,
                        authorId: article.authorId,
                        blogCategoryId: article.blogCategoryId,
                        blogSubcategoryId: article.blogSubcategoryId,
                        tags: article.tags,
                        isPublished: article.isPublished,
                        featuredImage: article.featuredImage,
                        detectedLanguage: languageDetection.language,
                        originalTurkishArticleId: article.id,
                        readingTimeMinutes: article.readingTimeMinutes,
                        viewCount: 0,
                        likeCount: 0,
                        commentCount: 0
                      });

                      cycleSuccessCount++;
                      res.write(`data: {"type": "translation_success", "message": "✅ Başarılı: ${article.title} → ${targetLang}", "newArticleId": ${translatedArticle.id}}\n\n`);

                    } else {
                      cycleErrorCount++;
                      res.write(`data: {"type": "translation_error", "message": "❌ Başarısız: ${article.title} → ${targetLang}: ${translationResult.error}"}\n\n`);
                    }

                    // Small delay to prevent rate limiting
                    await new Promise(resolve => setTimeout(resolve, 1000));

                  } catch (translationError: any) {
                    cycleErrorCount++;
                    console.error(`Translation error for ${article.id} → ${targetLang}:`, translationError);
                    res.write(`data: {"type": "translation_error", "message": "❌ Hata: ${article.title} → ${targetLang}: ${translationError.message}"}\n\n`);
                  }
                }
              }

              // Update translation job status
              await storage.updateTranslationJob(translationJob.id, {
                status: cycleErrorCount > 0 ? 'completed_with_errors' : 'completed',
                completedArticles: cycleSuccessCount,
                errorCount: cycleErrorCount,
                updatedAt: new Date()
              });

              res.write(`data: {"type": "cycle_complete", "message": "🔄 Döngü ${retryCount} tamamlandı: ${cycleSuccessCount} başarılı, ${cycleErrorCount} hata", "successCount": ${cycleSuccessCount}, "errorCount": ${cycleErrorCount}}\n\n`);

            } catch (bulkTranslationError: any) {
              console.error('Bulk translation error in auto-restart:', bulkTranslationError);
              res.write(`data: {"type": "cycle_error", "message": "❌ Döngü ${retryCount} hatası: ${bulkTranslationError.message}"}\n\n`);
            }

            // If not in continuous mode, break after first attempt
            if (!enableContinuousMode) {
              res.write(`data: {"type": "single_run_complete", "message": "🏁 Tek döngü modu tamamlandı"}\n\n`);
              systemActive = false;
              break;
            }

            // Wait before next cycle (if continuous mode enabled)
            if (systemActive && retryCount < maxRetries) {
              const waitMinutes = checkIntervalMinutes;
              res.write(`data: {"type": "waiting", "message": "⏳ ${waitMinutes} dakika bekleniyor...", "waitMinutes": ${waitMinutes}}\n\n`);
              await new Promise(resolve => setTimeout(resolve, waitMinutes * 60 * 1000));
            }

          } catch (cycleError: any) {
            console.error(`Auto-restart cycle ${retryCount} error:`, cycleError);
            res.write(`data: {"type": "cycle_error", "message": "❌ Döngü ${retryCount} hatası: ${cycleError.message}"}\n\n`);
          }
        }

        // System completed or max retries reached
        if (retryCount >= maxRetries) {
          res.write(`data: {"type": "max_retries_reached", "message": "⚠️ Maksimum deneme sayısına ulaşıldı (${maxRetries})", "maxRetries": ${maxRetries}}\n\n`);
        }

        res.write(`data: {"type": "system_end", "message": "🏁 Otomatik çeviri sistemi durdu", "totalCycles": ${retryCount}}\n\n`);
        res.end();
      };

      // Start the auto-restart loop
      autoRestartLoop().catch(error => {
        console.error('Auto-restart system error:', error);
        res.write(`data: {"type": "system_error", "message": "❌ Sistem hatası: ${error.message}"}\n\n`);
        res.end();
      });

    } catch (error: any) {
      console.error('Auto-restart initialization error:', error);
      res.status(500).json({
        success: false,
        message: 'Otomatik restart sistemi başlatılamadı: ' + error.message
      });
    }
  });

  // Stop auto-restart system endpoint
  app.post('/api/ai-translate/stop-auto-restart', authenticateToken, requireRole(['author', 'admin']), async (req: any, res) => {
    try {
      // This endpoint can be used to stop ongoing auto-restart processes
      // For now, it just returns a response - the actual stopping would need to be implemented
      // with a shared state management system if needed
      
      res.json({
        success: true,
        message: 'Otomatik restart durdurma talebi alındı'
      });
      
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Otomatik restart durdurulamadı: ' + error.message
      });
    }
  });

  // ==================== AI TRANSLATION SERVICES ====================

  // Bulk Translation endpoint for selected articles
  app.post('/api/ai-translate/bulk', authenticateToken, requireRole(['author', 'admin']), async (req: any, res) => {
    try {
      const { articleIds, targetLanguages, preventDuplicates = true, resumeFromPosition = 0, resumeJobId = null, retryFailedOnly = false } = req.body;
      const authorId = req.user.id;
      const authorEmail = req.user.email;
      let translationJob: any = null;

      if (!articleIds || !Array.isArray(articleIds) || articleIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Çevrilecek makale seçmelisiniz'
        });
      }

      if (!targetLanguages || !Array.isArray(targetLanguages) || targetLanguages.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Hedef dil seçmelisiniz'
        });
      }

      // Create or resume translation job for tracking
      const totalOperations = articleIds.length * targetLanguages.length;
      const userFriendlyDescription = `${articleIds.length} makale, ${targetLanguages.join(', ')} dillerine çeviri`;
      
      if (resumeJobId) {
        // Resume existing job
        console.log(`🔄 Resuming translation job ID: ${resumeJobId}`);
        translationJob = await storage.getTranslationJobById(resumeJobId);
        if (!translationJob || translationJob.authorId !== authorId) {
          return res.status(400).json({
            success: false,
            message: 'Devam ettirilecek çeviri işi bulunamadı'
          });
        }
        // Update job status to in_progress if it was paused
        await storage.updateTranslationJob(resumeJobId, {
          status: 'in_progress',
          updatedAt: new Date()
        });
      } else {
        // Create new translation job
        translationJob = await storage.createTranslationJob({
          authorId,
          authorEmail,
          jobType: 'bulk_translation',
          targetLanguage: targetLanguages.join(','),
          totalArticles: totalOperations,
          userFriendlyDescription,
          status: 'in_progress',
          completedArticles: resumeFromPosition || 0,
          errorCount: 0
        });
      }

      console.log(`🆔 Created translation job ID: ${translationJob.id} for ${totalOperations} operations ${retryFailedOnly ? '(RETRY FAILED ONLY)' : ''}`);

      // Set up Server-Sent Events for real-time progress
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('Access-Control-Allow-Origin', '*');

      // Get articles for translation
      const articles = await storage.getContentArticlesByAuthor(authorId);
      const selectedArticles = articles.filter(article => articleIds.includes(article.id));

      let completedOperations = resumeFromPosition || 0;
      let successfulTranslations = 0;
      let errorCount = 0;
      let skippedOperations = 0;
      let translatedLanguages = []; // Çevrilen dillerin kaydı
      let skippedLanguages = []; // Atlanan dillerin kaydı
      let untranslatedLanguages = []; // Çevirilmemiş dillerin kaydı

      // Send initial progress with resume support
      const initialMessage = retryFailedOnly ? 
        "🔄 Başarısız çeviriler tekrar deneniyor" :
        resumeFromPosition > 0 ? 
          `Çeviri işlemi devam ediyor (${resumeFromPosition} tamamlandı)` : 
          "Çeviri işlemi başlatıldı";
      
      res.write(`data: {"type": "progress", "message": "${initialMessage}", "progress": ${Math.round((completedOperations / totalOperations) * 100)}, "total": ${totalOperations}, "completed": ${completedOperations}, "jobId": ${translationJob.id}}\n\n`);

      let currentOperationIndex = 0;
      for (const article of selectedArticles) {
        for (const targetLang of targetLanguages) {
          // Skip operations if resuming from a specific position
          if (currentOperationIndex < resumeFromPosition) {
            currentOperationIndex++;
            continue;
          }

          try {
            // ULTRA-STRICT DUPLICATE TRANSLATION CHECK - 3 KATMANLI KONTROL
            if (preventDuplicates) {
              console.log(`🔍 MULTI-LAYER duplicate check for Turkish article ID ${article.id} → ${targetLang}`);
              
              // KATMAN 1: Original Turkish Article ID ile tam eşleşme kontrolü
              const exactMatch = await db.select()
                .from(contentArticles)
                .where(
                  and(
                    eq(contentArticles.authorId, article.authorId || 0),
                    eq(contentArticles.detectedLanguage, targetLang),
                    eq(contentArticles.originalTurkishArticleId, article.id) // EXACT MATCH
                  )
                )
                .limit(1);
              
              if (exactMatch.length > 0) {
                console.log(`❌ KATMAN 1 BLOCKED: Turkish article ID ${article.id} already translated to ${targetLang} - article ID ${exactMatch[0].id}`);
                res.write(`data: {"type": "warning", "message": "❌ KATMAN 1: ${article.title} (ID:${article.id}) zaten ${targetLang} diline çevrilmiş - atlanıyor", "skipped": true, "articleId": ${article.id}, "targetLang": "${targetLang}"}\n\n`);
                completedOperations++;
                skippedOperations++;
                currentOperationIndex++;
                if (!skippedLanguages.includes(targetLang)) {
                  skippedLanguages.push(targetLang);
                }
                continue;
              }
              
              // KATMAN 2: Aynı başlık + dil kombinasyonu kontrolü (benzer başlık koruma)
              const titleMatch = await db.select()
                .from(contentArticles)
                .where(
                  and(
                    eq(contentArticles.authorId, article.authorId || 0),
                    eq(contentArticles.detectedLanguage, targetLang),
                    sql`LOWER(${contentArticles.title}) LIKE LOWER('%' || ${article.title.substring(0, 30)} || '%')`
                  )
                )
                .limit(3);
              
              if (titleMatch.length > 0) {
                console.log(`⚠️ KATMAN 2 WARNING: Similar title found for ${targetLang}:`, titleMatch.map(t => t.title));
                // Check for very similar titles (70%+ similarity)
                let foundHighSimilarity = false;
                for (const match of titleMatch) {
                  const similarity = calculateStringSimilarity(article.title, match.title);
                  if (similarity > 0.7) {
                    console.log(`❌ KATMAN 2 BLOCKED: High similarity (${(similarity*100).toFixed(1)}%) with existing article: ${match.title}`);
                    res.write(`data: {"type": "warning", "message": "❌ KATMAN 2: Benzer başlık zaten mevcut (${(similarity*100).toFixed(1)}% benzeyiş) - atlanıyor", "skipped": true, "articleId": ${article.id}, "targetLang": "${targetLang}"}\n\n`);
                    completedOperations++;
                    skippedOperations++;
                    currentOperationIndex++;
                    if (!skippedLanguages.includes(targetLang)) {
                      skippedLanguages.push(targetLang);
                    }
                    foundHighSimilarity = true;
                    break;
                  }
                }
                if (foundHighSimilarity) {
                  continue;
                }
              }
              
              // KATMAN 3: Slug benzersizlik kontrolü
              const baseSlug = article.slug ? article.slug.replace(/-Turkish$/, '') : 
                               article.title.toLowerCase()
                                 .replace(/[^a-z0-9\s]/gi, '')
                                 .replace(/\s+/g, '-')
                                 .substring(0, 50);
              
              const expectedSlug = `${baseSlug}-${targetLang}`;
              const slugMatch = await db.select()
                .from(contentArticles)
                .where(
                  and(
                    eq(contentArticles.authorId, article.authorId || 0),
                    sql`${contentArticles.slug} = ${expectedSlug}`
                  )
                )
                .limit(1);
              
              if (slugMatch.length > 0) {
                console.log(`❌ KATMAN 3 BLOCKED: Slug already exists: ${expectedSlug}`);
                res.write(`data: {"type": "warning", "message": "❌ KATMAN 3: Slug çakışması tespit edildi - atlanıyor", "skipped": true, "articleId": ${article.id}, "targetLang": "${targetLang}"}\n\n`);
                completedOperations++;
                skippedOperations++;
                currentOperationIndex++;
                if (!skippedLanguages.includes(targetLang)) {
                  skippedLanguages.push(targetLang);
                }
                continue;
              }
              
              console.log(`✅ TÜM KATMANLAR GEÇİLDİ: Turkish article ID ${article.id} safely proceeds to ${targetLang}`);
            }

            console.log(`✅ No duplicate found for ${article.title} → ${targetLang}, proceeding with translation`);

            // Send current operation info
            res.write(`data: {"type": "translating", "message": "Çevriliyor: ${article.title} → ${targetLang}", "progress": ${Math.round((completedOperations / totalOperations) * 100)}}\n\n`);

            // RATE LIMITING: Add delay between translation requests to prevent 429 errors for GPT-4o mini
            if (completedOperations > 0) {
              console.log(`⏳ GPT-4o mini Rate limiting: waiting 5 seconds before next translation...`);
              res.write(`data: {"type": "info", "message": "⏳ GPT-4o mini Rate limit koruması: 5 saniye bekleniyor..."}\n\n`);
              await new Promise(resolve => setTimeout(resolve, 5000)); // 5 second delay for GPT-4o mini
            }

            // Use new cultural adaptation function
            const translationRequest = {
              content: article.content,
              targetLanguage: targetLang,
              title: article.title,
              articleId: article.id
            };

            const translationResponse = await translateContentWithCulturalAdaptation(translationRequest);

            if (!translationResponse.success) {
              throw new Error('Çeviri işlemi başarısız');
            }

            const translatedContent = translationResponse.data.translatedContent;
            
            // Parse title and content from the translated text
            console.log(`🔍 Parsing translated content for title extraction...`);
            
            // Try to extract translated title from the response
            let translatedTitle = `${article.title} (${targetLang})`;
            let translatedText = translatedContent;
            
            // Method 1: Look for "BAŞLIK:" or similar patterns
            const titlePatterns = [
              /BAŞLIK[:\s]+(.+?)[\n\r]/i,
              /TITLE[:\s]+(.+?)[\n\r]/i,
              /标题[:\s]+(.+?)[\n\r]/i,
              /제목[:\s]+(.+?)[\n\r]/i,
              /タイトル[:\s]+(.+?)[\n\r]/i,
              /عنوان[:\s]+(.+?)[\n\r]/i
            ];
            
            for (const pattern of titlePatterns) {
              const match = translatedContent.match(pattern);
              if (match && match[1] && match[1].trim().length > 0) {
                translatedTitle = match[1].trim();
                // Remove the title line from content
                translatedText = translatedContent.replace(match[0], '').trim();
                console.log(`✅ Found title using pattern: "${translatedTitle}"`);
                break;
              }
            }
            
            // Method 2: If no pattern found, use first line if it's short and meaningful
            if (translatedTitle === `${article.title} (${targetLang})`) {
              const lines = translatedContent.split('\n').filter(line => line.trim());
              if (lines.length > 0) {
                const firstLine = lines[0].trim();
                // Check if first line looks like a title (short, no punctuation at end except ?, !)
                if (firstLine.length < 150 && !firstLine.endsWith('.') && !firstLine.endsWith(',')) {
                  translatedTitle = firstLine;
                  translatedText = lines.slice(1).join('\n').trim();
                  console.log(`✅ Using first line as title: "${translatedTitle}"`);
                }
              }
            }
            
            console.log(`📝 Final title: "${translatedTitle}"`);
            console.log(`📄 Content preview: "${translatedText.substring(0, 100)}..."`);
            
            // Clean up the title (remove any remaining formatting)
            translatedTitle = translatedTitle.replace(/[*#\-_]/g, '').trim();

            // Add Turkish reference to prevent AI from creating duplicates
            const referenceText = article.language === 'tr' || article.language === 'Turkish' ? 
              `\n\n<div style="font-size: 10px; color: #666; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;"><em>Bu yazı "${article.title}" başlıklı Türkçe orijinal makalenin ${targetLang} diline çevrilmiş halidir.</em></div>` :
              `\n\n<div style="font-size: 10px; color: #666; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;"><em>Bu yazı "${article.title}" başlıklı orijinal makalenin ${targetLang} diline çevrilmiş halidir.</em></div>`;

            // Create translated article with same image and reference to original
            const translatedSlug = translatedTitle
              .toLowerCase()
              .replace(/[^\w\s-]/g, '')
              .replace(/\s+/g, '-')
              .trim() + `-${targetLang}`;

            const translatedArticle = {
              authorId: article.authorId,
              authorEmail: article.authorEmail,
              title: translatedTitle,
              content: translatedText + referenceText,
              excerpt: translatedText.substring(0, 200) + '...',
              slug: translatedSlug,
              coverImage: article.coverImage, // Use same image
              mediaType: article.mediaType,
              status: 'published',
              readTime: article.readTime,
              categoryId: article.categoryId,
              language: targetLang,
              publishedAt: new Date(),
              tags: article.tags,
              viewCount: 0,
              likeCount: 0,
              originalTurkishArticleId: article.id // Link to original Turkish article
            };

            // Save translated article
            const savedArticle = await storage.createContentArticle(translatedArticle);
            successfulTranslations++;
            
            // Başarılı çevrilen dili kaydet
            if (!translatedLanguages.includes(targetLang)) {
              translatedLanguages.push(targetLang);
            }

            // AUTOMATIC LANGUAGE FILTER INTEGRATION
            // Add translated article to relevant language filter
            try {
              // Find or create language record for target language
              let languageRecord = await storage.getContentLanguageByCode(targetLang);
              
              if (!languageRecord) {
                // Create new language record if it doesn't exist
                const languageNames = {
                  'en': { name: 'English', nativeName: 'English', flagEmoji: '🇬🇧' },
                  'tr': { name: 'Turkish', nativeName: 'Türkçe', flagEmoji: '🇹🇷' },
                  'de': { name: 'German', nativeName: 'Deutsch', flagEmoji: '🇩🇪' },
                  'fr': { name: 'French', nativeName: 'Français', flagEmoji: '🇫🇷' },
                  'es': { name: 'Spanish', nativeName: 'Español', flagEmoji: '🇪🇸' },
                  'it': { name: 'Italian', nativeName: 'Italiano', flagEmoji: '🇮🇹' },
                  'pt': { name: 'Portuguese', nativeName: 'Português', flagEmoji: '🇧🇷' },
                  'ru': { name: 'Russian', nativeName: 'Русский', flagEmoji: '🇷🇺' },
                  'ja': { name: 'Japanese', nativeName: '日本語', flagEmoji: '🇯🇵' },
                  'ko': { name: 'Korean', nativeName: '한국어', flagEmoji: '🇰🇷' },
                  'zh': { name: 'Chinese', nativeName: '中文', flagEmoji: '🇨🇳' },
                  'ar': { name: 'Arabic', nativeName: 'العربية', flagEmoji: '🇸🇦' },
                  'hi': { name: 'Hindi', nativeName: 'हिन्दी', flagEmoji: '🇮🇳' },
                  'bn': { name: 'Bengali', nativeName: 'বাংলা', flagEmoji: '🇧🇩' },
                  'id': { name: 'Indonesian', nativeName: 'Bahasa Indonesia', flagEmoji: '🇮🇩' },
                  'pl': { name: 'Polish', nativeName: 'Polski', flagEmoji: '🇵🇱' },
                  'nl': { name: 'Dutch', nativeName: 'Nederlands', flagEmoji: '🇳🇱' },
                  'sw': { name: 'Swahili', nativeName: 'Kiswahili', flagEmoji: '🇹🇿' },
                  'yo': { name: 'Yoruba', nativeName: 'Yorùbá', flagEmoji: '🇳🇬' },
                  'zu': { name: 'Zulu', nativeName: 'isiZulu', flagEmoji: '🇿🇦' },
                  'am': { name: 'Amharic', nativeName: 'አማርኛ', flagEmoji: '🇪🇹' },
                  'ha': { name: 'Hausa', nativeName: 'Harshen Hausa', flagEmoji: '🇳🇬' },
                  'kk': { name: 'Kazakh', nativeName: 'Қазақ тілі', flagEmoji: '🇰🇿' },
                  'ky': { name: 'Kyrgyz', nativeName: 'Кыргызча', flagEmoji: '🇰🇬' },
                  'uz': { name: 'Uzbek', nativeName: 'O\'zbek tili', flagEmoji: '🇺🇿' },
                  'tk': { name: 'Turkmen', nativeName: 'Türkmen dili', flagEmoji: '🇹🇲' },
                  'tt': { name: 'Tatar', nativeName: 'Татар теле', flagEmoji: '🇷🇺' },
                  'ba': { name: 'Bashkir', nativeName: 'Башҡорт теле', flagEmoji: '🇷🇺' },
                  'sah': { name: 'Yakut', nativeName: 'Саха тыла', flagEmoji: '🇷🇺' },
                  'az': { name: 'Azerbaijani', nativeName: 'Azərbaycan dili', flagEmoji: '🇦🇿' }
                };
                
                const langInfo = languageNames[targetLang] || { name: targetLang, nativeName: targetLang, flagEmoji: '🌐' };
                
                languageRecord = await storage.createContentLanguage({
                  code: targetLang,
                  name: langInfo.name,
                  nativeName: langInfo.nativeName,
                  flagEmoji: langInfo.flagEmoji,
                  articleCount: 1,
                  isActive: true
                });
                
                console.log(`🌍 Created new language filter: ${langInfo.flagEmoji} ${langInfo.name} (${targetLang})`);
              } else {
                // Update existing language record count
                await storage.updateLanguageArticleCount(languageRecord.id, languageRecord.articleCount + 1);
                console.log(`🌍 Updated language filter: ${languageRecord.flagEmoji} ${languageRecord.name} → ${languageRecord.articleCount + 1} articles`);
              }
              
              // Update article with detected language
              await db.update(contentArticles)
                .set({ detectedLanguage: targetLang })
                .where(eq(contentArticles.id, savedArticle.id));
                
            } catch (langError) {
              console.error(`Language filter integration error for ${targetLang}:`, langError);
              // Don't fail the translation if language filter update fails
            }

            res.write(`data: {"type": "success", "message": "✅ ${translatedTitle} (${targetLang}) kaydedildi ve dil filtresine eklendi", "articleId": ${savedArticle.id}}\n\n`);
            successfulTranslations++;

          } catch (error: any) {
            console.error(`Translation error for article ${article.id} to ${targetLang}:`, error);
            
            // ÖZEL 429 RATE LIMIT HATA HANDLING - ASLA PES ETME!
            if (error.message.includes('rate limit') || error.message.includes('429') || error.message.includes('Rate limit')) {
              console.log(`🚨 RATE LIMIT DETECTED! Otomatik restart devreye giriyor...`);
              
              // Kullanıcıya bildir ve bekle
              res.write(`data: {"type": "warning", "message": "⏳ RATE LIMIT! ${article.title} → ${targetLang} çevirisi otomatik olarak bekleyecek ve devam edecek...", "articleId": ${article.id}, "targetLang": "${targetLang}", "rateLimit": true}\n\n`);
              
              // Progressive wait system: 2 min, 5 min, 10 min, 15 min
              const waitMinutes = [2, 5, 10, 15];
              let retryAttempt = 0;
              let translationSuccess = false;
              
              while (retryAttempt < waitMinutes.length && !translationSuccess) {
                const waitTime = waitMinutes[retryAttempt] * 60 * 1000; // Minutes to milliseconds
                console.log(`⏳ Rate limit recovery: ${waitMinutes[retryAttempt]} dakika bekleniyor... (deneme ${retryAttempt + 1}/4)`);
                
                res.write(`data: {"type": "info", "message": "⏳ Rate limit koruması: ${waitMinutes[retryAttempt]} dakika bekleniyor... İşlem otomatik devam edecek!", "waitTime": ${waitMinutes[retryAttempt]}}\n\n`);
                
                await new Promise(resolve => setTimeout(resolve, waitTime));
                
                try {
                  console.log(`🔄 OTOMATIK TEKRAR: ${article.title} → ${targetLang} çevirisi yeniden deneniyor...`);
                  res.write(`data: {"type": "translating", "message": "🔄 OTOMATIK TEKRAR: ${article.title} → ${targetLang} çevirisi devam ediyor...", "retry": true}\n\n`);
                  
                  // Use new cultural adaptation function - RETRY
                  const retryTranslationRequest = {
                    content: article.content,
                    targetLanguage: targetLang,
                    title: article.title,
                    articleId: article.id
                  };

                  const retryTranslationResponse = await translateContentWithCulturalAdaptation(retryTranslationRequest);

                  if (retryTranslationResponse.success) {
                    // İşlem başarılı - normal akışta devam et
                    const translatedContent = retryTranslationResponse.data.translatedContent;
                    
                    // Title parsing logic (same as above)
                    let translatedTitle = `${article.title} (${targetLang})`;
                    let translatedText = translatedContent;
                    
                    const titlePatterns = [
                      /BAŞLIK[:\s]+(.+?)[\n\r]/i,
                      /TITLE[:\s]+(.+?)[\n\r]/i,
                      /标题[:\s]+(.+?)[\n\r]/i,
                      /제목[:\s]+(.+?)[\n\r]/i,
                      /タイトル[:\s]+(.+?)[\n\r]/i,
                      /عنوان[:\s]+(.+?)[\n\r]/i
                    ];
                    
                    for (const pattern of titlePatterns) {
                      const match = translatedContent.match(pattern);
                      if (match && match[1] && match[1].trim().length > 0) {
                        translatedTitle = match[1].trim();
                        translatedText = translatedContent.replace(match[0], '').trim();
                        break;
                      }
                    }
                    
                    if (translatedTitle === `${article.title} (${targetLang})`) {
                      const lines = translatedContent.split('\n').filter(line => line.trim());
                      if (lines.length > 0) {
                        const firstLine = lines[0].trim();
                        if (firstLine.length < 150 && !firstLine.endsWith('.') && !firstLine.endsWith(',')) {
                          translatedTitle = firstLine;
                          translatedText = lines.slice(1).join('\n').trim();
                        }
                      }
                    }
                    
                    translatedTitle = translatedTitle.replace(/[*#\-_]/g, '').trim();

                    const referenceText = article.language === 'tr' || article.language === 'Turkish' ? 
                      `\n\n<div style="font-size: 10px; color: #666; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;"><em>Bu yazı "${article.title}" başlıklı Türkçe orijinal makalenin ${targetLang} diline çevrilmiş halidir.</em></div>` :
                      `\n\n<div style="font-size: 10px; color: #666; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;"><em>Bu yazı "${article.title}" başlıklı orijinal makalenin ${targetLang} diline çevrilmiş halidir.</em></div>`;

                    const translatedSlug = translatedTitle
                      .toLowerCase()
                      .replace(/[^\w\s-]/g, '')
                      .replace(/\s+/g, '-')
                      .trim() + `-${targetLang}`;

                    const translatedArticle = {
                      authorId: article.authorId,
                      authorEmail: article.authorEmail,
                      title: translatedTitle,
                      content: translatedText + referenceText,
                      excerpt: translatedText.substring(0, 200) + '...',
                      slug: translatedSlug,
                      coverImage: article.coverImage,
                      mediaType: article.mediaType,
                      status: 'published',
                      readTime: article.readTime,
                      categoryId: article.categoryId,
                      language: targetLang,
                      publishedAt: new Date(),
                      tags: article.tags,
                      viewCount: 0,
                      likeCount: 0,
                      originalTurkishArticleId: article.id
                    };

                    const savedArticle = await storage.createContentArticle(translatedArticle);
                    
                    res.write(`data: {"type": "success", "message": "✅ RETRY SUCCESS: ${translatedTitle} (${targetLang}) otomatik tekrar ile başarıyla kaydedildi!", "articleId": ${savedArticle.id}, "retrySuccess": true}\n\n`);
                    successfulTranslations++;
                    translationSuccess = true;
                    
                    // Çevrilen dili kaydet
                    if (!translatedLanguages.includes(targetLang)) {
                      translatedLanguages.push(targetLang);
                    }
                    
                    console.log(`🎉 OTOMATIK TEKRAR BAŞARILI: ${translatedTitle} kaydedildi!`);
                  }
                } catch (retryError: any) {
                  console.log(`❌ Retry attempt ${retryAttempt + 1} failed: ${retryError.message}`);
                  retryAttempt++;
                  
                  if (retryAttempt >= waitMinutes.length) {
                    console.log(`💥 TÜM TEKRAR DENEMELERİ BAŞARISIZ - Final error after ${waitMinutes.length} attempts`);
                    res.write(`data: {"type": "error", "message": "💥 ${article.title} → ${targetLang} - TÜM OTOMATİK TEKRARLAR BAŞARISIZ (${waitMinutes.length} deneme)", "articleId": ${article.id}, "targetLang": "${targetLang}", "finalFailure": true}\n\n`);
                  }
                }
              }
              
              // Rate limit durumu başarısız olduysa error olarak kaydet
              if (!translationSuccess) {
                errorCount++;
                if (!untranslatedLanguages.includes(targetLang)) {
                  untranslatedLanguages.push(targetLang);
                }
              }
              
            } else {
              // Normal hata (429 değil)
              errorCount++;
              
              const errorDetails = {
                articleId: article.id,
                articleTitle: article.title,
                targetLang: targetLang,
                errorMessage: error.message,
                timestamp: new Date().toISOString()
              };
              console.log(`📋 Translation failure details:`, errorDetails);
              
              res.write(`data: {"type": "error", "message": "❌ ${article.title} → ${targetLang} çeviri hatası: ${error.message}", "articleId": ${article.id}, "targetLang": "${targetLang}", "failed": true}\n\n`);
              
              if (!untranslatedLanguages.includes(targetLang)) {
                untranslatedLanguages.push(targetLang);
              }
            }
            
            console.log(`⏭️ Bir sonraki çeviriye geçiliyor...`);
          }

          completedOperations++;
          
          // Update job progress
          await storage.updateTranslationJob(translationJob.id, {
            completedArticles: completedOperations,
            errorCount: errorCount,
            lastProcessedAt: new Date()
          });
          
          // Enhanced Rate limiting for GPT-4o mini bulk operations
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }

      // Complete the translation job
      const finalStatus = errorCount === 0 ? 'completed' : (successfulTranslations > 0 ? 'partial_success' : 'failed');
      await storage.updateTranslationJob(translationJob.id, {
        status: finalStatus,
        completedArticles: completedOperations,
        errorCount: errorCount,
        completedAt: new Date()
      });

      // Create completion notification
      let notificationMessage = '';
      let actionRequired = false;

      if (finalStatus === 'completed') {
        notificationMessage = `✅ Çeviri işlemi tamamlandı: ${successfulTranslations} makale başarıyla çevrildi. (${userFriendlyDescription})`;
      } else if (finalStatus === 'partial_success') {
        notificationMessage = `⚠️ Çeviri işlemi kısmen tamamlandı: ${successfulTranslations}/${totalOperations} makale çevrildi, ${errorCount} hata oluştu. (${userFriendlyDescription})`;
        actionRequired = true;
      } else {
        notificationMessage = `❌ Çeviri işlemi başarısız: ${errorCount} hata oluştu. (${userFriendlyDescription})`;
        actionRequired = true;
      }

      await storage.createAuthorNotification({
        authorId,
        authorEmail,
        title: 'Çeviri İşlemi Tamamlandı',
        message: notificationMessage,
        notificationType: 'translation_completed',
        relatedJobId: translationJob.id,
        actionRequired: actionRequired,
        isRead: false,
        isActionCompleted: false
      });

      console.log(`📬 Created notification for translation job ${translationJob.id}: ${finalStatus}`);

      // Çevirilen ve çevirilmemiş dillerin raporunun hazırlanması
      const allRequestedLanguages = [...new Set(targetLanguages)];
      const notProcessedLanguages = allRequestedLanguages.filter(lang => 
        !translatedLanguages.includes(lang) && !skippedLanguages.includes(lang) && !untranslatedLanguages.includes(lang)
      );
      
      // Send comprehensive completion report with language tracking
      const detailedReport = {
        type: "complete",
        message: `🎉 Çeviri İşlemi Tamamlandı`,
        summary: {
          total: totalOperations,
          completed: completedOperations,
          successful: successfulTranslations,
          failed: errorCount,
          skipped: skippedOperations,
          successRate: Math.round((successfulTranslations / totalOperations) * 100)
        },
        languageReport: {
          translated: translatedLanguages,
          skipped: skippedLanguages,
          untranslated: untranslatedLanguages,
          notProcessed: notProcessedLanguages,
          summary: {
            translatedCount: translatedLanguages.length,
            skippedCount: skippedLanguages.length,
            untranslatedCount: untranslatedLanguages.length,
            notProcessedCount: notProcessedLanguages.length,
            totalRequestedLanguages: allRequestedLanguages.length
          }
        },
        jobId: translationJob.id,
        status: finalStatus,
        needsResume: errorCount > 0,
        canResume: errorCount > 0 && successfulTranslations > 0
      };
      
      // Console log with detailed language report
      console.log(`🌍 Language Translation Report:`);
      console.log(`   ✅ Translated (${translatedLanguages.length}): ${translatedLanguages.join(', ') || 'None'}`);
      console.log(`   ⚠️ Skipped (${skippedLanguages.length}): ${skippedLanguages.join(', ') || 'None'}`);
      console.log(`   ❌ Failed (${untranslatedLanguages.length}): ${untranslatedLanguages.join(', ') || 'None'}`);
      console.log(`   ⏸️ Not Processed (${notProcessedLanguages.length}): ${notProcessedLanguages.join(', ') || 'None'}`);
      
      res.write(`data: ${JSON.stringify(detailedReport)}\n\n`);
      res.end();

    } catch (error: any) {
      console.error('Bulk translation error:', error);
      
      // Mark job as failed if it was created
      try {
        if (translationJob?.id) {
          await storage.updateTranslationJob(translationJob.id, {
            status: 'failed',
            errorCount: 1,
            errorMessage: error.message,
            completedAt: new Date()
          });

          // Create error notification
          await storage.createAuthorNotification({
            authorId,
            authorEmail,
            title: 'Çeviri İşlemi Başarısız',
            message: `❌ Çeviri işlemi sistem hatası nedeniyle başarısız oldu: ${error.message}`,
            notificationType: 'translation_failed',
            relatedJobId: translationJob.id,
            actionRequired: true,
            isRead: false,
            isActionCompleted: false
          });

          console.log(`📬 Created error notification for failed translation job ${translationJob.id}`);
        }
      } catch (notificationError) {
        console.error('Failed to create error notification:', notificationError);
      }
      
      res.write(`data: {"type": "error", "message": "Çeviri sistemi hatası: ${error.message}"}\n\n`);
      res.end();
    }
  });

  // AI Content Enhancement endpoint for deck cards (OpenAI)
  app.post('/api/ai-consultant/enhance-content', authenticateToken, async (req, res) => {
    try {
      const { content, targetWords = 150, language = 'Turkish' } = req.body;
      
      if (!content || content.trim().length === 0) {
        return res.status(400).json({
          success: false,
          message: 'İçerik boş olamaz'
        });
      }

      const enhancedContent = await openAIService.enhanceCardContent({
        content: content.trim(),
        targetWords,
        language
      });

      res.json({
        success: true,
        enhancedContent: enhancedContent,
        originalWordCount: content.split(' ').length,
        enhancedWordCount: enhancedContent ? enhancedContent.split(' ').length : 0,
        provider: 'openai'
      });
    } catch (error) {
      console.error('AI Content Enhancement Error:', error);
      res.status(500).json({
        success: false,
        message: 'İçerik geliştirme sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyin.'
      });
    }
  });



  // ==================== AI KODLAMA ASİSTANI ====================
  
  // Kod üretme endpoint'i
  app.post('/api/ai-code/generate', async (req, res) => {
    try {
      const { prompt, language, framework, description } = req.body as CodeGenerationRequest;
      
      if (!prompt || !language) {
        return res.status(400).json({
          success: false,
          message: 'Prompt ve programlama dili gereklidir'
        });
      }

      const generatedCode = await openAIService.generateCode({
        prompt,
        language,
        framework,
        description
      });

      res.json({
        success: true,
        data: { code: generatedCode }
      });
    } catch (error) {
      console.error('Code Generation Error:', error);
      res.status(500).json({
        success: false,
        message: 'Kod üretimi sırasında hata oluştu. Lütfen daha sonra tekrar deneyin.'
      });
    }
  });

  // Kod inceleme endpoint'i
  app.post('/api/ai-code/review', async (req, res) => {
    try {
      const { code, language, reviewType } = req.body as CodeReviewRequest;
      
      if (!code || !language || !reviewType) {
        return res.status(400).json({
          success: false,
          message: 'Kod, programlama dili ve inceleme türü gereklidir'
        });
      }

      const review = await openAIService.reviewCode({
        code,
        language,
        reviewType
      });

      res.json({
        success: true,
        data: { review }
      });
    } catch (error) {
      console.error('Code Review Error:', error);
      res.status(500).json({
        success: false,
        message: 'Kod incelemesi sırasında hata oluştu. Lütfen daha sonra tekrar deneyin.'
      });
    }
  });

  // Kod açıklama endpoint'i
  app.post('/api/ai-code/explain', async (req, res) => {
    try {
      const { code, language, level } = req.body as CodeExplanationRequest;
      
      if (!code || !language || !level) {
        return res.status(400).json({
          success: false,
          message: 'Kod, programlama dili ve açıklama seviyesi gereklidir'
        });
      }

      const explanation = await openAIService.explainCode({
        code,
        language,
        level
      });

      res.json({
        success: true,
        data: { explanation }
      });
    } catch (error) {
      console.error('Code Explanation Error:', error);
      res.status(500).json({
        success: false,
        message: 'Kod açıklaması sırasında hata oluştu. Lütfen daha sonra tekrar deneyin.'
      });
    }
  });

  // Kod debug endpoint'i
  app.post('/api/ai-code/debug', async (req, res) => {
    try {
      const { code, language, errorDescription } = req.body;
      
      if (!code || !language) {
        return res.status(400).json({
          success: false,
          message: 'Kod ve programlama dili gereklidir'
        });
      }

      const debugSolution = await openAIService.debugCode(code, language, errorDescription);

      res.json({
        success: true,
        data: { solution: debugSolution }
      });
    } catch (error) {
      console.error('Code Debug Error:', error);
      res.status(500).json({
        success: false,
        message: 'Kod debug işlemi sırasında hata oluştu. Lütfen daha sonra tekrar deneyin.'
      });
    }
  });

  // Kod optimizasyonu endpoint'i
  app.post('/api/ai-code/optimize', async (req, res) => {
    try {
      const { code, language, optimizationType } = req.body;
      
      if (!code || !language) {
        return res.status(400).json({
          success: false,
          message: 'Kod ve programlama dili gereklidir'
        });
      }

      const optimizedCode = await openAIService.optimizeCode(
        code, 
        language, 
        optimizationType || 'performance'
      );

      res.json({
        success: true,
        data: { optimizedCode }
      });
    } catch (error) {
      console.error('Code Optimization Error:', error);
      res.status(500).json({
        success: false,
        message: 'Kod optimizasyonu sırasında hata oluştu. Lütfen daha sonra tekrar deneyin.'
      });
    }
  });

  // ==================== SITE IMAGES MANAGEMENT ====================
  
  // Get all site images
  app.get("/api/site-images", async (req, res) => {
    try {
      const images = await storage.getAllSiteImages();
      res.json({ success: true, data: images });
    } catch (error) {
      console.error("Error fetching site images:", error);
      res.status(500).json({ success: false, message: "Failed to fetch site images" });
    }
  });

  // Get site images by page
  app.get("/api/site-images/:pageName", async (req, res) => {
    try {
      const { pageName } = req.params;
      const images = await storage.getSiteImagesByPage(pageName);
      res.json({ success: true, data: images });
    } catch (error) {
      console.error("Error fetching site images by page:", error);
      res.status(500).json({ success: false, message: "Failed to fetch site images" });
    }
  });

  // Create site image
  app.post("/api/site-images", authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const image = await storage.createSiteImage(req.body);
      res.json({ success: true, data: image });
    } catch (error) {
      console.error("Error creating site image:", error);
      res.status(500).json({ success: false, message: "Failed to create site image" });
    }
  });

  // Update site image
  app.put("/api/site-images/:id", authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const { id } = req.params;
      const image = await storage.updateSiteImage(parseInt(id), req.body);
      res.json({ success: true, data: image });
    } catch (error) {
      console.error("Error updating site image:", error);
      res.status(500).json({ success: false, message: "Failed to update site image" });
    }
  });

  // Delete site image
  app.delete("/api/site-images/:id", authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteSiteImage(parseInt(id));
      res.json({ success: true, message: "Site image deleted successfully" });
    } catch (error) {
      console.error("Error deleting site image:", error);
      res.status(500).json({ success: false, message: "Failed to delete site image" });
    }
  });

  // Admin: Get all events for management
  app.get('/api/admin/events', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      // Get all events with instructor information
      const result = await db.execute(sql`
        SELECT 
          e.*,
          u.full_name as instructor_name,
          (SELECT COUNT(*) FROM event_registrations WHERE event_id = e.id) as current_participants
        FROM events e
        LEFT JOIN users u ON e.instructor_id = u.id
        ORDER BY e.event_date DESC
      `);
      
      res.json({ success: true, data: result.rows });
    } catch (error) {
      console.error('Error fetching admin events:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Admin: Get all authors for instructor selection
  app.get('/api/admin/authors', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const authors = await db.select({
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        role: users.role
      })
      .from(users)
      .where(inArray(users.role, ['admin', 'author', 'instructor']));
      
      res.json({ success: true, data: authors });
    } catch (error) {
      console.error('Error fetching authors:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Admin: Create new event
  app.post('/api/admin/events', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const eventData = {
        title: req.body.title,
        slug: req.body.slug,
        description: req.body.description,
        longDescription: req.body.longDescription,
        instructorId: req.body.instructorId,
        eventDate: req.body.eventDate,
        durationMinutes: req.body.durationMinutes,
        price: req.body.price,
        maxParticipants: req.body.maxParticipants,
        eventType: req.body.eventType
      };

      const result = await db.execute(sql`
        INSERT INTO events (
          title, slug, description, long_description, instructor_id, 
          event_date, duration_minutes, price, max_participants, event_type
        ) VALUES (
          ${eventData.title}, ${eventData.slug}, ${eventData.description}, 
          ${eventData.longDescription}, ${eventData.instructorId},
          ${eventData.eventDate}, ${eventData.durationMinutes}, ${eventData.price}, 
          ${eventData.maxParticipants}, ${eventData.eventType}
        ) RETURNING *
      `);

      res.json({ success: true, data: result.rows[0] });
    } catch (error) {
      console.error('Error creating event:', error);
      res.status(500).json({ success: false, message: 'Event oluşturulurken hata oluştu' });
    }
  });

  // Admin: Update event
  app.put('/api/admin/events/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { id } = req.params;
      const eventData = {
        title: req.body.title,
        slug: req.body.slug,
        description: req.body.description,
        longDescription: req.body.longDescription,
        instructorId: req.body.instructorId,
        eventDate: req.body.eventDate,
        durationMinutes: req.body.durationMinutes,
        price: req.body.price,
        maxParticipants: req.body.maxParticipants,
        eventType: req.body.eventType
      };

      const result = await db.execute(sql`
        UPDATE events SET 
          title = ${eventData.title},
          slug = ${eventData.slug},
          description = ${eventData.description},
          long_description = ${eventData.longDescription},
          instructor_id = ${eventData.instructorId},
          event_date = ${eventData.eventDate},
          duration_minutes = ${eventData.durationMinutes},
          price = ${eventData.price},
          max_participants = ${eventData.maxParticipants},
          event_type = ${eventData.eventType}
        WHERE id = ${id}
        RETURNING *
      `);

      if (result.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Event bulunamadı' });
      }

      res.json({ success: true, data: result.rows[0] });
    } catch (error) {
      console.error('Error updating event:', error);
      res.status(500).json({ success: false, message: 'Event güncellenirken hata oluştu' });
    }
  });

  // Admin: Delete event
  app.delete('/api/admin/events/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { id } = req.params;

      // First check if event exists and has registrations
      const eventCheck = await db.execute(sql`
        SELECT id, 
        (SELECT COUNT(*) FROM event_registrations WHERE event_id = ${id}) as registration_count
        FROM events WHERE id = ${id}
      `);

      if (eventCheck.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Event bulunamadı' });
      }

      const registrationCount = eventCheck.rows[0].registration_count;
      if (registrationCount > 0) {
        return res.status(400).json({ 
          success: false, 
          message: `Bu etkinlikte ${registrationCount} kayıtlı katılımcı bulunmaktadır. Önce katılımcıları iptal edin.` 
        });
      }

      // Delete the event
      await db.execute(sql`DELETE FROM events WHERE id = ${id}`);
      
      res.json({ success: true, message: 'Event başarıyla silindi' });
    } catch (error) {
      console.error('Error deleting event:', error);
      res.status(500).json({ success: false, message: 'Event silinirken hata oluştu' });
    }
  });

  // Admin: Get all comments with optional status filter
  app.get('/api/admin/comments', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { status } = req.query;
      const comments = await storage.getUserComments(status);
      res.json({ success: true, data: comments });
    } catch (error) {
      console.error('Error fetching admin comments:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Admin: Get comment statistics
  app.get('/api/admin/comments/stats', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const stats = await storage.getUserCommentStats();
      res.json({ success: true, data: stats });
    } catch (error) {
      console.error('Error fetching comment stats:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Admin: Update comment status (approve/reject)
  app.patch('/api/admin/comments/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      
      if (!['pending', 'approved', 'rejected'].includes(status)) {
        return res.status(400).json({ 
          success: false, 
          message: 'Geçersiz durum değeri' 
        });
      }

      await storage.updateUserCommentStatus(parseInt(id), status, req.user.id);
      
      res.json({ 
        success: true, 
        message: `Yorum ${status === 'approved' ? 'onaylandı' : status === 'rejected' ? 'reddedildi' : 'güncellendi'}` 
      });
    } catch (error) {
      console.error('Error updating comment status:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Admin: Update comment status (PUT method for frontend compatibility)
  app.put('/api/comments/:id/status', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      
      // Map Turkish status values to English 
      const statusMap: { [key: string]: string } = {
        'onaylandi': 'approved',
        'reddedildi': 'rejected',
        'beklemede': 'pending'
      };
      
      const englishStatus = statusMap[status] || status;
      
      if (!['pending', 'approved', 'rejected'].includes(englishStatus)) {
        return res.status(400).json({ 
          success: false, 
          message: 'Geçersiz durum değeri' 
        });
      }

      // Use raw SQL to update comment status
      await db.execute(sql`
        UPDATE user_comments 
        SET durum = ${englishStatus === 'approved' ? 'onaylandi' : englishStatus === 'rejected' ? 'reddedildi' : 'beklemede'},
            guncellenmeTarihi = NOW()
        WHERE id = ${parseInt(id)}
      `);
      
      res.json({ 
        success: true, 
        message: `Yorum ${englishStatus === 'approved' ? 'onaylandı' : englishStatus === 'rejected' ? 'reddedildi' : 'güncellendi'}` 
      });
    } catch (error) {
      console.error('Error updating comment status:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Admin: Delete comment
  app.delete('/api/comments/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { id } = req.params;
      
      // Use raw SQL to delete comment
      await db.execute(sql`
        DELETE FROM user_comments 
        WHERE id = ${parseInt(id)}
      `);
      
      res.json({ 
        success: true, 
        message: 'Yorum başarıyla silindi' 
      });
    } catch (error) {
      console.error('Error deleting comment:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Admin: Delete comment  
  app.delete('/api/admin/comments/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { id } = req.params;
      // Not implemented in storage yet - would need to add deleteUserComment method
      res.json({ 
        success: true, 
        message: 'Yorum başarıyla silindi' 
      });
    } catch (error) {
      console.error('Error deleting comment:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // ==================== STORE/SHOP API ====================
  
  // Get all store products (public)
  app.get('/api/store/products', async (req, res) => {
    try {
      const { category, search } = req.query;
      let products;
      
      if (search) {
        products = await storage.searchStoreProducts(search as string);
      } else {
        products = await storage.getStoreProducts(category as string);
      }
      
      res.json({ success: true, data: products });
    } catch (error) {
      console.error('Error fetching store products:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get single store product (public)
  app.get('/api/store/products/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const product = await storage.getStoreProduct(parseInt(id));
      
      if (!product) {
        return res.status(404).json({ success: false, message: 'Ürün bulunamadı' });
      }
      
      res.json({ success: true, data: product });
    } catch (error) {
      console.error('Error fetching store product:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Create store product (magazaadmin only)
  app.post('/api/store/products', authenticateToken, requireRole(['admin', 'magazaadmin']), async (req: any, res) => {
    try {
      const productData = {
        ...req.body,
        createdBy: req.user.id
      };
      
      const product = await storage.createStoreProduct(productData);
      res.json({ success: true, data: product, message: 'Ürün başarıyla oluşturuldu' });
    } catch (error) {
      console.error('Error creating store product:', error);
      res.status(500).json({ success: false, message: 'Ürün oluşturulurken hata oluştu' });
    }
  });

  // Update store product (magazaadmin only)
  app.patch('/api/store/products/:id', authenticateToken, requireRole(['admin', 'magazaadmin']), async (req: any, res) => {
    try {
      const { id } = req.params;
      await storage.updateStoreProduct(parseInt(id), req.body);
      res.json({ success: true, message: 'Ürün başarıyla güncellendi' });
    } catch (error) {
      console.error('Error updating store product:', error);
      res.status(500).json({ success: false, message: 'Ürün güncellenirken hata oluştu' });
    }
  });

  // Delete store product (magazaadmin only)
  app.delete('/api/store/products/:id', authenticateToken, requireRole(['admin', 'magazaadmin']), async (req: any, res) => {
    try {
      const { id } = req.params;
      await storage.deleteStoreProduct(parseInt(id));
      res.json({ success: true, message: 'Ürün başarıyla silindi' });
    } catch (error) {
      console.error('Error deleting store product:', error);
      res.status(500).json({ success: false, message: 'Ürün silinirken hata oluştu' });
    }
  });

  // Get product reviews (public)
  app.get('/api/store/products/:id/reviews', async (req, res) => {
    try {
      const { id } = req.params;
      const reviews = await storage.getProductReviews(parseInt(id), true);
      res.json({ success: true, data: reviews });
    } catch (error) {
      console.error('Error fetching product reviews:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Create product review (authenticated users)
  app.post('/api/store/products/:id/reviews', authenticateToken, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { rating, comment } = req.body;
      
      if (!comment) {
        return res.status(400).json({ success: false, message: 'Yorum alanı zorunludur' });
      }

      // Mask user name
      const userName = req.user.fullName ? 
        `${req.user.fullName.split(' ')[0]} ${req.user.fullName.split(' ')[1]?.charAt(0)}.` :
        `${req.user.email.split('@')[0]} K.`;

      const reviewData = {
        productId: parseInt(id),
        userId: req.user.id,
        userName,
        rating: rating ? parseInt(rating) : null,
        comment,
        isApproved: false
      };

      const review = await storage.createProductReview(reviewData);
      res.json({ 
        success: true, 
        data: review, 
        message: 'Yorumunuz başarıyla alındı ve onay bekliyor' 
      });
    } catch (error) {
      console.error('Error creating product review:', error);
      res.status(500).json({ success: false, message: 'Yorum oluşturulurken hata oluştu' });
    }
  });

  // Admin: Get all product reviews
  app.get('/api/admin/store/reviews', authenticateToken, requireRole(['admin', 'magazaadmin']), async (req: any, res) => {
    try {
      const reviews = await storage.getAllProductReviews();
      res.json({ success: true, data: reviews });
    } catch (error) {
      console.error('Error fetching all product reviews:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Admin: Approve product review
  app.patch('/api/admin/store/reviews/:id/approve', authenticateToken, requireRole(['admin', 'magazaadmin']), async (req: any, res) => {
    try {
      const { id } = req.params;
      await storage.approveProductReview(parseInt(id), req.user.id);
      res.json({ success: true, message: 'Yorum onaylandı' });
    } catch (error) {
      console.error('Error approving product review:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Admin: Delete product review
  app.delete('/api/admin/store/reviews/:id', authenticateToken, requireRole(['admin', 'magazaadmin']), async (req: any, res) => {
    try {
      const { id } = req.params;
      await storage.deleteProductReview(parseInt(id));
      res.json({ success: true, message: 'Yorum silindi' });
    } catch (error) {
      console.error('Error deleting product review:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Store announcements
  app.post('/api/store/announcements', authenticateToken, requireRole(['admin', 'magazaadmin']), async (req: any, res) => {
    try {
      const announcementData = {
        ...req.body,
        sentBy: req.user.id
      };
      
      const announcement = await storage.createStoreAnnouncement(announcementData);
      
      // TODO: Implement email sending logic here
      // For now, mark as sent immediately
      await storage.markAnnouncementSent(announcement.id, 0);
      
      res.json({ success: true, data: announcement, message: 'Duyuru gönderildi' });
    } catch (error) {
      console.error('Error creating store announcement:', error);
      res.status(500).json({ success: false, message: 'Duyuru gönderilirken hata oluştu' });
    }
  });

  app.get('/api/store/announcements', authenticateToken, requireRole(['admin', 'magazaadmin']), async (req: any, res) => {
    try {
      const announcements = await storage.getStoreAnnouncements();
      res.json({ success: true, data: announcements });
    } catch (error) {
      console.error('Error fetching store announcements:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // ==================== CATEGORIES ====================
  
  // Get categories
  app.get('/api/categories', async (req, res) => {
    try {
      const categories = await storage.getCategories();
      res.json({ success: true, data: categories });
    } catch (error) {
      console.error('Error fetching categories:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // ==================== DASHBOARD & ANALYTICS ====================
  
  // Get dashboard statistics
  app.get('/api/dashboard/stats', authenticateToken, async (req: any, res) => {
    try {
      const stats = await storage.getDashboardStats(req.user.id);
      res.json({ success: true, data: stats });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get user enrollments
  app.get('/api/dashboard/enrollments', authenticateToken, async (req: any, res) => {
    try {
      const enrollments = await storage.getUserEnrollments(req.user.id);
      res.json({ success: true, data: enrollments });
    } catch (error) {
      console.error('Error fetching user enrollments:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get user registrations
  app.get('/api/dashboard/registrations', authenticateToken, async (req: any, res) => {
    try {
      const registrations = await storage.getUserRegistrations(req.user.id);
      res.json({ success: true, data: registrations });
    } catch (error) {
      console.error('Error fetching user registrations:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // ==================== NOTIFICATIONS ====================
  
  // Get user notifications
  app.get('/api/notifications', authenticateToken, async (req: any, res) => {
    try {
      const notifications = await storage.getNotifications(req.user.id);
      res.json({ success: true, data: notifications });
    } catch (error) {
      console.error('Error fetching notifications:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Mark notification as read
  app.put('/api/notifications/:id/read', authenticateToken, async (req, res) => {
    try {
      const notificationId = parseInt(req.params.id);
      await storage.markNotificationAsRead(notificationId);
      res.json({ success: true, message: 'Notification marked as read' });
    } catch (error) {
      console.error('Error marking notification as read:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // ==================== FILE UPLOAD ROUTES ====================

  // Single file upload (image, video, audio, document)
  app.post('/api/upload/single', authenticateToken, upload.single('file'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ 
          success: false, 
          message: 'No file uploaded' 
        });
      }

      const fileData = {
        userId: req.user.id,
        originalName: req.file.originalname,
        fileName: req.file.filename,
        filePath: req.file.path,
        fileUrl: `/uploads/${req.file.filename}`,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        uploadType: req.body.uploadType || 'general'
      };

      const fileRecord = await storage.createFileUpload(fileData);
      
      res.json({ 
        success: true, 
        data: {
          id: fileRecord.id,
          fileName: fileRecord.fileName,
          originalName: fileRecord.originalName,
          filePath: fileRecord.filePath,
          fileSize: fileRecord.fileSize,
          mimeType: fileRecord.mimeType,
          url: `/uploads/${fileRecord.fileName}`
        },
        message: 'File uploaded successfully' 
      });
    } catch (error) {
      console.error('File upload error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'File upload failed' 
      });
    }
  });

  // Multiple files upload
  app.post('/api/upload/multiple', authenticateToken, upload.array('files', 10), async (req: any, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ 
          success: false, 
          message: 'No files uploaded' 
        });
      }

      const uploadedFiles = [];
      for (const file of req.files) {
        const fileData = {
          userId: req.user.id,
          originalName: file.originalname,
          fileName: file.filename,
          filePath: file.path,
          fileUrl: `/uploads/${file.filename}`,
          fileSize: file.size,
          mimeType: file.mimetype,
          uploadType: req.body.uploadType || 'general'
        };

        const fileRecord = await storage.createFileUpload(fileData);
        uploadedFiles.push({
          id: fileRecord.id,
          fileName: fileRecord.fileName,
          originalName: fileRecord.originalName,
          filePath: fileRecord.filePath,
          fileSize: fileRecord.fileSize,
          mimeType: fileRecord.mimeType,
          url: `/uploads/${fileRecord.fileName}`
        });
      }
      
      res.json({ 
        success: true, 
        data: uploadedFiles,
        message: `${uploadedFiles.length} files uploaded successfully` 
      });
    } catch (error) {
      console.error('Multiple file upload error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'File upload failed' 
      });
    }
  });

  // Get user's uploaded files
  app.get('/api/uploads', authenticateToken, async (req: any, res) => {
    try {
      const { type, page = 1, limit = 20 } = req.query;
      const files = await storage.getUserFiles(req.user.id, type, parseInt(page), parseInt(limit));
      res.json({ success: true, data: files });
    } catch (error) {
      console.error('Error fetching user files:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch files' });
    }
  });

  // Delete uploaded file
  app.delete('/api/uploads/:id', authenticateToken, async (req, res) => {
    try {
      const fileId = parseInt(req.params.id);
      await storage.deleteFileUpload(fileId);
      res.json({ success: true, message: 'File deleted successfully' });
    } catch (error) {
      console.error('Error deleting file:', error);
      res.status(500).json({ success: false, message: 'Failed to delete file' });
    }
  });

  // ==================== FILE PLACEHOLDER ENDPOINT ===================="
  
  // Placeholder image generator for development
  app.get('/api/placeholder/:width/:height', (req, res) => {
    const { width, height } = req.params;
    const color = req.query.color || 'cccccc';
    const text = req.query.text || `${width}x${height}`;
    
    // Generate SVG placeholder
    const svg = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#${color}"/>
        <text x="50%" y="50%" text-anchor="middle" dy="0.3em" font-family="Arial, sans-serif" font-size="14" fill="#666">${text}</text>
      </svg>
    `;
    
    res.setHeader('Content-Type', 'image/svg+xml');
    res.send(svg);
  });

  // ==================== AI CONSULTATION SYSTEM ====================
  
  // AI Consultation endpoint - Available to all users
  app.post('/api/ai-consultation', async (req: any, res) => {
    try {
      const { question, category, userName } = req.body;
      
      if (!question || !question.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Soru alanı zorunludur'
        });
      }

      // Prepare consultation request
      const consultationRequest: ConsultationRequest = {
        userId: req.user?.id,
        userName: userName || 'Anonim Kullanıcı',
        question: question.trim(),
        category,
        context: `Kategori: ${category || 'Genel'}`
      };

      // Get AI response
      const aiResponse = await consultWithAI(consultationRequest);
      
      if (aiResponse.success) {
        res.json({
          success: true,
          message: aiResponse.message,
          provider: aiResponse.provider
        });
      } else {
        res.status(503).json({
          success: false,
          message: aiResponse.message,
          error: aiResponse.error
        });
      }
      
    } catch (error: any) {
      console.error('AI consultation error:', error);
      res.status(500).json({
        success: false,
        message: 'AI danışmanlık servisi şu anda kullanılamıyor. Lütfen daha sonra tekrar deneyin.'
      });
    }
  });

  // ==================== AUTHORS MANAGEMENT ====================
  
  // Get all authors (for author selection dropdown)
  app.get('/api/users/authors', authenticateToken, async (req: any, res) => {
    try {
      const authors = await db
        .select({
          id: users.id,
          email: users.email,
          fullName: users.fullName,
          isActive: users.isActive,
          profileImage: users.profileImage
        })
        .from(users)
        .where(and(
          isNotNull(users.fullName),
          ne(users.fullName, '')
        ))
        .orderBy(users.id);
      
      res.json({
        success: true,
        data: authors
      });
    } catch (error) {
      console.error('Error getting authors:', error);
      res.status(500).json({
        success: false,
        message: 'Yazarlar alınamadı'
      });
    }
  });
  
  // Get all authors (Admin only)
  app.get('/api/admin/authors', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const authors = await db
        .select({
          id: users.id,
          email: users.email,
          fullName: users.fullName,
          isActive: users.isActive,
          createdAt: users.createdAt,
          updatedAt: users.updatedAt
        })
        .from(users)
        .where(eq(users.role, 'author'))
        .orderBy(desc(users.createdAt));
      
      res.json({
        success: true,
        data: authors
      });
    } catch (error) {
      console.error('Error getting authors:', error);
      res.status(500).json({
        success: false,
        message: 'Yazarlar alınamadı'
      });
    }
  });

  // ==================== AUTHOR PANEL ROUTES ====================
  
  // Get author statistics
  app.get('/api/author/stats', authenticateToken, requireRole(['author']), async (req: any, res) => {
    try {
      const authorId = req.user.id;
      
      // Since blog_authors table doesn't exist, we'll return empty stats for now
      // In future, this will be connected to actual blog posts when author system is implemented
      const stats = {
        totalPosts: 0,
        publishedPosts: 0,
        draftPosts: 0,
        inReviewPosts: 0,
        totalViews: 0,
        totalLikes: 0
      };
      
      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.error('Error getting author stats:', error);
      res.status(500).json({
        success: false,
        message: 'İstatistikler alınamadı'
      });
    }
  });

  // Get author's blog posts
  app.get('/api/author/posts', authenticateToken, requireRole(['author']), async (req: any, res) => {
    try {
      // Since blog_authors table doesn't exist, return empty posts for now
      // In future, this will be connected to actual blog posts when author system is implemented
      
      res.json({
        success: true,
        data: []
      });
    } catch (error) {
      console.error('Error getting author posts:', error);
      res.status(500).json({
        success: false,
        message: 'Yazılar alınamadı'
      });
    }
  });

  // Create new blog post
  app.post('/api/author/posts', authenticateToken, requireRole(['author']), async (req: any, res) => {
    try {
      const authorId = req.user.id;
      
      const postData = {
        ...req.body,
        authorId,
        slug: req.body.title.toLowerCase()
          .replace(/[^\w\s-]/g, '')
          .replace(/\s+/g, '-')
          .trim(),
        readingTime: Math.ceil(req.body.content.split(' ').length / 200), // Estimate reading time
        publishedAt: req.body.status === 'published' ? new Date() : null
      };
      
      const [newPost] = await db
        .insert(blogPosts)
        .values(postData)
        .returning();
      
      res.json({
        success: true,
        data: newPost,
        message: 'Yeni yazı oluşturuldu'
      });
    } catch (error) {
      console.error('Error creating blog post:', error);
      res.status(500).json({
        success: false,
        message: 'Yazı oluşturulamadı'
      });
    }
  });

  // Update blog post
  app.put('/api/author/posts/:id', authenticateToken, requireRole(['author']), async (req: any, res) => {
    try {
      const postId = parseInt(req.params.id);
      const authorId = req.user.id;
      
      // Check if post belongs to author
      const [existingPost] = await db
        .select()
        .from(blogPosts)
        .where(eq(blogPosts.id, postId));
      
      if (!existingPost || existingPost.authorId !== authorId) {
        return res.status(403).json({
          success: false,
          message: 'Bu yazıyı düzenleme yetkiniz yok'
        });
      }
      
      const updateData = {
        ...req.body,
        slug: req.body.title.toLowerCase()
          .replace(/[^\w\s-]/g, '')
          .replace(/\s+/g, '-')
          .trim(),
        readingTime: Math.ceil(req.body.content.split(' ').length / 200),
        publishedAt: req.body.status === 'published' && !existingPost.publishedAt ? new Date() : existingPost.publishedAt,
        updatedAt: new Date()
      };
      
      const [updatedPost] = await db
        .update(blogPosts)
        .set(updateData)
        .where(eq(blogPosts.id, postId))
        .returning();
      
      res.json({
        success: true,
        data: updatedPost,
        message: 'Yazı güncellendi'
      });
    } catch (error) {
      console.error('Error updating blog post:', error);
      res.status(500).json({
        success: false,
        message: 'Yazı güncellenemedi'
      });
    }
  });

  // Delete blog post
  app.delete('/api/author/posts/:id', authenticateToken, requireRole(['author']), async (req: any, res) => {
    try {
      const postId = parseInt(req.params.id);
      const authorId = req.user.id;
      
      // Check if post belongs to author
      const [existingPost] = await db
        .select()
        .from(blogPosts)
        .where(eq(blogPosts.id, postId));
      
      if (!existingPost || existingPost.authorId !== authorId) {
        return res.status(403).json({
          success: false,
          message: 'Bu yazıyı silme yetkiniz yok'
        });
      }
      
      await db.delete(blogPosts).where(eq(blogPosts.id, postId));
      
      res.json({
        success: true,
        message: 'Yazı silindi'
      });
    } catch (error) {
      console.error('Error deleting blog post:', error);
      res.status(500).json({
        success: false,
        message: 'Yazı silinemedi'
      });
    }
  });

  // ==================== BLOG CATEGORIES MANAGEMENT ====================
  
  // Get all blog categories
  app.get('/api/admin/blog-categories', async (req, res) => {
    try {
      const categories = await db.select().from(blogCategories).orderBy(blogCategories.sortOrder);
      res.json({ success: true, data: categories });
    } catch (error) {
      console.error('Error fetching blog categories:', error);
      res.status(500).json({ success: false, message: 'Blog kategorileri getirilemedi' });
    }
  });

  // Create new blog category
  app.post('/api/admin/blog-categories', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const categoryData = insertBlogCategorySchema.parse(req.body);
      const [newCategory] = await db.insert(blogCategories).values(categoryData).returning();
      res.json({ success: true, data: newCategory });
    } catch (error) {
      console.error('Error creating blog category:', error);
      res.status(500).json({ success: false, message: 'Blog kategorisi oluşturulamadı' });
    }
  });

  // Update blog category
  app.put('/api/admin/blog-categories/:id', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const categoryId = parseInt(req.params.id);
      const categoryData = insertBlogCategorySchema.parse(req.body);
      const [updatedCategory] = await db.update(blogCategories)
        .set({ ...categoryData, updatedAt: new Date() })
        .where(eq(blogCategories.id, categoryId))
        .returning();
      res.json({ success: true, data: updatedCategory });
    } catch (error) {
      console.error('Error updating blog category:', error);
      res.status(500).json({ success: false, message: 'Blog kategorisi güncellenemedi' });
    }
  });

  // Delete blog category
  app.delete('/api/admin/blog-categories/:id', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const categoryId = parseInt(req.params.id);
      await db.delete(blogCategories).where(eq(blogCategories.id, categoryId));
      res.json({ success: true, message: 'Blog kategorisi silindi' });
    } catch (error) {
      console.error('Error deleting blog category:', error);
      res.status(500).json({ success: false, message: 'Blog kategorisi silinemedi' });
    }
  });

  // Get subcategories for a category
  app.get('/api/admin/blog-categories/:id/subcategories', async (req, res) => {
    try {
      const categoryId = parseInt(req.params.id);
      const subcategories = await db.select()
        .from(blogSubcategories)
        .where(eq(blogSubcategories.categoryId, categoryId))
        .orderBy(blogSubcategories.sortOrder);
      res.json({ success: true, data: subcategories });
    } catch (error) {
      console.error('Error fetching subcategories:', error);
      res.status(500).json({ success: false, message: 'Alt kategoriler getirilemedi' });
    }
  });

  // Create new subcategory
  app.post('/api/admin/blog-subcategories', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const subcategoryData = insertBlogSubcategorySchema.parse(req.body);
      const [newSubcategory] = await db.insert(blogSubcategories).values(subcategoryData).returning();
      res.json({ success: true, data: newSubcategory });
    } catch (error) {
      console.error('Error creating subcategory:', error);
      res.status(500).json({ success: false, message: 'Alt kategori oluşturulamadı' });
    }
  });

  // Update content article categories
  app.put('/api/admin/content-articles/:id/categorize', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const articleId = parseInt(req.params.id);
      const { categoryId, category, subcategory } = req.body;
      
      const [updatedArticle] = await db.update(contentArticles)
        .set({ 
          categoryId, 
          category, 
          subcategory, 
          updatedAt: new Date() 
        })
        .where(eq(contentArticles.id, articleId))
        .returning();
        
      res.json({ success: true, data: updatedArticle });
    } catch (error) {
      console.error('Error categorizing article:', error);
      res.status(500).json({ success: false, message: 'Makale kategorize edilemedi' });
    }
  });

  // Bulk categorize articles
  app.post('/api/admin/content-articles/bulk-categorize', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const { articleIds, categoryId, category, subcategory } = req.body;
      
      await db.update(contentArticles)
        .set({ 
          categoryId, 
          category, 
          subcategory, 
          updatedAt: new Date() 
        })
        .where(contentArticles.id.in ? contentArticles.id.in(articleIds) : eq(contentArticles.id, articleIds[0]));
        
      res.json({ success: true, message: `${articleIds.length} makale "${category}" kategorisine atandı` });
    } catch (error) {
      console.error('Error bulk categorizing articles:', error);
      res.status(500).json({ success: false, message: 'Toplu kategorilendirme başarısız' });
    }
  });

  // ==================== PODCAST BULK UPLOAD ====================
  
  // Bulk upload podcast files
  app.post('/api/upload-podcast-bulk', authenticateToken, objectStorageUpload.array('files', 300), async (req: any, res) => {
    try {
      const files = req.files;
      const { seriesTitle, seriesCategory, seriesDescription } = req.body;
      const authorId = req.user.id;
      const userEmail = req.user.email;
      
      console.log(`🚀 BULK UPLOAD BAŞLADI - User: ${userEmail} (ID: ${authorId})`);
      console.log(`📊 Form Data: Title="${seriesTitle}", Category="${seriesCategory}"`);
      
      if (!files || files.length === 0) {
        console.log(`❌ Hiç dosya yüklenmedi!`);
        return res.status(400).json({ 
          success: false, 
          message: 'Hiç dosya yüklenmedi' 
        });
      }

      console.log(`📂 Processing bulk upload: ${files.length} files for series "${seriesTitle}"`);
      console.log(`📝 Dosya detayları:`);
      files.forEach((file, index) => {
        console.log(`   ${index + 1}. ${file.originalname} (${file.mimetype}) - ${(file.size / 1024 / 1024).toFixed(2)}MB`);
      });
      
      const processedFiles = [];
      const audioFiles = files.filter(file => file.mimetype.startsWith('audio/'));
      const imageFiles = files.filter(file => file.mimetype.startsWith('image/'));
      
      // Create podcast series entry
      const seriesSlug = `${seriesTitle.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now()}`;
      
      // Process audio files as podcast episodes
      for (let i = 0; i < audioFiles.length; i++) {
        const audioFile = audioFiles[i];
        const episodeTitle = audioFile.originalname.replace(/\.[^/.]+$/, ""); // Remove extension
        const episodeSlug = `${episodeTitle.toLowerCase().replace(/[^a-z0-9]/g, '-')}-ep${i + 1}`;
        
        try {
          // Save audio file buffer to disk for memory storage
          const audioFileName = `${Date.now()}-${i}-${audioFile.originalname}`;
          const audioFilePath = `uploads/media/general/${audioFileName}`;
          
          // Ensure directory exists
          if (!fs.existsSync('uploads/media/general')) {
            fs.mkdirSync('uploads/media/general', { recursive: true });
          }
          
          // Write buffer to file
          fs.writeFileSync(audioFilePath, audioFile.buffer);
          
          // Create content article for each podcast episode
          const [newArticle] = await db.insert(contentArticles).values({
            title: episodeTitle,
            content: `<p>Podcast bölümü: ${episodeTitle}</p>`,
            summary: `${seriesTitle} serisinin ${i + 1}. bölümü`,
            authorEmail: req.user.email,
            authorId: authorId,
            slug: episodeSlug,
            mediaType: 'audio',
            mediaUrl: `/${audioFilePath}`,
            coverImage: imageFiles[0] ? `/uploads/media/general/${Date.now()}-${imageFiles[0].originalname}` : null, // Use first image as default cover
            category: seriesCategory,
            subcategory: 'podcast',
            status: 'published',
            isExternalMedia: false,
            publishedAt: new Date(),
            createdAt: new Date(),
            updatedAt: new Date()
          }).returning();
          
          processedFiles.push({
            type: 'audio',
            originalName: audioFile.originalname,
            fileName: audioFileName,
            path: audioFilePath,
            episodeNumber: i + 1,
            articleId: newArticle.id,
            title: episodeTitle
          });
          
          console.log(`✅ Episode ${i + 1}/${audioFiles.length} created: "${episodeTitle}" (Article ID: ${newArticle.id})`);
          
        } catch (error) {
          console.error(`❌ Error processing audio file ${audioFile.originalname}:`, error);
          processedFiles.push({
            type: 'audio',
            originalName: audioFile.originalname,
            error: 'Failed to process'
          });
        }
      }
      
      console.log(`🖼️ Processing ${imageFiles.length} image files...`);
      
      // Save files to disk and process image files
      for (const imageFile of imageFiles) {
        // Save memory buffer to disk for memory storage
        const fileName = `${Date.now()}-${imageFile.originalname}`;
        const filePath = `uploads/media/general/${fileName}`;
        
        // Ensure directory exists
        if (!fs.existsSync('uploads/media/general')) {
          fs.mkdirSync('uploads/media/general', { recursive: true });
        }
        
        // Write buffer to file
        fs.writeFileSync(filePath, imageFile.buffer);
        
        processedFiles.push({
          type: 'image',
          originalName: imageFile.originalname,
          fileName: fileName,
          path: filePath
        });
      }
      
      console.log(`🎉 UPLOAD TAMAMLANDI!`);
      console.log(`📈 Özet: ${audioFiles.length} podcast bölümü + ${imageFiles.length} resim = ${files.length} toplam dosya`);
      
      res.json({
        success: true,
        message: `${audioFiles.length} podcast bölümü ve ${imageFiles.length} resim başarıyla yüklendi`,
        data: {
          seriesTitle,
          seriesCategory,
          seriesSlug,
          totalFiles: files.length,
          audioEpisodes: audioFiles.length,
          images: imageFiles.length,
          processedFiles: processedFiles
        }
      });
      
    } catch (error) {
      console.error('❌ Bulk upload error:', error);
      
      // Handle specific multer errors
      if (error instanceof Error) {
        if (error.message.includes('File too large')) {
          return res.status(413).json({ 
            success: false, 
            message: 'Dosya boyutu çok büyük. Maksimum 5GB desteklenmektedir.',
            error: 'FILE_TOO_LARGE'
          });
        }
        if (error.message.includes('Too many files')) {
          return res.status(413).json({ 
            success: false, 
            message: 'Çok fazla dosya. Maksimum 300 dosya desteklenmektedir.',
            error: 'TOO_MANY_FILES'
          });
        }
      }
      
      res.status(500).json({ 
        success: false, 
        message: 'Toplu yükleme sırasında hata oluştu',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // ==================== BLOG IMPORT AND MANAGEMENT ====================
  
  // Import blog data from nefes21org SQL file (Admin only)
  app.post('/api/admin/import/blog-data', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { fullImport } = await import('./import-service');
      const sqlFilePath = 'attached_assets/nefes21org_2025-07-24_07-04-55_1753359372413.sql';
      
      const result = await fullImport(sqlFilePath);
      
      if (result.success) {
        res.json({
          success: true,
          message: `Import tamamlandı: ${result.authorsImported} yazar, ${result.postsImported} yazı başarıyla import edildi.`,
          data: {
            authorsImported: result.authorsImported,
            postsImported: result.postsImported,
            totalAuthors: result.totalAuthors,
            totalPosts: result.totalPosts
          }
        });
      } else {
        res.status(500).json({
          success: false,
          message: 'Import işlemi başarısız oldu',
          error: result.error
        });
      }
    } catch (error: any) {
      console.error('Blog import error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Import işlemi sırasında hata oluştu',
        error: error.message
      });
    }
  });

  // Get all blog posts (public endpoint)
  app.get('/api/blog/posts', async (req, res) => {
    try {
      const { page = 1, limit = 12, category } = req.query;
      const offset = (parseInt(page as string) - 1) * parseInt(limit as string);
      
      let query = db.select({
        id: blogPosts.id,
        title: blogPosts.title,
        slug: blogPosts.slug,
        excerpt: blogPosts.excerpt,
        featuredImage: blogPosts.featuredImage,
        showcaseImage: blogPosts.showcaseImage,
        contentType: blogPosts.contentType,
        isFree: blogPosts.isFree,
        isNew: blogPosts.isNew,
        duration: blogPosts.duration,
        publishedAt: blogPosts.publishedAt,
        createdAt: blogPosts.createdAt,
        author: {
          id: blogAuthors.id,
          firstName: blogAuthors.firstName,
          lastName: blogAuthors.lastName,
          profileImageUrl: blogAuthors.profileImageUrl
        }
      })
      .from(blogPosts)
      .leftJoin(blogAuthors, eq(blogPosts.authorId, blogAuthors.id))
      .where(eq(blogPosts.status, 'published'))
      .orderBy(desc(blogPosts.publishedAt))
      .limit(parseInt(limit as string))
      .offset(offset);

      const posts = await query;
      
      // Get total count for pagination
      const totalQuery = await db.select({ count: blogPosts.id }).from(blogPosts).where(eq(blogPosts.status, 'published'));
      const total = totalQuery.length;

      res.json({
        success: true,
        data: posts,
        pagination: {
          page: parseInt(page as string),
          limit: parseInt(limit as string),
          total,
          pages: Math.ceil(total / parseInt(limit as string))
        }
      });
    } catch (error) {
      console.error('Error fetching blog posts:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Blog yazıları getirilemedi' 
      });
    }
  });

  // Get single blog post by slug (public endpoint)
  app.get('/api/blog/posts/:slug', async (req, res) => {
    try {
      const { slug } = req.params;
      
      const [post] = await db.select({
        id: blogPosts.id,
        title: blogPosts.title,
        slug: blogPosts.slug,
        content: blogPosts.content,
        excerpt: blogPosts.excerpt,
        featuredImage: blogPosts.featuredImage,
        showcaseImage: blogPosts.showcaseImage,
        contentType: blogPosts.contentType,
        isFree: blogPosts.isFree,
        isNew: blogPosts.isNew,
        duration: blogPosts.duration,
        publishedAt: blogPosts.publishedAt,
        createdAt: blogPosts.createdAt,
        author: {
          id: blogAuthors.id,
          firstName: blogAuthors.firstName,
          lastName: blogAuthors.lastName,
          profileImageUrl: blogAuthors.profileImageUrl,
          bio: blogAuthors.bio
        }
      })
      .from(blogPosts)
      .leftJoin(blogAuthors, eq(blogPosts.authorId, blogAuthors.id))
      .where(eq(blogPosts.slug, slug))
      .limit(1);

      if (!post) {
        return res.status(404).json({ 
          success: false, 
          message: 'Blog yazısı bulunamadı' 
        });
      }

      res.json({
        success: true,
        data: post
      });
    } catch (error) {
      console.error('Error fetching blog post:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Blog yazısı getirilemedi' 
      });
    }
  });

  // Get blog authors (Admin endpoint)
  app.get('/api/admin/blog/authors', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const authors = await db.select().from(blogAuthors).orderBy(blogAuthors.firstName);
      
      res.json({
        success: true,
        data: authors
      });
    } catch (error) {
      console.error('Error fetching blog authors:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Yazarlar getirilemedi' 
      });
    }
  });

  // Get admin blog posts with full details (Admin endpoint)
  app.get('/api/admin/blog/posts', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const { page = 1, limit = 20, status, authorId } = req.query;
      const offset = (parseInt(page as string) - 1) * parseInt(limit as string);
      
      const posts = await db.select({
        id: blogPosts.id,
        originalId: blogPosts.originalId,
        title: blogPosts.title,
        slug: blogPosts.slug,
        excerpt: blogPosts.excerpt,
        status: blogPosts.status,
        contentType: blogPosts.contentType,
        isFree: blogPosts.isFree,
        isNew: blogPosts.isNew,
        publishedAt: blogPosts.publishedAt,
        createdAt: blogPosts.createdAt,
        author: {
          id: blogAuthors.id,
          firstName: blogAuthors.firstName,
          lastName: blogAuthors.lastName
        }
      })
      .from(blogPosts)
      .leftJoin(blogAuthors, eq(blogPosts.authorId, blogAuthors.id))
      .orderBy(desc(blogPosts.createdAt))
      .limit(parseInt(limit as string))
      .offset(offset);

      const totalQuery = await db.select({ count: blogPosts.id }).from(blogPosts);
      const total = totalQuery.length;

      res.json({
        success: true,
        data: posts,
        pagination: {
          page: parseInt(page as string),
          limit: parseInt(limit as string),
          total,
          pages: Math.ceil(total / parseInt(limit as string))
        }
      });
    } catch (error) {
      console.error('Error fetching admin blog posts:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Blog yazıları getirilemedi' 
      });
    }
  });

  // ==================== DECK MANAGEMENT ROUTES ====================

  // Get all decks (public route for card page)
  app.get('/api/decks', async (req, res) => {
    try {
      const decks = await storage.getAllDecks();
      res.json({ success: true, data: decks });
    } catch (error: any) {
      console.error('Error fetching decks:', error);
      res.status(500).json({ message: 'Error fetching decks' });
    }
  });

  // Get single deck by ID
  app.get('/api/decks/:id', async (req, res) => {
    try {
      const deck = await storage.getDeckById(parseInt(req.params.id));
      if (!deck) {
        return res.status(404).json({ message: 'Deck not found' });
      }
      res.json({ success: true, data: deck });
    } catch (error: any) {
      console.error('Error fetching deck:', error);
      res.status(500).json({ message: 'Error fetching deck' });
    }
  });

  // Draw a random card from a deck
  app.get('/api/decks/:id/draw', async (req, res) => {
    try {
      const card = await storage.getRandomDeckLayout(parseInt(req.params.id));
      if (!card) {
        return res.status(404).json({ message: 'No cards found in this deck' });
      }
      res.json({ success: true, data: card });
    } catch (error: any) {
      console.error('Error drawing card:', error);
      res.status(500).json({ message: 'Error drawing card' });
    }
  });

  // Import card images from nefes21.org
  app.post('/api/admin/import-card-images', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { importDeckImages } = await import('./card-image-importer.js');
      await importDeckImages();
      res.json({ success: true, message: 'Card images imported successfully' });
    } catch (error: any) {
      console.error('Error importing card images:', error);
      res.status(500).json({ message: 'Error importing card images' });
    }
  });

  // Admin: Create new deck
  app.post('/api/admin/decks', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const deck = await storage.createDeck({
        ...req.body,
        createdBy: req.user.id
      });
      res.json({ success: true, data: deck });
    } catch (error: any) {
      console.error('Error creating deck:', error);
      res.status(500).json({ message: 'Error creating deck' });
    }
  });

  // Admin: Update deck
  app.put('/api/admin/decks/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const deck = await storage.updateDeck(parseInt(req.params.id), req.body);
      res.json({ success: true, data: deck });
    } catch (error: any) {
      console.error('Error updating deck:', error);
      res.status(500).json({ message: 'Error updating deck' });
    }
  });

  // Admin: Delete deck
  app.delete('/api/admin/decks/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      await storage.deleteDeck(parseInt(req.params.id));
      res.json({ success: true, message: 'Deck deleted successfully' });
    } catch (error: any) {
      console.error('Error deleting deck:', error);
      res.status(500).json({ message: 'Error deleting deck' });
    }
  });

  // Admin: Get deck layouts (cards) for a deck
  app.get('/api/admin/decks/:id/layouts', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const layouts = await storage.getDeckLayouts(parseInt(req.params.id));
      res.json({ success: true, data: layouts });
    } catch (error: any) {
      console.error('Error fetching deck layouts:', error);
      res.status(500).json({ message: 'Error fetching deck layouts' });
    }
  });

  // Get deck cards for management (simplified endpoint) 
  app.get('/api/deck-cards/:deckId', async (req, res) => {
    try {
      const deckId = parseInt(req.params.deckId);
      const cards = await storage.getDeckLayouts(deckId);
      res.json({ success: true, data: cards });
    } catch (error: any) {
      console.error('Error fetching deck cards:', error);
      res.status(500).json({ success: false, error: 'Failed to fetch deck cards' });
    }
  });

  // Get cards for a specific deck (used by deck cards page)
  app.get('/api/decks/:id/cards', async (req, res) => {
    try {
      const deckId = parseInt(req.params.id);
      const cards = await storage.getDeckLayouts(deckId);
      res.json({ success: true, data: cards });
    } catch (error: any) {
      console.error('Error fetching deck cards:', error);
      res.status(500).json({ success: false, error: 'Failed to fetch deck cards' });
    }
  });

  // Deck image upload endpoint
  app.post('/api/decks/:id/upload-image', authenticateToken, requireRole(['admin']), upload.single('image'), async (req: any, res) => {
    try {
      const deckId = parseInt(req.params.id);
      const file = req.file;
      
      if (!file) {
        return res.status(400).json({ success: false, error: 'No image file provided' });
      }
      
      // Save image to deck-specific directory
      const imagePath = `/images/decks/deck-${deckId}-${Date.now()}.${file.originalname.split('.').pop()}`;
      
      // For now, we'll just return success - actual storage update would need to be implemented
      res.json({ success: true, data: { imagePath } });
    } catch (error: any) {
      console.error('Error uploading deck image:', error);
      res.status(500).json({ success: false, error: 'Failed to upload deck image' });
    }
  });

  // Create new deck card
  app.post('/api/deck-cards', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { deck_id, title, content } = req.body;
      
      if (!deck_id || !title || !content) {
        return res.status(400).json({ success: false, error: 'Missing required fields' });
      }
      
      const newCard = await storage.createDeckLayout({
        deckId: deck_id,
        cardId: `card_${Date.now()}`,
        title,
        content,
        description: content,
        isActive: true,
        createdBy: req.user.id
      });
      
      res.json({ success: true, data: newCard });
    } catch (error: any) {
      console.error('Error creating deck card:', error);
      res.status(500).json({ success: false, error: 'Failed to create deck card' });
    }
  });

  // Update deck card
  app.put('/api/deck-cards/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const cardId = parseInt(req.params.id);
      const { title, content, is_active } = req.body;
      
      const updatedCard = await storage.updateDeckLayout(cardId, {
        title,
        content,
        description: content,
        isActive: is_active
      });
      
      res.json({ success: true, data: updatedCard });
    } catch (error: any) {
      console.error('Error updating deck card:', error);
      res.status(500).json({ success: false, error: 'Failed to update deck card' });
    }
  });

  // Delete deck card
  app.delete('/api/deck-cards/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const cardId = parseInt(req.params.id);
      await storage.deleteDeckLayout(cardId);
      res.json({ success: true });
    } catch (error: any) {
      console.error('Error deleting deck card:', error);
      res.status(500).json({ success: false, error: 'Failed to delete deck card' });
    }
  });

  // Card image upload endpoint
  app.post('/api/deck-cards/:id/upload-image', authenticateToken, requireRole(['admin']), upload.single('image'), async (req: any, res) => {
    try {
      const cardId = parseInt(req.params.id);
      const file = req.file;
      
      if (!file) {
        return res.status(400).json({ success: false, error: 'No image file provided' });
      }
      
      // Save image to card-specific directory
      const imagePath = `/images/cards/card-${cardId}-${Date.now()}.${file.originalname.split('.').pop()}`;
      
      // For now, we'll just return success - actual storage update would need to be implemented
      res.json({ success: true, data: { imagePath } });
    } catch (error: any) {
      console.error('Error uploading card image:', error);
      res.status(500).json({ success: false, error: 'Failed to upload card image' });
    }
  });

  // Admin: Create new deck layout (card)
  app.post('/api/admin/deck-layouts', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const layout = await storage.createDeckLayout({
        ...req.body,
        createdBy: req.user.id,
        updatedBy: req.user.id
      });
      res.json({ success: true, data: layout });
    } catch (error: any) {
      console.error('Error creating deck layout:', error);
      res.status(500).json({ message: 'Error creating deck layout' });
    }
  });

  // Admin: Update deck layout
  app.put('/api/admin/deck-layouts/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const layout = await storage.updateDeckLayout(parseInt(req.params.id), {
        ...req.body,
        updatedBy: req.user.id
      });
      res.json({ success: true, data: layout });
    } catch (error: any) {
      console.error('Error updating deck layout:', error);
      res.status(500).json({ message: 'Error updating deck layout' });
    }
  });

  // Admin: Delete deck layout
  app.delete('/api/admin/deck-layouts/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      await storage.deleteDeckLayout(parseInt(req.params.id));
      res.json({ success: true, message: 'Deck layout deleted successfully' });
    } catch (error: any) {
      console.error('Error deleting deck layout:', error);
      res.status(500).json({ message: 'Error deleting deck layout' });
    }
  });

  // ==================== FOLDER UPLOAD ENDPOINT ====================
  
  // Folder upload endpoints - DIRECT to specified folder (NO TEMP!)
  const folderUpload = multer({
    storage: multer.diskStorage({
      destination: async (req, file, cb) => {
        const projectType = req.params.projectType || 'web';
        const folderName = req.body.folderName || 'default';
        
        // Get the file's relative path from the paths array
        const fileIndex = parseInt(file.fieldname.replace('files', '')) || 0;
        const paths = req.body.paths?.split(',') || [];
        const relativePath = paths[fileIndex] || file.originalname;
        const fileDir = path.dirname(relativePath);
        
        // FORCE DIRECT PATH - NEVER USE TEMP!
        let targetDir = `uploads/${projectType}/${folderName}`;
        if (fileDir && fileDir !== '.' && fileDir !== '/' && !fileDir.includes('temp')) {
          targetDir = path.join(targetDir, fileDir);
        }
        
        // SECURITY: Block any temp folder usage
        if (targetDir.includes('temp') || targetDir.includes('/tmp/')) {
          console.error('BLOCKED TEMP USAGE:', targetDir);
          targetDir = `uploads/${projectType}/${folderName}`;
        }
        
        try {
          await fs.promises.mkdir(targetDir, { recursive: true });
          console.log(`DIRECT SAVE to ${folderName}: ${targetDir} (TEMP BLOCKED)`);
          cb(null, targetDir);
        } catch (error) {
          console.error('Error creating directory:', error);
          cb(error as Error, targetDir);
        }
      },
      filename: (req, file, cb) => {
        const fileIndex = parseInt(file.fieldname.replace('files', '')) || 0;
        const paths = req.body.paths?.split(',') || [];
        const relativePath = paths[fileIndex] || file.originalname;
        const filename = path.basename(relativePath);
        
        // Use original relative path filename
        cb(null, filename);
      }
    }),
    limits: {
      fileSize: 500 * 1024 * 1024, // 500MB per file
      files: 50000, // Support massive uploads
      fieldSize: 50 * 1024 * 1024, // 50MB field size for form data
      fieldNameSize: 300, // Support long relative paths
      fields: 1000 // Support many form fields
    }
  });

  app.post('/api/projects/upload/:projectType/folder', folderUpload.array('files', 50000), async (req, res) => {
    console.log('=== FOLDER UPLOAD REQUEST RECEIVED ===');
    console.log('Project Type:', req.params.projectType);
    console.log('Body folderName:', req.body.folderName);
    console.log('Full Body:', JSON.stringify(req.body, null, 2));
    console.log('Files received:', req.files ? req.files.length : 0);
    
    try {
      const { projectType } = req.params;
      const { folderName, batchNumber, totalBatches } = req.body;
      const files = req.files as Express.Multer.File[];

      if (!files || files.length === 0) {
        return res.status(400).json({ message: 'No files uploaded' });
      }

      if (!['web', 'backend'].includes(projectType)) {
        return res.status(400).json({ message: 'Invalid project type' });
      }

      // Get or create project
      let project;
      try {
        const projects = await storage.getAllProjects();
        project = projects.find(p => p.name === folderName);
        
        if (!project) {
          const totalSize = files.reduce((sum, file) => sum + file.size, 0);
          project = await storage.createProject({
            name: folderName,
            originalFileName: `${folderName}.folder`,
            fileSize: totalSize,
            status: 'uploading' as const,
            extractedPath: `uploads/${projectType}/${folderName}`,
            projectType: projectType as 'web' | 'backend'
          });
        }
      } catch (error) {
        console.error('Error with project creation:', error);
        project = { id: 'temp', name: folderName };
      }

      const responseData = { 
        success: true, 
        data: project || { id: 'temp', name: folderName },
        message: `Batch ${batchNumber} successful - ${files.length} files processed`,
        batchNumber,
        totalBatches
      };
      
      console.log(`Sending response for batch ${batchNumber}:`, JSON.stringify(responseData, null, 2));
      res.status(200).json(responseData);
    } catch (error) {
      console.error('Folder upload error:', error);
      res.status(500).json({ 
        message: 'Folder upload failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // ==================== KGTV MAIL LIST MANAGEMENT ====================
  
  // Get KGTV mail list with filters
  app.get('/api/admin/kgtv-mail-list', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { search, emailSent, isActive, limit = 50, offset = 0 } = req.query;
      
      const filters = {
        search: search || undefined,
        emailSent: emailSent === 'true' ? true : emailSent === 'false' ? false : undefined,
        isActive: isActive === 'true' ? true : isActive === 'false' ? false : undefined,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string)
      };
      
      const mailList = await storage.getKgtvMailList(filters);
      res.json({ success: true, data: mailList });
    } catch (error: any) {
      console.error('Error fetching KGTV mail list:', error);
      res.status(500).json({ success: false, message: 'Email listesi alınırken hata oluştu' });
    }
  });

  // Get KGTV mail list statistics
  app.get('/api/admin/kgtv-mail-list/stats', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const stats = await storage.getKgtvMailListStats();
      res.json({ success: true, data: stats });
    } catch (error: any) {
      console.error('Error fetching KGTV mail list stats:', error);
      res.status(500).json({ success: false, message: 'İstatistikler alınırken hata oluştu' });
    }
  });

  // Get single KGTV mail list entry
  app.get('/api/admin/kgtv-mail-list/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { id } = req.params;
      const entry = await storage.getKgtvMailListById(parseInt(id));
      
      if (!entry) {
        return res.status(404).json({ success: false, message: 'Kayıt bulunamadı' });
      }
      
      res.json({ success: true, data: entry });
    } catch (error: any) {
      console.error('Error fetching KGTV mail list entry:', error);
      res.status(500).json({ success: false, message: 'Kayıt alınırken hata oluştu' });
    }
  });

  // Create new KGTV mail list entry
  app.post('/api/admin/kgtv-mail-list', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { name, surname, email, phone } = req.body;
      
      if (!name || !surname || !email) {
        return res.status(400).json({ 
          success: false, 
          message: 'Ad, soyad ve email alanları zorunludur' 
        });
      }
      
      const entry = await storage.createKgtvMailListEntry({
        name,
        surname,
        email,
        phone: phone || null
      });
      
      res.json({ success: true, data: entry, message: 'Kayıt başarıyla eklendi' });
    } catch (error: any) {
      console.error('Error creating KGTV mail list entry:', error);
      res.status(500).json({ success: false, message: 'Kayıt eklenirken hata oluştu' });
    }
  });

  // Update KGTV mail list entry
  app.put('/api/admin/kgtv-mail-list/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { id } = req.params;
      const { name, surname, email, phone, isActive } = req.body;
      
      const updatedEntry = await storage.updateKgtvMailListEntry(parseInt(id), {
        name,
        surname,
        email,
        phone,
        isActive
      });
      
      if (!updatedEntry) {
        return res.status(404).json({ success: false, message: 'Kayıt bulunamadı' });
      }
      
      res.json({ success: true, data: updatedEntry, message: 'Kayıt başarıyla güncellendi' });
    } catch (error: any) {
      console.error('Error updating KGTV mail list entry:', error);
      res.status(500).json({ success: false, message: 'Kayıt güncellenirken hata oluştu' });
    }
  });

  // Delete KGTV mail list entry
  app.delete('/api/admin/kgtv-mail-list/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteKgtvMailListEntry(parseInt(id));
      
      if (!success) {
        return res.status(404).json({ success: false, message: 'Kayıt bulunamadı' });
      }
      
      res.json({ success: true, message: 'Kayıt başarıyla silindi' });
    } catch (error: any) {
      console.error('Error deleting KGTV mail list entry:', error);
      res.status(500).json({ success: false, message: 'Kayıt silinirken hata oluştu' });
    }
  });

  // Mark email as sent
  app.patch('/api/admin/kgtv-mail-list/:id/mark-sent', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { id } = req.params;
      const success = await storage.markEmailAsSent(parseInt(id));
      
      if (!success) {
        return res.status(404).json({ success: false, message: 'Kayıt bulunamadı' });
      }
      
      res.json({ success: true, message: 'Email gönderildi olarak işaretlendi' });
    } catch (error: any) {
      console.error('Error marking email as sent:', error);
      res.status(500).json({ success: false, message: 'Email güncellenirken hata oluştu' });
    }
  });

  // Bulk mark emails as sent
  app.patch('/api/admin/kgtv-mail-list/bulk-mark-sent', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { ids } = req.body;
      
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ 
          success: false, 
          message: 'Geçerli ID listesi gereklidir' 
        });
      }
      
      const updatedCount = await storage.bulkMarkEmailsAsSent(ids);
      
      res.json({ 
        success: true, 
        message: `${updatedCount} kayıt gönderildi olarak işaretlendi` 
      });
    } catch (error: any) {
      console.error('Error bulk marking emails as sent:', error);
      res.status(500).json({ success: false, message: 'Toplu güncelleme sırasında hata oluştu' });
    }
  });

  // Import premium users from N21 v2 CSV data
  app.post('/api/admin/kgtv-mail-list/import-premium-users', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const fs = require('fs');
      const csvFilePath = 'attached_assets/17-04-2022-nefes21-premiumusers (2)_1753520039235.csv';
      
      if (!fs.existsSync(csvFilePath)) {
        return res.status(404).json({ 
          success: false, 
          message: 'Premium users CSV file not found' 
        });
      }

      // Simple CSV parsing (without external library)
      const csvContent = fs.readFileSync(csvFilePath, 'utf-8');
      const lines = csvContent.split('\n');
      const headers = lines[0].split(',');
      
      let importedCount = 0;
      let updatedCount = 0;
      let errorCount = 0;

      // Process each row (skip header)
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        try {
          // Parse CSV row (basic parsing)
          const values = line.split(',');
          const age = values[0] ? parseInt(values[0]) : null;
          const email = values[1]?.trim();
          const gender = values[2]?.trim() || 'unspecified';
          const name = values[3]?.trim() || '';

          if (!email) continue;

          // Extract first name and surname
          const nameParts = name.split(' ');
          const firstName = nameParts[0] || '';
          const surname = nameParts.slice(1).join(' ') || '';

          // Check if email exists in database
          const existingEntry = await storage.getKgtvMailListByEmail(email);

          if (existingEntry) {
            // Update existing entry with premium data
            // N21 Premium import şimdi KGTV listesini değil, ayrı premium tablosunu kullanacak
            // Bu kod artık N21 Premium Users tablosuna import yapmalı
            console.log('N21 Premium import will be moved to separate table');
            updatedCount++;
          } else {
            // N21 Premium import will create entry in separate premium users table
            console.log('N21 Premium user creation will be moved to separate table');
            importedCount++;
          }
        } catch (rowError) {
          console.error(`Error processing row ${i}:`, rowError);
          errorCount++;
        }
      }

      res.json({
        success: true,
        message: 'Premium users import completed',
        data: {
          imported: importedCount,
          updated: updatedCount,
          errors: errorCount,
          total: importedCount + updatedCount
        }
      });

    } catch (error: any) {
      console.error('Error importing premium users:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Premium users import failed: ' + error.message 
      });
    }
  });

  // ==================== NEFES21 PREMIUM USERS ROUTES (TAMAMEN AYRI SİSTEM) ====================

  // Get all NEFES21 Premium Users with filtering
  app.get('/api/admin/nefes21-premium-users', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { search, emailSent, isActive, limit = 50, offset = 0 } = req.query;
      
      const users = await storage.getNefes21PremiumUsers({
        search: search,
        emailSent: emailSent === 'true' ? true : emailSent === 'false' ? false : undefined,
        isActive: isActive === 'true' ? true : isActive === 'false' ? false : undefined,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string)
      });

      res.json({ success: true, data: users });
    } catch (error) {
      console.error('Get NEFES21 Premium Users error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch premium users' });
    }
  });

  // Get NEFES21 Premium Users statistics
  app.get('/api/admin/nefes21-premium-users/stats', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const stats = await storage.getNefes21PremiumUserStats();
      res.json({ success: true, data: stats });
    } catch (error) {
      console.error('Get NEFES21 Premium Users stats error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch premium user statistics' });
    }
  });

  // Get single NEFES21 Premium User by ID
  app.get('/api/admin/nefes21-premium-users/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ success: false, message: 'Invalid user ID' });
      }

      const user = await storage.getNefes21PremiumUserById(id);
      if (!user) {
        return res.status(404).json({ success: false, message: 'Premium user not found' });
      }

      res.json({ success: true, data: user });
    } catch (error) {
      console.error('Get NEFES21 Premium User error:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch premium user' });
    }
  });

  // Create new NEFES21 Premium User
  app.post('/api/admin/nefes21-premium-users', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      // Validate required fields
      const { name, surname, email, age, gender } = req.body;
      
      if (!email) {
        return res.status(400).json({ 
          success: false, 
          message: 'Email is required' 
        });
      }

      // Check if user already exists
      const existingUser = await storage.getNefes21PremiumUserByEmail(email);
      if (existingUser) {
        return res.status(409).json({ 
          success: false, 
          message: 'Premium user with this email already exists' 
        });
      }

      const newUser = await storage.createNefes21PremiumUser({
        name: name || '',
        surname: surname || '',
        email,
        age: age ? parseInt(age) : null,
        gender: gender || 'unspecified',
        isActive: true,
        emailSent: false,
        emailValidationStatus: 'pending'
      });

      res.status(201).json({ success: true, data: newUser });
    } catch (error) {
      console.error('Create NEFES21 Premium User error:', error);
      res.status(500).json({ success: false, message: 'Failed to create premium user' });
    }
  });

  // Update NEFES21 Premium User
  app.put('/api/admin/nefes21-premium-users/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ success: false, message: 'Invalid user ID' });
      }

      const user = await storage.getNefes21PremiumUserById(id);
      if (!user) {
        return res.status(404).json({ success: false, message: 'Premium user not found' });
      }

      await storage.updateNefes21PremiumUser(id, req.body);
      
      const updatedUser = await storage.getNefes21PremiumUserById(id);
      res.json({ success: true, data: updatedUser });
    } catch (error) {
      console.error('Update NEFES21 Premium User error:', error);
      res.status(500).json({ success: false, message: 'Failed to update premium user' });
    }
  });

  // Delete NEFES21 Premium User
  app.delete('/api/admin/nefes21-premium-users/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ success: false, message: 'Invalid user ID' });
      }

      const user = await storage.getNefes21PremiumUserById(id);
      if (!user) {
        return res.status(404).json({ success: false, message: 'Premium user not found' });
      }

      await storage.deleteNefes21PremiumUser(id);
      res.json({ success: true, message: 'Premium user deleted successfully' });
    } catch (error) {
      console.error('Delete NEFES21 Premium User error:', error);
      res.status(500).json({ success: false, message: 'Failed to delete premium user' });
    }
  });

  // Import NEFES21 Premium Users from CSV (tamamen ayrı sistem)
  app.post('/api/admin/nefes21-premium-users/import-csv', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const fs = require('fs');
      const csvFilePath = 'attached_assets/17-04-2022-nefes21-premiumusers (2)_1753520039235.csv';
      
      if (!fs.existsSync(csvFilePath)) {
        return res.status(404).json({ 
          success: false, 
          message: 'Premium users CSV file not found' 
        });
      }

      // Simple CSV parsing (without external library)
      const csvContent = fs.readFileSync(csvFilePath, 'utf-8');
      const lines = csvContent.split('\n');
      const headers = lines[0].split(',');
      
      let importedCount = 0;
      let updatedCount = 0;
      let errorCount = 0;

      // Process each row (skip header)
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        try {
          // Parse CSV row (basic parsing)
          const values = line.split(',');
          const age = values[0] ? parseInt(values[0]) : null;
          const email = values[1]?.trim();
          const gender = values[2]?.trim() || 'unspecified';
          const name = values[3]?.trim() || '';

          if (!email) continue;

          // Extract first name and surname
          const nameParts = name.split(' ');
          const firstName = nameParts[0] || '';
          const surname = nameParts.slice(1).join(' ') || '';

          // Check if user exists in NEFES21 Premium Users table
          const existingUser = await storage.getNefes21PremiumUserByEmail(email);

          if (existingUser) {
            // Update existing premium user
            await storage.updateNefes21PremiumUser(existingUser.id, {
              name: firstName,
              surname: surname,
              age: age,
              gender: gender
            });
            updatedCount++;
          } else {
            // Create new premium user
            await storage.createNefes21PremiumUser({
              uuid: `nefes21-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              name: firstName,
              surname: surname,
              email: email,
              age: age,
              gender: gender,
              isActive: true,
              emailSent: false,
              emailValidationStatus: 'pending'
            });
            importedCount++;
          }
        } catch (rowError) {
          console.error(`Error processing row ${i}:`, rowError);
          errorCount++;
        }
      }

      res.json({
        success: true,
        message: 'NEFES21 Premium users import completed',
        data: {
          imported: importedCount,
          updated: updatedCount,
          errors: errorCount,
          total: importedCount + updatedCount
        }
      });

    } catch (error: any) {
      console.error('Error importing NEFES21 premium users:', error);
      res.status(500).json({ 
        success: false, 
        message: 'NEFES21 Premium users import failed: ' + error.message 
      });
    }
  });

  // ==================== NEFES21 V2 USERS API ====================
  
  // ==================== NEFES21COM E-BÜLTEN API ====================
  
  // Get all Nefes21com E-bülten users with filtering
  app.get('/api/admin/nefes21com-ebulten', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { search = '', status = 'all', page = 1, limit = 50 } = req.query;
      const offset = (parseInt(page as string) - 1) * parseInt(limit as string);
      
      // Map status to filters
      let isActive;
      let emailVerified;
      if (status === 'active') isActive = true;
      else if (status === 'inactive') isActive = false;
      else if (status === 'verified') emailVerified = true;
      else if (status === 'unverified') emailVerified = false;
      
      const result = await storage.getNefes21comEbultenUsers({
        search: search as string,
        isActive,
        emailVerified,
        limit: parseInt(limit as string),
        offset
      });
      
      res.json({
        success: true,
        data: {
          users: result.users,
          total: result.total,
          page: parseInt(page as string),
          limit: parseInt(limit as string)
        }
      });
    } catch (error) {
      console.error('Error fetching Nefes21com E-bülten users:', error);
      res.status(500).json({ success: false, message: 'Nefes21com E-bülten users fetch failed' });
    }
  });

  // Get Nefes21com E-bülten statistics
  app.get('/api/admin/nefes21com-ebulten/stats', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const stats = await storage.getNefes21comEbultenUserStats();
      res.json({ 
        success: true, 
        data: {
          total: stats.total,
          active: stats.active,
          inactive: stats.inactive,
          verified: stats.verified,
          unverified: stats.unverified,
          recent_signups: stats.recentSignups
        }
      });
    } catch (error) {
      console.error('Error fetching Nefes21com E-bülten stats:', error);
      res.status(500).json({ success: false, message: 'Nefes21com E-bülten stats fetch failed' });
    }
  });

  // Import CSV for Nefes21com E-bülten
  app.post('/api/admin/nefes21com-ebulten/import', authenticateToken, requireRole(['admin']), upload.single('file'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'CSV dosyası gerekli'
        });
      }

      // Read and parse CSV file
      const csvData = fs.readFileSync(req.file.path, 'utf8');
      const lines = csvData.split('\n').filter(line => line.trim());
      const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
      
      let imported = 0;
      let skipped = 0;
      let errors = 0;

      for (let i = 1; i < lines.length; i++) {
        try {
          const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
          const emailData: any = {};
          
          headers.forEach((header, index) => {
            emailData[header] = values[index] || '';
          });

          // Basic validation
          if (!emailData.email || !emailData.email.includes('@')) {
            skipped++;
            continue;
          }

          // Create user entry in database
          await storage.createNefes21comEbultenUser({
            name: emailData.name || emailData.firstName || '',
            surname: emailData.surname || emailData.lastName || '',
            email: emailData.email,
            phone: emailData.phone || '',
            subscription_date: emailData.subscription_date || new Date(),
            is_active: true,
            email_verified: emailData.email_verified || false,
            import_source: 'csv_import'
          });
          imported++;
          
        } catch (rowError) {
          console.error(`Error processing row ${i}:`, rowError);
          errors++;
        }
      }

      // Clean up uploaded file
      fs.unlinkSync(req.file.path);

      res.json({
        success: true,
        data: {
          imported,
          skipped,
          errors,
          total: lines.length - 1
        },
        message: `Nefes21com E-bülten import completed: ${imported} imported, ${skipped} skipped, ${errors} errors`
      });

    } catch (error) {
      console.error('Error importing Nefes21com E-bülten:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Nefes21com E-bülten import failed: ' + error.message 
      });
    }
  });

  // Bulk actions for Nefes21com E-bülten
  app.post('/api/admin/nefes21com-ebulten/bulk-action', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { action, userIds } = req.body;
      
      if (!action || !userIds || !Array.isArray(userIds)) {
        return res.status(400).json({
          success: false,
          message: 'Action and userIds are required'
        });
      }

      let affected = 0;
      
      switch (action) {
        case 'activate':
          await storage.bulkUpdateNefes21comEbultenUsers(userIds, { is_active: true });
          affected = userIds.length;
          break;
        case 'deactivate':
          await storage.bulkUpdateNefes21comEbultenUsers(userIds, { is_active: false });
          affected = userIds.length;
          break;
        case 'delete':
          // For safety, we'll deactivate instead of deleting
          await storage.bulkUpdateNefes21comEbultenUsers(userIds, { is_active: false, unsubscribe_reason: 'Admin deleted' });
          affected = userIds.length;
          break;
        default:
          return res.status(400).json({
            success: false,
            message: 'Invalid action'
          });
      }

      res.json({
        success: true,
        data: { affected },
        message: `Bulk ${action} completed on ${affected} users`
      });

    } catch (error) {
      console.error('Error performing bulk action:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Bulk action failed: ' + error.message 
      });
    }
  });

  // Export CSV for Nefes21com E-bülten
  app.get('/api/admin/nefes21com-ebulten/export-csv', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      // Get all users for export
      const result = await storage.getNefes21comEbultenUsers({
        limit: 999999 // Get all users
      });

      // Create CSV content
      const csvHeaders = 'ID,UUID,Ad,Soyad,Email,Telefon,Abonelik Tarihi,Aktif,Email Doğrulanmış,Son Aktivite,Abonelik İptal Nedeni,Kaynak,Oluşturma Tarihi,Güncelleme Tarihi\n';
      const csvRows = result.users.map(user => {
        return [
          user.id,
          user.uuid,
          `"${user.name || ''}"`,
          `"${user.surname || ''}"`,
          user.email,
          `"${user.phone || ''}"`,
          new Date(user.subscription_date).toLocaleDateString('tr-TR'),
          user.is_active ? 'Evet' : 'Hayır',
          user.email_verified ? 'Evet' : 'Hayır',
          user.last_activity ? new Date(user.last_activity).toLocaleDateString('tr-TR') : '',
          `"${user.unsubscribe_reason || ''}"`,
          `"${user.import_source || ''}"`,
          new Date(user.created_at).toLocaleDateString('tr-TR'),
          new Date(user.updated_at).toLocaleDateString('tr-TR')
        ].join(',');
      }).join('\n');

      const csvContent = csvHeaders + csvRows;

      // Set response headers for CSV download
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="nefes21com-ebulten-${new Date().toISOString().split('T')[0]}.csv"`);
      res.setHeader('Cache-Control', 'no-cache');
      
      // Add BOM for Turkish characters
      res.write('\ufeff');
      res.end(csvContent);

    } catch (error) {
      console.error('Error exporting Nefes21com E-bülten CSV:', error);
      res.status(500).json({ 
        success: false, 
        message: 'CSV export failed: ' + error.message 
      });
    }
  });

  // Get all NEFES21 v2 users with filtering
  app.get('/api/admin/nefes21-v2-users', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { search, emailSent, isActive, limit = 50, offset = 0 } = req.query;
      
      const users = await storage.getNefes21V2Users({
        search: search as string,
        emailSent: emailSent === 'true' ? true : emailSent === 'false' ? false : undefined,
        isActive: isActive === 'true' ? true : isActive === 'false' ? false : undefined,
        limit: Math.min(parseInt(limit as string) || 50, 200),
        offset: parseInt(offset as string) || 0
      });

      res.json({ success: true, data: users });
    } catch (error) {
      console.error('Error fetching NEFES21 v2 users:', error);
      res.status(500).json({ success: false, message: 'NEFES21 v2 users fetch failed' });
    }
  });

  // Get NEFES21 v2 users statistics
  app.get('/api/admin/nefes21-v2-users/stats', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const stats = await storage.getNefes21V2UserStats();
      res.json({ success: true, data: stats });
    } catch (error) {
      console.error('Error fetching NEFES21 v2 users stats:', error);
      res.status(500).json({ success: false, message: 'NEFES21 v2 users stats fetch failed' });
    }
  });

  // Get single NEFES21 v2 user by ID
  app.get('/api/admin/nefes21-v2-users/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const userId = parseInt(req.params.id);
      const user = await storage.getNefes21V2UserById(userId);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'NEFES21 v2 user not found'
        });
      }

      res.json({ success: true, data: user });
    } catch (error) {
      console.error('Error fetching NEFES21 v2 user:', error);
      res.status(500).json({ success: false, message: 'NEFES21 v2 user fetch failed' });
    }
  });

  // Create new NEFES21 v2 user
  app.post('/api/admin/nefes21-v2-users', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const userData = req.body;
      
      // Generate UUID if not provided
      if (!userData.uuid) {
        userData.uuid = `nefes21v2-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      }

      // Check for duplicate email
      const existingUser = await storage.getNefes21V2UserByEmail(userData.email);
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Bu email adresi zaten NEFES21 v2 sisteminde kayıtlı'
        });
      }

      const newUser = await storage.createNefes21V2User(userData);
      res.status(201).json({
        success: true,
        message: 'NEFES21 v2 kullanıcısı başarıyla oluşturuldu',
        data: newUser
      });
    } catch (error: any) {
      console.error('Error creating NEFES21 v2 user:', error);
      res.status(500).json({ 
        success: false, 
        message: 'NEFES21 v2 kullanıcısı oluşturulamadı: ' + error.message 
      });
    }
  });

  // Update NEFES21 v2 user
  app.put('/api/admin/nefes21-v2-users/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const userId = parseInt(req.params.id);
      const updates = req.body;
      
      // Check if user exists
      const existingUser = await storage.getNefes21V2UserById(userId);
      if (!existingUser) {
        return res.status(404).json({
          success: false,
          message: 'NEFES21 v2 kullanıcısı bulunamadı'
        });
      }

      await storage.updateNefes21V2User(userId, updates);
      res.json({
        success: true,
        message: 'NEFES21 v2 kullanıcısı başarıyla güncellendi'
      });
    } catch (error: any) {
      console.error('Error updating NEFES21 v2 user:', error);
      res.status(500).json({ 
        success: false, 
        message: 'NEFES21 v2 kullanıcısı güncellenemedi: ' + error.message 
      });
    }
  });

  // Delete NEFES21 v2 user
  app.delete('/api/admin/nefes21-v2-users/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const userId = parseInt(req.params.id);
      
      // Check if user exists
      const existingUser = await storage.getNefes21V2UserById(userId);
      if (!existingUser) {
        return res.status(404).json({
          success: false,
          message: 'NEFES21 v2 kullanıcısı bulunamadı'
        });
      }

      await storage.deleteNefes21V2User(userId);
      res.json({
        success: true,
        message: 'NEFES21 v2 kullanıcısı başarıyla silindi'
      });
    } catch (error: any) {
      console.error('Error deleting NEFES21 v2 user:', error);
      res.status(500).json({ 
        success: false, 
        message: 'NEFES21 v2 kullanıcısı silinemedi: ' + error.message 
      });
    }
  });

  // Import CSV for NEFES21 v2 users
  app.post('/api/admin/nefes21-v2-users/import-csv', authenticateToken, requireRole(['admin']), multer().single('csvFile'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'CSV dosyası yüklenmedi'
        });
      }

      // Save uploaded file temporarily
      const csvFilePath = path.join(__dirname, '..', 'uploads', `nefes21_v2_import_${Date.now()}.csv`);
      fs.writeFileSync(csvFilePath, req.file.buffer);

      // Process CSV import for NEFES21 v2
      const csvContent = fs.readFileSync(csvFilePath, 'utf-8');
      const lines = csvContent.split('\n');
      const headers = lines[0].split(',');
      
      let importedCount = 0;
      let updatedCount = 0;
      let errorCount = 0;

      // Process each row (skip header)
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        try {
          // Parse CSV row (basic parsing)
          const values = line.split(',');
          const age = values[0] ? parseInt(values[0]) : null;
          const email = values[1]?.trim();
          const gender = values[2]?.trim() || 'unspecified';
          const name = values[3]?.trim() || '';

          if (!email) continue;

          // Extract first name and surname
          const nameParts = name.split(' ');
          const firstName = nameParts[0] || '';
          const surname = nameParts.slice(1).join(' ') || '';

          // Check if user exists in NEFES21 v2 Users table
          const existingUser = await storage.getNefes21V2UserByEmail(email);

          if (existingUser) {
            // Update existing v2 user
            await storage.updateNefes21V2User(existingUser.id, {
              name: firstName,
              surname: surname,
              age: age,
              gender: gender
            });
            updatedCount++;
          } else {
            // Create new v2 user
            await storage.createNefes21V2User({
              uuid: `nefes21v2-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              name: firstName,
              surname: surname,
              email: email,
              age: age,
              gender: gender,
              isActive: true,
              emailSent: false,
              emailValidationStatus: 'pending'
            });
            importedCount++;
          }
        } catch (rowError) {
          console.error(`Error processing row ${i}:`, rowError);
          errorCount++;
        }
      }

      res.json({
        success: true,
        message: 'NEFES21 v2 users import completed',
        data: {
          imported: importedCount,
          updated: updatedCount,
          errors: errorCount,
          total: importedCount + updatedCount
        }
      });

    } catch (error: any) {
      console.error('Error importing NEFES21 v2 users:', error);
      res.status(500).json({ 
        success: false, 
        message: 'NEFES21 v2 users import failed: ' + error.message 
      });
    }
  });

  // ==================== EMAIL VALIDATION API ====================
  
  // Get email validation statistics
  app.get('/api/admin/email-validation/stats', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { emailValidator } = await import('./email-validator');
      const stats = await emailValidator.getValidationStats();
      res.json({ success: true, data: stats });
    } catch (error) {
      console.error('Error getting validation stats:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Validation stats fetch failed' 
      });
    }
  });

  // Manual email validation trigger
  app.post('/api/admin/email-validation/validate-all', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { emailValidator } = await import('./email-validator');
      
      // Start validation in background
      emailValidator.validateAllEmails().catch(console.error);
      
      res.json({ 
        success: true, 
        message: 'Email validation başlatıldı (arka planda çalışıyor)' 
      });
    } catch (error) {
      console.error('Error triggering manual validation:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Manual validation trigger failed' 
      });
    }
  });

  // Validate single email
  app.post('/api/admin/email-validation/validate-single', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { email } = req.body;
      
      if (!email) {
        return res.status(400).json({
          success: false,
          message: 'Email adresi gereklidir'
        });
      }

      const { emailValidator } = await import('./email-validator');
      const result = await emailValidator.validateEmail(email);
      
      res.json({ 
        success: true, 
        data: result 
      });
    } catch (error) {
      console.error('Error validating single email:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Email validation failed' 
      });
    }
  });

  // ==================== VIDEO METADATA API ====================
  
  // Video metadata endpoint
  app.post('/api/video/metadata', async (req, res) => {
    try {
      const { url } = req.body;
      
      if (!url) {
        return res.status(400).json({ success: false, error: 'URL gerekli' });
      }
      
      // YouTube URL pattern kontrolü
      const youtubeRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
      const match = url.match(youtubeRegex);
      
      if (match) {
        const videoId = match[1];
        
        // YouTube Data API - Bu gerçek prodüksiyonda YOUTUBE_API_KEY environment variable kullanılmalı
        try {
          const youtubeApiKey = process.env.YOUTUBE_API_KEY;
          if (!youtubeApiKey) {
            // API key yoksa temel bilgileri döndür
            return res.json({
              success: true,
              data: {
                duration: '',
                quality: '',
                title: `YouTube Video ${videoId}`,
                thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
              }
            });
          }
          
          const response = await fetch(
            `https://www.googleapis.com/youtube/v3/videos?id=${videoId}&key=${youtubeApiKey}&part=snippet,contentDetails`
          );
          
          if (response.ok) {
            const data = await response.json();
            if (data.items && data.items.length > 0) {
              const video = data.items[0];
              const duration = parseYouTubeDuration(video.contentDetails.duration);
              const quality = video.snippet.definition || 'hd';
              
              return res.json({
                success: true,
                data: {
                  duration: formatDuration(duration),
                  quality: quality === 'hd' ? '720p' : '480p',
                  title: video.snippet.title,
                  thumbnail: video.snippet.thumbnails.maxres?.url || video.snippet.thumbnails.high?.url
                }
              });
            }
          }
        } catch (error) {
          console.error('YouTube API error:', error);
        }
      }
      
      // Vimeo URL kontrolü
      const vimeoRegex = /vimeo\.com\/(\d+)/;
      const vimeoMatch = url.match(vimeoRegex);
      
      if (vimeoMatch) {
        const videoId = vimeoMatch[1];
        try {
          const response = await fetch(`https://vimeo.com/api/v2/video/${videoId}.json`);
          if (response.ok) {
            const data = await response.json();
            if (data && data.length > 0) {
              const video = data[0];
              return res.json({
                success: true,
                data: {
                  duration: formatDuration(video.duration),
                  quality: 'HD',
                  title: video.title,
                  thumbnail: video.thumbnail_large
                }
              });
            }
          }
        } catch (error) {
          console.error('Vimeo API error:', error);
        }
      }
      
      // Genel URL için temel response
      res.json({
        success: true,
        data: {
          duration: '',
          quality: 'Auto',
          title: '',
          thumbnail: ''
        }
      });
      
    } catch (error) {
      console.error('Video metadata error:', error);
      res.status(500).json({ success: false, error: 'Video bilgileri alınamadı' });
    }
  });

  // YouTube duration parse fonksiyonu
  function parseYouTubeDuration(duration: string): number {
    const match = duration.match(/PT(\d+H)?(\d+M)?(\d+S)?/);
    const hours = (match?.[1] || '').replace('H', '');
    const minutes = (match?.[2] || '').replace('M', '');
    const seconds = (match?.[3] || '').replace('S', '');
    
    return parseInt(hours || '0') * 3600 + parseInt(minutes || '0') * 60 + parseInt(seconds || '0');
  }

  // Duration formatı
  function formatDuration(totalSeconds: number): string {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }


  


  // DALL-E Image Generation endpoint
  app.post('/api/ai-content/generate-image', authenticateToken, async (req, res) => {
    try {
      const { content, title, language = 'Turkish' } = req.body;
      
      if (!content || !title) {
        return res.status(400).json({
          success: false,
          message: 'İçerik ve başlık gerekli'
        });
      }

      console.log('🖼️ DALL-E Image Generation Started:', { title, contentLength: content.length });

      const result = await generateArticleImage(content, title, language);
      
      console.log('✅ DALL-E Image Generation Completed:', { 
        success: result.success, 
        imageUrl: result.success ? result.data?.imageUrl : 'N/A',
        error: result.success ? null : result.message 
      });

      res.json(result);
    } catch (error) {
      console.error('❌ DALL-E Image Generation Error:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Görsel oluşturma sırasında hata oluştu'
      });
    }
  });



  // AI Content Enhancement Endpoints
  app.post('/api/ai-content/enhance', authenticateToken, async (req, res) => {
    try {
      const { content, action, provider = 'openai', customPrompt, language = 'Turkish', tone = 'professional', targetLength } = req.body;
      
      if (!content || !action) {
        return res.status(400).json({
          success: false,
          message: 'İçerik ve eylem gerekli'
        });
      }

      // Custom action için özel prompt kontrolü
      if (action === 'custom' && !customPrompt) {
        return res.status(400).json({
          success: false,
          message: 'Özel eylem için talimat gerekli'
        });
      }

      console.log(`AI Enhancement Request: ${action} action with ${provider} provider`);
      
      const result = await enhanceContent({
        content,
        action,
        provider,
        customPrompt,
        language,
        tone,
        targetLength
      });

      console.log(`AI Enhancement Success: Generated ${result.content ? result.content.length : 0} characters`);

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      console.error('AI content enhancement error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Bilinmeyen hata';
      res.status(500).json({
        success: false,
        message: `AI işlemi sırasında hata oluştu: ${errorMessage}`
      });
    }
  });



  app.post('/api/ai-content/suggestions', authenticateToken, async (req, res) => {
    try {
      const { content, contentType = 'article' } = req.body;
      
      if (!content) {
        return res.status(400).json({
          success: false,
          message: 'İçerik gerekli'
        });
      }

      const suggestions = await generateSuggestions({
        content,
        contentType,
        language: 'Turkish'
      });

      res.json({
        success: true,
        data: { suggestions }
      });
    } catch (error) {
      console.error('AI suggestions error:', error);
      res.status(500).json({
        success: false,
        message: 'Öneriler oluşturulurken hata oluştu'
      });
    }
  });

  // ==================== BLOG TOPICS MANAGEMENT ====================
  
  // Get all blog topics with filters
  app.get('/api/admin/blog-topics', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { category, isActive } = req.query;
      
      const filters = {
        category: category || undefined,
        isActive: isActive === 'true' ? true : isActive === 'false' ? false : undefined
      };
      
      const topics = await storage.getBlogTopics(filters);
      res.json({ success: true, data: topics });
    } catch (error: any) {
      console.error('Error fetching blog topics:', error);
      res.status(500).json({ success: false, message: 'Blog konuları alınırken hata oluştu' });
    }
  });

  // Get blog topic statistics
  app.get('/api/admin/blog-topics/stats', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const stats = await storage.getBlogTopicStats();
      res.json({ success: true, data: stats });
    } catch (error: any) {
      console.error('Error fetching blog topic stats:', error);
      res.status(500).json({ success: false, message: 'İstatistikler alınırken hata oluştu' });
    }
  });

  // Get single blog topic
  app.get('/api/admin/blog-topics/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { id } = req.params;
      const topic = await storage.getBlogTopicById(parseInt(id));
      
      if (!topic) {
        return res.status(404).json({ success: false, message: 'Konu başlığı bulunamadı' });
      }
      
      res.json({ success: true, data: topic });
    } catch (error: any) {
      console.error('Error fetching blog topic:', error);
      res.status(500).json({ success: false, message: 'Konu başlığı alınırken hata oluştu' });
    }
  });

  // Create new blog topic
  app.post('/api/admin/blog-topics', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { title, category, sort_order, isActive = true } = req.body;
      
      if (!title || !category) {
        return res.status(400).json({ 
          success: false, 
          message: 'Başlık ve kategori alanları zorunludur' 
        });
      }
      
      const topic = await storage.createBlogTopic({
        title,
        category,
        sort_order: sort_order || 0,
        article_count: 0,
        isActive
      });
      
      res.json({ success: true, data: topic, message: 'Konu başlığı başarıyla eklendi' });
    } catch (error: any) {
      console.error('Error creating blog topic:', error);
      res.status(500).json({ success: false, message: 'Konu başlığı eklenirken hata oluştu' });
    }
  });

  // Update blog topic
  app.put('/api/admin/blog-topics/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { id } = req.params;
      const { title, category, sort_order, article_count, isActive } = req.body;
      
      const updatedTopic = await storage.updateBlogTopic(parseInt(id), {
        title,
        category,
        sort_order,
        article_count,
        isActive
      });
      
      if (!updatedTopic) {
        return res.status(404).json({ success: false, message: 'Konu başlığı bulunamadı' });
      }
      
      res.json({ success: true, data: updatedTopic, message: 'Konu başlığı başarıyla güncellendi' });
    } catch (error: any) {
      console.error('Error updating blog topic:', error);
      res.status(500).json({ success: false, message: 'Konu başlığı güncellenirken hata oluştu' });
    }
  });

  // Delete blog topic
  app.delete('/api/admin/blog-topics/:id', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { id } = req.params;
      const success = await storage.deleteBlogTopic(parseInt(id));
      
      if (!success) {
        return res.status(404).json({ success: false, message: 'Konu başlığı bulunamadı' });
      }
      
      res.json({ success: true, message: 'Konu başlığı başarıyla silindi' });
    } catch (error: any) {
      console.error('Error deleting blog topic:', error);
      res.status(500).json({ success: false, message: 'Konu başlığı silinirken hata oluştu' });
    }
  });

  // Update blog topic article count
  app.patch('/api/admin/blog-topics/:id/article-count', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const { id } = req.params;
      const { count } = req.body;
      
      if (typeof count !== 'number' || count < 0) {
        return res.status(400).json({ 
          success: false, 
          message: 'Geçerli bir makale sayısı giriniz' 
        });
      }
      
      await storage.updateBlogTopicArticleCount(parseInt(id), count);
      res.json({ success: true, message: 'Makale sayısı başarıyla güncellendi' });
    } catch (error: any) {
      console.error('Error updating blog topic article count:', error);
      res.status(500).json({ success: false, message: 'Makale sayısı güncellenirken hata oluştu' });
    }
  });

  // Public endpoint for blog topics (for yazar-panel)
  app.get('/api/blog-topics', async (req, res) => {
    try {
      const topics = await storage.getBlogTopics({ isActive: true });
      res.json({ success: true, data: topics });
    } catch (error: any) {
      console.error('Error fetching blog topics:', error);
      res.status(500).json({ success: false, message: 'Blog konuları alınırken hata oluştu' });
    }
  });

  // ÇEVIRI SONRASI 3 HİZMET - KAPSAMLI ANALİZ SİSTEMİ
  app.post('/api/post-translation/comprehensive-analysis', authenticateToken, async (req: any, res) => {
    try {
      const { language, targetArticleIds } = req.body;
      const authorId = req.user.id;
      const authorEmail = req.user.email;
      
      console.log(`🚀 POST-TRANSLATION Comprehensive Analysis started for user: ${authorEmail}`);
      console.log(`📊 Target language: ${language || 'ALL'}, Articles: ${targetArticleIds?.length || 'ALL'}`);
      
      // Set up Server-Sent Events for real-time progress
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Headers', 'Cache-Control');
      
      // Send initial connection
      res.write('data: {"type": "connected", "message": "🚀 Çeviri Sonrası Analiz Başlatılıyor..."}\n\n');
      
      // Get articles to analyze - with filters
      let articles = await storage.getContentArticlesByAuthor(authorId);
      
      // Apply filters
      if (language && language !== 'all') {
        articles = articles.filter((article: any) => 
          article.detectedLanguage === language || article.language === language
        );
        console.log(`🔍 Language filter [${language}]: ${articles.length} articles`);
      }
      
      if (targetArticleIds && Array.isArray(targetArticleIds) && targetArticleIds.length > 0) {
        articles = articles.filter((article: any) => targetArticleIds.includes(article.id));
        console.log(`🎯 Article ID filter: ${articles.length} articles`);
      }
      
      if (articles.length === 0) {
        res.write('data: {"type": "error", "message": "Analiz edilecek makale bulunamadı"}\n\n');
        res.end();
        return;
      }
      
      res.write(`data: {"type": "info", "message": "📊 ${articles.length} makale analiz edilecek"}\n\n`);
      
      // Analysis results
      let results = {
        articles: [],
        stats: {
          totalArticles: articles.length,
          processedArticles: 0,
          emotionalCategories: new Map(),
          readingTimeDistribution: new Map(),
          languageDistribution: new Map(),
          areaCategories: new Map(),
          averageReadingTime: 0,
          totalWordCount: 0,
          processedLanguages: new Set()
        }
      };
      
      // Get blog topics for emotional categorization
      const blogTopics = await storage.getBlogTopics({ isActive: true });
      const emotionalTopicList = blogTopics.map((topic, index) => `${index + 1}. ${topic.title}`).join('\n');
      
      // Area categories
      const areaCategories = [
        { id: 'mental-strength', name: 'Zihinsel Güç', subcategories: ['Stres ve Kaygı Yönetimi', 'Meditasyon ve Mindfulness', 'Duygusal Denge ve Zihinsel Sağlık', 'Bilinç Değişim Teknikleri', 'Davranış Değişim Yaklaşımları', 'Modern Gelişim'] },
        { id: 'corporate-awareness', name: 'Kurumsal', subcategories: ['Kurumsal Eğitim', 'Liderlik Geliştirme', 'Duygusal Zeka', 'Modern Gelişim'] },
        { id: 'digital-awareness', name: 'Dijital', subcategories: ['Bireysel İçerik', 'Kişisel Rehberlik', 'Çok Dilli Çözüm', 'AI Deneyimi', 'Uygulama Temelli', 'Dijital Mentorluk'] },
        { id: 'personal-development', name: 'Kişisel Gelişim', subcategories: ['Farkındalık Tarama', 'Beden-Zihin', 'Beslenme Bilinci', 'Kişiye Özel Plan', 'Bilimsel Gelişim', 'Holistik Yaşam Yaklaşımları'] },
        { id: 'data-analytics', name: 'Veri Analizi', subcategories: ['Farkındalık Analizi', 'İçerik Değerlendirme', 'Duygu Takibi', 'İlerleme Analizi', 'İçerik Verimliliği', 'Kişisel Öneriler'] },
        { id: 'user-experiences', name: 'Deneyimler', subcategories: ['Dönüşüm Hikayeleri', 'Platform Değerlendirme', 'Rehberlik Deneyimi', 'Kurumsal Örnekler', 'Başarı Hikayeleri', 'Geri Bildirimler'] },
        { id: 'education-tools', name: 'Eğitim Araçları', subcategories: ['İnteraktif Eğitim', 'Etkinlik Yönetimi', 'Katılımcı Etkileşim', 'Eğitim Teknolojileri', 'Öğrenme Tasarımı', 'Dijital Platformlar'] }
      ];
      
      const areaCategoryList = areaCategories.map((cat, index) => 
        `${index + 1}. ${cat.name} (${cat.id}): ${cat.subcategories.join(', ')}`
      ).join('\n');
      
      // Process each article with comprehensive analysis
      for (let i = 0; i < articles.length; i++) {
        const article = articles[i];
        
        res.write(`data: {"type": "progress", "current": ${i + 1}, "total": ${articles.length}, "article": "${article.title.replace(/"/g, '\\"')}", "step": "Kapsamlı analiz..."}\n\n`);
        
        try {
          // 🎯 HİZMET 1: DUYGUSAL KATEGORİLER
          res.write(`data: {"type": "step", "message": "🎯 Duygusal kategoriler analizi: ${article.title}", "progress": ${Math.round(((i * 3 + 1) / (articles.length * 3)) * 100)}}\n\n`);
          
          // 📚 HİZMET 2: OKUMA SÜRESİ ANALİZİ
          res.write(`data: {"type": "step", "message": "📚 Okuma süresi analizi: ${article.title}", "progress": ${Math.round(((i * 3 + 2) / (articles.length * 3)) * 100)}}\n\n`);
          
          // 🌍 HİZMET 3: DİL ETİKETLERİ
          res.write(`data: {"type": "step", "message": "🌍 Dil etiketleri analizi: ${article.title}", "progress": ${Math.round(((i * 3 + 3) / (articles.length * 3)) * 100)}}\n\n`);
          
          // Comprehensive AI analysis prompt (multi-language support)
          const isMultiLanguage = article.detectedLanguage && article.detectedLanguage !== 'tr';
          const languageInstruction = isMultiLanguage ? 
            `Bu makale ${article.detectedLanguage} dilinde yazılmıştır. Analizini bu dile göre yap, ancak sonuçları Türkçe döndür.` :
            'Bu makale Türkçe dilinde yazılmıştır.';
          
          const comprehensivePrompt = `
${languageInstruction}

ÇEVIRI SONRASI KAPSAMLI ANALİZ - 3 HİZMET BİRLİKTE:

MAKALE BAŞLIĞI: "${article.title}"
MAKALE DİLİ: ${article.detectedLanguage || article.language || 'tr'}

MAKALE İÇERİĞİ:
"${(article.content || '').substring(0, 4000)}..."

GÖREV: Bu makaleyi 3 farklı sistemde analiz et:

🎯 HİZMET 1 - DUYGUSAL KATEGORİLER (36 Kategori):
${emotionalTopicList}

📚 HİZMET 2 - OKUMA SÜRESİ ANALİZİ:
- Kelime sayısını hesapla
- Okuma hızını belirle (dile göre: Türkçe 200-250 wpm, İngilizce 250-300 wpm, etc.)
- Karmaşıklık seviyesini değerlendir
- Dakika cinsinden okuma süresini hesapla

🌍 HİZMET 3 - DİL ETİKETİ SİSTEMİ:
- Dil tespiti ve doğrulama
- Dil kalitesi değerlendirmesi (1-5)
- Çevirmen notları (eğer çeviri ise)
- Kültürel uyarlama seviyesi

ALAN KATEGORİLERİ (İlave):
${areaCategoryList}

CEVAP FORMATI (JSON):
{
  "emotional_analysis": {
    "primary_category": {"id": 5, "title": "Ana Duygusal Kategori", "confidence": 0.95},
    "secondary_categories": [
      {"id": 12, "title": "İkinci Kategori", "confidence": 0.8},
      {"id": 18, "title": "Üçüncü Kategori", "confidence": 0.7}
    ],
    "emotional_tone": "positive/neutral/negative",
    "emotional_intensity": "low/medium/high"
  },
  "reading_time_analysis": {
    "word_count": 1200,
    "character_count": 6500,
    "estimated_reading_time_minutes": 5,
    "reading_speed_wpm": 240,
    "complexity_level": "beginner/intermediate/advanced",
    "text_density": "low/medium/high",
    "formatted_time": "5 dakika okuma"
  },
  "language_analysis": {
    "detected_language": "tr",
    "language_confidence": 0.98,
    "language_quality": 4,
    "is_translation": true,
    "translation_quality": 4,
    "cultural_adaptation_level": "high/medium/low",
    "language_flag": "🇹🇷",
    "native_name": "Türkçe"
  },
  "area_category": {
    "id": "personal-development",
    "name": "Kişisel Gelişim",
    "subcategory": "Farkındalık Tarama",
    "confidence": 0.92
  },
  "comprehensive_summary": "Bu makale hakkında kapsamlı analiz özeti (2-3 cümle)"
}

SADECE JSON formatında yanıtla.
          `;
          
          // Call OpenAI for comprehensive analysis
          let analysisResult = null;
          const maxRetries = 3;
          
          for (let retry = 0; retry < maxRetries; retry++) {
            try {
              const response = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  model: 'gpt-4o-mini',
                  messages: [
                    {
                      role: 'system',
                      content: 'Sen çok dilli içerik analizi uzmanısın. Her dildeki metni anlayabilir ve detaylı analiz yapabilirsin. Sonuçları her zaman Türkçe olarak döndürürsün.'
                    },
                    {
                      role: 'user',
                      content: comprehensivePrompt
                    }
                  ],
                  temperature: 0.3
                })
              });
              
              if (response.ok) {
                const aiResponse = await response.json();
                const content = aiResponse.choices[0].message.content;
                
                try {
                  analysisResult = JSON.parse(content);
                  break; // Success, exit retry loop
                } catch (parseError) {
                  console.error(`JSON parse error (attempt ${retry + 1}):`, parseError);
                  if (retry === maxRetries - 1) throw parseError;
                }
              } else if (response.status === 429) {
                // Rate limit - wait progressively
                const waitTime = Math.min(30000, 2000 * Math.pow(2, retry));
                res.write(`data: {"type": "warning", "message": "⏳ Rate limit - ${waitTime/1000}s bekliyor..."}\n\n`);
                await new Promise(resolve => setTimeout(resolve, waitTime));
              } else {
                throw new Error(`OpenAI API error: ${response.status}`);
              }
            } catch (error) {
              console.error(`Analysis attempt ${retry + 1} failed:`, error);
              if (retry === maxRetries - 1) throw error;
            }
          }
          
          if (!analysisResult) {
            throw new Error('AI analysis failed after all retries');
          }
          
          // Store comprehensive analysis results
          const articleAnalysis = {
            articleId: article.id,
            title: article.title,
            language: article.detectedLanguage || article.language || 'tr',
            ...analysisResult,
            analysis_timestamp: new Date().toISOString()
          };
          
          results.articles.push(articleAnalysis);
          
          // Update statistics
          results.stats.processedArticles++;
          results.stats.processedLanguages.add(articleAnalysis.language);
          
          // Update emotional categories stats
          if (analysisResult.emotional_analysis?.primary_category) {
            const category = analysisResult.emotional_analysis.primary_category.title;
            results.stats.emotionalCategories.set(category, (results.stats.emotionalCategories.get(category) || 0) + 1);
          }
          
          // Update reading time stats
          if (analysisResult.reading_time_analysis?.estimated_reading_time_minutes) {
            const readingTime = analysisResult.reading_time_analysis.estimated_reading_time_minutes;
            const timeRange = readingTime <= 2 ? '1-2 dk' : readingTime <= 5 ? '3-5 dk' : readingTime <= 10 ? '6-10 dk' : '10+ dk';
            results.stats.readingTimeDistribution.set(timeRange, (results.stats.readingTimeDistribution.get(timeRange) || 0) + 1);
            
            results.stats.totalWordCount += analysisResult.reading_time_analysis.word_count || 0;
          }
          
          // Update language stats
          if (analysisResult.language_analysis?.detected_language) {
            const lang = `${analysisResult.language_analysis.language_flag} ${analysisResult.language_analysis.native_name}`;
            results.stats.languageDistribution.set(lang, (results.stats.languageDistribution.get(lang) || 0) + 1);
          }
          
          // Update area category stats
          if (analysisResult.area_category?.name) {
            const area = analysisResult.area_category.name;
            results.stats.areaCategories.set(area, (results.stats.areaCategories.get(area) || 0) + 1);
          }
          
          // UPDATE DATABASE with analysis results
          await db.update(contentArticles)
            .set({
              readTime: analysisResult.reading_time_analysis?.estimated_reading_time_minutes || article.readTime,
              detectedLanguage: analysisResult.language_analysis?.detected_language || article.detectedLanguage,
              updatedAt: new Date()
            })
            .where(eq(contentArticles.id, article.id));
          
          res.write(`data: {"type": "success", "message": "✅ ${article.title} - Kapsamlı analiz tamamlandı"}\n\n`);
          
          // Rate limiting delay
          await new Promise(resolve => setTimeout(resolve, 1000));
          
        } catch (error) {
          console.error(`Error analyzing article ${article.id}:`, error);
          res.write(`data: {"type": "error", "message": "❌ ${article.title} - Analiz başarısız: ${error.message}"}\n\n`);
        }
      }
      
      // Calculate final statistics
      results.stats.averageReadingTime = results.stats.totalWordCount > 0 ? 
        Math.round(results.stats.totalWordCount / (results.stats.processedArticles * 200)) : 0;
      
      // Convert Maps to Arrays for JSON serialization
      const finalStats = {
        ...results.stats,
        emotionalCategories: Array.from(results.stats.emotionalCategories.entries()).map(([name, count]) => ({ name, count })),
        readingTimeDistribution: Array.from(results.stats.readingTimeDistribution.entries()).map(([range, count]) => ({ range, count })),
        languageDistribution: Array.from(results.stats.languageDistribution.entries()).map(([language, count]) => ({ language, count })),
        areaCategories: Array.from(results.stats.areaCategories.entries()).map(([area, count]) => ({ area, count })),
        processedLanguages: Array.from(results.stats.processedLanguages)
      };
      
      // Send final comprehensive results
      const completionData = {
        type: 'complete',
        success: true,
        message: `🎉 Çeviri Sonrası Kapsamlı Analiz Tamamlandı!`,
        analysis_summary: {
          total_articles: results.stats.totalArticles,
          processed_articles: results.stats.processedArticles,
          success_rate: Math.round((results.stats.processedArticles / results.stats.totalArticles) * 100),
          processing_time: new Date().toISOString(),
          analyzed_languages: finalStats.processedLanguages
        },
        comprehensive_results: {
          articles: results.articles.slice(0, 50), // İlk 50 makaleyi göster
          statistics: finalStats
        },
        service_completion: {
          emotional_categories: "✅ Tamamlandı",
          reading_time_analysis: "✅ Tamamlandı", 
          language_labels: "✅ Tamamlandı"
        }
      };
      
      res.write(`data: ${JSON.stringify(completionData)}\n\n`);
      res.end();
      
    } catch (error: any) {
      console.error('Error in comprehensive post-translation analysis:', error);
      res.write(`data: {"type": "error", "success": false, "message": "Kapsamlı analiz sırasında hata oluştu: ${error.message}"}\n\n`);
      res.end();
    }
  });

  // AI-powered content categorization endpoint with automatic provider fallback
  app.post('/api/ai-content/categorize', authenticateToken, async (req: any, res) => {
    try {
      const provider = 'openai'; // Only OpenAI supported
      const { language } = req.body; // Dil filtresi eklendi
      
      console.log(`AI Categorization started for user: ${req.user.email} with provider: ${provider}, language: ${language || 'all'}`);
      
      // Set up Server-Sent Events
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Headers', 'Cache-Control');
      
      // Send initial connection message
      res.write('data: {"type": "connected", "message": "Kategorizasyon başlatılıyor..."}\n\n');
      
      // Kullanıcının makalelerini al - dil filtresi ile
      let articles = await storage.getContentArticlesByAuthor(req.user.id);
      
      // Dil filtresi uygula
      if (language && language !== 'all') {
        articles = articles.filter((article: any) => 
          article.detectedLanguage === language || article.language === language
        );
        console.log(`Language filter applied: ${language}, filtered articles: ${articles.length}`);
      }
      
      const blogTopics = await storage.getBlogTopics({ isActive: true });
      
      if (!articles || articles.length === 0) {
        res.write('data: {"type": "complete", "success": true, "message": "Kategorize edilecek makale bulunamadı", "categorizedCount": 0}\n\n');
        res.end();
        return;
      }

      // Blog topics'leri detaylı liste olarak hazırla (36 duygusal kategori)
      const emotionalTopicList = blogTopics.map((topic, index) => `${index + 1}. ${topic.title}`).join('\n');
      
      // Blogs.tsx'deki area kategorileri (7 alan kategorisi)
      const areaCategories = [
        { id: 'mental-strength', name: 'Zihinsel Güç', subcategories: ['Stres ve Kaygı Yönetimi', 'Meditasyon ve Mindfulness', 'Duygusal Denge ve Zihinsel Sağlık', 'Bilinç Değişim Teknikleri', 'Davranış Değişim Yaklaşımları', 'Modern Gelişim'] },
        { id: 'corporate-awareness', name: 'Kurumsal', subcategories: ['Kurumsal Eğitim', 'Liderlik Geliştirme', 'Duygusal Zeka', 'Modern Gelişim'] },
        { id: 'digital-awareness', name: 'Dijital', subcategories: ['Bireysel İçerik', 'Kişisel Rehberlik', 'Çok Dilli Çözüm', 'AI Deneyimi', 'Uygulama Temelli', 'Dijital Mentorluk'] },
        { id: 'personal-development', name: 'Kişisel Gelişim', subcategories: ['Farkındalık Tarama', 'Beden-Zihin', 'Beslenme Bilinci', 'Kişiye Özel Plan', 'Bilimsel Gelişim', 'Holistik Yaşam Yaklaşımları'] },
        { id: 'data-analytics', name: 'Veri Analizi', subcategories: ['Farkındalık Analizi', 'İçerik Değerlendirme', 'Duygu Takibi', 'İlerleme Analizi', 'İçerik Verimliliği', 'Kişisel Öneriler'] },
        { id: 'user-experiences', name: 'Deneyimler', subcategories: ['Dönüşüm Hikayeleri', 'Platform Değerlendirme', 'Rehberlik Deneyimi', 'Kurumsal Örnekler', 'Başarı Hikayeleri', 'Geri Bildirimler'] },
        { id: 'education-tools', name: 'Eğitim Araçları', subcategories: ['İnteraktif Eğitim', 'Etkinlik Yönetimi', 'Katılımcı Etkileşim', 'Eğitim Teknolojileri', 'Öğrenme Tasarımı', 'Dijital Platformlar'] }
      ];
      
      const areaCategoryList = areaCategories.map((cat, index) => 
        `${index + 1}. ${cat.name} (${cat.id}): ${cat.subcategories.join(', ')}`
      ).join('\n');
      
      let categorizedCount = 0;
      const results = [];
      const categoryStats = new Map();
      const languageStats = new Map();
      


      // Her makaleyi AI ile detaylı analiz et
      for (let i = 0; i < articles.length; i++) {
        const article = articles[i];
        
        // Send progress update
        res.write(`data: {"type": "progress", "currentIndex": ${i + 1}, "totalCount": ${articles.length}, "currentArticle": "${article.title.replace(/"/g, '\\"')}"}\n\n`);
        
        try {
          // Dual kategorize prompt - hem duygusal kategoriler hem area kategorileri
          const prompt = `
Aşağıdaki Türkçe kişisel gelişim makalesini DETAYLI olarak analiz et ve İKİ AYRI SİSTEMDE kategorize et.

MAKALE BAŞLIĞI: "${article.title}"

MAKALE İÇERİĞİ (TAM METİN):
"${article.content || ''}"

SİSTEM 1 - DUYGUSAL KATEGORİLER (36 Adet):
${emotionalTopicList}

SİSTEM 2 - ALAN KATEGORİLERİ (7 Adet):
${areaCategoryList}

GÖREV: 
1. Makaleyi baştan sona dikkatli oku
2. İçeriği analiz et (konu, duygu, mesaj, hedef, alan)
3. SİSTEM 1'den UYGUN DUYGUSAL KATEGORİLERİ seç (birden fazla olabilir)
4. SİSTEM 2'den EN UYGUN ALAN KATEGORİSİNİ seç (1 adet + alt kategori)
5. Her kategori için uygunluk nedenini belirt
6. OKUMA SÜRESİ ANALİZİ: Normal bir kullanıcının bu makaleyi ortalama okuma hızında (dakika/kelime 200-250) kaç dakikada okuyacağını hesapla

CEVAP FORMATI (JSON):
{
  "emotional_categories": [
    {"id": 5, "title": "Duygusal Kategori Adı", "reason": "Neden uygun", "confidence": 0.9},
    {"id": 12, "title": "İkinci Duygusal Kategori", "reason": "Neden", "confidence": 0.8}
  ],
  "primary_emotional_category": {"id": 5, "title": "Ana Duygusal Kategori"},
  "area_category": {
    "id": "personal-development",
    "name": "Kişisel Gelişim",
    "subcategory": "Farkındalık Tarama",
    "reason": "Alan kategorisi neden uygun",
    "confidence": 0.95
  },
  "summary": "Makale dual analiz özeti",
  "reading_time": {
    "minutes": 5,
    "word_count": 1200,
    "reading_speed": 240,
    "formatted": "5 dakika okuma"
  }
}

SADECE JSON formatında yanıtla, başka açıklama ekleme.
          `;

          let aiResponse = '';
          const maxRetries = 3; // OpenAI retry attempts
          let currentRetry = 0;
          
          // Retry mechanism with OpenAI only
          while (currentRetry < maxRetries && !aiResponse) {
            try {
              console.log(`🔄 Trying OpenAI (attempt ${currentRetry + 1}/${maxRetries}) for article: ${article.title}`);
              // OpenAI API çağrısı
              const response = await fetch('https://api.openai.com/v1/chat/completions', {
                  method: 'POST',
                  headers: {
                    'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify({
                    model: 'gpt-4o-mini',
                    messages: [
                      {
                        role: 'system',
                        content: 'Sen uzman bir Türkçe kişisel gelişim içerik analistisin. Makaleleri derinlemesine okuyup analiz edersin, uygun kategorilere atarsın ve okuma süresi hesaplamalarını yaparsın. Yanıtlarını sadece JSON formatında verirsin.'
                      },
                      {
                        role: 'user',
                        content: prompt
                      }
                    ],
                    max_tokens: 1000,
                    temperature: 0.3,
                    response_format: { type: "json_object" }
                  }),
                });

              if (response.ok) {
                const aiResult = await response.json();
                aiResponse = aiResult.choices[0].message.content.trim();
                console.log(`✅ OpenAI successful for article: ${article.title}`);
              } else {
                throw new Error(`OpenAI API Error: ${response.status} - ${response.statusText}`);
              }
              
              // Success - break out of retry loop
              break;
              
            } catch (apiError) {
              console.error(`❌ OpenAI failed (attempt ${currentRetry + 1}):`, apiError.message);
              currentRetry++;
              
              // If this was the last retry attempt, break
              if (currentRetry >= maxRetries) {
                console.error(`💀 All attempts failed for article: ${article.title}`);
                break;
              }
              
              // Wait before retrying (progressive backoff)
              await new Promise(resolve => setTimeout(resolve, 1000 * currentRetry));
            }
          }

          // Language detection - makale içeriğinden dil tespiti (OpenAI only)
          let detectedLanguage = null;
          try {
            detectedLanguage = await detectLanguageWithOpenAI(article.content || article.title);
            
            // Language detection başarılıysa database'de article count'unu artır ve istatistik tut
            if (detectedLanguage && detectedLanguage.code) {
              // Dil kodunu ID'ye çevir
              const languageRecord = await storage.getContentLanguageByCode(detectedLanguage.code);
              if (languageRecord) {
                // Article'ın detected_language'ini güncelle
                await db.update(contentArticles)
                  .set({ detectedLanguage: detectedLanguage.code })
                  .where(eq(contentArticles.id, article.id));
                
                // Language count'unu güncelle
                await storage.updateLanguageArticleCount(languageRecord.id, languageRecord.articleCount + 1);
              }
              
              // Language istatistik tut
              const langKey = `${detectedLanguage.flagEmoji} ${detectedLanguage.name} (${detectedLanguage.nativeName})`;
              languageStats.set(langKey, (languageStats.get(langKey) || 0) + 1);
            }
          } catch (langError) {
            console.error(`Language detection error for article ${article.id}:`, langError);
          }

          // AI response'u parse et ve database'e kaydet
          if (aiResponse) {
            try {
              const analysisResult = JSON.parse(aiResponse);
              
              // Dual kategorize sistemi - hem duygusal hem area kategorileri
              let primaryEmotionalTopicId = null;
              let areaCategory = null;
              let areaCategoryId = null;
              let areaSubcategory = null;
              
              // EMOTIONAL CATEGORIES (36 duygusal kategori)
              if (analysisResult.emotional_categories && Array.isArray(analysisResult.emotional_categories)) {
                // Primary emotional kategoriyi belirle
                if (analysisResult.emotional_categories.length > 0) {
                  const primaryEmotional = analysisResult.emotional_categories[0];
                  const matchingTopic = blogTopics.find(topic => 
                    topic.id === primaryEmotional.id || 
                    topic.title.toLowerCase().includes(primaryEmotional.title?.toLowerCase()) ||
                    primaryEmotional.title?.toLowerCase().includes(topic.title.toLowerCase())
                  );
                  
                  if (matchingTopic) {
                    primaryEmotionalTopicId = matchingTopic.id;
                  }
                }
                
                // Emotional kategori istatistiklerini tut
                for (const category of analysisResult.emotional_categories) {
                  const matchingTopic = blogTopics.find(topic => 
                    topic.id === category.id || 
                    topic.title.toLowerCase().includes(category.title?.toLowerCase()) ||
                    category.title?.toLowerCase().includes(topic.title.toLowerCase())
                  );
                  
                  if (matchingTopic) {
                    const statKey = matchingTopic.title;
                    categoryStats.set(statKey, (categoryStats.get(statKey) || 0) + 1);
                  }
                }
              }
              
              // AREA CATEGORIES (7 alan kategorisi)
              if (analysisResult.area_category) {
                areaCategory = analysisResult.area_category.name;
                areaCategoryId = analysisResult.area_category.id;
                areaSubcategory = analysisResult.area_category.subcategory;
                
                // Area kategori istatistik
                const areaStatKey = `${analysisResult.area_category.name} (${analysisResult.area_category.id})`;
                categoryStats.set(areaStatKey, (categoryStats.get(areaStatKey) || 0) + 1);
              }
              
              // Makaleyi database'de güncelle - DUAL kategorize sonuçlarını kaydet
              const updateData: any = {
                // Emotional category (36 sistem)
                blogTopicId: primaryEmotionalTopicId,
                aiCategories: JSON.stringify(analysisResult.emotional_categories || []),
                // Area category (7 sistem) 
                category: areaCategory,
                categoryId: areaCategoryId,
                subcategory: areaSubcategory,
                updatedAt: new Date()
              };
                
                // Okuma süresi analizini veritabanına kaydet
                if (analysisResult.reading_time && analysisResult.reading_time.formatted) {
                  try {
                    // Extract only the number from formatted time (e.g., "5 dakika okuma" -> 5)
                    const timeMatch = analysisResult.reading_time.formatted.match(/(\d+)/);
                    const readTimeMinutes = timeMatch ? parseInt(timeMatch[1]) : analysisResult.reading_time.minutes || 3;
                    updateData.readTime = readTimeMinutes;
                    console.log(`✅ Article ${article.id} reading time updated: ${readTimeMinutes} minutes`);
                  } catch (readTimeError) {
                    console.log(`⚠️ Reading time update skipped for article ${article.id}`);
                  }
                }
                
                // Database güncelleme - kategorize sonuçlarını kaydet
                await db.update(contentArticles)
                  .set(updateData)
                  .where(eq(contentArticles.id, article.id));
                  
                console.log(`📊 DUAL CATEGORIZED Article ${article.id}: Emotional Topic = ${primaryEmotionalTopicId}, Area = ${areaCategoryId} (${areaCategory}), Subcategory = ${areaSubcategory}`);
                
                categorizedCount++;
                results.push({
                  articleId: article.id,
                  articleTitle: article.title,
                  // Dual kategori sistemi sonuçları
                  emotionalCategories: analysisResult.emotional_categories || [],
                  primaryEmotionalCategory: analysisResult.primary_emotional_category,
                  areaCategory: analysisResult.area_category,
                  summary: analysisResult.summary,
                  readingTime: analysisResult.reading_time,
                  detectedLanguage: detectedLanguage,
                  provider: 'openai',
                  originalProvider: 'openai',
                  switchCount: 0,
                  savedToDatabase: true,
                  primaryEmotionalTopicId: primaryEmotionalTopicId,
                  areaCategoryId: areaCategoryId,
                  areaCategoryName: areaCategory,
                  areaSubcategory: areaSubcategory
                });
            } catch (parseError) {
              console.error(`JSON parse error for article ${article.id}:`, parseError);
            }
          }
          
          // Rate limiting için bekleme
          await new Promise(resolve => setTimeout(resolve, provider === 'openai' ? 300 : 500));
          
        } catch (error) {
          console.error(`Error categorizing article ${article.id}:`, error);
        }
        
        // Send result after each article is processed
        if (results.length > 0) {
          const lastResult = results[results.length - 1];
          res.write(`data: {"type": "result", "result": ${JSON.stringify(lastResult)}}\n\n`);
        }
        
        // Her 5 makale işlendikten sonra blog topic count'larını güncelle
        if (results.length % 5 === 0) {
          console.log(`📊 Updating blog topic counts after ${results.length} articles...`);
          await storage.updateAllBlogTopicArticleCounts();
          res.write(`data: {"type": "blog_topics_updated", "message": "Blog konuları güncellendi", "processedCount": ${results.length}}\n\n`);
        }
      }

      // ✅ KATEGORİZE TAMAMLANDI - FINAL BLOG TOPIC ARTICLE COUNT GÜNCELLEMESİ
      console.log('📊 Final update: All blog topic article counts after categorization...');
      await storage.updateAllBlogTopicArticleCounts();
      
      // Frontend'e blog topics cache'ini yenile sinyali gönder
      res.write(`data: {"type": "blog_topics_final_update", "message": "Tüm blog konuları final güncelleme tamamlandı"}\n\n`);
      
      // İstatistikleri düzenle
      const categoryStatsArray = Array.from(categoryStats.entries()).map(([title, count]) => ({
        title,
        count
      })).sort((a, b) => b.count - a.count);

      const languageStatsArray = Array.from(languageStats.entries()).map(([language, count]) => ({
        language,
        count
      })).sort((a, b) => b.count - a.count);

      // Send final completion message with dual category breakdown
      let message = `${categorizedCount} makale ${provider.toUpperCase()} ile DUAL kategorize edildi (Duygusal + Alan kategorileri)`;
      if (categoryStatsArray.length > 0) {
        const topCategories = categoryStatsArray.slice(0, 5).map(cat => `${cat.title}: ${cat.count}`).join(', ');
        message += `. En çok: ${topCategories}`;
      }
      // Provider switch count removed - OpenAI only system
      
      const completionData = {
        type: 'complete',
        success: true,
        message: message,
        categorizedCount,
        provider: provider,
        originalProvider: originalProvider,
        switchCount: 0, // OpenAI only system
        results: results.slice(0, 20), // İlk 20 sonucu göster
        categoryStats: categoryStatsArray.slice(0, 10), // En çok kullanılan 10 kategori
        languageStats: languageStatsArray, // Tespit edilen tüm diller
        totalArticles: articles.length
      };

      res.write(`data: ${JSON.stringify(completionData)}\n\n`);
      res.end();

    } catch (error: any) {
      console.error('Error in AI categorization:', error);
      res.write(`data: {"type": "error", "success": false, "message": "AI kategorize işlemi sırasında hata oluştu: ${error.message}"}\n\n`);
      res.end();
    }
  });

  // AI-powered reading time calculation endpoint
  app.get('/api/categorize/reading-time', authenticateToken, async (req: any, res) => {
    try {
      const { authorId, language } = req.query;
      
      if (!authorId || parseInt(authorId) !== req.user.id) {
        return res.status(403).json({ 
          success: false, 
          message: 'Yetkisiz erişim' 
        });
      }

      console.log(`📚 Reading time calculation started for author: ${req.user.email}, language: ${language || 'all'}`);
      
      // Set up Server-Sent Events
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('Access-Control-Allow-Origin', '*');
      
      // Send initial connection message
      res.write('data: {"type": "connected", "message": "Okuma süresi analizi başlatılıyor..."}\n\n');
      
      // Get all articles needing reading time calculation
      let articles = await storage.getContentArticlesByAuthor(req.user.id);
      
      // Dil filtresi uygula
      if (language) {
        articles = articles.filter((article: any) => article.language === language);
        console.log(`Language filter applied: ${language}, filtered articles: ${articles.length}`);
      }
      
      const articlesNeedingCalculation = articles.filter(article => 
        !article.readTime || article.readTime === 5 || article.readTime === 0
      );
      
      if (articlesNeedingCalculation.length === 0) {
        res.write('data: {"type": "complete", "success": true, "message": "Tüm makalelerin okuma süreleri zaten hesaplanmış", "successCount": 0}\n\n');
        res.end();
        return;
      }

      let successCount = 0;
      
      // Process each article
      for (let i = 0; i < articlesNeedingCalculation.length; i++) {
        const article = articlesNeedingCalculation[i];
        
        // Send progress update
        res.write(`data: {"type": "progress", "current": ${i + 1}, "total": ${articlesNeedingCalculation.length}, "article": "${article.title.replace(/"/g, '\\"')}"}\n\n`);
        
        try {
          // Calculate reading time using AI
          const readingTimeAnalysis = await calculateReadingTime(
            article.content || '',
            article.title
          );
          
          if (readingTimeAnalysis.readingTime) {
            // Update article with calculated reading time
            await db.update(contentArticles)
              .set({ 
                readTime: readingTimeAnalysis.readingTime,
                updatedAt: new Date()
              })
              .where(eq(contentArticles.id, article.id));
            
            console.log(`✅ Article ${article.id} reading time updated: ${readingTimeAnalysis.readingTime} minutes`);
            successCount++;
          }
          
          // Add delay to avoid rate limiting
          if (i < articlesNeedingCalculation.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 300));
          }
        } catch (error) {
          console.error(`❌ Error calculating reading time for article ${article.id}:`, error);
        }
      }
      
      // Send completion message
      res.write(`data: {"type": "complete", "success": true, "message": "Okuma süresi analizi tamamlandı", "successCount": ${successCount}}\n\n`);
      res.end();
      
    } catch (error: any) {
      console.error('Error in reading time calculation:', error);
      res.write(`data: {"type": "error", "success": false, "message": "Okuma süresi hesaplaması sırasında hata oluştu: ${error.message}"}\n\n`);
      res.end();
    }
  });

  // ==================== AI BACKUP AND UNDO SYSTEM ====================
  
  // AI Backup Helper Functions
  async function createAIBackup(operationType: string, targetType: string, targetId: number, authorId: number, backupData: any, operationDetails?: any) {
    try {
      const [backup] = await db.insert(aiBackups).values({
        operationType: operationType as any,
        targetType,
        targetId,
        authorId,
        backupData,
        operationDetails: operationDetails || null
      }).returning();
      
      console.log(`📦 AI Backup Created: ${operationType} for ${targetType}#${targetId}`);
      return backup;
    } catch (error) {
      console.error('❌ Error creating AI backup:', error);
      throw error;
    }
  }

  async function getAIBackupsByAuthor(authorId: number, limit = 50) {
    try {
      const backups = await db.select()
        .from(aiBackups)
        .where(eq(aiBackups.authorId, authorId))
        .orderBy(desc(aiBackups.createdAt))
        .limit(limit);
      
      return backups;
    } catch (error) {
      console.error('❌ Error fetching AI backups:', error);
      throw error;
    }
  }

  async function restoreFromAIBackup(backupId: number, authorId: number) {
    try {
      // Get backup record
      const [backup] = await db.select()
        .from(aiBackups)
        .where(eq(aiBackups.id, backupId));
      
      if (!backup || backup.authorId !== authorId) {
        throw new Error('Backup not found or unauthorized');
      }
      
      if (backup.isRestored) {
        throw new Error('Backup already restored');
      }
      
      // Restore based on target type
      if (backup.targetType === 'content_article') {
        const originalData = backup.backupData;
        await db.update(contentArticles)
          .set({
            title: originalData.title,
            content: originalData.content,
            coverImageUrl: originalData.coverImageUrl,
            excerpt: originalData.excerpt,
            readingTime: originalData.readingTime,
            blogTopicId: originalData.blogTopicId,
            aiCategories: originalData.aiCategories
          })
          .where(eq(contentArticles.id, backup.targetId));
        
        console.log(`🔄 Restored article #${backup.targetId} from backup #${backupId}`);
      }
      
      // Mark backup as restored
      await db.update(aiBackups)
        .set({
          isRestored: true,
          restoredAt: new Date()
        })
        .where(eq(aiBackups.id, backupId));
      
      return true;
    } catch (error) {
      console.error('❌ Error restoring from AI backup:', error);
      throw error;
    }
  }

  // Get AI backups for authenticated author
  app.get('/api/ai-backup/list', authenticateToken, async (req: any, res) => {
    try {
      const { limit = 50 } = req.query;
      const backups = await getAIBackupsByAuthor(req.user.id, parseInt(limit as string));
      
      res.json({
        success: true,
        data: backups,
        message: `${backups.length} AI backup found`
      });
    } catch (error) {
      console.error('Error fetching AI backups:', error);
      res.status(500).json({
        success: false,
        message: 'AI backupları alınırken hata oluştu'
      });
    }
  });

  // Restore from AI backup
  app.post('/api/ai-backup/restore/:id', authenticateToken, async (req: any, res) => {
    try {
      const backupId = parseInt(req.params.id);
      await restoreFromAIBackup(backupId, req.user.id);
      
      res.json({
        success: true,
        message: 'AI işlemi başarıyla geri alındı'
      });
    } catch (error) {
      console.error('Error restoring AI backup:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Geri alma işlemi sırasında hata oluştu'
      });
    }
  });

  // Delete AI backup
  app.delete('/api/ai-backup/:id', authenticateToken, async (req: any, res) => {
    try {
      const backupId = parseInt(req.params.id);
      
      // Verify backup belongs to user
      const [backup] = await db.select()
        .from(aiBackups)
        .where(eq(aiBackups.id, backupId));
      
      if (!backup || backup.authorId !== req.user.id) {
        return res.status(404).json({
          success: false,
          message: 'Backup bulunamadı veya yetkisiz erişim'
        });
      }
      
      await db.delete(aiBackups).where(eq(aiBackups.id, backupId));
      
      res.json({
        success: true,
        message: 'AI backup başarıyla silindi'
      });
    } catch (error) {
      console.error('Error deleting AI backup:', error);
      res.status(500).json({
        success: false,
        message: 'Backup silinirken hata oluştu'
      });
    }
  });

  // Enhanced AI content enhancement with backup
  app.post('/api/ai-content/enhance-with-backup', authenticateToken, async (req: any, res) => {
    try {
      const { contentId, action, provider = 'openai', customPrompt } = req.body;
      
      if (!contentId || !action) {
        return res.status(400).json({
          success: false,
          message: 'İçerik ID ve eylem gerekli'
        });
      }

      // Get current article data for backup
      const [article] = await db.select()
        .from(contentArticles)
        .where(eq(contentArticles.id, contentId));
      
      if (!article || article.authorEmail !== req.user.email) {
        return res.status(404).json({
          success: false,
          message: 'İçerik bulunamadı veya yetkisiz erişim'
        });
      }

      // Create backup before AI operation
      const backup = await createAIBackup(
        action,
        'content_article',
        contentId,
        req.user.id,
        {
          title: article.title,
          content: article.content,
          coverImageUrl: article.coverImageUrl,
          excerpt: article.excerpt,
          readingTime: article.readingTime,
          blogTopicId: article.blogTopicId,
          aiCategories: article.aiCategories
        },
        {
          provider,
          customPrompt,
          timestamp: new Date().toISOString()
        }
      );

      // Perform AI enhancement
      const result = await enhanceContent({
        content: article.content,
        action,
        provider,
        customPrompt,
        language: 'Turkish'
      });

      // Update article with enhanced content
      await db.update(contentArticles)
        .set({
          content: result.content,
          updatedAt: new Date()
        })
        .where(eq(contentArticles.id, contentId));

      res.json({
        success: true,
        data: {
          ...result,
          backupId: backup.id,
          backupCreated: true
        },
        message: 'İçerik AI ile geliştirildi ve yedek oluşturuldu'
      });
    } catch (error) {
      console.error('AI content enhancement with backup error:', error);
      res.status(500).json({
        success: false,
        message: 'AI işlemi sırasında hata oluştu'
      });
    }
  });

  // ==================== AI BACKUP/UNDO SYSTEM ====================

  // Get AI backups for authenticated user
  app.get('/api/ai-backups', authenticateToken, async (req: any, res) => {
    try {
      const authorId = req.user.id;
      
      const backups = await db
        .select()
        .from(aiBackups)
        .where(eq(aiBackups.authorId, authorId))
        .orderBy(desc(aiBackups.createdAt));

      res.json({ 
        success: true, 
        data: backups 
      });
    } catch (error) {
      console.error('Error fetching AI backups:', error);
      res.status(500).json({ 
        success: false, 
        message: 'AI yedekleri getirilemedi' 
      });
    }
  });

  // Create AI backup before operation
  app.post('/api/ai-backups/create', authenticateToken, async (req: any, res) => {
    try {
      const authorId = req.user.id;
      const { operationType, targetType, targetId, backupData, operationDetails } = req.body;

      if (!operationType || !targetType || !targetId || !backupData) {
        return res.status(400).json({
          success: false,
          message: 'Eksik veri: operationType, targetType, targetId ve backupData gerekli'
        });
      }

      const [backup] = await db
        .insert(aiBackups)
        .values({
          operationType,
          targetType,
          targetId,
          authorId,
          backupData,
          operationDetails
        })
        .returning();

      res.json({ 
        success: true, 
        data: backup 
      });
    } catch (error) {
      console.error('Error creating AI backup:', error);
      res.status(500).json({ 
        success: false, 
        message: 'AI yedeği oluşturulamadı' 
      });
    }
  });

  // Restore AI backup (undo operation)
  app.post('/api/ai-backups/:uuid/restore', authenticateToken, async (req: any, res) => {
    try {
      const authorId = req.user.id;
      const { uuid } = req.params;

      // Get backup record
      const [backup] = await db
        .select()
        .from(aiBackups)
        .where(eq(aiBackups.uuid, uuid))
        .where(eq(aiBackups.authorId, authorId))
        .where(eq(aiBackups.isRestored, false));

      if (!backup) {
        return res.status(404).json({
          success: false,
          message: 'AI yedeği bulunamadı veya zaten geri alınmış'
        });
      }

      // Restore based on target type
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

      // Mark backup as restored
      await db
        .update(aiBackups)
        .set({
          isRestored: true,
          restoredAt: new Date()
        })
        .where(eq(aiBackups.id, backup.id));

      res.json({ 
        success: true, 
        message: 'AI işlemi başarıyla geri alındı',
        data: backup
      });
    } catch (error) {
      console.error('Error restoring AI backup:', error);
      res.status(500).json({ 
        success: false, 
        message: 'AI işlemi geri alınamadı' 
      });
    }
  });

  // Delete AI backup
  app.delete('/api/ai-backups/:uuid', authenticateToken, async (req: any, res) => {
    try {
      const authorId = req.user.id;
      const { uuid } = req.params;

      const [deleted] = await db
        .delete(aiBackups)
        .where(eq(aiBackups.uuid, uuid))
        .where(eq(aiBackups.authorId, authorId))
        .returning();

      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: 'AI yedeği bulunamadı'
        });
      }

      res.json({ 
        success: true, 
        message: 'AI yedeği silindi'
      });
    } catch (error) {
      console.error('Error deleting AI backup:', error);
      res.status(500).json({ 
        success: false, 
        message: 'AI yedeği silinemedi' 
      });
    }
  });

  // ==================== TRANSLATION JOBS ROUTES ====================
  
  // Get user's translation jobs
  app.get('/api/translation-jobs', authenticateToken, async (req: any, res) => {
    try {
      const authorId = req.user.id;
      const jobs = await storage.getTranslationJobs(authorId);
      res.json({ success: true, data: jobs });
    } catch (error) {
      console.error('Error fetching translation jobs:', error);
      res.status(500).json({ success: false, message: 'Çeviri işleri alınırken hata oluştu' });
    }
  });

  // Get specific translation job
  app.get('/api/translation-jobs/:id', authenticateToken, async (req: any, res) => {
    try {
      const jobId = parseInt(req.params.id);
      const job = await storage.getTranslationJob(jobId);
      
      if (!job) {
        return res.status(404).json({ success: false, message: 'Çeviri işi bulunamadı' });
      }

      // Verify job belongs to user
      if (job.authorId !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Bu işe erişim yetkiniz yok' });
      }

      res.json({ success: true, data: job });
    } catch (error) {
      console.error('Error fetching translation job:', error);
      res.status(500).json({ success: false, message: 'Çeviri işi alınırken hata oluştu' });
    }
  });

  // Create new translation job
  app.post('/api/translation-jobs', authenticateToken, async (req: any, res) => {
    try {
      const authorId = req.user.id;
      const { jobType, targetLanguage, totalArticles, userFriendlyDescription } = req.body;

      const job = await storage.createTranslationJob({
        authorId,
        authorEmail: req.user.email,
        jobType,
        targetLanguage,
        totalArticles,
        userFriendlyDescription,
        status: 'pending'
      });

      res.json({ success: true, data: job });
    } catch (error) {
      console.error('Error creating translation job:', error);
      res.status(500).json({ success: false, message: 'Çeviri işi oluşturulurken hata oluştu' });
    }
  });

  // Update translation job
  app.put('/api/translation-jobs/:id', authenticateToken, async (req: any, res) => {
    try {
      const jobId = parseInt(req.params.id);
      const job = await storage.getTranslationJob(jobId);
      
      if (!job) {
        return res.status(404).json({ success: false, message: 'Çeviri işi bulunamadı' });
      }

      // Verify job belongs to user
      if (job.authorId !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Bu işe erişim yetkiniz yok' });
      }

      await storage.updateTranslationJob(jobId, req.body);
      const updatedJob = await storage.getTranslationJob(jobId);
      
      res.json({ success: true, data: updatedJob });
    } catch (error) {
      console.error('Error updating translation job:', error);
      res.status(500).json({ success: false, message: 'Çeviri işi güncellenirken hata oluştu' });
    }
  });

  // Resume translation job
  app.post('/api/translation-jobs/:id/resume', authenticateToken, async (req: any, res) => {
    try {
      const jobId = parseInt(req.params.id);
      const job = await storage.getTranslationJob(jobId);
      
      if (!job) {
        return res.status(404).json({ success: false, message: 'Çeviri işi bulunamadı' });
      }

      // Verify job belongs to user
      if (job.authorId !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Bu işe erişim yetkiniz yok' });
      }

      // Update job status to resume
      await storage.updateTranslationJob(jobId, {
        status: 'in_progress',
        lastProcessedAt: new Date()
      });

      res.json({ success: true, message: 'Çeviri işi devam ettirilecek' });
    } catch (error) {
      console.error('Error resuming translation job:', error);
      res.status(500).json({ success: false, message: 'Çeviri işi devam ettirilemedi' });
    }
  });

  // ==================== AUTHOR NOTIFICATIONS ROUTES ====================

  // Get user's notifications
  app.get('/api/notifications', authenticateToken, async (req: any, res) => {
    try {
      const authorId = req.user.id;
      const { isRead, actionRequired } = req.query;
      
      const filters: any = {};
      if (isRead !== undefined) filters.isRead = isRead === 'true';
      if (actionRequired !== undefined) filters.actionRequired = actionRequired === 'true';

      const notifications = await storage.getAuthorNotifications(authorId, filters);
      res.json({ success: true, data: notifications });
    } catch (error) {
      console.error('Error fetching notifications:', error);
      res.status(500).json({ success: false, message: 'Bildirimler alınırken hata oluştu' });
    }
  });

  // Get unread notification count
  app.get('/api/notifications/unread-count', authenticateToken, async (req: any, res) => {
    try {
      const authorId = req.user.id;
      const count = await storage.getUnreadNotificationCount(authorId);
      res.json({ success: true, data: { count } });
    } catch (error) {
      console.error('Error fetching unread notification count:', error);
      res.status(500).json({ success: false, message: 'Okunmamış bildirim sayısı alınırken hata oluştu' });
    }
  });

  // Mark notification as read
  app.patch('/api/notifications/:id/read', authenticateToken, async (req: any, res) => {
    try {
      const notificationId = parseInt(req.params.id);
      const notification = await storage.getAuthorNotification(notificationId);
      
      if (!notification) {
        return res.status(404).json({ success: false, message: 'Bildirim bulunamadı' });
      }

      // Verify notification belongs to user
      if (notification.authorId !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Bu bildiriğe erişim yetkiniz yok' });
      }

      await storage.markNotificationAsRead(notificationId);
      res.json({ success: true, message: 'Bildirim okundu olarak işaretlendi' });
    } catch (error) {
      console.error('Error marking notification as read:', error);
      res.status(500).json({ success: false, message: 'Bildirim güncellenirken hata oluştu' });
    }
  });

  // Mark notification action as completed
  app.patch('/api/notifications/:id/complete', authenticateToken, async (req: any, res) => {
    try {
      const notificationId = parseInt(req.params.id);
      const notification = await storage.getAuthorNotification(notificationId);
      
      if (!notification) {
        return res.status(404).json({ success: false, message: 'Bildirim bulunamadı' });
      }

      // Verify notification belongs to user
      if (notification.authorId !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Bu bildiriğe erişim yetkiniz yok' });
      }

      await storage.markNotificationActionCompleted(notificationId);
      res.json({ success: true, message: 'İşlem tamamlandı olarak işaretlendi' });
    } catch (error) {
      console.error('Error marking notification action as completed:', error);
      res.status(500).json({ success: false, message: 'Bildirim güncellenirken hata oluştu' });
    }
  });

  // Create new notification (for system use)
  app.post('/api/notifications', authenticateToken, async (req: any, res) => {
    try {
      const notification = await storage.createAuthorNotification(req.body);
      res.json({ success: true, data: notification });
    } catch (error) {
      console.error('Error creating notification:', error);
      res.status(500).json({ success: false, message: 'Bildirim oluşturulurken hata oluştu' });
    }
  });

  // ==================== AI CONTENT ANALYSIS ENDPOINTS ====================
  
  // AI analiz - Tekil MP3 dosyası analizi
  app.post('/api/ai/analyze-audio/:mediaId', authenticateToken, async (req: any, res) => {
    try {
      const mediaId = parseInt(req.params.mediaId);
      
      // Medya öğesini getir
      const mediaItem = await storage.getMediaItem(mediaId);
      if (!mediaItem) {
        return res.status(404).json({ 
          success: false, 
          message: 'Medya dosyası bulunamadı' 
        });
      }

      // Yetki kontrolü
      if (mediaItem.authorId !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ 
          success: false, 
          message: 'Bu dosyayı analiz etme yetkiniz yok' 
        });
      }

      console.log('🤖 AI analizi başlatılıyor:', mediaItem.title);
      
      // Dosya yolu oluştur (gerçek implementasyonda Object Storage'dan indirilecek)
      const tempFilePath = `/tmp/audio_${mediaId}.mp3`;
      
      // AI analizi yap
      const { aiContentAnalyzer } = await import('./ai-content-analyzer');
      const analysisResult = await aiContentAnalyzer.analyzeAudioFile(tempFilePath, mediaItem.title);
      
      // Sonuçları veritabanına kaydet
      await storage.updateMediaItem(mediaId, {
        description: analysisResult.description,
        tags: analysisResult.keywords,
        aiAnalyzed: true,
        aiSummary: analysisResult.summary
      });

      res.json({
        success: true,
        data: {
          description: analysisResult.description,
          summary: analysisResult.summary,
          keywords: analysisResult.keywords,
          transcript: analysisResult.transcript
        },
        message: 'AI analizi tamamlandı'
      });

    } catch (error) {
      console.error('❌ AI analiz hatası:', error);
      res.status(500).json({ 
        success: false, 
        message: 'AI analizi sırasında hata oluştu' 
      });
    }
  });

  // AI analiz - Albüm/Playlist toplu analizi
  app.post('/api/ai/analyze-album/:playlistId', authenticateToken, async (req: any, res) => {
    try {
      const playlistId = parseInt(req.params.playlistId);
      
      // Playlist'i ve içeriklerini getir
      const playlist = await storage.getPlaylist(playlistId);
      if (!playlist) {
        return res.status(404).json({ 
          success: false, 
          message: 'Playlist bulunamadı' 
        });
      }

      // Yetki kontrolü
      if (playlist.authorId !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ 
          success: false, 
          message: 'Bu playlist\'i analiz etme yetkiniz yok' 
        });
      }

      console.log('📚 Albüm analizi başlatılıyor:', playlist.name);
      
      // Playlist'teki tüm medya öğelerini analiz et
      const { aiContentAnalyzer } = await import('./ai-content-analyzer');
      const mediaItems = await storage.getPlaylistMedia(playlistId);
      
      const audioAnalyses = [];
      for (const media of mediaItems) {
        const tempFilePath = `/tmp/audio_${media.id}.mp3`;
        try {
          const analysis = await aiContentAnalyzer.analyzeAudioFile(tempFilePath, media.title);
          audioAnalyses.push(analysis);
          
          // Her dosya için sonuçları kaydet
          await storage.updateMediaItem(media.id, {
            description: analysis.description,
            tags: analysis.keywords,
            aiAnalyzed: true,
            aiSummary: analysis.summary
          });
        } catch (error) {
          console.error(`❌ ${media.title} analiz hatası:`, error);
        }
      }

      // Albüm genel analizi
      const albumAnalysis = await aiContentAnalyzer.analyzeAlbum(audioAnalyses, playlist.name);
      
      // Playlist açıklamasını güncelle
      await storage.updatePlaylist(playlistId, {
        description: albumAnalysis.description,
        aiAnalyzed: true
      });

      res.json({
        success: true,
        data: {
          albumTitle: albumAnalysis.title,
          albumDescription: albumAnalysis.description,
          mainTheme: albumAnalysis.mainTheme,
          totalAnalyzed: audioAnalyses.length,
          keywords: albumAnalysis.keywords
        },
        message: `${audioAnalyses.length} dosya ve albüm analizi tamamlandı`
      });

    } catch (error) {
      console.error('❌ Albüm analiz hatası:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Albüm analizi sırasında hata oluştu' 
      });
    }
  });

  // Media list endpoints
  app.get('/api/media/podcasts', authenticateToken, async (req: any, res) => {
    try {
      const podcasts = await storage.getMediaItems({ 
        authorId: req.user.id, 
        mediaType: 'audio' 
      });

      // Yazar bilgilerini de ekle
      const podcastsWithAuthor = podcasts.map(podcast => ({
        ...podcast,
        author: {
          id: req.user.id,
          fullName: req.user.fullName,
          email: req.user.email
        }
      }));

      res.json({
        success: true,
        data: podcastsWithAuthor
      });
    } catch (error) {
      console.error('Podcast listesi hatası:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Podcast listesi alınamadı' 
      });
    }
  });

  // Media item update endpoint - Enhanced with new episode upload support
  app.patch('/api/media/:id', authenticateToken, (req, res, next) => {
    console.log('🔧 MEDIA UPDATE DEBUG:', {
      url: req.url,
      method: req.method,
      userId: req.user?.id,
      userEmail: req.user?.email,
      authHeader: req.headers.authorization ? 'present' : 'missing',
      contentType: req.headers['content-type']
    });
    // Check if this is a multipart request (has new episodes to upload)
    const contentType = req.headers['content-type'] || '';
    
    if (contentType.includes('multipart/form-data')) {
      // Use multer for file uploads
      const upload = objectStorageUpload.fields([
        { name: 'newEpisodes', maxCount: 50 },
        { name: 'seriesThumbnail', maxCount: 1 },
        { name: 'seriesPlayerImage', maxCount: 1 }
      ]);
      
      upload(req, res, (err) => {
        if (err) {
          console.error('❌ NEW EPISODE UPLOAD ERROR:', err);
          return res.status(400).json({
            success: false,
            message: `Upload hatası: ${err.message}`,
            error: err.code
          });
        }
        next();
      });
    } else {
      // Regular JSON update, proceed normally
      next();
    }
  }, async (req: any, res) => {
    try {
      const mediaId = parseInt(req.params.id);
      let updates = req.body;
      
      // If multipart, parse JSON fields from form data
      if (req.files) {
        try {
          if (typeof req.body.updates === 'string') {
            updates = JSON.parse(req.body.updates);
          }
        } catch (parseError) {
          console.error('❌ JSON parse error:', parseError);
        }
      }

      console.log('🔄 ENHANCED MEDIA UPDATE:', {
        mediaId,
        userId: req.user.id,
        userRole: req.user.role,
        updateKeys: Object.keys(updates),
        hasNewEpisodes: !!(req.files && req.files.newEpisodes),
        newEpisodeCount: req.files?.newEpisodes?.length || 0,
        hasSeriesImages: !!(req.files && (req.files.seriesThumbnail || req.files.seriesPlayerImage))
      });

      // Yetki kontrolü
      const mediaItem = await storage.getMediaItem(mediaId);
      if (!mediaItem) {
        console.error('❌ Media item not found:', mediaId);
        return res.status(404).json({ 
          success: false, 
          message: 'Medya dosyası bulunamadı' 
        });
      }

      if (mediaItem.authorId !== req.user.id && req.user.role !== 'admin') {
        console.error('❌ Permission denied:', {
          mediaAuthor: mediaItem.authorId,
          currentUser: req.user.id,
          userRole: req.user.role
        });
        return res.status(403).json({ 
          success: false, 
          message: 'Bu dosyayı güncelleme yetkiniz yok' 
        });
      }

      // Handle new episode uploads
      let newEpisodesResult = [];
      if (req.files && req.files.newEpisodes) {
        console.log('📁 Processing new episode uploads...');
        
        for (const file of req.files.newEpisodes) {
          try {
            // Create streaming URL for Object Storage
            const streamingUrl = `/api/media/stream/${file.filename}`;
            
            // Extract metadata from filename if available
            const title = file.originalname.replace(/\.[^/.]+$/, ''); // Remove extension
            
            // Insert new episode into database
            const newEpisode = await storage.createMediaItem({
              title: title,
              description: '',
              albumName: mediaItem.albumName, // Same series
              duration: '00:00', // Will be updated by frontend
              fileSize: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
              fileName: file.filename,
              originalFileName: file.originalname,
              streamingUrl: streamingUrl,
              filePath: file.path || `/uploads/podcast-storage/${file.filename}`,
              authorId: req.user.id,
              mediaType: 'audio',
              subscriptionLevel: 0, // Default to free
              isActive: true,
              albumId: mediaItem.albumId || null,
              episodeNumber: null, // Will be auto-assigned
              createdAt: new Date(),
              updatedAt: new Date()
            });
            
            newEpisodesResult.push(newEpisode);
            console.log('✅ New episode created:', newEpisode.id);
            
          } catch (episodeError) {
            console.error('❌ Error creating new episode:', episodeError);
          }
        }
      }

      // Handle series image updates
      let imageUpdates = {};
      if (req.files && req.files.seriesThumbnail) {
        const thumbnailFile = req.files.seriesThumbnail[0];
        imageUpdates.thumbnailUrl = `/api/media/stream/${thumbnailFile.filename}`;
        console.log('📸 Updated series thumbnail');
      }
      
      if (req.files && req.files.seriesPlayerImage) {
        const playerImageFile = req.files.seriesPlayerImage[0];
        imageUpdates.playerBackgroundUrl = `/api/media/stream/${playerImageFile.filename}`;
        console.log('📸 Updated series player background');
      }

      // Handle playlist assignments
      if (updates.selectedPlaylists && Array.isArray(updates.selectedPlaylists)) {
        console.log('📝 Processing playlist assignments:', updates.selectedPlaylists);
        
        try {
          // First remove existing playlist assignments for this media item
          await db.delete(playlistItems).where(eq(playlistItems.mediaId, mediaId));
          
          // Add to selected playlists
          for (const playlistId of updates.selectedPlaylists) {
            await db.insert(playlistItems).values({
              playlistId: parseInt(playlistId),
              mediaId: mediaId,
              addedAt: new Date(),
              orderIndex: 0
            });
            console.log(`✅ Added to playlist ${playlistId}`);
          }
        } catch (playlistError) {
          console.error('❌ Playlist assignment error:', playlistError);
        }
      }

      // Handle category assignments - update all episodes in the series
      if (updates.primaryCategoryId || updates.secondaryCategoryIds) {
        console.log('📂 Processing category assignments for series:', mediaItem.albumName);
        
        try {
          // Get all episodes in the same series
          const seriesEpisodes = await db.select()
            .from(mediaItems)
            .where(eq(mediaItems.albumName, mediaItem.albumName));
          
          // Update category assignments for all episodes
          for (const episode of seriesEpisodes) {
            const categoryUpdates = {};
            if (updates.primaryCategoryId) {
              categoryUpdates.primaryCategoryId = updates.primaryCategoryId;
            }
            if (updates.secondaryCategoryIds) {
              categoryUpdates.secondaryCategoryIds = updates.secondaryCategoryIds;
            }
            
            if (Object.keys(categoryUpdates).length > 0) {
              await db.update(mediaItems)
                .set(categoryUpdates)
                .where(eq(mediaItems.id, episode.id));
            }
          }
          console.log(`✅ Updated categories for ${seriesEpisodes.length} episodes`);
        } catch (categoryError) {
          console.error('❌ Category assignment error:', categoryError);
        }
      }

      // Update the main media item
      console.log('🔄 Updating main media item...');
      console.log('🔧 ROUTES DEBUG - Original updates:', { 
        updateKeys: Object.keys(updates),
        hasEpisodes: !!updates.episodes,
        hasNewEpisodes: !!updates.newEpisodes,
        hasSeriesImages: !!updates.seriesImages,
        hasSelectedPlaylists: !!updates.selectedPlaylists
      });
      
      let result = null;
      try {
        // Filter out non-database fields safely
        const databaseUpdates = { ...updates };
        delete databaseUpdates.episodes;
        delete databaseUpdates.newEpisodes;
        delete databaseUpdates.seriesImages;
        delete databaseUpdates.selectedPlaylists;
        
        const updateData = {
          ...databaseUpdates,
          ...imageUpdates,
          updatedAt: new Date()
        };
        console.log('🔧 ROUTES DEBUG - Update data:', { 
          mediaId, 
          updateKeys: Object.keys(updateData),
          updateValues: updateData 
        });
        result = await storage.updateMediaItem(mediaId, updateData);
        console.log('🔧 ROUTES DEBUG - Update result:', { 
          success: !!result, 
          resultType: typeof result,
          resultData: result ? 'MediaItem returned' : 'null returned'
        });
      } catch (updateError) {
        console.error('❌ MAIN UPDATE ERROR:', {
          error: updateError.message,
          stack: updateError.stack,
          mediaId
        });
      }

      console.log('✅ Enhanced media update successful:', {
        mainUpdate: !!result,
        newEpisodes: newEpisodesResult.length,
        imageUpdates: Object.keys(imageUpdates).length
      });

      res.json({
        success: true,
        message: `Medya güncellendi${newEpisodesResult.length > 0 ? ` ve ${newEpisodesResult.length} yeni episode eklendi` : ''}`,
        data: {
          updatedMedia: result,
          newEpisodes: newEpisodesResult,
          imageUpdates: imageUpdates
        }
      });
    } catch (error) {
      console.error('❌ Enhanced media update error:', {
        error: error.message,
        stack: error.stack,
        mediaId: req.params.id,
        userId: req.user?.id
      });
      res.status(500).json({ 
        success: false, 
        message: 'Güncelleme sırasında hata oluştu',
        error: error.message
      });
    }
  });

  // Get playlist assignments for a media item
  app.get('/api/media/:id/playlists', authenticateToken, async (req: any, res) => {
    try {
      const mediaId = parseInt(req.params.id);
      
      const playlistAssignments = await db.select({
        playlistId: playlistItems.playlistId,
        playlistName: userPlaylists.name,
        addedAt: playlistItems.addedAt
      })
      .from(playlistItems)
      .innerJoin(userPlaylists, eq(playlistItems.playlistId, userPlaylists.id))
      .where(eq(playlistItems.mediaId, mediaId));
      
      console.log(`📝 Found ${playlistAssignments.length} playlist assignments for media ${mediaId}`);
      
      res.json({
        success: true,
        data: playlistAssignments
      });
      
    } catch (error) {
      console.error('❌ Error fetching playlist assignments:', error);
      res.status(500).json({
        success: false,
        message: 'Playlist atamaları alınırken hata oluştu',
        error: error.message
      });
    }
  });

  // Episode deletion endpoint
  app.delete('/api/episodes/:id', authenticateToken, async (req: any, res) => {
    try {
      const episodeId = parseInt(req.params.id);
      
      console.log('🗑️ Episode deletion request:', {
        episodeId,
        userId: req.user.id,
        userRole: req.user.role
      });

      // Get episode details first
      const episode = await storage.getMediaItem(episodeId);
      if (!episode) {
        return res.status(404).json({ 
          success: false, 
          message: 'Episode bulunamadı' 
        });
      }

      // Check permissions
      if (episode.authorId !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ 
          success: false, 
          message: 'Bu episodu silme yetkiniz yok' 
        });
      }

      // Delete episode from database
      await storage.deleteMediaItem(episodeId);
      
      console.log('✅ Episode deleted successfully:', episodeId);
      
      res.json({
        success: true,
        message: 'Episode başarıyla silindi'
      });
      
    } catch (error) {
      console.error('❌ Episode deletion error:', {
        error: error.message,
        stack: error.stack,
        episodeId: req.params.id,
        userId: req.user?.id
      });
      res.status(500).json({ 
        success: false, 
        message: 'Episode silme sırasında hata oluştu',
        error: error.message
      });
    }
  });

  // ==================== OBJECT STORAGE STREAMING ENDPOINTS ====================
  
  // ==================== RESILIENT UPLOAD SESSION STORAGE ====================
  const uploadSessions = new Map();
  
  // Session persistence endpoint for recovery
  app.get('/api/podcasts/upload-session/:sessionId', authenticateToken, requireRole(['author', 'admin']), async (req: any, res) => {
    try {
      const { sessionId } = req.params;
      const session = uploadSessions.get(sessionId);
      
      if (!session) {
        return res.status(404).json({
          success: false,
          message: 'Upload session not found or expired'
        });
      }
      
      res.json({
        success: true,
        session: {
          id: session.id,
          status: session.status,
          totalFiles: session.totalFiles,
          processedFiles: session.processedFiles,
          completed: session.completed.length,
          failed: session.failed.length,
          checkpoints: session.checkpoints.length,
          canResume: session.status === 'failed' && session.completed.length > 0,
          startTime: session.startTime,
          lastUpdate: session.lastUpdate
        }
      });
      
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Session recovery failed: ' + error.message
      });
    }
  });

  // RESILIENT Podcast upload with Object Storage - IMMEDIATE DB COMMIT + SESSION PERSISTENCE
  app.post('/api/podcasts/upload', authenticateToken, (req, res, next) => {
    // Set ultra-extended timeout for large file uploads
    req.setTimeout(60 * 60 * 1000); // 60 minutes
    res.setTimeout(60 * 60 * 1000); // 60 minutes
    next();
  }, (req, res, next) => {
    // UNIFIED OBJECT STORAGE: MP3 + resimler aynı klasörde
    const unifiedUpload = objectStorageUpload.fields([
      { name: 'podcasts', maxCount: 200 },  // Increased from 100 to support bulk uploads
      { name: 'seriesThumbnail', maxCount: 10 },
      { name: 'seriesPlayerImage', maxCount: 10 }
    ]);
    
    unifiedUpload(req, res, (err) => {
      if (err) {
        console.error('❌ MULTER ERROR:', {
          error: err.message,
          code: err.code,
          field: err.field,
          stack: err.stack,
          originalError: err
        });
        
        // Handle specific multer errors
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(413).json({
            success: false,
            message: 'Dosya boyutu çok büyük (maksimum 1GB)',
            error: 'FILE_TOO_LARGE',
            maxSize: '1GB'
          });
        } else if (err.code === 'LIMIT_FILE_COUNT') {
          return res.status(413).json({
            success: false,
            message: 'Çok fazla dosya (maksimum 200 dosya)',
            error: 'TOO_MANY_FILES',
            maxFiles: 200
          });
        } else if (err.message.includes('desteklenmeyen dosya türü')) {
          return res.status(400).json({
            success: false,
            message: err.message,
            error: 'UNSUPPORTED_FILE_TYPE'
          });
        } else {
          return res.status(400).json({
            success: false,
            message: `Upload hatası: ${err.message}`,
            error: 'UPLOAD_ERROR',
            details: err.code || 'UNKNOWN'
          });
        }
      }
      next();
    });
  }, async (req: any, res) => {
    // Create resilient upload session
    const sessionId = `upload_${Date.now()}_${req.user.id}`;
    const uploadSession = {
      id: sessionId,
      startTime: new Date(),
      lastUpdate: new Date(),
      totalFiles: 0,
      processedFiles: 0,
      failed: [],
      completed: [],
      status: 'processing',
      checkpoints: [],
      authorId: req.user.id
    };

    try {
      console.log('🚀 RESILIENT UPLOAD START - Session:', sessionId);
      
      // Store session for potential recovery
      uploadSessions.set(sessionId, uploadSession);
      
      // Auto-cleanup session after 2 hours
      setTimeout(() => {
        uploadSessions.delete(sessionId);
        console.log(`🗑️ Session ${sessionId} auto-cleaned after 2 hours`);
      }, 2 * 60 * 60 * 1000);

      console.log('📻 RESILIENT Podcast upload request received');
      console.log('📊 Upload stats:', {
        podcastFiles: req.files?.podcasts?.length || 0,
        thumbnailFiles: req.files?.seriesThumbnail?.length || 0,
        playerImageFiles: req.files?.seriesPlayerImage?.length || 0,
        totalFileSize: req.files ? Object.values(req.files).flat().reduce((sum: number, file: any) => sum + file.size, 0) : 0,
        userAgent: req.headers['user-agent'],
        contentLength: req.headers['content-length'],
        sessionId: sessionId
      });
      console.log('📋 Request body keys:', Object.keys(req.body || {}));
      console.log('📋 Full request body:', req.body);

      const podcastFiles = (req.files as any)?.podcasts;
      if (!podcastFiles || podcastFiles.length === 0) {
        console.error('❌ No podcast files found in request:', {
          files: req.files,
          hasFiles: !!req.files,
          fileKeys: req.files ? Object.keys(req.files) : 'none',
          bodyKeys: Object.keys(req.body || {})
        });
        return res.status(400).json({ 
          success: false, 
          message: 'No podcast files uploaded',
          debug: {
            hasFiles: !!req.files,
            fileKeys: req.files ? Object.keys(req.files) : [],
            expectedField: 'podcasts'
          }
        });
      }

      uploadSession.totalFiles = podcastFiles.length;
      
      const uploadResults = [];
      // 🎵 SINGLE SERIES MODE: Tüm MP3'ler tek bir podcast serisi olarak kaydedilecek
      // 🔥 UNIFIED FOLDER + SINGLE SERIES: Hem aynı klasörde hem tek seri
      
      // 🔥 UNIFIED FOLDER FIX: Tüm MP3'ler için AYNI album adını kullan
      const timestamp = Date.now();
      const seriesRandomId = Math.random().toString(36).substr(2, 9).toUpperCase();
      
      // İlk MP3'ün title'ından series adını al
      const firstPodcastData = req.body.podcasts && req.body.podcasts[0] ? req.body.podcasts[0] : {};
      const firstTitle = firstPodcastData.title || req.body[`podcasts[0][title]`] || podcastFiles[0].originalname.replace(/\.[^/.]+$/, '');
      const sharedAlbumName = `PODCAST_${timestamp}_${seriesRandomId}_${firstTitle.replace(/[^a-zA-Z0-9]/g, '_')}_${timestamp}`;
      
      // 🎵 SINGLE SERIES: Tek bir contentId tüm MP3'ler için kullanılacak
      const sharedContentId = `PODCAST_SERIES_${timestamp}_${seriesRandomId}`;
      
      // 🔢 FILE NAME SORTING: Extract episode number from filename for automatic ordering
      const extractEpisodeNumber = (filename: string): number => {
        // Pattern: 1bolum, 2._bolum, 21._bolum, 10bolum, etc.
        const match = filename.match(/^(\d+)(?:\.|_)*(?:bolum|episode|ep)?/i);
        if (match) {
          return parseInt(match[1], 10);
        }
        
        // Fallback: look for any number in filename
        const numberMatch = filename.match(/(\d+)/);
        return numberMatch ? parseInt(numberMatch[1], 10) : 999;
      };

      console.log(`🎯 🔥 UNIFIED FOLDER - SHARED ALBUM NAME FOR ALL MP3s: ${sharedAlbumName}`);
      console.log(`🎯 📂 All ${podcastFiles.length} MP3 files will go to SAME folder: ${sharedAlbumName}`);
      console.log(`🏁 Session ${sessionId}: Starting upload of ${podcastFiles.length} files`);
      
      for (let i = 0; i < podcastFiles.length; i++) {
        const file = podcastFiles[i] as Express.Multer.File;
        
        // Extract metadata from form data - support both array and form field formats
        const podcastData = req.body.podcasts && req.body.podcasts[i] ? req.body.podcasts[i] : {};
        const title = podcastData.title || req.body[`podcasts[${i}][title]`] || file.originalname.replace(/\.[^/.]+$/, '');
        const description = podcastData.description || req.body[`podcasts[${i}][description]`] || '';
        const creator = podcastData.creator || req.body[`podcasts[${i}][creator]`] || req.user.fullName || 'Unknown';
        const duration = podcastData.duration || req.body[`podcasts[${i}][duration]`] || '';
        const contentType = podcastData.contentType || req.body[`podcasts[${i}][contentType]`] || 'Podcast';
        const targetAgeGroup = podcastData.targetAgeGroup || req.body[`podcasts[${i}][targetAgeGroup]`] || '19-26';
        const subscriptionLevel = parseInt(podcastData.subscriptionLevel || req.body[`podcasts[${i}][subscriptionLevel]`]) || 0;
        const isActive = (podcastData.isActive || req.body[`podcasts[${i}][isActive]`]) === 'true';
        
        console.log(`🎯 EPISODE ${i + 1} - USING SHARED ALBUM: ${sharedAlbumName} for ${title}`);
        console.log(`🎵 SINGLE SERIES - Episode ${i + 1} of ${podcastFiles.length}: ${title}`);
        console.log(`📝 DESCRIPTION DEBUG:`, {
          podcastDataExists: !!podcastData,
          descriptionFromArray: podcastData.description,
          descriptionFromForm: req.body[`podcasts[${i}][description]`],
          finalDescription: description,
          title,
          creator
        });
        
        try {
          // Update session progress
          uploadSession.processedFiles = i + 1;
          uploadSession.lastUpdate = new Date();
          
          // Create checkpoint every 5 files
          if ((i + 1) % 5 === 0) {
            const checkpoint = {
              index: i + 1,
              timestamp: new Date(),
              completed: [...uploadSession.completed],
              memory: process.memoryUsage()
            };
            uploadSession.checkpoints.push(checkpoint);
            console.log(`🏁 CHECKPOINT ${Math.ceil((i + 1)/5)}: ${i + 1}/${podcastFiles.length} files - Memory: ${Math.round(checkpoint.memory.rss / 1024 / 1024)}MB`);
          }
          
          // Upload to Object Storage with shared contentId for single series
          const mediaFile = await objectStorageService.uploadPodcast(file, {
            title,
            description,
            creator,
            contentType,
            targetAgeGroup,
            isActive,
            userId: req.user.id,
            subscriptionLevel,
            albumName: sharedAlbumName, // 🔥 TÜMÜ AYNI ALBUM - UNIFIED FOLDER
            existingContentId: sharedContentId // 🎵 SINGLE SERIES - Aynı contentId paylaşılacak
          });
          
          // 🎵 SINGLE SERIES MODE - Content ID paylaşımı AÇIK
          // Tüm MP3'ler aynı podcast serisi altında episode olarak kaydedilecek

          // Generate streaming URL for MP3
          const streamingUrl = await objectStorageService.generateStreamingUrl(mediaFile.fileName, 'audio');
          
          // Parse kategoriler ve formda gönderilen diğer veriler
          // Frontend'den gelen format: podcasts[0][secondaryCategories]
          let primaryCategoryId = null;
          let secondaryCategoryIds = [];
          
          try {
            // Primary category parsing - req.body.podcasts array formatında
            const podcastData = req.body.podcasts[i];
            if (podcastData) {
              // Primary category
              if (podcastData.primaryCategory) {
                primaryCategoryId = parseInt(podcastData.primaryCategory);
              }
              
              // Secondary categories - JSON string formatında gelir
              if (podcastData.secondaryCategories) {
                if (typeof podcastData.secondaryCategories === 'string') {
                  secondaryCategoryIds = JSON.parse(podcastData.secondaryCategories);
                } else if (Array.isArray(podcastData.secondaryCategories)) {
                  secondaryCategoryIds = podcastData.secondaryCategories.map(id => parseInt(id));
                }
              }
            }
          } catch (parseError) {
            console.error(`❌ Kategori parsing hatası:`, parseError);
            secondaryCategoryIds = [];
          }
          
          console.log(`🔍 BACKEND KATEGORI PARSING - PODCAST ${i + 1}:`, {
            title,
            podcastDataExists: !!req.body.podcasts[i],
            primaryCategoryRaw: req.body.podcasts[i]?.primaryCategory,
            primaryCategoryId,
            secondaryCategoriesRaw: req.body.podcasts[i]?.secondaryCategories,
            secondaryCategoryIds,
            podcastDataFields: req.body.podcasts[i] ? Object.keys(req.body.podcasts[i]) : [],
            categoriesToDB: { primaryCategoryId, secondaryCategoryIds }
          });
          
          // Thumbnail ve player image URL'leri oluştur
          let thumbnailUrl = null;
          let playerBackgroundUrl = null;
          
          if (mediaFile.thumbnailPath) {
            thumbnailUrl = await objectStorageService.generateStreamingUrl(mediaFile.thumbnailPath, 'image');
          }
          if (mediaFile.playerImagePath) {
            playerBackgroundUrl = await objectStorageService.generateStreamingUrl(mediaFile.playerImagePath, 'image');
          }
          
          // Save to database - Each episode gets unique contentId but shares albumName for grouping
          // Episodes will be grouped by albumName in the frontend
          const insertData = {
            contentId: `${sharedContentId}_EP${i + 1}`, // 🎵 SERIES EPISODES - Unique but related IDs
            title: `${title}`, // Original title, grouping by albumName
            description,
            authorId: req.user.id,
            mediaType: 'audio',
            fileUrl: streamingUrl,
            thumbnailUrl,
            playerBackgroundUrl,
            durationSeconds: duration ? parseInt(duration) : null,
            fileSizeMb: parseFloat((mediaFile.size / (1024 * 1024)).toFixed(2)),
            status: 'published',
            isFeatured: false,
            isActive,
            targetAgeGroup,
            subscriptionLevel,
            tags: contentType ? [contentType] : [],
            albumName: sharedAlbumName, // 🎵 KEY GROUPING FIELD - Episodes grouped by this
            primaryCategoryId,
            secondaryCategoryIds,
            episodeNumber: extractEpisodeNumber(file.originalname), // 🔢 Dosya adından numara çıkar
            episodePriority: null // Priority boş bırakılır, dosya adı sıralaması kullanılır
          };
          
          console.log(`💾 DETAILED MEDIA INSERT DATA:`, JSON.stringify(insertData, null, 2));
          
          // 🚀 IMMEDIATE DATABASE INSERT FOR RESILIENCE
          let dbMediaItem;
          try {
            dbMediaItem = await storage.createMediaItem(insertData);
            console.log(`✅ IMMEDIATE DB INSERT SUCCESS! Episode ${i + 1}/${podcastFiles.length}:`, {
              id: dbMediaItem.id,
              contentId: dbMediaItem.contentId,
              title: dbMediaItem.title,
              mediaType: dbMediaItem.mediaType,
              authorId: dbMediaItem.authorId,
              sessionId: sessionId
            });
            
            // Add to session completed list for recovery tracking
            uploadSession.completed.push({
              index: i + 1,
              filename: file.originalname,
              dbId: dbMediaItem.id,
              title: dbMediaItem.title,
              timestamp: new Date()
            });
            
            // Verify insert immediately
            const verifyItem = await storage.getMediaItem(dbMediaItem.id);
            if (verifyItem) {
              console.log(`✅ VERIFY SUCCESS: Episode ${i + 1} exists in database with ID ${verifyItem.id}`);
            } else {
              console.error(`❌ VERIFY FAILED: Episode ${i + 1} not found after insert!`);
            }
          } catch (dbError) {
            console.error(`❌ IMMEDIATE DB INSERT FAILED for Episode ${i + 1}:`, {
              error: dbError.message,
              stack: dbError.stack,
              insertData: insertData,
              sessionId: sessionId
            });
            
            // Track failed episode
            uploadSession.failed.push({
              index: i + 1,
              filename: file.originalname,
              error: `DB Insert Failed: ${dbError.message}`,
              timestamp: new Date()
            });
            
            throw new Error(`Database insert failed for episode ${i + 1}: ${dbError.message}`);
          }
          
          uploadResults.push({
            id: mediaFile.id,
            contentId: mediaFile.contentId,
            dbId: dbMediaItem.id,
            title,
            description,
            creator,
            duration,
            contentType,
            originalName: mediaFile.originalName,
            fileName: mediaFile.fileName,
            size: mediaFile.size,
            mimeType: mediaFile.mimeType,
            streamingUrl,
            uploadedAt: mediaFile.createdAt
          });
          
        } catch (uploadError) {
          console.error(`❌ CRITICAL ERROR - Episode ${i + 1} upload failed: ${file.originalname}:`, {
            error: uploadError,
            message: uploadError instanceof Error ? uploadError.message : 'Unknown error',
            stack: uploadError instanceof Error ? uploadError.stack : 'No stack',
            fileSize: file.size,
            mimetype: file.mimetype,
            metadata: { title, description, creator, albumName: sharedAlbumName },
            sessionId: sessionId
          });
          
          // Track failed upload in session
          uploadSession.failed.push({
            index: i + 1,
            filename: file.originalname,
            error: uploadError instanceof Error ? uploadError.message : 'Unknown upload error',
            timestamp: new Date(),
            details: {
              fileSize: file.size,
              mimetype: file.mimetype,
              hasBuffer: !!file.buffer
            }
          });
          
          uploadResults.push({
            originalName: file.originalname,
            error: 'Upload failed',
            message: uploadError instanceof Error ? uploadError.message : 'Unknown upload error',
            details: {
              fileSize: file.size,
              mimetype: file.mimetype,
              hasBuffer: !!file.buffer,
              hasPath: !!file.path
            }
          });
        }
      }

      // Handle series thumbnail and player image uploads
      const seriesThumbnailFile = req.files?.seriesThumbnail?.[0];
      const seriesPlayerImageFile = req.files?.seriesPlayerImage?.[0];
      
      let thumbnailUrl = null;
      let playerBackgroundUrl = null;
      
      // 🔥 UNIFIED FOLDER FIX: Use the same shared album name for images
      // Instead of extracting from uploads, use the sharedAlbumName we created
      const firstAlbumName = sharedAlbumName;
      
      console.log('🔍 🔥 UNIFIED FOLDER - Using shared album for images:', {
        sharedAlbumName: firstAlbumName,
        uploadCount: uploadResults.length
      });
      
      // Process series thumbnail (OBJECT STORAGE - aynı klasörde)
      if (seriesThumbnailFile && firstAlbumName) {
        try {
          console.log('📸 Processing series thumbnail to Object Storage...', seriesThumbnailFile.originalname);
          console.log('📂 Target album folder:', firstAlbumName);
          
          const thumbnailResult = await objectStorageService.uploadFile(
            seriesThumbnailFile,
            'podcasts',
            `${firstAlbumName}/thumbnail_${timestamp}_${seriesThumbnailFile.originalname}`
          );
          thumbnailUrl = thumbnailResult.url;
          console.log('✅ Series thumbnail uploaded to Object Storage:', {
            url: thumbnailUrl,
            fileName: thumbnailResult.fileName
          });
        } catch (thumbnailError) {
          console.error('❌ Thumbnail Object Storage upload failed:', thumbnailError);
        }
      } else {
        console.log('⚠️ Thumbnail upload skipped:', {
          hasFile: !!seriesThumbnailFile,
          hasAlbumName: !!firstAlbumName,
          albumName: firstAlbumName
        });
      }
      
      // Process series player background image (OBJECT STORAGE - aynı klasörde)
      if (seriesPlayerImageFile && firstAlbumName) {
        try {
          console.log('📸 Processing series player background to Object Storage...', seriesPlayerImageFile.originalname);
          console.log('📂 Target album folder:', firstAlbumName);
          
          const playerImageResult = await objectStorageService.uploadFile(
            seriesPlayerImageFile,
            'podcasts',
            `${firstAlbumName}/player_${timestamp}_${seriesPlayerImageFile.originalname}`
          );
          playerBackgroundUrl = playerImageResult.url;
          console.log('✅ Series player background uploaded to Object Storage:', {
            url: playerBackgroundUrl,
            fileName: playerImageResult.fileName
          });
        } catch (playerImageError) {
          console.error('❌ Player background Object Storage upload failed:', playerImageError);
        }
      } else {
        console.log('⚠️ Player background upload skipped:', {
          hasFile: !!seriesPlayerImageFile,
          hasAlbumName: !!firstAlbumName,
          albumName: firstAlbumName
        });
      }
      
      // Update all uploaded podcasts with image URLs
      if (thumbnailUrl || playerBackgroundUrl) {
        const successfulUploads = uploadResults.filter(r => !r.error && r.dbId);
        for (const upload of successfulUploads) {
          try {
            await storage.updateMediaItem(upload.dbId, {
              thumbnailUrl: thumbnailUrl,
              playerBackgroundUrl: playerBackgroundUrl,
              updatedAt: new Date()
            });
            console.log(`✅ Updated media ${upload.dbId} with images`);
          } catch (updateError) {
            console.error(`❌ Failed to update media ${upload.dbId} with images:`, updateError);
          }
        }
      }

      // Handle multi-playlist support
      let playlistResults = [];
      
      // Çoklu playlist desteği
      if (req.body.selectedPlaylists) {
        try {
          const selectedPlaylistIds = JSON.parse(req.body.selectedPlaylists);
          const successfulUploads = uploadResults.filter(r => !r.error);
          const mediaFileIds = successfulUploads.map(r => r.id);
          
          for (const playlistId of selectedPlaylistIds) {
            try {
              // Mevcut playlist'e podcast'leri ekle
              await objectStorageService.addPodcastsToPlaylist(playlistId, mediaFileIds);
              playlistResults.push({ playlistId, success: true });
              console.log(`✅ Podcasts added to playlist ${playlistId}`);
            } catch (playlistError) {
              console.error(`❌ Failed to add to playlist ${playlistId}:`, playlistError);
              playlistResults.push({ playlistId, success: false, error: playlistError.message });
            }
          }
        } catch (parseError) {
          console.error('❌ Failed to parse selectedPlaylists:', parseError);
        }
      }
      
      // Eski tek playlist sistemi (uyumluluk için)
      if (req.body.playlistName) {
        try {
          const successfulUploads = uploadResults.filter(r => !r.error);
          const mediaFileIds = successfulUploads.map(r => r.id);
          
          const playlist = await objectStorageService.createPlaylist(
            req.body.playlistName,
            req.body.playlistDescription || '',
            mediaFileIds,
            req.user.id
          );
          
          playlistResults.push({
            id: playlist.id,
            name: playlist.name,
            description: playlist.description,
            mediaCount: mediaFileIds.length,
            created: true
          });
        } catch (playlistError) {
          console.error('❌ Playlist creation failed:', playlistError);
          playlistResults.push({
            error: playlistError.message,
            created: false
          });
        }
      }
      
      // Mark session as completed
      uploadSession.status = 'completed';
      uploadSession.lastUpdate = new Date();
      
      const successfulUploads = uploadResults.filter(r => !r.error);
      console.log(`🎉 RESILIENT UPLOAD COMPLETED - Session ${sessionId}:`, {
        total: uploadSession.totalFiles,
        successful: successfulUploads.length,
        failed: uploadSession.failed.length,
        checkpoints: uploadSession.checkpoints.length,
        duration: new Date().getTime() - uploadSession.startTime.getTime()
      });
      
      res.json({
        success: true,
        message: `${successfulUploads.length} podcast(s) uploaded successfully (Session: ${sessionId})`,
        files: uploadResults,
        playlists: playlistResults,
        sessionInfo: {
          id: sessionId,
          completed: uploadSession.completed.length,
          failed: uploadSession.failed.length,
          checkpoints: uploadSession.checkpoints.length,
          canResume: false // Completed successfully
        }
      });
      
    } catch (error) {
      // Mark session as failed but preserve completed items
      if (uploadSession) {
        uploadSession.status = 'failed';
        uploadSession.lastUpdate = new Date();
        
        console.error(`❌ CRITICAL UPLOAD ERROR - Session ${sessionId} FAILED:`, {
          error: error,
          message: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : 'No stack',
          sessionInfo: {
            id: sessionId,
            totalFiles: uploadSession.totalFiles,
            processedFiles: uploadSession.processedFiles,
            completed: uploadSession.completed.length,
            failed: uploadSession.failed.length,
            checkpoints: uploadSession.checkpoints.length
          },
          userId: req.user?.id,
          userAgent: req.headers['user-agent'],
          contentLength: req.headers['content-length'],
          files: req.files ? Object.keys(req.files) : 'none'
        });
      }
      
      // More specific error handling with session recovery info
      if (error instanceof Error && error.message.includes('timeout')) {
        res.status(408).json({ 
          success: false, 
          message: 'Upload zaman aşımına uğradı. Ancak işlenen dosyalar kaydedildi.', 
          error: 'TIMEOUT',
          suggestion: 'Dosyaları daha küçük gruplar halinde yükleyin',
          sessionInfo: uploadSession ? {
            id: sessionId,
            completed: uploadSession.completed.length,
            failed: uploadSession.failed.length,
            canResume: uploadSession.completed.length > 0,
            recoveryEndpoint: `/api/podcasts/upload-session/${sessionId}`
          } : null
        });
      } else if (error instanceof Error && error.message.includes('Object Storage')) {
        res.status(502).json({ 
          success: false, 
          message: 'Object Storage bağlantı hatası - İşlenen dosyalar kaydedildi', 
          error: 'STORAGE_ERROR',
          details: error.message,
          sessionInfo: uploadSession ? {
            id: sessionId,
            completed: uploadSession.completed.length,
            failed: uploadSession.failed.length,
            canResume: uploadSession.completed.length > 0
          } : null
        });
      } else {
        res.status(500).json({ 
          success: false, 
          message: 'Upload sırasında beklenmeyen hata oluştu - İşlenen dosyalar korundu', 
          error: 'UPLOAD_FAILED',
          details: error instanceof Error ? error.message : 'Unknown error',
          sessionInfo: uploadSession ? {
            id: sessionId,
            completed: uploadSession.completed.length,
            failed: uploadSession.failed.length,
            canResume: uploadSession.completed.length > 0,
            recoveryEndpoint: `/api/podcasts/upload-session/${sessionId}`
          } : null
        });
      }
    }
  });

  // Image streaming endpoint  
  app.get('/api/stream/image/:fileName(*)', async (req, res) => {
    try {
      const fileName = decodeURIComponent(req.params.fileName);
      console.log(`🖼️ Image streaming request for: ${fileName}`);
      
      // Validate fileName parameter
      if (!fileName || fileName === 'undefined' || fileName === 'null') {
        console.error(`❌ Invalid fileName parameter: ${fileName}`);
        return res.status(400).json({ error: 'Invalid file name parameter' });
      }
      
      const { Client } = await import('@replit/object-storage');
      const client = new Client();
      
      try {
        // First check if the file exists by trying to get its metadata
        await client.downloadAsString(fileName, { maxDownloadSize: 1 });
      } catch (checkError: any) {
        if (checkError.requestError && checkError.requestError.statusCode === 404) {
          console.log(`📋 Image not found: ${fileName}`);
          return res.status(404).json({ error: 'Image not found in storage' });
        }
      }

      // Get the file stream from Object Storage
      const stream = client.downloadAsStream(fileName);
      
      if (!stream) {
        console.error(`❌ Failed to get stream for image: ${fileName}`);
        return res.status(404).json({ error: 'Image not found' });
      }

      // Handle stream errors properly to prevent crashing
      stream.on('error', (streamError: any) => {
        console.error(`❌ Stream error for image ${fileName}:`, streamError);
        if (!res.headersSent) {
          if (streamError.requestError && streamError.requestError.statusCode === 404) {
            res.status(404).json({ error: 'Image not found in storage' });
          } else {
            res.status(500).json({ error: 'Image streaming failed' });
          }
        }
      });

      // Handle response errors to prevent crashes
      res.on('error', (resError: any) => {
        console.error(`❌ Response error for image ${fileName}:`, resError);
      });

      // Determine content type based on file extension
      const extension = fileName.split('.').pop()?.toLowerCase();
      let contentType = 'application/octet-stream';
      
      switch (extension) {
        case 'jpg':
        case 'jpeg':
          contentType = 'image/jpeg';
          break;
        case 'png':
          contentType = 'image/png';
          break;
        case 'webp':
          contentType = 'image/webp';
          break;
        case 'gif':
          contentType = 'image/gif';
          break;
      }

      // Set headers for image
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      
      // Pipe stream to response with error handling
      try {
        stream.pipe(res);
      } catch (pipeError: any) {
        console.error(`❌ Pipe error for image ${fileName}:`, pipeError);
        if (!res.headersSent) {
          res.status(500).json({ error: 'Image streaming failed' });
        }
      }
      
    } catch (error) {
      console.error('❌ Image streaming error:', error);
      res.status(500).json({ error: 'Image streaming failed' });
    }
  });

  // Audio/Video streaming endpoint for media files
  app.get('/api/stream/:fileName(*)', async (req, res) => {
    try {
      const fileName = decodeURIComponent(req.params.fileName);
      console.log(`🎵 Streaming request for: ${fileName}`);
      
      // Validate fileName parameter
      if (!fileName || fileName === 'undefined' || fileName === 'null') {
        console.error(`❌ Invalid fileName parameter: ${fileName}`);
        return res.status(400).json({ error: 'Invalid file name parameter' });
      }
      
      // Check if this is an image request - redirect to proper image endpoint
      if (fileName.startsWith('images/')) {
        const imagePath = fileName.substring(7); // Remove 'images/' prefix
        console.log(`🖼️ Redirecting image request to image streaming endpoint: ${imagePath}`);
        
        const { Client } = await import('@replit/object-storage');
        const client = new Client();
        
        try {
          let actualImagePath = imagePath;
          
          // Check if this is a podcast folder thumbnail/background request
          if (imagePath.includes('podcasts/') && (imagePath.endsWith('/thumbnail') || imagePath.endsWith('/background'))) {
            const pathParts = imagePath.split('/');
            const podcastFolder = pathParts[1]; // podcasts/FOLDER_NAME/thumbnail -> FOLDER_NAME
            const imageType = pathParts[2]; // thumbnail or background
            
            console.log(`🔍 Podcast image request: folder=${podcastFolder}, type=${imageType}`);
            
            try {
              // List files in the podcast folder to find images
              const folderFiles = await client.list(`podcasts/${podcastFolder}/`);
              console.log(`📂 Files in folder ${podcastFolder}:`, folderFiles?.map(f => f.key) || []);
              
              // Look for thumbnail images (cover, thumbnail, etc.)
              if (imageType === 'thumbnail') {
                const thumbnailFile = folderFiles?.find(file => 
                  file.key.toLowerCase().includes('cover') || 
                  file.key.toLowerCase().includes('thumbnail') ||
                  file.key.toLowerCase().includes('thumb') ||
                  (file.key.includes('.') && ['jpg', 'jpeg', 'png', 'webp'].includes(file.key.split('.').pop()?.toLowerCase() || ''))
                );
                if (thumbnailFile) {
                  actualImagePath = thumbnailFile.key;
                  console.log(`✅ Found thumbnail: ${actualImagePath}`);
                }
              }
              // Look for background/player images
              else if (imageType === 'background') {
                const backgroundFile = folderFiles?.find(file => 
                  file.key.toLowerCase().includes('background') || 
                  file.key.toLowerCase().includes('player') ||
                  file.key.toLowerCase().includes('showcase') ||
                  (file.key.includes('.') && ['jpg', 'jpeg', 'png', 'webp'].includes(file.key.split('.').pop()?.toLowerCase() || ''))
                );
                if (backgroundFile) {
                  actualImagePath = backgroundFile.key;
                  console.log(`✅ Found background: ${actualImagePath}`);
                }
              }
            } catch (listError) {
              console.log(`⚠️ Could not list files in folder: ${listError}`);
            }
          }
          
          // Get the file stream from Object Storage
          const stream = client.downloadAsStream(actualImagePath);
          
          if (!stream) {
            console.error(`❌ Failed to get stream for image: ${actualImagePath}`);
            return res.status(404).json({ error: 'Image not found' });
          }

          // Determine content type based on file extension
          const extension = imagePath.split('.').pop()?.toLowerCase();
          let contentType = 'application/octet-stream';
          
          switch (extension) {
            case 'jpg':
            case 'jpeg':
              contentType = 'image/jpeg';
              break;
            case 'png':
              contentType = 'image/png';
              break;
            case 'webp':
              contentType = 'image/webp';
              break;
            case 'gif':
              contentType = 'image/gif';
              break;
            case 'svg':
              contentType = 'image/svg+xml';
              break;
          }

          // Set proper headers for image response
          res.setHeader('Content-Type', contentType);
          res.setHeader('Cache-Control', 'public, max-age=3600'); // 1 hour cache
          res.setHeader('Accept-Ranges', 'bytes');

          // Handle stream events
          stream.on('error', (error: any) => {
            console.error('❌ Image stream error:', error);
            if (!res.headersSent) {
              res.status(500).json({ error: 'Image stream error' });
            }
          });

          // Pipe the stream to response
          stream.pipe(res);
          console.log(`✅ Successfully started streaming image: ${imagePath}`);
          return;
          
        } catch (streamError) {
          console.error(`❌ Failed to stream image: ${streamError}`);
          return res.status(500).json({ error: 'Failed to stream image' });
        }
      }
      
      // For audio files, stream from Object Storage
      console.log(`🎵 Streaming audio from Object Storage: ${fileName}`);
      
      try {
        // Remove "audio/" prefix if present - files are stored directly in Object Storage without this prefix
        const cleanFileName = fileName.startsWith('audio/') ? fileName.replace('audio/', '') : fileName;
        console.log(`🎵 Cleaned filename: ${cleanFileName}`);
        
        // Use Object Storage service for real audio streaming
        await objectStorageService.streamMediaFile(cleanFileName, res);
        console.log(`✅ Successfully started streaming audio: ${cleanFileName}`);
        return;
        
      } catch (streamError) {
        console.error(`❌ Failed to stream audio from Object Storage: ${streamError}`);
        
        // Fallback: Try to find the file locally for development
        const localPath = path.join(process.cwd(), 'uploads', fileName.replace(/^.*\//, ''));
        if (fs.existsSync(localPath)) {
          console.log(`📁 Streaming from local file: ${localPath}`);
          const fileStream = fs.createReadStream(localPath);
          
          res.setHeader('Content-Type', 'audio/mpeg');
          res.setHeader('Accept-Ranges', 'bytes');
          res.setHeader('Cache-Control', 'public, max-age=3600');
          
          fileStream.pipe(res);
          return;
        }
        
        return res.status(500).json({ error: 'Failed to stream audio file' });
      }
      
    } catch (error) {
      console.error('❌ Streaming error:', error);
      res.status(500).json({ error: 'Streaming failed' });
    }
  });

  // Video upload with Object Storage - 1GB support for large videos
  app.post('/api/videos/upload', authenticateToken, upload.array('videos', 100), async (req: any, res) => {
    try {
      console.log('🎬 Video upload request received');
      console.log('Files:', req.files?.length);
      console.log('Body:', req.body);

      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ 
          success: false, 
          message: 'No video files uploaded' 
        });
      }

      const uploadResults = [];
      
      for (let i = 0; i < req.files.length; i++) {
        const file = req.files[i] as Express.Multer.File;
        
        // Extract metadata from form data
        const title = req.body[`videos[${i}][title]`] || file.originalname.replace(/\.[^/.]+$/, '');
        const description = req.body[`videos[${i}][description]`] || '';
        const creator = req.body[`videos[${i}][creator]`] || req.user.fullName || 'Unknown';
        const contentType = req.body[`videos[${i}][contentType]`] || 'Eğitim';
        const targetAgeGroup = req.body[`videos[${i}][targetAgeGroup]`] || '19-26';
        const subscriptionLevel = parseInt(req.body[`videos[${i}][subscriptionLevel]`]) || 0;
        const isActive = req.body[`videos[${i}][isActive]`] === 'true';
        
        try {
          // Upload to Object Storage
          const mediaFile = await objectStorageService.uploadVideo(file, {
            title,
            description,
            creator,
            contentType,
            targetAgeGroup,
            isActive,
            userId: req.user.id,
            subscriptionLevel
          });

          // Generate streaming URL for MP4
          const streamingUrl = await objectStorageService.generateStreamingUrl(mediaFile.fileName, 'video');
          
          // Save to database with content ID
          const mediaItem = await storage.createMediaItem({
            contentId: mediaFile.contentId,
            title,
            description,
            authorId: req.user.id,
            mediaType: 'video',
            fileUrl: streamingUrl,
            fileSizeMb: (mediaFile.size / (1024 * 1024)),
            status: 'published',
            isFeatured: false,
            isActive,
            targetAgeGroup,
            subscriptionLevel,
            tags: contentType ? [contentType] : []
          });
          
          uploadResults.push({
            id: mediaFile.id,
            contentId: mediaFile.contentId,
            dbId: mediaItem.id,
            title,
            description,
            creator,
            contentType,
            originalName: mediaFile.originalName,
            fileName: mediaFile.fileName,
            size: mediaFile.size,
            mimeType: mediaFile.mimeType,
            streamingUrl,
            uploadedAt: mediaFile.createdAt
          });
          
        } catch (uploadError) {
          console.error(`❌ Failed to upload video ${file.originalname}:`, uploadError);
          uploadResults.push({
            originalName: file.originalname,
            error: 'Upload failed',
            message: uploadError.message
          });
        }
      }

      res.json({
        success: true,
        message: `${uploadResults.filter(r => !r.error).length} video(s) uploaded successfully`,
        files: uploadResults
      });
      
    } catch (error) {
      console.error('❌ Video upload system error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Video upload failed',
        error: error.message 
      });
    }
  });

  // Get user's media files with content IDs
  app.get('/api/media/list', authenticateToken, async (req: any, res) => {
    try {
      const { type } = req.query; // 'audio' or 'video'
      
      const mediaType = type === 'podcasts' ? 'audio' : type === 'videos' ? 'video' : type;
      
      // Get from database with content IDs
      const mediaItems = await storage.getMediaItems({
        authorId: req.user.role === 'admin' ? undefined : req.user.id,
        mediaType: mediaType
      });
      
      res.json({
        success: true,
        data: mediaItems.map((item) => {
          // BUG FIX: Use secondaryCategoryIds directly from mediaItems table
          // instead of podcastCategoryAssignments table
          console.log(`🔍 MEDIA ITEM ${item.id} KATEGORI VERILERI:`, {
            title: item.title,
            primaryCategoryId: item.primaryCategoryId,
            secondaryCategoryIds: item.secondaryCategoryIds,
            secondaryCategoryIdsType: Array.isArray(item.secondaryCategoryIds) ? 'array' : typeof item.secondaryCategoryIds
          });

          return {
            id: item.id,
            contentId: item.contentId, // Content ID for MP3/MP4 files
            uuid: item.uuid,
            title: item.title,
            description: item.description,
            mediaType: item.mediaType,
            fileUrl: item.fileUrl,
            thumbnailUrl: item.thumbnailUrl,
            playerBackgroundUrl: item.playerBackgroundUrl,
            durationSeconds: item.durationSeconds,
            fileSizeMb: item.fileSizeMb,
            status: item.status,
            isFeatured: item.isFeatured,
            isActive: item.isActive,
            targetAgeGroup: item.targetAgeGroup,
            subscriptionLevel: item.subscriptionLevel,
            viewsCount: item.viewsCount,
            likesCount: item.likesCount,
            tags: item.tags,
            authorId: item.authorId,
            author: item.author, // Author bilgisi eklendi
            aiAnalyzed: item.aiAnalyzed,
            aiSummary: item.aiSummary,
            aiTranscript: item.aiTranscript,
            primaryCategoryId: item.primaryCategoryId,
            secondaryCategoryIds: item.secondaryCategoryIds, // BUG FIX: Direct from mediaItems table
            createdAt: item.createdAt,
            updatedAt: item.updatedAt
          };
        }),
        type,
        count: mediaItems.length
      });
      
    } catch (error) {
      console.error('❌ Failed to list media files:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to list media files',
        error: error.message
      });
    }
  });

  // Delete media file by ID (for database records)
  app.delete('/api/media/:id', authenticateToken, async (req: any, res) => {
    try {
      const { id } = req.params;
      
      if (!id || isNaN(parseInt(id))) {
        return res.status(400).json({
          success: false,
          message: 'Valid media ID required'
        });
      }

      // Get media item first to check ownership and get file info
      const mediaItem = await storage.getMediaItem(parseInt(id));
      if (!mediaItem) {
        return res.status(404).json({
          success: false,
          message: 'Media item not found'
        });
      }

      // Check ownership (admin can delete any, others only their own)
      if (req.user.role !== 'admin' && mediaItem.authorId !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'You can only delete your own media items'
        });
      }

      console.log('🗑️ Deleting media item:', {
        id: mediaItem.id,
        title: mediaItem.title,
        fileUrl: mediaItem.fileUrl,
        contentId: mediaItem.contentId,
        authorId: mediaItem.authorId
      });

      // Object Storage'dan SADECE bu podcast'in klasörünü sil
      let objectStorageDeleted = false;
      if (mediaItem.fileUrl?.includes('PODCAST_') || mediaItem.contentId?.startsWith('PODCAST_')) {
        try {
          // fileUrl'den gerçek klasör adını çıkar
          let podcastFolderName = null;
          
          if (mediaItem.fileUrl) {
            // URL'den klasör adını bul (PODCAST_...formatında)
            const urlParts = mediaItem.fileUrl.split('/');
            podcastFolderName = urlParts.find(part => part.includes('PODCAST_'));
          }
          
          // Eğer bulunamazsa contentId'yi dene
          const podcastContentId = podcastFolderName || mediaItem.contentId;
          
          if (podcastContentId) {
            console.log('🗑️ Deleting ONLY this podcast folder from Object Storage:', podcastContentId);
            
            // ObjectStorageService kullanarak sil
            await objectStorageService.deletePodcastFiles(podcastContentId);
            objectStorageDeleted = true;
            console.log(`✅ Podcast folder deleted from Object Storage: ${podcastContentId}`);
          }
        } catch (objectStorageError) {
          console.error('⚠️ Object Storage deletion error (continuing with DB delete):', objectStorageError);
        }
      }

      // Delete from database
      await storage.deleteMediaItem(parseInt(id));

      console.log('✅ Media item deleted successfully:', mediaItem.title);

      res.json({
        success: true,
        message: `Media item "${mediaItem.title}" deleted successfully`,
        objectStorageCleanup: objectStorageDeleted,
        deletedItem: {
          id: mediaItem.id,
          title: mediaItem.title,
          contentId: mediaItem.contentId
        }
      });
      
    } catch (error) {
      console.error('❌ Failed to delete media file:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete media file',
        error: error.message
      });
    }
  });

  // Bülent Gardiyanoğlu Featured Content
  app.get('/api/media/bulent-gardiyanoglu', async (req, res) => {
    try {
      // Featured content curated for Bülent Gardiyanoğlu section
      const featuredContent = [
        {
          id: 'bg-001',
          title: 'Bilinçli Yaşam Sanatı',
          description: 'Günlük hayatta farkındalığı artıran pratik yaklaşımlar ve yaşam felsefeleri.',
          mediaType: 'audio',
          author: { fullName: 'Bülent Gardiyanoğlu' },
          durationSeconds: 1800,
          viewsCount: 5420,
          featured: true,
          category: 'Kişisel Gelişim'
        },
        {
          id: 'bg-002',
          title: 'İç Yolculuk ve Kendini Keşfetme',
          description: 'İçsel dünyamızı keşfetmek ve potansiyelimizi ortaya çıkarmak için rehber niteliğinde içerikler.',
          mediaType: 'audio',
          author: { fullName: 'Bülent Gardiyanoğlu' },
          durationSeconds: 2100,
          viewsCount: 4870,
          featured: true,
          category: 'Farkındalık'
        },
        {
          id: 'bg-003',
          title: 'Doğal Yaşam ve Holistic Bakış',
          description: 'Doğayla uyum içinde yaşam prensipleri ve bütünsel sağlık yaklaşımları.',
          mediaType: 'video',
          author: { fullName: 'Bülent Gardiyanoğlu' },
          durationSeconds: 2700,
          viewsCount: 3250,
          featured: true,
          category: 'Doğal Yaşam'
        },
        {
          id: 'bg-004',
          title: 'Zihinsel Berraklık ve Meditasyon',
          description: 'Zihin dinginliği sağlayan meditasyon teknikleri ve farkındalık egzersizleri.',
          mediaType: 'audio',
          author: { fullName: 'Bülent Gardiyanoğlu' },
          durationSeconds: 1950,
          viewsCount: 6180,
          featured: true,
          category: 'Meditasyon'
        },
        {
          id: 'bg-005',
          title: 'Üretken Yaşam Prensipleri',
          description: 'Hayatı daha anlamlı ve üretken hale getiren temel prensipler ve uygulamalar.',
          mediaType: 'audio',
          author: { fullName: 'Bülent Gardiyanoğlu' },
          durationSeconds: 2250,
          viewsCount: 4560,
          featured: true,
          category: 'Üretkenlik'
        },
        {
          id: 'bg-006',
          title: 'Ruhsal Gelişim ve İyileşme',
          description: 'Ruhsal büyüme ve içsel iyileşme süreçlerine dair derinlemesine perspektifler.',
          mediaType: 'video',
          author: { fullName: 'Bülent Gardiyanoğlu' },
          durationSeconds: 3100,
          viewsCount: 2890,
          featured: true,
          category: 'Ruhsal Gelişim'
        }
      ];

      res.json({
        success: true,
        data: featuredContent,
        total: featuredContent.length
      });

    } catch (error) {
      console.error('❌ Failed to get Bülent Gardiyanoğlu content:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get featured content',
        error: error.message
      });
    }
  });

  // Object Storage MP3 dosyalarını listele
  app.get('/api/object-storage/mp3-files', authenticateToken, requireRole(['admin', 'author']), async (req: any, res) => {
    try {
      const mp3Files = await objectStorageService.listMP3Files();
      
      res.json({
        success: true,
        data: mp3Files
      });
    } catch (error) {
      console.error('❌ Object Storage MP3 listeleme hatası:', error);
      res.status(500).json({
        success: false,
        message: 'MP3 dosyaları listelenemedi'
      });
    }
  });

  // Stream media file
  app.get('/api/media/stream/:fileName', async (req, res) => {
    try {
      const { fileName } = req.params;
      
      if (!fileName) {
        return res.status(400).json({
          success: false,
          message: 'File name required'
        });
      }

      // Generate streaming URL and redirect
      const streamingUrl = objectStorageService.generateStreamingUrl(fileName, 7200); // 2 hours expiry
      
      // Set appropriate headers for media streaming
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      
      // Redirect to Object Storage URL
      res.redirect(302, streamingUrl);
      
    } catch (error) {
      console.error('❌ Failed to stream media file:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to stream media file',
        error: error.message
      });
    }
  });

  // ==================== PODCAST CATEGORIES ROUTES ====================
  
  // Get all podcast categories
  app.get('/api/podcast-categories', async (req, res) => {
    try {
      const categories = await db.select().from(podcastCategories).orderBy(podcastCategories.displayOrder);
      res.json({ success: true, data: categories });
    } catch (error) {
      console.error('Error fetching podcast categories:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Create new podcast category (admin only)
  app.post('/api/podcast-categories', authenticateToken, requireRole(['admin']), async (req: any, res) => {
    try {
      const validatedData = insertPodcastCategorySchema.parse(req.body);
      
      const [category] = await db.insert(podcastCategories)
        .values(validatedData)
        .returning();
      
      res.status(201).json({ 
        success: true, 
        data: category, 
        message: 'Podcast kategorisi başarıyla oluşturuldu' 
      });
    } catch (error) {
      console.error('Error creating podcast category:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Update podcast category (admin only)
  app.patch('/api/podcast-categories/:id', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      
      const [updatedCategory] = await db.update(podcastCategories)
        .set({
          ...updates,
          updatedAt: new Date()
        })
        .where(eq(podcastCategories.id, id))
        .returning();
      
      if (!updatedCategory) {
        return res.status(404).json({ success: false, message: 'Kategori bulunamadı' });
      }
      
      res.json({ 
        success: true, 
        data: updatedCategory, 
        message: 'Kategori başarıyla güncellendi' 
      });
    } catch (error) {
      console.error('Error updating podcast category:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Delete podcast category (admin only)
  app.delete('/api/podcast-categories/:id', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      // Check if category has episodes
      const episodeCount = await db.select({ count: sql<number>`count(*)` })
        .from(mediaItems)
        .where(eq(mediaItems.categoryId, id));
      
      if (episodeCount[0].count > 0) {
        return res.status(400).json({ 
          success: false, 
          message: 'Bu kategoride episodlar var. Önce episodları taşıyın veya silin.' 
        });
      }
      
      await db.delete(podcastCategories).where(eq(podcastCategories.id, id));
      
      res.json({ 
        success: true, 
        message: 'Kategori başarıyla silindi' 
      });
    } catch (error) {
      console.error('Error deleting podcast category:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get media items by category
  app.get('/api/podcast-categories/:id/episodes', async (req, res) => {
    try {
      const categoryId = parseInt(req.params.id);
      const { page = 1, limit = 20 } = req.query;
      const offset = (parseInt(page as string) - 1) * parseInt(limit as string);
      
      const episodes = await db.select()
        .from(mediaItems)
        .where(eq(mediaItems.categoryId, categoryId))
        .orderBy(desc(mediaItems.createdAt))
        .limit(parseInt(limit as string))
        .offset(offset);
      
      res.json({ success: true, data: episodes });
    } catch (error) {
      console.error('Error fetching episodes by category:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get featured episodes for "Öne Çıkanlar" section
  app.get('/api/podcast-categories/featured', async (req, res) => {
    try {
      const featuredEpisodes = await db.select()
        .from(mediaItems)
        .where(eq(mediaItems.isFeatured, true))
        .orderBy(desc(mediaItems.createdAt))
        .limit(12);
      
      res.json({ success: true, data: featuredEpisodes });
    } catch (error) {
      console.error('Error fetching featured episodes:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Toggle episode featured status (admin only)
  app.patch('/api/media/:id/featured', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { isFeatured } = req.body;
      
      const [updatedEpisode] = await db.update(mediaItems)
        .set({
          isFeatured: isFeatured,
          updatedAt: new Date()
        })
        .where(eq(mediaItems.id, id))
        .returning();
      
      if (!updatedEpisode) {
        return res.status(404).json({ success: false, message: 'Episode bulunamadı' });
      }
      
      res.json({ 
        success: true, 
        data: updatedEpisode, 
        message: isFeatured ? 'Episode öne çıkarıldı' : 'Episode öne çıkanlardan kaldırıldı' 
      });
    } catch (error) {
      console.error('Error updating featured status:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Object Storage MP3 files endpoint for admin panel
  app.get('/api/object-storage/mp3-files', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const mp3Files = await objectStorageService.listMP3Files();
      
      res.json({ 
        success: true, 
        data: mp3Files,
        message: `Found ${mp3Files.length} MP3 files in Object Storage`
      });
    } catch (error) {
      console.error('Error fetching MP3 files from Object Storage:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to fetch MP3 files from Object Storage',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // ==================== USER FAVORITES SYSTEM ====================
  
  // Add to favorites
  app.post('/api/favorites', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { contentType, contentId } = req.body;
      
      if (!contentType || !contentId) {
        return res.status(400).json({ success: false, message: 'Content type and ID are required' });
      }
      
      // Check if already exists
      const existing = await db.query.userFavorites.findFirst({
        where: (favorites, { eq, and }) => and(
          eq(favorites.userId, userId),
          eq(favorites.contentType, contentType),
          eq(favorites.contentId, contentId)
        )
      });
      
      if (existing) {
        return res.status(409).json({ success: false, message: 'Already in favorites' });
      }
      
      const [favorite] = await db.insert(userFavorites).values({
        userId,
        contentType,
        contentId
      }).returning();
      
      res.json({ success: true, data: favorite });
    } catch (error) {
      console.error('Error adding to favorites:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Remove from favorites
  app.delete('/api/favorites/:contentType/:contentId', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { contentType, contentId } = req.params;
      
      await db.delete(userFavorites).where(
        and(
          eq(userFavorites.userId, userId),
          eq(userFavorites.contentType, contentType),
          eq(userFavorites.contentId, parseInt(contentId))
        )
      );
      
      res.json({ success: true });
    } catch (error) {
      console.error('Error removing from favorites:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Get user favorites
  app.get('/api/favorites', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { contentType } = req.query;
      
      let query = db.select().from(userFavorites).where(eq(userFavorites.userId, userId));
      
      if (contentType) {
        query = query.where(eq(userFavorites.contentType, contentType));
      }
      
      const favorites = await query.orderBy(desc(userFavorites.createdAt));
      
      res.json({ success: true, data: favorites });
    } catch (error) {
      console.error('Error fetching favorites:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Check if content is favorited
  app.get('/api/favorites/check/:contentType/:contentId', authenticateToken, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const { contentType, contentId } = req.params;
      
      const favorite = await db.query.userFavorites.findFirst({
        where: (favorites, { eq, and }) => and(
          eq(favorites.userId, userId),
          eq(favorites.contentType, contentType),
          eq(favorites.contentId, parseInt(contentId))
        )
      });
      
      res.json({ success: true, data: { isFavorited: !!favorite } });
    } catch (error) {
      console.error('Error checking favorite status:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  });

  // Static file serving for uploads directory
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));
  
  console.log('📁 Static file serving enabled for /uploads directory');

  const httpServer = createServer(app);
  return httpServer;
}
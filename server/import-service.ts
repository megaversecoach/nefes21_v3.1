import fs from 'fs';
import path from 'path';
import { db } from './db';
import { blogAuthors, blogPosts } from '@shared/schema';
import { eq } from 'drizzle-orm';

interface SQLContent {
  id: number;
  title: string;
  description?: string;
  admin_id: number;
  imgCover?: string;
  imgShowcase?: string;
  type: string;
  isFree: number;
  isNew: number;
  isValid: number;
  gender?: string;
  age?: string;
  duration?: string;
  published_at?: string;
  created_at?: string;
  updated_at?: string;
}

interface SQLAdmin {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
}

// Parse SQL file and extract data
export async function parseSQLFile(filePath: string) {
  try {
    const sqlContent = fs.readFileSync(filePath, 'utf8');
    
    // Extract admins data
    const adminsMatch = sqlContent.match(/INSERT INTO `admins` VALUES (.*?);/);
    const admins: SQLAdmin[] = [];
    
    if (adminsMatch) {
      const adminsData = adminsMatch[1];
      // Parse admin records - this is simplified, real SQL parsing would be more complex
      const adminMatches = adminsData.match(/\((\d+),'([^']*)','([^']*)','([^']*)'[^)]*\)/g);
      if (adminMatches) {
        adminMatches.forEach(match => {
          const parts = match.match(/\((\d+),'([^']*)','([^']*)','([^']*)'/);
          if (parts) {
            admins.push({
              id: parseInt(parts[1]),
              first_name: parts[2],
              last_name: parts[3],
              email: parts[4]
            });
          }
        });
      }
    }

    // Extract contents data
    const contentsMatch = sqlContent.match(/INSERT INTO `contents` VALUES (.*?);/);
    const contents: SQLContent[] = [];
    
    if (contentsMatch) {
      const contentsData = contentsMatch[1];
      // Parse content records - simplified parsing
      const contentMatches = contentsData.match(/\((\d+),[^)]+\)/g);
      if (contentMatches) {
        contentMatches.forEach(match => {
          // This is a simplified parser - in reality, you'd need more robust SQL parsing
          const parts = match.split(',');
          if (parts.length >= 10) {
            contents.push({
              id: parseInt(parts[0].replace('(', '')),
              title: parts[4]?.replace(/'/g, '') || 'Untitled',
              description: parts[5]?.replace(/'/g, '') || '',
              admin_id: parseInt(parts[7]) || 0,
              type: parts[3]?.replace(/'/g, '') || '',
              isFree: parseInt(parts[8]) || 0,
              isNew: parseInt(parts[9]) || 0,
              isValid: parseInt(parts[10]) || 0,
              gender: parts[12]?.replace(/'/g, '') || 'General',
              age: parts[13]?.replace(/'/g, '') || 'General'
            });
          }
        });
      }
    }

    return { admins, contents };
  } catch (error) {
    console.error('Error parsing SQL file:', error);
    throw error as Error;
  }
}

// Import authors to database
export async function importAuthors(sqlFilePath: string) {
  try {
    const { admins } = await parseSQLFile(sqlFilePath);
    const importedAuthors = [];

    for (const admin of admins) {
      try {
        // Check if author already exists
        const existingAuthor = await db.select()
          .from(blogAuthors)
          .where(eq(blogAuthors.originalId, admin.id))
          .limit(1);

        if (existingAuthor.length === 0) {
          const [newAuthor] = await db.insert(blogAuthors).values({
            originalId: admin.id,
            firstName: admin.first_name,
            lastName: admin.last_name,
            email: admin.email,
            isActive: true
          }).returning();

          importedAuthors.push(newAuthor);
        }
      } catch (error) {
        console.error(`Error importing author ${admin.id}:`, error);
      }
    }

    return {
      success: true,
      imported: importedAuthors.length,
      total: admins.length
    };
  } catch (error) {
    console.error('Error importing authors:', error);
    return {
      success: false,
      error: (error as Error).message
    };
  }
}

// Create SEO-friendly slug
function createSlug(title: string, id: number): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single
    .trim() + '-' + id;
}

// Extract first 200 characters as excerpt
function createExcerpt(content: string): string {
  const plainText = content.replace(/<[^>]*>/g, ''); // Remove HTML tags
  return plainText.length > 200 ? plainText.substring(0, 200) + '...' : plainText;
}

// Import blog posts to database
export async function importBlogPosts(sqlFilePath: string) {
  try {
    const { contents } = await parseSQLFile(sqlFilePath);
    const importedPosts = [];
    
    // Get all existing authors for mapping
    const authors = await db.select().from(blogAuthors);
    const authorMap = new Map(authors.map(a => [a.originalId, a.id]));

    for (const content of contents) {
      try {
        // Check if post already exists
        const existingPost = await db.select()
          .from(blogPosts)
          .where(eq(blogPosts.originalId, content.id))
          .limit(1);

        if (existingPost.length === 0) {
          const authorId = authorMap.get(content.admin_id);
          
          if (authorId) {
            const [newPost] = await db.insert(blogPosts).values({
              originalId: content.id,
              title: content.title,
              slug: createSlug(content.title, content.id),
              content: content.description || content.title,
              excerpt: createExcerpt(content.description || content.title),
              authorId: authorId,
              featuredImage: content.imgCover ? `/storage/${content.imgCover}` : null,
              showcaseImage: content.imgShowcase ? `/storage/${content.imgShowcase}` : null,
              contentType: content.type,
              status: 'published',
              isFree: content.isFree === 1,
              isNew: content.isNew === 1,
              isValid: content.isValid === 1,
              gender: content.gender || 'General',
              ageGroup: content.age || 'General',
              duration: content.duration,
              publishedAt: content.published_at ? new Date(content.published_at) : new Date(),
              createdAt: content.created_at ? new Date(content.created_at) : new Date()
            }).returning();

            importedPosts.push(newPost);
          }
        }
      } catch (error) {
        console.error(`Error importing post ${content.id}:`, error);
      }
    }

    return {
      success: true,
      imported: importedPosts.length,
      total: contents.length
    };
  } catch (error) {
    console.error('Error importing blog posts:', error);
    return {
      success: false,
      error: (error as Error).message
    };
  }
}

// Full import process
export async function fullImport(sqlFilePath: string) {
  try {
    console.log('Starting import process...');
    
    // Step 1: Import authors
    console.log('Importing authors...');
    const authorsResult = await importAuthors(sqlFilePath);
    
    if (!authorsResult.success) {
      throw new Error(`Authors import failed: ${authorsResult.error}`);
    }
    
    console.log(`Authors imported: ${authorsResult.imported}/${authorsResult.total}`);
    
    // Step 2: Import blog posts
    console.log('Importing blog posts...');
    const postsResult = await importBlogPosts(sqlFilePath);
    
    if (!postsResult.success) {
      throw new Error(`Posts import failed: ${postsResult.error}`);
    }
    
    console.log(`Blog posts imported: ${postsResult.imported}/${postsResult.total}`);
    
    return {
      success: true,
      authorsImported: authorsResult.imported,
      postsImported: postsResult.imported,
      totalAuthors: authorsResult.total,
      totalPosts: postsResult.total
    };
  } catch (error) {
    console.error('Full import failed:', error);
    return {
      success: false,
      error: (error as Error).message
    };
  }
}
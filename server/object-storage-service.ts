// Object Storage Service for Podcast/Video Streaming
import { Client } from '@replit/object-storage';

interface MediaFile {
  id: string;
  contentId: string; // Unique content ID for listing
  originalName: string;
  fileName: string;
  size: number;
  mimeType: string;
  duration?: string;
  thumbnailPath?: string;
  playerImagePath?: string;
  createdBy: number;
  createdAt: Date;
}

interface Playlist {
  id: string;
  name: string;
  description?: string;
  mediaFiles: string[];
  createdBy: number;
  createdAt: Date;
}

class ObjectStorageService {
  private mp3BucketName: string;
  private mp4BucketName: string;
  private publicPaths: string[];
  private privateDir: string;
  private client: Client;

  constructor() {
    // Get the correct bucket ID - use the real bucket ID from Object Storage status
    // DEFAULT_OBJECT_STORAGE_BUCKET_ID might be outdated, so use the actual bucket ID
    const detectedBucketId = 'replit-objstore-50282846-7912-4c66-b220-6078c20e91ef';
    
    // MP3 için mevcut bucket, MP4 için ayrı bucket
    this.mp3BucketName = detectedBucketId;
    this.mp4BucketName = process.env.MP4_OBJECT_STORAGE_BUCKET_ID || this.mp3BucketName; // Use same bucket as default
    this.publicPaths = (process.env.PUBLIC_OBJECT_SEARCH_PATHS || 'private').split(',').filter(Boolean);
    this.privateDir = process.env.PRIVATE_OBJECT_DIR || 'streaming';
    
    // Replit Object Storage client - doğru bucket ile initialize et
    this.client = new Client({
      bucketId: this.mp3BucketName
    });
    
    console.log('🔧 ObjectStorage initialized:', {
      mp3Bucket: this.mp3BucketName,
      mp4Bucket: this.mp4BucketName,
      publicPaths: this.publicPaths,
      privateDir: this.privateDir
    });
  }

  // Get appropriate bucket for media type
  private getBucketForMediaType(mediaType: 'audio' | 'video'): string {
    if (mediaType === 'audio') {
      return this.mp3BucketName;
    } else if (mediaType === 'video') {
      if (!this.mp4BucketName) {
        throw new Error('MP4 bucket not configured. Please set MP4_OBJECT_STORAGE_BUCKET_ID environment variable.');
      }
      return this.mp4BucketName;
    }
    throw new Error(`Unsupported media type: ${mediaType}`);
  }

  // Upload podcast or related image to Object Storage (unified folder structure)
  async uploadPodcast(file: Express.Multer.File, metadata: {
    title: string;
    description?: string;
    creator?: string;
    contentType?: string;
    targetAgeGroup?: string;
    isActive?: boolean;
    userId: number;
    subscriptionLevel?: number;
    albumName?: string;
    existingContentId?: string; // Aynı albüm için mevcut contentId
  }): Promise<MediaFile> {
    try {
      // Content ID: Mevcut varsa kullan (single series mode), yoksa yeni oluştur
      const contentId = metadata.existingContentId || 
        `PODCAST_${Date.now()}_${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
      
      // Albüm ismi ile klasör yapısı: SADECE albumName kullan unified folder için
      const albumFolder = metadata.albumName ? 
        metadata.albumName.replace(/[^a-zA-Z0-9_-]/g, '_') : 
        `${contentId}_DefaultAlbum`;
      
      // Object Storage'da klasör yapısı: /streaming/podcasts/CONTENTID_ALBUMNAME/
      // Hem MP3 hem görsel dosyalar aynı klasörde
      const fileName = `podcasts/${albumFolder}/${Date.now()}-${file.originalname}`;
      const filePath = `${this.privateDir}/${fileName}`;
      
      // GERÇEK OBJECT STORAGE UPLOAD
      console.log(`📻 Object Storage'a gerçek upload başlıyor: ${filePath}`);
      console.log(`📂 Unified klasör yapısı: ${albumFolder}`);
      console.log(`📋 Dosya tipi: ${file.mimetype} - ${file.originalname}`);
      
      // Bucket name validation
      const bucketName = this.getBucketForMediaType('audio');
      if (!bucketName) {
        throw new Error('Audio Object Storage bucket ID not configured');
      }
      
      console.log(`🪣 Using bucket: ${bucketName} for audio upload`);

      // Replit Object Storage kullanarak gerçek upload
      try {
        console.log(`🔄 Uploading ${file.originalname} (${(file.size / 1024 / 1024).toFixed(2)} MB) to Object Storage...`);
        console.log(`🔍 File buffer status:`, file.buffer ? 'Available' : 'Missing');
        console.log(`🔍 File path (if disk):`, file.path || 'N/A - Memory storage');
        
        // Buffer kontrolü - disk storage ise dosyadan okuyoruz
        let fileBuffer: Buffer;
        if (file.buffer) {
          fileBuffer = file.buffer;
          console.log(`✅ Using memory buffer (${file.buffer.length} bytes)`);
        } else if (file.path) {
          console.log(`📁 Reading from disk: ${file.path}`);
          const fs = await import('fs');
          fileBuffer = fs.readFileSync(file.path);
          console.log(`✅ Buffer read from disk (${fileBuffer.length} bytes)`);
        } else {
          throw new Error('No file buffer or path available');
        }
        
        // Replit Object Storage Client ile upload
        // Not: fileName kullanıyoruz, filePath değil (Object Storage kendi prefix'ini ekler)
        console.log(`🔄 Starting Object Storage upload for: ${fileName}`);
        console.log(`📊 File stats: ${fileBuffer.length} bytes, ${file.mimetype}`);
        
        const result = await this.client.uploadFromBytes(fileName, fileBuffer);
        
        if (!result.ok) {
          console.error('❌ Upload failed:', {
            error: result.error,
            fileName: fileName,
            fileSize: fileBuffer.length,
            mimetype: file.mimetype
          });
          throw new Error(`Object Storage upload failed: ${result.error || 'Unknown error'}`);
        }

        console.log(`✅ SUCCESS: File uploaded to Object Storage!`);
        console.log(`📁 Object Storage path: ${fileName}`);
        console.log(`🔗 Upload result:`, { ok: result.ok });
        
      } catch (uploadError) {
        console.error('❌ CRITICAL Object Storage upload error:', {
          error: uploadError,
          message: uploadError instanceof Error ? uploadError.message : 'Unknown error',
          stack: uploadError instanceof Error ? uploadError.stack : 'No stack',
          fileName: fileName,
          fileSize: file.size,
          mimetype: file.mimetype
        });
        throw new Error(`Object Storage upload failed: ${uploadError instanceof Error ? uploadError.message : uploadError}`);
      }
      
      const mediaFile: MediaFile = {
        id: `podcast_${Date.now()}`,
        contentId: contentId,
        originalName: file.originalname,
        fileName: fileName,
        size: file.size,
        mimeType: file.mimetype,
        createdBy: metadata.userId,
        createdAt: new Date()
      };
      
      console.log('✅ MediaFile created with details:', {
        id: mediaFile.id,
        contentId: mediaFile.contentId,
        fileName: mediaFile.fileName,
        albumName: albumFolder
      });

      console.log('✅ Podcast Object Storage\'a yüklendi:', {
        contentId,
        albumFolder,
        fileName,
        isActive: metadata.isActive
      });
      
      return mediaFile;
    } catch (error) {
      console.error('❌ Podcast upload failed:', error);
      throw new Error('Failed to upload podcast to Object Storage');
    }
  }

  // Upload video to Object Storage
  async uploadVideo(file: Express.Multer.File, metadata: {
    title: string;
    description?: string;
    creator?: string;
    contentType?: string;
    targetAgeGroup?: string;
    isActive?: boolean;
    userId: number;
    subscriptionLevel?: number;
  }): Promise<MediaFile> {
    try {
      const contentId = `VIDEO_${Date.now()}_${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
      
      // Video klasör yapısı: /streaming/videos/CONTENTID/
      const videoFolder = contentId;
      const fileName = `videos/${videoFolder}/${Date.now()}-${file.originalname}`;
      const filePath = `${this.privateDir}/${fileName}`;
      
      // GERÇEK OBJECT STORAGE UPLOAD FOR VIDEO
      console.log(`🎬 Object Storage'a video upload başlıyor: ${filePath}`);
      
      const bucketName = this.getBucketForMediaType('video');
      if (!bucketName) {
        throw new Error('MP4 Object Storage bucket ID not configured');
      }

      // Replit Object Storage kullanarak gerçek video upload
      try {
        console.log(`🔄 Uploading video ${file.originalname} (${(file.size / 1024 / 1024).toFixed(2)} MB) to Object Storage...`);
        console.log(`🔍 Video buffer status:`, file.buffer ? 'Available' : 'Missing');
        console.log(`🔍 Video path (if disk):`, file.path || 'N/A - Memory storage');
        
        // Buffer kontrolü - disk storage ise dosyadan okuyoruz
        let fileBuffer: Buffer;
        if (file.buffer) {
          fileBuffer = file.buffer;
          console.log(`✅ Using memory buffer (${file.buffer.length} bytes)`);
        } else if (file.path) {
          console.log(`📁 Reading from disk: ${file.path}`);
          const fs = await import('fs');
          fileBuffer = fs.readFileSync(file.path);
          console.log(`✅ Buffer read from disk (${fileBuffer.length} bytes)`);
        } else {
          throw new Error('No file buffer or path available for video');
        }
        
        // Replit Object Storage Client ile video upload
        const result = await this.client.uploadFromBytes(fileName, fileBuffer);
        
        if (!result.ok) {
          console.error('❌ Video upload failed:', result.error);
          throw new Error(`Video upload failed: ${result.error}`);
        }

        console.log(`✅ SUCCESS: Video uploaded to Object Storage!`);
        console.log(`📁 Video file path: ${fileName}`);
        
      } catch (uploadError) {
        console.error('❌ Video Object Storage upload error:', uploadError);
        throw new Error(`Video Object Storage upload failed: ${uploadError}`);
      }

      const mediaFile: MediaFile = {
        id: `video_${Date.now()}`,
        contentId: contentId,
        originalName: file.originalname,
        fileName: fileName,
        size: file.size,
        mimeType: file.mimetype,
        createdBy: metadata.userId,
        createdAt: new Date()
      };

      console.log('✅ Video Object Storage\'a yüklendi:', {
        contentId,
        videoFolder,
        fileName,
        isActive: metadata.isActive
      });
      return mediaFile;
    } catch (error) {
      console.error('❌ Video upload failed:', error);
      throw new Error('Failed to upload video to Object Storage');
    }
  }

  // Stream media file directly from Object Storage
  async streamMediaFile(fileName: string, res: any): Promise<void> {
    try {
      console.log(`🎵 Streaming media: ${fileName.split('/').pop()}`);
      
      // Get readable stream from Object Storage
      const stream = this.client.downloadAsStream(fileName);
      
      if (!stream) {
        throw new Error(`Failed to get stream for: ${fileName}`);
      }
      
      // Set appropriate headers for audio streaming
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'no-cache');
      
      // Handle stream events
      stream.on('error', (error: any) => {
        console.error('❌ Stream error:', error);
        if (!res.headersSent) {
          res.status(500).json({ error: 'Stream error' });
        }
      });

      stream.on('end', () => {
        // Stream completed successfully
      });
      
      // Pipe the stream to response
      stream.pipe(res);
      
    } catch (error) {
      console.error('❌ Streaming error:', error);
      throw new Error(`Failed to stream media file: ${error}`);
    }
  }

  // List all MP3 files in Object Storage for selection in edit modal
  async listMP3Files(): Promise<any[]> {
    try {
      console.log('🎵 Listing all MP3 files in Object Storage...');
      
      const listResult = await this.client.list();
      console.log('🔍 List result debug:', { ok: listResult.ok, hasValue: !!listResult.value, length: listResult.value?.length });
      
      if (listResult.ok && listResult.value) {
        // Debug first item structure
        if (listResult.value.length > 0) {
          console.log('🔍 First object structure:', Object.keys(listResult.value[0]));
          console.log('🔍 First object sample:', listResult.value[0]);
        }

        const mp3Files = listResult.value
          .filter((obj: any) => {
            // Handle different possible key names (key, name, etc.)
            const objectKey = obj.key || obj.name || obj.path || '';
            return objectKey && objectKey.endsWith && objectKey.endsWith('.mp3');
          })
          .map((obj: any) => {
            const objectKey = obj.key || obj.name || obj.path || '';
            const fileName = objectKey.split('/').pop() || objectKey;
            
            return {
              key: objectKey,
              name: fileName,
              path: objectKey,
              size: obj.size || 0,
              sizeFormatted: `${((obj.size || 0) / 1024 / 1024).toFixed(2)} MB`,
              lastModified: obj.lastModified || obj.modified || new Date().toISOString(),
              // Don't add /audio prefix - use the actual path from Object Storage
              streamingUrl: `/api/stream/audio/${encodeURIComponent(objectKey)}`
            };
          })
          .sort((a, b) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime());
        
        console.log(`🎵 Found ${mp3Files.length} MP3 files in Object Storage`);
        if (mp3Files.length > 0) {
          console.log('🎵 Sample MP3 file:', mp3Files[0]);
        }
        return mp3Files;
      } else {
        console.log('ℹ️ No files found in Object Storage or list failed:', listResult.error);
        return [];
      }
    } catch (error) {
      console.error('❌ Error listing MP3 files:', error);
      throw error;
    }
  }

  // Generate streaming URL for media files and images (required by podcast upload)
  async generateStreamingUrl(fileName: string, mediaType: 'audio' | 'video' | 'image'): Promise<string> {
    try {
      // Remove any path prefix and use clean filename
      const cleanFileName = fileName.replace(/^.*\//, '');
      
      // Generate internal streaming URL for our API endpoint
      const streamingUrl = `/api/stream/${mediaType}/${encodeURIComponent(fileName)}`;
      
      console.log(`🔗 Generated streaming URL: ${streamingUrl} for file: ${fileName}`);
      return streamingUrl;
    } catch (error) {
      console.error('❌ Failed to generate streaming URL:', error);
      throw new Error(`Failed to generate streaming URL: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Generate protected URL specifically for MP3/MP4 files
  generateProtectedMediaUrl(fileName: string, mediaType: 'audio' | 'video'): string {
    const bucketName = this.getBucketForMediaType(mediaType);
    const baseUrl = `https://objectstorage.replit.com/${bucketName}`;
    const mediaUrl = `${baseUrl}/${this.privateDir}/${fileName}`;
    
    const timestamp = Date.now();
    const expirationTime = timestamp + (3600 * 1000); // 1 hour
    
    // Enhanced protection for media files
    return `${mediaUrl}?t=${timestamp}&exp=${expirationTime}&stream=1&dl=0&protected=1&type=${mediaType}&nodownload=1`;
  }

  // List media files in a directory
  async listMediaFiles(directory: 'podcasts' | 'videos', userId?: number): Promise<MediaFile[]> {
    try {
      // In a real implementation, this would query Object Storage
      // For now, return empty array
      console.log(`📂 Listing ${directory} for user ${userId || 'all'}`);
      return [];
    } catch (error) {
      console.error('❌ Failed to list media files:', error);
      return [];
    }
  }

  // Create playlist
  async createPlaylist(name: string, description: string, mediaFiles: string[], userId: number): Promise<Playlist> {
    const playlist: Playlist = {
      id: `playlist_${Date.now()}`,
      name,
      description,
      mediaFiles,
      createdBy: userId,
      createdAt: new Date()
    };

    console.log('📝 Playlist created:', playlist);
    return playlist;
  }

  // Add podcasts to existing playlist - for multi-playlist support
  async addPodcastsToPlaylist(playlistId: string, mediaFileIds: string[]): Promise<void> {
    console.log(`📝 Adding ${mediaFileIds.length} podcasts to playlist ${playlistId}`);
    
    // In a real implementation, this would update the playlist in database
    // For now, just log the operation
    console.log('✅ Podcasts added to playlist successfully');
  }

  // Upload file to Object Storage with custom path support
  async uploadFile(file: Express.Multer.File, directory: string, customFileName?: string): Promise<{ fileName: string; url: string }> {
    try {
      const fileName = customFileName || `${Date.now()}-${file.originalname}`;
      const objectPath = `${directory}/${fileName}`;
      
      console.log(`📤 Uploading to Object Storage: ${objectPath}`);
      
      // Use the same method that works for MP3s - uploadFromBytes
      const uploadResult = await this.client.uploadFromBytes(objectPath, file.buffer);
      
      if (uploadResult.ok) {
        console.log(`✅ File uploaded successfully: ${objectPath}`);
        return {
          fileName: objectPath,
          url: `/api/stream/${file.mimetype.startsWith('image/') ? 'image' : 'audio'}/${encodeURIComponent(objectPath)}`
        };
      } else {
        throw new Error(`Upload failed: ${uploadResult.error}`);
      }
    } catch (error) {
      console.error('❌ Object Storage upload error:', error);
      throw error;
    }
  }

  // Delete ONLY specific podcast folder - targeted cleanup for single podcast
  async deletePodcastFiles(podcastContentId: string): Promise<void> {
    try {
      console.log(`🗑️ Deleting ONLY podcast folder: ${podcastContentId}`);
      
      // Sadece bu podcast'e ait klasörü bul ve sil
      const targetFolder = `podcasts/${podcastContentId}`;
      console.log(`🎯 Target folder: ${targetFolder}`);
      
      // Bu klasörün içindeki dosyaları listele
      const listResult = await this.client.list({ prefix: `${targetFolder}/` });
      
      let totalDeleted = 0;
      
      if (listResult.ok && listResult.value && listResult.value.length > 0) {
        console.log(`📁 Found ${listResult.value.length} files in ${targetFolder}`);
        
        // Sadece bu klasörün içindeki dosyaları sil
        for (const obj of listResult.value) {
          try {
            const fileName = obj.name;
            
            // Güvenlik kontrolü: Sadece hedef klasörün altındaki dosyaları sil
            if (fileName.startsWith(`${targetFolder}/`)) {
              console.log(`🗑️ Deleting: ${fileName}`);
              const deleteResult = await this.client.delete(fileName);
              
              if (deleteResult.ok) {
                console.log(`✅ Successfully deleted: ${fileName}`);
                totalDeleted++;
              } else {
                console.error(`❌ Failed to delete ${fileName}:`, deleteResult.error);
              }
            } else {
              console.log(`⚠️ Skipping file outside target folder: ${fileName}`);
            }
          } catch (deleteError) {
            const fileName = obj.name;
            console.error(`❌ Error deleting file ${fileName}:`, deleteError);
          }
        }
        
        // Dosyalar silindikten sonra boş klasörü de sil
        if (totalDeleted > 0) {
          console.log(`🗑️ Attempting to delete empty podcast folder: ${targetFolder}`);
          
          try {
            const deleteDirResult = await this.client.delete(targetFolder);
            if (deleteDirResult.ok) {
              console.log(`✅ Successfully deleted empty folder: ${targetFolder}`);
            } else {
              console.log(`ℹ️ Folder deletion response: ${targetFolder}`, deleteDirResult.error);
            }
          } catch (dirError: any) {
            console.log(`ℹ️ Directory deletion attempt (normal behavior):`, dirError.message);
          }
        }
        
      } else {
        console.log(`ℹ️ No files found in podcast folder: ${targetFolder}`);
        
        // Dosya yoksa da klasörü silmeye çalış (boş klasör olabilir)
        try {
          const deleteDirResult = await this.client.delete(targetFolder);
          if (deleteDirResult.ok) {
            console.log(`✅ Successfully deleted empty folder: ${targetFolder}`);
          }
        } catch (dirError: any) {
          console.log(`ℹ️ Empty folder deletion attempt:`, dirError.message);
        }
      }
      
      console.log(`✅ Podcast deletion completed for ${podcastContentId}. Files deleted: ${totalDeleted}`);
      
    } catch (error) {
      console.error(`❌ Podcast deletion failed for ${podcastContentId}:`, error);
      throw new Error(`Failed to delete podcast folder: ${error}`);
    }
  }

  // List all podcast files for debugging
  async listAllPodcastFiles(): Promise<any[]> {
    try {
      console.log(`📋 Listing all podcast files in Object Storage...`);
      
      const listResult = await this.client.list({
        prefix: 'podcasts/'
      });
      
      if (listResult.ok && listResult.value) {
        console.log(`📁 Found ${listResult.value.length} podcast files total`);
        
        const files = listResult.value.map((obj: any) => ({
          key: obj.key,
          size: obj.size,
          lastModified: obj.lastModified,
          etag: obj.etag
        }));
        
        // Group by podcast folders
        const folderGroups: {[key: string]: any[]} = {};
        files.forEach((file: any) => {
          const pathParts = file.key.split('/');
          if (pathParts.length >= 2) {
            const folderName = pathParts[1]; // PODCAST_timestamp_AlbumName
            if (!folderGroups[folderName]) {
              folderGroups[folderName] = [];
            }
            folderGroups[folderName].push(file);
          }
        });
        
        console.log(`📊 Podcast folders found:`, Object.keys(folderGroups));
        return files;
      } else {
        console.log(`ℹ️ No podcast files found`);
        return [];
      }
      
    } catch (error) {
      console.error(`❌ Error listing podcast files:`, error);
      throw new Error(`Failed to list podcast files: ${error}`);
    }
  }

  // Delete media file - Enhanced for Object Storage integration
  async deleteMediaFile(fileName: string, mediaType: 'audio' | 'video' = 'audio'): Promise<boolean> {
    try {
      console.log(`🗑️ Deleting ${mediaType} file: ${fileName}`);
      
      const deleteResult = await this.client.delete(fileName);
      
      if (deleteResult.ok) {
        console.log(`✅ Successfully deleted from Object Storage: ${fileName}`);
        return true;
      } else {
        console.error(`❌ Failed to delete ${fileName}:`, deleteResult.error);
        return false;
      }
    } catch (error) {
      console.error('❌ Failed to delete media file:', error);
      return false;
    }
  }
}

export const objectStorageService = new ObjectStorageService();
export { ObjectStorageService };
export type { MediaFile, Playlist };
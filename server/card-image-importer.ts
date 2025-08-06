import * as fs from 'fs';
import * as path from 'path';
import { pipeline } from 'stream/promises';
import fetch from 'node-fetch';

export interface DeckImageConfig {
  id: number;
  name: string;
  imageName: string;
  baseUrl: string;
}

// Configuration for each deck based on nefes21.org structure
export const DECK_CONFIGS: DeckImageConfig[] = [
  { id: 1, name: 'olumlama', imageName: 'olumlama_kartlari.jpg', baseUrl: 'https://nefes21.org/cards/' },
  { id: 2, name: 'farkindalik', imageName: 'farkindalik_kartlari.jpg', baseUrl: 'https://nefes21.org/cards/' },
  { id: 3, name: 'gelisim', imageName: 'gelisim_kartlari.jpg', baseUrl: 'https://nefes21.org/cards/' },
  { id: 4, name: 'denge', imageName: 'denge_kartlari.jpg', baseUrl: 'https://nefes21.org/cards/' },
  { id: 5, name: 'motivasyon', imageName: 'motivasyon_kartlari.jpg', baseUrl: 'https://nefes21.org/cards/' },
  { id: 6, name: 'tasavvuf', imageName: 'tasavvuf_kartlari.jpg', baseUrl: 'https://nefes21.org/cards/' },
  { id: 7, name: 'niyet', imageName: 'niyet_kartlari.jpg', baseUrl: 'https://nefes21.org/cards/' },
  { id: 8, name: 'duygu', imageName: 'duygu_karti.jpg', baseUrl: 'https://nefes21.org/cards/' }
];

/**
 * Downloads an image from URL and saves it to the specified path
 */
async function downloadImage(url: string, filePath: string): Promise<boolean> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      console.error(`Failed to download ${url}: ${response.statusText}`);
      return false;
    }

    // Ensure directory exists
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Download and save the image
    const fileStream = fs.createWriteStream(filePath);
    await pipeline(response.body, fileStream);
    
    console.log(`✓ Downloaded: ${url} -> ${filePath}`);
    return true;
  } catch (error) {
    console.error(`Error downloading ${url}:`, error);
    return false;
  }
}

/**
 * Copies existing card images from uploads folder to public folder
 */
async function copyExistingImages(): Promise<void> {
  const sourceDir = 'uploads/web/nefes21org/httpdocs/storage/app/public/uploads/decks';
  const targetDir = 'public/images/cards';

  if (!fs.existsSync(sourceDir)) {
    console.log('Source directory not found, skipping existing image copy');
    return;
  }

  // Ensure target directory exists
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  try {
    const deckFolders = fs.readdirSync(sourceDir);
    for (const deckFolder of deckFolders) {
      const deckPath = path.join(sourceDir, deckFolder);
      if (fs.statSync(deckPath).isDirectory()) {
        const files = fs.readdirSync(deckPath);
        for (const file of files) {
          if (file.match(/\.(jpg|jpeg|png)$/i)) {
            const sourcePath = path.join(deckPath, file);
            const targetPath = path.join(targetDir, `${deckFolder}_${file}`);
            fs.copyFileSync(sourcePath, targetPath);
            console.log(`✓ Copied: ${sourcePath} -> ${targetPath}`);
          }
        }
      }
    }
  } catch (error) {
    console.error('Error copying existing images:', error);
  }
}

/**
 * Download all deck cover images from nefes21.org
 */
export async function importDeckImages(): Promise<void> {
  console.log('🎨 Starting deck image import...');
  
  const targetDir = 'public/images/cards';
  
  // Ensure target directory exists
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  // Copy existing images first
  await copyExistingImages();

  // Download new deck cover images
  let successCount = 0;
  for (const deck of DECK_CONFIGS) {
    const imageUrl = `${deck.baseUrl}${deck.imageName}`;
    const imagePath = path.join(targetDir, deck.imageName);
    
    console.log(`📥 Downloading ${deck.name} deck image...`);
    const success = await downloadImage(imageUrl, imagePath);
    if (success) {
      successCount++;
    }
  }

  console.log(`\n✅ Import completed! ${successCount}/${DECK_CONFIGS.length} deck images downloaded`);
  console.log(`📁 Images saved to: ${targetDir}`);
}

/**
 * Update deck cover images in database to use imported images
 */
export function getDeckImagePath(deckId: number): string {
  const config = DECK_CONFIGS.find(c => c.id === deckId);
  if (config) {
    return `/images/cards/${config.imageName}`;
  }
  return `/images/decks/${deckId}.svg`; // Fallback to SVG
}
# NEFES21 Unified Platform

## Overview
NEFES21 is a comprehensive personal development platform that unifies existing websites (nefes21.org, nefes21.com, kisiselgelisim.tv) into a modern, Netflix-inspired learning environment. It offers extensive guest-friendly content browsing, a multi-role user system, comprehensive admin panels, and integrated content management for courses, events, blogs, comments, and a bookstore. The vision is to create a dynamic space for personal growth and awareness, leveraging AI for content enhancement and personalization.

## User Preferences
Preferred communication style: Simple, everyday language.
Development location: ALL development work must be done in nefes21-unified-platform folder ONLY.
Reference folders: nefes21org, nefes21com, kisiselgelisimtv are for reference only - NO development work.
**DEPLOYMENT RULE**: NEVER upload nefes21org, nefes21com, kisiselgelisimtv folders during deployment. These are reference-only folders.
Guest-friendly approach: Visitors should NOT feel forced to register. Extensive content browsing without login, organic discovery of membership benefits through site exploration.
Design philosophy: Netflix-inspired UI that looks like Netflix's logged-in screen even for guests.
Color contrast rule: ALL buttons and text must have proper contrast with their backgrounds. Light text on dark backgrounds, dark text on light backgrounds. Always ensure readability and accessibility.

## System Architecture

### Frontend
- **Framework**: React 18 with TypeScript
- **Styling**: Tailwind CSS with Radix UI components (shadcn/ui)
- **State Management**: TanStack Query (React Query) for server state, Zustand for client state
- **Routing**: Wouter for client-side routing
- **Build Tool**: Vite

### Backend
- **Framework**: Express.js with TypeScript
- **Runtime**: Node.js with ESM modules
- **Database ORM**: Drizzle ORM configured for PostgreSQL
- **Authentication**: JWT-based with role-based authorization (admin, author, member)
- **File Processing**: Multer for file uploads, AdmZip for archive extraction
- **Upload Resilience**: Advanced session persistence system with immediate database commits to prevent data loss during server restarts
- **AI Integration**: OpenAI GPT-4o mini for all AI operations (content categorization, reading time analysis, image generation, content enhancement, translation), with robust retry mechanisms and real-time progress via Server-Sent Events (SSE).

### Core Features & Design Patterns
- **Unified Platform**: Monorepo structure consolidating three distinct websites.
- **Content Management System**: Comprehensive CRUD operations for articles, courses, events, and other content types, with rich text editor, image uploads, and SEO support.
- **Multi-Author System**: Secure isolation of content by author, ensuring authors can only manage their own articles.
- **Advanced Translation System**: Ultra-robust bulk translation with zero-failure guarantee, including anti-429 (rate limit) system, infinite retry logic, auto-resume, real-time progress via SSE, cultural adaptation, and duplicate prevention.
- **Duplicate Detection & Cleanup**: Manual duplicate management system with intelligent detection, multi-select interface, bulk delete operations, and language filtering.
- **Automatic Continuous Restart System**: Intelligent auto-restart for incomplete translations, continuously monitoring and resuming until all translations are complete.
- **AI Categorization**: Automated content categorization based on emotional topics.
- **AI Image Generation**: DALL-E and Gemini (via OpenAI) integration for generating contextually relevant, text-free cover images, saved locally.
- **File Upload System**: Robust chunked upload system with resumable functionality for large files (up to 5GB), direct folder uploads, and various file types.
- **Resilient Upload System**: Revolutionary session persistence with immediate database commits - prevents complete data loss during server restarts. Each processed file is immediately saved to database, enabling recovery and continuation of interrupted uploads.
- **Podcast/Video Streaming System**: Object Storage-based streaming with intelligent folder upload, series-level image management, auto-metadata extraction, and Netflix-style UI. Supports single podcast series mode where multiple MP3s form one series with episodes.
- **User Management**: Role-based access control, user authentication, and comprehensive user lists for admin.
- **Deck Management**: System for creating and drawing personal development "cards" from predefined decks.
- **Dynamic Content**: Editable pages, hero images, and motivational content.
- **Podcast Integration**: Comprehensive podcast section with featured episodes, categories, and statistics.

### Database Schema
- **PostgreSQL**: Primary database (using Neon serverless for production).
- **Key Tables**: `content_articles`, `blog_categories`, `blog_subcategories`, `projects`, `upload_chunks`, `project_files`, `deck_layouts`, `kgtv_mail_list`, `nefes21_premium_users`, `content_languages`.

## External Dependencies
- **@neondatabase/serverless**: PostgreSQL connection.
- **@tanstack/react-query**: Server state management.
- **@radix-ui/*** (shadcn/ui): Headless UI components.
- **drizzle-orm**: Type-safe database ORM.
- **multer**: File upload middleware.
- **adm-zip**: ZIP file extraction.
- **SendGrid**: Email system.
- **OpenAI API**: For all AI services.
- **Vite**: Frontend build tool.
- **TypeScript**: Language.
- **Tailwind CSS**: Styling framework.
- **ESBuild**: Backend bundling.
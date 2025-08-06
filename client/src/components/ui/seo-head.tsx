import { useEffect } from 'react';

interface SEOHeadProps {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  url?: string;
  type?: 'website' | 'article' | 'product';
  siteName?: string;
}

export function SEOHead({
  title = "NEFES21 - Kişisel Gelişim Platformu",
  description = "Kişisel gelişim, aströloji, numeroloji ve enerji analiziyle hayatınızı dönüştürün.",
  keywords = "kişisel gelişim, aströloji, numeroloji, enerji analizi, online kurslar",
  image = "/images/default-og.jpg",
  url,
  type = "website",
  siteName = "NEFES21"
}: SEOHeadProps) {
  
  useEffect(() => {
    // Update document title
    document.title = title;

    // Update meta description
    updateMetaTag('description', description);
    
    // Update meta keywords
    updateMetaTag('keywords', keywords);

    // Update Open Graph tags
    updateMetaProperty('og:title', title);
    updateMetaProperty('og:description', description);
    updateMetaProperty('og:image', getFullImageUrl(image));
    updateMetaProperty('og:type', type);
    updateMetaProperty('og:site_name', siteName);
    
    if (url) {
      updateMetaProperty('og:url', url);
    }

    // Update Twitter Card tags
    updateMetaName('twitter:card', 'summary_large_image');
    updateMetaName('twitter:title', title);
    updateMetaName('twitter:description', description);
    updateMetaName('twitter:image', getFullImageUrl(image));

    // Update canonical URL if provided
    if (url) {
      updateCanonicalUrl(url);
    }
  }, [title, description, keywords, image, url, type, siteName]);

  return null; // This component doesn't render anything
}

function updateMetaTag(name: string, content: string) {
  let element = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement;
  
  if (!element) {
    element = document.createElement('meta');
    element.name = name;
    document.head.appendChild(element);
  }
  
  element.content = content;
}

function updateMetaProperty(property: string, content: string) {
  let element = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement;
  
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute('property', property);
    document.head.appendChild(element);
  }
  
  element.content = content;
}

function updateMetaName(name: string, content: string) {
  let element = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement;
  
  if (!element) {
    element = document.createElement('meta');
    element.name = name;
    document.head.appendChild(element);
  }
  
  element.content = content;
}

function updateCanonicalUrl(url: string) {
  let element = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
  
  if (!element) {
    element = document.createElement('link');
    element.rel = 'canonical';
    document.head.appendChild(element);
  }
  
  element.href = url;
}

function getFullImageUrl(imagePath: string): string {
  if (imagePath.startsWith('http')) {
    return imagePath;
  }
  
  const baseUrl = window.location.origin;
  return `${baseUrl}${imagePath.startsWith('/') ? imagePath : '/' + imagePath}`;
}
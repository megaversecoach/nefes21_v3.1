export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export const getFileExtension = (filename: string): string => {
  return filename.toLowerCase().substring(filename.lastIndexOf('.') + 1);
};

export const isImageFile = (filename: string): boolean => {
  const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg'];
  return imageExtensions.includes(getFileExtension(filename));
};

export const isTextFile = (filename: string): boolean => {
  const textExtensions = [
    'txt', 'md', 'js', 'jsx', 'ts', 'tsx', 'html', 'css', 'scss', 'sass',
    'json', 'xml', 'yaml', 'yml', 'py', 'java', 'c', 'cpp', 'h', 'php',
    'rb', 'go', 'rs', 'swift', 'kt', 'vue', 'svelte'
  ];
  return textExtensions.includes(getFileExtension(filename));
};

export const getMimeType = (filename: string): string => {
  const ext = getFileExtension(filename);
  const mimeTypes: Record<string, string> = {
    'js': 'application/javascript',
    'jsx': 'application/javascript',
    'ts': 'application/typescript',
    'tsx': 'application/typescript',
    'html': 'text/html',
    'css': 'text/css',
    'scss': 'text/scss',
    'sass': 'text/sass',
    'json': 'application/json',
    'md': 'text/markdown',
    'txt': 'text/plain',
    'py': 'text/x-python',
    'java': 'text/x-java',
    'xml': 'application/xml',
    'yaml': 'application/yaml',
    'yml': 'application/yaml',
  };
  return mimeTypes[ext] || 'text/plain';
};

export const getLanguageFromExtension = (filename: string): string => {
  const ext = getFileExtension(filename);
  const languages: Record<string, string> = {
    'js': 'JavaScript',
    'jsx': 'JavaScript',
    'ts': 'TypeScript',
    'tsx': 'TypeScript',
    'html': 'HTML',
    'css': 'CSS',
    'scss': 'SCSS',
    'sass': 'Sass',
    'json': 'JSON',
    'md': 'Markdown',
    'py': 'Python',
    'java': 'Java',
    'xml': 'XML',
    'yaml': 'YAML',
    'yml': 'YAML',
    'c': 'C',
    'cpp': 'C++',
    'h': 'C Header',
    'php': 'PHP',
    'rb': 'Ruby',
    'go': 'Go',
    'rs': 'Rust',
    'swift': 'Swift',
    'kt': 'Kotlin',
    'vue': 'Vue',
    'svelte': 'Svelte',
  };
  return languages[ext] || 'Text';
};

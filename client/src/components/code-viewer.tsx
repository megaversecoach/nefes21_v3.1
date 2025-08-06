import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Copy, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { Project, ProjectFile } from "@shared/schema";

interface CodeViewerProps {
  project: Project | null;
  filePath: string | null;
}

export function CodeViewer({ project, filePath }: CodeViewerProps) {
  const { toast } = useToast();

  const { data: fileData, isLoading } = useQuery({
    queryKey: ["/api/projects", project?.id, "files", "content"],
    queryFn: async () => {
      if (!project || !filePath) return null;
      const response = await fetch(
        `/api/projects/${project.id}/files/content?path=${encodeURIComponent(filePath)}`
      );
      if (!response.ok) throw new Error("Failed to fetch file content");
      return response.json();
    },
    enabled: !!project && !!filePath,
  });

  const copyToClipboard = async () => {
    if (!fileData?.content) return;
    
    try {
      await navigator.clipboard.writeText(fileData.content);
      toast({
        title: "Copied to clipboard",
        description: "File content has been copied to your clipboard.",
      });
    } catch (error) {
      toast({
        title: "Failed to copy",
        description: "Could not copy content to clipboard.",
        variant: "destructive",
      });
    }
  };

  const downloadFile = () => {
    if (!fileData?.content || !fileData?.file) return;
    
    const blob = new Blob([fileData.content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileData.file.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getLanguageFromMimeType = (mimeType: string) => {
    const languageMap: Record<string, string> = {
      'application/javascript': 'JavaScript',
      'application/typescript': 'TypeScript',
      'text/html': 'HTML',
      'text/css': 'CSS',
      'text/scss': 'SCSS',
      'text/sass': 'Sass',
      'application/json': 'JSON',
      'text/markdown': 'Markdown',
      'text/x-python': 'Python',
      'text/x-java': 'Java',
      'application/xml': 'XML',
      'application/yaml': 'YAML',
    };
    return languageMap[mimeType] || 'Text';
  };

  const getFileIcon = (mimeType: string) => {
    // Return appropriate icon based on file type
    if (mimeType?.includes('javascript')) return '🟨';
    if (mimeType?.includes('typescript')) return '🔷';
    if (mimeType?.includes('html')) return '🌐';
    if (mimeType?.includes('css')) return '🎨';
    if (mimeType?.includes('json')) return '📄';
    if (mimeType?.includes('markdown')) return '📝';
    if (mimeType?.includes('python')) return '🐍';
    if (mimeType?.includes('java')) return '☕';
    return '📄';
  };

  const renderLineNumbers = (content: string) => {
    const lines = content.split('\n');
    return lines.map((_, index) => (
      <div key={index} className="code-line-number text-right pr-4">
        {index + 1}
      </div>
    ));
  };

  const renderCodeContent = (content: string) => {
    const lines = content.split('\n');
    return lines.map((line, index) => (
      <div key={index} className="code-line">
        {line || '\u00A0'} {/* Non-breaking space for empty lines */}
      </div>
    ));
  };

  if (!project || !filePath) {
    return (
      <div className="flex-1 flex items-center justify-center bg-github-code">
        <div className="text-center">
          <div className="text-4xl mb-4">📁</div>
          <h3 className="text-lg font-medium github-text mb-2">No file selected</h3>
          <p className="text-sm github-grey">
            Select a file from the project explorer to view its contents
          </p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-github-code">
        <div className="text-center">
          <div className="loading-spinner w-8 h-8 mx-auto mb-4"></div>
          <p className="text-sm github-grey">Loading file content...</p>
        </div>
      </div>
    );
  }

  if (!fileData?.file) {
    return (
      <div className="flex-1 flex items-center justify-center bg-github-code">
        <div className="text-center">
          <div className="text-4xl mb-4">❌</div>
          <h3 className="text-lg font-medium github-text mb-2">File not found</h3>
          <p className="text-sm github-grey">
            The selected file could not be loaded
          </p>
        </div>
      </div>
    );
  }

  const file = fileData.file as ProjectFile;
  const content = fileData.content;

  if (file.type === 'directory') {
    return (
      <div className="flex-1 flex items-center justify-center bg-github-code">
        <div className="text-center">
          <div className="text-4xl mb-4">📁</div>
          <h3 className="text-lg font-medium github-text mb-2">Directory</h3>
          <p className="text-sm github-grey">
            This is a directory. Select a file to view its contents.
          </p>
        </div>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="flex-1 flex flex-col">
        {/* Content Header */}
        <div className="border-b github-border px-6 py-4 bg-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <span className="text-lg">{getFileIcon(file.mimeType || '')}</span>
              <span className="font-medium github-text">{file.name}</span>
              {file.size && (
                <span className="text-sm github-grey">{formatFileSize(file.size)}</span>
              )}
              <Badge variant="secondary">
                {getLanguageFromMimeType(file.mimeType || '')}
              </Badge>
            </div>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center github-code-bg">
          <div className="text-center">
            <div className="text-4xl mb-4">🔒</div>
            <h3 className="text-lg font-medium github-text mb-2">Binary file</h3>
            <p className="text-sm github-grey">
              This file cannot be displayed as text
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      {/* Content Header */}
      <div className="border-b github-border px-6 py-4 bg-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="text-lg">{getFileIcon(file.mimeType || '')}</span>
            <span className="font-medium github-text">{file.name}</span>
            {file.size && (
              <span className="text-sm github-grey">{formatFileSize(file.size)}</span>
            )}
            <Badge variant="secondary">
              {getLanguageFromMimeType(file.mimeType || '')}
            </Badge>
          </div>
          <div className="flex items-center space-x-2">
            <Button variant="outline" size="sm" onClick={copyToClipboard}>
              <Copy size={16} className="mr-1" />
              Copy
            </Button>
            <Button variant="outline" size="sm" onClick={downloadFile}>
              <Download size={16} className="mr-1" />
              Download
            </Button>
          </div>
        </div>
      </div>

      {/* Code Editor/Viewer */}
      <div className="flex-1 overflow-hidden github-code-bg">
        <div className="flex h-full">
          {/* Line Numbers */}
          <div className="bg-white border-r github-border px-3 py-4 select-none">
            <div className="font-code text-sm github-grey leading-6">
              {renderLineNumbers(content)}
            </div>
          </div>

          {/* Code Content */}
          <ScrollArea className="flex-1">
            <pre className="font-code text-sm p-4 leading-6 github-text">
              <code>{renderCodeContent(content)}</code>
            </pre>
          </ScrollArea>
        </div>
      </div>
    </div>
  );
}

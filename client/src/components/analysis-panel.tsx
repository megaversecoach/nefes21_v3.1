import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronUp, ChevronDown, BarChart3, Package, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Project, ProjectFile } from "@shared/schema";

interface AnalysisPanelProps {
  isOpen: boolean;
  onToggle: () => void;
  project: Project | null;
  selectedFile: string | null;
}

export function AnalysisPanel({
  isOpen,
  onToggle,
  project,
  selectedFile,
}: AnalysisPanelProps) {
  const { data: files } = useQuery({
    queryKey: ["/api/projects", project?.id, "files"],
    enabled: !!project && project.status === "ready",
  });

  const { data: fileContent } = useQuery({
    queryKey: ["/api/projects", project?.id, "files", "content"],
    queryFn: async () => {
      if (!project || !selectedFile) return null;
      const response = await fetch(
        `/api/projects/${project.id}/files/content?path=${encodeURIComponent(selectedFile)}`
      );
      if (!response.ok) return null;
      return response.json();
    },
    enabled: !!project && !!selectedFile,
  });

  // Analyze project statistics
  const projectStats = useMemo(() => {
    if (!files) return null;

    const stats = {
      totalFiles: 0,
      totalDirectories: 0,
      totalSize: 0,
      fileTypes: {} as Record<string, number>,
      languages: {} as Record<string, number>,
    };

    (files as ProjectFile[]).forEach((file: ProjectFile) => {
      if (file.type === 'file') {
        stats.totalFiles++;
        if (file.size) stats.totalSize += file.size;

        const ext = file.name.toLowerCase().split('.').pop() || 'no-ext';
        stats.fileTypes[ext] = (stats.fileTypes[ext] || 0) + 1;

        // Map file extensions to languages
        const languageMap: Record<string, string> = {
          js: 'JavaScript',
          jsx: 'JavaScript',
          ts: 'TypeScript',
          tsx: 'TypeScript',
          html: 'HTML',
          css: 'CSS',
          scss: 'SCSS',
          sass: 'Sass',
          json: 'JSON',
          md: 'Markdown',
          py: 'Python',
          java: 'Java',
          xml: 'XML',
          yaml: 'YAML',
          yml: 'YAML',
        };

        const language = languageMap[ext] || 'Other';
        stats.languages[language] = (stats.languages[language] || 0) + 1;
      } else {
        stats.totalDirectories++;
      }
    });

    return stats;
  }, [files]);

  // Analyze selected file
  const fileStats = useMemo(() => {
    if (!fileContent?.content) return null;

    const content = fileContent.content as string;
    const lines = content.split('\n');
    
    let codeLines = 0;
    let commentLines = 0;
    let blankLines = 0;

    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) {
        blankLines++;
      } else if (
        trimmed.startsWith('//') ||
        trimmed.startsWith('/*') ||
        trimmed.startsWith('*') ||
        trimmed.startsWith('#') ||
        trimmed.startsWith('<!--')
      ) {
        commentLines++;
      } else {
        codeLines++;
      }
    });

    return {
      totalLines: lines.length,
      codeLines,
      commentLines,
      blankLines,
      characters: content.length,
      words: content.split(/\s+/).filter(word => word.length > 0).length,
    };
  }, [fileContent]);

  // Detect potential dependencies
  const dependencies = useMemo(() => {
    if (!files) return [];

    const deps: Array<{ name: string; version?: string; type: 'dependency' | 'devDependency' }> = [];
    
    // Look for package.json
    const packageJsonFile = (files as ProjectFile[]).find((f: ProjectFile) => f.name === 'package.json' && f.content);
    if (packageJsonFile?.content) {
      try {
        const packageJson = JSON.parse(packageJsonFile.content);
        
        if (packageJson.dependencies) {
          Object.entries(packageJson.dependencies).forEach(([name, version]) => {
            deps.push({ name, version: version as string, type: 'dependency' });
          });
        }
        
        if (packageJson.devDependencies) {
          Object.entries(packageJson.devDependencies).forEach(([name, version]) => {
            deps.push({ name, version: version as string, type: 'devDependency' });
          });
        }
      } catch (error) {
        console.warn('Failed to parse package.json', error);
      }
    }

    return deps.slice(0, 10); // Limit to first 10 dependencies
  }, [files]);

  // Detect potential issues
  const issues = useMemo(() => {
    const issueList: Array<{ type: 'warning' | 'error' | 'suggestion'; message: string }> = [];

    if (fileContent?.content) {
      const content = fileContent.content;
      
      // Check for TODO comments
      const todoMatches = content.match(/TODO:|FIXME:|HACK:/gi);
      if (todoMatches) {
        issueList.push({
          type: 'suggestion',
          message: `${todoMatches.length} TODO/FIXME comment(s) found`,
        });
      }

      // Check for console.log statements
      const consoleMatches = content.match(/console\.log/g);
      if (consoleMatches) {
        issueList.push({
          type: 'warning',
          message: `${consoleMatches.length} console.log statement(s) found`,
        });
      }

      // Check for missing semicolons (basic check)
      if (fileContent.file?.mimeType?.includes('javascript')) {
        const lines = content.split('\n');
        const missingSemicolons = lines.filter((line: string) => {
          const trimmed = line.trim();
          return trimmed && 
                 !trimmed.endsWith(';') && 
                 !trimmed.endsWith('{') && 
                 !trimmed.endsWith('}') &&
                 !trimmed.startsWith('//') &&
                 !trimmed.startsWith('/*') &&
                 !trimmed.includes('if (') &&
                 !trimmed.includes('for (') &&
                 !trimmed.includes('while (');
        }).length;
        
        if (missingSemicolons > 0) {
          issueList.push({
            type: 'suggestion',
            message: `${missingSemicolons} line(s) may be missing semicolons`,
          });
        }
      }
    }

    return issueList;
  }, [fileContent]);

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (!project) {
    return null;
  }

  return (
    <div className="border-t github-border bg-github-bg">
      <div className="px-6 py-3 border-b github-border">
        <div className="flex items-center justify-between">
          <h3 className="font-medium github-text">Code Analysis</h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggle}
            className="github-grey hover:github-text"
          >
            {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </Button>
        </div>
      </div>
      
      {isOpen && (
        <div className="px-6 py-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* File Statistics */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center">
                  <BarChart3 className="github-blue mr-2" size={16} />
                  {selectedFile ? 'File Statistics' : 'Project Statistics'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {selectedFile && fileStats ? (
                  <>
                    <div className="flex justify-between text-sm">
                      <span className="github-grey">Total Lines:</span>
                      <span className="font-medium github-text">{fileStats.totalLines}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="github-grey">Code Lines:</span>
                      <span className="font-medium github-text">{fileStats.codeLines}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="github-grey">Comments:</span>
                      <span className="font-medium github-text">{fileStats.commentLines}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="github-grey">Blank Lines:</span>
                      <span className="font-medium github-text">{fileStats.blankLines}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="github-grey">Characters:</span>
                      <span className="font-medium github-text">{fileStats.characters}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="github-grey">Words:</span>
                      <span className="font-medium github-text">{fileStats.words}</span>
                    </div>
                  </>
                ) : projectStats ? (
                  <>
                    <div className="flex justify-between text-sm">
                      <span className="github-grey">Total Files:</span>
                      <span className="font-medium github-text">{projectStats.totalFiles}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="github-grey">Directories:</span>
                      <span className="font-medium github-text">{projectStats.totalDirectories}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="github-grey">Total Size:</span>
                      <span className="font-medium github-text">{formatFileSize(projectStats.totalSize)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="github-grey">Languages:</span>
                      <span className="font-medium github-text">{Object.keys(projectStats.languages).length}</span>
                    </div>
                  </>
                ) : (
                  <div className="text-sm github-grey">No statistics available</div>
                )}
              </CardContent>
            </Card>

            {/* Dependencies */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center">
                  <Package className="github-blue mr-2" size={16} />
                  Dependencies
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {dependencies.length > 0 ? (
                  dependencies.map(dep => (
                    <div key={dep.name} className="flex items-center justify-between text-sm">
                      <span className="github-text truncate">{dep.name}</span>
                      <Badge 
                        variant={dep.type === 'dependency' ? 'default' : 'secondary'}
                        className="text-xs"
                      >
                        {dep.version}
                      </Badge>
                    </div>
                  ))
                ) : (
                  <div className="text-sm github-grey">No dependencies found</div>
                )}
              </CardContent>
            </Card>

            {/* Issues Found */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center">
                  <AlertTriangle className="text-yellow-500 mr-2" size={16} />
                  Issues Found
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {issues.length > 0 ? (
                  issues.map((issue, index) => (
                    <div key={index} className="flex items-center justify-between text-sm">
                      <span className="github-text">{issue.message}</span>
                      <Badge 
                        variant={
                          issue.type === 'error' ? 'destructive' :
                          issue.type === 'warning' ? 'secondary' : 'outline'
                        }
                        className="text-xs"
                      >
                        {issue.type}
                      </Badge>
                    </div>
                  ))
                ) : (
                  <div className="text-sm github-grey">No issues detected</div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

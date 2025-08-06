import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronRight as ChevronRightIcon,
  Search,
  Folder,
  FolderOpen,
  File,
  Minimize2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Project, ProjectFile } from "@shared/schema";

interface FileTreeSidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  project: Project | null;
  onFileSelect: (filePath: string) => void;
  selectedFile: string | null;
}

interface FileTreeNode {
  file: ProjectFile;
  children: FileTreeNode[];
  isExpanded: boolean;
}

export function FileTreeSidebar({
  isOpen,
  onToggle,
  project,
  onFileSelect,
  selectedFile,
}: FileTreeSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());

  const { data: files } = useQuery({
    queryKey: ["/api/projects", project?.id, "files"],
    enabled: !!project && project.status === "ready",
  });

  const { data: searchResults } = useQuery({
    queryKey: ["/api/projects", project?.id, "search"],
    queryFn: async () => {
      if (!project || !searchQuery.trim()) return [];
      const response = await fetch(
        `/api/projects/${project.id}/search?q=${encodeURIComponent(searchQuery.trim())}`
      );
      if (!response.ok) throw new Error("Search failed");
      return response.json();
    },
    enabled: !!project && !!searchQuery.trim(),
  });

  // Build file tree structure
  const fileTree = useMemo(() => {
    if (!files) return [];

    const displayFiles = searchQuery.trim() ? searchResults || [] : files;
    const tree: FileTreeNode[] = [];
    const nodeMap = new Map<string, FileTreeNode>();

    // First pass: create all nodes
    displayFiles.forEach((file: ProjectFile) => {
      const node: FileTreeNode = {
        file,
        children: [],
        isExpanded: expandedFolders.has(file.path),
      };
      nodeMap.set(file.path, node);
    });

    // Second pass: build tree structure
    displayFiles.forEach((file: ProjectFile) => {
      const node = nodeMap.get(file.path)!;
      
      if (file.parentPath && nodeMap.has(file.parentPath)) {
        const parent = nodeMap.get(file.parentPath)!;
        parent.children.push(node);
      } else {
        tree.push(node);
      }
    });

    // Sort children: directories first, then files
    const sortNodes = (nodes: FileTreeNode[]) => {
      nodes.sort((a, b) => {
        if (a.file.type === 'directory' && b.file.type === 'file') return -1;
        if (a.file.type === 'file' && b.file.type === 'directory') return 1;
        return a.file.name.localeCompare(b.file.name);
      });
      nodes.forEach(node => sortNodes(node.children));
    };

    sortNodes(tree);
    return tree;
  }, [files, searchResults, searchQuery, expandedFolders]);

  const toggleFolder = (folderPath: string) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(folderPath)) {
      newExpanded.delete(folderPath);
    } else {
      newExpanded.add(folderPath);
    }
    setExpandedFolders(newExpanded);
  };

  const collapseAll = () => {
    setExpandedFolders(new Set());
  };

  const getFileIcon = (file: ProjectFile) => {
    if (file.type === 'directory') {
      return expandedFolders.has(file.path) ? (
        <FolderOpen className="text-blue-500" size={16} />
      ) : (
        <Folder className="text-blue-500" size={16} />
      );
    }

    const ext = file.name.toLowerCase().split('.').pop();
    const iconClass = "text-gray-500";
    
    // You could expand this with more specific icons based on file type
    return <File className={iconClass} size={16} />;
  };

  const renderFileNode = (node: FileTreeNode, depth: number = 0) => {
    const { file, children } = node;
    const isSelected = selectedFile === file.path;
    const isDirectory = file.type === 'directory';
    const isExpanded = expandedFolders.has(file.path);

    return (
      <div key={file.path}>
        <div
          className={cn(
            "flex items-center py-1 px-2 hover:bg-gray-50 rounded-md cursor-pointer",
            isSelected && "bg-blue-50 border-l-2 border-blue-500",
            "transition-colors"
          )}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          onClick={() => {
            if (isDirectory) {
              toggleFolder(file.path);
            } else {
              onFileSelect(file.path);
            }
          }}
        >
          {isDirectory && (
            <button
              className="mr-1 p-0.5 hover:bg-gray-200 rounded"
              onClick={(e) => {
                e.stopPropagation();
                toggleFolder(file.path);
              }}
            >
              {isExpanded ? (
                <ChevronDown size={12} className="github-grey" />
              ) : (
                <ChevronRightIcon size={12} className="github-grey" />
              )}
            </button>
          )}
          {!isDirectory && <div className="w-4 mr-1" />}
          <div className="mr-2">{getFileIcon(file)}</div>
          <span className="text-sm github-text truncate">{file.name}</span>
        </div>
        
        {isDirectory && isExpanded && (
          <div>
            {children.map(child => renderFileNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={cn(
        "bg-white border-r github-border flex-shrink-0 panel-transition",
        isOpen ? "w-80" : "w-0 overflow-hidden"
      )}
    >
      <div className="p-4 border-b github-border">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-medium github-text">Project Explorer</h2>
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={collapseAll}
              title="Collapse All"
              className="github-grey hover:github-text"
            >
              <Minimize2 size={14} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggle}
              className="github-grey hover:github-text"
            >
              {isOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
            </Button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Input
            type="text"
            placeholder="Search files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8"
          />
          <Search className="absolute left-2.5 top-2.5 github-grey" size={14} />
        </div>
      </div>

      {/* File Tree */}
      <ScrollArea className="flex-1">
        <div className="p-2">
          {!project ? (
            <div className="text-center py-8">
              <p className="text-sm github-grey">Select a project to view files</p>
            </div>
          ) : project.status !== "ready" ? (
            <div className="text-center py-8">
              <p className="text-sm github-grey">
                {project.status === "extracting" && "Extracting files..."}
                {project.status === "uploading" && "Uploading..."}
                {project.status === "error" && "Error processing project"}
              </p>
            </div>
          ) : fileTree.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm github-grey">
                {searchQuery ? "No files found" : "No files in project"}
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {fileTree.map(node => renderFileNode(node))}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

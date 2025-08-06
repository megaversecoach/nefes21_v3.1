import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useChunkedUpload } from "@/hooks/use-chunked-upload";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import {
  CloudUpload,
  ChevronLeft,
  ChevronRight,
  Folder,
  X,
  FileArchive,
  Code,
  Globe,
  Smartphone,
  Server,
  Play,
  Pause,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Project } from "@shared/schema";

interface FileUploadPanelProps {
  isOpen: boolean;
  onToggle: () => void;
  projects: Project[];
  onProjectSelect: (project: Project) => void;
  selectedProject: Project | null;
}

export function FileUploadPanel({
  isOpen,
  onToggle,
  projects,
  onProjectSelect,
  selectedProject,
}: FileUploadPanelProps) {
  const [dragOver, setDragOver] = useState(false);
  const [selectedProjectType, setSelectedProjectType] = useState<string>("web");
  const [selectedFolderName, setSelectedFolderName] = useState<string>("nefes21com");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { 
    uploadState, 
    uploadFile, 
    pauseUpload, 
    resumeUpload, 
    cancelUpload,
    resetUpload 
  } = useChunkedUpload();

  // File state for resume functionality
  const [currentFile, setCurrentFile] = useState<File | null>(null);

  const deleteMutation = useMutation({
    mutationFn: async (projectId: number) => {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete project');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Project deleted",
        description: "The project has been removed successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete project.",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    
    if (!selectedProjectType) {
      toast({
        title: "Please select project type",
        description: "Choose a project type before uploading.",
        variant: "destructive",
      });
      return;
    }

    // Check if it's a folder upload (multiple files) or ZIP upload (single file)
    if (files.length > 1) {
      // Folder upload - direct processing
      handleFolderUpload(files);
    } else {
      // Single file upload - must be ZIP
      const file = files[0];
      const maxSize = 20 * 1024 * 1024 * 1024; // 20GB

      if (file.size > maxSize) {
        toast({
          title: "File too large",
          description: "Maximum file size is 20GB.",
          variant: "destructive",
        });
        return;
      }

      const allowedTypes = ['.zip', '.rar', '.tar', '.gz', '.7z'];
      const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));
      
      if (!allowedTypes.includes(fileExtension)) {
        toast({
          title: "Invalid file type",
          description: "Please upload a ZIP, RAR, TAR, GZ, or 7Z file, or select a folder.",
          variant: "destructive",
        });
        return;
      }

      setCurrentFile(file);
      uploadFile(file, selectedProjectType as 'web' | 'backend', {
        folderName: selectedFolderName,
        onProgress: (progress) => {
          console.log('Upload progress:', progress);
        },
        onComplete: (projectId) => {
          queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
          toast({
            title: "Upload complete",
            description: `${selectedFolderName} uploaded and ready for analysis.`,
          });
        },
        onError: (error) => {
          toast({
            title: "Upload failed",
            description: error,
            variant: "destructive",
          });
        }
      });
    }
  };

  const handleFolderUpload = async (files: FileList) => {
    // Handle any size - automatic batching
    if (files.length > 100000) {
      toast({
        title: "Klasör çok büyük",
        description: `${files.length.toLocaleString()} dosya çok fazla. Lütfen 100,000'den az dosya yükleyin veya ZIP arşivi kullanın.`,
        variant: "destructive",
      });
      return;
    }

    // Show warning for large folders but allow upload
    if (files.length > 20000) {
      toast({
        title: "Büyük klasör yeniden yükleniyor",
        description: `${files.length.toLocaleString()} dosya tespit edildi. Mevcut dosyalar kontrol edilip sadece eksikler eklenecek.`,
        duration: 8000
      });
    } else if (files.length > 15000) {
      toast({
        title: "Büyük klasör yükleniyor", 
        description: `${files.length.toLocaleString()} dosya tespit edildi. Duplicate detection aktif.`,
        duration: 5000
      });
    }

    const totalSize = Array.from(files).reduce((sum, file) => sum + file.size, 0);
    const totalSizeGB = (totalSize / (1024 * 1024 * 1024)).toFixed(2);
    
    toast({
      title: "Processing large folder",
      description: `Uploading ${files.length} files (${totalSizeGB}GB) in batches...`,
    });

    try {
      // Optimized batch sizes - 100 files per batch for all uploads
      const batchSize = 100;  // Fixed 100 files per batch as requested
      
      const fileArray = Array.from(files);
      
      const totalBatches = Math.ceil(fileArray.length / batchSize);
      
      // Process batches sequentially (one by one)
      for (let i = 0; i < fileArray.length; i += batchSize) {
        const batch = fileArray.slice(i, i + batchSize);
        const batchNumber = Math.floor(i / batchSize) + 1;
        
        console.log(`Processing batch ${batchNumber}/${totalBatches} (${batch.length} files)`);
        
        const formData = new FormData();
        const paths: string[] = [];
        
        for (const file of batch) {
          formData.append('files', file);
          const relativePath = (file as any).webkitRelativePath || file.name;
          paths.push(relativePath);
        }
        
        formData.append('paths', paths.join(','));
        formData.append('projectType', selectedProjectType);
        formData.append('folderName', selectedFolderName);
        formData.append('batchNumber', batchNumber.toString());
        formData.append('totalBatches', totalBatches.toString());

        try {
          const response = await fetch(`/api/projects/upload/${selectedProjectType}/folder`, {
            method: 'POST',
            body: formData,
            // Increased timeout for large batch uploads
            signal: AbortSignal.timeout(120000), // 2 minute timeout for large batches
          });

          if (!response.ok) {
            let errorMessage = `Batch ${batchNumber} upload failed (${response.status})`;
            try {
              const errorData = await response.json();
              errorMessage = errorData.error || errorData.message || errorMessage;
            } catch (parseError) {
              const textError = await response.text();
              errorMessage = textError || errorMessage;
            }
            throw new Error(errorMessage);
          }

          console.log(`Response status for batch ${batchNumber}:`, response.status);
          console.log(`Response headers for batch ${batchNumber}:`, Object.fromEntries(response.headers.entries()));
          
          // Enhanced JSON parsing with better error handling
          let result;
          try {
            result = await response.json();
            console.log(`✅ Batch ${batchNumber} success:`, result.message);
          } catch (jsonError) {
            console.error(`❌ JSON parsing failed for batch ${batchNumber}:`, jsonError);
            const textResponse = await response.text();
            console.log(`Raw response for batch ${batchNumber}:`, textResponse.substring(0, 500));
            
            // Try to continue with empty result to avoid stopping entire upload
            result = { 
              success: false, 
              message: `JSON parsing failed for batch ${batchNumber}`,
              duplicatesSkipped: 0
            };
            console.log(`⚠️ Using fallback result for batch ${batchNumber}`);
          }
          
          const resultData = result;
          const duplicateInfo = resultData.duplicatesSkipped 
            ? ` (${resultData.duplicatesSkipped} duplicates skipped)` 
            : resultData.message?.includes('already exist') 
            ? ' (all duplicates)' 
            : '';
          
          toast({
            title: "Upload progress",
            description: `Batch ${batchNumber}/${totalBatches} complete (${(batchNumber/totalBatches*100).toFixed(1)}%)${duplicateInfo}`,
          });

          // Slower delay to prevent server overload warnings
          if (batchNumber < totalBatches) {
            const delay = 1000; // 1 second delay to prevent "too many files" warnings
            await new Promise(resolve => setTimeout(resolve, delay));
          }
          
        } catch (batchError) {
          console.error(`Batch ${batchNumber} failed:`, batchError);
          toast({
            title: "Batch failed - retrying",
            description: `Batch ${batchNumber} failed, retrying in 2 seconds...`,
            variant: "destructive",
          });
          
          // Faster retry for large uploads
          await new Promise(resolve => setTimeout(resolve, 1000));
          try {
            const retryResponse = await fetch(`/api/projects/upload/${selectedProjectType}/folder`, {
              method: 'POST',
              body: formData,
              // Add timeout to prevent hanging retry requests  
              signal: AbortSignal.timeout(30000), // 30 second timeout
            });
            
            if (!retryResponse.ok) {
              throw new Error(`Retry failed for batch ${batchNumber} (${retryResponse.status})`);
            }
            
            let retryResult;
            try {
              retryResult = await retryResponse.json();
            } catch (retryJsonError) {
              console.error(`Retry JSON parsing failed for batch ${batchNumber}:`, retryJsonError);
              const retryText = await retryResponse.text();
              console.log(`Retry raw response for batch ${batchNumber}:`, retryText);
              throw new Error(`Retry JSON parsing failed: ${retryText.substring(0, 200)}`);
            }
            
            toast({
              title: "Batch retry successful",
              description: `Batch ${batchNumber} completed on retry`,
            });
          } catch (retryError) {
            console.error(`Batch ${batchNumber} retry failed:`, retryError);
            toast({
              title: "Batch retry failed",
              description: `Batch ${batchNumber} failed permanently. Continuing with next batch...`,
              variant: "destructive",
            });
          }
        }
      }
      
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Folder upload complete",
        description: `${selectedFolderName} with ${files.length} files uploaded successfully.`,
      });
      
    } catch (error) {
      console.error('Folder upload error:', error);
      toast({
        title: "Folder upload failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    
    // Check if dropped items are files or directories
    const items = Array.from(e.dataTransfer.items);
    const hasDirectories = items.some(item => item.webkitGetAsEntry()?.isDirectory);
    
    if (hasDirectories) {
      toast({
        title: "Folder drag & drop not supported",
        description: "Please use the 'Click to browse' button and select 'Upload Folder' option.",
        variant: "destructive",
      });
      return;
    }
    
    handleFileSelect(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes} min ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)} hour ago`;
    return `${Math.floor(diffInMinutes / 1440)} day ago`;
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
          <h2 className="font-medium github-text">File Upload</h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggle}
            className="github-grey hover:github-text"
          >
            {isOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </Button>
        </div>

        {/* Project Folder Selector */}
        <div className="mb-4">
          <label className="block text-sm font-medium github-text mb-2">
            Proje Klasörü
          </label>
          <Select value={selectedFolderName} onValueChange={setSelectedFolderName}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Proje klasörü seçin" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="nefes21org">
                <div className="flex items-center">
                  <Folder className="mr-2" size={16} />
                  nefes21org
                </div>
              </SelectItem>
              <SelectItem value="nefes21com">
                <div className="flex items-center">
                  <Folder className="mr-2" size={16} />
                  nefes21com
                </div>
              </SelectItem>
              <SelectItem value="kisiselgelisimtv">
                <div className="flex items-center">
                  <Folder className="mr-2" size={16} />
                  kisiselgelisimtv
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Project Type Selector */}
        <div className="mb-4">
          <label className="block text-sm font-medium github-text mb-2">
            Proje Türü
          </label>
          <Select value={selectedProjectType} onValueChange={setSelectedProjectType}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Proje türü seçin" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="web">
                <div className="flex items-center">
                  <Globe className="mr-2" size={16} />
                  Web Projesi
                </div>
              </SelectItem>
              <SelectItem value="mobile">
                <div className="flex items-center">
                  <Smartphone className="mr-2" size={16} />
                  Mobil Uygulama
                </div>
              </SelectItem>
              <SelectItem value="backend">
                <div className="flex items-center">
                  <Server className="mr-2" size={16} />
                  Backend API
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Drop Zone */}
        <div
          className={cn(
            "border-2 border-dashed github-border rounded-lg p-6 text-center cursor-pointer transition-all",
            dragOver && "border-blue-500 bg-blue-50",
            "hover:border-blue-500 hover:bg-blue-50"
          )}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => {
            // Show user choice dialog with better Turkish text
            const choice = confirm("Yükleme türünü seçin:\n\nTAMAM = Klasör Yükle (hızlı)\nİPTAL = ZIP Dosyası Yükle");
            if (choice) {
              fileInputRef.current?.click(); // Folder upload
            } else {
              zipInputRef.current?.click(); // ZIP upload
            }
          }}
        >
          <CloudUpload className="mx-auto github-grey mb-3" size={32} />
          <p className="text-sm github-text font-medium mb-1">
            Drop folders or ZIP files here
          </p>
          <p className="text-xs github-grey">Supports folders & ZIP files up to 20GB • 15,000+ files</p>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            {...({webkitdirectory: ''} as any)}
            multiple
            onChange={(e) => handleFileSelect(e.target.files)}
          />
          <input
            ref={zipInputRef}
            type="file"
            className="hidden"
            accept=".zip,.rar,.tar,.gz,.7z"
            onChange={(e) => handleFileSelect(e.target.files)}
          />
        </div>

        {/* Upload Progress */}
        {uploadState && !uploadState.isCompleted && (
          <div className="mt-4">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="github-text">
                {uploadState.isPaused ? 'Paused' : uploadState.isCompleted ? 'Processing...' : 'Uploading...'}
              </span>
              <span className="github-grey">{uploadState.progress}%</span>
            </div>
            <Progress value={uploadState.progress} className="h-2" />
            <div className="flex items-center justify-between mt-2">
              <p className="text-xs github-grey">
                {uploadState.uploadedChunks} / {uploadState.totalChunks} chunks
              </p>
              <div className="flex space-x-2">
                {!uploadState.isPaused ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={pauseUpload}
                    className="h-6 px-2 text-xs"
                  >
                    <Pause size={12} className="mr-1" />
                    Pause
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => currentFile && resumeUpload(currentFile, selectedProjectType as 'web' | 'mobile' | 'backend')}
                    className="h-6 px-2 text-xs"
                  >
                    <Play size={12} className="mr-1" />
                    Resume
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={cancelUpload}
                  className="h-6 px-2 text-xs text-red-600 hover:text-red-700"
                >
                  <X size={12} className="mr-1" />
                  Cancel
                </Button>
              </div>
            </div>
            {uploadState.error && (
              <Alert className="mt-2">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-xs">
                  {uploadState.error}
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}

        {/* Supported Formats */}
        <div className="mt-4 space-y-2">
          <h3 className="text-sm font-medium github-text">Supported Formats</h3>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center github-grey">
              <FileArchive className="github-blue mr-2" size={14} />
              ZIP Files
            </div>
            <div className="flex items-center github-grey">
              <Folder className="github-blue mr-2" size={14} />
              Project Folders
            </div>
            <div className="flex items-center github-grey">
              <Code className="github-blue mr-2" size={14} />
              Source Code
            </div>
            <div className="flex items-center github-grey">
              <Globe className="github-blue mr-2" size={14} />
              Web Projects
            </div>
          </div>
        </div>
      </div>

      {/* Recent Uploads */}
      <div className="p-4">
        <h3 className="text-sm font-medium github-text mb-3">Recent Uploads</h3>
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {projects.map((project) => (
            <Card
              key={project.id}
              className={cn(
                "p-2 cursor-pointer transition-colors hover:bg-gray-50",
                selectedProject?.id === project.id && "bg-blue-50 border-blue-200"
              )}
              onClick={() => onProjectSelect(project)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center min-w-0 flex-1">
                  <Folder className="github-blue mr-2 flex-shrink-0" size={16} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm github-text truncate font-medium">
                        {project.folderName || project.name}
                      </p>
                      <Badge 
                        variant="secondary" 
                        className="text-xs ml-2 flex-shrink-0"
                      >
                        {project.projectType === 'web' && <Globe size={12} className="mr-1" />}
                        {project.projectType === 'mobile' && <Smartphone size={12} className="mr-1" />}
                        {project.projectType === 'backend' && <Server size={12} className="mr-1" />}
                        {project.projectType === 'web' ? 'Web' : 
                         project.projectType === 'mobile' ? 'Mobile' : 
                         project.projectType === 'backend' ? 'API' : project.projectType}
                      </Badge>
                    </div>
                    <p className="text-xs github-grey">
                      {formatFileSize(project.fileSize)} • {formatTimeAgo(new Date(project.uploadedAt))}
                    </p>
                    <div className="flex items-center mt-1">
                      <div
                        className={cn(
                          "w-2 h-2 rounded-full mr-2",
                          project.status === "ready" && "bg-green-500",
                          project.status === "extracting" && "bg-yellow-500",
                          project.status === "uploading" && "bg-blue-500",
                          project.status === "error" && "bg-red-500"
                        )}
                      />
                      <span className="text-xs github-grey capitalize">
                        {project.status}
                      </span>
                    </div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteMutation.mutate(project.id);
                  }}
                  className="github-grey hover:github-text ml-2 flex-shrink-0"
                >
                  <X size={14} />
                </Button>
              </div>
            </Card>
          ))}
          {projects.length === 0 && (
            <p className="text-sm github-grey text-center py-4">
              No projects uploaded yet
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export function useFileUpload() {
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: async ({ file, projectType }: { file: File; projectType: string }) => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('name', file.name.replace(/\.[^/.]+$/, "")); // Remove file extension for project name

      setUploadStatus("Preparing upload...");
      setUploadProgress(0);

      // Simulate chunked upload progress
      const xhr = new XMLHttpRequest();
      
      return new Promise((resolve, reject) => {
        xhr.upload.addEventListener('progress', (event) => {
          if (event.lengthComputable) {
            const progress = (event.loaded / event.total) * 70; // Use 70% for upload, 30% for processing
            setUploadProgress(progress);
            
            if (progress < 30) {
              setUploadStatus("Uploading file chunks...");
            } else if (progress < 60) {
              setUploadStatus("Processing upload...");
            } else {
              setUploadStatus("Finalizing upload...");
            }
          }
        });

        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            setUploadProgress(80);
            setUploadStatus("Extracting ZIP archive...");
            
            // Simulate extraction progress
            setTimeout(() => {
              setUploadProgress(90);
              setUploadStatus("Parsing file structure...");
              
              setTimeout(() => {
                setUploadProgress(95);
                setUploadStatus("Analyzing code files...");
                
                setTimeout(() => {
                  setUploadProgress(100);
                  setUploadStatus("Upload complete!");
                  resolve(JSON.parse(xhr.responseText));
                }, 500);
              }, 500);
            }, 1000);
          } else {
            reject(new Error(`Upload failed: ${xhr.statusText}`));
          }
        });

        xhr.addEventListener('error', () => {
          reject(new Error('Upload failed'));
        });

        xhr.open('POST', `/api/projects/upload/${projectType}`);
        xhr.send(formData);
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Upload successful",
        description: "Your project has been uploaded and is being processed.",
      });
      
      // Reset progress after a short delay
      setTimeout(() => {
        setUploadProgress(0);
        setUploadStatus("");
      }, 2000);
    },
    onError: (error: Error) => {
      toast({
        title: "Upload failed",
        description: error.message || "An error occurred during upload.",
        variant: "destructive",
      });
      setUploadProgress(0);
      setUploadStatus("");
    },
  });

  return {
    uploadFile: uploadMutation.mutate,
    isUploading: uploadMutation.isPending,
    uploadProgress,
    uploadStatus,
  };
}

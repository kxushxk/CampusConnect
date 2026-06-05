import { useRef, useState, type ChangeEvent } from "react";
import { Upload, FileText, Loader2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

type UploadedFile = {
  url: string;
  name: string;
  size: number;
};

type FileUploadProps = {
  folder: string;
  onUpload: (file: UploadedFile) => void;
  onClear?: () => void;
  label?: string;
  className?: string;
  accept?: string;
  maxBytes?: number;
};

const DEFAULT_MAX_BYTES = 25 * 1024 * 1024; // 25MB

export default function FileUpload({
  folder,
  onUpload,
  onClear,
  label = "Upload file",
  className,
  accept = ".pdf,.doc,.docx,.ppt,.pptx,.zip,.png,.jpg,.jpeg",
  maxBytes = DEFAULT_MAX_BYTES,
}: FileUploadProps) {
  const { user } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploaded, setUploaded] = useState<UploadedFile | null>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (inputRef.current) inputRef.current.value = "";
    if (!file) return;

    if (!user) {
      toast({ title: "Sign in required", description: "Please sign in to upload files.", variant: "destructive" });
      return;
    }
    if (file.size > maxBytes) {
      toast({
        title: "File too large",
        description: `Maximum size is ${Math.round(maxBytes / 1024 / 1024)}MB.`,
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    const ext = file.name.split(".").pop() || "bin";
    const path = `${user.id}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("study-materials")
      .upload(path, file, { cacheControl: "3600", upsert: false });

    if (uploadError) {
      setUploading(false);
      toast({ title: "Upload failed", description: uploadError.message, variant: "destructive" });
      return;
    }

    const { data } = supabase.storage.from("study-materials").getPublicUrl(path);
    const result = { url: data.publicUrl, name: file.name, size: file.size };
    setUploaded(result);
    setUploading(false);
    onUpload(result);
  }

  function handleClear(e: React.MouseEvent) {
    e.stopPropagation();
    setUploaded(null);
    onClear?.();
  }

  function formatSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  return (
    <div className={cn("space-y-2", className)}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={handleFile}
        disabled={uploading}
      />

      <button
        type="button"
        onClick={() => !uploading && inputRef.current?.click()}
        disabled={uploading}
        className={cn(
          "group relative flex min-h-[120px] w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-border bg-muted/40 transition-colors",
          "hover:border-primary hover:bg-muted/60",
          uploading && "cursor-not-allowed opacity-80",
        )}
      >
        {uploaded ? (
          <div className="flex w-full items-center gap-3 px-4 py-4 text-left">
            <FileText className="h-8 w-8 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">{uploaded.name}</p>
              <p className="text-xs text-muted-foreground">{formatSize(uploaded.size)}</p>
            </div>
            <span
              role="button"
              tabIndex={-1}
              onClick={handleClear}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm hover:bg-background"
              aria-label="Remove file"
            >
              <X className="h-4 w-4" />
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 px-4 py-6 text-center text-muted-foreground">
            <Upload className="h-8 w-8" />
            <span className="text-sm font-medium text-foreground">{label}</span>
            <span className="text-xs">PDF, DOC, PPT, ZIP up to {Math.round(maxBytes / 1024 / 1024)}MB</span>
          </div>
        )}

        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-sm">
            <div className="flex items-center gap-2 text-sm text-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Uploading…
            </div>
          </div>
        )}
      </button>

      {uploaded && !uploading && (
        <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} className="w-full">
          <Upload className="mr-2 h-4 w-4" />
          Replace file
        </Button>
      )}
    </div>
  );
}

import { useRef, useState, type ChangeEvent } from "react";
import { Upload, ImagePlus, Loader2, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

type ImageUploadProps = {
  /** Folder/prefix inside the bucket (e.g. "marketplace", "lost-found", "events"). */
  folder: string;
  /** Existing image URL to show as the initial preview. */
  currentUrl?: string;
  /** Called with the public URL after a successful upload. */
  onUpload: (url: string) => void;
  /** Optional: called when the user clears the image. */
  onClear?: () => void;
  /** Button/empty-state label. */
  label?: string;
  className?: string;
};

const MAX_BYTES = 5 * 1024 * 1024;

export default function ImageUpload({
  folder,
  currentUrl,
  onUpload,
  onClear,
  label = "Add photo",
  className,
}: ImageUploadProps) {
  const { user } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(currentUrl ?? null);
  const [uploading, setUploading] = useState(false);

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    // Reset value so selecting the same file again still triggers change
    if (inputRef.current) inputRef.current.value = "";
    if (!file) return;

    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in to upload images.",
        variant: "destructive",
      });
      return;
    }
    if (!file.type.startsWith("image/")) {
      toast({ title: "Invalid file", description: "Please select an image.", variant: "destructive" });
      return;
    }
    if (file.size > MAX_BYTES) {
      toast({ title: "Image too large", description: "Maximum size is 5MB.", variant: "destructive" });
      return;
    }

    // Local preview
    const localUrl = URL.createObjectURL(file);
    setPreview(localUrl);
    setUploading(true);

    const ext = file.name.split(".").pop() || "jpg";
    const path = `${user.id}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("campus-images")
      .upload(path, file, { cacheControl: "3600", upsert: false });

    if (uploadError) {
      setUploading(false);
      setPreview(currentUrl ?? null);
      URL.revokeObjectURL(localUrl);
      toast({ title: "Upload failed", description: uploadError.message, variant: "destructive" });
      return;
    }

    const { data } = supabase.storage.from("campus-images").getPublicUrl(path);
    setPreview(data.publicUrl);
    URL.revokeObjectURL(localUrl);
    setUploading(false);
    onUpload(data.publicUrl);
  }

  function handleClear(e: React.MouseEvent) {
    e.stopPropagation();
    setPreview(null);
    onClear?.();
  }

  return (
    <div className={cn("space-y-2", className)}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={handleFile}
        disabled={uploading}
      />

      <button
        type="button"
        onClick={() => !uploading && inputRef.current?.click()}
        disabled={uploading}
        className={cn(
          "group relative flex min-h-[160px] w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-border bg-muted/40 transition-colors",
          "hover:border-primary hover:bg-muted/60",
          uploading && "cursor-not-allowed opacity-80",
        )}
      >
        {preview ? (
          <>
            <img src={preview} alt="Upload preview" className="h-full max-h-64 w-full object-cover" />
            {!uploading && (
              <span
                role="button"
                tabIndex={-1}
                onClick={handleClear}
                className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm hover:bg-background"
                aria-label="Remove image"
              >
                <X className="h-4 w-4" />
              </span>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 px-4 py-6 text-center text-muted-foreground">
            <ImagePlus className="h-8 w-8" />
            <span className="text-sm font-medium text-foreground">{label}</span>
            <span className="text-xs">PNG or JPG, up to 5MB</span>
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

      {preview && !uploading && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          className="w-full"
        >
          <Upload className="mr-2 h-4 w-4" />
          Replace image
        </Button>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Download,
  FileText,
  Loader2,
  Trash2,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import Footer from "@/components/Footer";
import MaterialActions from "@/components/MaterialActions";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

type MaterialDetail = {
  id: string;
  user_id: string;
  title: string;
  subject: string;
  department: string;
  year_of_study: string;
  material_type: string;
  description: string | null;
  file_url: string;
  file_name: string;
  file_size: number | null;
  download_count: number;
  created_at: string;
  uploader: {
    id: string;
    full_name: string | null;
    avatar_url: string | null;
    department: string | null;
  } | null;
};

function getTypeColor(t: string) {
  switch (t) {
    case "Notes":
      return "bg-primary/15 text-primary border-primary/30";
    case "PYQ":
      return "bg-secondary/15 text-secondary-foreground border-secondary/30";
    case "Lab Manual":
      return "bg-accent/15 text-accent-foreground border-accent/30";
    case "Assignment":
      return "bg-muted text-muted-foreground border-border";
    case "Project Report":
      return "bg-destructive/10 text-destructive border-destructive/30";
    default:
      return "bg-muted text-muted-foreground";
  }
}

function formatBytes(bytes: number | null) {
  if (!bytes) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(n < 10 ? 1 : 0)} ${units[i]}`;
}

function isPdf(url: string, name: string) {
  return /\.pdf($|\?)/i.test(url) || /\.pdf$/i.test(name);
}

function isImage(url: string, name: string) {
  return /\.(png|jpe?g|gif|webp|svg)($|\?)/i.test(url) || /\.(png|jpe?g|gif|webp|svg)$/i.test(name);
}

function getInitials(name: string | null | undefined) {
  if (!name) return "?";
  return name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const StudyMaterialDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [material, setMaterial] = useState<MaterialDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;
    void fetchMaterial(id);
  }, [id]);

  async function fetchMaterial(materialId: string) {
    setLoading(true);
    const { data, error } = await supabase
      .from("study_materials")
      .select(
        "*, uploader:profiles!study_materials_user_id_profiles_fkey(id, full_name, avatar_url, department)",
      )
      .eq("id", materialId)
      .maybeSingle();

    if (error) {
      toast({ title: "Failed to load material", description: error.message, variant: "destructive" });
      setMaterial(null);
    } else {
      setMaterial((data ?? null) as unknown as MaterialDetail | null);
    }
    setLoading(false);
  }

  async function handleDownload() {
    if (!material) return;
    setDownloading(true);
    try {
      const a = document.createElement("a");
      a.href = material.file_url;
      a.download = material.file_name;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      const { error } = await supabase.rpc("increment_material_downloads", {
        material_id: material.id,
      });
      if (!error) {
        setMaterial((prev) =>
          prev ? { ...prev, download_count: prev.download_count + 1 } : prev,
        );
      }
    } finally {
      setDownloading(false);
    }
  }

  async function handleDelete() {
    if (!material) return;
    setDeleting(true);
    const { error } = await supabase.from("study_materials").delete().eq("id", material.id);
    setDeleting(false);
    if (error) {
      toast({ title: "Delete failed", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Material deleted" });
    navigate("/study-materials");
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="flex items-center justify-center py-32 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin mr-2" />
          Loading material...
        </div>
        <Footer />
      </div>
    );
  }

  if (!material) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto px-4 py-20 text-center">
          <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Material not found</h1>
          <p className="text-muted-foreground mb-6">
            It may have been removed or the link is incorrect.
          </p>
          <Button asChild>
            <Link to="/study-materials">Back to Study Hub</Link>
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  const isOwner = user?.id === material.user_id;
  const showPdf = isPdf(material.file_url, material.file_name);
  const showImage = !showPdf && isImage(material.file_url, material.file_name);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
          <Link to="/study-materials">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Study Hub
          </Link>
        </Button>

        <Card className="shadow-card border-border mb-6">
          <CardHeader>
            <div className="flex flex-wrap gap-2 mb-3">
              <Badge variant="outline" className={getTypeColor(material.material_type)}>
                {material.material_type}
              </Badge>
              <Badge variant="secondary">{material.year_of_study}</Badge>
              <Badge variant="outline">{material.department}</Badge>
            </div>
            <CardTitle className="text-2xl sm:text-3xl">{material.title}</CardTitle>
            <p className="text-base font-medium text-primary mt-1">{material.subject}</p>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground mb-6">
              <div className="flex items-center">
                <Calendar className="h-4 w-4 mr-2" />
                {new Date(material.created_at).toLocaleDateString(undefined, {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </div>
              <div className="flex items-center">
                <Download className="h-4 w-4 mr-2" />
                {material.download_count}{" "}
                {material.download_count === 1 ? "download" : "downloads"}
              </div>
              <div className="flex items-center">
                <FileText className="h-4 w-4 mr-2" />
                {formatBytes(material.file_size)}
              </div>
            </div>

            {material.description && (
              <>
                <h3 className="text-sm font-semibold text-foreground mb-2">Description</h3>
                <p className="text-foreground/90 whitespace-pre-wrap mb-6">
                  {material.description}
                </p>
                <Separator className="mb-6" />
              </>
            )}

            <div className="mb-4">
              <MaterialActions materialId={material.id} size="default" showLabels />
            </div>

            <div className="flex flex-wrap gap-3">
              <Button
                onClick={handleDownload}
                disabled={downloading}
                className="bg-gradient-primary text-background hover:opacity-90 transition-smooth"
              >
                {downloading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Download className="mr-2 h-4 w-4" />
                )}
                Download {material.file_name}
              </Button>
              <Button asChild variant="outline">
                <a href={material.file_url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Open in new tab
                </a>
              </Button>

              {isOwner && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" disabled={deleting}>
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete this material?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. The file and its record will be permanently
                        removed.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleDelete}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Preview */}
        <Card className="shadow-card border-border mb-6">
          <CardHeader>
            <CardTitle className="text-lg">Preview</CardTitle>
          </CardHeader>
          <CardContent>
            {showPdf ? (
              <div className="w-full overflow-hidden rounded-lg border border-border bg-muted/20">
                <iframe
                  src={`${material.file_url}#toolbar=1&view=FitH`}
                  title={material.title}
                  className="w-full h-[70vh] min-h-[480px]"
                />
              </div>
            ) : showImage ? (
              <div className="w-full rounded-lg border border-border bg-muted/20 overflow-hidden">
                <img
                  src={material.file_url}
                  alt={material.title}
                  className="w-full h-auto object-contain max-h-[70vh] mx-auto"
                />
              </div>
            ) : (
              <div className="text-center py-12 border border-dashed border-border rounded-lg bg-muted/20">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-foreground font-medium mb-1">Inline preview unavailable</p>
                <p className="text-sm text-muted-foreground mb-4">
                  This file type can't be previewed in the browser.
                </p>
                <Button onClick={handleDownload} disabled={downloading}>
                  <Download className="mr-2 h-4 w-4" />
                  Download to view
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Uploader */}
        <Card className="shadow-card border-border">
          <CardHeader>
            <CardTitle className="text-lg">Uploaded by</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <Avatar className="h-14 w-14">
                <AvatarImage src={material.uploader?.avatar_url ?? undefined} />
                <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                  {getInitials(material.uploader?.full_name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="font-semibold text-foreground truncate">
                  {material.uploader?.full_name || "Anonymous"}
                </p>
                {material.uploader?.department && (
                  <p className="text-sm text-muted-foreground truncate">
                    {material.uploader.department}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Footer />
    </div>
  );
};

export default StudyMaterialDetail;

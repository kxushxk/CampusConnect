import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  Plus,
  Filter,
  Download,
  FileText,
  User as UserIcon,
  Calendar,
  BookOpen,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Footer from "@/components/Footer";
import MaterialActions from "@/components/MaterialActions";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { toast as sonnerToast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { DEPARTMENTS, YEARS, MATERIAL_TYPES } from "@/lib/studyMaterials";

type Material = {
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
  uploader: { full_name: string | null } | null;
};

const ALL = "all";

const StudyMaterials = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dept, setDept] = useState<string>(ALL);
  const [year, setYear] = useState<string>(ALL);
  const [type, setType] = useState<string>(ALL);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    void fetchMaterials();
  }, []);

  async function fetchMaterials() {
    setLoading(true);
    const { data, error } = await supabase
      .from("study_materials")
      .select("*, uploader:profiles!study_materials_user_id_profiles_fkey(full_name)")
      .order("created_at", { ascending: false });

    if (error) {
      toast({ title: "Failed to load materials", description: error.message, variant: "destructive" });
      setMaterials([]);
    } else {
      setMaterials((data ?? []) as unknown as Material[]);
    }
    setLoading(false);
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return materials.filter((m) => {
      if (dept !== ALL && m.department !== dept) return false;
      if (year !== ALL && m.year_of_study !== year) return false;
      if (type !== ALL && m.material_type !== type) return false;
      if (q) {
        const hay = `${m.title} ${m.subject} ${m.description ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [materials, search, dept, year, type]);

  const subjects = useMemo(() => {
    const s = new Set(materials.map((m) => m.subject));
    return Array.from(s).sort();
  }, [materials]);

  async function handleDownload(material: Material) {
    setDownloadingId(material.id);
    try {
      // Trigger file download
      const a = document.createElement("a");
      a.href = material.file_url;
      a.download = material.file_name;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      // Increment counter (best-effort)
      const { error } = await supabase.rpc("increment_material_downloads", {
        material_id: material.id,
      });
      if (!error) {
        setMaterials((prev) =>
          prev.map((m) => (m.id === material.id ? { ...m, download_count: m.download_count + 1 } : m)),
        );
      }
    } finally {
      setDownloadingId(null);
    }
  }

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

  function formatDate(s: string) {
    return new Date(s).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  function clearFilters() {
    setSearch("");
    setDept(ALL);
    setYear(ALL);
    setType(ALL);
  }

  const hasActiveFilters = search || dept !== ALL || year !== ALL || type !== ALL;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-primary shadow-glow mb-4">
            <BookOpen className="h-8 w-8 text-background" />
          </div>
          <h1 className="text-4xl font-bold text-foreground mb-3">Study Material Hub</h1>
          <p className="text-lg text-muted-foreground mb-6 max-w-2xl mx-auto">
            Notes, PYQs, lab manuals and more — shared by seniors and students. Free to download for everyone.
          </p>
          <Button
            size="lg"
            onClick={() => {
              if (!user) {
                sonnerToast("Please sign in", {
                  description: "Log in to upload study material.",
                  action: { label: "Sign in", onClick: () => navigate("/login") },
                });
                navigate("/login");
                return;
              }
              navigate("/study-materials/upload");
            }}
            className="bg-gradient-primary text-background hover:opacity-90 transition-smooth shadow-glow"
          >
            <Plus className="mr-2 h-5 w-5" />
            Upload Material
          </Button>
        </div>

        {/* Search & Filters */}
        <div className="mb-8 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search by title, subject or description..."
              className="pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Select value={dept} onValueChange={setDept}>
              <SelectTrigger>
                <SelectValue placeholder="Department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All Departments</SelectItem>
                {DEPARTMENTS.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={year} onValueChange={setYear}>
              <SelectTrigger>
                <SelectValue placeholder="Year" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All Years</SelectItem>
                {YEARS.map((y) => (
                  <SelectItem key={y} value={y}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={type} onValueChange={setType}>
              <SelectTrigger>
                <SelectValue placeholder="Material Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All Types</SelectItem>
                {MATERIAL_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              onClick={clearFilters}
              disabled={!hasActiveFilters}
              className="w-full"
            >
              <Filter className="mr-2 h-4 w-4" />
              Clear filters
            </Button>
          </div>

          {subjects.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="text-xs text-muted-foreground self-center mr-1">Subjects:</span>
              {subjects.slice(0, 12).map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={search.toLowerCase() === s.toLowerCase() ? "default" : "outline"}
                  onClick={() => setSearch(search.toLowerCase() === s.toLowerCase() ? "" : s)}
                  className="h-7 text-xs"
                >
                  {s}
                </Button>
              ))}
            </div>
          )}
        </div>

        {/* Results */}
        {loading ? (
          <div className="flex items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            Loading materials...
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-border rounded-xl bg-muted/20">
            <FileText className="h-16 w-16 text-primary/60 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-foreground mb-2">
              {materials.length === 0 ? "No materials yet" : "No matches found"}
            </h3>
            <p className="text-muted-foreground mb-6">
              {materials.length === 0
                ? "No materials yet. Be the first to share."
                : "Try adjusting your filters or search."}
            </p>
            <Button
              size="lg"
              onClick={() => {
                if (!user) {
                  sonnerToast("Please sign in", {
                    description: "Log in to upload study material.",
                    action: { label: "Sign in", onClick: () => navigate("/login") },
                  });
                  navigate("/login");
                  return;
                }
                navigate("/study-materials/upload");
              }}
              className="bg-gradient-primary text-background hover:opacity-90 transition-smooth"
            >
              <Plus className="mr-2 h-5 w-5" />
              Upload Material
            </Button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((m) => (
              <Card
                key={m.id}
                onClick={() => navigate(`/study-materials/${m.id}`)}
                role="link"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    navigate(`/study-materials/${m.id}`);
                  }
                }}
                className="shadow-card hover:shadow-glow transition-bounce border-border flex flex-col cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <Badge variant="outline" className={getTypeColor(m.material_type)}>
                      {m.material_type}
                    </Badge>
                    <Badge variant="secondary" className="text-xs">
                      {m.year_of_study}
                    </Badge>
                  </div>
                  <CardTitle className="text-lg line-clamp-2">
                    <Link
                      to={`/study-materials/${m.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="hover:text-primary transition-smooth"
                    >
                      {m.title}
                    </Link>
                  </CardTitle>
                  <p className="text-sm font-medium text-primary">{m.subject}</p>
                </CardHeader>
                <CardContent className="flex flex-col flex-1">
                  <p className="text-xs text-muted-foreground mb-3 line-clamp-1">{m.department}</p>
                  {m.description && (
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{m.description}</p>
                  )}

                  <div className="space-y-1.5 mb-4 text-xs text-muted-foreground mt-auto">
                    <div className="flex items-center">
                      <UserIcon className="h-3 w-3 mr-2" />
                      {m.uploader?.full_name || "Anonymous"}
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <Calendar className="h-3 w-3 mr-2" />
                        {formatDate(m.created_at)}
                      </div>
                      <div className="flex items-center">
                        <Download className="h-3 w-3 mr-1" />
                        {m.download_count} {m.download_count === 1 ? "download" : "downloads"}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2" onClick={(e) => e.stopPropagation()}>
                    <MaterialActions materialId={m.id} />
                    <Button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDownload(m);
                      }}
                      disabled={downloadingId === m.id}
                      className="w-full bg-gradient-primary text-background hover:opacity-90 transition-smooth"
                      size="sm"
                    >
                      {downloadingId === m.id ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Download className="mr-2 h-4 w-4" />
                      )}
                      Download
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
};

export default StudyMaterials;

import { useRef, useState } from "react";
import { Search, Plus, MapPin, Clock, User, Phone, Mail, X, Image as ImageIcon, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Footer from "@/components/Footer";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import { toast as sonnerToast } from "sonner";

type ItemType = "lost" | "found";

type Item = {
  id: string;
  type: ItemType;
  title: string;
  description: string;
  location: string;
  time: string;
  contactEmail: string;
  contactPhone?: string;
  postedBy: string;
  photoUrl?: string;
};

const seedItems: Item[] = [
  {
    id: "1",
    type: "lost",
    title: "iPhone 13 Pro - Blue",
    description:
      "Lost near the library on Tuesday evening. Has a clear case with a photo of my dog.",
    location: "Main Library",
    time: "2 hours ago",
    contactEmail: "john.doe@university.edu",
    contactPhone: "+91 98765 43210",
    postedBy: "John Doe",
  },
  {
    id: "2",
    type: "found",
    title: "Black Backpack",
    description:
      "Found this backpack in the computer science building. Contains notebooks and a water bottle.",
    location: "CS Building",
    time: "5 hours ago",
    contactEmail: "jane.smith@university.edu",
    postedBy: "Jane Smith",
  },
  {
    id: "3",
    type: "lost",
    title: "Silver MacBook Pro",
    description: "Left in the cafeteria during lunch. Has university stickers on it.",
    location: "Student Cafeteria",
    time: "1 day ago",
    contactEmail: "alex.wilson@university.edu",
    contactPhone: "+91 90000 11122",
    postedBy: "Alex Wilson",
  },
];

const LostFound = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"all" | ItemType>("all");
  const [items, setItems] = useState<Item[]>(seedItems);
  const [search, setSearch] = useState("");
  const [postOpen, setPostOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  // Post form state
  const [form, setForm] = useState({
    type: "lost" as ItemType,
    title: "",
    description: "",
    location: "",
    contactPhone: "",
  });

  const filteredItems = items.filter((item) => {
    if (activeTab !== "all" && item.type !== activeTab) return false;
    if (search) {
      const q = search.toLowerCase();
      if (
        !item.title.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q) &&
        !item.location.toLowerCase().includes(q)
      )
        return false;
    }
    return true;
  });

  function handlePostClick() {
    if (!user) {
      sonnerToast("Please sign in", {
        description: "Log in to post a lost or found item.",
        action: { label: "Sign in", onClick: () => navigate("/login") },
      });
      navigate("/login");
      return;
    }
    setPostOpen(true);
  }

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Invalid file", description: "Please select an image.", variant: "destructive" });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Image too large", description: "Maximum size is 5MB.", variant: "destructive" });
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  function clearPhoto() {
    setPhotoFile(null);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview(null);
    if (photoInputRef.current) photoInputRef.current.value = "";
  }

  function resetForm() {
    setForm({ type: "lost", title: "", description: "", location: "", contactPhone: "" });
    clearPhoto();
  }

  async function submitPost(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.location.trim() || !form.description.trim()) {
      toast({ title: "Missing fields", description: "Please fill in all required fields.", variant: "destructive" });
      return;
    }

    let photoUrl: string | undefined;
    if (photoFile && user) {
      setUploading(true);
      const ext = photoFile.name.split(".").pop() || "jpg";
      const path = `${user.id}/lost-found/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("campus-images")
        .upload(path, photoFile, { cacheControl: "3600", upsert: false });
      if (upErr) {
        setUploading(false);
        toast({ title: "Photo upload failed", description: upErr.message, variant: "destructive" });
        return;
      }
      const { data } = supabase.storage.from("campus-images").getPublicUrl(path);
      photoUrl = data.publicUrl;
      setUploading(false);
    }

    const newItem: Item = {
      id: crypto.randomUUID(),
      type: form.type,
      title: form.title.trim(),
      description: form.description.trim(),
      location: form.location.trim(),
      time: "Just now",
      contactEmail: profile?.email || user?.email || "unknown@university.edu",
      contactPhone: form.contactPhone.trim() || profile?.phone || undefined,
      postedBy: profile?.full_name || user?.email?.split("@")[0] || "You",
      photoUrl,
    };
    setItems((prev) => [newItem, ...prev]);
    setPostOpen(false);
    resetForm();
    sonnerToast.success("Item posted", { description: "Your item is now visible to others." });
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-foreground mb-4">Lost & Found</h1>
          <p className="text-xl text-muted-foreground mb-8">
            Help your fellow students find their missing items
          </p>
          <Button
            size="lg"
            onClick={handlePostClick}
            className="bg-gradient-primary text-white hover:opacity-90 transition-smooth shadow-glow"
          >
            <Plus className="mr-2 h-5 w-5" />
            Post an Item
          </Button>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Search for items..."
              className="pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            {(["all", "lost", "found"] as const).map((t) => (
              <Button
                key={t}
                variant={activeTab === t ? "default" : "outline"}
                onClick={() => setActiveTab(t)}
                className={activeTab === t ? "bg-primary text-primary-foreground" : ""}
              >
                {t === "all" ? "All Items" : t.charAt(0).toUpperCase() + t.slice(1)}
              </Button>
            ))}
          </div>
        </div>

        {/* Items Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => (
            <Card
              key={item.id}
              onClick={() => setSelectedItem(item)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedItem(item);
                }
              }}
              className="shadow-card hover:shadow-glow transition-bounce border-border cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary overflow-hidden"
            >
              {item.photoUrl && (
                <div className="aspect-video w-full bg-muted overflow-hidden">
                  <img
                    src={item.photoUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
              )}
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start mb-2">
                  <Badge
                    variant={item.type === "lost" ? "destructive" : "secondary"}
                    className={
                      item.type === "lost"
                        ? "bg-destructive text-destructive-foreground"
                        : "bg-secondary text-secondary-foreground"
                    }
                  >
                    {item.type === "lost" ? "Lost" : "Found"}
                  </Badge>
                  <div className="flex items-center text-muted-foreground text-sm">
                    <Clock className="h-3 w-3 mr-1" />
                    {item.time}
                  </div>
                </div>
                <CardTitle className="text-lg">{item.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4 text-sm line-clamp-3">
                  {item.description}
                </p>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center text-muted-foreground">
                    <MapPin className="h-3 w-3 mr-2" />
                    {item.location}
                  </div>
                  <div className="flex items-center text-muted-foreground">
                    <User className="h-3 w-3 mr-2" />
                    {item.postedBy}
                  </div>
                </div>
                <Button
                  className="w-full mt-4 bg-gradient-primary text-white hover:opacity-90 transition-smooth"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedItem(item);
                  }}
                >
                  View Details
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredItems.length === 0 && (
          <div className="text-center py-12 border border-dashed border-border rounded-xl bg-muted/20">
            <Search className="h-16 w-16 text-primary/60 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-foreground mb-2">No items found</h3>
            <p className="text-muted-foreground mb-6">
              No items yet. Be the first to post.
            </p>
            <Button
              size="lg"
              onClick={handlePostClick}
              className="bg-gradient-primary text-white hover:opacity-90 transition-smooth"
            >
              <Plus className="mr-2 h-5 w-5" />
              Post the First Item
            </Button>
          </div>
        )}
      </div>

      {/* Post item dialog */}
      <Dialog open={postOpen} onOpenChange={(o) => { setPostOpen(o); if (!o) resetForm(); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Post an Item</DialogTitle>
            <DialogDescription>
              Share details so other students can help.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitPost} className="space-y-4">
            <div className="space-y-2">
              <Label>Type</Label>
              <Select
                value={form.type}
                onValueChange={(v) => setForm({ ...form, type: v as ItemType })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="lost">Lost</SelectItem>
                  <SelectItem value="found">Found</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="lf-title">Title *</Label>
              <Input
                id="lf-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Black wallet"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lf-loc">Location *</Label>
              <Input
                id="lf-loc"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g. Library, 2nd floor"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lf-desc">Description *</Label>
              <Textarea
                id="lf-desc"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Distinguishing features, when/where it was last seen..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lf-phone">Contact phone (optional)</Label>
              <Input
                id="lf-phone"
                value={form.contactPhone}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                placeholder="+91 ..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lf-photo">Photo (optional)</Label>
              {photoPreview ? (
                <div className="relative rounded-lg overflow-hidden border border-border">
                  <img src={photoPreview} alt="Preview" className="w-full max-h-48 object-cover" />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="absolute top-2 right-2"
                    onClick={clearPhoto}
                  >
                    <X className="h-3.5 w-3.5 mr-1" />
                    Remove
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="w-full flex flex-col items-center justify-center gap-1 py-6 rounded-lg border-2 border-dashed border-border hover:border-primary/50 hover:bg-muted/30 transition-colors"
                >
                  <ImageIcon className="h-5 w-5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Attach a photo</span>
                </button>
              )}
              <input
                ref={photoInputRef}
                id="lf-photo"
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={handlePhotoChange}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => { setPostOpen(false); resetForm(); }}>
                Cancel
              </Button>
              <Button type="submit" disabled={uploading} className="bg-gradient-primary text-white">
                {uploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Post Item
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Item detail dialog */}
      <Dialog open={!!selectedItem} onOpenChange={(o) => !o && setSelectedItem(null)}>
        <DialogContent className="sm:max-w-lg">
          {selectedItem && (
            <>
              <DialogHeader>
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-2">
                    <Badge
                      variant={selectedItem.type === "lost" ? "destructive" : "secondary"}
                      className={
                        selectedItem.type === "lost"
                          ? "bg-destructive text-destructive-foreground"
                          : "bg-secondary text-secondary-foreground"
                      }
                    >
                      {selectedItem.type === "lost" ? "Lost" : "Found"}
                    </Badge>
                    <DialogTitle className="text-2xl">{selectedItem.title}</DialogTitle>
                  </div>
                </div>
              </DialogHeader>

              <div className="space-y-4">
                {selectedItem.photoUrl && (
                  <div className="rounded-lg overflow-hidden border border-border bg-muted">
                    <img
                      src={selectedItem.photoUrl}
                      alt={selectedItem.title}
                      className="w-full max-h-72 object-contain bg-muted"
                    />
                  </div>
                )}
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                    Description
                  </h4>
                  <p className="text-sm text-foreground whitespace-pre-wrap">
                    {selectedItem.description}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg border border-border bg-muted/30 p-3">
                    <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">
                      Location
                    </div>
                    <div className="flex items-center text-sm font-medium">
                      <MapPin className="h-4 w-4 mr-2 text-primary" />
                      {selectedItem.location}
                    </div>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/30 p-3">
                    <div className="text-xs uppercase tracking-wide text-muted-foreground mb-1">
                      Posted
                    </div>
                    <div className="flex items-center text-sm font-medium">
                      <Clock className="h-4 w-4 mr-2 text-primary" />
                      {selectedItem.time}
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <div className="text-xs uppercase tracking-wide text-muted-foreground mb-2">
                    Posted by
                  </div>
                  <div className="flex items-center text-sm font-medium mb-3">
                    <User className="h-4 w-4 mr-2 text-primary" />
                    {selectedItem.postedBy}
                  </div>
                  <div className="space-y-2">
                    {selectedItem.contactPhone && (
                      <Button
                        asChild
                        size="sm"
                        className="w-full bg-gradient-primary text-white hover:opacity-90"
                      >
                        <a href={`tel:${selectedItem.contactPhone.replace(/\s+/g, "")}`}>
                          <Phone className="mr-2 h-4 w-4" />
                          Call {selectedItem.contactPhone}
                        </a>
                      </Button>
                    )}
                    <Button asChild size="sm" variant="outline" className="w-full">
                      <a href={`mailto:${selectedItem.contactEmail}?subject=Re: ${encodeURIComponent(selectedItem.title)}`}>
                        <Mail className="mr-2 h-4 w-4" />
                        Email {selectedItem.contactEmail}
                      </a>
                    </Button>
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setSelectedItem(null)}>
                  <X className="mr-2 h-4 w-4" />
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
};

export default LostFound;

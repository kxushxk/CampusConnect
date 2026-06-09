import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Camera,
  Download,
  FileText,
  Heart,
  Loader2,
  LogOut,
  Save,
  Upload as UploadIcon,
  User as UserIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { toast as sonnerToast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

type MaterialRow = {
  id: string;
  title: string;
  subject: string;
  material_type: string;
  year_of_study: string;
  download_count: number;
  created_at: string;
};

type EventRow = {
  id: string;
  title: string;
  organization: string;
  category: string;
  event_date: string;
  event_time: string;
  venue: string;
};

function getInitials(name?: string | null) {
  if (!name) return "?";
  return name.split(" ").map((p) => p[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
}

const Profile = () => {
  const { user, profile, loading: authLoading, updateProfile, signOut } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    department: "",
    year_of_study: "" as string | number,
    student_id: "",
    phone: "",
    bio: "",
  });
  const [saving, setSaving] = useState(false);
  const [materials, setMaterials] = useState<MaterialRow[]>([]);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [upvotesReceived, setUpvotesReceived] = useState(0);
  const [loadingLists, setLoadingLists] = useState(true);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!authLoading && !user) navigate("/login");
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name ?? "",
        department: profile.department ?? "",
        year_of_study: profile.year_of_study ?? "",
        student_id: profile.student_id ?? "",
        phone: profile.phone ?? "",
        bio: profile.bio ?? "",
      });
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      setLoadingLists(true);
      const [matsRes, rsvpsRes] = await Promise.all([
        supabase
          .from("study_materials")
          .select("id, title, subject, material_type, year_of_study, download_count, created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("event_rsvps")
          .select("event:events(id, title, organization, category, event_date, event_time, venue)")
          .eq("user_id", user.id),
      ]);
      if (!active) return;
      const mats = (matsRes.data ?? []) as MaterialRow[];
      setMaterials(mats);
      const evs = ((rsvpsRes.data ?? []) as Array<{ event: EventRow | null }>)
        .map((r) => r.event)
        .filter((e): e is EventRow => !!e)
        .sort((a, b) => a.event_date.localeCompare(b.event_date));
      setEvents(evs);

      if (mats.length > 0) {
        const ids = mats.map((m) => m.id);
        const { count } = await supabase
          .from("material_upvotes")
          .select("id", { count: "exact", head: true })
          .in("material_id", ids);
        if (active) setUpvotesReceived(count ?? 0);
      } else if (active) {
        setUpvotesReceived(0);
      }

      setLoadingLists(false);
    })();
    return () => {
      active = false;
    };
  }, [user]);

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (avatarInputRef.current) avatarInputRef.current.value = "";
    if (!file || !user) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Invalid file", description: "Please select an image.", variant: "destructive" });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Image too large", description: "Maximum size is 5MB.", variant: "destructive" });
      return;
    }
    setUploadingAvatar(true);
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${user.id}/avatars/${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage
      .from("campus-images")
      .upload(path, file, { cacheControl: "3600", upsert: false });
    if (upErr) {
      setUploadingAvatar(false);
      toast({ title: "Upload failed", description: upErr.message, variant: "destructive" });
      return;
    }
    const { data } = supabase.storage.from("campus-images").getPublicUrl(path);
    const { error: updErr } = await updateProfile({ avatar_url: data.publicUrl });
    setUploadingAvatar(false);
    if (updErr) {
      toast({ title: "Could not save photo", description: String((updErr as any)?.message ?? updErr), variant: "destructive" });
    } else {
      sonnerToast.success("Photo updated");
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const yearNum =
      form.year_of_study === "" || form.year_of_study === null
        ? null
        : Number(form.year_of_study);
    const { error } = await updateProfile({
      full_name: form.full_name.trim(),
      department: form.department.trim() || undefined,
      year_of_study: (yearNum as any) ?? undefined,
      student_id: form.student_id.trim() || undefined,
      phone: form.phone.trim() || undefined,
      bio: form.bio.trim() || undefined,
    });
    setSaving(false);
    if (error) {
      toast({ title: "Save failed", description: String((error as any)?.message ?? error), variant: "destructive" });
    } else {
      sonnerToast.success("Profile updated");
    }
  }

  async function handleSignOut() {
    await signOut();
    navigate("/");
  }

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-background">
        <div className="flex items-center justify-center py-32 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin mr-2" />
          Loading...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
          <Link to="/">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Home
          </Link>
        </Button>

        {/* Centered profile header */}
        <Card className="mb-6">
          <CardContent className="pt-8 pb-6">
            <div className="flex flex-col items-center text-center">
              <div className="relative">
                <Avatar className="h-24 w-24 ring-4 ring-background shadow-card">
                  <AvatarImage src={profile?.avatar_url ?? undefined} />
                  <AvatarFallback className="bg-primary/10 text-primary font-bold text-2xl">
                    {getInitials(profile?.full_name)}
                  </AvatarFallback>
                </Avatar>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={handleAvatarChange}
                  disabled={uploadingAvatar}
                />
                <button
                  type="button"
                  onClick={() => !uploadingAvatar && avatarInputRef.current?.click()}
                  disabled={uploadingAvatar}
                  aria-label="Change profile photo"
                  className="absolute -bottom-1 -right-1 inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md ring-2 ring-background hover:opacity-90 disabled:opacity-70 transition-all hover:scale-105"
                >
                  {uploadingAvatar ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Camera className="h-4 w-4" />
                  )}
                </button>
              </div>
              <h1 className="mt-5 text-2xl font-bold truncate">{profile?.full_name || "Your Profile"}</h1>
              <p className="text-sm text-muted-foreground mt-1">{profile?.email}</p>
              <div className="flex flex-wrap gap-2 mt-3 justify-center">
                {profile?.department && <Badge variant="outline">{profile.department}</Badge>}
                {profile?.year_of_study && (
                  <Badge variant="secondary">Year {profile.year_of_study}</Badge>
                )}
              </div>
              <Button variant="outline" size="sm" onClick={handleSignOut} className="mt-5">
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Pill-shaped stats row */}
        <div className="flex flex-wrap justify-center gap-3 mb-8">
          <div className="flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-card border border-border shadow-soft">
            <UploadIcon className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold text-foreground">{materials.length}</span>
            <span className="text-sm text-muted-foreground">Uploads</span>
          </div>
          <div className="flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-card border border-border shadow-soft">
            <Calendar className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold text-foreground">{events.length}</span>
            <span className="text-sm text-muted-foreground">Events</span>
          </div>
          <div className="flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-card border border-border shadow-soft">
            <Heart className="h-4 w-4 text-primary" fill="currentColor" />
            <span className="text-sm font-semibold text-foreground">{upvotesReceived}</span>
            <span className="text-sm text-muted-foreground">Upvotes</span>
          </div>
        </div>

        {/* Edit form */}
        <Card className="shadow-card border-border mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserIcon className="h-5 w-5" />
              Profile details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Label htmlFor="full_name">Full name</Label>
                <Input
                  id="full_name"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label>Email</Label>
                <Input value={profile?.email ?? ""} disabled />
              </div>

              <div>
                <Label>Registration number</Label>
                <Input
                  value={profile?.registration_number ?? ""}
                  disabled
                  placeholder="Not set"
                />
              </div>

              <div>
                <Label htmlFor="student_id">Student ID</Label>
                <Input
                  id="student_id"
                  value={form.student_id}
                  onChange={(e) => setForm({ ...form, student_id: e.target.value })}
                  placeholder="e.g. 21BCE1234"
                />
              </div>

              <div>
                <Label htmlFor="department">Department</Label>
                <Input
                  id="department"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  placeholder="e.g. Computer Science"
                />
              </div>

              <div>
                <Label htmlFor="year_of_study">Year of study</Label>
                <Input
                  id="year_of_study"
                  type="number"
                  min={1}
                  max={5}
                  value={form.year_of_study}
                  onChange={(e) => setForm({ ...form, year_of_study: e.target.value })}
                  placeholder="1-4"
                />
              </div>

              <div className="sm:col-span-2">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 ..."
                />
              </div>

              <div className="sm:col-span-2">
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  rows={3}
                  placeholder="Tell others about yourself..."
                />
              </div>

              <div className="sm:col-span-2 flex justify-end">
                <Button
                  type="submit"
                  disabled={saving}
                  className="bg-gradient-primary text-background hover:opacity-90"
                >
                  {saving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  Save changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Activity */}
        <Card className="shadow-card border-border">
          <CardHeader>
            <CardTitle>My activity</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="materials" className="w-full">
              <TabsList className="grid grid-cols-2 w-full sm:w-auto sm:inline-grid">
                <TabsTrigger value="materials">My uploads ({materials.length})</TabsTrigger>
                <TabsTrigger value="events">My events ({events.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="materials" className="mt-4">
                {loadingLists ? (
                  <div className="flex items-center justify-center py-10 text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading...
                  </div>
                ) : materials.length === 0 ? (
                  <div className="text-center py-10 border border-dashed border-border rounded-lg bg-muted/20">
                    <FileText className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground mb-4">You haven't uploaded any materials yet.</p>
                    <Button asChild>
                      <Link to="/study-materials/upload">Upload your first material</Link>
                    </Button>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {materials.map((m) => (
                      <Link
                        key={m.id}
                        to={`/study-materials/${m.id}`}
                        className="block p-4 rounded-lg border border-border hover:border-primary/50 hover:shadow-glow transition-smooth"
                      >
                        <div className="flex justify-between items-start mb-2 gap-2">
                          <Badge variant="outline" className="text-xs">{m.material_type}</Badge>
                          <Badge variant="secondary" className="text-xs">{m.year_of_study}</Badge>
                        </div>
                        <h4 className="font-semibold text-foreground line-clamp-2 mb-1">{m.title}</h4>
                        <p className="text-sm text-primary mb-2">{m.subject}</p>
                        <div className="flex items-center text-xs text-muted-foreground">
                          <Download className="h-3 w-3 mr-1" />
                          {m.download_count} downloads
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="events" className="mt-4">
                {loadingLists ? (
                  <div className="flex items-center justify-center py-10 text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading...
                  </div>
                ) : events.length === 0 ? (
                  <div className="text-center py-10 border border-dashed border-border rounded-lg bg-muted/20">
                    <Calendar className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground mb-4">You haven't RSVP'd to any events.</p>
                    <Button asChild>
                      <Link to="/events">Browse events</Link>
                    </Button>
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {events.map((ev) => (
                      <Link
                        key={ev.id}
                        to={`/events/${ev.id}`}
                        className="block p-4 rounded-lg border border-border hover:border-primary/50 hover:shadow-glow transition-smooth"
                      >
                        <div className="flex justify-between items-start mb-2 gap-2">
                          <Badge variant="outline" className="text-xs">{ev.category}</Badge>
                        </div>
                        <h4 className="font-semibold text-foreground line-clamp-2 mb-1">{ev.title}</h4>
                        <p className="text-sm text-primary mb-2">{ev.organization}</p>
                        <div className="flex items-center text-xs text-muted-foreground gap-3">
                          <span className="flex items-center">
                            <Calendar className="h-3 w-3 mr-1" />
                            {new Date(ev.event_date).toLocaleDateString()}
                          </span>
                          <span>{ev.event_time}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      <Footer />
    </div>
  );
};

export default Profile;

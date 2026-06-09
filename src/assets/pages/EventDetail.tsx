import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { format, parseISO } from "date-fns";
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Building2,
  GraduationCap,
  Pencil,
  Trash2,
  Loader2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import Footer from "@/components/Footer";
import RsvpButton from "@/components/RvspButton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

type OrganizerProfile = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  department: string | null;
};

type EventRow = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: string;
  event_date: string;
  event_time: string;
  venue: string;
  organization: string;
  department: string | null;
  brochure_url: string | null;
  created_at: string;
  organizer: OrganizerProfile | null;
};

export default function EventDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [event, setEvent] = useState<EventRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("events")
        .select(
          "*, organizer:profiles!events_user_id_profiles_fkey(id, full_name, avatar_url, department)",
        )
        .eq("id", id)
        .maybeSingle();
      if (cancelled) return;
      if (error) {
        toast({ title: "Could not load event", description: error.message, variant: "destructive" });
        setLoading(false);
        return;
      }
      if (!data) setNotFound(true);
      else setEvent(data as EventRow);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handleDelete() {
    if (!event) return;
    setDeleting(true);
    const { error } = await supabase.from("events").delete().eq("id", event.id);
    setDeleting(false);
    if (error) {
      toast({ title: "Delete failed", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Event deleted" });
    navigate("/events");
  }

  const isOwner = !!user && !!event && user.id === event.user_id;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Button variant="ghost" size="sm" onClick={() => navigate("/events")} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Events
        </Button>

        {loading && (
          <div className="flex items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Loading event…
          </div>
        )}

        {!loading && notFound && (
          <Card className="shadow-card">
            <CardContent className="py-16 text-center">
              <h2 className="text-2xl font-semibold text-foreground mb-2">Event not found</h2>
              <p className="text-muted-foreground mb-6">
                It may have been removed or the link is incorrect.
              </p>
              <Button asChild>
                <Link to="/events">Browse events</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {!loading && event && (
          <Card className="shadow-card overflow-hidden">
            {event.brochure_url && (
              <div className="w-full bg-muted">
                <img
                  src={event.brochure_url}
                  alt={`${event.title} brochure`}
                  className="w-full max-h-[480px] object-contain"
                />
              </div>
            )}

            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-2">
                  <Badge className="capitalize">{event.category}</Badge>
                  <CardTitle className="text-3xl">{event.title}</CardTitle>
                </div>

                {isOwner && (
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(`/events/${event.id}/edit`)}
                    >
                      <Pencil className="mr-2 h-4 w-4" />
                      Edit
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm">
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this event?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. The event will be permanently removed.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={handleDelete}
                            disabled={deleting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                )}
              </div>

              <div className="pt-4">
                <RsvpButton eventId={event.id} hideButton={isOwner} />
              </div>
            </CardHeader>

            <CardContent className="space-y-6">
              {event.description && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-2">About</h3>
                  <p className="text-muted-foreground whitespace-pre-wrap">{event.description}</p>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <DetailRow
                  icon={<CalendarIcon className="h-4 w-4" />}
                  label="Date"
                  value={format(parseISO(event.event_date), "PPP")}
                />
                <DetailRow
                  icon={<Clock className="h-4 w-4" />}
                  label="Time"
                  value={event.event_time}
                />
                <DetailRow
                  icon={<MapPin className="h-4 w-4" />}
                  label="Venue"
                  value={event.venue}
                />
                <DetailRow
                  icon={<Building2 className="h-4 w-4" />}
                  label="Organization"
                  value={event.organization}
                />
                {event.department && (
                  <DetailRow
                    icon={<GraduationCap className="h-4 w-4" />}
                    label="Department"
                    value={event.department}
                  />
                )}
              </div>

              {event.organizer && (
                <div className="border-t border-border pt-4">
                  <h3 className="text-sm font-semibold text-foreground mb-3">Organizer</h3>
                  <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 p-3">
                    <Avatar className="h-12 w-12">
                      <AvatarImage
                        src={event.organizer.avatar_url ?? undefined}
                        alt={event.organizer.full_name}
                      />
                      <AvatarFallback>
                        {event.organizer.full_name
                          ?.split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase() || "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-foreground truncate">
                        {event.organizer.full_name || "Unknown user"}
                      </div>
                      {event.organizer.department && (
                        <div className="text-xs text-muted-foreground truncate">
                          {event.organizer.department}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-2 text-xs text-muted-foreground border-t border-border">
                Posted {format(parseISO(event.created_at), "PPP")}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Footer />
    </div>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-3">
      <div className="mt-0.5 text-primary">{icon}</div>
      <div>
        <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
        <div className="text-sm font-medium text-foreground">{value}</div>
      </div>
    </div>
  );
}

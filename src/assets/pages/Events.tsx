import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { format, parseISO } from "date-fns";
import {
  Search,
  Plus,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Users,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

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
  rsvp_count?: number;
};

const eventTypes = [
  { id: "all", name: "All Events" },
  { id: "academic", name: "Academic" },
  { id: "social", name: "Social" },
  { id: "sports", name: "Sports" },
  { id: "workshops", name: "Workshops" },
  { id: "hackathon", name: "Hackathons" },
];

function getTypeColor(type: string) {
  switch (type) {
    case "academic":
      return "bg-primary text-primary-foreground";
    case "social":
      return "bg-secondary text-secondary-foreground";
    case "sports":
      return "bg-destructive text-destructive-foreground";
    case "workshops":
      return "bg-accent text-accent-foreground";
    case "hackathon":
      return "bg-primary text-primary-foreground";
    default:
      return "bg-muted text-muted-foreground";
  }
}

const Events = () => {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [events, setEvents] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .order("event_date", { ascending: true });

      if (cancelled) return;

      if (error) {
        toast({ title: "Could not load events", description: error.message, variant: "destructive" });
        setEvents([]);
        setLoading(false);
        return;
      }

      const rows = (data ?? []) as EventRow[];

      // Fetch RSVP counts for each event in parallel
      const counts = await Promise.all(
        rows.map((e) =>
          supabase
            .from("event_rsvps")
            .select("id", { count: "exact", head: true })
            .eq("event_id", e.id)
            .then((r) => r.count ?? 0),
        ),
      );
      if (cancelled) return;
      setEvents(rows.map((e, i) => ({ ...e, rsvp_count: counts[i] })));
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      if (activeFilter !== "all" && e.category.toLowerCase() !== activeFilter) return false;
      if (q) {
        const hay = `${e.title} ${e.description ?? ""} ${e.organization} ${e.venue}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, activeFilter, search]);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-foreground mb-4">Campus Events</h1>
          <p className="text-xl text-muted-foreground mb-8">
            Discover and join amazing events happening on campus
          </p>
          <Button
            size="lg"
            onClick={() => navigate("/events/create")}
            className="bg-gradient-primary text-white hover:opacity-90 transition-smooth shadow-glow"
          >
            <Plus className="mr-2 h-5 w-5" />
            Create Event
          </Button>
        </div>

        {/* Search and Filters */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search events..."
                className="pl-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {eventTypes.map((type) => (
              <Button
                key={type.id}
                variant={activeFilter === type.id ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveFilter(type.id)}
                className={activeFilter === type.id ? "bg-primary text-primary-foreground" : ""}
              >
                {type.name}
              </Button>
            ))}
          </div>
        </div>

        {/* Events Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            Loading events...
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <CalendarIcon className="h-16 w-16 text-primary/60 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-foreground mb-2">No events found</h3>
            <p className="text-muted-foreground mb-6">
              {events.length === 0
                ? "No events yet. Be the first to post."
                : "Try a different filter or search term."}
            </p>
            <Button
              size="lg"
              onClick={() => navigate("/events/create")}
              className="bg-gradient-primary text-white hover:opacity-90 transition-smooth"
            >
              <Plus className="mr-2 h-5 w-5" />
              Create the First Event
            </Button>
          </div>
        ) : (
          <div className="grid lg:grid-cols-2 gap-6">
            {filtered.map((event) => (
              <Link key={event.id} to={`/events/${event.id}`} className="block group">
                <Card className="shadow-card hover:shadow-glow transition-bounce border-border h-full group-hover:border-primary/40">
                  <CardHeader>
                    <div className="flex justify-between items-start mb-4">
                      <Badge className={getTypeColor(event.category.toLowerCase())}>
                        {event.category.charAt(0).toUpperCase() + event.category.slice(1)}
                      </Badge>
                      <div className="flex items-center text-muted-foreground text-sm">
                        <Users className="h-3 w-3 mr-1" />
                        {event.rsvp_count ?? 0}
                      </div>
                    </div>
                    <CardTitle className="text-xl mb-2 group-hover:text-primary transition-smooth">
                      {event.title}
                    </CardTitle>
                    {event.brochure_url ? (
                      <div className="rounded-lg h-32 mb-4 overflow-hidden bg-muted">
                        <img
                          src={event.brochure_url}
                          alt={event.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="bg-muted rounded-lg h-32 mb-4 flex items-center justify-center">
                        <CalendarIcon className="h-8 w-8 text-muted-foreground" />
                      </div>
                    )}
                  </CardHeader>
                  <CardContent>
                    {event.description && (
                      <p className="text-muted-foreground mb-4 text-sm line-clamp-2">
                        {event.description}
                      </p>
                    )}

                    <div className="space-y-2 mb-4">
                      <div className="flex items-center text-sm text-muted-foreground">
                        <CalendarIcon className="h-3 w-3 mr-2" />
                        {format(parseISO(event.event_date), "PPP")}
                      </div>
                      <div className="flex items-center text-sm text-muted-foreground">
                        <Clock className="h-3 w-3 mr-2" />
                        {event.event_time}
                      </div>
                      <div className="flex items-center text-sm text-muted-foreground">
                        <MapPin className="h-3 w-3 mr-2" />
                        {event.venue}
                      </div>
                    </div>

                    <Button
                      className="w-full bg-gradient-primary text-white hover:opacity-90 transition-smooth"
                      size="sm"
                    >
                      View Details
                    </Button>

                    <div className="mt-3 text-xs text-muted-foreground">
                      Organized by {event.organization}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
};

export default Events;

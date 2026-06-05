import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Users, Check, UserPlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { toast as sonnerToast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = {
  eventId: string;
  /** Hide the join/leave button (e.g. for event owner). */
  hideButton?: boolean;
  className?: string;
};

export default function RsvpButton({ eventId, hideButton, className }: Props) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [count, setCount] = useState<number>(0);
  const [joined, setJoined] = useState(false);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);

  // Initial load + realtime subscription
  useEffect(() => {
    let cancelled = false;

    async function load() {
      const [{ count: total }, mine] = await Promise.all([
        supabase
          .from("event_rsvps")
          .select("id", { count: "exact", head: true })
          .eq("event_id", eventId),
        user
          ? supabase
              .from("event_rsvps")
              .select("id")
              .eq("event_id", eventId)
              .eq("user_id", user.id)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);
      if (cancelled) return;
      setCount(total ?? 0);
      setJoined(!!mine.data);
      setLoading(false);
    }

    load();

    const channel = supabase
      .channel(`event_rsvps:${eventId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "event_rsvps", filter: `event_id=eq.${eventId}` },
        () => {
          load();
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [eventId, user]);

  async function toggle() {
    if (!user) {
      sonnerToast("Please sign in", {
        description: "Log in to RSVP for this event.",
        action: { label: "Sign in", onClick: () => navigate("/login") },
      });
      navigate("/login");
      return;
    }
    setWorking(true);
    if (joined) {
      const { error } = await supabase
        .from("event_rsvps")
        .delete()
        .eq("event_id", eventId)
        .eq("user_id", user.id);
      if (error) {
        toast({ title: "Could not leave", description: error.message, variant: "destructive" });
      } else {
        setJoined(false);
        setCount((c) => Math.max(0, c - 1));
      }
    } else {
      const { error } = await supabase
        .from("event_rsvps")
        .insert({ event_id: eventId, user_id: user.id });
      if (error) {
        toast({ title: "Could not join", description: error.message, variant: "destructive" });
      } else {
        setJoined(true);
        setCount((c) => c + 1);
        sonnerToast.success("RSVP confirmed", { description: "You're going to this event." });
      }
    }
    setWorking(false);
  }

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="flex items-center text-sm text-muted-foreground">
        <Users className="h-4 w-4 mr-1.5" />
        {loading ? "—" : count} {count === 1 ? "attendee" : "attendees"}
      </div>

      {!hideButton && (
        <Button
          onClick={toggle}
          disabled={working || loading}
          variant={joined ? "outline" : "default"}
          className={cn(
            !joined && "bg-gradient-primary text-white hover:opacity-90 transition-smooth",
          )}
          size="sm"
        >
          {working ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : joined ? (
            <Check className="mr-2 h-4 w-4" />
          ) : (
            <UserPlus className="mr-2 h-4 w-4" />
          )}
          {joined ? "Going" : "Join Event"}
        </Button>
      )}
    </div>
  );
}

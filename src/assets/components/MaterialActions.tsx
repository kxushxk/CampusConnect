import { useEffect, useRef, useState } from "react";
import { ArrowUp, Bookmark, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

type Props = {
  materialId: string;
  size?: "sm" | "default";
  showLabels?: boolean;
};

const MaterialActions = ({ materialId, size = "sm", showLabels = false }: Props) => {
  const { user } = useAuth();
  const [upvoteCount, setUpvoteCount] = useState(0);
  const [hasUpvoted, setHasUpvoted] = useState(false);
  const [hasBookmarked, setHasBookmarked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<"upvote" | "bookmark" | null>(null);
  // Synchronous lock to block rapid double-clicks before React re-renders the disabled state.
  const inFlight = useRef<{ upvote: boolean; bookmark: boolean }>({ upvote: false, bookmark: false });

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const [{ count }, upMine, bmMine] = await Promise.all([
        supabase
          .from("material_upvotes")
          .select("id", { count: "exact", head: true })
          .eq("material_id", materialId),
        user
          ? supabase
              .from("material_upvotes")
              .select("id")
              .eq("material_id", materialId)
              .eq("user_id", user.id)
              .maybeSingle()
          : Promise.resolve({ data: null }),
        user
          ? supabase
              .from("material_bookmarks")
              .select("id")
              .eq("material_id", materialId)
              .eq("user_id", user.id)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);
      if (!active) return;
      setUpvoteCount(count ?? 0);
      setHasUpvoted(!!(upMine as any)?.data);
      setHasBookmarked(!!(bmMine as any)?.data);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [materialId, user]);

  async function toggleUpvote(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast({ title: "Sign in required", description: "Please log in to upvote.", variant: "destructive" });
      return;
    }
    if (inFlight.current.upvote || loading) return;
    inFlight.current.upvote = true;
    setBusy("upvote");
    try {
      if (hasUpvoted) {
        const { error } = await supabase
          .from("material_upvotes")
          .delete()
          .eq("material_id", materialId)
          .eq("user_id", user.id);
        if (!error) {
          setHasUpvoted(false);
          setUpvoteCount((c) => Math.max(0, c - 1));
        } else {
          toast({ title: "Failed", description: error.message, variant: "destructive" });
        }
      } else {
        const { error } = await supabase
          .from("material_upvotes")
          .insert({ material_id: materialId, user_id: user.id });
        if (!error) {
          setHasUpvoted(true);
          setUpvoteCount((c) => c + 1);
        } else {
          toast({ title: "Failed", description: error.message, variant: "destructive" });
        }
      }
    } finally {
      inFlight.current.upvote = false;
      setBusy(null);
    }
  }

  async function toggleBookmark(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast({ title: "Sign in required", description: "Please log in to bookmark.", variant: "destructive" });
      return;
    }
    if (inFlight.current.bookmark || loading) return;
    inFlight.current.bookmark = true;
    setBusy("bookmark");
    try {
      if (hasBookmarked) {
        const { error } = await supabase
          .from("material_bookmarks")
          .delete()
          .eq("material_id", materialId)
          .eq("user_id", user.id);
        if (!error) {
          setHasBookmarked(false);
          toast({ title: "Bookmark removed" });
        } else {
          toast({ title: "Failed", description: error.message, variant: "destructive" });
        }
      } else {
        const { error } = await supabase
          .from("material_bookmarks")
          .insert({ material_id: materialId, user_id: user.id });
        if (!error) {
          setHasBookmarked(true);
          toast({ title: "Saved to bookmarks" });
        } else {
          toast({ title: "Failed", description: error.message, variant: "destructive" });
        }
      }
    } finally {
      inFlight.current.bookmark = false;
      setBusy(null);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant={hasUpvoted ? "default" : "outline"}
        size={size}
        onClick={toggleUpvote}
        disabled={loading || busy === "upvote"}
        className={cn(
          "gap-1.5",
          hasUpvoted && "bg-primary text-primary-foreground hover:bg-primary/90",
        )}
      >
        {busy === "upvote" ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <ArrowUp className="h-3.5 w-3.5" />
        )}
        <span className="font-semibold">{upvoteCount}</span>
        {showLabels && <span className="ml-1">Upvote</span>}
      </Button>

      <Button
        type="button"
        variant={hasBookmarked ? "default" : "outline"}
        size={size}
        onClick={toggleBookmark}
        disabled={loading || busy === "bookmark"}
        className={cn(
          "gap-1.5",
          hasBookmarked && "bg-primary text-primary-foreground hover:bg-primary/90",
        )}
      >
        {busy === "bookmark" ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Bookmark className={cn("h-3.5 w-3.5", hasBookmarked && "fill-current")} />
        )}
        {showLabels && <span>{hasBookmarked ? "Saved" : "Save"}</span>}
      </Button>
    </div>
  );
};

export default MaterialActions;

import { Link } from "react-router-dom";
import { User as UserIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";

function getInitials(name?: string | null) {
  if (!name) return "?";
  return name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const ProfileButton = () => {
  const { user, profile } = useAuth();
  const to = user ? "/profile" : "/login";

  return (
    <Link
      to={to}
      aria-label={user ? "Open profile" : "Sign in"}
      className="inline-flex items-center justify-center rounded-full ring-2 ring-primary/30 hover:ring-primary transition-smooth shadow-glow"
    >
      <Avatar className="h-10 w-10">
        <AvatarImage src={profile?.avatar_url ?? undefined} alt={profile?.full_name ?? "Profile"} />
        <AvatarFallback className="bg-primary/10 text-primary font-semibold">
          {user ? getInitials(profile?.full_name) : <UserIcon className="h-5 w-5" />}
        </AvatarFallback>
      </Avatar>
    </Link>
  );
};

export default ProfileButton;

import { Link, useLocation } from "react-router-dom";
import { Home, BookOpen, Calendar, Search } from "lucide-react";
import { cn } from "@/lib/utils";

const tabs = [
  { name: "Home", path: "/", icon: Home },
  { name: "Study Hub", path: "/study-materials", icon: BookOpen },
  { name: "Events", path: "/events", icon: Calendar },
  { name: "Lost & Found", path: "/lost-found", icon: Search },
];

const BottomNav = () => {
  const location = useLocation();
  const isActive = (path: string) =>
    path === "/"
      ? location.pathname === "/"
      : location.pathname === path || location.pathname.startsWith(path + "/");

  return (
    <>
      {/* Spacer so content isn't hidden behind the fixed bar */}
      <div className="h-16" aria-hidden />
      <nav
        className="fixed bottom-0 inset-x-0 z-50 bg-card/70 backdrop-blur-xl border-t border-border/60 shadow-[0_-1px_8px_-2px_hsl(220_13%_50%_/_0.08)]"
        aria-label="Bottom navigation"
      >
        <ul className="grid grid-cols-4 max-w-3xl mx-auto">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = isActive(t.path);
            return (
              <li key={t.path}>
                <Link
                  to={t.path}
                  className={cn(
                    "flex flex-col items-center justify-center py-2.5 gap-1 transition-colors duration-200",
                    active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon
                    className={cn("h-5 w-5 transition-all", active ? "stroke-[2]" : "stroke-[1.75]")}
                    fill={active ? "currentColor" : "none"}
                  />
                  <span className={cn("text-[10px]", active ? "font-semibold" : "font-medium")}>
                    {t.name}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
};

export default BottomNav;

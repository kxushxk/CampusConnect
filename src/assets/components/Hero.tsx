import { ArrowRight, Search, BookOpen, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

const Hero = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const quickActions = [
    {
      title: "Lost & Found",
      description: "Find or report lost items",
      icon: Search,
      path: "/lost-found",
    },
    {
      title: "Study Hub",
      description: "Notes, PYQs and lab manuals",
      icon: BookOpen,
      path: "/study-materials",
    },
    {
      title: "Events",
      description: "Campus events and activities",
      icon: Calendar,
      path: "/events",
    },
  ];

  function scrollToFeatures() {
    const el = document.getElementById("features");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleGetStarted() {
    if (user) {
      scrollToFeatures();
    } else {
      navigate("/login");
    }
  }

  return (
    <section className="relative overflow-hidden bg-gradient-hero">
      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.22) 1px, transparent 0)",
          backgroundSize: "24px 24px",
        }}
      />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24 relative z-10">
        {/* Hero Content */}
        <div className="text-center mb-16 sm:mb-20">
          <h1 className="text-4xl md:text-6xl font-bold text-foreground mb-5 tracking-tight">
            SIST Campus Connect
          </h1>
          <p className="text-base md:text-lg text-muted-foreground mb-8 max-w-xl mx-auto">
            Everything your campus needs, in one place.
          </p>
          <div className="flex justify-center">
            <Button
              size="default"
              onClick={handleGetStarted}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Get Started
              <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Quick Actions */}
        <div id="features" className="grid md:grid-cols-3 gap-4 max-w-4xl mx-auto scroll-mt-8">
          {quickActions.map((action, index) => {
            const IconComponent = action.icon;
            return (
              <Link
                key={index}
                to={action.path}
                className="group block"
              >
                <div className="bg-card rounded-xl border border-border p-6 shadow-card hover:shadow-glow transition-all duration-200 hover:-translate-y-0.5">
                  <div className="bg-primary/10 w-11 h-11 rounded-xl flex items-center justify-center mb-4 group-hover:bg-primary/15 transition-colors">
                    <IconComponent className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground mb-1">
                    {action.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {action.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Hero;

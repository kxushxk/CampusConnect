import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";

const Footer = () => {
  return (
    <footer className="bg-card border-t border-border">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <div className="w-7 h-7 bg-primary rounded-lg flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">S</span>
              </div>
              <span className="text-base font-semibold text-foreground">SIST Connect</span>
            </div>
            <p className="text-sm text-muted-foreground max-w-md">
              Your campus, in one place.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-foreground mb-3 text-sm">About</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>Built for SIST students</li>
              <li>Free to use, always</li>
              <li>Made with care for our campus</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-foreground mb-3 text-sm">Need Help?</h3>
            <p className="text-sm text-muted-foreground mb-3">
              Reach out to your campus admin for any issues or queries.
            </p>
            <Button asChild variant="outline" size="sm">
              <a href="mailto:rvkoushik2007@gmail.com">
                <Mail className="h-3.5 w-3.5 mr-1.5" />
                Contact Admin
              </a>
            </Button>
          </div>
        </div>

        <div className="border-t border-border mt-8 pt-6 text-center">
          <p className="text-xs text-muted-foreground">
            © 2025 SIST Campus Connect. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

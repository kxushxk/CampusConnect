import Hero from "@/components/Hero";
import Footer from "@/components/Footer";
import ProfileButton from "@/components/ProfileButton";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <div className="relative">
        <div className="absolute right-4 top-4 sm:right-6 sm:top-6 z-30">
          <ProfileButton />
        </div>
        <Hero />
      </div>
      <Footer />
    </div>
  );
};

export default Index;

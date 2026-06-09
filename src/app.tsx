import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import BottomNav from "@/components/BottomNav";
import Index from "@/assets/pages/Index";
import LostFound from "@/assets/pages/LostFound";
import StudyMaterials from "@/assets/pages/StudyMaterials";
import UploadStudyMaterial from "@/assets/pages/UploadStudyMaterial";
import StudyMaterialDetail from "@/assets/pages/StudyMaterialDetail";
import Events from "@/assets/pages/Events";
import CreateEvent from "@/assets/pages/CreateEvent";
import EventDetail from "@/assets/pages/EventDetail";
import EditEvent from "@/assets/pages/EditEvent";
import Login from "@/assets/pages/Login";
import Signup from "@/assets/pages/Signup";
import Profile from "@/assets/pages/Profile";
import NotFound from "@/assets/pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/lost-found" element={<LostFound />} />
            <Route path="/study-materials" element={<StudyMaterials />} />
            <Route path="/study-hub" element={<StudyMaterials />} />
            <Route path="/study-materials/upload" element={<UploadStudyMaterial />} />
            <Route path="/study-materials/:id" element={<StudyMaterialDetail />} />
            <Route path="/events" element={<Events />} />
            <Route path="/events/create" element={<CreateEvent />} />
            <Route path="/events/:id" element={<EventDetail />} />
            <Route path="/events/:id/edit" element={<EditEvent />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/profile" element={<Profile />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
          <BottomNav />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

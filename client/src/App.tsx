import { Switch, Route, useLocation } from "wouter";
import { lazy } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { FontSizeProvider } from "@/contexts/FontSizeContext";
import { Footer } from "@/components/Footer";
import Home from "@/pages/home";
import Nefes21Home from "@/pages/nefes21-home";
import Courses from "@/pages/courses";
import GuestFriendlyCourses from "@/pages/guest-friendly-courses";
import Events from "@/pages/events";
import Dashboard from "@/pages/dashboard";
import Admin from "@/pages/admin";
import AuthorPanel from "@/pages/author-panel";
import Author from "@/pages/author";
import AuthorProfile from "@/pages/author-profile";
import AIConsultant from "@/pages/ai-consultant";
import AICodeAssistant from "@/pages/ai-code-assistant";
import CourseDetail from "@/pages/course-detail";
import EventDetail from "@/pages/event-detail";
import Blogs from "@/pages/blogs";
import BlogDetail from "@/pages/blog-detail";
import { BlogTopicPage } from "@/pages/blog-topic";
import Media from "@/pages/media";
import Analysis from "@/pages/analysis";
import Comments from "@/pages/comments";
import Store from "@/pages/store";
import Cards from "@/pages/cards";
import Auth from "@/pages/auth";
import AdminLogin from "@/pages/admin-login";
import ClearAuth from "@/pages/clear-auth";
import YazarPanel from "@/pages/yazar-panel";
import DeckManagement from "@/pages/admin/deck-management";
import DeckCardsPage from "@/pages/admin/deck-cards";
import DeckEditPage from "@/pages/admin/deck-edit";
import NotFound from "@/pages/not-found";
import TestSimple from "@/pages/test-simple";
import Nefes21HomeSimple from "@/pages/nefes21-home-simple";

import { useAuth } from "@/hooks/useAuth";

function Router() {
  const [location] = useLocation();
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Main Content */}
      <div className="flex-1">
        <Switch>
          {/* Test route */}
          <Route path="/test" component={TestSimple} />
          
          {/* Ana sayfa orijinal nefes21-home */}
          <Route path="/" component={Nefes21Home} />
          
          {/* Herkesin erişebileceği sayfalar - SEO uyumlu URL'ler */}
          <Route path="/courses" component={GuestFriendlyCourses} />
          <Route path="/course/:slug" component={CourseDetail} />
          <Route path="/courses/:id" component={CourseDetail} /> {/* Eski ID'ler için redirect */}
          <Route path="/events" component={Events} />
          <Route path="/event/:slug" component={EventDetail} />
          <Route path="/events/by-slug/:slug" component={EventDetail} />
          <Route path="/events/:id" component={EventDetail} /> {/* Eski ID'ler için redirect */}
          <Route path="/blogs" component={Blogs} />
          <Route path="/blog/:id" component={BlogDetail} />
          <Route path="/blog-topic/:topicSlug" component={BlogTopicPage} />
          <Route path="/comments" component={Comments} />
          <Route path="/store" component={Store} />
          <Route path="/cards" component={Cards} />
          <Route path="/media" component={Media} />
          <Route path="/media/:id" component={Media} />
          <Route path="/authors/:id" component={AuthorProfile} />
          <Route path="/ai-consultant" component={AIConsultant} />
          <Route path="/auth" component={Auth} />
          <Route path="/admin-login" component={AdminLogin} />
          <Route path="/clear-auth" component={ClearAuth} />
          <Route path="/token-debug" component={lazy(() => import("./pages/token-debug"))} />
          
          {/* Sadece üyelerin erişebileceği sayfalar */}
          {isAuthenticated && (
            <>
              <Route path="/dashboard" component={Dashboard} />
              <Route path="/analysis" component={Analysis} />
            </>
          )}
          
          {/* Admin ve Author panelleri */}
          <Route path="/admin" component={Admin} />
          <Route path="/admin/podcasts" component={Admin} />
          <Route path="/admin/ai-code-assistant" component={AICodeAssistant} />
          <Route path="/admin/deck-management" component={DeckManagement} />
          <Route path="/admin/decks/:id/cards" component={DeckCardsPage} />
          <Route path="/admin/decks/:id/edit" component={DeckEditPage} />
          <Route path="/author" component={Author} />
          <Route path="/author-panel" component={AuthorPanel} />
          <Route path="/yazar-panel" component={YazarPanel} />
          
          <Route component={NotFound} />
        </Switch>
      </div>
      <Footer />
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <FontSizeProvider>
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </FontSizeProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;

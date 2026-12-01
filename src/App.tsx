import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext.tsx';
import { Layout } from './components/Layout.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ServiceFormPage, ServicesDirectoryPage } from './pages/ServiceFormPage.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { HowItWorksPage } from './pages/HowItWorksPage.tsx';
import { PublicMapPage } from './pages/PublicMapPage.tsx';
import { AwarenessPage } from './pages/AwarenessPage.tsx';
import { UpdatesPage } from './pages/UpdatesPage.tsx';
import {
  AccessibilityPage,
  ContactPage,
  FaqsPage,
  FeedbackPage,
  PartnerWithUsPage,
  PrivacyPolicyPage,
  SitemapPage,
  TechnicalSupportPage,
  TermsPage,
} from './pages/EngagementPages.tsx';
import { TeamDashboardPage } from './pages/team/TeamDashboard.tsx';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/services" element={<ServicesDirectoryPage />} />
            <Route path="/services/waterwatch" element={<ServiceFormPage service="waterwatch" />} />
            <Route path="/services/wastewatch" element={<ServiceFormPage service="wastewatch" />} />
            <Route path="/services/organic-connect" element={<ServiceFormPage service="organic_connect" />} />
            <Route
              path="/services/animal-waste-connect"
              element={<ServiceFormPage service="animal_waste_connect" />}
            />
            <Route path="/services/draincare" element={<ServiceFormPage service="draincare" />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/awareness" element={<AwarenessPage />} />
            <Route path="/updates" element={<UpdatesPage />} />
            <Route path="/map" element={<PublicMapPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/faqs" element={<FaqsPage />} />
            <Route path="/feedback" element={<FeedbackPage />} />
            <Route path="/partner-with-us" element={<PartnerWithUsPage />} />
            <Route path="/technical-support" element={<TechnicalSupportPage />} />
            <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/accessibility" element={<AccessibilityPage />} />
            <Route path="/sitemap" element={<SitemapPage />} />
            <Route path="/team" element={<TeamDashboardPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AppProvider>
  );
}

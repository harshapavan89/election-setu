
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import ElectionUpdates from "./components/ElectionUpdates";
import VoterSlipBanner from "./components/VoterSlipBanner";
import ElectionCategories from "./components/ElectionCategories";
import FeaturesSection from "./components/FeaturesSection";
import WorkflowSection from "./components/WorkflowSection";

import CampaignCTA from "./components/CampaignCTA";
import FAQ from "./components/FAQ";
import Footer from "./components/Footer";

import DemoSection from "./components/DemoSection";
import "./App.css";

function App() {
  return (
    <>
      <Navbar />

      <main>
        <Hero />
        <ElectionUpdates />
        <VoterSlipBanner />
        <ElectionCategories />
        <FeaturesSection />

          {/* Five Step Workflow */}
        <WorkflowSection />

        <DemoSection />
        <CampaignCTA />
        <FAQ />
        <Footer />
      </main>
    </>
  );
}

export default App;

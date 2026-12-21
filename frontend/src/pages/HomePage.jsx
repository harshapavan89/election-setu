
import Hero from "../components/Hero";
import ElectionUpdates from "../components/ElectionUpdates";
import VoterSlipBanner from "../components/VoterSlipBanner";
import ElectionCategories from "../components/ElectionCategories";
import FeaturesSection from "../components/FeaturesSection";
import WorkflowSection from "../components/WorkflowSection";
import CampaignCTA from "../components/CampaignCTA";
import FAQ from "../components/FAQ";
import DemoSection from "../components/DemoSection";

const HomePage = () => {
  return (
    <main>
      <Hero />
      <ElectionUpdates />
      <VoterSlipBanner />
      <ElectionCategories />
      <FeaturesSection />
      <WorkflowSection />
      <DemoSection />
      <CampaignCTA />
      <FAQ />
    </main>
  );
};

export default HomePage;

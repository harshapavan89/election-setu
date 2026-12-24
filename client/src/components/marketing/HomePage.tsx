"use client";

import Hero from "./Hero";
import ElectionUpdates from "./ElectionUpdates";
import VoterSlipBanner from "./VoterSlipBanner";
import ElectionCategories from "./ElectionCategories";
import FeaturesSection from "./FeaturesSection";
import WorkflowSection from "./WorkflowSection";
import CampaignCTA from "./CampaignCTA";
import FAQ from "./FAQ";
import DemoSection from "./DemoSection";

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

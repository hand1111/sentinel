"use client";

import { useCallback, useState } from "react";
import BootSequence from "@/components/BootSequence";
import GlobalSpline from "@/components/GlobalSpline";
import WalletProviders from "@/components/WalletProviders";
import TopBar from "@/components/TopBar";
import Hero from "@/components/Hero";
import BeforeAfterSection from "@/components/BeforeAfterSection";
import HowItWorksSection from "@/components/HowItWorksSection";
import MathSection from "@/components/MathSection";
import WatcherSection from "@/components/WatcherSection";
import IntegrationSection from "@/components/IntegrationSection";
import ComparisonSection from "@/components/ComparisonSection";
import WhoSection from "@/components/WhoSection";
import StatsSection from "@/components/StatsSection";
import FaqSection from "@/components/FaqSection";
import Footer from "@/components/Footer";

export default function Home() {
  const [booted, setBooted] = useState(false);

  const handleBootComplete = useCallback(() => {
    setBooted(true);
  }, []);

  return (
    <>
      <GlobalSpline />
      <BootSequence onComplete={handleBootComplete} />

      {booted && (
        <WalletProviders>
          <div className="main-content">
            <TopBar />
            <Hero />
            <BeforeAfterSection />
            <HowItWorksSection />
            <MathSection />
            <WatcherSection />
            <IntegrationSection />
            <ComparisonSection />
            <WhoSection />
            <StatsSection />
            <FaqSection />
            <Footer />
          </div>
        </WalletProviders>
      )}
    </>
  );
}

import { Navigation } from "@/components/landing/navigation";
import { HeroSection } from "@/components/landing/hero-section";
import { HowItWorksSection } from "@/components/landing/how-it-works-section";
import { GeneratedTasksSection } from "@/components/landing/generated-tasks-section";
import { ValidationMatrixSection } from "@/components/landing/validation-matrix-section";
import { DevelopersSection } from "@/components/landing/developers-section";
import { InfrastructureSection } from "@/components/landing/infrastructure-section";
import { CtaSection } from "@/components/landing/cta-section";
import { FooterSection } from "@/components/landing/footer-section";

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-x-hidden noise-overlay">
      <Navigation />
      <HeroSection />
      <HowItWorksSection />
      <GeneratedTasksSection />
      <ValidationMatrixSection />
      <DevelopersSection />
      <InfrastructureSection />
      <CtaSection />
      <FooterSection />
    </main>
  );
}

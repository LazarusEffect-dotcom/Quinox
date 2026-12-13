import { HomeHero } from "@/components/quinox/home-hero";
import { HomeOnboarding } from "@/components/quinox/home-onboarding";
import { HomePipeline } from "@/components/quinox/home-pipeline";
import { HomeTasksPreview } from "@/components/quinox/home-tasks-preview";
import { HomeValidationSnapshot } from "@/components/quinox/home-validation-snapshot";
import { HomeArchitectureCta } from "@/components/quinox/home-architecture-cta";

export default function HomePage() {
  return (
    <>
      <HomeHero />
      <HomeOnboarding />
      <HomePipeline />
      <HomeTasksPreview />
      <HomeValidationSnapshot />
      <HomeArchitectureCta />
    </>
  );
}

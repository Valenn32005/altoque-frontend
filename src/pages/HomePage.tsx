import { LandingNavbar } from '../components/home/LandingNavbar';
import { LandingFooter } from '../components/home/LandingFooter';
import { HeroSection } from './home/HeroSection';
import { FeaturesSection } from './home/FeaturesSection';
import { CategoriesSection } from './home/CategoriesSection';
import { WhatIsSection } from './home/WhatIsSection';
import { HowItWorksSection } from './home/HowItWorksSection';
import { PillarsSection } from './home/PillarsSection';
import { MoneySection } from './home/MoneySection';
import { ProfessionalsSection } from './home/ProfessionalsSection';
import { MarqueeSection } from './home/MarqueeSection';
import { ClosingSection } from './home/ClosingSection';
import './home.css';

/* ─── Página principal ─────────────────────────────────────────────────── */
export function HomePage() {
  return (
    <div className="landing">
      <LandingNavbar />
      <HeroSection />
      <FeaturesSection />
      <CategoriesSection />
      <WhatIsSection />
      <HowItWorksSection />
      <PillarsSection />
      <MoneySection />
      <ProfessionalsSection />
      <MarqueeSection />
      <ClosingSection />
      <LandingFooter />
    </div>
  );
}

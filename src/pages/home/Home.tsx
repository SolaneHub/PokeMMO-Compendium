import PageLayout from "@/components/PageLayout";
import FeatureCard from "@/components/ui/FeatureCard";
import HomeFooter from "@/pages/home/components/HomeFooter";
import HomeHero from "@/pages/home/components/HomeHero";
import {
  FEATURE_CONFIG,
  type Feature,
  type FeatureKey,
} from "@/utils/featureConfig";

function Home() {
  const features: Feature[] = (Object.keys(FEATURE_CONFIG) as FeatureKey[]).map(
    (key) => FEATURE_CONFIG[key]
  );

  return (
    <PageLayout title="Home" containerClassName="space-y-10">
      <HomeHero />

      <section>
        <h2 className="mb-6 flex items-center gap-2 text-2xl font-bold text-slate-200">
          <span className="h-8 w-1 rounded-full bg-blue-500" /> Tools & Guides
        </h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {features.map((section) => (
            <FeatureCard key={section.title} {...section} />
          ))}
        </div>
      </section>

      <HomeFooter />
    </PageLayout>
  );
}

export default Home;

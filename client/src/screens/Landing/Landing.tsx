import LandingHeader from "./components/LandingHeader";
import HeroSection from "./components/HeroSection";
import HowItWorks from "./components/HowItWorks";
import FeaturesGrid from "./components/FeaturesGrid";
import FutureScope from "./components/FutureScope";
import CtaBand from "./components/CtaBand";
import LandingFooter from "./components/LandingFooter";
import LandingContext from "./context";
import useLanding from "./useLanding";

const LandingComp = () => {
    return (
        <div className="min-h-screen overflow-x-hidden bg-white text-ink">
            <LandingHeader />
            <main>
                <HeroSection />
                <HowItWorks />
                <FeaturesGrid />
                <FutureScope />
                <CtaBand />
            </main>
            <LandingFooter />
        </div>
    );
};

export default function Landing() {
    const value = useLanding();
    return (
        <LandingContext.Provider value={value}>
            <LandingComp />
        </LandingContext.Provider>
    );
}

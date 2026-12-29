
import Cog from "../../assets/cog.png";
import HeroSection from "../../components/HeroSection";
import SubjectSection from "../../components/SubjectSection";
import ExperimentsSection from "../../components/ExperimentsSection";
import FeaturesSection from "../../components/FeaturesSection";
import LabCTASection from "../../components/LabCTASection";
import LabFooter from "../../components/LabFooter";
import FloatingParticles from "../../components/FloatingParticles";

export default function Index() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f3f6fb] text-[#172b4d]">

      {/* Premium Light Background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">

        {/* Subtle Grid */}
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: `
              linear-gradient(rgba(37,99,235,.25) 1px, transparent 1px),
              linear-gradient(90deg, rgba(37,99,235,.25) 1px, transparent 1px)
            `,
            backgroundSize: "60px 60px",
          }}
        />

        {/* Ambient Glows */}
        <div className="absolute -top-40 -left-40 h-[550px] w-[550px] rounded-full bg-cyan-300/25 blur-[150px]" />

        <div className="absolute top-40 -right-40 h-[500px] w-[500px] rounded-full bg-blue-300/20 blur-[150px]" />

        <div className="absolute bottom-0 left-1/3 h-[550px] w-[550px] rounded-full bg-indigo-300/15 blur-[160px]" />

        <div className="absolute bottom-1/3 right-0 h-[350px] w-[350px] rounded-full bg-sky-200/20 blur-[130px]" />

      </div>

      {/* Floating Particles */}
      <div className="relative z-[1]">
        <FloatingParticles />
      </div>

      {/* Premium Glass Header */}
      <header className="fixed left-1/2 top-5 z-50 w-[calc(100%-2rem)] max-w-fit -translate-x-1/2">

        <div
          className="
            flex items-center gap-3 sm:gap-4
            rounded-2xl
            border border-white/80
            bg-white/75
            px-4 py-3 sm:px-6
            shadow-[0_10px_40px_rgba(30,64,175,0.10)]
            backdrop-blur-2xl
          "
        >

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50">
            <img
              src={Cog}
              alt="Scholiqen"
              className="h-8 w-8 object-contain"
            />
          </div>

          <div>
            <h1 className="bg-gradient-to-r from-blue-700 via-cyan-600 to-indigo-600 bg-clip-text text-base font-extrabold text-transparent sm:text-lg">
              Scholiqen VirtualLab
            </h1>

            <p className="text-[10px] font-medium tracking-wide text-slate-500 sm:text-xs">
              Interactive Science Learning Platform
            </p>
          </div>

        </div>

      </header>

      {/* Main Content */}
      <main className="relative z-10">

        <section>
          <HeroSection />
        </section>

        <section className="py-8">
          <SubjectSection />
        </section>

        <section className="py-8">
          <ExperimentsSection />
        </section>

        <section className="py-8">
          <FeaturesSection />
        </section>

        <section className="py-10">
          <LabCTASection />
        </section>

      </main>

      <div className="relative z-10">
        <LabFooter />
      </div>

    </div>
  );
}

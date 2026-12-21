import OurStory from "@/components/about/OurStory";
import AboutMotion from "@/components/about/AboutMotion";
import MotionOnly from "@/components/MotionOnly";

export const metadata = {
  title: "About | Our Blooms",
};

/*
  Responsive stiller: styles/responsive/*.css (about__*)
  data-entrance="pending": girişler ilk çizimden itibaren ilk karelerinde durur (pending: sınıfları,
  globals.css); AboutMotion yüklenince kaldırır.
*/
export default function About() {
  return (
    <main data-entrance="pending" className="about px-10 pt-31.5">
      {/*
        Figma: Heading 1, 50/55 (kutu üstü 126px); Our Story bölümüyle aynı ortalı kutuda (sol kenarları hizalı).
        about__rise: başlık girişte kendi kutusunun altından gelir (kutu dikeyde kırpar).
      */}
      <h1 className="about__title about__rise mx-auto max-w-[max(93.75rem,calc(100%-21.25rem))] overflow-y-clip text-h1 font-bold tracking-[-0.02em] text-heading uppercase">
        <span className="about__rise-inner block pending:translate-y-full">About</span>
      </h1>

      <div className="about__story mt-[4.979375rem]">
        <OurStory />
      </div>

      <MotionOnly>
        <AboutMotion />
      </MotionOnly>
    </main>
  );
}

import OurStory from "@/components/about/OurStory";

export const metadata = {
  title: "About | Our Blooms",
};

// Responsive stiller: styles/responsive/*.css (about__*)
export default function About() {
  return (
    <main className="about px-10 pt-31.5">
      {/* Figma: Heading 1, 50/55 (kutu üstü 126px); Gallery başlığıyla aynı */}
      <h1 className="about__title mx-auto max-w-[1500px] text-h1 font-bold tracking-[-0.02em] text-heading uppercase">
        About
      </h1>

      <div className="about__story mt-[79.67px]">
        <OurStory />
      </div>
    </main>
  );
}

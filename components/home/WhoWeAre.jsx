import Link from "next/link";

export default function WhoWeAre() {
  return (
    <section className="flex w-full flex-col items-center gap-10 px-[174px] py-30">
      <div className="flex w-[740px] flex-col items-center gap-5 text-center">
        <p className="text-[14px] leading-5 font-bold tracking-[0.01em] text-caption uppercase">
          Who we are
        </p>
        <h2 className="text-[40px] leading-11 font-bold tracking-[-0.025em] text-heading">
          We&apos;re Our Blooms® and we&apos;re here to help you find your
          floral story.
        </h2>
      </div>

      <Link
        href="/about"
        className="flex items-center gap-2.5 rounded-[4px] bg-button px-3 pt-2 pb-1.5 text-[15px] leading-5 font-semibold tracking-[-0.02em] text-logo uppercase"
      >
        <span aria-hidden="true" className="size-1 -translate-y-[1.5px] rounded-full bg-current" />
        About us
      </Link>
    </section>
  );
}

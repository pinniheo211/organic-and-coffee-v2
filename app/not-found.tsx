import Image from "next/image";
import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[60vh] w-full flex-col items-center justify-center px-5 py-16 text-center md:min-h-[64vh] md:py-20">
      <h1 className="sr-only">404 — Page not found</h1>

      <div
        aria-hidden="true"
        className="not-found-art flex items-center justify-center gap-0 font-serif text-[clamp(10rem,29vw,24rem)] leading-[0.8] text-forest"
      >
        <span>4</span>
        <Image
          src="/assets/product2.webp"
          alt=""
          width={800}
          height={800}
          className="not-found-dish size-[1em] shrink-0 object-cover"
          priority
        />
        <span>4</span>
      </div>

      <div className="not-found-copy mt-10 max-w-xl md:mt-12">
        <h2 className="font-serif text-balance text-3xl leading-tight md:text-4xl">
          This page isn’t on the menu.
        </h2>
        <p className="mx-auto mt-4 max-w-[42ch] text-pretty leading-relaxed text-ink/65">
          The address may have changed, or the page may have wandered off. There’s plenty to
          discover back at the market.
        </p>
        <Link className="btn mt-7" href="/">
          Back to the front page
        </Link>
      </div>
    </section>
  );
}

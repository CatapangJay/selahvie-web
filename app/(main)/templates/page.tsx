import { templates } from "@/data/templates";
import TemplateGrid from "@/components/templates/TemplateGrid";
import FloralSprig from "@/components/ui/FloralSprig";
import { formatPrice } from "@/lib/utils";

export const metadata = {
  title: "Wedding website templates — Be My Guest",
  description:
    "Eight wedding website templates, each opening with its own invitation. Add your names, photos and details, collect RSVPs, and pay once.",
};

export default function TemplatesPage() {
  const minPrice = Math.min(...templates.map((t) => t.price));

  return (
    <div className="overflow-x-clip" style={{ background: "var(--color-surface)" }}>
      {/* Hero: bordeaux band; the title rises out of its mask once on load */}
      <section
        className="on-dark relative overflow-hidden text-center"
        style={{ background: "var(--bordeaux)", paddingTop: "clamp(4.5rem, 8vw, 6.5rem)", paddingBottom: "clamp(6rem, 11vw, 8.5rem)" }}
      >
        <div className="relative z-10 mx-auto max-w-3xl px-6">
          <div className="hero-after flex justify-center">
            <FloralSprig size={36} color="var(--gold)" />
          </div>
          <h1
            className="mt-6"
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: "clamp(2.25rem, 6vw, 4rem)",
              fontWeight: 400,
              lineHeight: 1.05,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              color: "#FDF8F7",
            }}
          >
            <span className="hero-mask">
              <span className="hero-line">The Collection</span>
            </span>
          </h1>
          <p
            className="hero-after mx-auto mt-5 max-w-lg text-sm font-light leading-relaxed sm:text-base"
            style={{ color: "rgba(253,248,247,0.85)", animationDelay: "160ms" }}
          >
            Eight wedding websites, each opening with an invitation of its own. Choose one, add your names, photos and
            details, and send it to every guest.
          </p>
          <p className="hero-after label-luxury mt-6" style={{ color: "var(--gold)", animationDelay: "220ms" }}>
            {templates.length} designs · from {formatPrice(minPrice)} · paid once
          </p>
        </div>

        {/* Curved cream sweep into the body */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10" style={{ height: "clamp(48px, 7vw, 96px)" }} aria-hidden>
          <svg viewBox="0 0 1440 100" preserveAspectRatio="none" className="h-full w-full" style={{ display: "block" }}>
            <path d="M0,100 L0,55 C360,-6 1080,-6 1440,55 L1440,100 Z" fill="var(--color-surface)" />
          </svg>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-6" style={{ paddingTop: "clamp(2.5rem, 5vw, 4rem)", paddingBottom: "var(--spacing-section-xl)" }}>
        <TemplateGrid templates={templates} />
      </div>
    </div>
  );
}

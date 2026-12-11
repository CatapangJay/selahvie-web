"use client";

import { WeddingTemplate, TemplateTag } from "@/types/template";
import { TEMPLATE_TAGS, SORT_OPTIONS } from "@/lib/constants";
import { useId, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { Heart, ArrowRight } from "lucide-react";
import { useFavoritesStore } from "@/store/favoritesStore";
import { useHydrated } from "@/lib/useHydrated";
import { formatPrice } from "@/lib/utils";
import { screensFor } from "@/lib/templateScreens";
import Select from "@/components/ui/Select";

interface Props {
  templates: WeddingTemplate[];
}

const EASE_ENTER = [0.22, 1, 0.36, 1] as const;
const LAYOUT_SPRING = { type: "spring", bounce: 0, visualDuration: 0.45 } as const;

export default function TemplateGrid({ templates }: Props) {
  const [activeTag, setActiveTag] = useState<string>("All");
  const [sort, setSort] = useState<string>("featured");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const hydrated = useHydrated();
  const favoriteIds = useFavoritesStore((s) => s.ids);
  const toggleFavorite = useFavoritesStore((s) => s.toggle);
  const favCount = hydrated ? favoriteIds.length : 0;
  const pillId = useId();

  const filtered = templates
    .filter((t) => (onlyFavorites ? favoriteIds.includes(t.id) : true))
    .filter((t) => (activeTag === "All" ? true : t.tags.includes(activeTag as TemplateTag)))
    .sort((a, b) => {
      if (sort === "price-asc") return a.price - b.price;
      if (sort === "price-desc") return b.price - a.price;
      if (sort === "newest") return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
    });

  return (
    <MotionConfig reducedMotion="user">
      {/* Filters: the current style is marked by one pill that slides to the chip you pick */}
      <div
        className="mb-12 flex flex-col gap-4 pb-6 md:flex-row md:items-center md:justify-between"
        style={{ borderBottom: "1px solid var(--color-outline)" }}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            aria-pressed={onlyFavorites}
            className="tp-chip label-luxury"
            data-on={onlyFavorites || undefined}
          >
            <Heart size={12} aria-hidden fill={onlyFavorites ? "currentColor" : "none"} />
            Saved{favCount > 0 ? ` (${favCount})` : ""}
          </button>
          <span aria-hidden className="mx-1.5 h-5 w-px" style={{ background: "var(--color-outline)" }} />
          {TEMPLATE_TAGS.map((tag) => {
            const active = activeTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveTag(tag)}
                aria-pressed={active}
                className="tp-chip tp-chip-tag label-luxury"
                data-active={active || undefined}
              >
                {active && (
                  <motion.span aria-hidden layoutId={pillId} className="tp-chip-pill" transition={LAYOUT_SPRING} />
                )}
                <span className="relative">{tag}</span>
              </button>
            );
          })}
        </div>

        <Select variant="chip" aria-label="Sort templates" value={sort} onChange={setSort} options={[...SORT_OPTIONS]} />
      </div>

      {filtered.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center gap-3 py-24 text-center"
        >
          <p style={{ fontFamily: "var(--font-serif)", fontSize: "1.5rem", letterSpacing: "0.04em", color: "var(--color-on-surface)" }}>
            {onlyFavorites ? "Nothing saved yet" : "No designs in that style yet"}
          </p>
          <p className="max-w-sm text-sm font-light" style={{ color: "var(--color-on-surface-variant)" }}>
            {onlyFavorites
              ? "Tap the heart on any design to keep it here while you decide."
              : "Try another style, or see all eight."}
          </p>
        </motion.div>
      ) : (
        <div className="relative grid grid-cols-1 gap-x-8 gap-y-14 md:grid-cols-2">
          <AnimatePresence mode="popLayout" initial={false}>
            {filtered.map((t, i) => (
              <TemplateTile
                key={t.id}
                template={t}
                priority={i < 2}
                favorited={hydrated && favoriteIds.includes(t.id)}
                onToggleFavorite={() => toggleFavorite(t.id)}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </MotionConfig>
  );
}

interface TileProps {
  template: WeddingTemplate;
  priority: boolean;
  favorited: boolean;
  onToggleFavorite: () => void;
}

function TemplateTile({ template: t, priority, favorited, onToggleFavorite }: TileProps) {
  const s = screensFor(t.id);
  const palette = t.colorPalettes[0];

  return (
    <motion.article
      layout
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1, transition: { duration: 0.4, ease: EASE_ENTER } }}
      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.18, ease: "easeIn" } }}
      transition={{ layout: LAYOUT_SPRING }}
      className="tp-card flex flex-col"
    >
      <div className="relative">
        {/* The template as a guest meets it: its invitation on a laptop and a phone; hover opens both */}
        <Link
          href={`/templates/${t.id}`}
          aria-label={`${t.name}: see the design`}
          className="tp-frame lift block"
          style={{
            ["--tp-bg" as string]: palette?.background ?? "var(--color-surface-container)",
            ["--tp-ink" as string]: palette?.primary ?? "var(--color-primary)",
          }}
        >
          {s && (
            <div className="tp-devices">
              <div className="tp-laptop">
                <div className="device-laptop">
                  <div className="device-screen screen-swap">
                    <Image src={s.intro} alt="" fill priority={priority} className="object-cover object-top" sizes="(max-width: 768px) 80vw, 420px" />
                    <Image
                      src={s.home}
                      alt={`${t.name} on a laptop`}
                      fill
                      className="screen-after object-cover object-top"
                      sizes="(max-width: 768px) 80vw, 420px"
                    />
                  </div>
                </div>
                <div aria-hidden className="device-laptop-base" />
              </div>
              <div className="tp-phone device-phone">
                <div className="device-screen screen-swap">
                  <Image src={s.phoneIntro} alt="" fill priority={priority} className="object-cover object-top" sizes="130px" />
                  <Image src={s.phone} alt={`${t.name} on a phone`} fill className="screen-after object-cover object-top" sizes="130px" />
                </div>
              </div>
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={onToggleFavorite}
          aria-pressed={favorited}
          aria-label={favorited ? `Remove ${t.name} from saved` : `Save ${t.name}`}
          className="tp-heart absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full"
          data-on={favorited || undefined}
        >
          <Heart size={16} aria-hidden fill={favorited ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="mt-5 flex flex-1 flex-col px-1">
        <div className="flex items-baseline justify-between gap-4">
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "1.45rem", fontWeight: 400, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--color-on-surface)", lineHeight: 1.2 }}>
            <Link href={`/templates/${t.id}`} className="link-draw">{t.name}</Link>
          </h2>
          <p className="shrink-0" style={{ fontFamily: "var(--font-serif)", fontSize: "1.2rem", color: "var(--color-primary)" }}>
            {formatPrice(t.price)}
          </p>
        </div>
        <p className="label-luxury mt-1.5" style={{ color: "var(--color-primary)" }}>{t.tags.join(" · ")}</p>
        <p className="mt-3 line-clamp-2 text-sm font-light leading-relaxed" style={{ color: "var(--color-on-surface-variant)" }}>
          {t.description}
        </p>
        <div className="mt-4 flex items-center gap-6">
          <Link
            href={`/preview/${t.id}`}
            className="arrow-nudge label-luxury inline-flex min-h-11 items-center gap-1.5"
            style={{ color: "var(--color-primary)" }}
          >
            Open the live demo <ArrowRight size={13} aria-hidden />
          </Link>
          <Link href={`/templates/${t.id}`} className="link-draw label-luxury inline-flex min-h-11 items-center" style={{ color: "var(--color-on-surface-variant)" }}>
            Details
          </Link>
        </div>
      </div>
    </motion.article>
  );
}

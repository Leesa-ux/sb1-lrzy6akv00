"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { useFeature } from "@/lib/feature-flags";
import Countdown from "./Countdown";
import { POINTS_CONFIG } from "@/lib/points";
import { CAMPAIGN_CONFIG } from "@/config/campaign";

interface HeroSectionProps {
  onCTAClick?: () => void;
}

const HeroSectionV2: React.FC<HeroSectionProps> = ({
  onCTAClick
}) => {
  const showNewCopy = useFeature("hero-copy");
  const showCountdown = useFeature("countdown");

  const LAUNCH_DATE = CAMPAIGN_CONFIG.launchDate.toISOString();

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-black via-slate-950 to-black text-white pt-16 pb-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          {/* Badge marque */}
          <div className="inline-flex items-center justify-center mb-4">
            <span className="px-4 py-1 rounded-full glassy text-xs font-medium tracking-wide uppercase">
              Afroé — Brussels · Liège · Anvers
            </span>
          </div>

          {/* CONCOURS GLOW LIST — annonce principale */}
          <div className="mb-8 mx-auto max-w-2xl">
            <div className="contest-card glassy neon-fuchsia rounded-2xl px-6 py-5 border border-fuchsia-500/30">
              <p className="text-xs font-bold tracking-widest uppercase text-fuchsia-400 mb-2">🎉 Concours — Glow List Afroé</p>
              <p className="text-white font-extrabold text-xl sm:text-2xl mb-3">
                Gagne un <span className="text-amber-300">iPhone 17 Pro</span> ou <span className="text-fuchsia-300">2 000 €</span>
              </p>
              <div className="flex flex-wrap justify-center gap-3 text-sm text-slate-300 mb-3">
                <span>📅 18 avril → 1er juin 2026</span>
                <span>·</span>
                <span>🏆 Rang #1 = iPhone 17 Pro</span>
                <span>·</span>
                <span>💰 Tirage ≥ {POINTS_CONFIG.JACKPOT_THRESHOLD} pts = 2 000 €</span>
              </div>
              <p className="text-xs text-slate-400 mb-3">Inscription gratuite · Aucun achat requis · Belgique uniquement</p>
              <Link href="/reglement" className="text-xs text-fuchsia-400 hover:underline">
                Voir le règlement complet →
              </Link>
            </div>
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight mb-4 leading-tight">
            Fini de galérer pour ta{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 to-amber-300">
              beauté Afro.
            </span>
          </h1>

          <p className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-3 leading-snug">
            Tu n'as plus à expliquer ta texture.{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 to-amber-300">
              Les pros Afroé savent déjà.
            </span>
          </p>

          <p className="text-sm sm:text-base font-medium tracking-widest uppercase text-slate-400 mb-4">
            4C&nbsp;·&nbsp;Locs&nbsp;·&nbsp;Cornrows&nbsp;·&nbsp;Grooming&nbsp;·&nbsp;Makeup
          </p>

          {/* Points double badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300 text-xs font-semibold mb-6">
            ⚡ Les points × 2 au lancement — rejoins maintenant
          </div>

          {showCountdown && (
            <Countdown targetDate={LAUNCH_DATE} className="max-w-md mx-auto mb-6" />
          )}

          {/* CTA principal - effet neon-fuchsia */}
          <div className="flex flex-col items-center gap-3 mb-6">
            <button
              type="button"
              onClick={onCTAClick}
              className="inline-flex items-center justify-center px-8 py-4 rounded-full text-sm sm:text-base md:text-lg font-bold bg-gradient-to-r from-fuchsia-500 via-violet-500 to-amber-400 shadow-[0_0_30px_rgba(217,70,239,0.5)] hover:brightness-110 hover:scale-105 transition-all duration-300"
            >
              Je prends ma place maintenant ✨
            </button>

            {/* Sous-CTA rassurant - ton moins corporate */}
            <p className="text-xs sm:text-sm text-slate-300/80">
              🔒 Inscription gratuite. Aucune carte. Tes données sont sécurisées (RGPD).
            </p>
          </div>

          {/* Preuve sociale immédiate */}
          <div className="mt-8 glassy rounded-xl px-4 py-3 inline-flex items-center gap-2 text-sm">
            <span className="text-fuchsia-400">🔥</span>
            <span className="text-slate-200">
              <span className="font-semibold">1 500+ personnes</span> suivent déjà Afroé sur LinkedIn & Instagram
            </span>
          </div>

          {/* Image hero du crew */}
          <div className="mt-10 max-w-3xl mx-auto px-4">
            <div className="relative rounded-xl overflow-hidden shadow-xl shadow-fuchsia-500/10 border border-white/5">
              <Image
                src="/images/hero-crew-v3.jpg"
                alt="La communauté Afroé – style et beauté afro"
                width={900}
                height={900}
                className="w-full h-auto max-h-[500px] object-contain object-center"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none"></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSectionV2;

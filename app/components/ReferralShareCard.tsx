"use client";

import React, { useMemo, useState } from "react";

type Props = {
  refCode: string;
  baseUrl?: string;
};

export default function ReferralShareCard({ refCode, baseUrl }: Props) {
  const [toast, setToast] = useState<string | null>(null);

  const shareUrl = useMemo(() => {
    const origin =
      baseUrl || (typeof window !== "undefined" ? window.location.origin : "");
    return `${origin}/?ref=${refCode}`;
  }, [refCode, baseUrl]);

  const whatsappMessage = useMemo(() => `✨ J'ai rejoint la Glow List Afroé — et toi ?\n\nAfroé, la plateforme beauté à la demande pour les peaux Mélanine et les cheveux texturés 🖤\nInscris-toi avant le lancement et tente de gagner jusqu'à 2 000€ + un iPhone 17 Pro 🏆\n\n👉 ${shareUrl}\n\nInscription gratuite. Aucun achat requis.`, [shareUrl]);
  const linkedinMessage = useMemo(() => `Je viens de rejoindre la Glow List Afroé 🙌\n\nAfroé, c'est la plateforme beauté à la demande pour les peaux Mélanine et les cheveux texturés en Belgique — et elle arrive bientôt.\n\nAvant le lancement, tente de gagner jusqu'à 2 000€ + un iPhone 17 Pro. Inscription gratuite.\n\n👇\n${shareUrl}`, [shareUrl]);
  const instagramMessage = useMemo(() => `✨ J'ai rejoint la Glow List Afroé — et toi ?\n\nAfroé c'est LA plateforme beauté à la demande\npour les peaux Mélanine et les cheveux texturés 🖤\n\nInscris-toi gratuitement avant le lancement et tente de gagner 2 000€ + un iPhone 17 Pro 🏆\n\n👉 ${shareUrl}\n\n#Afroé #BeautéAfro #GlowList #Belgique`, [shareUrl]);
  const smsMessage = useMemo(() => `✨ Afroé arrive en Belgique ! Beauté à la demande pour les peaux Mélanine et cheveux texturés. Rejoins la Glow List et tente de gagner 2 000€ + un iPhone 17 Pro — inscription gratuite 👉 ${shareUrl}`, [shareUrl]);

  async function copyAll() {
    await navigator.clipboard.writeText(whatsappMessage);
    setToast("Lien copié ✨ Colle-le dans l'app");
    setTimeout(() => setToast(null), 2000);
  }

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`;

  function openLinkedIn() {
    navigator.clipboard.writeText(linkedinMessage);
    setToast("Texte copié ✨ Colle-le dans ta publication LinkedIn");
    setTimeout(() => setToast(null), 2500);
    window.open("https://www.linkedin.com/messaging/compose/", "_blank");
  }

  const facebookHref = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    shareUrl
  )}`;

  const smsHref = `sms:?body=${encodeURIComponent(smsMessage)}`;

  function openInstagram() {
    navigator.clipboard.writeText(instagramMessage);
    setToast("Texte copié ✨ Colle-le dans ta story ou ton DM");
    setTimeout(() => setToast(null), 2500);
    window.open("https://www.instagram.com/direct/inbox/", "_blank");
  }

  function openTikTok() {
    navigator.clipboard.writeText(instagramMessage);
    setToast("Texte copié ✨ Colle-le dans ta bio ou description");
    setTimeout(() => setToast(null), 2500);
    window.open("https://www.tiktok.com/upload", "_blank");
  }

  return (
    <div className="max-w-2xl mx-auto rounded-2xl bg-white/5 border border-white/10 p-6">
      {/* Code */}
      <p className="text-sm text-white/60">Ton code Glow</p>
      <p className="text-3xl font-extrabold text-amber-300 mt-1">{refCode}</p>

      {/* URL */}
      <div className="mt-4 bg-black/30 rounded-xl p-3">
        <p className="text-xs text-white/60 mb-1">Lien de partage</p>
        <p className="text-sm break-all text-white">{shareUrl}</p>
      </div>

      {/* Actions */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          onClick={copyAll}
          className="rounded-xl py-3 bg-amber-300/15 text-amber-200 font-semibold hover:bg-amber-300/25 transition-colors"
        >
          📋 Copier le lien
        </button>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          className="rounded-xl py-3 bg-white/10 text-center font-semibold hover:bg-white/15 transition-colors"
        >
          🟢 WhatsApp
        </a>

        <button
          onClick={openLinkedIn}
          className="rounded-xl py-3 bg-white/10 font-semibold hover:bg-white/15 transition-colors"
        >
          🔵 LinkedIn
        </button>

        <a
          href={facebookHref}
          target="_blank"
          rel="noreferrer"
          className="rounded-xl py-3 bg-white/10 text-center font-semibold hover:bg-white/15 transition-colors"
        >
          👍 Facebook
        </a>

        <button
          onClick={openInstagram}
          className="rounded-xl py-3 bg-white/10 font-semibold hover:bg-white/15 transition-colors"
        >
          📸 Instagram
        </button>

        <button
          onClick={openTikTok}
          className="rounded-xl py-3 bg-white/10 font-semibold hover:bg-white/15 transition-colors"
        >
          🎵 TikTok
        </button>

        <a
          href={smsHref}
          className="rounded-xl py-3 bg-white/10 text-center font-semibold hover:bg-white/15 transition-colors sm:col-span-2"
        >
          💬 SMS
        </a>
      </div>

      {/* Toast */}
      {toast && (
        <div className="mt-4 inline-block bg-black/50 px-4 py-2 rounded-xl text-sm">
          {toast}
        </div>
      )}

      <p className="mt-4 text-xs text-white/50">
        Astuce : IG & TikTok → colle le lien en bio, story ou description.
      </p>
    </div>
  );
}

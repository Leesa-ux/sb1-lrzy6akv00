"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import HeroSectionV2 from "./HeroSectionV2";
import { PhoneInputBelgiumDark } from "./PhoneInputBelgiumDark";
import { Sparkle, Gift, ChartLine, Camera, HandHeart, Trophy, Calculator } from "@phosphor-icons/react";

function normalizeError(err: unknown): Error {
  if (err instanceof Error) return err;
  if (typeof err === "string") return new Error(err);
  try {
    return new Error(JSON.stringify(err));
  } catch {
    return new Error("Unknown error");
  }
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    if (error) return { hasError: true, error: normalizeError(error) };
    return { hasError: false, error: null };
  }
  componentDidCatch(error: unknown, info: React.ErrorInfo): void {
    const safe = normalizeError(error);
    if (process.env.NODE_ENV === "development")
      console.error("[ErrorBoundary]", safe, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
          <div className="max-w-md text-center space-y-3">
            <div className="text-3xl">⚡️</div>
            <h2 className="text-xl font-semibold">Quelque chose a planté.</h2>
            <p className="text-slate-300 text-sm">
              On a capté l'erreur et on la loggue. Rafraîchis la page. Si ça
              persiste, envoie-moi la dernière action.
            </p>
            <button
              className="mt-1 px-3 py-2 text-sm rounded-lg bg-slate-800 border border-white/10 hover:border-white/20"
              onClick={() => this.setState({ hasError: false, error: null })}
            >
              Réessayer
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

type ClassValue =
  | string
  | number
  | boolean
  | undefined
  | null
  | ClassValue[]
  | { [key: string]: unknown };

export function clsx(...parts: ClassValue[]): string {
  const out: string[] = [];
  const push = (v: ClassValue): void => {
    if (!v) return;
    if (Array.isArray(v)) {
      v.forEach(push);
      return;
    }
    if (typeof v === "string") {
      out.push(v);
      return;
    }
    if (typeof v === "object") {
      if (v === null) return;
      for (const k in v) {
        if (Object.prototype.hasOwnProperty.call(v, k) && v[k]) out.push(k);
      }
    }
  };
  parts.forEach(push);
  return out.join(" ");
}

type RoleType = "client" | "pro" | "influencer" | null;
type SubmitState = "idle" | "loading" | "done" | "error";
type SmsState =
  | "idle"
  | "sending"
  | "sent"
  | "verifying"
  | "verified"
  | "expired"
  | "error";

export default function AfroeWaitlistLandingV2(): JSX.Element {
  const router = useRouter();
  const [firstName, setFirstName] = useState<string>("");
  const [lastName, setLastName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [role, setRole] = useState<RoleType>(null);
  const [consentSMS, setConsentSMS] = useState<boolean>(true);
  const [submit, setSubmit] = useState<SubmitState>("idle");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [devSkipSms, setDevSkipSms] = useState<boolean>(false);
  const [skillAnswer, setSkillAnswer] = useState<string>("");
  const [consentGDPR, setConsentGDPR] = useState<boolean>(false);

  const [smsState, setSmsState] = useState<SmsState>("idle");
  const [smsCode, setSmsCode] = useState<string>("");
  const [smsExpiresAt, setSmsExpiresAt] = useState<number | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const smsRemaining = useMemo(() => {
    if (!smsExpiresAt) return 0;
    return Math.max(0, smsExpiresAt - Date.now());
  }, [smsExpiresAt]);
  const smsMin = Math.floor(smsRemaining / 60000);
  const smsSec = Math.floor((smsRemaining % 60000) / 1000);

  const [refCode, setRefCode] = useState<string | null>(null);

  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      setDevSkipSms(sp.get("dev") === "1");
      setRefCode(sp.get("ref") || null);
    } catch {}
  }, []);

  async function sendSmsCode(): Promise<void> {
    if (!phone) return;
    setSmsState("sending");
    setPhoneError(null);
    try {
      const r = await fetch("/api/send-sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, email, role, ref: null }),
      });
      if (r.status === 400) {
        setPhoneError("Ce numéro ne peut pas être utilisé.");
        setSmsState("error");
        return;
      }
      if (!r.ok) throw new Error("sms");
      setSmsState("sent");
      setSmsExpiresAt(Date.now() + 30 * 60 * 1000);
    } catch {
      setSmsState("error");
    }
  }

  async function verifySmsCode(): Promise<void> {
    if (!phone || !smsCode) return;
    setSmsState("verifying");
    try {
      const r = await fetch("/api/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code: smsCode }),
      });
      const data = await r.json();
      if (r.ok || data.verified || data.ok || data.success) {
        setSmsState("verified");
        return;
      }
      throw new Error("verify failed");
    } catch {
      setSmsState(smsRemaining === 0 ? "expired" : "error");
    }
  }

  const canSubmit = useMemo(() => {
    const nameOk = firstName.trim().length > 0 && lastName.trim().length > 0;
    const phoneOk = phone.trim().length > 0;
    const roleOk = !!role;
    const smsOk = devSkipSms || smsState === "verified";
    return nameOk && phoneOk && roleOk && smsOk;
  }, [firstName, lastName, phone, role, devSkipSms, smsState]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (!firstName || !lastName || !email || !phone || !role || !canSubmit)
      return;

    if (parseInt(skillAnswer) !== 32) {
      alert("La réponse à la question d'habileté est incorrecte. (8 × 4 = ?)");
      return;
    }

    if (!consentGDPR) {
      alert(
        "Veuillez accepter les CGU et la Politique de Confidentialité pour continuer.",
      );
      return;
    }

    setSubmit("loading");
    setSubmitError(null);
    const fullName = `${firstName.trim()} ${lastName.trim()}`;
    try {
      const r = await fetch("/api/join-waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          phone,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          role:
            role === "client"
              ? "client"
              : role === "influencer"
                ? "influencer"
                : "beautypro",
          referredBy: refCode || undefined,
          skillAnswer: skillAnswer,
          consent: consentGDPR,
        }),
      });

      const data = await r.json();

      if (r.status === 409 && data.error === 'already_registered') {
        const params = new URLSearchParams({
          ref:       data.referralCode,
          shareUrl:  data.shareUrl,
          firstName: data.firstName || firstName,
          returning: 'true',
        });
        router.push(`/success?${params.toString()}`);
        return;
      }

      if (!r.ok) {
        setSubmit('error');
        setSubmitError(data.error || 'Une erreur est survenue');
        return;
      }

      const params = new URLSearchParams({
        ref:       data.referralCode,
        shareUrl:  data.shareUrl,
        firstName: data.firstName || firstName,
        role:      data.role || role,
      });
      router.push(`/success?${params.toString()}`);
    } catch {
      setSubmit("error");
      setSubmitError("Une erreur est survenue");
    }
  }

  const handleHeroCTA = () => {
    const el = document.getElementById("waitlist-form");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-black via-slate-950 to-black text-white font-sans">
      {/* HERO */}
      <HeroSectionV2 onCTAClick={handleHeroCTA} />

      {/* SECTION — Pourquoi rejoindre ? */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-3xl sm:text-4xl font-bold mb-6 text-center">
          Pourquoi rejoindre la{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 to-amber-300">
            Glow List
          </span>{" "}
          Afroé ?
        </h2>
        <p className="text-base sm:text-lg text-slate-200/90 mb-8 text-center max-w-3xl mx-auto">
          T'as galéré à trouver un(e) coiffeur(se) Afro qui capte ton style ? Ou
          t'es pro et t'en as marre qu'on te prenne pas au sérieux ? Afroé
          comprend les deux côtés du miroir.
        </p>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 text-sm sm:text-base">
          <div className="glassy neon-fuchsia rounded-2xl p-6">
            <div className="mb-3">
              <Sparkle size={32} weight="thin" className="text-fuchsia-400" />
            </div>
            <h3 className="text-xl font-bold mb-2">Accès en avant-première</h3>
            <p className="text-slate-200/90 leading-relaxed">
              Découvre l'app Afroé avant tout le monde : services à domicile ou
              en salon, sélection de pros spécialisés beauté Afro.
            </p>
          </div>

          <div className="glassy neon-gold rounded-2xl p-6">
            <div className="mb-3">
              <Gift size={32} weight="thin" className="text-amber-400" />
            </div>
            <h3 className="text-xl font-bold mb-2">Récompenses exclusives</h3>
            <p className="text-slate-200/90 leading-relaxed">
              iPhone 17 Pro pour le #1, 2 000 € cash (tirage), Glow Kits,
              réductions et avantages VIP réservés aux membres de la waitlist.
            </p>
          </div>

          <div className="glassy neon-blue rounded-2xl p-6">
            <div className="mb-3">
              <ChartLine size={32} weight="thin" className="text-blue-400" />
            </div>
            <h3 className="text-xl font-bold mb-2">Classement Glow</h3>
            <p className="text-slate-200/90 leading-relaxed">
              Invite ton crew, monte dans le classement et débloque des statuts
              premium dans l'écosystème Afroé. Les vrais boss sont récompensés.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION — C'est quoi Afroé ? */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="glassy rounded-2xl p-8 md:p-10">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Afroé, c'est quoi ?
          </h2>
          <p className="text-base sm:text-lg text-slate-200/90 leading-relaxed mb-4">
            Afroé, c'est l'app qui connecte les pros et les passionné·es de la
            beauté Afro. Coiffure 4C, 4B, locs, cornrows, tresses, silk press,
            make-up, ongles, grooming… à domicile ou en salon. Pro, stylé, sur-mesure.
          </p>
          <p className="text-base sm:text-lg text-slate-200/90 leading-relaxed font-medium mb-3">
            Parce que notre beauté mérite l'excellence, pas des compromis.
          </p>
          <p className="text-base sm:text-lg text-fuchsia-300/90 leading-relaxed font-semibold">
            Tu n'as plus à expliquer ta texture. Les pros Afroé savent déjà.
          </p>
        </div>
      </section>

      {/* SECTION — Story fondatrice */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="glassy neon-fuchsia rounded-2xl p-6 sm:p-8">
          <h3 className="text-xl sm:text-2xl font-bold mb-4">
            Pourquoi Afroé ?
          </h3>
          <p className="text-base sm:text-lg text-slate-200/90 mb-4 leading-relaxed">
            « Pendant 10 ans, j'ai galéré à trouver un(e) coiffeur(se) qui capte
            vraiment mes cheveux 4C. J'ai créé Afroé pour que personne n'ait
            plus à vivre ça. La beauté Afro mérite expertise, respect et qualité
            premium. »
          </p>
          <p className="text-sm text-slate-300">— L'équipe Afroé</p>
        </div>
      </section>

      {/* SECTION — Comment ça marche */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-3xl sm:text-4xl font-bold mb-10 text-center">
          Comment ça marche ?
        </h2>
        <div className="grid gap-8 sm:grid-cols-3 text-sm sm:text-base">
          <div className="glassy rounded-2xl p-6 text-center">
            <div className="text-amber-300 text-5xl font-bold mb-4">1</div>
            <h3 className="text-xl font-bold mb-3">Tu t'inscris</h3>
            <p className="text-slate-200/90 leading-relaxed">
              20 secondes, c'est fait. Tu rejoins la Glow List et tu reçois ton
              lien unique par SMS / email.
            </p>
          </div>

          <div className="glassy rounded-2xl p-6 text-center">
            <div className="text-fuchsia-300 text-5xl font-bold mb-4">2</div>
            <h3 className="text-xl font-bold mb-3">Tu partages ton lien</h3>
            <p className="text-slate-200/90 leading-relaxed">
              Chaque personne qui s'inscrit via ton lien te rapporte des points
              : clients, influenceur·euses, beauty pros.
            </p>
          </div>

          <div className="glassy rounded-2xl p-6 text-center">
            <div className="text-violet-300 text-5xl font-bold mb-4">3</div>
            <h3 className="text-xl font-bold mb-3">
              Tu débloques des récompenses
            </h3>
            <p className="text-slate-200/90 leading-relaxed">
              Badges, kits, accès VIP, coaching, tirage pour 2 000 € + iPhone 17
              Pro pour le rang #1 au lancement.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION — Formulaire / module waitlist */}
      <section
        id="waitlist-form"
        className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16"
      >
        <div className="glassy neon-blue rounded-2xl p-8 md:p-10">
          <h2 className="text-2xl sm:text-3xl font-bold mb-3 text-center">
            Prends ta place sur la Glow List maintenant
          </h2>
          <p className="text-sm sm:text-base text-slate-200/90 mb-6 text-center">
            Inscris-toi, reçois ton lien unique et commence à gagner des points.
            Chaque partage peut te rapprocher de l'iPhone 17 Pro ou des 2 000 €
            cash.
          </p>

          <form onSubmit={onSubmit} className="space-y-4 max-w-xl mx-auto">
            <div className="space-y-2">
              <p className="text-sm text-fuchsia-300 font-medium flex items-center gap-2">
                💫 Ton blaze complet
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Prénom"
                  className="bg-slate-900/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-fuchsia-400"
                />
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Nom"
                  className="bg-slate-900/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-fuchsia-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Ton email"
                className="bg-slate-900/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-fuchsia-400"
              />
              <div>
                <label
                  htmlFor="phone"
                  className="text-sm font-medium text-slate-300 mb-1.5 block"
                >
                  Ton téléphone <span className="text-rose-400">*</span>
                </label>
                <PhoneInputBelgiumDark
                  value={phone}
                  onChange={setPhone}
                  required={true}
                />
                {phoneError && (
                  <p className="text-xs text-rose-400 mt-1">
                    ⚠ {phoneError}
                  </p>
                )}
                <p className="text-xs text-slate-400 mt-1.5">
                  🔒 Utilisé uniquement pour sécuriser le concours et envoyer ton lien Glow.
                </p>
              </div>
            </div>


            <div>
              <p className="text-sm text-slate-300 mb-2">Je suis :</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { key: "client" as const, label: "Client.e", icon: Sparkle, iconColor: "text-fuchsia-400" },
                  {
                    key: "influencer" as const,
                    label: "Influenceur.euse",
                    icon: Camera,
                    iconColor: "text-blue-400",
                  },
                  { key: "pro" as const, label: "Beauty Pro", icon: HandHeart, iconColor: "text-amber-400" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setRole(opt.key)}
                    className={clsx(
                      "px-4 py-2 rounded-xl border text-sm font-medium transition-all flex items-center gap-2",
                      role === opt.key
                        ? "border-amber-300 bg-amber-300/20 text-amber-300"
                        : "border-white/10 bg-slate-900/60 hover:border-white/20",
                    )}
                  >
                    <opt.icon size={18} weight="thin" className={opt.iconColor} />
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-4 border-t border-white/10">
              <p className="text-sm text-fuchsia-300 font-medium flex items-center gap-2">
                <Calculator size={18} weight="thin" />
                Question d'habileté (obligatoire en Belgique)
              </p>
              <p className="text-sm text-slate-300 mb-2">
                Combien fait <strong>8 × 4</strong> ?
              </p>
              <input
                type="number"
                required
                value={skillAnswer}
                onChange={(e) => setSkillAnswer(e.target.value)}
                placeholder="Votre réponse"
                className="w-full bg-slate-900/60 border border-white/10 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-fuchsia-400"
              />
            </div>

            <div className="flex items-start gap-2">
              <input
                type="checkbox"
                id="consent-gdpr"
                required
                checked={consentGDPR}
                onChange={(e) => setConsentGDPR(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-white/10 bg-slate-900/60 text-fuchsia-600 focus:ring-2 focus:ring-fuchsia-400"
              />
              <label htmlFor="consent-gdpr" className="text-xs text-slate-300">
                J'accepte les{" "}
                <a
                  href="/cgu"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-fuchsia-400 hover:text-fuchsia-300 underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  Conditions Générales d'Utilisation
                </a>
                , le{" "}
                <a
                  href="/reglement"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-fuchsia-400 hover:text-fuchsia-300 underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  Règlement du concours
                </a>{" "}
                et la{" "}
                <a
                  href="/confidentialite"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-fuchsia-400 hover:text-fuchsia-300 underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  Politique de Confidentialité
                </a>{" "}
                d'Afroé, et je confirme que les informations fournies sont
                exactes.
              </label>
            </div>

            <div className="space-y-3 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={sendSmsCode}
                disabled={!phone || smsState === "sending" || smsState === "sent" || smsState === "verified"}
                className="w-full rounded-xl px-4 py-3 text-sm font-medium border bg-slate-900/60 border-white/10 hover:border-white/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                📩 Vérifier mon téléphone
              </button>

              {(smsState === "sent" || smsState === "verifying") && (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={smsCode}
                    onChange={(e) => setSmsCode(e.target.value)}
                    placeholder="Code SMS (6 chiffres)"
                    className="flex-1 bg-slate-900/60 border border-white/10 rounded-xl px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-fuchsia-400"
                  />

                  <button
                    type="button"
                    onClick={verifySmsCode}
                    disabled={!smsCode || smsState === "verifying"}
                    className="rounded-xl px-4 py-2 text-sm font-medium border bg-slate-900/60 border-white/10 hover:border-white/20 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Vérifier
                  </button>
                </div>
              )}

              {smsState === "verified" && (
                <p className="text-xs text-emerald-400 font-medium">
                  ✔ Numéro vérifié
                </p>
              )}

              {smsState === "verified" && role && (
                <div className="rounded-xl border border-fuchsia-500/20 bg-fuchsia-500/5 px-4 py-3 flex flex-col gap-1">
                  <p className="text-xs text-fuchsia-300 font-semibold">🔗 Ton lien Glow est prêt à être activé</p>
                  <p className="text-xs text-slate-300/70 font-mono tracking-wide">afroe.studio?ref=••••••••</p>
                  <p className="text-xs text-slate-400">Complète ton inscription pour l'activer et commencer à partager maintenant.</p>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submit === "loading" || !canSubmit}
              className="w-full bg-gradient-to-r from-fuchsia-600 via-violet-600 to-amber-500 hover:brightness-110 rounded-xl px-6 py-4 text-base font-bold disabled:opacity-60 disabled:cursor-not-allowed transition-all shadow-[0_0_20px_rgba(217,70,239,0.4)] flex items-center justify-center gap-2"
            >
              {submit === "loading"
                ? "On te place dans la Glow List…"
                : submit === "done"
                  ? (
                    <>
                      C'est validé — check ton email
                      <Sparkle size={20} weight="thin" />
                    </>
                  )
                  : (
                    <>
                      Participer au concours
                      <Sparkle size={20} weight="thin" />
                    </>
                  )}
            </button>

            {submit === 'error' && submitError && (
              <p className="text-red-400 text-sm text-center mt-2">{submitError}</p>
            )}

            <p className="text-xs text-slate-400 text-center">
              On t'enverra le top départ par email / SMS. Tu
              peux te désinscrire à tout moment. Zéro spam. Tes données sont
              sécurisées (RGPD).
            </p>
          </form>
        </div>
      </section>

      {/* SECTION — Système de points */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-3xl sm:text-4xl font-bold mb-6 text-center">
          Système de points
        </h2>
        <p className="text-base sm:text-lg text-slate-200/90 mb-6 text-center max-w-3xl mx-auto">
          Les points sont attribués selon le profil de la personne que tu invites —
          pas le tien. Tu connais une coiffeuse, un barbier, un(e) make-up artist ?{" "}
          <span className="text-amber-300 font-semibold">Elle ou il te rapporte 50 pts.</span>
        </p>

        {/* Points double callout */}
        <div className="max-w-3xl mx-auto mb-10 px-6 py-4 rounded-2xl border border-amber-400/30 bg-amber-500/5 flex items-center gap-4">
          <span className="text-2xl">⚡</span>
          <p className="text-sm sm:text-base text-amber-200">
            <span className="font-bold">Les points doublent au lancement.</span>{" "}
            Recrute maintenant — chaque parrainage rapportera 2× plus dès le jour J.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          <div className="glassy neon-blue rounded-2xl p-6">
            <h3 className="text-xl font-bold mb-4 text-blue-300">
              Avant le lancement (waitlist)
            </h3>
            <ul className="space-y-3 text-sm sm:text-base text-slate-200/90">
              <li className="flex items-start gap-3">
                <Sparkle size={24} weight="thin" className="text-fuchsia-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Client.e référé·e</span> : +5 pts
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Camera size={24} weight="thin" className="text-blue-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Influenceur·euse référé·e</span> (&gt;
                  2k followers) : +15 pts
                </div>
              </li>
              <li className="flex items-start gap-3">
                <HandHeart size={24} weight="thin" className="text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-amber-300">Beauty Pro référé·e</span> : <span className="font-bold text-amber-300">+50 pts</span>
                </div>
              </li>
            </ul>
          </div>

          <div className="glassy neon-fuchsia rounded-2xl p-6">
            <h3 className="text-xl font-bold mb-4 text-fuchsia-300">
              Après le lancement (app live) ×2
            </h3>
            <ul className="space-y-3 text-sm sm:text-base text-slate-200/90">
              <li className="flex items-start gap-3">
                <Sparkle size={24} weight="thin" className="text-fuchsia-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Client.e</span> : +10 pts
                  (téléchargement app)
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Camera size={24} weight="thin" className="text-blue-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">Influenceur·euse</span> (&gt;
                  2k followers) : +30 pts
                </div>
              </li>
              <li className="flex items-start gap-3">
                <HandHeart size={24} weight="thin" className="text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-amber-300">Beauty Pro</span> : <span className="font-bold text-amber-300">+50 pts</span>
                  (inscription validée)
                </div>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* SECTION — Récompenses par étapes */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-3xl sm:text-4xl font-bold mb-10 text-center">
          Récompenses par étapes
        </h2>

        <div className="grid gap-6 md:grid-cols-3 mb-8">
          <div className="glassy rounded-2xl p-6 border-2 border-emerald-500/30">
            <h3 className="text-xl font-bold mb-2 text-emerald-300">
              Glow Starters — 10 pts
            </h3>
            <p className="text-slate-200/90 mb-4 text-sm">
              Pour tes 2 premiers parrainages.
            </p>
            <ul className="space-y-2 text-sm text-slate-200/90">
              <li className="flex items-start gap-2">
                <span className="text-emerald-400">✓</span> Badge Glow Starter
                officiel
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-400">✓</span> Mise en avant sur le
                classement
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-400">✓</span> -20% sur ta 1ère
                réservation
              </li>
            </ul>
          </div>

          <div className="glassy rounded-2xl p-6 border-2 border-sky-500/30">
            <h3 className="text-xl font-bold mb-2 text-sky-300">
              Glow Circle Insiders — 50 pts
            </h3>
            <p className="text-slate-200/90 mb-4 text-sm">
              Pour les gens qui rassemblent leur équipe.
            </p>
            <ul className="space-y-2 text-sm text-slate-200/90">
              <li className="flex items-start gap-2">
                <span className="text-sky-400">✓</span> Accès VIP à la bêta
                Afroé
              </li>
              <li className="flex items-start gap-2">
                <span className="text-sky-400">✓</span> Beauty e-book 1
              </li>
              <li className="flex items-start gap-2">
                <span className="text-sky-400">✓</span> -20% sur ta 1ère
                réservation
              </li>
            </ul>
          </div>

          <div className="glassy rounded-2xl p-6 border-2 border-violet-500/30">
            <h3 className="text-xl font-bold mb-2 text-violet-300">
              Glow Icons — 100 pts
            </h3>
            <p className="text-slate-200/90 mb-4 text-sm">
              Pour les glow-getters sérieux.
            </p>
            <ul className="space-y-2 text-sm text-slate-200/90">
              <li className="flex items-start gap-2">
                <span className="text-violet-400">✓</span> Glow Kit édition
                limitée
              </li>
              <li className="flex items-start gap-2">
                <span className="text-violet-400">✓</span> Beauty e-book 2
              </li>
              <li className="flex items-start gap-2">
                <span className="text-violet-400">✓</span> -20% sur ta 1ère
                réservation
              </li>
            </ul>
          </div>
        </div>

        {/* Tier secret */}
        <div className="glassy neon-gold rounded-2xl p-8 border-2 border-amber-500/40 text-center">
          <h3 className="text-2xl font-bold mb-3 text-amber-300">
            Tier Secret — 200 pts +
          </h3>
          <p className="text-base sm:text-lg text-slate-200/90 max-w-2xl mx-auto">
            Un tier exclusif se débloque à 200 points. Atteins 200 pts pour
            découvrir les récompenses ultra-premium réservées aux plus engagés.
            👀
          </p>
        </div>
      </section>

      {/* SECTION — Grand Prix */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="glassy neon-gold rounded-2xl p-8 md:p-10 border-2 border-amber-500/40">
          <h2 className="text-3xl sm:text-4xl font-bold mb-6 text-center">
            Grand Prix de lancement
          </h2>
          <ul className="text-base sm:text-lg text-slate-200/90 space-y-3 mb-6">
            <li className="flex items-start gap-3">
              <Trophy size={32} weight="thin" className="text-amber-400 flex-shrink-0 mt-1" />
              <div>
                <span className="font-bold text-amber-300">iPhone 17 Pro</span>{" "}
                — pour le <span className="font-semibold">rang #1</span> au
                lancement
              </div>
            </li>
            <li className="flex items-start gap-3">
              <Trophy size={32} weight="thin" className="text-amber-400 flex-shrink-0 mt-1" />
              <div>
                <span className="font-bold text-amber-300">2 000 €</span> —
                tirage au sort pour tout·e participant·e avec{" "}
                <span className="font-semibold">100 pts ou plus</span>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <Trophy size={32} weight="thin" className="text-fuchsia-400 flex-shrink-0 mt-1" />
              <div>
                <span className="font-bold text-fuchsia-300">100 € de crédit Afroé</span>{" "}
                — pour chacun·e du{" "}
                <span className="font-semibold">Top 10 du classement</span> au lancement
              </div>
            </li>
          </ul>
          <p className="text-xs sm:text-sm text-slate-400 border-t border-white/10 pt-4">
            Points validés au lancement. Influenceur·euse éligible ≥ 2 000
            followers. Un seul compte par personne. Fraude = exclusion
            définitive.
          </p>
          <p className="text-xs text-slate-500 pt-2">
            * Prix sous réserve des conditions du{" "}
            <a href="/reglement" target="_blank" rel="noopener noreferrer"
               className="underline hover:text-slate-400">
              règlement complet
            </a>
            .
          </p>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-800 py-8 mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-xs sm:text-sm text-slate-400 space-y-2">
          <p className="font-medium">
            🔒 Cryptage SSL 256-bit — Conforme RGPD — Zéro spam garanti.
          </p>
          <p>
            © 2025 Afroé. Toutes les données sont sécurisées et protégées. Fais
            briller ta beauté Afro.
          </p>
          <p className="mt-2">
            <a
              href="/reglement"
              className="underline hover:text-white transition-colors"
            >
              Règlement du concours
            </a>
          </p>
        </div>
      </footer>
    </main>
  );
}

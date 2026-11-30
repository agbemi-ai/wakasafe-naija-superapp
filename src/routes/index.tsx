import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Crown } from "lucide-react";
import { TABS } from "@/lib/tabs";
import { usePremium } from "@/lib/premium";
import { useProfile } from "@/hooks/useWakaSafe";
import { watTime, watDate } from "@/lib/storage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "WakaSafe AI — Family Safety & Health Tools" },
      {
        name: "description",
        content: "Open safety, family, health and NAFDAC product-check tools for Nigerian families.",
      },
      { property: "og:title", content: "WakaSafe AI — Home" },
      { property: "og:description", content: "Safety, family and health tools for Nigerian families." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HomePage,
});

const HOME_FEATURES = TABS.filter((tab) => tab.to !== "/");

function HomePage() {
  const { value: profile } = useProfile();
  const { isPremium, openPaywall } = usePremium();
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  const firstName = profile.name?.split(" ")[0] || "there";

  return (
    <div className="pb-6">
      <header className="hero-gradient px-5 pb-7 pt-7 text-primary-foreground">
        <p className="text-xs opacity-90">
          Home · {now ? `${watDate(now)} · ${watTime(now)} WAT` : "Loading time…"}
        </p>
        <h1 className="mt-1 text-2xl font-semibold">WakaSafe AI</h1>
        <p className="mt-1 text-sm opacity-90">Hi {firstName}, what do you need today?</p>
      </header>

      <section aria-label="WakaSafe features" className="grid grid-cols-2 gap-3 px-4 py-5">
        {HOME_FEATURES.map((tab) => {
          const locked = tab.premium && !isPremium;
          const Icon = tab.icon;
          const emergency = tab.to === "/sos";

          return (
            <Link
              key={tab.to}
              to={tab.to}
              onClick={(event) => {
                if (!locked) return;
                event.preventDefault();
                openPaywall(`Unlock ${tab.label}`);
              }}
              className={`flex min-h-32 flex-col justify-between gap-3 rounded-xl border p-3 text-left ${
                emergency
                  ? "border-destructive bg-destructive text-destructive-foreground"
                  : "border-border bg-card text-card-foreground"
              }`}
            >
              <span className="flex items-start justify-between gap-2">
                <Icon className={`h-5 w-5 ${emergency ? "text-destructive-foreground" : "text-primary"}`} />
                {locked ? <Crown className="h-4 w-4 shrink-0 text-premium" aria-label="Premium" /> : null}
              </span>
              <span>
                <span className="block text-sm font-semibold leading-tight">{tab.label}</span>
                <span className={`mt-1 block text-[11px] leading-snug ${emergency ? "opacity-90" : "text-muted-foreground"}`}>
                  {tab.blurb}
                </span>
              </span>
            </Link>
          );
        })}
      </section>
    </div>
  );
}

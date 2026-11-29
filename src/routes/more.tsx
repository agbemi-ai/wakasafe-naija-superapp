import { createFileRoute, Link } from "@tanstack/react-router";
import { Crown, ChevronRight, Settings } from "lucide-react";
import { Screen, Panel } from "@/components/ui-kit";
import { TABS } from "@/lib/tabs";
import { usePremium } from "@/lib/premium";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/more")({
  head: () => ({
    meta: [
      { title: "WakaSafe Features — Safety & Health Tools" },
      {
        name: "description",
        content: "Browse WakaSafe's nine safety, family and health tools for Nigerian families.",
      },
      { property: "og:title", content: "WakaSafe Features" },
      { property: "og:description", content: "Nine safety, family and health tools for Nigerian families." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MorePage,
});

function MorePage() {
  const { isPremium, openPaywall } = usePremium();

  return (
    <Screen title="All Features" subtitle="Nine tools for your safety, health & family">
      {!isPremium ? (
        <Button
          onClick={() => openPaywall("More menu")}
          className="hero-gradient h-auto w-full justify-start whitespace-normal rounded-2xl p-4 text-left text-primary-foreground"
        >
          <Crown className="h-6 w-6" />
          <span className="flex-1">
            <span className="block text-sm font-semibold">Go Premium — $3/month</span>
            <span className="block text-[11px] opacity-90">Unlock Baby Care, Family Locator & Mental Wellness</span>
          </span>
          <ChevronRight className="h-5 w-5" />
        </Button>
      ) : null}

      <Panel title="Everything in WakaSafe AI" className="p-0">
        <ul className="divide-y divide-border">
          {TABS.map((t) => (
            <li key={t.to}>
              <Link to={t.to} className="flex items-center gap-3 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                  <t.icon className="h-5 w-5 text-primary" />
                </span>
                <span className="flex-1">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    {t.label}
                    {t.premium && !isPremium ? <Crown className="h-3.5 w-3.5 text-primary" /> : null}
                  </span>
                  <span className="block text-[11px] text-muted-foreground">{t.blurb}</span>
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      </Panel>
      <Link to="/settings" className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
        <Settings className="h-5 w-5 text-muted-foreground" />
        <span className="flex-1 text-sm font-medium">Settings</span>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </Link>
    </Screen>
  );
}

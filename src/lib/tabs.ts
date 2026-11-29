import {
  Home,
  Siren,
  MapPinned,
  Hospital,
  BookHeart,
  Baby,
  Brain,
  ShieldCheck,
  User,
  type LucideIcon,
} from "lucide-react";

export type TabDef = {
  to: string;
  label: string;
  short: string;
  icon: LucideIcon;
  premium: boolean;
  blurb: string;
};

export const TABS: TabDef[] = [
  { to: "/", label: "Home", short: "Home", icon: Home, premium: false, blurb: "Your family safety dashboard" },
  { to: "/sos", label: "SOS Emergency", short: "SOS", icon: Siren, premium: false, blurb: "Call 112 / 199 or start a fake call" },
  { to: "/family", label: "Family Locator", short: "Family", icon: MapPinned, premium: true, blurb: "Live location & I'm Safe check-in" },
  { to: "/hospitals", label: "Hospital Finder", short: "Hospitals", icon: Hospital, premium: false, blurb: "Hospitals, clinics & pharmacies" },
  { to: "/first-aid", label: "First Aid Guide", short: "First Aid", icon: BookHeart, premium: false, blurb: "Offline step-by-step guides" },
  { to: "/baby", label: "Baby Care", short: "Baby", icon: Baby, premium: true, blurb: "Growth, vaccines, milestones, feeds" },
  { to: "/wellness", label: "Mental Wellness", short: "Wellness", icon: Brain, premium: true, blurb: "Mood, breathing & helplines" },
  { to: "/profile", label: "My Profile / Medical ID", short: "Profile", icon: User, premium: false, blurb: "Blood group, allergies & contacts" },
  { to: "/nafdac-verify", label: "NAFDAC Verify", short: "NAFDAC", icon: ShieldCheck, premium: false, blurb: "Check a product name and NAFDAC number" },
];

export const TAB_BY_PATH: Record<string, TabDef> = Object.fromEntries(
  TABS.map((t) => [t.to, t]),
);

export const BOTTOM_NAV = ["/", "/family", "/sos", "/hospitals", "/profile"];

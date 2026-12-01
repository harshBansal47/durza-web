import Link from "next/link";
import type { ReactNode } from "react";
import { BadgeCheck, ShieldCheck, TimerOff } from "lucide-react";
import SponsoredCard from "@/components/SponsoredCard";
import type { Ad } from "@/lib/types";
import Logo from "@/components/Logo";
import SocialFollowLinks from "@/components/SocialFollowLinks";
import { socialFollowLinks } from "@/lib/social-config";
import AppDownloadLink from "@/components/AppDownloadLink";
import TelegramChannelLink from "@/components/TelegramChannelLink";
import WhatsAppChannelLink from "@/components/WhatsAppChannelLink";
import InstagramChannelLink from "@/components/InstagramChannelLink";
import FacebookChannelLink from "@/components/FacebookChannelLink";

function columns(hasComparisons: boolean) {
  const dealsLinks = [
    { href: "/coupons", label: "Coupons" },
    { href: "/deals", label: "Today's deals" },
    { href: "/stores", label: "Stores" },
    { href: "/categories", label: "Categories" },
    { href: "/bank-offers", label: "Bank & card offers" },
    { href: "/guides", label: "Buying guides" },
    ...(hasComparisons ? [{ href: "/compare", label: "Comparisons" }] : []),
    { href: "/reviews", label: "Reviews" },
    { href: "/collections", label: "Collections" },
    { href: "/black-friday", label: "Black Friday 2026" },
  ];
  return [
    { title: "Deals", links: dealsLinks },
    {
      title: "Top categories",
      links: [
        { href: "/categories/fashion", label: "Fashion" },
        { href: "/categories/electronics", label: "Electronics" },
        { href: "/categories/beauty", label: "Beauty & Grooming" },
        { href: "/categories/supplements", label: "Supplements & Fitness" },
        { href: "/categories/home-kitchen", label: "Home & Kitchen" },
        { href: "/categories/travel", label: "Travel" },
      ],
    },
    {
      title: "Company",
      links: [
        { href: "/about", label: "About" },
        { href: "/contact", label: "Contact" },
      ],
    },
    {
      title: "Account",
      links: [
        { href: "/account", label: "My account" },
        { href: "/account/saved", label: "Saved deals" },
        { href: "/account/unsubscribe", label: "Turn off emails" },
      ],
    },
    {
      title: "Trust",
      links: [
        { href: "/trust", label: "Trust & Verification" },
        { href: "/affiliate-disclosure", label: "Affiliate Disclosure" },
        { href: "/privacy", label: "Privacy" },
        { href: "/terms", label: "Terms" },
      ],
    },
  ];
}

const PRINCIPLES = [
  { icon: BadgeCheck, label: "Offer type on every card" },
  { icon: TimerOff, label: "No fake countdown timers" },
  { icon: ShieldCheck, label: "Disclosure: It's a affiliate site" },
];

export default function Footer({
  ad,
  adSlot,
  hasComparisons = false,
}: {
  ad?: Ad | null;
  /** Pre-rendered ad block; takes precedence over `ad` (see the layout). */
  adSlot?: ReactNode;
  hasComparisons?: boolean;
}) {
  const cols = columns(hasComparisons);
  const byTitle = (t: string) => cols.find((c) => c.title === t);
  // Four balanced columns: Deals, Popular categories, Company + Account (stacked), Trust.
  const stacked = [byTitle("Company"), byTitle("Account")].filter(Boolean) as typeof cols;
  const plain = [byTitle("Deals"), byTitle("Top categories")].filter(Boolean) as typeof cols;
  const trust = byTitle("Trust");

  const LinkList = ({ title, links }: { title: string; links: { href: string; label: string }[] }) => (
    <div>
      <p className="eyebrow">{title}</p>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map((l) => (
          <li key={l.label}>
            <Link href={l.href} className="text-ink-soft transition-colors hover:text-accent">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <footer className="no-print mt-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SocialFollowLinks links={socialFollowLinks()} placement="footer" />
      </div>
      {adSlot ??
        (ad ? (
          <div className="mx-auto mb-8 max-w-6xl px-4 sm:px-6">
            <SponsoredCard ad={ad} src="ad-footer" aspect="aspect-[4/1] sm:aspect-[6/1]" />
          </div>
        ) : null)}

      <div className="border-t border-ledger-line bg-paper-alt/60">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          {/* Trust band: the promises the rest of the site already makes, restated where it ends. */}
          <div className="surface-tint -translate-y-1/2 px-5 py-4 sm:px-7">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <ul className="flex flex-wrap gap-x-7 gap-y-2.5">
                {PRINCIPLES.map(({ icon: Icon, label }) => (
                  <li key={label} className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <Icon aria-hidden="true" className="h-[18px] w-[18px] text-verified-ink" strokeWidth={2.3} />
                    {label}
                  </li>
                ))}
              </ul>
              <Link href="/trust" className="btn btn-outline btn-sm shrink-0">
                How Durza verifies offers
              </Link>
            </div>
          </div>

          <div className="grid gap-10 pb-12 lg:grid-cols-[1.25fr_2.75fr] lg:gap-14">
            <div>
              <Link href="/" aria-label="Durza: Coupon & Deals — home" className="inline-flex">
                <Logo size={36} tagline />
              </Link>
              <p className="mt-4 max-w-xs text-sm leading-6 text-ink-soft">
                Save money before you buy. Community-verified offers, with the commission we may earn always disclosed.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-0.5 [&_a]:min-h-9 [&_a]:text-[13px]">
                <TelegramChannelLink />
                <WhatsAppChannelLink />
                <InstagramChannelLink />
                <FacebookChannelLink />
              </div>
              <div className="mt-6 empty:hidden">
                <AppDownloadLink />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-4">
              {plain.map((c) => (
                <LinkList key={c.title} title={c.title} links={c.links} />
              ))}
              <div className="space-y-8">
                {stacked.map((c) => (
                  <LinkList key={c.title} title={c.title} links={c.links} />
                ))}
              </div>
              {trust && <LinkList title={trust.title} links={trust.links} />}
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-ledger-line py-6 text-xs leading-relaxed text-ink-soft sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs">
              © {new Date().getFullYear()} <span className="font-semibold text-ink">Durza</span>. Discover genuine
              deals. Shop smarter. Save more. Affiliate links are clearly disclosed on the page.
            </p>
            <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-1">
              <Link href="/privacy" className="hover:text-accent">Privacy</Link>
              <Link href="/terms" className="hover:text-accent">Terms</Link>
              <Link href="/affiliate-disclosure" className="hover:text-accent">Affiliate disclosure</Link>
            </nav>
          </div>
        </div>
      </div>
    </footer>
  );
}

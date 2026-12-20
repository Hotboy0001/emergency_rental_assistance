import Link from "next/link";
import { ArrowRight, ArrowUpRight, Building2, CloudSun, House, LifeBuoy, MessageCircle, Scale, ShieldCheck, Wallet } from "lucide-react";

const topics = [
  { title: "Help paying rent", description: "Find rental assistance in your state.", href: "/find-assistance", icon: Wallet },
  { title: "Find emergency shelter", description: "Look for shelters and temporary housing.", href: "https://www.usa.gov/emergency-housing", icon: House },
  { title: "Find affordable housing", description: "Explore vouchers, public housing, and subsidized rentals.", href: "https://www.usa.gov/rental-housing-programs", icon: Building2 },
  { title: "Get eviction help", description: "Find resources if you are behind on rent or received a notice.", href: "https://www.usa.gov/eviction-and-foreclosure", icon: Scale },
  { title: "Speak to a housing counselor", description: "Find a HUD-approved housing counseling agency.", href: "/contact#housing-counseling", icon: MessageCircle },
  { title: "Report housing discrimination", description: "See how to file a fair housing complaint with HUD.", href: "https://www.hud.gov/fairhousing/fileacomplaint", icon: ShieldCheck },
  { title: "Find disaster assistance", description: "Check federal help for losses after a disaster.", href: "https://www.usa.gov/disaster-assistance", icon: CloudSun },
  { title: "Get help using HousingBridge", description: "Find answers about sign-in, accounts, and using the site.", href: "/contact#housingbridge-support", icon: LifeBuoy },
];

export function HousingHelpTopics() {
  return (
    <section className="container housing-help-topics" aria-labelledby="help-topics">
      <div className="housing-section-heading">
        <h2 id="help-topics">How can we help?</h2>
      </div>
      <ul className="housing-help-grid">
        {topics.map(({ title, description, href, icon: Icon }) => {
          const external = href.startsWith("https://");
          const content = <>
            <Icon className="housing-help-icon" size={23} strokeWidth={1.65} aria-hidden />
            <div><h3>{title}</h3><p>{description}</p></div>
            {external ? <ArrowUpRight className="housing-help-arrow" size={18} aria-hidden /> : <ArrowRight className="housing-help-arrow" size={18} aria-hidden />}
          </>;
          return (
            <li key={href}>
              {external
                ? <a className="housing-help-card" href={href}>{content}</a>
                : <Link className="housing-help-card" href={href}>{content}</Link>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Building2, CloudSun, House, LifeBuoy, MessageCircle, Scale, ShieldCheck, Wallet } from "lucide-react";
import { getSupportChatUrl } from "@/lib/support-chat";

const topics = [
  { title: "Help paying rent", description: "Find rental assistance in your state.", href: "/pilot/sign-up?topic=rent", icon: Wallet },
  { title: "Find emergency shelter", description: "Look for shelters and temporary housing.", href: "/pilot/sign-up?topic=shelter", icon: House },
  { title: "Find affordable housing", description: "Explore vouchers, public housing, and subsidized rentals.", href: "/pilot/sign-up?topic=affordable", icon: Building2 },
  { title: "Get eviction help", description: "Find resources if you are behind on rent or received a notice.", href: "https://www.usa.gov/eviction-and-foreclosure", icon: Scale },
  { title: "Speak to a housing counselor", description: "Contact customer care for help finding a housing counselor.", href: "/contact#housingbridge-support", icon: MessageCircle },
  { title: "Report housing discrimination", description: "See how to file a fair housing complaint with HUD.", href: "https://www.hud.gov/fairhousing/fileacomplaint", icon: ShieldCheck },
  { title: "Find disaster assistance", description: "Contact customer care for help finding disaster resources.", href: "/contact#housingbridge-support", icon: CloudSun },
  { title: "Get help using HousingBridge", description: "Contact customer care about sign-in, accounts, and using the site.", href: "/contact#housingbridge-support", icon: LifeBuoy },
];

export function HousingHelpTopics() {
  const chatUrl = getSupportChatUrl();
  return (
    <section className="container housing-help-topics" aria-labelledby="help-topics">
      <div className="housing-section-heading">
        <h2 id="help-topics">How can we help?</h2>
      </div>
      <ul className="housing-help-grid">
        {topics.map(({ title, description, href, icon: Icon }) => {
          const destination = href === "/contact#housingbridge-support" && chatUrl ? chatUrl : href;
          const external = destination.startsWith("https://");
          const content = <>
            <Icon className="housing-help-icon" size={23} strokeWidth={1.65} aria-hidden />
            <div><h3>{title}</h3><p>{description}</p></div>
            {external ? <ArrowUpRight className="housing-help-arrow" size={18} aria-hidden /> : <ArrowRight className="housing-help-arrow" size={18} aria-hidden />}
          </>;
          return (
            <li key={title}>
              {external
                ? <a className="housing-help-card" href={destination}>{content}</a>
                : <Link className="housing-help-card" href={destination}>{content}</Link>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

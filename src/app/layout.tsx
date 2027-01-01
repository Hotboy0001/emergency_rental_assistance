import type { Metadata } from "next";
import "@fontsource/public-sans/400.css";
import "@fontsource/public-sans/600.css";
import "@fontsource/public-sans/700.css";
import "@fontsource/dm-serif-text/latin-400.css";
import "./site.css";
import "./shell-glass.css";
import Link from "next/link";
import { PublicHeader } from "@/components/public-page";
import { Brand } from "@/components/ui";
import { getPilotSettings } from "@/features/pilot/config";
import { isPilotAuthenticated } from "@/features/pilot/server";
import { CustomerSupport } from "@/components/customer-support";
import { getTawkSettings, supportPhone, supportPhoneHref } from "@/lib/support-chat";

export const metadata: Metadata = {title:{default:"HousingBridge — Find help with rent",template:"%s | HousingBridge"},description:"Find rental assistance and housing resources from providers in your state."};
export default async function RootLayout({children}: Readonly<{children: React.ReactNode}>) {
  const pilotEnabled = Boolean(getPilotSettings());
  const pilotAuthenticated = pilotEnabled && await isPilotAuthenticated();
  return <html lang="en-US"><body>
    <a className="skip" href="#main">Skip to main content</a>
    <PublicHeader pilotEnabled={pilotEnabled} pilotAuthenticated={pilotAuthenticated} />
    <main id="main" tabIndex={-1}>{children}</main>
    <footer><div className="container footer-inner"><div><Brand/><p>An independent housing resource directory.</p><p>General support · <a href={supportPhoneHref}>{supportPhone}</a></p></div><nav aria-label="Footer">{[["About","about"],["FAQs","faq"],["Privacy","privacy"],["Terms","terms"],["Accessibility","accessibility"],["Product demo","demo-portals"]].map(([label,path]) => <Link href={"/"+path} key={path}>{label}</Link>)}</nav></div></footer>
    <CustomerSupport settings={getTawkSettings()} />
  </body></html>;
}

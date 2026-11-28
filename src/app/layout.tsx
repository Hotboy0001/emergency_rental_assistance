import type { Metadata } from "next";
import "@fontsource/public-sans/400.css";
import "@fontsource/public-sans/600.css";
import "@fontsource/public-sans/700.css";
import "./site.css";
import Link from "next/link";
import { Brand } from "@/components/ui";
import { Support } from "@/components/support";

export const metadata: Metadata = {title:{default:"HousingBridge",template:"%s | HousingBridge"},description:"Connecting households to housing assistance."};
export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) {
  return <html lang="en-US"><body>
    <a className="skip" href="#main">Skip to main content</a>
    <div className="notice">Independent prototype · Sample data only</div>
    <header className="top"><div className="container header-inner"><Brand/><nav aria-label="Main navigation"><Link href="/find-assistance">Find assistance</Link><Link href="/how-it-works">How it works</Link><Link href="/contact">Get support</Link><Link className="button compact" href="/sign-in">Sign in</Link></nav></div></header>
    <main id="main" tabIndex={-1}>{children}</main>
    <footer><div className="container footer-inner"><div><Brand/><p>Connecting households to housing assistance.</p></div><nav aria-label="Footer">{[["About","about"],["FAQs","faq"],["Privacy","privacy"],["Terms","terms"],["Accessibility","accessibility"],["Demo portals","demo-portals"]].map(([label,path]) => <Link href={"/"+path} key={path}>{label}</Link>)}</nav></div></footer>
    <Support/>
  </body></html>;
}
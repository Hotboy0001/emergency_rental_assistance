import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthDemo } from "@/components/demo";
import { Action, Empty } from "@/components/ui";
import { authPages, hasKey, publicPages, roles } from "@/lib/catalog";

export function publicStaticParams() {
  return [...Object.keys(publicPages), ...Object.keys(authPages), "demo-portals"].map(role => ({role}));
}

const nextAuth: Record<string, [string,string]> = {
  "verify-email":["Confirm sample email","/verify-phone"],
  "verify-phone":["Confirm sample phone","/applicant"],
  "forgot-password":["Try sample recovery","/recovery"],
  recovery:["Continue to sample reset","/reset-password"],
  "reset-password":["Return to sign in","/sign-in"],
  sessions:["Return to applicant demo","/applicant"],
};

export function PublicPage({page}: {page:string}) {
  if (page === "demo-portals") return <div className="container narrow page"><h1>Demo portals</h1><p>Browse sample workspaces by role.</p><ul className="card rows">{Object.entries(roles).map(([key, role]) => <li key={key}><Link href={"/"+key}>{role.title}</Link></li>)}</ul></div>;
  if (hasKey(authPages, page)) {
    const next = nextAuth[page];
    return <div className="container narrow page"><p className="eyebrow">Sandbox account</p><h1>{authPages[page]}</h1>{next ? <div className="card stack"><p>This flow uses a prefilled sample account. No message will be sent.</p><Action href={next[1]}>{next[0]}</Action></div> : <AuthDemo register={page === "register"}/>}</div>;
  }
  if (!hasKey(publicPages,page)) notFound();
  const [title,description] = publicPages[page];
  return <div className="container narrow page"><h1>{title}</h1><p className="lede">{description}</p>
    {page === "find-assistance" && <Empty title="No live programs listed"><Link href="/program-details">See what a program listing would include</Link> or <Link href="/eligibility">review the preparation checklist</Link>.</Empty>}
    {page === "eligibility" && <div className="card"><h2>What to have ready</h2><ul><li>City or county where you rent</li><li>Household size and income information</li><li>Lease and outstanding rent information</li></ul><Link href="/find-assistance">Return to the directory</Link></div>}
    {page === "faq" && <div className="card"><details><summary>Is HousingBridge accepting applications?</summary><p>Applications and payments shown here are simulated.</p></details><details><summary>How can I get help with verification?</summary><p>Try the assisted verification topic in the support widget.</p></details></div>}
    {page === "how-it-works" && <ol className="card flow"><li><Link href="/find-assistance">Find a program</Link></li><li><Link href="/eligibility">Prepare your information</Link></li><li><Link href="/applicant/my-applications">Track a sample application</Link></li></ol>}
    {page === "contact" && <div className="card"><h2>Assisted verification</h2><p>Use the support widget to try requesting help when automated verification is unavailable.</p></div>}
  </div>;
}
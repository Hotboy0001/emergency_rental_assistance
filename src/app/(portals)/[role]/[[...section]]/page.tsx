import Link from "next/link";
import { PublicPage, publicStaticParams } from "@/components/public-page";
import { notFound } from "next/navigation";
import { Bell } from "lucide-react";
import { DraftWorkspace } from "@/features/drafts/workspace";
import { Profile } from "@/components/demo";
import { Action, Empty } from "@/components/ui";
import { applicationStatuses, applicationSteps, hasKey, roles, slug } from "@/lib/catalog";

const examples = {
  landlord: ["Tenant assistance requests","One sample request is awaiting a rent confirmation.","tenant-assistance-requests"],
  support: ["Assigned cases","One sample inquiry about assisted verification.","assigned-cases"],
  agency: ["Application review","One synthetic rental assistance case is under review.","applications"],
  platform: ["Agency management","Two fictional tenant records illustrate the multi-agency model.","agency-management"],
} as const;

export function generateStaticParams() {
  return [...publicStaticParams().map(item => ({...item, section: []})), ...Object.entries(roles).flatMap(([role, item]) => item.sections.map((section,index) => ({role,section:index ? [slug(section)] : []})))];
}

function ApplicationStatus({details=false}: {details?:boolean}) {
  return <section className="card stack"><div className="split"><h2>Sample application</h2><span className="badge">{applicationStatuses[4]}</span></div><p>HB-DEMO-001 · Avery Morgan</p>
    {details ? <ol className="timeline">{[1,2,4].map(index => <li key={index}>{applicationStatuses[index]}</li>)}</ol> : <Link href="/applicant/application-details">View application timeline</Link>}
  </section>;
}

export default async function PortalPage({params, searchParams}: {
  params: Promise<{role:string;section?:string[]}>;
  searchParams: Promise<Record<string,string|string[]|undefined>>;
}) {
  const {role, section=[]} = await params;
  if (section.length > 1) notFound();
  if (!hasKey(roles,role)) {
    if (section.length) notFound();
    return <PublicPage page={role}/>;
  }
  const portal = roles[role];
  const active = section[0] ?? "overview";
  const label = portal.sections.find(name => slug(name) === active);
  if (!label) notFound();
  const base = "/" + role;
  const overview = active === "overview";
  let content: React.ReactNode = <Empty><span>This section is available for navigation. Operational records will appear after the corresponding integration is built.</span></Empty>;
  if (role === "applicant") {
    if (overview) content = <div className="portal-grid"><Profile/><div className="stack"><ApplicationStatus/><section className="card"><h2>Outstanding actions</h2><p>Identity verification is incomplete in this sample profile.</p><Link href="/applicant/identity-verification">Review identity verification</Link></section><section className="card"><h2>Recent notifications</h2><p>Your sample application moved to review.</p><Link href="/applicant/notifications">See notifications</Link><p><Link href="/find-assistance">Browse assistance information</Link></p></section></div></div>;
    if (active === "my-profile") content = <Profile/>;
    if (active === "identity-verification") content = <Profile interactive/>;
    if (active === "application-details") content = <ApplicationStatus details/>;
    if (active === "my-applications") content = <div className="stack"><ApplicationStatus/><Action href="/applicant/new-application" secondary>Open sample draft workspace</Action></div>;
    if (active === "new-application") {
      const {lang, result} = await searchParams;
      content = <div className="stack">
        <DraftWorkspace lang={lang} result={result}/>
        <section className="card"><h2>Sample application steps</h2><ol className="flow">{applicationSteps.map(step => <li key={step}>{step}</li>)}</ol></section>
      </div>;
    }
    if (active === "notifications") content = <section className="card"><h2>Sample notification</h2><p>Your sample application moved to review.</p><Link href="/applicant/application-details">View the timeline</Link></section>;
    if (active === "help-and-support") content = <Action href="/contact">Open support resources</Action>;
    if (active === "payment-status") content = <Empty title="No sample payment scheduled">The sample application is under review.</Empty>;
  } else {
    const [title,description,target] = examples[role];
    if (overview || active === target) content = <section className="card"><h2>{title}</h2><p>{description}</p>{overview && <Action href={base+"/"+target}>Open sample section</Action>}</section>;
    if (role === "support" && (active === "active-conversations" || active === "conversation-history")) content = <section className="card"><h2>Sample conversation</h2><p><strong>Applicant:</strong> I need help with verification.</p><p><strong>Agent:</strong> We can review assisted verification options with you.</p></section>;
  }
  return <div className="container portal">
    <aside className="sidebar"><p className="eyebrow">{portal.title} portal</p><nav aria-label={portal.title+" navigation"}>{portal.sections.map((name,index) => <Link key={name} aria-current={name === label ? "page" : undefined} href={index ? base+"/"+slug(name) : base}>{name}</Link>)}</nav><Link href="/demo-portals">Switch demo portal</Link></aside>
    <div className="portal-body"><div className="split portal-header"><span className="badge">Sample workspace</span><div className="account">
      {role === "applicant" && <Link href="/applicant/notifications" aria-label="Notifications, one sample update"><Bell size={19} aria-hidden/><span className="dot"/></Link>}
      <details><summary>{role === "applicant" ? "Avery Morgan" : "Demo account"}</summary><Link href="/sessions">Session management</Link><Link href="/sign-in">Back to sign in</Link></details></div></div>
      <h1>{overview && role === "applicant" ? "Welcome, Avery" : label}</h1>{content}
    </div></div>;
}
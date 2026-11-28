import Link from "next/link";
import { ArrowRight, ClipboardList, FileCheck2, House, MapPin, MessageCircle } from "lucide-react";
import { Action } from "@/components/ui";

const steps = [
  {icon:MapPin, title:"Find local assistance", text:"Look for programs serving the area where you live.", url:"/find-assistance"},
  {icon:ClipboardList, title:"Prepare your information", text:"Review what you may need before starting an application.", url:"/eligibility"},
  {icon:FileCheck2, title:"Track your application", text:"See requests for information and follow your application status.", url:"/applicant/my-applications"},
];

export default function Home() {
  return <>
    <section className="hero"><div className="container hero-grid"><div>
      <p className="eyebrow">Emergency rental assistance</p>
      <h1>Find a path to rental assistance</h1>
      <p className="lede">Explore how to find rental assistance, prepare an application, and stay informed along the way.</p>
      <div className="actions"><Action href="/find-assistance">Find assistance</Action><Action href="/register" secondary>Create an account</Action></div>
      <p className="hero-note">Already have a sample account? <Link href="/sign-in">Sign in to the demo</Link></p>
    </div><aside className="hero-card"><span className="illustration"><House size={38} strokeWidth={1.5} aria-hidden /></span><h2>Start with your location</h2><p>Rental assistance is usually organized by jurisdiction. See how the directory would help you find programs serving your area.</p><Link href="/find-assistance">Explore the directory <ArrowRight size={16} aria-hidden /></Link></aside></div></section>
    <section className="container home-section"><h2>How it works</h2><div className="step-grid">{steps.map(({icon:Icon,title,text,url}) => <article className="card step" key={title}><Icon size={24} aria-hidden /><h3><Link href={url}>{title}</Link></h3><p>{text}</p></article>)}</div></section>
    <section className="container home-section resource-grid"><div className="card"><h2>Common questions</h2><details><summary>Do I need an account to browse?</summary><p>You can explore public pages without an account.</p></details><details><summary>Can I submit a real request?</summary><p>This prototype uses simulated accounts and applications.</p></details><Link href="/faq">View all questions</Link></div><div className="card"><MessageCircle size={24} aria-hidden/><h2>Need help getting started?</h2><p>Try the support widget or learn about assisted verification.</p><Action href="/contact" secondary>Get support</Action></div></section>
  </>;
}
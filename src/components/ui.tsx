import Link from "next/link";
import { House, ArrowRight } from "lucide-react";

export function Brand() {
  return <Link href="/" className="brand"><span className="brand-icon"><House size={23} aria-hidden /></span>Housing<span>Bridge</span></Link>;
}
export function Action({href, children, secondary=false}: {href:string;children:React.ReactNode;secondary?:boolean}) {
  return <Link className={secondary ? "button secondary" : "button"} href={href}>{children}<ArrowRight size={17} aria-hidden /></Link>;
}
export function Empty({title="Nothing to display yet", children}: {title?:string;children:React.ReactNode}) {
  return <div className="card empty"><h2>{title}</h2><p>{children}</p></div>;
}
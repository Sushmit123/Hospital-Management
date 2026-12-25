import { Link } from "react-router-dom";
import "./NotFoundPage.css";

export default function NotFoundPage() {
  return <section className="panel not-found-panel"><span className="page-eyebrow">PAGE NOT FOUND</span><h1>We couldn't find that page.</h1><p>The page may have moved or the address may be incorrect.</p><Link className="button button-primary" to="/">Return to overview</Link></section>;
}

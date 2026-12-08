
import { Link } from "react-router-dom";
import "../style/home/ctaBanner.css";

export default function CTABanner() {
  return (
    <section className="ww-cta">
      <div>
        <p className="ww-cta-label">✦ READY FOR THE NEXT RIDE?</p>

        <h2>YOUR NEXT WEEKEND HAS WHEELS.</h2>

        <p>Pick the ride. Plan the route. See you out there.</p>
      </div>

      <Link to="/login" className="ww-cta-button">
        Find your weekend ride ↗
      </Link>
    </section>
  );
}

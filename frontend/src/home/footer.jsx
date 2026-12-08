
import { Link } from "react-router-dom";
import "../style/home/footer.css";

export default function Footer() {
  return (
    <footer className="ww-footer">
      <div className="ww-footer-main">

        <div className="ww-footer-brand">
          <Link to="/home" className="ww-footer-logo">
            WEEKEND WHEELS
          </Link>

          <span>RENT. RIDE. EXPLORE.</span>

          <p>
            MOTORCYCLE RENTALS. MADE FOR YOUR NEXT
            WEEKEND ESCAPE.
          </p>

          <div className="ww-footer-social">
            <a href="https://www.instagram.com/" target="_blank" rel="noreferrer">IG</a>
            <a href="https://www.facebook.com/" target="_blank" rel="noreferrer">FB</a>
          </div>
        </div>

        <div className="ww-footer-column">
          <h4>GET STARTED</h4>
          <Link to="/home">All Motorcycles</Link>
          <Link to="/home">Scooters</Link>
          <Link to="/home">How it works</Link>
          <Link to="/home">About us</Link>
        </div>

        <div className="ww-footer-column">
          <h4>QUICK LINKS</h4>
          <Link to="/login">Login</Link>
          <Link to="/register">Create account</Link>
          <Link to="/home">Booking information</Link>
          <Link to="/home">Contact us</Link>
        </div>

        <div className="ww-footer-column">
          <h4>WE'RE HERE</h4>
          <Link to="/home">Nettoor, Kochi</Link>
          <a href="mailto:support@weekendwheels.com">Support</a>
          <Link to="/home">Cancellation policy</Link>
          <Link to="/home">Terms & conditions</Link>
        </div>

      </div>

      <div className="ww-footer-bottom">
        <p>© 2026 Weekend Wheels. All rights reserved.</p>
        <p>Designed for the love of the open road.</p>
      </div>
    </footer>
  );
}

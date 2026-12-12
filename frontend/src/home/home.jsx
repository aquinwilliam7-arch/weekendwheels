import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "./navbar";
import Hero from "./hero";
import Booking from "./booking";
import Fleet from "./fleet";
import Steps from "./steps";
import WhyUs from "./whyUs";
import Testimonials from "./testimonials";
import FAQ from "./faq";
import CTABanner from "./ctaBanner";
import Footer from "./footer";
import { useAuth } from "../context/authContext";
import { getAuthToken } from "../utils/auth";

export default function Home() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) return;

    // Maintain a single guarded history entry on /home so Back cannot exit to /login or prior URLs
    if (!window.history.state?.wwHomeGuard) {
      window.history.pushState(
        { ...(window.history.state || {}), wwHomeGuard: true },
        "",
        window.location.href
      );
    }

    const handlePopState = () => {
      if (!getAuthToken()) return;

      if (!window.history.state?.wwHomeGuard) {
        window.history.pushState(
          { ...(window.history.state || {}), wwHomeGuard: true },
          "",
          "/home"
        );
        if (window.location.pathname !== "/home") {
          navigate("/home", { replace: true });
        }
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [isAuthenticated, navigate]);

  return (
    <>
      <Navbar />
      <Hero />
      <Booking />
      <Fleet />
      <Steps />
      <WhyUs />
      <Testimonials />
      <FAQ />
      <CTABanner />
      <Footer />
    </>
  );
}

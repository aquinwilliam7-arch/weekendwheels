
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

export default function Home() {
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

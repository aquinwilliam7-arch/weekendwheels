
import "../style/home/whyUs.css";

const benefits = [
  {
    number: "01",
    title: "A ride-ready handover",
    description: "Every bike is checked and ready before your journey begins.",
  },
  {
    number: "02",
    title: "Clarity before you go",
    description: "Simple pricing and clear rental details. No surprises.",
  },
  {
    number: "03",
    title: "The essentials, included",
    description: "A straightforward rental experience with the support you need.",
  },
  {
    number: "04",
    title: "A little backup",
    description: "Friendly support when you need help during your ride.",
  },
];

export default function WhyUs() {
  return (
    <section className="ww-why">
      <div className="ww-why-image">
        <img
          src="https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1000&q=85"
          alt="Motorcycle ready for a weekend ride"
        />
      </div>

      <div className="ww-why-content">
        <p className="ww-why-label">✦ THE DETAILS THAT MAKE THE DIFFERENCE</p>

        <h2>
          LESS TO WORRY ABOUT.
          <br />
          MORE TO RIDE FOR.
        </h2>

        <p className="ww-why-intro">
          A good weekend starts with a little peace of mind.
          Here's how the rental experience works.
        </p>

        <div className="ww-why-grid">
          {benefits.map((benefit) => (
            <div className="ww-why-item" key={benefit.number}>
              <span>{benefit.number} ✦</span>
              <h3>{benefit.title}</h3>
              <p>{benefit.description}</p>
            </div>
          ))}
        </div>

        <p className="ww-why-footer">
          ✧ Ride more. Worry less. Make every weekend count.
        </p>
      </div>
    </section>
  );
}

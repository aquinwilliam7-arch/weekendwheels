
import "../style/home/steps.css";

const steps = [
  {
    number: "01",
    icon: "↗",
    title: "Pick your wheels",
    description:
      "Choose your bike, pick your dates and find a ride that fits your plans.",
  },
  {
    number: "02",
    icon: "▣",
    title: "Make it yours",
    description:
      "Review the rental details, share your license and book with confidence.",
  },
  {
    number: "03",
    icon: "➤",
    title: "Meet the open road",
    description:
      "Collect your ride, get a quick handover and head out. Return it after your trip.",
  },
];

export default function Steps() {
  return (
    <section className="ww-steps">
      <p className="ww-steps-label">✦ LESS ADMIN. MORE ADVENTURE.</p>

      <h2>THREE STEPS TO OUT OF OFFICE.</h2>

      <div className="ww-steps-grid">
        {steps.map((step) => (
          <div className="ww-step-card" key={step.number}>
            <div className="ww-step-top">
              <span className="ww-step-number">{step.number}</span>
              <span className="ww-step-icon">{step.icon}</span>
            </div>

            <h3>{step.title}</h3>
            <p>{step.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

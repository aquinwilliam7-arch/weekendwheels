
import { useState } from "react";
import "../style/home/faq.css";

const questions = [
  {
    question: "What do I need to rent a motorcycle or scooter?",
    answer:
      "You need a valid driving licence, identification and the required booking details.",
  },
  {
    question: "What documents are required for booking?",
    answer:
      "Please provide your valid driving licence and identification documents during verification.",
  },
  {
    question: "Is there a security deposit or refundable hold?",
    answer:
      "Any applicable security deposit will be shown clearly before you confirm your booking.",
  },
  {
    question: "Can I take the bike out of the city?",
    answer:
      "Travel restrictions depend on the rental terms. Please confirm your route before booking.",
  },
  {
    question: "What happens if my plans change?",
    answer:
      "Please contact our support team to check the cancellation or rescheduling options.",
  },
  {
    question: "How do pickup and return work?",
    answer:
      "Collect your bike at the selected pickup location and return it at the agreed time.",
  },
];

export default function FAQ() {
  const [activeIndex, setActiveIndex] = useState(null);

  return (
    <section className="ww-faq">
      <div className="ww-faq-intro">
        <p className="ww-faq-label">✦ EVERYTHING YOU NEED TO KNOW</p>
        <h2>
          GOOD QUESTIONS.
          <br />
          STRAIGHT ANSWERS.
        </h2>
        <p>
          A few quick details before your next adventure.
          No hidden surprises, just clear answers.
        </p>
        <span>Still curious? Get in touch ↗</span>
      </div>

      <div className="ww-faq-list">
        {questions.map((item, index) => (
          <div className="ww-faq-item" key={index}>
            <button
              className="ww-faq-question"
              onClick={() =>
                setActiveIndex(activeIndex === index ? null : index)
              }
            >
              <span>{item.question}</span>
              <span className="ww-faq-icon">
                {activeIndex === index ? "−" : "+"}
              </span>
            </button>

            {activeIndex === index && (
              <p className="ww-faq-answer">{item.answer}</p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

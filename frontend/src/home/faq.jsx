
import { useState } from "react";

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
    <section className="w-full px-[7%] py-[60px] max-[700px]:px-[6%] max-[700px]:py-10 bg-white grid grid-cols-[38%_62%] max-[700px]:grid-cols-1 gap-[45px] max-[700px]:gap-[30px]">
      <div>
        <p className="text-[#ff571b] text-[9px] font-extrabold tracking-[1.5px] mb-[17px]">
          ✦ EVERYTHING YOU NEED TO KNOW
        </p>
        <h2 className="text-[27px] max-[700px]:text-[23px] leading-[1.2] font-black mb-[18px]">
          GOOD QUESTIONS.
          <br />
          STRAIGHT ANSWERS.
        </h2>
        <p className="text-[11px] text-[#777777] leading-[1.8] max-w-[300px] mb-5">
          A few quick details before your next adventure.
          No hidden surprises, just clear answers.
        </p>
        <span className="text-[#ff571b] text-[10px] font-bold">
          Still curious? Get in touch ↗
        </span>
      </div>

      <div>
        {questions.map((item, index) => (
          <div className="border-b border-[#eeeeee]" key={index}>
            <button
              className="w-full py-4 bg-transparent border-none flex justify-between items-center text-left text-[11px] font-semibold cursor-pointer text-[#222222]"
              onClick={() =>
                setActiveIndex(activeIndex === index ? null : index)
              }
            >
              <span>{item.question}</span>
              <span className="text-[17px] font-normal ml-[15px]">
                {activeIndex === index ? "−" : "+"}
              </span>
            </button>

            {activeIndex === index && (
              <p className="text-[11px] text-[#777777] leading-[1.8] pb-[15px] pr-[25px]">
                {item.answer}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

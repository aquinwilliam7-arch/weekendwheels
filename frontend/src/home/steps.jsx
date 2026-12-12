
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
    <section className="w-full px-[7%] pt-[55px] pb-[65px] bg-[#f2f2ef]">
      <p className="text-[#ff571b] text-[9px] font-extrabold tracking-[1.5px] mb-3">
        ✦ LESS ADMIN. MORE ADVENTURE.
      </p>

      <h2 className="text-[27px] max-[700px]:text-[22px] font-black text-[#111111] mb-[35px]">
        THREE STEPS TO OUT OF OFFICE.
      </h2>

      <div className="grid grid-cols-3 max-[700px]:grid-cols-1 gap-[35px] max-[700px]:gap-[25px]">
        {steps.map((step) => (
          <div className="border-t border-[#d9d9d5] pt-[18px]" key={step.number}>
            <div className="flex justify-between items-center mb-5">
              <span className="text-[#ff571b] text-[27px] font-black">{step.number}</span>
              <span className="text-[19px] text-[#333333]">{step.icon}</span>
            </div>

            <h3 className="text-sm font-extrabold mb-2.5">{step.title}</h3>
            <p className="text-[11px] leading-[1.8] text-[#777777] max-w-[300px]">
              {step.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

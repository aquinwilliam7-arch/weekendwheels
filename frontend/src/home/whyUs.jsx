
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
    <section className="w-full grid grid-cols-[44%_56%] max-[700px]:grid-cols-1 min-h-[390px]">
      <div className="overflow-hidden max-[700px]:h-[280px]">
        <img
          src="https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1000&q=85"
          alt="Motorcycle ready for a weekend ride"
          className="w-full h-full object-cover block"
        />
      </div>

      <div className="bg-[#101010] text-white px-[7%] py-[45px] max-[700px]:px-[25px] max-[700px]:py-[35px]">
        <p className="text-[9px] text-[#ff571b] font-extrabold tracking-[1.5px] mb-[17px]">
          ✦ THE DETAILS THAT MAKE THE DIFFERENCE
        </p>

        <h2 className="text-[27px] leading-[1.2] font-black mb-[15px]">
          LESS TO WORRY ABOUT.
          <br />
          MORE TO RIDE FOR.
        </h2>

        <p className="text-[#aaaaaa] text-[11px] leading-[1.8] mb-[25px]">
          A good weekend starts with a little peace of mind.
          Here's how the rental experience works.
        </p>

        <div className="grid grid-cols-2 gap-x-[30px] gap-y-[22px]">
          {benefits.map((benefit) => (
            <div key={benefit.number}>
              <span className="text-[#ff571b] text-[10px]">{benefit.number} ✦</span>
              <h3 className="text-xs font-bold my-2">{benefit.title}</h3>
              <p className="text-[10px] text-[#999999] leading-[1.7]">{benefit.description}</p>
            </div>
          ))}
        </div>

        <p className="mt-[25px] text-[#888888] text-[9px]">
          ✧ Ride more. Worry less. Make every weekend count.
        </p>
      </div>
    </section>
  );
}

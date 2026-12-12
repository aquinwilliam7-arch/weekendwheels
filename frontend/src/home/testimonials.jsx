
const reviews = [
  {
    initial: "A",
    name: "Arun",
    location: "Kochi",
    review:
      "The best part of the weekend? Taking the long way back. A slow ride, a roadside chai and absolutely no notifications.",
    bike: "Royal Enfield Classic 350",
  },
  {
    initial: "M",
    name: "Meera",
    location: "Ernakulam",
    review:
      "We didn't need a big itinerary. Just two helmets, a beach road and the freedom to stop whenever something looked good.",
    bike: "Royal Enfield Himalayan",
  },
];

export default function Testimonials() {
  return (
    <section className="w-full px-[7%] py-[50px] bg-[#f7f7f5]">
      <div className="flex max-[700px]:flex-col justify-between items-center max-[700px]:items-start max-[700px]:gap-3 mb-[25px]">
        <div>
          <p className="text-[#ff571b] text-[9px] font-extrabold tracking-[1.5px] mb-3">
            ✦ REAL RIDES. REAL STORIES.
          </p>
          <h2 className="text-[25px] max-[700px]:text-xl font-black text-[#111111]">
            LESS SCROLLING. MORE STORIES.
          </h2>
        </div>

        <span className="text-[10px] text-[#888888]">
          Good weekends are made to be shared.
        </span>
      </div>

      <div className="grid grid-cols-2 max-[700px]:grid-cols-1 gap-5">
        {reviews.map((review) => (
          <div className="bg-white p-[22px] border border-[#eeeeee]" key={review.initial}>
            <div className="text-[#ff571b] text-[13px] tracking-[2px] mb-[15px]">
              ★★★★★
            </div>

            <p className="text-xs leading-[1.8] text-[#333333] min-h-[55px]">
              "{review.review}"
            </p>

            <div className="flex items-center gap-3 mt-5 border-t border-[#eeeeee] pt-[15px]">
              <div className="w-[30px] h-[30px] rounded-full bg-[#eeeeea] flex justify-center items-center text-xs font-extrabold">
                {review.initial}
              </div>

              <div>
                <h3 className="text-[10px] font-bold mb-[5px]">
                  {review.name} · {review.location}
                </h3>
                <span className="text-[9px] text-[#888888]">{review.bike}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

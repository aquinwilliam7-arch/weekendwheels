
import { Link } from "react-router-dom";

export default function CTABanner() {
  return (
    <section className="w-full px-[7%] py-[35px] max-[700px]:px-[6%] max-[700px]:py-[30px] bg-[#ff571b] flex max-[700px]:flex-col justify-between items-center max-[700px]:items-start gap-5">
      <div>
        <p className="text-[9px] font-extrabold tracking-[1.5px] text-[#222222] mb-2.5">
          ✦ READY FOR THE NEXT RIDE?
        </p>

        <h2 className="text-[27px] max-[700px]:text-[22px] font-black text-[#111111] mb-2">
          YOUR NEXT WEEKEND HAS WHEELS.
        </h2>

        <p className="text-[11px] text-[#333333]">
          Pick the ride. Plan the route. See you out there.
        </p>
      </div>

      <Link
        to="/login"
        className="bg-[#111111] text-white px-5 py-[13px] no-underline text-[10px] font-bold whitespace-nowrap hover:bg-white hover:text-[#111111]"
      >
        Find your weekend ride ↗
      </Link>
    </section>
  );
}

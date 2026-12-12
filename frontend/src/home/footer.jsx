
import { Link } from "react-router-dom";

export default function Footer() {
  const columnClass = "flex flex-col gap-[13px]";
  const headingClass = "text-[9px] tracking-[1px] mb-[5px] font-bold";
  const linkClass = "text-[#999999] text-[10px] no-underline hover:text-[#ff571b]";

  return (
    <footer className="w-full bg-[#111111] text-white px-[5%] pt-10 pb-5">
      <div className="grid grid-cols-[2fr_1fr_1fr_1fr] max-[750px]:grid-cols-2 max-[450px]:grid-cols-1 gap-10 max-[750px]:gap-[30px] pb-[35px]">

        <div className="flex flex-col items-start">
          <Link to="/home" className="text-white text-[19px] font-black tracking-[1px] no-underline">
            WEEKEND WHEELS
          </Link>

          <span className="text-[8px] tracking-[1.5px] mt-[3px]">RENT. RIDE. EXPLORE.</span>

          <p className="text-[#999999] text-[10px] leading-[1.8] mt-5 max-w-[230px]">
            MOTORCYCLE RENTALS. MADE FOR YOUR NEXT
            WEEKEND ESCAPE.
          </p>

          <div className="flex gap-2.5 mt-[15px]">
            <a
              href="https://www.instagram.com/"
              target="_blank"
              rel="noreferrer"
              className="text-white border border-[#555555] px-[9px] py-1.5 text-[9px] no-underline"
            >
              IG
            </a>
            <a
              href="https://www.facebook.com/"
              target="_blank"
              rel="noreferrer"
              className="text-white border border-[#555555] px-[9px] py-1.5 text-[9px] no-underline"
            >
              FB
            </a>
          </div>
        </div>

        <div className={columnClass}>
          <h4 className={headingClass}>GET STARTED</h4>
          <Link to="/home" className={linkClass}>All Motorcycles</Link>
          <Link to="/home" className={linkClass}>Scooters</Link>
          <Link to="/home" className={linkClass}>How it works</Link>
          <Link to="/home" className={linkClass}>About us</Link>
        </div>

        <div className={columnClass}>
          <h4 className={headingClass}>QUICK LINKS</h4>
          <Link to="/login" className={linkClass}>Login</Link>
          <Link to="/register" className={linkClass}>Create account</Link>
          <Link to="/home" className={linkClass}>Booking information</Link>
          <Link to="/home" className={linkClass}>Contact us</Link>
        </div>

        <div className={columnClass}>
          <h4 className={headingClass}>WE'RE HERE</h4>
          <Link to="/home" className={linkClass}>Nettoor, Kochi</Link>
          <a href="mailto:support@weekendwheels.com" className={linkClass}>Support</a>
          <Link to="/home" className={linkClass}>Cancellation policy</Link>
          <Link to="/home" className={linkClass}>Terms & conditions</Link>
        </div>

      </div>

      <div className="border-t border-[#333333] pt-[18px] flex max-[750px]:flex-col justify-between gap-[15px]">
        <p className="text-[#777777] text-[9px]">© 2026 Weekend Wheels. All rights reserved.</p>
        <p className="text-[#777777] text-[9px]">Designed for the love of the open road.</p>
      </div>
    </footer>
  );
}

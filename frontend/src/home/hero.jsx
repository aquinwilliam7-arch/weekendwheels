
export default function Hero() {
  return (
    <section className="w-full min-h-[420px] max-[600px]:min-h-[350px] bg-[linear-gradient(90deg,rgba(0,0,0,0.78),rgba(0,0,0,0.25)),url('https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=1800&q=85')] bg-cover bg-center flex items-center px-[5%] py-[60px] max-[600px]:px-[22px] max-[600px]:py-10 text-white">
      <div className="max-w-[480px]">
        <p className="text-[10px] tracking-[2px] font-bold mb-[25px]">
          ✦ MOTORCYCLE & SCENIC ROAD ESCAPES
        </p>

        <h1 className="text-[38px] max-[600px]:text-[32px] leading-[1.15] font-black mb-[22px]">
          CLOCK OUT.
          <br />
          RIDE OUT.
        </h1>

        <p className="max-w-[380px] text-[13px] leading-[1.8] text-[#eeeeee]">
          Trade the usual weekend routine for an open road.
          Find a motorcycle or scooter made for your kind of escape.
        </p>

        <p className="mt-7 text-[11px] text-[#ff571b] font-bold">
          ✦ Your weekend, your way. Let's ride.
        </p>
      </div>
    </section>
  );
}

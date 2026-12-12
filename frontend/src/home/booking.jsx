
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

export default function Booking() {
  const navigate = useNavigate();

  const [location, setLocation] = useState("Ernakulam");
  const [pickupDate, setPickupDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [category, setCategory] = useState("All Bikes");

  const today = new Date().toISOString().split("T")[0];

  const handleSearch = (e) => {
    e.preventDefault();

    if (!pickupDate || !returnDate) {
      toast.warning("Please select pickup and return dates.");
      return;
    }

    if (returnDate <= pickupDate) {
      toast.warning("Return date must be after pickup date.");
      return;
    }

    navigate("/bikes", {
      state: {
        location,
        pickupDate,
        returnDate,
        category,
      },
    });
  };

  const fieldClass =
    "flex-1 flex flex-col gap-[9px] border-r border-[#eeeeee] pr-[15px] max-[700px]:border-r-0 max-[700px]:border-b max-[700px]:border-[#eeeeee] max-[700px]:py-3 max-[700px]:pr-0";
  const labelClass =
    "text-[9px] font-extrabold text-[#777777] tracking-[1px]";
  const inputClass =
    "w-full border-none outline-none bg-transparent text-xs font-semibold text-[#222222] font-[inherit]";

  return (
    <form
      className="w-[94%] mx-auto mt-[15px] mb-[35px] px-[22px] py-[18px] bg-white flex max-[700px]:flex-col items-center max-[700px]:items-stretch justify-between gap-[18px] shadow-[0_4px_20px_rgba(0,0,0,0.06)]"
      onSubmit={handleSearch}
    >
      <div className={fieldClass}>
        <label className={labelClass}> PICKUP LOCATION </label>

        <select
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className={inputClass}
        >
          <option value="Ernakulam">Ernakulam</option>
          <option value="Kakkanad">Kakkanad</option>
          <option value="Aluva">Aluva</option>
          <option value="Fort Kochi">Fort Kochi</option>
        </select>
      </div>

      <div className={fieldClass}>
        <label className={labelClass}> PICKUP DATE </label>

        <input
          type="date"
          min={today}
          value={pickupDate}
          onChange={(e) => {
            setPickupDate(e.target.value);
            setReturnDate("");
          }}
          className={inputClass}
          required
        />
      </div>

      <div className={fieldClass}>
        <label className={labelClass}> RETURN DATE </label>

        <input
          type="date"
          min={pickupDate || today}
          value={returnDate}
          onChange={(e) => setReturnDate(e.target.value)}
          disabled={!pickupDate}
          className={inputClass}
          required
        />
      </div>

      <div className={fieldClass}>
        <label className={labelClass}> BIKE CATEGORY </label>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className={inputClass}
        >
          <option value="All Bikes">All Bikes</option>
          <option value="Scooter">Scooter</option>
          <option value="Electric">Electric</option>
          <option value="Adventure">Adventure</option>
          <option value="Cruiser">Cruiser</option>
        </select>
      </div>

      <button
        className="bg-[#ff571b] text-white border-none px-6 py-3.5 text-[11px] font-bold cursor-pointer hover:bg-[#e84912]"
        type="submit"
      >
        FIND MY RIDE →
      </button>
    </form>
  );
}

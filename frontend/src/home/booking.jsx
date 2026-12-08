
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../style/home/booking.css";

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
      alert("Please select pickup and return dates.");
      return;
    }

    if (returnDate <= pickupDate) {
      alert("Return date must be after pickup date.");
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

  return (
    <form className="ww-booking" onSubmit={handleSearch}>
      <div className="ww-booking-field">
        <label> PICKUP LOCATION </label>

        <select
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        >
          <option value="Ernakulam">Ernakulam</option>
          <option value="Kakkanad">Kakkanad</option>
          <option value="Aluva">Aluva</option>
          <option value="Fort Kochi">Fort Kochi</option>
        </select>
      </div>

      <div className="ww-booking-field">
        <label> PICKUP DATE </label>

        <input
          type="date"
          min={today}
          value={pickupDate}
          onChange={(e) => {
            setPickupDate(e.target.value);
            setReturnDate("");
          }}
          required
        />
      </div>

      <div className="ww-booking-field">
        <label> RETURN DATE </label>

        <input
          type="date"
          min={pickupDate || today}
          value={returnDate}
          onChange={(e) => setReturnDate(e.target.value)}
          disabled={!pickupDate}
          required
        />
      </div>

      <div className="ww-booking-field">
        <label> BIKE CATEGORY </label>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="All Bikes">All Bikes</option>
          <option value="Scooter">Scooter</option>
          <option value="Electric">Electric</option>
          <option value="Adventure">Adventure</option>
          <option value="Cruiser">Cruiser</option>
        </select>
      </div>

      <button className="ww-booking-btn" type="submit">
        FIND MY RIDE →
      </button>
    </form>
  );
}

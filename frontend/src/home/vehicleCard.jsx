
import { Link } from "react-router-dom";

export default function VehicleCard({
  _id,
  image,
  name,
  type,
  price,
  category,
  isAvailable = true,
  onAddToCart,
}) {
  const detailsPath = _id ? `/bikes/${_id}` : "/bikes";
  const available = isAvailable !== false;

  return (
    <div className="bg-white border border-[#eeeeee] overflow-hidden transition-transform duration-300 ease-in-out hover:-translate-y-[5px]">
      <Link to={detailsPath} className="block h-[190px] relative bg-[#eeeeee]">
        <img
          src={image}
          alt={name}
          className={`w-full h-full object-cover ${available ? "" : "opacity-75"}`}
        />
        <span className="absolute top-3 left-3 bg-white px-2.5 py-1.5 text-[9px] font-bold text-[#171717]">
          {category}
        </span>
      </Link>

      <div className="p-[17px]">
        <div className="flex items-start justify-between gap-2 mb-[7px]">
          <Link to={detailsPath} className="no-underline min-w-0">
            <h3 className="text-[15px] text-[#171717] m-0 font-bold hover:text-[#ff571b] transition-colors">
              {name}
            </h3>
          </Link>

          <span
            className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
              available
                ? "bg-[#e9f8ef] text-[#18864b]"
                : "bg-[#fef2f2] text-[#b42318]"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                available ? "bg-[#18864b]" : "bg-[#b42318]"
              }`}
            />
            {available ? "Available" : "Unavailable"}
          </span>
        </div>
        <p className="text-[#888888] text-[11px] mb-[17px]">{type}</p>

        <div className="flex justify-between items-center gap-2">
          <div>
            <strong className="text-[17px]">₹{price}</strong>
            <span className="text-[10px] text-[#888888]">/ day</span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to={detailsPath}
              className="border border-[#e5e7eb] bg-white text-[#171717] px-2.5 py-2 text-[10px] font-bold no-underline hover:border-[#ff571b] hover:text-[#ff571b]"
            >
              Details
            </Link>

            <button
              type="button"
              disabled={!available}
              className="bg-[#111111] text-white border-none px-3.5 py-2.5 text-[10px] cursor-pointer hover:not-disabled:bg-[#ff571b] disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={onAddToCart}
            >
              {available ? "Add to Cart +" : "Unavailable"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

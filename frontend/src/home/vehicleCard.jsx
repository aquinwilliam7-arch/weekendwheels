
import "../style/home/vehicleCard.css";

export default function VehicleCard({
  image,
  name,
  type,
  price,
  category,
  onAddToCart,
}) {
  return (
    <div className="ww-bike-card">
      <div className="ww-bike-image">
        <img src={image} alt={name} />
        <span className="ww-bike-category">{category}</span>
      </div>

      <div className="ww-bike-details">
        <h3>{name}</h3>
        <p className="ww-bike-type">{type}</p>

        <div className="ww-bike-bottom">
          <div>
            <strong>₹{price}</strong>
            <span>/ day</span>
          </div>

          <button
            className="ww-bike-btn"
            onClick={onAddToCart}
          >
            Add to Cart +
          </button>
        </div>
      </div>
    </div>
  );
}

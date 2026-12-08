
import "../style/home/testimonials.css";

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
    <section className="ww-testimonials">
      <div className="ww-testimonials-heading">
        <div>
          <p>✦ REAL RIDES. REAL STORIES.</p>
          <h2>LESS SCROLLING. MORE STORIES.</h2>
        </div>

        <span>Good weekends are made to be shared.</span>
      </div>

      <div className="ww-testimonials-grid">
        {reviews.map((review) => (
          <div className="ww-review-card" key={review.initial}>
            <div className="ww-review-stars">★★★★★</div>

            <p className="ww-review-text">
              "{review.review}"
            </p>

            <div className="ww-review-person">
              <div className="ww-review-avatar">{review.initial}</div>

              <div>
                <h3>{review.name} · {review.location}</h3>
                <span>{review.bike}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

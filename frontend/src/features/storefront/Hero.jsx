import { ArrowRight, ArrowUpRight, CalendarDays } from "lucide-react";
import PropTypes from "prop-types";
export default function Hero({ featured, menu, set, details }) {
  return (
    <section
      className="hero"
      onPointerMove={(e) => {
        if (e.pointerType === "mouse") {
          const r = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty(
            "--dx",
            ((e.clientX - r.x) / r.width - 0.5) * 22 + "px",
          );
          e.currentTarget.style.setProperty(
            "--dy",
            ((e.clientY - r.y) / r.height - 0.5) * 18 + "px",
          );
        }
      }}
    >
      <div className="copy">
        <div className="meta">
          <span className="pulse" />
          Delivery <i /> Pickup <i /> Dine-in
        </div>
        <h1>
          Fresh food.
          <br />
          <em>Full of flavor.</em>
        </h1>
        <p>
          Seasonal ingredients, bold flavors, and dishes made from scratch.
          Delivered to you or served at our table.
        </p>
        <div className="ctas">
          <button className="pill lime" onClick={menu}>
            Explore menu <ArrowRight size={19} />
          </button>
          <button className="reserve" onClick={() => set("book")}>
            <CalendarDays size={18} />
            Book a table
          </button>
        </div>
      </div>
      <div className="art">
        <div className="rings" />
        <svg
          className="herbs"
          viewBox="0 0 600 500"
          fill="none"
          stroke="#dafa79"
          strokeWidth="4"
          strokeLinecap="round"
        >
          <path d="M100 74l-18 -22M124 58l-6 -26M78 96L51 86M503 355q38 -3 56 -49q-48 1 -56 49l34 -31M499 378q43 -15 68 12q-34 19 -68 -12l38 4M54 306q-25 -20 -19 -55q34 22 19 55l-9 -28" />
          <circle cx="543" cy="174" r="4" />
          <circle cx="63" cy="344" r="5" />
        </svg>
        {featured ? (
          <>
            <button
              className="plate"
              aria-label={"View " + featured.title}
              onClick={() => details(featured)}
            >
              <img src={featured.img} alt={featured.title} />
            </button>
            <span className="note">
              Chef’s pick
              <svg viewBox="0 0 90 52">
                <path
                  d="M83 3Q72 43 9 38M24 25L6 38L23 49"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="3"
                />
              </svg>
            </span>
            <button className="feature" onClick={() => details(featured)}>
              <span>
                {featured.title}
                <small>₹{featured.price}</small>
              </span>
              <span className="round">
                <ArrowUpRight size={21} />
              </span>
            </button>
          </>
        ) : (
          <div className="plate">
            <img src="/about.png" alt="" />
          </div>
        )}
      </div>
    </section>
  );
}
Hero.propTypes = {
  featured: PropTypes.object,
  menu: PropTypes.func.isRequired,
  set: PropTypes.func.isRequired,
  details: PropTypes.func.isRequired,
};

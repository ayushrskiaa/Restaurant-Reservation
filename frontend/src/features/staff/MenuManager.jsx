import { useRef, useState } from "react";
import PropTypes from "prop-types";
import { Plus, Pencil, Utensils, X } from "lucide-react";

export default function MenuManager({ products, search, busy, saveDish }) {
  const [dish, setDish] = useState(null);
  const [error, setError] = useState("");
  const editor = useRef(null);
  const matches = products.filter((p) =>
    [p.title, p.category].join(" ").toLowerCase().includes(search),
  );
  function edit(product) {
    setDish(product);
    setError("");
    editor.current.showModal();
    editor.current.scrollTop = 0;
  }
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setError("");
    const form = new FormData(e.currentTarget);
    const file = form.get("photo");
    const image = form.get("image").trim();
    if (file.size > 5 * 1024 * 1024)
      return setError("Choose an image under 5 MB.");
    const body = {
      title: form.get("title").trim(),
      category: form.get("category").trim(),
      price: Number(form.get("price")),
      description: form.get("description").trim(),
      veg: form.has("veg"),
      featured: form.has("featured"),
      available: form.has("available"),
      ...(image ? { image } : {}),
    };
    if (!body.title || !body.category)
      return setError("Enter a dish name and category.");
    try {
      await saveDish(dish._id, body, file.size ? file : null);
      editor.current?.close();
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <div className="staff-menu">
      <div className="staff-title">
        <h2>
          {matches.length} {matches.length === 1 ? "dish" : "dishes"}
        </h2>
        <button
          className="staff-primary"
          onClick={() => edit({ available: true })}
        >
          <Plus size={17} />
          Add dish
        </button>
      </div>
      {!matches.length && (
        <p className="staff-empty">
          {search ? "No matching dishes" : "Add a dish to start your menu."}
        </p>
      )}
      {matches.map((p) => (
        <div className="staff-dish" key={p._id}>
          {p.image ? (
            <img src={p.image} loading="lazy" alt="" />
          ) : (
            <Utensils size={22} />
          )}
          <div>
            <b>{p.title}</b>
            <small>
              {p.category}
              {p.veg ? " · Veg" : ""}
              {p.featured ? " · Featured" : ""}
            </small>
          </div>
          <b>₹{Number(p.price || 0).toLocaleString("en-IN")}</b>
          <small data-hidden={p.available === false}>
            {p.available === false ? "Unavailable" : "Available"}
          </small>
          <button aria-label={"Edit " + p.title} onClick={() => edit(p)}>
            <Pencil size={15} />
            Edit
          </button>
        </div>
      ))}
      <dialog
        ref={editor}
        aria-labelledby="dish-editor"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => setDish(null)}
      >
        {dish && (
          <form onSubmit={submit}>
            <div className="staff-title">
              <h2 id="dish-editor">{dish._id ? "Edit dish" : "Add dish"}</h2>
              <button
                type="button"
                aria-label="Close editor"
                disabled={busy}
                onClick={() => editor.current.close()}
              >
                <X size={18} />
              </button>
            </div>
            <fieldset disabled={busy}>
              <label>
                Dish name
                <input
                  required
                  name="title"
                  maxLength={100}
                  defaultValue={dish.title}
                />
              </label>
              <div className="staff-pair">
                <label>
                  Category
                  <input
                    required
                    name="category"
                    list="staff-categories"
                    maxLength={40}
                    defaultValue={dish.category}
                  />
                </label>
                <datalist id="staff-categories">
                  {Array.from(new Set(products.map((p) => p.category))).map(
                    (c) => (
                      <option key={c} value={c} />
                    ),
                  )}
                </datalist>
                <label>
                  Price (₹)
                  <input
                    required
                    name="price"
                    type="number"
                    min="0.01"
                    max="100000"
                    step="0.01"
                    defaultValue={dish.price}
                  />
                </label>
              </div>
              <label>
                Description
                <textarea
                  name="description"
                  rows={2}
                  maxLength={600}
                  defaultValue={dish.description}
                />
              </label>
              <label>
                Image URL
                <input
                  name="image"
                  defaultValue={dish.image}
                  placeholder="https://… or /file.png"
                />
              </label>
              <label>
                Or upload a replacement (5 MB max)
                <input
                  name="photo"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                />
              </label>
              <div className="staff-checks">
                <label>
                  <input
                    type="checkbox"
                    name="available"
                    defaultChecked={dish.available !== false}
                  />
                  Available
                </label>
                <label>
                  <input type="checkbox" name="veg" defaultChecked={dish.veg} />
                  Vegetarian
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="featured"
                    defaultChecked={dish.featured}
                  />
                  Featured
                </label>
              </div>
            </fieldset>
            {error && (
              <div role="alert" className="staff-error">
                {error}
              </div>
            )}
            <button disabled={busy} className="staff-primary">
              {busy ? "Saving…" : dish._id ? "Save changes" : "Save dish"}
            </button>
          </form>
        )}
      </dialog>
    </div>
  );
}
MenuManager.propTypes = {
  products: PropTypes.array.isRequired,
  search: PropTypes.string.isRequired,
  busy: PropTypes.bool.isRequired,
  saveDish: PropTypes.func.isRequired,
};

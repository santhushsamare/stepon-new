import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { X, ArrowUpRight, Heart, Plus, ArrowRight, Scale } from "lucide-react";
import { useStore, money } from "./store";
export function Button({ children, to, className = "", ...props }: any) {
  return to ? (
    <Link className={"btn " + className} to={to} {...props}>
      {children}
    </Link>
  ) : (
    <button className={"btn " + className} {...props}>
      {children}
    </button>
  );
}
export function Heading({ eyebrow, title, link, to }: any) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <p className="eyebrow red">{eyebrow}</p>}
        <h2>{title}</h2>
      </div>
      {link && (
        <Link className="text-link" to={to}>
          {link}
          <ArrowUpRight size={18} />
        </Link>
      )}
    </div>
  );
}
export function Empty({
  title = "Nothing here just yet.",
  text = "Explore the collection and find your next piece of gear.",
  to = "/shop",
  label = "Explore the shop",
}: any) {
  return (
    <div className="empty">
      <span className="empty-mark">S</span>
      <h2>{title}</h2>
      <p>{text}</p>
      {to && (
        <Button to={to}>
          {label}
          <ArrowRight size={16} />
        </Button>
      )}
    </div>
  );
}
export function Modal({ title, children, onClose, wide = false }: any) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = old;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={"modal " + (wide ? "wide" : "")}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="modal-top">
        <h2>{title}</h2>
        <button
          className="icon-btn"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function ProductCard({ p }: any) {
  const { data, wishlist, wish, add, toggleCompare } = useStore();
  const brand = data.brands.find((b) => b.id === p.brand);
  const available = p.variants.some((v) => v.stock > 0);
  return (
    <article className="product-card">
      <div className="product-photo">
        <Link to={"/product/" + p.slug}>
          <img
            src={p.images[0]?.url.replace(".webp", "-small.webp")}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = p.images[0]?.url;
            }}
            alt={p.images[0]?.alt || p.name}
            loading="lazy"
            width="600"
            height="600"
          />
        </Link>
        <div className="product-labels">
          {p.salePrice != null && (
            <span className="sale">
              −{Math.round((1 - p.salePrice / p.price) * 100)}%
            </span>
          )}
        </div>
        <button
          className={
            "wish icon-btn " + (wishlist.includes(p.id) ? "selected" : "")
          }
          onClick={() => wish(p.id)}
          aria-label={
            (wishlist.includes(p.id) ? "Remove from" : "Add to") +
            " wishlist: " +
            p.name
          }
        >
          <Heart
            size={18}
            fill={wishlist.includes(p.id) ? "currentColor" : "none"}
          />
        </button>
        <button
          className="quick-add"
          disabled={!available}
          onClick={() => add(p)}
        >
          {available ? "Add to kit" : "Out of stock"}
          <Plus size={17} />
        </button>
      </div>
      <div className="product-meta">
        <span>
          {brand?.id === "generic" ? "SAMPLE EQUIPMENT" : brand?.name}
        </span>
        <button
          className="icon-btn"
          aria-label={"Compare " + p.name}
          onClick={() => toggleCompare(p)}
        >
          <Scale size={16} />
        </button>
      </div>
      <Link className="product-name" to={"/product/" + p.slug}>
        {p.name}
      </Link>
      <div className="price">
        {money(p.salePrice ?? p.price)}
        {p.salePrice != null && <del>{money(p.price)}</del>}
      </div>
      <small className={available ? "stock" : "muted"}>
        {available
          ? p.demo
            ? "Available in demo stock"
            : "In stock"
          : "Currently unavailable"}
      </small>
    </article>
  );
}
export function ProductGrid({ products }: any) {
  return (
    <div className="product-grid">
      {products.map((p) => (
        <ProductCard key={p.id} p={p} />
      ))}
    </div>
  );
}
export function Field({ label, children, ...props }: any) {
  return (
    <label className="field">
      <span>{label}</span>
      {children || <input {...props} />}
    </label>
  );
}
export function PageTitle({ eyebrow, title, text }: any) {
  return (
    <div className="page-title">
      <p className="eyebrow red">{eyebrow || "STEPON SPORTS"}</p>
      <h1>{title}</h1>
      {text && <p>{text}</p>}
    </div>
  );
}

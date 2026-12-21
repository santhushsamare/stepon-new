import React, { useState, useEffect } from "react";
import { Link, NavLink, useLocation, Outlet } from "react-router-dom";
import {
  ShoppingBag,
  Heart,
  UserRound,
  Menu,
  X,
  MapPin,
  Truck,
  ArrowUpRight,
  ChevronDown,
  MessageCircle,
  Scale,
} from "lucide-react";
import { useStore } from "./store";
import { useSeo } from "./useSeo";
const nav = [
  ["Home", "/"],
  ["Badminton", "/sports/badminton"],
  ["Cricket", "/sports/cricket"],
  ["Accessories", "/sports/accessories"],
  ["Sports", "/sports"],
  ["Contact us", "/contact"],
];
export function Layout() {
  const { data, cart, wishlist, compare } = useStore();
  const s = data.settings;
  const [mobile, setMobile] = useState(false),
    [mega, setMega] = useState(false);
  const location = useLocation();
  useSeo(location.pathname, data);
  useEffect(() => {
    if (!mobile && !mega) return;
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobile(false);
        setMega(false);
      }
      if (mobile && e.key === "Tab") {
        const nodes = [
          ...document.querySelectorAll<HTMLElement>(
            ".mobile-drawer a,.mobile-drawer button,.mobile-drawer input",
          ),
        ];
        const first = nodes[0],
          last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", close);
    if (mobile) {
      document.body.style.overflow = "hidden";
      document.querySelector<HTMLElement>(".mobile-drawer button")?.focus();
    }
    return () => {
      document.removeEventListener("keydown", close);
      document.body.style.overflow = "";
    };
  }, [mobile, mega]);
  useEffect(() => {
    setMobile(false);
    setMega(false);
    window.scrollTo(0, 0);
    const canonical =
      document.querySelector('link[rel="canonical"]') ||
      document.head.appendChild(document.createElement("link"));
    canonical.setAttribute("rel", "canonical");
    canonical.setAttribute("href", window.location.origin + location.pathname);
  }, [location.pathname]);
  useEffect(() => {
    document
      .querySelector('link[rel="icon"]')
      ?.setAttribute("href", s.favicon || "/favicon.svg");
  }, [s.favicon]);
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header reference-header">
        <div className="header-main">
          <button
            className="icon-btn mobile-menu-toggle"
            aria-label="Open menu"
            onClick={() => setMobile(true)}
          >
            <Menu />
          </button>
          <Link to="/" className="logo">
            <img
              src={s.logo || "/logo.svg"}
              alt="Stepon Sports"
              width="174"
              height="57"
            />
          </Link>
          <div className="header-address">
            <a href={s.map} target="_blank" rel="noreferrer">
              {s.address}
            </a>
          </div>
          <div className="header-icons">
            <Link to="/account" aria-label="Your account">
              <UserRound />
            </Link>
            <Link
              to="/wishlist"
              aria-label={`Wishlist, ${wishlist.length} items`}
            >
              <Heart />
              {wishlist.length > 0 && <b>{wishlist.length}</b>}
            </Link>
            <Link
              to="/cart"
              aria-label={`Shopping bag, ${cart.reduce((n, i) => n + i.quantity, 0)} items`}
            >
              <ShoppingBag />
              <b>{cart.reduce((n, i) => n + i.quantity, 0)}</b>
            </Link>
          </div>
          <nav className="desktop-nav" aria-label="Main navigation">
            {nav.map(([name, url]) =>
              name === "Sports" ? (
                <div
                  key={url}
                  onMouseEnter={() => setMega(true)}
                  onMouseLeave={() => setMega(false)}
                >
                  <button
                    className={
                      location.pathname.startsWith("/sports") ? "active" : ""
                    }
                    aria-expanded={mega}
                    onClick={() => setMega(!mega)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") setMega(false);
                    }}
                  >
                    Sports
                    <ChevronDown size={13} />
                  </button>
                  {mega && (
                    <div className="mega">
                      <div>
                        <p className="eyebrow red">FIND YOUR FIELD</p>
                        <h2>
                          Every sport.
                          <br />
                          All heart.
                        </h2>
                        <Link to="/sports" className="text-link">
                          Explore all sports <ArrowUpRight size={16} />
                        </Link>
                      </div>
                      <div className="mega-links">
                        {data.categories
                          .filter((c) => !c.parent)
                          .map((c) => (
                            <Link to={"/sports/" + c.slug} key={c.id}>
                              {c.name}
                              <ArrowUpRight size={14} />
                            </Link>
                          ))}
                      </div>
                      <img
                        src="/media/hero/badminton-small.webp"
                        alt="Badminton player on court"
                      />
                    </div>
                  )}
                </div>
              ) : (
                <NavLink end={url === "/"} key={url} to={url}>
                  {name}
                </NavLink>
              ),
            )}
          </nav>
        </div>
      </header>
      {mobile && (
        <div className="drawer-backdrop" onClick={() => setMobile(false)}>
          <aside
            className="mobile-drawer"
            aria-label="Mobile navigation"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="row">
              <img width="150" src="/logo.svg" alt="Stepon Sports" />
              <button
                className="icon-btn"
                aria-label="Close menu"
                onClick={() => setMobile(false)}
              >
                <X />
              </button>
            </div>
            <nav>
              {nav.map(([n, u]) => (
                <NavLink end={u === "/"} key={u} to={u}>
                  {n}
                  <ArrowUpRight size={17} />
                </NavLink>
              ))}
              <Link to="/shop">Shop</Link>
              <Link to="/brands">Brands</Link>
              <Link to="/account">Account</Link>
              <Link to="/bulk-order">Team & school orders</Link>
            </nav>
            <a href={"tel:" + s.phone}>{s.phone}</a>
          </aside>
        </div>
      )}
      <main id="main">
        <Outlet />
      </main>
      <div className="service-row">
        <div>
          <Truck />
          <span>
            <strong>Across the island</strong>
            <small>Delivery charges confirmed with your order</small>
          </span>
        </div>
        <div>
          <MapPin />
          <span>
            <strong>Your local sports shop</strong>
            <small>Visit us on the A1 in Kegalle</small>
          </span>
        </div>
        <div>
          <MessageCircle />
          <span>
            <strong>Let’s talk sport</strong>
            <small>Call or start a WhatsApp conversation</small>
          </span>
        </div>
      </div>
      <footer>
        <div className="footer-grid">
          <div className="footer-brand">
            <img src="/logo-white.svg" width="190" alt="Stepon Sports" />
            <p>{s.tagline}</p>
            <span>
              For every sport.
              <br />
              For everyone who plays.
            </span>
          </div>
          <div>
            <h3>Find your game</h3>
            {[
              "cricket",
              "badminton",
              "football",
              "volleyball",
              "basketball",
            ].map((x) => (
              <Link key={x} to={"/sports/" + x}>
                {x[0].toUpperCase() + x.slice(1)}
              </Link>
            ))}
          </div>
          <div>
            <h3>Here to help</h3>
            {[
              ["Contact us", "/contact"],
              ["Track your order", "/track"],
              ["Delivery", "/delivery"],
              ["Returns & exchanges", "/returns"],
              ["FAQs", "/faq"],
              ["Team orders", "/bulk-order"],
            ].map(([n, u]) => (
              <Link key={u} to={u}>
                {n}
              </Link>
            ))}
          </div>
          <div>
            <h3>Come say hello</h3>
            <p>{s.address}</p>
            <a href={"tel:" + s.phone}>{s.phone}</a>
            <a href={"tel:" + s.landline}>{s.landline}</a>
            <a
              href={s.map}
              target="_blank"
              rel="noreferrer"
              className="text-link"
            >
              Get directions <ArrowUpRight size={15} />
            </a>
            <div className="socials">
              {["facebook", "instagram", "tiktok"].map((x) =>
                s[x] ? (
                  <a key={x} href={s[x]} target="_blank" rel="noreferrer">
                    {x}
                  </a>
                ) : (
                  <span key={x} title="Coming soon">
                    {x} <small>soon</small>
                  </span>
                ),
              )}
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} Stepon Sports.{" "}
            {s.demo && "Private demo · Sample catalogue."}
          </span>
          <div>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/credits">Photo credits</Link>
            <Link to="/admin">Store admin</Link>
          </div>
        </div>
      </footer>
      <Link
        to="/contact#whatsapp"
        className="floating-chat"
        aria-label="Contact Stepon on WhatsApp"
      >
        <MessageCircle size={22} />
        <span>Let’s talk sport</span>
      </Link>
      {compare.length > 0 && (
        <Link to="/compare" className="compare-float">
          <Scale size={18} />
          Compare ({compare.length})
        </Link>
      )}
    </>
  );
}

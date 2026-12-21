import React, { useState, useEffect } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import {
  MapPin,
  Phone,
  MessageCircle,
  ArrowUpRight,
  ArrowRight,
  LogOut,
} from "lucide-react";
import { api, useStore, money } from "./store";
import { PageTitle, Button, Field, Empty } from "./ui";
import { InquiryForm } from "./Shopping";
export function Login({ admin = false }: any) {
  const { setUser } = useStore();
  const [register, setRegister] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <div className="auth-panel">
      <p className="eyebrow red">
        {admin ? "STORE MANAGEMENT" : "YOUR STEPON ACCOUNT"}
      </p>
      <h1>{register ? "JOIN THE GAME." : "WELCOME BACK."}</h1>
      <p>
        {admin
          ? "Sign in with the administrator account configured during setup."
          : "Save your details. Follow your orders. Keep your kit ready."}
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            const result = await api(
              "/auth/" + (register ? "register" : "login"),
              "POST",
              Object.fromEntries(new FormData(e.currentTarget)),
            );
            if (admin && result.user.role !== "admin") {
              await api("/auth/logout", "POST");
              throw Error("This account does not have administrator access.");
            }
            setUser(result.user);
          } catch (e) {
            setError(e.message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {register && (
          <Field
            label="Full name"
            name="name"
            required
            minLength={2}
            autoComplete="name"
          />
        )}
        <Field
          label="Email"
          name="email"
          type="email"
          required
          autoComplete="email"
        />
        <Field
          label="Password"
          name="password"
          type="password"
          required
          minLength={register ? 12 : 1}
          autoComplete={register ? "new-password" : "current-password"}
        />
        {register && (
          <small className="muted">Use at least 12 characters.</small>
        )}
        <Button className="full" disabled={busy}>
          {busy ? "Please wait…" : register ? "Create account" : "Sign in"}
          <ArrowRight size={17} />
        </Button>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </form>
      {!admin && (
        <button
          className="link-button"
          onClick={() => {
            setRegister(!register);
            setError("");
          }}
        >
          {register
            ? "Already have an account? Sign in"
            : "New here? Create an account"}
        </button>
      )}
    </div>
  );
}
export function Account() {
  const { user, setUser, setToast } = useStore();
  const [orders, setOrders] = useState<any[]>([]),
    [error, setError] = useState("");
  useEffect(() => {
    if (user)
      api("/account/orders")
        .then(setOrders)
        .catch((e) => setError(e.message));
  }, [user]);
  if (!user)
    return (
      <div className="page-wrap narrow">
        <Login />
      </div>
    );
  return (
    <div className="page-wrap">
      <PageTitle
        title={`YOUR NEXT CHAPTER, ${user.name.split(" ")[0].toUpperCase()}.`}
        text="Your account, your requests and your saved details."
      />
      <div className="checkout-layout">
        <div>
          <h2>Your orders</h2>
          {orders.length ? (
            orders.map((o) => (
              <Link to={"/order/" + o.id} className="account-order" key={o.id}>
                <div>
                  <strong>{o.id}</strong>
                  <small>{new Date(o.created).toLocaleDateString()}</small>
                </div>
                <span>
                  {o.status} · {o.paymentStatus}
                </span>
                <strong>{money(o.total ?? o.beforeDelivery)}</strong>
                <ArrowUpRight size={18} />
              </Link>
            ))
          ) : (
            <p className="muted">
              No orders yet. Your next game starts in the shop.
            </p>
          )}
          {error && <p className="error">{error}</p>}
        </div>
        <div className="panel">
          <h2>Your profile</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const r = await api(
                  "/account",
                  "PUT",
                  Object.fromEntries(new FormData(e.currentTarget)),
                );
                setUser(r.user);
                setToast("Profile updated.");
              } catch (e) {
                setToast(e.message);
              }
            }}
          >
            <Field
              label="Name"
              name="name"
              defaultValue={user.name}
              minLength={2}
              required
            />
            <Field label="Email" value={user.email} disabled />
            <Button className="outline">Save profile</Button>
          </form>
          <button
            className="text-link sign-out"
            onClick={async () => {
              await api("/auth/logout", "POST");
              setUser(null);
            }}
          >
            Sign out <LogOut size={16} />
          </button>
          {user.role === "admin" && (
            <Button to="/admin" className="dark full">
              Open store dashboard
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
export function Contact() {
  const { data } = useStore(),
    s = data.settings;
  return (
    <div className="page-wrap">
      <PageTitle
        title="LET’S TALK SPORT."
        text="A question about your next racket? Kitting out the whole team? We’re here to help."
      />
      <div className="contact-grid">
        <div>
          <div className="contact-card">
            <MapPin />
            <h2>Find us in Kegalle</h2>
            <p>{s.address}</p>
            <a
              className="text-link"
              href={s.map}
              target="_blank"
              rel="noreferrer"
            >
              Open Google Maps
              <ArrowUpRight size={17} />
            </a>
          </div>
          <div className="contact-card">
            <Phone />
            <h2>Give us a call</h2>
            <a href={"tel:" + s.phone}>{s.phone}</a>
            <a href={"tel:" + s.landline}>{s.landline}</a>
          </div>
          <div className="contact-card" id="whatsapp">
            <MessageCircle />
            <h2>A conversation away</h2>
            <p>
              Start a conversation with Stepon. Your WhatsApp app opens only
              when you choose the link.
            </p>
            <a
              className="btn whatsapp"
              href={
                "https://wa.me/" +
                s.whatsapp +
                "?text=" +
                encodeURIComponent(
                  "Hello Stepon Sports, I would like to ask about sports equipment.",
                )
              }
              target="_blank"
              rel="noreferrer"
            >
              Open WhatsApp
              <ArrowUpRight size={17} />
            </a>
          </div>
          <img
            className="contact-shop"
            src={s.shopImage}
            alt="Stepon shop sign, supplied by owner"
          />
        </div>
        <div className="panel">
          <h2>What’s your next game?</h2>
          <p>Leave a message for the shop.</p>
          <InquiryForm />
        </div>
      </div>
    </div>
  );
}
export function ContentPage() {
  const { data } = useStore(),
    location = useLocation();
  const key = location.pathname.slice(1);
  const p = data.content.find((p) => p.id === key);
  if (!p) return <Empty title="Page not found." to="/" label="Back to home" />;
  return (
    <div className={"page-wrap " + (key === "about" ? "" : "narrow")}>
      <PageTitle
        title={p.title.toUpperCase()}
        text={
          p.kind === "policy"
            ? "Draft information · Pending owner approval"
            : undefined
        }
      />
      {key === "about" && (
        <img
          className="about-image"
          src={data.settings.shopImage}
          alt="The Stepon Sports shop sign in Kegalle"
        />
      )}
      <div className="prose">
        {p.body.split("\n\n").map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>
      {key === "about" && (
        <div className="actions">
          <Button to="/shop">
            Explore the collection
            <ArrowUpRight size={17} />
          </Button>
          <Button className="outline" to="/contact">
            Visit the shop
          </Button>
        </div>
      )}
    </div>
  );
}
export function Blog() {
  const { data } = useStore(),
    { slug } = useParams();
  const articles = data.content.filter((p) => p.kind === "blog"),
    p = articles.find((p) => p.id === slug);
  if (slug && !p)
    return <Empty title="Guide not found." to="/blog" label="Browse guides" />;
  return (
    <div className={"page-wrap " + (p ? "article-wrap" : "")}>
      <PageTitle
        eyebrow="THE STEPON PLAYBOOK"
        title={p ? p.title.toUpperCase() : "KNOW YOUR GEAR. OWN YOUR GAME."}
        text={
          p
            ? p.excerpt
            : "Practical advice for choosing, using and caring for your equipment."
        }
      />
      {p ? (
        <>
          <img className="article-image" src={p.image} alt={p.title} />
          <div className="prose">
            {p.body.split("\n\n").map((text, i) => (
              <p key={i}>{text}</p>
            ))}
          </div>
          <Button to="/blog" className="outline">
            All guides
          </Button>
        </>
      ) : (
        <div className="guide-grid">
          {articles.map((a) => (
            <Link className="guide-card" key={a.id} to={"/blog/" + a.id}>
              <div>
                <img src={a.image} alt={a.title} />
              </div>
              <h2>{a.title}</h2>
              <p>{a.excerpt}</p>
              <span className="text-link">
                Read guide
                <ArrowUpRight size={16} />
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
export function Bulk() {
  return (
    <div className="page-wrap narrow">
      <PageTitle
        eyebrow="SCHOOLS. CLUBS. ORGANIZATIONS."
        title="ONE TEAM. BIG POSSIBILITIES."
        text="Tell us what you’re planning. We’ll save your request so the shop can discuss quantities, options and a quote."
      />
      <InquiryForm type="bulk" />
    </div>
  );
}
export function Credits() {
  const [credits, setCredits] = useState<any[]>([]);
  useEffect(() => {
    fetch("/api/credits")
      .then((r) => r.json())
      .then(setCredits);
  }, []);
  return (
    <div className="page-wrap">
      <PageTitle
        title="REAL SPORT. REAL PHOTOGRAPHY."
        text="Photography credits and source licenses. Stock photographs illustrate sports and generic demo equipment; they do not represent endorsements or confirmed shop inventory."
      />
      <div className="credits-grid">
        {credits.map((c) => (
          <article key={c.file}>
            <img src={c.file} alt={c.alt} loading="lazy" />
            <h3>{c.author}</h3>
            <p>{c.license}</p>
            {c.source.startsWith("https:") ? (
              <a
                className="text-link"
                href={c.source}
                target="_blank"
                rel="noreferrer"
              >
                Original photograph
                <ArrowUpRight size={15} />
              </a>
            ) : (
              <p>{c.source}</p>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

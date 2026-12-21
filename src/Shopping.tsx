import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Trash2,
  MessageCircle,
  Copy,
  Check,
  ShoppingBag,
  LockKeyhole,
} from "lucide-react";
import { useStore, api, money } from "./store";
import { Button, PageTitle, Empty, Field, Modal } from "./ui";
export function Summary({ quote, children }: any) {
  return (
    <aside className="order-summary">
      <p className="eyebrow">YOUR NEXT GAME STARTS HERE</p>
      <h2>Order summary</h2>
      {quote ? (
        <>
          <div>
            <span>Subtotal</span>
            <strong>{money(quote.subtotal)}</strong>
          </div>
          {quote.discount > 0 && (
            <div>
              <span>Discount ({quote.coupon})</span>
              <span>−{money(quote.discount)}</span>
            </div>
          )}
          <div>
            <span>Delivery</span>
            <span>
              {quote.delivery == null
                ? "To be confirmed"
                : money(quote.delivery)}
            </span>
          </div>
          <div className="summary-total">
            <span>{quote.total == null ? "Before delivery" : "Total"}</span>
            <strong>{money(quote.total ?? quote.beforeDelivery)}</strong>
          </div>
          {quote.delivery == null && (
            <p className="muted">
              The shop will confirm the delivery charge and final total before
              accepting your request.
            </p>
          )}
        </>
      ) : (
        <p>Calculating your order…</p>
      )}
      {children}
      <p className="summary-note">
        <LockKeyhole size={14} />
        No card details collected. Payment awaits confirmation.
      </p>
    </aside>
  );
}
export function Cart() {
  const { data, cart, setCart, setToast } = useStore();
  const [quote, setQuote] = useState<any>(null),
    [error, setError] = useState(""),
    [coupon, setCoupon] = useState(
      () => sessionStorage.getItem("stepon-coupon") || "",
    ),
    [input, setInput] = useState(coupon),
    [wa, setWa] = useState(false);
  useEffect(() => {
    let valid = true;
    setQuote(null);
    setError("");
    if (cart.length)
      api("/cart/quote", "POST", { items: cart, coupon })
        .then((q) => {
          if (valid) setQuote(q);
        })
        .catch((e) => {
          if (valid) setError(e.message);
        });
    sessionStorage.setItem("stepon-coupon", coupon);
    return () => {
      valid = false;
    };
  }, [cart, coupon]);
  return (
    <div className="page-wrap">
      <PageTitle
        title="YOUR KIT. YOUR GAME."
        text={`${cart.reduce((n, i) => n + i.quantity, 0)} items in your bag`}
      />
      {!cart.length ? (
        <Empty title="Your kit bag is empty." />
      ) : (
        <div className="checkout-layout">
          <div>
            <div className="cart-table">
              {cart.map((item, i) => {
                const p = data.products.find((p) => p.id === item.productId),
                  v = p?.variants.find((v) => v.id === item.variantId);
                return (
                  <article
                    className="cart-item"
                    key={item.productId + item.variantId}
                  >
                    {p && (
                      <Link to={"/product/" + p.slug}>
                        <img src={p.images[0]?.url} alt={p.images[0]?.alt} />
                      </Link>
                    )}
                    <div>
                      <Link to={p ? "/product/" + p.slug : "/shop"}>
                        <h3>{p?.name || "Unavailable product"}</h3>
                      </Link>
                      <small>{p?.sku}</small>
                      {p && (
                        <select
                          aria-label={"Option for " + p.name}
                          value={item.variantId}
                          onChange={(e) => {
                            const value = e.target.value;
                            if (
                              cart.some(
                                (x, j) =>
                                  j !== i &&
                                  x.productId === item.productId &&
                                  x.variantId === value,
                              )
                            ) {
                              setToast(
                                "This option is already in your bag. Update its quantity there.",
                              );
                              return;
                            }
                            setCart(
                              cart.map((x, j) =>
                                i === j ? { ...x, variantId: value } : x,
                              ),
                            );
                          }}
                        >
                          {p.variants.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.label}
                              {v.stock ? "" : " — unavailable"}
                            </option>
                          ))}
                        </select>
                      )}
                      <p>
                        {p
                          ? money(
                              (p.salePrice ?? p.price) +
                                (v?.priceAdjustment || 0),
                            )
                          : "Remove to continue"}
                      </p>
                    </div>
                    <div className="cart-item-actions">
                      <Field
                        label="Quantity"
                        type="number"
                        min="1"
                        max={v?.stock || 100}
                        value={item.quantity}
                        onChange={(e) =>
                          setCart(
                            cart.map((x, j) =>
                              i === j
                                ? {
                                    ...x,
                                    quantity: Math.max(
                                      1,
                                      Number(e.target.value) || 1,
                                    ),
                                  }
                                : x,
                            ),
                          )
                        }
                      />
                      <button
                        className="icon-btn"
                        aria-label={
                          "Remove " + (p?.name || "unavailable product")
                        }
                        onClick={() => setCart(cart.filter((_, j) => j !== i))}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            <Link className="text-link" to="/shop">
              Continue exploring <ArrowUpRight size={16} />
            </Link>
            <div className="coupon-box">
              <h3>A little extra for your game</h3>
              <p>
                {data.settings.demo
                  ? "Try DEMO10 for a sample 10% discount on orders over Rs. 1,000."
                  : "Have a promo code? Apply it here."}
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setCoupon(input.trim().toUpperCase());
                }}
              >
                <input
                  aria-label="Promo code"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Promo code"
                />
                <Button className="dark">Apply</Button>
                {coupon && (
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => {
                      setInput("");
                      setCoupon("");
                    }}
                  >
                    Remove
                  </button>
                )}
              </form>
            </div>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
          </div>
          <Summary quote={quote}>
            <Button
              className="full"
              to={quote ? "/checkout" : undefined}
              disabled={!quote}
            >
              Continue to checkout
              <ArrowRight size={17} />
            </Button>
            <Button
              className="outline full"
              disabled={!quote}
              onClick={() => setWa(true)}
            >
              <MessageCircle size={18} />
              Order via WhatsApp
            </Button>
          </Summary>
        </div>
      )}
      {wa && (
        <WhatsApp items={cart} coupon={coupon} onClose={() => setWa(false)} />
      )}
    </div>
  );
}
export function CustomerFields({ optional = false, initial = {} }: any) {
  const { data } = useStore();
  return (
    <div className="form-grid">
      <Field
        label={"Full name" + (optional ? "" : " *")}
        name="name"
        defaultValue={initial.name || ""}
        required={!optional}
        autoComplete="name"
        maxLength={120}
      />
      <Field
        label={"Phone" + (optional ? "" : " *")}
        name="phone"
        type="tel"
        required={!optional}
        pattern="[+0-9 ()-]{9,20}"
        autoComplete="tel"
        maxLength={20}
      />
      <Field
        label="Email (optional)"
        name="email"
        type="email"
        autoComplete="email"
      />
      <Field label={"District" + (optional ? "" : " *")}>
        <select name="district" required={!optional} defaultValue="">
          <option value="">Select your district</option>
          {data.districts.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </Field>
      <Field
        label={"Town" + (optional ? "" : " *")}
        name="town"
        required={!optional}
        autoComplete="address-level2"
        maxLength={100}
      />
      <Field
        label={"Delivery address" + (optional ? "" : " *")}
        name="address"
        required={!optional}
        autoComplete="street-address"
        minLength={optional ? 0 : 5}
        maxLength={500}
      />
      <label className="field full-field">
        <span>Order notes (optional)</span>
        <textarea
          name="notes"
          rows={3}
          maxLength={2000}
          placeholder="Anything you’d like us to know?"
        />
      </label>
    </div>
  );
}
export function Checkout() {
  const { data, cart, setCart, user, refresh } = useStore();
  const [quote, setQuote] = useState<any>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [district, setDistrict] = useState("");
  const navigate = useNavigate(),
    key = useRef(crypto.randomUUID());
  const coupon = sessionStorage.getItem("stepon-coupon") || "";
  useEffect(() => {
    let valid = true;
    setQuote(null);
    if (cart.length)
      api("/cart/quote", "POST", { items: cart, coupon, district })
        .then((q) => {
          if (valid) {
            setQuote(q);
            setError("");
          }
        })
        .catch((e) => {
          if (valid) setError(e.message);
        });
    return () => {
      valid = false;
    };
  }, [cart, district]);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const fd = new FormData(e.currentTarget),
      customer = Object.fromEntries(fd);
    try {
      const order = await api("/orders", "POST", {
        items: cart,
        coupon,
        customer,
        idempotency: key.current,
      });
      localStorage.setItem("stepon-order-" + order.id, order.accessToken);
      setCart([]);
      sessionStorage.removeItem("stepon-coupon");
      await refresh();
      navigate("/order/" + order.id);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (!cart.length) return <Empty title="Add something to your kit first." />;
  return (
    <div className="page-wrap">
      <PageTitle
        title="LET’S GET YOU GAME READY."
        text="Guest checkout · Your order is a request, awaiting shop confirmation."
      />
      <form
        className="checkout-layout"
        onSubmit={submit}
        onChange={(e) => {
          const t = e.target as unknown as HTMLInputElement;
          if (t.name === "district") setDistrict(t.value);
        }}
      >
        <div>
          <h2>01. Your delivery details</h2>
          <CustomerFields initial={user || {}} />
          <h2 className="form-section-title">02. How would you like to pay?</h2>
          <div className="payments">
            {data.settings.payments.map((p) => (
              <label key={p.id} className={!p.enabled ? "unavailable" : ""}>
                <input
                  type="radio"
                  name="payment"
                  value={p.id}
                  required
                  disabled={!p.enabled || !p.offline}
                  defaultChecked={p.id === "cod" && p.enabled}
                />
                <div>
                  <strong>{p.name}</strong>
                  <small>
                    {p.enabled && p.offline
                      ? p.description
                      : "Coming soon · Not connected"}
                  </small>
                </div>
                {(!p.enabled || !p.offline) && <span>Unavailable</span>}
              </label>
            ))}
          </div>
          <label className="checkbox">
            <input type="checkbox" required />I understand this is an order
            request and the shop must confirm availability, delivery and
            payment.
          </label>
          {data.settings.demo && (
            <p className="notice">
              Private demo: sample products and prices. No payment is processed.
            </p>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </div>
        <Summary quote={quote}>
          {quote?.items.map((i) => (
            <div className="summary-line" key={i.productId + i.variantId}>
              <span>
                {i.quantity} × {i.name}
                <small>{i.variant}</small>
              </span>
              <span>{money(i.total)}</span>
            </div>
          ))}
          <Button className="full" disabled={!quote || busy}>
            {busy ? "Submitting…" : "Submit order request"}
            <ArrowRight size={17} />
          </Button>
          <p className="muted">
            Your information is saved for this request. It is only shared to
            WhatsApp if you choose to open a reviewed message.
          </p>
          <Link to="/privacy" className="text-link">
            Privacy information
          </Link>
        </Summary>
      </form>
    </div>
  );
}
export function WhatsApp({ items, coupon = "", onClose }: any) {
  const { data, setToast } = useStore();
  const [preview, setPreview] = useState<any>(null),
    [error, setError] = useState(""),
    [details, setDetails] = useState(false),
    [busy, setBusy] = useState(false);
  async function prepare(e: any) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const all = Object.fromEntries(new FormData(e.currentTarget));
    const { email, ...customer } = all;
    try {
      setPreview(
        await api("/whatsapp/preview", "POST", {
          items,
          coupon,
          district: details ? customer.district : undefined,
          customer: details ? customer : {},
        }),
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title="Your game. One conversation." onClose={onClose}>
      <p>
        Review your complete order message before opening WhatsApp. Nothing is
        sent automatically.
      </p>
      {!preview ? (
        <form onSubmit={prepare}>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={details}
              onChange={(e) => setDetails(e.target.checked)}
            />
            Include my contact and delivery details in the message
          </label>
          {details && (
            <>
              <CustomerFields optional />
              <Field label="Payment preference">
                <select name="payment">
                  <option value="">To be confirmed</option>
                  {data.settings.payments
                    .filter((p) => p.enabled && p.offline)
                    .map((p) => (
                      <option value={p.id} key={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
              </Field>
            </>
          )}
          <Button className="full" disabled={busy}>
            {busy ? "Preparing…" : "Preview WhatsApp message"}
            <ArrowRight size={16} />
          </Button>
        </form>
      ) : (
        <>
          <pre className="message-preview">{preview.message}</pre>
          <p className="muted">
            Recipient: +{data.settings.whatsapp}. This remains an inquiry until
            the shop confirms it.
          </p>
          <div className="actions">
            {preview.url.length < 7500 ? (
              <a
                className="btn whatsapp"
                href={preview.url}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={18} />
                Open WhatsApp
              </a>
            ) : (
              <a
                className="btn whatsapp"
                href={"https://wa.me/" + data.settings.whatsapp}
                target="_blank"
                rel="noreferrer"
              >
                Open WhatsApp to paste
              </a>
            )}
            <Button
              className="outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(preview.message);
                  setToast("Order summary copied.");
                } catch {
                  setToast("Select the message above and copy it manually.");
                }
              }}
            >
              <Copy size={17} />
              Copy summary
            </Button>
            <button className="link-button" onClick={() => setPreview(null)}>
              Edit details
            </button>
          </div>
          {preview.url.length >= 7500 && (
            <p>
              Copy your summary and paste it into WhatsApp. This order is too
              long for a reliable direct link.
            </p>
          )}
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  );
}
export function Order() {
  const { id } = useParams(),
    { data, setToast } = useStore();
  const [order, setOrder] = useState<any>(null),
    [error, setError] = useState(""),
    [share, setShare] = useState(false);
  useEffect(() => {
    fetch("/api/orders/" + id, {
      headers: {
        "X-Order-Token": localStorage.getItem("stepon-order-" + id) || "",
      },
    })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw Error(d.error);
        setOrder(d);
      })
      .catch((e) => setError(e.message));
  }, [id]);
  if (error)
    return (
      <Empty
        title="We couldn’t open this order."
        text={error}
        to="/track"
        label="Track with your access key"
      />
    );
  if (!order) return <div className="loading">Loading your request…</div>;
  return (
    <div className="page-wrap order-page">
      <div className="order-check">
        <Check />
      </div>
      <PageTitle
        title="YOU’RE ONE STEP CLOSER."
        text="Your order request is saved. The shop still needs to confirm availability, delivery and payment."
      />
      <p className="order-reference">{order.id}</p>
      <div className="status-chips">
        <span>Order: {order.status}</span>
        <span>Payment: {order.paymentStatus}</span>
        {order.demo && <span>Demo request</span>}
      </div>
      <p>Keep this reference and your private access key for tracking.</p>
      <details>
        <summary>Show private tracking key</summary>
        <code className="tracking-key">
          {localStorage.getItem("stepon-order-" + id) ||
            "Use your signed-in account to view this order."}
        </code>
      </details>
      <div className="checkout-layout">
        <div>
          <h2>Your requested gear</h2>
          {order.items.map((i) => (
            <div className="order-line" key={i.productId + i.variantId}>
              <div>
                <strong>{i.name}</strong>
                <p>
                  {i.sku} · {i.variant} · Qty {i.quantity}
                </p>
              </div>
              <strong>{money(i.total)}</strong>
            </div>
          ))}
          <h3>Delivery details</h3>
          <p>
            {order.customer.name}
            <br />
            {order.customer.address}, {order.customer.town},{" "}
            {order.customer.district}
            <br />
            {order.customer.phone}
          </p>
          {order.tracking && <p>Tracking: {order.tracking}</p>}
          <Button className="outline" to="/track">
            Track this request
          </Button>
        </div>
        <Summary quote={order}>
          <Button className="full whatsapp" onClick={() => setShare(true)}>
            <MessageCircle size={18} />
            Review WhatsApp summary
          </Button>
        </Summary>
      </div>
      {share && (
        <Modal title="Review before sharing" onClose={() => setShare(false)}>
          <p>
            This message contains your name, phone and delivery details. Open
            WhatsApp only if you want to share them with Stepon Sports.
          </p>
          <pre className="message-preview">{order.message}</pre>
          <div className="actions">
            <a
              className="btn whatsapp"
              href={
                "https://wa.me/" +
                data.settings.whatsapp +
                (order.message.length < 5000
                  ? "?text=" + encodeURIComponent(order.message)
                  : "")
              }
              target="_blank"
              rel="noreferrer"
            >
              Open WhatsApp
              <ArrowUpRight size={17} />
            </a>
            <Button
              className="outline"
              onClick={() =>
                navigator.clipboard
                  .writeText(order.message)
                  .then(() => setToast("Summary copied."))
                  .catch(() =>
                    setToast("Select and copy the message manually."),
                  )
              }
            >
              <Copy size={16} />
              Copy summary
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
export function Track() {
  const navigate = useNavigate(),
    [error, setError] = useState("");
  return (
    <div className="page-wrap narrow">
      <PageTitle
        title="FOLLOW YOUR GEAR."
        text="Enter your order reference and the private access key from your confirmation."
      />
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            id = String(f.get("id")).trim().toUpperCase(),
            key = String(f.get("key")).trim();
          try {
            const r = await fetch("/api/orders/" + encodeURIComponent(id), {
              headers: { "X-Order-Token": key },
            });
            if (!r.ok) throw Error("Order reference or access key not found.");
            if (key) localStorage.setItem("stepon-order-" + id, key);
            navigate("/order/" + id);
          } catch (e) {
            setError(e.message);
          }
        }}
      >
        <Field
          label="Order reference"
          name="id"
          placeholder="STP-XXXXXXXXXX"
          required
        />
        <Field
          label="Private access key (or sign in to your account)"
          name="key"
          autoComplete="off"
        />
        <Button>
          Track order
          <ArrowRight size={17} />
        </Button>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </form>
    </div>
  );
}
export function InquiryForm({
  type = "contact",
  productId,
  defaultMessage = "",
}: any) {
  const { data } = useStore();
  const [done, setDone] = useState<any>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return done ? (
    <div className="notice success">
      <h3>Request received.</h3>
      <p>Reference: {done.id}. Your inquiry is saved for staff follow-up.</p>
      <a
        className="text-link"
        href={
          "https://wa.me/" +
          data.settings.whatsapp +
          "?text=" +
          encodeURIComponent(
            `Hello Stepon Sports, I have submitted a ${type} inquiry. Reference: ${done.id}. Please help me with my request.`,
          )
        }
        target="_blank"
        rel="noreferrer"
      >
        Continue on WhatsApp <ArrowUpRight size={16} />
      </a>
    </div>
  ) : (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const f = new FormData(e.currentTarget);
        try {
          setDone(
            await api("/inquiries", "POST", {
              ...Object.fromEntries(f),
              type,
              productId,
              consent: true,
            }),
          );
        } catch (e) {
          setError(e.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="form-grid">
        <Field
          label="Full name *"
          name="name"
          required
          minLength={2}
          maxLength={120}
        />
        <Field
          label="Phone *"
          name="phone"
          type="tel"
          required
          minLength={9}
          maxLength={30}
        />
      </div>
      <Field label="Email (optional)" name="email" type="email" />
      <Field
        label={
          type === "bulk"
            ? "Organization, items and quantities *"
            : "Your message *"
        }
      >
        <textarea
          name="message"
          defaultValue={defaultMessage}
          required
          minLength={3}
          maxLength={5000}
          rows={5}
          placeholder={
            type === "bulk"
              ? "School or club name, equipment needed, sizes, quantities and preferred contact time."
              : "How can we help your game?"
          }
        />
      </Field>
      <label className="checkbox">
        <input required type="checkbox" />I agree to be contacted about this
        request.
      </label>
      <Button disabled={busy}>
        {busy ? "Submitting…" : "Send request"}
        <ArrowUpRight size={17} />
      </Button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

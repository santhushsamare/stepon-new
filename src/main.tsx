import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { Provider, useStore } from "./store";
import { Layout } from "./Layout";
import { Home } from "./Home";
import { Shop, Product, Collections, Wishlist, Compare } from "./Shop";
import { Cart, Checkout, Order, Track } from "./Shopping";
import { Account, Contact, ContentPage, Blog, Bulk, Credits } from "./Pages";
import { Admin } from "./Admin";
import { Empty } from "./ui";
import "@fontsource/barlow-condensed/latin-500.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/barlow-condensed/latin-800.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import "./styles.css";
class ErrorBoundary extends React.Component<any, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="page-wrap">
        <h1>Something interrupted the game.</h1>
        <p>Please reload the page. Your saved cart is still on this device.</p>
        <button className="btn" onClick={() => location.reload()}>
          Try again
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
function App() {
  const { data, error, refresh, ready } = useStore();
  if (error)
    return (
      <div className="page-wrap">
        <h1>We couldn’t load the shop.</h1>
        <p role="alert">{error}</p>
        <button className="btn" onClick={refresh}>
          Try again
        </button>
      </div>
    );
  if (!data || !ready)
    return (
      <div className="loading-screen">
        <img src="/logo.svg" width="200" alt="Stepon Sports" />
        <span>Getting your game ready…</span>
      </div>
    );
  return (
    <Routes>
      <Route path="/admin/*" element={<Admin />} />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="sports" element={<Collections />} />
        <Route path="sports/:slug" element={<Shop />} />
        <Route path="brands" element={<Collections brands />} />
        <Route path="brands/:slug" element={<Shop />} />
        <Route path="new-arrivals" element={<Shop />} />
        <Route path="offers" element={<Shop />} />
        <Route path="product/:slug" element={<Product />} />
        <Route path="wishlist" element={<Wishlist />} />
        <Route path="compare" element={<Compare />} />
        <Route path="cart" element={<Cart />} />
        <Route path="checkout" element={<Checkout />} />
        <Route path="order/:id" element={<Order />} />
        <Route path="track" element={<Track />} />
        <Route path="account" element={<Account />} />
        <Route path="contact" element={<Contact />} />
        <Route path="bulk-order" element={<Bulk />} />
        <Route path="blog" element={<Blog />} />
        <Route path="blog/:slug" element={<Blog />} />
        <Route path="credits" element={<Credits />} />
        {["about", "faq", "delivery", "returns", "privacy", "terms"].map(
          (p) => (
            <Route path={p} key={p} element={<ContentPage />} />
          ),
        )}
        <Route
          path="*"
          element={
            <Empty
              title="Out of bounds."
              text="We couldn’t find that page. Let’s get you back in the game."
              to="/"
              label="Back to home"
            />
          }
        />
      </Route>
    </Routes>
  );
}
createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <BrowserRouter>
      <Provider>
        <App />
      </Provider>
    </BrowserRouter>
  </ErrorBoundary>,
);

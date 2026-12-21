import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
} from "react";
export const money = (n: number) =>
  "Rs. " +
  Number(n).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export async function api(url: string, method = "GET", body?: any) {
  const res = await fetch("/api" + url, {
    method,
    headers: { "Content-Type": "application/json", "X-Stepon-Request": "1" },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res
    .json()
    .catch(() => ({ error: "The server could not complete your request." }));
  if (!res.ok) throw Error(data.error || "Request failed");
  return data;
}
function saved(key: string, fallback: any) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") || fallback;
  } catch {
    return fallback;
  }
}
const Context = createContext<any>(null);
export const useStore = () => useContext(Context);
export function Provider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<any>(null),
    [error, setError] = useState(""),
    [user, setUser] = useState<any>(null),
    [cart, setCart] = useState<any[]>(() => saved("stepon-cart", [])),
    [wishlist, setWishlist] = useState<string[]>(() =>
      saved("stepon-wishlist", []),
    ),
    [compare, setCompare] = useState<string[]>([]),
    [toast, setToast] = useState(""),
    [ready, setReady] = useState(false);
  const synced = useRef<string | null>(null);
  const refresh = async () => {
    try {
      setData(await api("/catalog"));
      setError("");
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    refresh();
    api("/auth/me")
      .then((x) => {
        setUser(x.user);
        setReady(true);
      })
      .catch(() => setReady(true));
  }, []);
  useEffect(() => {
    localStorage.setItem("stepon-cart", JSON.stringify(cart));
  }, [cart]);
  useEffect(() => {
    localStorage.setItem("stepon-wishlist", JSON.stringify(wishlist));
  }, [wishlist]);
  useEffect(() => {
    if (!user) {
      synced.current = null;
      return;
    }
    api("/account/saved")
      .then((s) => {
        setCart((c) => (c.length ? c : s.cart || []));
        setWishlist((w) => [...new Set([...w, ...(s.wishlist || [])])]);
        synced.current = user.id;
      })
      .catch(() => {});
  }, [user?.id]);
  useEffect(() => {
    if (user && synced.current === user.id) {
      const t = setTimeout(
        () => api("/account/saved", "PUT", { cart, wishlist }).catch(() => {}),
        400,
      );
      return () => clearTimeout(t);
    }
  }, [cart, wishlist, user]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(""), 4000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  function add(p: any, variantId?: string, quantity = 1) {
    const v =
      p.variants.find((v: any) => v.id === variantId) ||
      p.variants.find((v: any) => v.stock > 0);
    if (!v || v.stock <= 0) {
      setToast("This option is currently out of stock.");
      return;
    }
    const existing = cart.find(
      (i) => i.productId === p.id && i.variantId === v.id,
    );
    if ((existing?.quantity || 0) + quantity > v.stock) {
      setToast("There is not enough stock for that quantity.");
      return;
    }
    setCart((c) =>
      existing
        ? c.map((i) =>
            i === existing ? { ...i, quantity: i.quantity + quantity } : i,
          )
        : [...c, { productId: p.id, variantId: v.id, quantity }],
    );
    setToast("Added to your kit.");
  }
  function wish(id: string) {
    setWishlist((w) =>
      w.includes(id) ? w.filter((x) => x !== id) : [...w, id],
    );
  }
  function toggleCompare(p: any) {
    if (compare.includes(p.id)) {
      setCompare((c) => c.filter((id) => id !== p.id));
      return;
    }
    const first = data.products.find((p) => p.id === compare[0]);
    if (first && first.category !== p.category) {
      setToast("Choose products from the same sport to compare.");
      return;
    }
    if (compare.length >= 3) {
      setToast("Compare up to three products at a time.");
      return;
    }
    setCompare((c) => [...c, p.id]);
    setToast("Added to comparison.");
  }
  return (
    <Context.Provider
      value={{
        data,
        error,
        user,
        setUser,
        cart,
        setCart,
        wishlist,
        wish,
        compare,
        setCompare,
        toggleCompare,
        add,
        toast,
        setToast,
        refresh,
        ready,
      }}
    >
      {children}
      <div className={"toast " + (toast ? "show" : "")} role="status">
        {toast}
      </div>
    </Context.Provider>
  );
}

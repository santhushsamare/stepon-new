import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, MapPin } from "lucide-react";
import { useStore } from "./store";
import { Button, Heading, ProductGrid } from "./ui";
export function Home() {
  const { data } = useStore(),
    { heroes, products, categories, settings: s, content } = data;
  const [index, setIndex] = useState(0);
  const [reducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [visible, setVisible] = useState(!document.hidden);
  const request = useRef(0);
  const slide = heroes[index % heroes.length];
  const collectionSport =
    slide &&
    categories.find(
      (category) =>
        !category.parent && slide.link === "/sports/" + category.slug,
    );
  function change(n: number) {
    if (!heroes.length) return;
    const next = (n + heroes.length) % heroes.length;
    const version = ++request.current;
    const img = new Image();
    img.src = heroes[next].image;
    const commit = () => {
      if (request.current === version) setIndex(next);
    };
    if (img.complete && img.naturalWidth) commit();
    else {
      img.onload = commit;
      img.onerror = () => {};
    }
  }
  useEffect(() => {
    const f = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, []);
  useEffect(() => {
    if (reducedMotion || !visible || heroes.length < 2) return;
    const id = setInterval(() => change(index + 1), 3000);
    return () => clearInterval(id);
  }, [index, reducedMotion, visible, heroes]);
  useEffect(() => {
    if (heroes.length > 1) {
      const t = setTimeout(() => {
        const img = new Image();
        img.src = heroes[(index + 1) % heroes.length].image;
      }, 1500);
      return () => clearTimeout(t);
    }
  }, [index, heroes]);
  const mainCategories = (
    s.homeSports?.length
      ? s.homeSports
          .map((id) => categories.find((c) => c.id === id))
          .filter(Boolean)
      : categories.filter((c) => !c.parent)
  ).slice(0, 6);
  const featuredBrands = (
    s.homeBrands?.length
      ? s.homeBrands
          .map((id) => data.brands.find((b) => b.id === id))
          .filter(Boolean)
      : data.brands.filter((b) => b.id !== "generic")
  ).slice(0, 20);
  const sections: any = {
    sports: (
      <section className="section">
        <Heading
          eyebrow="PICK YOUR PASSION"
          title={s.homeTitle}
          link="Explore all sports"
          to="/sports"
        />
        <div className="sport-grid">
          {mainCategories.map((c, i) => (
            <Link to={"/sports/" + c.slug} className="sport-tile" key={c.id}>
              {c.image && (
                <img
                  src={c.image}
                  srcSet={
                    c.image.endsWith(".webp")
                      ? c.image.replace(".webp", "-small.webp") +
                        " 600w, " +
                        c.image +
                        " 1000w"
                      : undefined
                  }
                  sizes="(max-width: 600px) 45vw, (max-width: 800px) 30vw, 16vw"
                  alt={c.name + " equipment and action"}
                  loading="lazy"
                />
              )}
              <div>
                <h3>{c.name}</h3>
                <span>
                  <ArrowUpRight size={20} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    ),
    featured: (
      <section className="section">
        <Heading
          eyebrow="READY FOR YOUR NEXT SESSION"
          title="FEATURED GEAR"
          link="Shop all gear"
          to="/shop"
        />
        <ProductGrid
          products={products.filter((p) => p.featured).slice(0, 4)}
        />
      </section>
    ),
    collection: collectionSport && (
      <section className="collection-feature">
        <div className="collection-photo">
          <img
            key={slide.id}
            src={slide.image}
            alt={slide.alt}
            loading="lazy"
          />
        </div>
        <div className="collection-copy">
          <p className="eyebrow">{collectionSport.name.toUpperCase()}</p>
          <h2>{s.collectionTitle || "SMALL MARGINS. BIG MOMENTS."}</h2>
          <p>{slide.subtitle}</p>
          <Button to={"/sports/" + collectionSport.slug} className="white">
            Explore {collectionSport.name.toLowerCase()}{" "}
            <ArrowUpRight size={18} />
          </Button>
        </div>
      </section>
    ),
    new: (
      <section className="section">
        <Heading
          eyebrow="A FRESH START"
          title="NEW TO THE LINEUP"
          link="Discover new arrivals"
          to="/new-arrivals"
        />
        <ProductGrid products={products.filter((p) => p.new).slice(0, 4)} />
      </section>
    ),
    brands: (
      <section className="brands-section section">
        <Heading
          eyebrow="EXPLORE YOUR OPTIONS"
          title="NAMES YOU KNOW. GEAR TO DISCOVER."
          link="All brands"
          to="/brands"
        />
        <div className="brand-marquee" aria-label="Sports brands">
          <div className="brand-track">
            {[false, true].map((duplicate) => (
              <div
                className="brand-group"
                key={String(duplicate)}
                aria-hidden={duplicate || undefined}
              >
                {featuredBrands.map((b) => (
                  <Link
                    to={"/brands/" + b.slug}
                    key={b.id}
                    tabIndex={duplicate ? -1 : 0}
                    aria-label={b.name}
                  >
                    {b.logo ? (
                      <img src={b.logo} alt={b.name} width="128" height="64" />
                    ) : (
                      <span>{b.name}</span>
                    )}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>
    ),
    offers: products.some((p) => p.salePrice != null) ? (
      <section className="section offers-section">
        <Heading
          eyebrow={s.demo ? "DEMO OFFERS" : "CURRENT OFFERS"}
          title="MORE GAME. LESS SPEND."
          link="Explore offers"
          to="/offers"
        />
        <ProductGrid
          products={products.filter((p) => p.salePrice != null).slice(0, 4)}
        />
      </section>
    ) : null,
    guides: (
      <section className="section guide-section">
        <Heading
          eyebrow="KNOW YOUR GEAR"
          title="A LITTLE INSIGHT. A BETTER GAME."
          link="The playbook"
          to="/blog"
        />
        <div className="guide-grid">
          {content
            .filter((c) => c.kind === "blog")
            .slice(0, 3)
            .map((c, i) => (
              <Link to={"/blog/" + c.id} className="guide-card" key={c.id}>
                <div>
                  <img src={c.image} alt={c.title} loading="lazy" />
                  <span>GEAR GUIDE · 0{i + 1}</span>
                </div>
                <h3>{c.title}</h3>
                <p>{c.excerpt}</p>
                <span className="text-link">
                  Read the guide <ArrowUpRight size={16} />
                </span>
              </Link>
            ))}
        </div>
      </section>
    ),
    store: (
      <section className="store-section">
        <div>
          <p className="eyebrow red">YOUR LOCAL. YOUR GAME.</p>
          <h2>
            FROM KEGALLE,
            <br />
            WITH SPORT.
          </h2>
          <p>
            Come for the gear. Stay for the conversation.
            <br />
            Visit Stepon Sports and let’s find what you need.
          </p>
          <span className="store-address">
            <MapPin size={18} />
            {s.address}
          </span>
          <div className="actions">
            <a className="btn" href={s.map} target="_blank" rel="noreferrer">
              Find our store <ArrowUpRight size={17} />
            </a>
            <Button className="outline" to="/contact">
              Get in touch
            </Button>
          </div>
        </div>
        <div className="shop-photo">
          <img
            src={s.shopImage}
            alt="Owner-supplied photograph of the Stepon shop sign in Kegalle"
            loading="lazy"
          />
          <span>STEPON SPORTS / KEGALLE, SRI LANKA</span>
        </div>
      </section>
    ),
  };
  return (
    <>
      {slide && (
        <section
          className="hero"
          aria-label="Shop by sport slideshow"
          aria-roledescription="carousel"
        >
          <div
            className="hero-frame"
            key={slide.id}
            style={
              {
                "--crop": slide.position,
                "--mobile-crop": slide.mobilePosition,
              } as any
            }
          >
            <img
              className="hero-image"
              src={slide.image}
              alt={slide.alt}
              fetchPriority="high"
            />
            <div className="hero-shade" />
            <div className="hero-copy">
              <h1>
                {slide.headline}
                <br />
                <em>{slide.word}.</em>
              </h1>
              <p className="hero-subtitle">{slide.subtitle}</p>
              <Button to={slide.link}>
                {slide.cta}
                <ArrowUpRight size={20} />
              </Button>
            </div>
          </div>
        </section>
      )}
      {(s.sections || Object.keys(sections))
        .filter((k) => !s.hiddenSections?.includes(k))
        .map((k) => (
          <React.Fragment key={k}>{sections[k]}</React.Fragment>
        ))}
      <section className="team-banner">
        <div>
          <p className="eyebrow">SCHOOLS. CLUBS. BIG AMBITIONS.</p>
          <h2>ONE TEAM. ALL THE GEAR.</h2>
        </div>
        <Button to="/bulk-order" className="white">
          Request a team quote
          <ArrowUpRight size={18} />
        </Button>
      </section>
    </>
  );
}

import { installBrandCatalogue } from "./brand-catalogue.mjs";
import { db, list, put } from "./db.mjs";
export const districts = [
  "Ampara",
  "Anuradhapura",
  "Badulla",
  "Batticaloa",
  "Colombo",
  "Galle",
  "Gampaha",
  "Hambantota",
  "Jaffna",
  "Kalutara",
  "Kandy",
  "Kegalle",
  "Kilinochchi",
  "Kurunegala",
  "Mannar",
  "Matale",
  "Matara",
  "Monaragala",
  "Mullaitivu",
  "Nuwara Eliya",
  "Polonnaruwa",
  "Puttalam",
  "Ratnapura",
  "Trincomalee",
  "Vavuniya",
];
const sports = [
  ["Cricket", "Bats,Balls,Pads,Gloves,Helmets,Kit bags"],
  ["Badminton", "Rackets,Shuttlecocks,Strings,Grips"],
  ["Football", "Balls,Boots,Shin guards"],
  ["Volleyball", "Balls,Nets,Knee pads"],
  ["Basketball", "Balls,Hoops"],
  ["Tennis", "Rackets,Balls,Grips"],
  ["Table Tennis", "Bats,Balls,Tables"],
  ["Swimming", "Goggles,Caps,Swimwear"],
  ["Fitness & Gym Equipment", "Weights,Mats,Resistance bands,Accessories"],
  ["Boxing", "Gloves,Bags,Wraps"],
  ["Rugby", "Balls,Boots,Protection"],
  ["Athletics", "Training,Track equipment"],
  ["Carrom & Chess", "Carrom,Chess"],
  ["Sportswear", "T-shirts,Shorts,Teamwear"],
  ["Sports Shoes", "Running,Court,Field"],
  ["Sports Accessories", "Bottles,Bags,Socks"],
];
const slugs = [
  "cricket",
  "badminton",
  "football",
  "volleyball",
  "basketball",
  "tennis",
  "table-tennis",
  "swimming",
  "fitness",
  "boxing",
  "rugby",
  "athletics",
  "carrom-chess",
  "sportswear",
  "sports-shoes",
  "accessories",
];
export function seed() {
  if (list("settings").length) return;
  put("settings", {
    id: "site",
    name: "Stepon Sports",
    tagline: "Gear Up. Play On.",
    phone: "+94 77 723 5060",
    landline: "+94 35 222 2733",
    whatsapp: "94777235060",
    address: "783W+7VR, A1, Main Street, Kegalle, Sri Lanka",
    map: "https://www.google.com/maps/search/?api=1&query=783W%2B7VR%2C%20A1%2C%20Kegalle%2C%20Sri%20Lanka",
    demo: true,
    hideDemo: false,
    facebook: "",
    instagram: "",
    tiktok: "",
    logo: "/logo.svg",
    favicon: "/favicon.svg",
    shopImage: "/media/shop/stepon-sign.webp",
    homeTitle: "YOUR SPORT. YOUR NEXT LEVEL.",
    homeIntro:
      "From the first practice to the final whistle. Find your next piece of gear.",
    sections: [
      "sports",
      "featured",
      "collection",
      "new",
      "brands",
      "offers",
      "guides",
      "store",
    ],
    hiddenSections: [],
    shipping: { mode: "manual", fixed: 0, rates: {}, freeThreshold: null },
    payments: [
      {
        id: "cod",
        name: "Cash on Delivery",
        enabled: true,
        offline: true,
        description:
          "Demo order intake; availability requires store confirmation.",
      },
      {
        id: "bank",
        name: "Bank Transfer",
        enabled: false,
        offline: true,
        description: "Bank details to be provided by the owner.",
      },
      ...["Visa / Mastercard", "PayHere", "WEBXPAY", "Koko", "Mintpay"].map(
        (name, i) => ({
          id: "gateway-" + i,
          name,
          enabled: false,
          offline: false,
          description: "Coming soon — provider not connected.",
        }),
      ),
    ],
  });
  sports.forEach(([name, sub], i) => {
    put("categories", {
      id: slugs[i],
      name,
      slug: slugs[i],
      parent: "",
      description: `Explore equipment for ${name.toLowerCase()}.`,
      image: `/media/${["cricket", "badminton", "football", "volleyball", "basketball", "rugby"].includes(slugs[i]) ? "hero" : "products"}/${{ athletics: "shoes", "sports-shoes": "shoes", "carrom-chess": "chess" }[slugs[i]] || slugs[i]}.webp`,
      visible: true,
      order: i,
    });
    sub
      .split(",")
      .forEach((n, j) =>
        put("categories", {
          id: `${slugs[i]}-${j}`,
          name: n,
          slug: `${slugs[i]}-${n.toLowerCase().replaceAll(" ", "-")}`,
          parent: slugs[i],
          image: "",
          description: "",
          visible: true,
          order: j,
        }),
      );
  });
  [
    "Generic demo",
    "Yonex",
    "Li-Ning",
    "Adidas",
    "Nike",
    "SG",
    "SS",
    "Kookaburra",
    "Wilson",
    "Gray-Nicolls",
    "Molten",
  ].forEach((name, i) =>
    put("brands", {
      id: i ? "brand-" + i : "generic",
      name,
      slug: name.toLowerCase().replaceAll(" ", "-"),
      visible: true,
      confirmed: i === 0,
      description: i
        ? "Suggested catalogue brand. Availability has not been confirmed by Stepon."
        : "Generic sample equipment for exploring the demo.",
    }),
  );
  const products = [
    [
      "Cricket practice set",
      "cricket",
      "cricket",
      12500,
      10500,
      ["Full size", "Junior"],
    ],
    [
      "Badminton racket & shuttle set",
      "badminton",
      "badminton",
      6900,
      null,
      ["Standard", "Junior"],
    ],
    [
      "Training football",
      "football",
      "football",
      4500,
      3900,
      ["Size 5", "Size 4"],
    ],
    [
      "Indoor volleyball",
      "volleyball",
      "volleyball",
      5800,
      null,
      ["Size 5", "Size 4"],
    ],
    [
      "Court basketball",
      "basketball",
      "basketball",
      6200,
      null,
      ["Size 7", "Size 6"],
    ],
    ["Tennis racket set", "tennis", "tennis", 9800, null, ["Adult", "Junior"]],
    [
      "Table tennis starter set",
      "table-tennis",
      "table-tennis",
      3600,
      null,
      ["Pair", "Single"],
    ],
    [
      "Swimming goggles & cap",
      "swimming",
      "swimming",
      2900,
      null,
      ["Adult", "Junior"],
    ],
    [
      "Hex dumbbell pair",
      "fitness",
      "fitness",
      8500,
      7600,
      ["Light", "Medium"],
    ],
    [
      "Training boxing gloves",
      "boxing",
      "boxing",
      7900,
      null,
      ["12 oz", "14 oz"],
    ],
    ["Practice rugby ball", "rugby", "rugby", 5400, null, ["Size 5", "Size 4"]],
    [
      "Track training shoes",
      "athletics",
      "shoes",
      8900,
      null,
      ["EU 40", "EU 42"],
    ],
    [
      "Wooden chess set",
      "carrom-chess",
      "chess",
      4900,
      null,
      ["Standard", "Compact"],
    ],
    [
      "Everyday white tee",
      "sportswear",
      "sportswear",
      2500,
      null,
      ["M", "L", "XL"],
    ],
    [
      "Everyday running shoes",
      "sports-shoes",
      "shoes",
      9500,
      null,
      ["EU 40", "EU 42", "EU 44"],
    ],
    [
      "Court water bottle",
      "accessories",
      "accessories",
      1800,
      null,
      ["Standard"],
    ],
    [
      "Practice shuttlecock",
      "badminton",
      "shuttlecock",
      950,
      null,
      ["Single", "Pair"],
    ],
  ];
  products.forEach(([name, category, img, price, salePrice, variants], i) =>
    put("products", {
      id: `demo-${i + 1}`,
      name,
      slug: name.toLowerCase().replaceAll(" & ", "-").replaceAll(" ", "-"),
      sku: `DEMO-${String(i + 1).padStart(3, "0")}`,
      category,
      subcategory: `${category}-0`,
      brand: "generic",
      price,
      salePrice,
      description:
        "Clearly labeled sample equipment for trying the Stepon shopping experience. Price, options and stock are demonstration data, not a confirmed offer. This licensed photograph illustrates the general equipment type; exact materials, included items and appearance must be confirmed with the shop.",
      specifications: {
        Catalogue: "Demonstration only",
        Photography: "Licensed generic equipment photograph",
        Use: "Practice / recreation",
      },
      variants: variants.map((label, j) => ({
        id: `v${j + 1}`,
        label,
        stock: i === 16 ? 0 : j === 1 ? 3 : 12,
        priceAdjustment: 0,
      })),
      images: [
        {
          url: `/media/products/${img}.webp`,
          alt: name + " — generic sample photograph",
        },
      ],
      featured: i < 4,
      new: i >= 4 && i < 9,
      published: true,
      demo: true,
      related: [],
      seoTitle: name,
      seoDescription: "Explore sample sports equipment at Stepon Sports.",
      created: new Date(Date.now() - i * 3600000).toISOString(),
    }),
  );
  [
    "cricket",
    "volleyball",
    "football",
    "rugby",
    "badminton",
    "basketball",
  ].forEach((sport, i) =>
    put("heroes", {
      id: sport,
      word: sport.toUpperCase(),
      eyebrow: "FOR THE LOVE OF THE GAME",
      headline: "GEAR UP FOR",
      subtitle: [
        "Find the gear for every innings.",
        "Own every serve, spike and rally.",
        "Take your game to the next level.",
        "Built for every battle on the field.",
        "Precision in every shot.",
        "Bring your best to the court.",
      ][i],
      image: `/media/hero/${sport}.webp`,
      alt: `Real ${sport} players in action`,
      cta: "Shop " + sport,
      link: `/sports/${sport}`,
      position: sport === "cricket" ? "65% 0%" : "60% 50%",
      mobilePosition: sport === "cricket" ? "60% 50%" : "50% 50%",
      visible: true,
      order: i,
    }),
  );
  const articles = [
    [
      "choosing-a-cricket-bat",
      "Find your feel: choosing a cricket bat",
      "cricket",
      "A comfortable bat starts with the right size and pickup.",
      "Start with a bat you can hold comfortably in your normal stance. A bat that is too long can make your stance awkward; a bat that feels too heavy can make controlled swings difficult.\n\nTry several sizes and compare how each feels through a gentle, controlled swing. Pickup depends on weight distribution as well as the number on a scale.\n\nAsk which type of ball the bat is intended for. Tennis-ball and hard-ball cricket can require different equipment. Check the manufacturer’s preparation and maintenance instructions, including any knocking-in requirements.\n\nFor juniors, ask a coach to assess fit. Bring your normal gloves when trying handles, and confirm the exact model and specifications before purchasing.",
    ],
    [
      "badminton-racket-basics",
      "A better starting point for your next racket",
      "badminton",
      "Weight, balance and grip — without the jargon.",
      "A racket should feel comfortable in your hand and manageable through a full swing. Weight, balance and grip size influence feel; no single specification is best for everyone.\n\nTry gripping the handle without squeezing excessively. An overgrip can change the feel, but it also adds weight. Ask about the manufacturer’s recommended string tension range and do not exceed it.\n\nBeginners often benefit from prioritizing comfort and control. Compare rackets in person if possible and ask your coach what suits your playing style.",
    ],
    [
      "care-for-your-gear",
      "Small habits. More time in the game.",
      "basketball",
      "A simple routine for looking after your equipment.",
      "After practice, wipe off dirt and allow equipment to dry naturally in a ventilated area. Avoid leaving damp gear zipped in a bag.\n\nKeep balls away from sharp objects and check the manufacturer’s inflation guidance. Use an appropriate needle and pump; do not guess pressure.\n\nFollow the care label on sportswear and shoes. Check laces, grips, seams and protective equipment regularly for wear. Replace damaged protective gear and ask the shop about product-specific care.",
    ],
  ];
  articles.forEach(([id, title, img, excerpt, body], i) =>
    put("content", {
      id,
      kind: "blog",
      title,
      excerpt,
      body,
      image: `/media/hero/${img}.webp`,
      published: true,
      order: i,
    }),
  );
  for (const id of ["delivery", "returns", "privacy", "terms"])
    put("content", {
      id,
      kind: "policy",
      title: {
        delivery: "Delivery information",
        returns: "Returns & exchanges",
        privacy: "Privacy information",
        terms: "Terms of use",
      }[id],
      excerpt: "Draft — pending owner approval",
      body: {
        delivery:
          "Island-wide delivery in Sri Lanka is available. Charges and delivery timing are to be confirmed by the shop before an order is accepted. No fixed delivery promise is made in this demo.",
        returns:
          "The owner has not yet supplied an approved returns or exchange policy. Contact the shop before ordering to confirm the terms that apply. This page does not promise a return window or warranty.",
        privacy:
          "This local demo stores account details, order requests and inquiries in its local database. Passwords are hashed. A WhatsApp link shares the message shown in your preview only when you choose to open it. No card details are collected. The owner must approve a complete privacy notice and retention process before public launch.",
        terms:
          "This is a private functional demo. Sample prices, inventory and offers are not confirmed commercial offers. An order submission is a request, not payment or shop acceptance. Final availability, payment and delivery must be confirmed by the shop.",
      }[id],
      published: true,
    });
  put("content", {
    id: "about",
    kind: "page",
    title: "Rooted in Kegalle. Ready for your game.",
    body: "Stepon Sports is a physical sports shop on the A1 in Kegalle, Sri Lanka. Visit the shop, call us, or start a WhatsApp conversation about the equipment you need.\n\nFrom a new sport to the next practice session, we make it simple to explore gear and ask for help. Our online catalogue is currently a demo while the owner confirms products and availability.",
    published: true,
  });
  put("content", {
    id: "faq",
    kind: "page",
    title: "A little help before you play.",
    body: "Can I order through WhatsApp?\nYes. Add items to your cart and review the full message before opening WhatsApp.\n\nDo you deliver outside Kegalle?\nIsland-wide delivery is available. Fees and timing need confirmation.\n\nAre online payments connected?\nNo. Payment gateways are unavailable in this demo. Order requests await manual confirmation.\n\nAre demo products available to buy?\nSample stock and prices are for testing. Ask the shop about real availability.",
    published: true,
  });
  put("coupons", {
    id: "demo10",
    code: "DEMO10",
    type: "percent",
    value: 10,
    min: 1000,
    enabled: true,
    demo: true,
    expires: "2030-12-31",
    limit: 100,
    used: 0,
  });
}
seed();
installBrandCatalogue();
if (process.argv[1]?.endsWith("seed.mjs"))
  console.log("Demo seed ready (existing data preserved).");

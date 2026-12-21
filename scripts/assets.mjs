import fs from "node:fs/promises";
import sharp from "sharp";
const photos = [
  [
    "hero/cricket",
    3800541,
    "men-playing-cricket",
    "Patrick Case",
    "Batsman playing a shot with wicketkeeper behind",
  ],
  [
    "hero/volleyball",
    6203564,
    "volleyball-players-spiking-a-ball-through-blockers",
    "Pavel Danilyuk",
    "Volleyball players contesting a ball at the net",
  ],
  [
    "hero/football",
    32285199,
    "intense-soccer-match-with-players-in-action",
    "Franco Monsalvo",
    "Football players challenging for the ball",
  ],
  [
    "hero/rugby",
    3781296,
    "group-of-men-playing-rugby",
    "Patrick Case",
    "Rugby players competing on a grass field",
  ],
  [
    "hero/badminton",
    8713604,
    "a-man-playing-badminton",
    "Luthfi Ali Qodri",
    "Badminton player preparing a shot on an indoor court",
  ],
  [
    "hero/basketball",
    2304351,
    "basketball-players-in-a-game",
    "Muhammad-Taha Ibrahim",
    "Players in an outdoor basketball game",
  ],
  [
    "products/cricket",
    20652481,
    "cricket-bat-and-ball",
    "Imtiaz Ahmed",
    "Cricket bat, red ball and stumps",
  ],
  [
    "products/badminton",
    6307231,
    "badminton-rackets-and-shuttlecocks-on-a-white-background",
    "Lisa A",
    "Two blue badminton rackets and shuttlecocks on white",
  ],
  [
    "products/shuttlecock",
    8476139,
    "close-up-shot-of-a-shuttlecock-on-a-racket",
    "Amit Rai",
    "White shuttlecock resting on a racket",
  ],
  [
    "products/volleyball",
    10350367,
    "volleyballs-on-the-floor",
    "cottonbro studio",
    "Volleyballs on an indoor court",
  ],
  [
    "products/football",
    37234016,
    "soccer-ball-on-green-field-close-up",
    "Hasnain Ali",
    "Football resting on a grass field",
  ],
  [
    "products/basketball",
    8693573,
    "ball-on-basketball-court",
    "Yaroslav Shuraev",
    "Basketball on a sunlit court",
  ],
  [
    "products/tennis",
    2618794,
    "orange-tennis-racket-beside-green-tennis-ball",
    "Ingo Joseph",
    "Tennis racket and ball on a court",
  ],
  [
    "products/table-tennis",
    17619318,
    "table-tennis-rackets-and-balls",
    "Rasit Tunca",
    "Table tennis paddles and balls",
  ],
  [
    "products/swimming",
    8028456,
    "close-up-photo-of-swimming-goggles",
    "SHVETS production",
    "White swimming goggles with blue swim cap",
  ],
  [
    "products/fitness",
    15713034,
    "close-up-of-weights",
    "Nicolás Rueda",
    "Black hex dumbbells on concrete",
  ],
  [
    "products/boxing",
    6296107,
    "close-up-shot-of-boxing-gloves",
    "Pavel Danilyuk",
    "Red and black boxing gloves hanging in a gym",
  ],
  [
    "products/rugby",
    16566965,
    "rugby-ball-on-grass-pitch",
    "Pablo Hsm",
    "Rugby ball on grass",
  ],
  [
    "products/shoes",
    7880188,
    "shoes-on-the-grass",
    "MART PRODUCTION",
    "Running shoes and water bottle on grass",
  ],
  [
    "products/chess",
    6114954,
    "chess-pieces-on-chess-board",
    "Vlada Karpovich",
    "Wooden chess board and chess pieces",
  ],
  [
    "products/sportswear",
    8498700,
    "man-in-a-white-crew-neck-shirt-smiling-while-looking-at-the-camera",
    "Ivan S",
    "Plain white crew-neck t-shirt worn by a model",
  ],
  [
    "products/accessories",
    5069203,
    "bottle-of-water-on-sport-ground",
    "Anna Shvets",
    "Orange sports water bottle on a blue court",
  ],
];
await fs.mkdir("public/media", { recursive: true });
for (let i = 0; i < photos.length; i += 4)
  await Promise.all(
    photos.slice(i, i + 4).map(async ([name, id]) => {
      const dir = `public/media/${name.split("/")[0]}`;
      await fs.mkdir(dir, { recursive: true });
      if (
        await fs
          .access(`public/media/${name}.webp`)
          .then(() => true)
          .catch(() => false)
      )
        return;
      const res = await fetch(
        `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${name.startsWith("hero") ? 1800 : 1000}`,
      );
      if (!res.ok) throw Error(`Photo ${id}: ${res.status}`);
      const bytes = Buffer.from(await res.arrayBuffer());
      await sharp(bytes)
        .resize({
          width: name.startsWith("hero") ? 1800 : 1000,
          withoutEnlargement: true,
        })
        .webp({ quality: 82 })
        .toFile(`public/media/${name}.webp`);
      await sharp(bytes)
        .resize({ width: 600, withoutEnlargement: true })
        .webp({ quality: 78 })
        .toFile(`public/media/${name}-small.webp`);
      console.log(`Saved ${name}`);
    }),
  );
const credits = photos.map(([name, id, slug, author, alt]) => ({
  file: `/media/${name}.webp`,
  responsiveFile: `/media/${name}-small.webp`,
  source: `https://www.pexels.com/photo/${slug}-${id}/`,
  author,
  license: "Pexels License",
  licenseURL: "https://www.pexels.com/license/",
  alt,
  verified: "2026-12-19",
  restrictions:
    "No implied endorsement. Generic demo illustration only; not evidence of actual stock. No resale as standalone images.",
}));
credits.push({
  file: "/media/shop/stepon-sign.webp",
  source: "Owner-supplied signboard reference",
  author: "Owner supplied",
  license:
    "Supplied for this website by requester; owner to confirm underlying rights",
  alt: "Stepon shop sign in Kegalle",
});
await fs.writeFile(
  "public/asset-credits.json",
  JSON.stringify(credits, null, 2),
);
await fs.writeFile(
  "ASSET_CREDITS.md",
  "# Photography credits\n\nIndividual Pexels photo pages were inspected for their free-use license. Local files are resized WebP photographs, with 600px companions. No AI images are used. Athletes and brands do not endorse Stepon. Generic demo imagery is not actual shop stock. Exact owner catalogue images must replace demo photos at launch.\n\n" +
    credits
      .map((c) => `- **${c.file}** — ${c.author}. ${c.source}. ${c.license}.`)
      .join("\n") +
    "\n\nFonts: Barlow Condensed and Inter, SIL Open Font License, installed from Fontsource. License copies are in public/fonts.\n",
);

import type { Locale } from "@/lib/i18n";

type Pair = [string, string];
type Quad = [string, string, string, string];

export type SolutionCopy = {
  title: string;
  problem?: string;
  result: string;
  options?: Pair[];
};

export type Copy = {
  meta: { title: string; description: string };
  nav: {
    solutions: string;
    how: string;
    pricing: string;
    faq: string;
    quote: string;
    language: string;
  };
  hero: {
    start: string;
    scroll: string;
    controls: string;
    keys: {
      move: string;
      look: string;
      jump: string;
      measure: string;
      clearMeasurements: string;
      zoom: string;
      fullscreen: string;
    };
  };
  statement: { line1: string; line2: string; body: string; seeHow: string };
  facts: string[];
  compare: { title: string; columns: [string, string, string]; rows: Quad[] };
  solutions: {
    title: string;
    titleGold: string;
    problem: string;
    result: string;
    comingSoon: string;
    openDemo: string;
    tryDemo: string;
    alsoSuits: string;
    also: string[];
    items: SolutionCopy[];
  };
  uses: { comingOutSoon: string; items: { title: string }[] };
  estate: {
    kicker: string;
    title: string;
    titleGold: string;
    lede: string;
    items: Pair[];
    suitable: string;
    suitableBody: string;
  };
  how: { title: string; steps: Pair[] };
  pricing: {
    eyebrow: string;
    title: string;
    titleGold: string;
    from: string;
    lede: string;
    affects: string;
    affectsItems: string[];
    get: string;
    gets: string[];
    cta: string;
  };
  faq: { title: string; items: Pair[] };
  form: {
    title: string;
    lead: string;
    name: string;
    email: string;
    website: string;
    websitePlaceholder: string;
    type: string;
    select: string;
    types: string[];
    city: string;
    size: string;
    rooms: string;
    when: string;
    whenOptions: string[];
    message: string;
    submit: string;
    sending: string;
    thanks: string;
    errName: string;
    errEmail: string;
    errEmailInvalid: string;
    errCity: string;
    errSend: string;
    privacy: string;
    privacyLink: string;
  };
  close: { line: string; gold: string };
  footer: {
    fine: string;
    explore: string;
    missionTitle: string;
    mission: string;
    visionTitle: string;
    vision: string;
  };
};

const en: Copy = {
  meta: {
    title: "Shap3D - Walk-through 3D spaces for your website",
    description:
      "Shap3D scans your real room on site and delivers a walkable 3D space for your website. Not 360, not Matterport. One-time fee, no monthly subscription.",
  },
  nav: {
    solutions: "Solutions",
    how: "How it works",
    pricing: "Pricing",
    faq: "FAQ",
    quote: "Contact us",
    language: "Language",
  },
  hero: {
    start: "Click to start",
    scroll: "Scroll down",
    controls: "Viewer controls",
    keys: {
      move: "move",
      look: "look",
      jump: "jump",
      measure: "measure",
      clearMeasurements: "clear measurements",
      zoom: "zoom",
      fullscreen: "fullscreen",
    },
  },
  statement: {
    line1: "This is not 360.",
    line2: "This is 3D.",
    body: "Click the space above and walk. In a 360 photo you jump from point to point. Here you move freely, like in a video game.",
    seeHow: "See how it works",
  },
  facts: [
    "Walk freely",
    "Represents reality",
    "One-time fee, no subscription",
    "Phone, tablet, desktop",
  ],
  compare: {
    title: "Why not photos or 360?",
    columns: ["Shap3D", "Photos", "360 tour"],
    rows: [
      ["Movement", "None", "Jump between points", "Walk freely"],
      ["Feels like being there", "No", "Partly", "Yes"],
      ["Measure in the space", "No", "No", "Yes"],
      ["Monthly fee", "-", "Often", "No"],
      ["Works in VR", "No", "Sometimes", "Yes"],
    ],
  },
  solutions: {
    title: "One scan.",
    titleGold: "Many uses.",
    problem: "Problem",
    result: "Result",
    comingSoon: "Coming soon",
    openDemo: "Open demo",
    tryDemo: "Try Demo",
    alsoSuits: "Also suits",
    also: [
      "Accommodation",
      "Gyms",
      "Private schools",
      "Showrooms",
      "Property sellers and landlords",
      "Wedding venues and manors",
      "Conference centres",
    ],
    items: [
      {
        title: "Real estate",
        problem: "Viewings with people who were never going to buy.",
        result:
          "Buyers walk the home and measure it themselves. The people who come to the viewing are already interested.",
        options: [
          ["Portal", "On-site scan, 1:1 with reality."],
          [
            "Enterprise",
            "We ask for your architect's file, one we can open in Blender.",
          ],
        ],
      },
      {
        title: "Venues",
        problem: "Organisers travel to see a hall before they book.",
        result:
          "They walk around, measure and plan the layout without travelling.",
        options: [
          ["Portal", "On-site scan, 1:1 with reality."],
          ["Enterprise", "We ask for your photos of the space."],
        ],
      },
      {
        title: "Restaurants",
        problem: "Photos don't show what the place is really like.",
        result:
          "Guests walk the room, find a quiet corner and sit at a table to see the view. Group organisers see the hall before they call.",
      },
      {
        title: "Products",
        problem: "A photo doesn't show the size or how it is built.",
        result:
          "Buyers walk the thing you sell, a modular home, a sauna or a single piece, and measure it before they buy.",
      },
      {
        title: "Environment planner",
        result:
          "A client places your products in a 1:1 scan of their room and sees if they fit.",
      },
    ],
  },
  uses: {
    comingOutSoon: "Coming out soon",
    items: [
      { title: "Real Estate" },
      { title: "Venues" },
      { title: "Products" },
      { title: "Restaurants" },
      { title: "Event Planner" },
    ],
  },
  estate: {
    kicker: "For any space",
    title: "Sell faster.",
    titleGold: "Stand out from everyone else.",
    lede: "What Shap3D gives anyone with a space or a product people can walk into: hotels, venues, gyms, schools, showrooms and property.",
    items: [
      [
        "Fewer wasted visits",
        'People who come in person already know the place. No more "it looked different in the photos".',
      ],
      [
        "Better-qualified leads",
        "Whoever gets in touch has already walked through and still wants it.",
      ],
      [
        "Open 24/7",
        "Anyone, anywhere, any time zone can walk in without booking a viewing.",
      ],
      [
        "Stand out from photos and 360",
        "Competitors show pictures. You let people walk in, like in a video game.",
      ],
      [
        "Fewer questions",
        "Size, layout and what is where are already visible, so less back-and-forth email.",
      ],
      [
        "Easy to share",
        "One link. Send it to a partner, boss or friend, and everyone explores the same place before deciding.",
      ],
    ],
    suitable: "Suitable for",
    suitableBody:
      "Hotels & venues · Gyms & schools · Showrooms & display models · Property, including off-plan",
  },
  how: {
    title: "From your space to your website.",
    steps: [
      [
        "Tell us about the space",
        "Send the quote form. We reply with a fixed price for the project.",
      ],
      [
        "We scan on site",
        "About an hour per area. For restaurants we come outside opening hours.",
      ],
      [
        "Processing",
        "The scan becomes a 3D space you can walk through and measure.",
      ],
      [
        "You get the package",
        "The 3D environments, the 3D viewer and a guide for adding it to your website. We can also add it as a separate order.",
      ],
    ],
  },
  pricing: {
    eyebrow: "Pricing",
    title: "One price.",
    titleGold: "Paid once.",
    from: "Contact us for pricing",
    lede: "The price depends on the space. A hotel or a venue with several areas costs more than a single room. Every project gets one fixed price, travel included, paid once. No monthly fee.",
    affects: "What affects the price",
    affectsItems: ["Size of the area", "Number of rooms or spaces", "Location"],
    get: "What you get",
    gets: [
      "Walk-through 3D version of your space",
      "3D viewer for your website",
      "Setup guide. We can also add it as a separate order",
    ],
    cta: "Get your price",
  },
  faq: {
    title: "FAQ",
    items: [
      [
        "How is this different from a 360 tour?",
        "In a 360 tour you jump from photo to photo. With Shap3D you walk freely, like in a video game.",
      ],
      [
        "Is it the same as Matterport?",
        "No. Matterport moves you between fixed points. Shap3D lets you walk anywhere in the space.",
      ],
      ["Is there a monthly fee?", "No. You pay once."],
      [
        "How long does the scan take?",
        "About an hour per area. It depends on the size of the project.",
      ],
      [
        "Do we need to close?",
        "We schedule the scan at a quiet time, for example outside opening hours.",
      ],
      [
        "Can visitors measure the space?",
        "Yes. Measurements in 3D match the real room within 1–3 cm.",
      ],
      [
        "Does it work on phones?",
        "Yes. On phone, tablet, desktop and VR headset.",
      ],
      [
        "Who puts it on my website?",
        "You do. We can also put it on as a separate order.",
      ],
      ["What if the space changes?", "Then it needs a new scan."],
      [
        "Where do you work?",
        "We are based in Estonia and travel for projects. Travel is included in the price.",
      ],
    ],
  },
  form: {
    title: "Interested or have any questions?",
      lead: "We'll reply by email with a price.",
    name: "Name *",
    email: "Work email *",
    website: "Company website",
    websitePlaceholder: "https://",
    type: "Type of business",
    select: "Select…",
    types: [
      "Restaurant",
      "Real estate",
      "Venue / events",
      "Accommodation",
      "Gym",
      "School",
      "Showroom",
      "Other",
    ],
    city: "City *",
    size: "Approximate size in m²",
    rooms: "Number of rooms or spaces",
    when: "When do you need it",
    whenOptions: [
      "As soon as possible",
      "Within a month",
      "In 1–3 months",
      "Just exploring",
    ],
    message: "Message",
    submit: "Contact us",
    sending: "Sending…",
    thanks: "Thanks. We'll reply by email with a price.",
    errName: "Please enter your name.",
    errEmail: "Please enter your work email.",
    errEmailInvalid: "Please enter a valid email.",
    errCity: "Please enter city.",
    errSend: "Couldn't send. Try again, or email us.",
    privacy: "We use your details only to reply to you.",
    privacyLink: "Privacy Policy",
  },
  close: {
    line: "Let your customers",
    gold: "feel what you are offering",
  },
  footer: {
    fine: "Shap3D · Thymos OÜ · Estonia",
    explore: "Explore",
    missionTitle: "Our mission",
    mission:
      "To let anyone step inside a real place before they arrive - by turning physical spaces into accurate 3D worlds people can walk through freely.",
    visionTitle: "Our vision",
    vision:
      "A web where every space worth visiting can be explored as it truly is: to scale, from any device, without a subscription standing in the way.",
  },
};

const et: Copy = {
  meta: {
    title: "Shap3D - sissekäidavad 3D-ruumid sinu kodulehele",
    description:
      "Shap3D skaneerib sinu päris ruumi kohapeal ja annab kodulehele 3D-ruumi, kus saab vabalt ringi käia. Mitte 360, mitte Matterport. Ühekordne tasu, kuutasu pole.",
  },
  nav: {
    solutions: "Lahendused",
    how: "Kuidas see töötab",
    pricing: "Hinnad",
    faq: "KKK",
    quote: "Ole kontaktis",
    language: "Keel",
  },
  hero: {
    start: "Klõpsa, et alustada",
    scroll: "Keri alla",
    controls: "Vaataja juhtnupud",
    keys: {
      move: "liigu",
      look: "vaata",
      jump: "hüppa",
      measure: "mõõda",
      clearMeasurements: "kustuta mõõdud",
      zoom: "suumi",
      fullscreen: "täisekraan",
    },
  },
  statement: {
    line1: "See ei ole 360.",
    line2: "See on 3D.",
    body: "Klõpsa ülal olevale ruumile ja kõnni. 360 fotol hüppad punktist punkti. Siin liigud vabalt nagu videomängus.",
    seeHow: "Vaata, kuidas see töötab",
  },
  facts: [
    "Kõnni vabalt",
    "Vastab tegelikkusele",
    "Ühekordne tasu, kuutasu pole",
    "Telefon, tahvel, arvuti",
  ],
  compare: {
    title: "Miks mitte fotod või 360?",
    columns: ["Shap3D", "Fotod", "360 tuur"],
    rows: [
      ["Liikumine", "Puudub", "Hüpped punktide vahel", "Vaba liikumine"],
      ["Tunne, nagu oleksid kohal", "Ei", "Osaliselt", "Jah"],
      ["Mõõtmine ruumis", "Ei", "Ei", "Jah"],
      ["Kuutasu", "-", "Sageli", "Ei"],
      ["Töötab VR-is", "Ei", "Mõnikord", "Jah"],
    ],
  },
  solutions: {
    title: "Üks skaneering.",
    titleGold: "Palju kasutusi.",
    problem: "Probleem",
    result: "Tulemus",
    comingSoon: "Tulekul",
    openDemo: "Ava demo",
    tryDemo: "Proovi demot",
    alsoSuits: "Sobib ka",
    also: [
      "Majutus",
      "Jõusaalid",
      "Erakoolid",
      "Näidissaalid",
      "Kinnisvara müüjad ja üürileandjad",
      "Pulmapaigad ja mõisad",
      "Konverentsikeskused",
    ],
    items: [
      {
        title: "Kinnisvara",
        problem: "Näitamised inimestele, kes poleks niikuinii ostnud.",
        result:
          "Ostjad käivad kodu läbi ja mõõdavad ise. Näitamisele tulevad juba huvitatud inimesed.",
        options: [
          ["Portal", "Skaneering kohapeal, 1:1 tegelikkusega."],
          ["Enterprise", "Küsime sinu arhitekti faili, mille saame Blenderis avada."],
        ],
      },
      {
        title: "Ürituspaigad",
        problem: "Korraldajad sõidavad saali vaatama enne, kui broneerivad.",
        result:
          "Nad käivad ringi, mõõdavad ja planeerivad paigutuse ilma kohale sõitmata.",
        options: [
          ["Portal", "Skaneering kohapeal, 1:1 tegelikkusega."],
          ["Enterprise", "Küsime sinu fotosid ruumist."],
        ],
      },
      {
        title: "Restoranid",
        problem: "Fotod ei näita, milline koht tegelikult on.",
        result:
          "Külalised käivad saalis ringi, leiavad vaikse nurga ja istuvad laua taha, et vaadet näha. Gruppide korraldajad näevad saali enne helistamist.",
      },
      {
        title: "Tooted",
        problem: "Foto ei näita suurust ega seda, kuidas asi on ehitatud.",
        result:
          "Ostjad käivad läbi selle, mida müüd - moodulmaja, sauna või üksiku eseme - ja mõõdavad seda enne ostu.",
      },
      {
        title: "Ruumiplaneerija",
        result:
          "Klient paigutab sinu tooted oma ruumi 1:1 skaneeringusse ja näeb, kas need mahuvad.",
      },
    ],
  },
  uses: {
    comingOutSoon: "Peagi tulekul",
    items: [
      { title: "Kinnisvara" },
      { title: "Ürituspaigad" },
      { title: "Tooted" },
      { title: "Restoranid" },
      { title: "Ürituste planeerija" },
    ],
  },
  estate: {
    kicker: "Iga ruumi jaoks",
    title: "Müü kiiremini.",
    titleGold: "Eristu kõigist teistest.",
    lede: "Mida Shap3D annab igaühele, kellel on ruum või toode, kuhu saab sisse astuda: hotellid, ürituspaigad, jõusaalid, koolid, näidissaalid ja kinnisvara.",
    items: [
      [
        "Vähem tühje käike",
        "Kohale tulija tunneb kohta juba. Enam ei tule „fotodel nägi teistmoodi välja“.",
      ],
      [
        "Paremini sõelutud huvi",
        "Kes ühendust võtab, on juba läbi käinud ja tahab ikka.",
      ],
      [
        "Avatud 24/7",
        "Igaüks, igal pool ja igas ajavööndis saab sisse astuda, ilma aega broneerimata.",
      ],
      [
        "Eristu fotodest ja 360-st",
        "Konkurendid näitavad pilte. Sina lased inimestel sisse astuda, nagu videomängus.",
      ],
      [
        "Vähem küsimusi",
        "Suurus, paigutus ja mis kus on, on juba näha, nii et kirjavahetust on vähem.",
      ],
      [
        "Lihtne jagada",
        "Üks link. Saada see partnerile, juhile või sõbrale, ja kõik uurivad sama kohta enne otsust.",
      ],
    ],
    suitable: "Sobib",
    suitableBody:
      "Hotellid ja ürituspaigad · Jõusaalid ja koolid · Näidissaalid ja näidistooted · Kinnisvara, ka projekteerimisjärgus",
  },
  how: {
    title: "Sinu ruumist sinu kodulehele.",
    steps: [
      [
        "Räägi meile ruumist",
        "Saada pakkumise vorm. Vastame projekti fikseeritud hinnaga.",
      ],
      [
        "Skaneerime kohapeal",
        "Umbes tund ala kohta. Restoranidesse tuleme väljaspool lahtiolekuaega.",
      ],
      ["Töötlus", "Skaneeringust saab 3D-ruum, kus saab ringi käia ja mõõta."],
      [
        "Saad paketi kätte",
        "3D-keskkonnad, 3D-vaatur ja juhend selle kodulehele lisamiseks. Saame selle ka ise lisada, eraldi tellimusena.",
      ],
    ],
  },
  pricing: {
    eyebrow: "Hinnad",
    title: "Üks hind.",
    titleGold: "Makstakse üks kord.",
    from: "Küsi hinnapakkumist",
    lede: "Hind sõltub ruumist. Hotell või mitme alaga ürituspaik maksab rohkem kui üks tuba. Igal projektil on üks fikseeritud hind, reis sees, makstakse üks kord. Kuutasu pole.",
    affects: "Mis mõjutab hinda",
    affectsItems: ["Ala suurus", "Tubade või ruumide arv", "Asukoht"],
    get: "Mida saad",
    gets: [
      "Sinu ruumi sissekäidav 3D-versioon",
      "3D-vaatur sinu kodulehele",
      "Paigaldusjuhend. Saame lisada ka ise, eraldi tellimusena",
    ],
    cta: "Küsi oma hinda",
  },
  faq: {
    title: "KKK",
    items: [
      [
        "Mille poolest see erineb 360 tuurist?",
        "360 tuuris hüppad fotolt fotole. Shap3D-s kõnnid vabalt nagu videomängus.",
      ],
      [
        "Kas see on sama mis Matterport?",
        "Ei. Matterport viib sind fikseeritud punktide vahel. Shap3D-s saad ruumis kõndida kuhu iganes.",
      ],
      ["Kas on kuutasu?", "Ei. Maksad ühe korra."],
      [
        "Kui kaua skaneerimine võtab?",
        "Umbes tund ala kohta. Sõltub projekti suurusest.",
      ],
      [
        "Kas peame uksed sulgema?",
        "Planeerime skaneerimise vaiksele ajale, näiteks väljapoole lahtiolekuaega.",
      ],
      [
        "Kas külastajad saavad ruumi mõõta?",
        "Jah. 3D-mõõtmised vastavad päris ruumile 1–3 cm täpsusega.",
      ],
      [
        "Kas see töötab telefonis?",
        "Jah. Telefonis, tahvlis, arvutis ja VR-prillides.",
      ],
      [
        "Kes selle mu kodulehele paneb?",
        "Sina paned. Meie saame selle ka panna, eraldi tellimusena.",
      ],
      ["Mis siis, kui ruum muutub?", "Siis on vaja uut skaneeringut."],
      [
        "Kus te töötate?",
        "Asume Eestis ja sõidame projektide juurde kohale. Reis on hinna sees.",
      ],
    ],
  },
  form: {
    title: "Küsi pakkumist",
    lead: "Räägi meile ruumist. Vastame e-postiga ühe fikseeritud hinnaga.",
    name: "Nimi *",
    email: "Töö e-post *",
    website: "Ettevõtte koduleht",
    websitePlaceholder: "https://",
    type: "Tegevusala",
    select: "Vali…",
    types: [
      "Restoran",
      "Kinnisvara",
      "Ürituspaik / üritused",
      "Majutus",
      "Jõusaal",
      "Kool",
      "Näidissaal",
      "Muu",
    ],
    city: "Linn ja riik *",
    size: "Ligikaudne suurus m²",
    rooms: "Tubade või ruumide arv",
    when: "Millal vajad",
    whenOptions: [
      "Nii kiiresti kui võimalik",
      "Kuu jooksul",
      "1–3 kuu jooksul",
      "Lihtsalt uurin",
    ],
    message: "Sõnum",
    submit: "Küsi pakkumist",
    sending: "Saadan…",
    thanks: "Aitäh. Vastame e-postiga ja saadame hinna.",
    errName: "Palun sisesta oma nimi.",
    errEmail: "Palun sisesta oma töö e-post.",
    errEmailInvalid: "Palun sisesta kehtiv e-posti aadress.",
    errCity: "Palun sisesta linn ja riik.",
    errSend:
      "Ei saanud saata. Proovi uuesti või kirjuta meile.",
    privacy: "Kasutame sinu andmeid ainult sulle vastamiseks.",
    privacyLink: "Privaatsuspoliitika",
  },
  close: {
    line: "Lase külalistel oma kohas ringi käia",
    gold: "enne, kui nad broneerivad.",
  },
  footer: {
    fine: "Shap3D · Thymos OÜ · Eesti",
    explore: "Avasta",
    missionTitle: "Meie missioon",
    mission:
      "Võimaldada igaühel astuda päris kohta sisse enne kohale jõudmist - muutes füüsilised ruumid täpseteks 3D-maailmadeks, kus inimesed saavad vabalt ringi käia.",
    visionTitle: "Meie visioon",
    vision:
      "Veeb, kus iga külastamist väärt ruumi saab avastada sellisena, nagu see tegelikult on: õiges mõõtkavas, igast seadmest ja ilma tellimuseta.",
  },
};

const ru: Copy = {
  meta: {
    title: "Shap3D - 3D-пространства для вашего сайта, по которым можно ходить",
    description:
      "Shap3D сканирует ваше реальное помещение на месте и создаёт для сайта 3D-пространство, по которому можно свободно ходить. Не 360, не Matterport. Разовая оплата, без абонентской платы.",
  },
  nav: {
    solutions: "Решения",
    how: "Как это работает",
    pricing: "Цены",
    faq: "Вопросы",
    quote: "Запросить предложение",
    language: "Язык",
  },
  hero: {
    start: "Нажмите, чтобы начать",
    scroll: "Листайте вниз",
    controls: "Управление просмотром",
    keys: {
      move: "движение",
      look: "обзор",
      jump: "прыжок",
      measure: "измерение",
      clearMeasurements: "удалить измерения",
      zoom: "масштаб",
      fullscreen: "полный экран",
    },
  },
  statement: {
    line1: "Это не 360.",
    line2: "Это 3D.",
    body: "Нажмите на пространство выше и пройдитесь. На 360-фото вы прыгаете от точки к точке. Здесь вы двигаетесь свободно, как в видеоигре.",
    seeHow: "Посмотреть, как это работает",
  },
  facts: [
    "Свободное перемещение",
    "Соответствует реальности",
    "Разовая оплата, без подписки",
    "Телефон, планшет, компьютер",
  ],
  compare: {
    title: "Почему не фото и не 360?",
    columns: ["Shap3D", "Фото", "360-тур"],
    rows: [
      ["Перемещение", "Нет", "Прыжки между точками", "Свободная ходьба"],
      ["Ощущение присутствия", "Нет", "Частично", "Да"],
      ["Измерения в пространстве", "Нет", "Нет", "Да"],
      ["Ежемесячная плата", "-", "Часто", "Нет"],
      ["Работает в VR", "Нет", "Иногда", "Да"],
    ],
  },
  solutions: {
    title: "Одно сканирование.",
    titleGold: "Много применений.",
    problem: "Проблема",
    result: "Результат",
    comingSoon: "Скоро",
    openDemo: "Открыть демо",
    tryDemo: "Попробовать демо",
    alsoSuits: "Также подходит для",
    also: [
      "Объекты размещения",
      "Спортзалы",
      "Частные школы",
      "Шоурумы",
      "Продавцы и арендодатели недвижимости",
      "Свадебные площадки и усадьбы",
      "Конференц-центры",
    ],
    items: [
      {
        title: "Недвижимость",
        problem: "Показы для людей, которые и не собирались покупать.",
        result:
          "Покупатели сами проходят по дому и делают замеры. На показ приходят те, кто уже заинтересован.",
        options: [
          ["Portal", "Сканирование на месте, 1:1 с реальностью."],
          [
            "Enterprise",
            "Мы попросим файл вашего архитектора, который можно открыть в Blender.",
          ],
        ],
      },
      {
        title: "Площадки",
        problem: "Организаторы ездят смотреть зал перед бронированием.",
        result:
          "Они осматривают зал, делают замеры и планируют расстановку, никуда не выезжая.",
        options: [
          ["Portal", "Сканирование на месте, 1:1 с реальностью."],
          ["Enterprise", "Мы попросим ваши фотографии помещения."],
        ],
      },
      {
        title: "Рестораны",
        problem: "Фото не показывают, какое это место на самом деле.",
        result:
          "Гости проходят по залу, находят тихий уголок и садятся за стол, чтобы увидеть вид. Организаторы групп видят зал ещё до звонка.",
      },
      {
        title: "Товары",
        problem: "Фото не показывает размер и то, как вещь устроена.",
        result:
          "Покупатели проходят по тому, что вы продаёте - модульному дому, сауне или отдельному предмету - и измеряют это до покупки.",
      },
      {
        title: "Планировщик пространства",
        result:
          "Клиент размещает ваши товары в скане своего помещения в масштабе 1:1 и видит, поместятся ли они.",
      },
    ],
  },
  uses: {
    comingOutSoon: "Скоро выйдет",
    items: [
      { title: "Недвижимость" },
      { title: "Площадки" },
      { title: "Товары" },
      { title: "Рестораны" },
      { title: "Планировщик мероприятий" },
    ],
  },
  estate: {
    kicker: "Для любого пространства",
    title: "Продавайте быстрее.",
    titleGold: "Выделяйтесь среди всех.",
    lede: "Что Shap3D даёт каждому, у кого есть помещение или продукт, в который можно зайти: отели, площадки, залы, школы, шоурумы и недвижимость.",
    items: [
      [
        "Меньше пустых визитов",
        "Кто приходит лично, уже знает место. Больше не будет «на фото выглядело иначе».",
      ],
      [
        "Более готовые обращения",
        "Кто пишет, уже прошёл по пространству и всё равно хочет.",
      ],
      [
        "Открыто 24/7",
        "Любой, откуда угодно и в любом часовом поясе может зайти, не записываясь на показ.",
      ],
      [
        "Не как фото и 360",
        "Конкуренты показывают картинки. Вы даёте пройтись, как в видеоигре.",
      ],
      [
        "Меньше вопросов",
        "Размер, планировка и что где находится уже видно, так что переписки меньше.",
      ],
      [
        "Легко поделиться",
        "Одна ссылка. Отправьте её партнёру, руководителю или другу, и все исследуют одно и то же место, прежде чем решать.",
      ],
    ],
    suitable: "Подходит для",
    suitableBody:
      "Отели и площадки · Залы и школы · Шоурумы и выставочные образцы · Недвижимость, включая проекты на стадии проектирования",
  },
  how: {
    title: "От вашего помещения - до вашего сайта.",
    steps: [
      [
        "Расскажите о помещении",
        "Отправьте форму запроса. Мы ответим фиксированной ценой за проект.",
      ],
      [
        "Сканируем на месте",
        "Около часа на зону. В рестораны приходим в нерабочее время.",
      ],
      [
        "Обработка",
        "Скан превращается в 3D-пространство, по которому можно ходить и делать замеры.",
      ],
      [
        "Вы получаете пакет",
        "3D-пространства, 3D-просмотрщик и инструкция по добавлению на сайт. Можем добавить и мы, отдельным заказом.",
      ],
    ],
  },
  pricing: {
    eyebrow: "Цены",
    title: "Одна цена.",
    titleGold: "Оплата один раз.",
    from: "Цена по запросу",
    lede: "Цена зависит от помещения. Отель или площадка с несколькими зонами стоит дороже, чем одна комната. У каждого проекта одна фиксированная цена, дорога включена, оплата один раз. Без ежемесячной платы.",
    affects: "Что влияет на цену",
    affectsItems: ["Площадь", "Количество комнат или зон", "Местоположение"],
    get: "Что вы получаете",
    gets: [
      "3D-версия вашего помещения, по которой можно ходить",
      "3D-просмотрщик для вашего сайта",
      "Инструкция по установке. Можем добавить и мы, отдельным заказом",
    ],
    cta: "Узнать цену",
  },
  faq: {
    title: "Вопросы и ответы",
    items: [
      [
        "Чем это отличается от 360-тура?",
        "В 360-туре вы прыгаете с фото на фото. В Shap3D вы ходите свободно, как в видеоигре.",
      ],
      [
        "Это то же самое, что Matterport?",
        "Нет. Matterport перемещает вас между фиксированными точками. В Shap3D можно ходить по всему пространству.",
      ],
      ["Есть ли ежемесячная плата?", "Нет. Вы платите один раз."],
      [
        "Сколько длится сканирование?",
        "Около часа на зону. Зависит от размера проекта.",
      ],
      [
        "Нужно ли закрываться?",
        "Мы планируем сканирование на спокойное время, например в нерабочие часы.",
      ],
      [
        "Могут ли посетители измерять помещение?",
        "Да. Измерения в 3D совпадают с реальным помещением с точностью 1–3 см.",
      ],
      [
        "Работает ли это на телефоне?",
        "Да. На телефоне, планшете, компьютере и в VR-шлеме.",
      ],
      [
        "Кто разместит это на моём сайте?",
        "Вы сами. Мы тоже можем разместить, отдельным заказом.",
      ],
      [
        "Что, если помещение изменится?",
        "Тогда понадобится новое сканирование.",
      ],
      [
        "Где вы работаете?",
        "Мы находимся в Эстонии и выезжаем на проекты. Дорога включена в цену.",
      ],
    ],
  },
  form: {
    title: "Запросить предложение",
    lead: "Расскажите о помещении. Мы ответим по email одной фиксированной ценой.",
    name: "Имя *",
    email: "Рабочий email *",
    website: "Сайт компании",
    websitePlaceholder: "https://",
    type: "Тип бизнеса",
    select: "Выберите…",
    types: [
      "Ресторан",
      "Недвижимость",
      "Площадка / мероприятия",
      "Размещение",
      "Спортзал",
      "Школа",
      "Шоурум",
      "Другое",
    ],
    city: "Город и страна *",
    size: "Примерная площадь в м²",
    rooms: "Количество комнат или зон",
    when: "Когда нужно",
    whenOptions: [
      "Как можно скорее",
      "В течение месяца",
      "Через 1–3 месяца",
      "Пока просто изучаю",
    ],
    message: "Сообщение",
    submit: "Запросить предложение",
    sending: "Отправляем…",
    thanks: "Спасибо. Мы ответим по email и пришлём цену.",
    errName: "Пожалуйста, введите имя.",
    errEmail: "Пожалуйста, введите рабочий email.",
    errEmailInvalid: "Пожалуйста, введите корректный email.",
    errCity: "Пожалуйста, введите город и страну.",
    errSend:
      "Не удалось отправить. Попробуйте ещё раз или напишите нам.",
    privacy: "Мы используем ваши данные только для ответа вам.",
    privacyLink: "Политика конфиденциальности",
  },
  close: {
    line: "Пусть гости пройдутся по вашему месту",
    gold: "ещё до бронирования.",
  },
  footer: {
    fine: "Shap3D · Thymos OÜ · Эстония",
    explore: "Разделы",
    missionTitle: "Наша миссия",
    mission:
      "Дать каждому возможность войти в реальное место ещё до приезда - превращая физические пространства в точные 3D-миры, по которым можно свободно ходить.",
    visionTitle: "Наше видение",
    vision:
      "Интернет, где любое место, которое стоит посетить, можно увидеть таким, какое оно есть на самом деле: в реальном масштабе, с любого устройства и без подписки.",
  },
};

export const COPY: Record<Locale, Copy> = { en, et, ru };

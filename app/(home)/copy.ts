import type { Locale } from "@/lib/i18n";

type Pair = [string, string];

export type PageCopy = {
  meta: { title: string; description: string };
  nav: {
    solutions: string;
    how: string;
    faq: string;
    contact: string;
    about: string;
    primary: string;
    language: string;
    menuOpen: string;
    menuClose: string;
  };
  demo: string;
  theme: { toLight: string; toDark: string };
  viewer: {
    try: string;
    fail: string;
    openDemo: string;
    openBelow: string;
    controls: string;
    liveTitle: string;
    mouse: string;
    space: string;
    move: string;
    look: string;
    jump: string;
    measure: string;
    clear: string;
    zoom: string;
    fullscreen: string;
    openInstructions: string;
    closeInstructions: string;
    closeViewer: string;
    /** Shown once, the first time a visitor starts the viewer. */
    walkHint: string;
    measuring: string;
  };
  hero: {
    eyebrow: string;
    titleBefore: string;
    titleEm: string;
    chips: string[];
  };
  park: {
    kicker: string;
    h1: string;
    h1Em: string;
    lead: string;
    sub: string;
    how: string;
  };
  offers: { eyebrow: string; items: Pair[] };
  why: {
    eyebrow: string;
    title: string;
    benefits: Pair[];
    suitable: string;
    suitableBody: string;
  };
  walk: { title: string; body: string };
  how: { title: string; step: string; steps: Pair[] };
  services: {
    title: string;
    portal: { tag: string; line: string; body: string; cta: string };
    lite: { tag: string; line: string; body: string; cta: string };
  };
  faq: { title: string; items: Pair[] };
  close: { line: string; em: string };
  footer: { fine: string; explore: string };
};

const en: PageCopy = {
  meta: {
    title: "Shap3D - Walk-through 3D spaces for real estate",
    description:
      "Shap3D scans your property on site and puts a walk-through 3D version on your listing. Buyers walk freely, like in a video game.",
  },
  nav: {
    solutions: "3D twins",
    how: "How it works",
    faq: "FAQ",
    contact: "Contact us",
    about: "About us",
    primary: "Primary",
    language: "Language",
    menuOpen: "Open menu",
    menuClose: "Close menu",
  },
  demo: "Book a free demo",
  theme: {
    toLight: "Switch to light mode",
    toDark: "Switch to dark mode",
  },
  viewer: {
    try: "Try it out",
    fail: "The 3D viewer could not load here.",
    openDemo: "Open the live 3D demo",
    openBelow: "Open the walkable viewer below",
    controls: "Viewer controls",
    liveTitle: "Shap3D live 3D walkthrough",
    mouse: "mouse",
    space: "space",
    move: "move",
    look: "look",
    jump: "jump",
    measure: "measure",
    clear: "clear measurements",
    zoom: "zoom",
    fullscreen: "fullscreen",
    openInstructions: "open instructions",
    closeInstructions: "close instructions",
    closeViewer: "Close viewer",
    walkHint: "Drag to look around. Tap the floor to walk.",
    measuring: "Measuring active",
  },
  hero: {
    eyebrow: "Digital twins for real estate",
    titleBefore: "Give every listing a",
    titleEm: "competitive edge",
    chips: [
      "Immersive 3D Experience",
      "Cutting-Edge Technology",
      "Simple and Intuitive",
    ],
  },
  park: {
    kicker: "We bring buyers and sellers closer through visual transparency",
    h1: "Stop chasing clicks",
    h1Em: "Start qualifying buyers!",
    lead: "Give prospects the transparency they need to make informed decisions and help your team prioritize higher-intent leads.",
    sub: "We scan your property on site and put a walk-through 3D version on your website. Buyers move freely, like in a video game.",
    how: "See how it works",
  },
  offers: {
    eyebrow: "What Shap3D offers",
    items: [
      [
        "Walk freely",
        "Buyers move through every room at their own pace. They stay on your listing longer and remember it after they leave.",
      ],
      [
        "1:1 with reality",
        "True proportions, light and finishes. Buyers know what they are getting, so fewer drop out after the physical showing.",
      ],
      [
        "One-time fee",
        "Pay once per property. No monthly subscription, so the cost is easy to fold into your listing fee.",
      ],
      [
        "Works on any device",
        "Buyers open the space on phone, tablet, desktop or VR headset, from anywhere, at any hour.",
      ],
    ],
  },
  why: {
    eyebrow: "Why choose Shap3D",
    title: "Standing. Out. Matters.",
    benefits: [
      [
        "Better-qualified leads",
        "Whoever gets in touch has already been inside and still wants it.",
      ],
      [
        "A 24/7 Digital Open House",
        "Anyone, anywhere, in any time zone can walk the home without booking a viewing and get a real feel for the atmosphere. No guide needed.",
      ],
      [
        "Go beyond photos",
        'Competitors show pictures. You let buyers walk in, like in a video game. People who come in person have already walked the home. No more "it looked different in the photos".',
      ],
      [
        "Easy to share",
        "One link. Send it to a partner, co-buyer or friend, and everyone explores the same home before deciding.",
      ],
    ],
    suitable: "Suitable for",
    suitableBody:
      "Residential listings · Commercial property · New developments · Rentals",
  },
  walk: {
    title: "STEP INTO THE REAL THING",
    body: "Take control of a fully interactive 3D scan. Navigate the space, explore every corner, and experience the difference for yourself.",
  },
  how: {
    title: "How it works",
    step: "Step",
    steps: [
      [
        "We create the 3D tour",
        "We scan the space, or use your architect's existing 3D model, and turn it into a walkable 3D space.",
      ],
      [
        "Walk it like you're there",
        "Buyers walk anywhere, look around and stop where they want. No jumping between photo points.",
      ],
      [
        "Measure anything",
        "Distances in the scan match the real room within 1–3 cm. Buyers can check if their furniture fits before they book a viewing.",
      ],
      [
        "Share it or add it to your site",
        "Share a link, embed it with an iframe, or download the 3D package and add it to your own website.",
      ],
    ],
  },
  services: {
    title: "Services",
    portal: {
      tag: "Captured on site",
      line: "Your property. Ready to explore online.",
      body: "We scan your property on site and turn it into an immersive 3D walkthrough. Buyers can explore the space at their own pace and get a feel for its layout, proportions and atmosphere before visiting.",
      cta: "Book a demo",
    },
    lite: {
      tag: "Created from 3D files",
      line: "Let buyers step inside before it's built.",
      body: "We turn your architect's or visualisation studio's existing 3D scene into an interactive online walkthrough. Give buyers a space they can explore themselves, beyond floor plans and still images.",
      cta: "Discuss your project",
    },
  },
  faq: {
    title: "FAQ",
    items: [
      [
        "Why choose 3D?",
        "Because buyers can actually walk through it. With Shap3D you move through the space freely, it feels like being there, and it works in VR. You can measure inside the space within 1–3 cm, and there is no monthly fee. Photos are static, and a 360 tour only jumps between points - often with a monthly fee on top.",
      ],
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
        "About an hour per area. The total depends on the size of the project.",
      ],
      [
        "Do we need to pause viewings for the scan?",
        "No. We scan at a quiet time, for example between viewings.",
      ],
      [
        "Can buyers measure the space?",
        "Yes. Distances match the real room within 1–3 cm.",
      ],
      [
        "Does it work on phones?",
        "Yes. On phone, tablet, desktop and VR headset.",
      ],
      [
        "Who puts it on my website?",
        "We do, or you hand the package to your own developer.",
      ],
      ["What if the space changes?", "Then it needs a new scan."],
      [
        "Where do you work?",
        "We are based in Estonia and travel to the property. Travel is included in the price.",
      ],
    ],
  },
  close: {
    line: "Let your customers",
    em: "feel what you are offering",
  },
  footer: {
    fine: "Shap3D · Thymos OÜ · Estonia",
    explore: "Explore",
  },
};

const et: PageCopy = {
  meta: {
    title: "Shap3D - sissekäidavad 3D-ruumid kinnisvarale",
    description:
      "Shap3D skaneerib objekti kohapeal ja paneb kuulutusele 3D-versiooni, kus saab ringi käia. Ostjad liiguvad vabalt, nagu videomängus.",
  },
  nav: {
    solutions: "3D-kaksikud",
    how: "Kuidas see töötab",
    faq: "KKK",
    contact: "Kontakt",
    about: "Meist",
    primary: "Peamine",
    language: "Keel",
    menuOpen: "Ava menüü",
    menuClose: "Sulge menüü",
  },
  demo: "Broneeri tasuta demo",
  theme: {
    toLight: "Lülita heledale režiimile",
    toDark: "Lülita tumedale režiimile",
  },
  viewer: {
    try: "Proovi järele",
    fail: "3D-vaaturit ei õnnestunud siin laadida.",
    openDemo: "Ava interaktiivne 3D-demo",
    openBelow: "Ava allolev 3D-vaatur",
    controls: "Vaaturi juhtnupud",
    liveTitle: "Shap3D interaktiivne 3D-läbikäik",
    mouse: "hiir",
    space: "tühik",
    move: "liigu",
    look: "vaata",
    jump: "hüppa",
    measure: "mõõda",
    clear: "kustuta mõõtmised",
    zoom: "suumi",
    fullscreen: "täisekraan",
    openInstructions: "ava juhised",
    closeInstructions: "sulge juhised",
    closeViewer: "Sulge vaatur",
    walkHint: "Lohista, et ringi vaadata. Puuduta põrandat, et kõndida.",
    measuring: "Mõõtmine aktiivne",
  },
  hero: {
    eyebrow: "Digitaalsed kaksikud kinnisvarale",
    titleBefore: "Anna igale kuulutusele",
    titleEm: "konkurentsieelis",
    chips: [
      "Kaasahaarav 3D-kogemus",
      "Tipptasemel tehnoloogia",
      "Lihtne ja intuitiivne",
    ],
  },
  park: {
    kicker: "Toome ostjad ja müüjad visuaalse läbipaistvuse abil lähemale",
    h1: "Lõpeta klikkide tagaajamine",
    h1Em: "Hakka ostjaid sõeluma!",
    lead: "Anna huvilistele selgus, mida nad teadlikuks otsuseks vajavad, ja aita meeskonnal keskenduda tõsisematele päringutele.",
    sub: "Skaneerime objekti kohapeal ja paneme sinu kodulehele 3D-versiooni, kus saab ringi käia. Ostjad liiguvad vabalt, nagu videomängus.",
    how: "Vaata, kuidas see töötab",
  },
  offers: {
    eyebrow: "Mida Shap3D pakub",
    items: [
      [
        "Kõnni vabalt",
        "Ostjad käivad läbi iga toa omas tempos. Nad jäävad kuulutusele kauemaks ja mäletavad seda ka pärast lehelt lahkumist.",
      ],
      [
        "Tegelikkusega 1:1",
        "Õiged proportsioonid, valgus ja viimistlus. Ostja teab, mida saab, seega loobub pärast kohapealset näitamist vähem huvilisi.",
      ],
      [
        "Ühekordne tasu",
        "Maksad objekti eest ühe korra. Kuutasu pole, seega on kulu lihtne vahendustasu sisse arvestada.",
      ],
      [
        "Töötab igas seadmes",
        "Ostja avab ruumi telefonis, tahvelarvutis, arvutis või VR-prillides - kust iganes ja millal iganes.",
      ],
    ],
  },
  why: {
    eyebrow: "Miks valida Shap3D",
    title: "Eristumine. Loeb.",
    benefits: [
      [
        "Kvaliteetsemad päringud",
        "Kes ühendust võtab, on juba sees käinud ja on endiselt huvitatud.",
      ],
      [
        "Digitaalne lahtiste uste päev 24/7",
        "Igaüks saab kus iganes ja mis tahes ajavööndis kodus ringi käia ilma näitamist broneerimata ning tunnetada ruumi õhkkonda. Maaklerit pole kohale vaja.",
      ],
      [
        "Rohkem kui fotod",
        "Konkurendid näitavad pilte. Sina lased ostjatel sisse astuda, nagu videomängus. Kohale tulijad on kodu juba läbi käinud. Ei mingit „fotodel nägi teistmoodi välja“.",
      ],
      [
        "Lihtne jagada",
        "Üks link. Saada see partnerile, kaasostjale või sõbrale ja kõik uurivad enne otsust sama kodu.",
      ],
    ],
    suitable: "Sobib",
    suitableBody: "Elamukinnisvara · Äripinnad · Uusarendused · Üürikinnisvara",
  },
  walk: {
    title: "ASTU PÄRIS RUUMI",
    body: "Võta juhtimine üle täielikult interaktiivses 3D-skaneeringus. Liigu ruumis, uuri iga nurka ja veendu erinevuses ise.",
  },
  how: {
    title: "Kuidas see töötab",
    step: "Samm",
    steps: [
      [
        "Teeme 3D-tuuri",
        "Skaneerime ruumi või kasutame sinu arhitekti olemasolevat 3D-mudelit ja teeme sellest 3D-ruumi, kus saab ringi käia.",
      ],
      [
        "Käi ringi, nagu oleksid kohal",
        "Ostjad kõnnivad kuhu tahavad, vaatavad ringi ja peatuvad seal, kus soovivad. Fotopunktide vahel hüppamist pole.",
      ],
      [
        "Mõõda mida tahes",
        "Vahemaad skaneeringus vastavad päris ruumile 1–3 cm täpsusega. Ostjad saavad enne näitamise broneerimist kontrollida, kas nende mööbel mahub.",
      ],
      [
        "Jaga või lisa oma kodulehele",
        "Jaga linki, manusta iframe'iga või laadi alla 3D-pakett ja lisa see oma kodulehele.",
      ],
    ],
  },
  services: {
    title: "Teenused",
    portal: {
      tag: "Jäädvustatud kohapeal",
      line: "Sinu objekt. Valmis veebis avastamiseks.",
      body: "Skaneerime objekti kohapeal ja teeme sellest kaasahaarava 3D-läbikäigu. Ostjad saavad ruumi omas tempos uurida ning tajuda planeeringut, proportsioone ja õhkkonda enne kohaletulekut.",
      cta: "Broneeri demo",
    },
    lite: {
      tag: "Loodud 3D-failidest",
      line: "Lase ostjatel sisse astuda enne, kui hoone on valmis.",
      body: "Teeme sinu arhitekti või visualiseerimisstuudio olemasolevast 3D-stseenist interaktiivse veebiläbikäigu. Anna ostjatele ruum, mida nad saavad ise uurida - rohkem kui korruseplaanid ja pildid.",
      cta: "Räägime sinu projektist",
    },
  },
  faq: {
    title: "KKK",
    items: [
      [
        "Miks valida 3D?",
        "Sest ostja saab ruumis ise ringi käia. Shap3D-s liigud vabalt, tunne on, nagu oleksid kohal, ja see töötab ka VR-is. Ruumis saab mõõta 1–3 cm täpsusega ja kuutasu pole. Fotod on staatilised ja 360-tuuris saab ainult punktide vahel hüpata - sageli veel kuutasu eest.",
      ],
      [
        "Mille poolest see erineb 360-tuurist?",
        "360-tuuris hüppad fotolt fotole. Shap3D-s kõnnid vabalt, nagu videomängus.",
      ],
      [
        "Kas see on sama, mis Matterport?",
        "Ei. Matterportis liigud fikseeritud punktide vahel. Shap3D-s saad ruumis kõndida kuhu iganes.",
      ],
      ["Kas on kuutasu?", "Ei. Maksad ühe korra."],
      [
        "Kui kaua skaneerimine kestab?",
        "Umbes tund ala kohta. Kogukestus sõltub projekti suurusest.",
      ],
      [
        "Kas skaneerimise ajaks tuleb näitamised peatada?",
        "Ei. Skaneerime vaiksel ajal, näiteks näitamiste vahel.",
      ],
      [
        "Kas ostjad saavad ruumi mõõta?",
        "Jah. Vahemaad vastavad päris ruumile 1–3 cm täpsusega.",
      ],
      [
        "Kas see töötab telefonis?",
        "Jah. Telefonis, tahvelarvutis, arvutis ja VR-prillides.",
      ],
      [
        "Kes paneb selle minu kodulehele?",
        "Meie. Või annad paketi oma veebiarendajale.",
      ],
      ["Mis siis, kui ruum muutub?", "Siis on vaja uut skaneeringut."],
      [
        "Kus te töötate?",
        "Oleme Eestis ja sõidame objektile. Reis on hinna sees.",
      ],
    ],
  },
  close: {
    line: "Lase klientidel",
    em: "tunda, mida pakud",
  },
  footer: {
    fine: "Shap3D · Thymos OÜ · Eesti",
    explore: "Avasta",
  },
};

const ru: PageCopy = {
  meta: {
    title: "Shap3D - 3D-пространства для недвижимости, по которым можно ходить",
    description:
      "Shap3D сканирует объект на месте и размещает в объявлении 3D-версию, по которой можно ходить. Покупатели двигаются свободно, как в видеоигре.",
  },
  nav: {
    solutions: "3D-двойники",
    how: "Как это работает",
    faq: "Вопросы",
    contact: "Контакты",
    about: "О нас",
    primary: "Основное",
    language: "Язык",
    menuOpen: "Открыть меню",
    menuClose: "Закрыть меню",
  },
  demo: "Записаться на бесплатное демо",
  theme: {
    toLight: "Включить светлую тему",
    toDark: "Включить тёмную тему",
  },
  viewer: {
    try: "Попробуйте",
    fail: "Не удалось загрузить 3D-просмотрщик.",
    openDemo: "Открыть интерактивное 3D-демо",
    openBelow: "Открыть 3D-просмотр ниже",
    controls: "Управление просмотром",
    liveTitle: "Интерактивная 3D-прогулка Shap3D",
    mouse: "мышь",
    space: "пробел",
    move: "движение",
    look: "обзор",
    jump: "прыжок",
    measure: "измерение",
    clear: "удалить измерения",
    zoom: "масштаб",
    fullscreen: "полный экран",
    openInstructions: "открыть инструкции",
    closeInstructions: "закрыть инструкции",
    closeViewer: "Закрыть просмотр",
    walkHint: "Потяните, чтобы осмотреться. Коснитесь пола, чтобы пройти.",
    measuring: "Измерение включено",
  },
  hero: {
    eyebrow: "Цифровые двойники для недвижимости",
    titleBefore: "Дайте каждому объявлению",
    titleEm: "конкурентное преимущество",
    chips: [
      "Погружение в 3D",
      "Передовые технологии",
      "Просто и понятно",
    ],
  },
  park: {
    kicker: "Сближаем покупателей и продавцов через визуальную прозрачность",
    h1: "Хватит гнаться за кликами",
    h1Em: "Начните отбирать покупателей!",
    lead: "Дайте потенциальным покупателям ясность, нужную для взвешенного решения, и помогите команде сосредоточиться на самых серьёзных заявках.",
    sub: "Мы сканируем объект на месте и размещаем на вашем сайте 3D-версию, по которой можно ходить. Покупатели двигаются свободно, как в видеоигре.",
    how: "Посмотреть, как это работает",
  },
  offers: {
    eyebrow: "Что даёт Shap3D",
    items: [
      [
        "Свободное перемещение",
        "Покупатели проходят каждую комнату в своём темпе. Они дольше остаются на объявлении и запоминают его.",
      ],
      [
        "1:1 с реальностью",
        "Верные пропорции, свет и отделка. Покупатель знает, что получает, поэтому после живого показа отказывается реже.",
      ],
      [
        "Разовая оплата",
        "Платите один раз за объект. Без ежемесячной подписки, поэтому расходы легко заложить в комиссию.",
      ],
      [
        "На любом устройстве",
        "Покупатель открывает пространство на телефоне, планшете, компьютере или в VR-гарнитуре - откуда угодно и в любое время.",
      ],
    ],
  },
  why: {
    eyebrow: "Почему Shap3D",
    title: "Выделяться. Важно.",
    benefits: [
      [
        "Более качественные заявки",
        "Кто обращается, уже побывал внутри - и всё ещё заинтересован.",
      ],
      [
        "Цифровой день открытых дверей 24/7",
        "Любой человек из любой точки мира и в любом часовом поясе может пройти по дому без записи на показ и почувствовать атмосферу. Без сопровождающего.",
      ],
      [
        "Больше, чем фото",
        "Конкуренты показывают картинки. Вы позволяете покупателям войти внутрь, как в видеоигре. Те, кто приезжает лично, уже прошли по дому. Больше никакого «на фото выглядело иначе».",
      ],
      [
        "Легко поделиться",
        "Одна ссылка. Отправьте её партнёру, родственнику или другу - и все изучат один и тот же дом до принятия решения.",
      ],
    ],
    suitable: "Подходит для",
    suitableBody:
      "Жилая недвижимость · Коммерческая недвижимость · Новостройки · Аренда",
  },
  walk: {
    title: "ВОЙДИТЕ В НАСТОЯЩЕЕ ПРОСТРАНСТВО",
    body: "Управляйте полностью интерактивным 3D-сканом. Двигайтесь по пространству, загляните в каждый угол и почувствуйте разницу сами.",
  },
  how: {
    title: "Как это работает",
    step: "Шаг",
    steps: [
      [
        "Создаём 3D-тур",
        "Сканируем пространство или берём готовую 3D-модель вашего архитектора и превращаем её в 3D-пространство, по которому можно ходить.",
      ],
      [
        "Ходите, будто вы на месте",
        "Покупатели ходят где хотят, осматриваются и останавливаются, где нужно. Без прыжков между фототочками.",
      ],
      [
        "Измеряйте что угодно",
        "Расстояния в скане совпадают с реальными с точностью до 1–3 см. Покупатели могут проверить, поместится ли их мебель, ещё до записи на показ.",
      ],
      [
        "Поделитесь или добавьте на сайт",
        "На нашей платформе можно поделиться ссылкой, встроить iframe или скачать 3D-пакет и добавить его на свой сайт.",
      ],
    ],
  },
  services: {
    title: "Услуги",
    portal: {
      tag: "Снято на месте",
      line: "Ваш объект. Готов к просмотру онлайн.",
      body: "Мы сканируем объект на месте и превращаем его в иммерсивную 3D-прогулку. Покупатели изучают пространство в своём темпе и оценивают планировку, пропорции и атмосферу ещё до визита.",
      cta: "Записаться на демо",
    },
    lite: {
      tag: "Создано из 3D-файлов",
      line: "Пусть покупатели зайдут внутрь ещё до постройки.",
      body: "Мы превращаем готовую 3D-сцену вашего архитектора или студии визуализации в интерактивную онлайн-прогулку. Дайте покупателям пространство, которое они исследуют сами, - больше, чем планировки и рендеры.",
      cta: "Обсудить проект",
    },
  },
  faq: {
    title: "Вопросы",
    items: [
      [
        "Почему именно 3D?",
        "Потому что покупатель может ходить по объекту сам. В Shap3D вы свободно перемещаетесь по пространству, ощущение - будто вы на месте, и это работает в VR. Внутри можно измерять с точностью до 1–3 см, и нет ежемесячной платы. Фото статичны, а в 360-туре можно только перескакивать между точками - часто ещё и с абонентской платой.",
      ],
      [
        "Чем это отличается от 360-тура?",
        "В 360-туре вы прыгаете с фото на фото. В Shap3D вы ходите свободно, как в видеоигре.",
      ],
      [
        "Это то же самое, что Matterport?",
        "Нет. В Matterport вы перемещаетесь между фиксированными точками. В Shap3D можно ходить по пространству где угодно.",
      ],
      ["Есть ежемесячная плата?", "Нет. Вы платите один раз."],
      [
        "Сколько длится сканирование?",
        "Около часа на зону. Общее время зависит от размера проекта.",
      ],
      [
        "Нужно ли приостанавливать показы на время сканирования?",
        "Нет. Сканируем в тихое время, например между показами.",
      ],
      [
        "Могут ли покупатели измерять пространство?",
        "Да. Расстояния совпадают с реальными с точностью до 1–3 см.",
      ],
      [
        "Это работает на телефоне?",
        "Да. На телефоне, планшете, компьютере и в VR-гарнитуре.",
      ],
      [
        "Кто размещает это на моём сайте?",
        "Мы - или вы передаёте пакет своему разработчику.",
      ],
      ["Что, если пространство изменится?", "Тогда нужно новое сканирование."],
      [
        "Где вы работаете?",
        "Мы базируемся в Эстонии и приезжаем на объект. Дорога включена в цену.",
      ],
    ],
  },
  close: {
    line: "Пусть клиенты",
    em: "почувствуют, что вы предлагаете",
  },
  footer: {
    fine: "Shap3D · Thymos OÜ · Эстония",
    explore: "Разделы",
  },
};

export const PAGE: Record<Locale, PageCopy> = { et, en, ru };

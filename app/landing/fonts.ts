// The fonts on the /landing bar, all from Google Fonts. next/font downloads them at build time and serves them from our
// own domain. Not preloaded: the browser fetches a font only as its card gets near the view.
import {
  Bricolage_Grotesque,
  Familjen_Grotesk,
  Alexandria,
  Schibsted_Grotesk,
  Hanken_Grotesk,
  Darker_Grotesque,
  Host_Grotesk,
  Funnel_Display,
  Funnel_Sans,
  Onest,
  Figtree,
  Manrope,
  Sora,
  Outfit,
  Urbanist,
  Red_Hat_Display,
  Albert_Sans,
  Lexend,
  Gabarito,
  Instrument_Sans,
  Rethink_Sans,
  Geist,
  Inter,
  Inter_Tight,
  DM_Sans,
  Plus_Jakarta_Sans,
  Space_Grotesk,
  Work_Sans,
  Public_Sans,
  Be_Vietnam_Pro,
  Epilogue,
  Archivo,
  Golos_Text,
  Geologica,
  Wix_Madefor_Display,
  Reddit_Sans,
  Parkinsans,
  SUSE,
  Afacad,
  Radio_Canada_Big,
  Montserrat,
  Poppins,
  Raleway,
  Kumbh_Sans,
  Jost,
  League_Spartan,
  Questrial,
  Karla,
  Rubik,
  Nunito,
  Mulish,
  Barlow,
  IBM_Plex_Sans,
  Overpass,
  Cabin,
  Josefin_Sans,
  Commissioner,
  Anybody,
  Ysabeau,
  Mona_Sans,
  Hubot_Sans,
  Atkinson_Hyperlegible_Next,
  Winky_Sans,
  Gantari,
  Readex_Pro,
  Livvic,
  Kanit,
  Prompt,
  Exo_2,
  Encode_Sans,
  Libre_Franklin,
  Sen,
  Syne,
  Unbounded,
  Krona_One,
  Michroma,
  Dela_Gothic_One,
  Climate_Crisis,
  Archivo_Black,
  Syncopate,
  Encode_Sans_Expanded,
  Zen_Dots,
  Tilt_Warp,
  Rammetto_One,
  Bowlby_One,
  Titan_One,
  Paytone_One,
  Passion_One,
  Black_Ops_One,
  Rubik_Mono_One,
  Lilita_One,
  Changa_One,
  Sigmar_One,
  Coiny,
  Alfa_Slab_One,
  Bungee,
  Gasoek_One,
  Black_Han_Sans,
  Dongle,
  Goblin_One,
  Holtwood_One_SC,
  Ultra,
  Anton,
  Anton_SC,
  Big_Shoulders,
  Bebas_Neue,
  Oswald,
  League_Gothic,
  Barlow_Condensed,
  Saira_Extra_Condensed,
  Saira_Condensed,
  Antonio,
  Fjalla_One,
  Archivo_Narrow,
  Roboto_Condensed,
  Sofia_Sans_Extra_Condensed,
  Sofia_Sans_Condensed,
  Fira_Sans_Extra_Condensed,
  Fira_Sans_Condensed,
  IBM_Plex_Sans_Condensed,
  Pathway_Gothic_One,
  Pathway_Extreme,
  Teko,
  Khand,
  Staatliches,
  Six_Caps,
  Smooch_Sans,
  Bahiana,
  Pragati_Narrow,
  Yanone_Kaffeesatz,
  Mohave,
  Squada_One,
  Francois_One,
  Asap_Condensed,
  Stint_Ultra_Condensed,
  Tulpen_One,
  Stick_No_Bills,
  Gloock,
  Young_Serif,
  DM_Serif_Display,
  DM_Serif_Text,
  Abril_Fatface,
  Bodoni_Moda,
  Playfair_Display,
  Playfair,
  Fraunces,
  Instrument_Serif,
  Newsreader,
  Literata,
  Cormorant,
  Cormorant_Garamond,
  EB_Garamond,
  Libre_Baskerville,
  Libre_Caslon_Display,
  Baskervville,
  Bitter,
  Lora,
  Merriweather,
  Source_Serif_4,
  Crimson_Pro,
  Spectral,
  Marcellus,
  Cinzel,
  Prata,
  Italiana,
  Gilda_Display,
  Yeseva_One,
  Chonburi,
  Rozha_One,
  Limelight,
  Gupter,
  Caudex,
  Petrona,
  Brygada_1918,
  Besley,
  Hedvig_Letters_Serif,
  Noto_Serif_Display,
  Viaoda_Libre,
  Rufina,
  Oranienbaum,
  Cormorant_SC,
  Castoro_Titling,
  Forum,
  Della_Respira,
  Bona_Nova,
  Gowun_Batang,
  Shippori_Mincho,
  Zen_Antique,
  Kaisei_Tokumin,
  Inknut_Antiqua,
  Vollkorn,
  Gelasio,
  Domine,
  Roboto_Serif,
  IBM_Plex_Serif,
  Roboto_Slab,
  Zilla_Slab,
  Arvo,
  Josefin_Slab,
  Aleo,
  Crete_Round,
  Hepta_Slab,
  Solway,
  Rokkitt,
  BioRhyme,
  Kreon,
  Patua_One,
  Sanchez,
  Bree_Serif,
  Podkova,
  Trocchi,
  Chakra_Petch,
  Orbitron,
  Oxanium,
  Tektur,
  Space_Mono,
  JetBrains_Mono,
  Martian_Mono,
  Geist_Mono,
  IBM_Plex_Mono,
  DM_Mono,
  Fira_Code,
  Red_Hat_Mono,
  Sometype_Mono,
  Azeret_Mono,
  Spline_Sans_Mono,
  Syne_Mono,
  Major_Mono_Display,
  Share_Tech,
  Share_Tech_Mono,
  Rajdhani,
  Aldrich,
  Audiowide,
  Electrolize,
  Quantico,
  Saira,
  Saira_Stencil_One,
  Nova_Square,
  Iceland,
  Sixtyfour,
  Silkscreen,
  Pixelify_Sans,
  Jersey_10,
  VT323,
  Press_Start_2P,
  Doto,
  Jura,
  Wallpoet,
  Stalinist_One,
  Gugi,
  Turret_Road,
  Genos,
  Blinker,
  Bruno_Ace,
  Big_Shoulders_Stencil,
  Stardos_Stencil,
  Allerta_Stencil,
  Expletus_Sans,
  Megrim,
  Monoton,
  Bagel_Fat_One,
  Chango,
  Righteous,
  Fredoka,
  Baloo_2,
  Grandstander,
  Comfortaa,
  Varela_Round,
  Quicksand,
  Chewy,
  Luckiest_Guy,
  Shrikhand,
  Lobster,
  Pacifico,
  Caprasimo,
  Modak,
  Cherry_Bomb_One,
  Rubik_Bubbles,
  DynaPuff,
  Sniglet,
  Mochiy_Pop_One,
  Potta_One,
  RocknRoll_One,
  Reggae_One,
  Poetsen_One,
  Chicle,
  Galindo,
  Boogaloo,
  Fugaz_One,
  Racing_Sans_One,
  Kaushan_Script,
  Permanent_Marker,
  Caveat_Brush,
  Gochi_Hand,
  Bangers,
  Londrina_Solid,
  Rampart_One,
  Train_One,
  Emilys_Candy,
  Vina_Sans,
  Oi,
  Gluten,
  Nabla,
  Honk,
  Foldit,
  Workbench,
  Bungee_Shade,
  Rubik_Glitch,
  Faster_One,
} from "next/font/google";

const fBricolageGrotesque = Bricolage_Grotesque({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fFamiljenGrotesk = Familjen_Grotesk({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fAlexandria = Alexandria({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fSchibstedGrotesk = Schibsted_Grotesk({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fHankenGrotesk = Hanken_Grotesk({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fDarkerGrotesque = Darker_Grotesque({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fHostGrotesk = Host_Grotesk({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fFunnelDisplay = Funnel_Display({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fFunnelSans = Funnel_Sans({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fOnest = Onest({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fFigtree = Figtree({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fManrope = Manrope({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fSora = Sora({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fOutfit = Outfit({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fUrbanist = Urbanist({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fRedHatDisplay = Red_Hat_Display({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fAlbertSans = Albert_Sans({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fLexend = Lexend({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fGabarito = Gabarito({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fInstrumentSans = Instrument_Sans({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fRethinkSans = Rethink_Sans({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fGeist = Geist({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fInter = Inter({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fInterTight = Inter_Tight({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fDMSans = DM_Sans({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fPlusJakartaSans = Plus_Jakarta_Sans({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fSpaceGrotesk = Space_Grotesk({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fWorkSans = Work_Sans({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fPublicSans = Public_Sans({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fBeVietnamPro = Be_Vietnam_Pro({ subsets: ["latin"], weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"], preload: false, adjustFontFallback: false });
const fEpilogue = Epilogue({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fArchivo = Archivo({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fGolosText = Golos_Text({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fGeologica = Geologica({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fWixMadeforDisplay = Wix_Madefor_Display({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fRedditSans = Reddit_Sans({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fParkinsans = Parkinsans({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fSUSE = SUSE({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fAfacad = Afacad({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fRadioCanadaBig = Radio_Canada_Big({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fMontserrat = Montserrat({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fPoppins = Poppins({ subsets: ["latin"], weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"], preload: false, adjustFontFallback: false });
const fRaleway = Raleway({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fKumbhSans = Kumbh_Sans({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fJost = Jost({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fLeagueSpartan = League_Spartan({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fQuestrial = Questrial({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fKarla = Karla({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fRubik = Rubik({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fNunito = Nunito({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fMulish = Mulish({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fBarlow = Barlow({ subsets: ["latin"], weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"], preload: false, adjustFontFallback: false });
const fIBMPlexSans = IBM_Plex_Sans({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fOverpass = Overpass({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fCabin = Cabin({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fJosefinSans = Josefin_Sans({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fCommissioner = Commissioner({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fAnybody = Anybody({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fYsabeau = Ysabeau({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fMonaSans = Mona_Sans({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fHubotSans = Hubot_Sans({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fAtkinsonHyperlegibleNext = Atkinson_Hyperlegible_Next({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fWinkySans = Winky_Sans({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fGantari = Gantari({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fReadexPro = Readex_Pro({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fLivvic = Livvic({ subsets: ["latin"], weight: ["100", "200", "300", "400", "500", "600", "700", "900"], preload: false, adjustFontFallback: false });
const fKanit = Kanit({ subsets: ["latin"], weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"], preload: false, adjustFontFallback: false });
const fPrompt = Prompt({ subsets: ["latin"], weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"], preload: false, adjustFontFallback: false });
const fExo2 = Exo_2({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fEncodeSans = Encode_Sans({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fLibreFranklin = Libre_Franklin({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fSen = Sen({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fSyne = Syne({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fUnbounded = Unbounded({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fKronaOne = Krona_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fMichroma = Michroma({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fDelaGothicOne = Dela_Gothic_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fClimateCrisis = Climate_Crisis({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fArchivoBlack = Archivo_Black({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fSyncopate = Syncopate({ subsets: ["latin"], weight: ["400", "700"], preload: false, adjustFontFallback: false });
const fEncodeSansExpanded = Encode_Sans_Expanded({ subsets: ["latin"], weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"], preload: false, adjustFontFallback: false });
const fZenDots = Zen_Dots({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fTiltWarp = Tilt_Warp({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fRammettoOne = Rammetto_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fBowlbyOne = Bowlby_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fTitanOne = Titan_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fPaytoneOne = Paytone_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fPassionOne = Passion_One({ subsets: ["latin"], weight: ["400", "700", "900"], preload: false, adjustFontFallback: false });
const fBlackOpsOne = Black_Ops_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fRubikMonoOne = Rubik_Mono_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fLilitaOne = Lilita_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fChangaOne = Changa_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fSigmarOne = Sigmar_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fCoiny = Coiny({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fAlfaSlabOne = Alfa_Slab_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fBungee = Bungee({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fGasoekOne = Gasoek_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fBlackHanSans = Black_Han_Sans({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fDongle = Dongle({ subsets: ["latin"], weight: ["300", "400", "700"], preload: false, adjustFontFallback: false });
const fGoblinOne = Goblin_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fHoltwoodOneSC = Holtwood_One_SC({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fUltra = Ultra({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fAnton = Anton({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fAntonSC = Anton_SC({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fBigShoulders = Big_Shoulders({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fBebasNeue = Bebas_Neue({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fOswald = Oswald({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fLeagueGothic = League_Gothic({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fBarlowCondensed = Barlow_Condensed({ subsets: ["latin"], weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"], preload: false, adjustFontFallback: false });
const fSairaExtraCondensed = Saira_Extra_Condensed({ subsets: ["latin"], weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"], preload: false, adjustFontFallback: false });
const fSairaCondensed = Saira_Condensed({ subsets: ["latin"], weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"], preload: false, adjustFontFallback: false });
const fAntonio = Antonio({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fFjallaOne = Fjalla_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fArchivoNarrow = Archivo_Narrow({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fRobotoCondensed = Roboto_Condensed({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fSofiaSansExtraCondensed = Sofia_Sans_Extra_Condensed({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fSofiaSansCondensed = Sofia_Sans_Condensed({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fFiraSansExtraCondensed = Fira_Sans_Extra_Condensed({ subsets: ["latin"], weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"], preload: false, adjustFontFallback: false });
const fFiraSansCondensed = Fira_Sans_Condensed({ subsets: ["latin"], weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"], preload: false, adjustFontFallback: false });
const fIBMPlexSansCondensed = IBM_Plex_Sans_Condensed({ subsets: ["latin"], weight: ["100", "200", "300", "400", "500", "600", "700"], preload: false, adjustFontFallback: false });
const fPathwayGothicOne = Pathway_Gothic_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fPathwayExtreme = Pathway_Extreme({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fTeko = Teko({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fKhand = Khand({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700"], preload: false, adjustFontFallback: false });
const fStaatliches = Staatliches({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fSixCaps = Six_Caps({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fSmoochSans = Smooch_Sans({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fBahiana = Bahiana({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fPragatiNarrow = Pragati_Narrow({ subsets: ["latin"], weight: ["400", "700"], preload: false, adjustFontFallback: false });
const fYanoneKaffeesatz = Yanone_Kaffeesatz({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fMohave = Mohave({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fSquadaOne = Squada_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fFrancoisOne = Francois_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fAsapCondensed = Asap_Condensed({ subsets: ["latin"], weight: ["200", "300", "400", "500", "600", "700", "800", "900"], preload: false, adjustFontFallback: false });
const fStintUltraCondensed = Stint_Ultra_Condensed({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fTulpenOne = Tulpen_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fStickNoBills = Stick_No_Bills({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fGloock = Gloock({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fYoungSerif = Young_Serif({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fDMSerifDisplay = DM_Serif_Display({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fDMSerifText = DM_Serif_Text({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fAbrilFatface = Abril_Fatface({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fBodoniModa = Bodoni_Moda({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fPlayfairDisplay = Playfair_Display({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fPlayfair = Playfair({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fFraunces = Fraunces({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fInstrumentSerif = Instrument_Serif({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fNewsreader = Newsreader({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fLiterata = Literata({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fCormorant = Cormorant({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fCormorantGaramond = Cormorant_Garamond({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fEBGaramond = EB_Garamond({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fLibreBaskerville = Libre_Baskerville({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fLibreCaslonDisplay = Libre_Caslon_Display({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fBaskervville = Baskervville({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fBitter = Bitter({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fLora = Lora({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fMerriweather = Merriweather({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fSourceSerif4 = Source_Serif_4({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fCrimsonPro = Crimson_Pro({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fSpectral = Spectral({ subsets: ["latin"], weight: ["200", "300", "400", "500", "600", "700", "800"], preload: false, adjustFontFallback: false });
const fMarcellus = Marcellus({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fCinzel = Cinzel({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fPrata = Prata({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fItaliana = Italiana({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fGildaDisplay = Gilda_Display({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fYesevaOne = Yeseva_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fChonburi = Chonburi({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fRozhaOne = Rozha_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fLimelight = Limelight({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fGupter = Gupter({ subsets: ["latin"], weight: ["400", "500", "700"], preload: false, adjustFontFallback: false });
const fCaudex = Caudex({ subsets: ["latin"], weight: ["400", "700"], preload: false, adjustFontFallback: false });
const fPetrona = Petrona({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fBrygada1918 = Brygada_1918({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fBesley = Besley({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fHedvigLettersSerif = Hedvig_Letters_Serif({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fNotoSerifDisplay = Noto_Serif_Display({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fViaodaLibre = Viaoda_Libre({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fRufina = Rufina({ subsets: ["latin"], weight: ["400", "700"], preload: false, adjustFontFallback: false });
const fOranienbaum = Oranienbaum({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fCormorantSC = Cormorant_SC({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700"], preload: false, adjustFontFallback: false });
const fCastoroTitling = Castoro_Titling({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fForum = Forum({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fDellaRespira = Della_Respira({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fBonaNova = Bona_Nova({ subsets: ["latin"], weight: ["400", "700"], preload: false, adjustFontFallback: false });
const fGowunBatang = Gowun_Batang({ subsets: ["latin"], weight: ["400", "700"], preload: false, adjustFontFallback: false });
const fShipporiMincho = Shippori_Mincho({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], preload: false, adjustFontFallback: false });
const fZenAntique = Zen_Antique({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fKaiseiTokumin = Kaisei_Tokumin({ subsets: ["latin"], weight: ["400", "500", "700", "800"], preload: false, adjustFontFallback: false });
const fInknutAntiqua = Inknut_Antiqua({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700", "800", "900"], preload: false, adjustFontFallback: false });
const fVollkorn = Vollkorn({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fGelasio = Gelasio({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fDomine = Domine({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fRobotoSerif = Roboto_Serif({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fIBMPlexSerif = IBM_Plex_Serif({ subsets: ["latin"], weight: ["100", "200", "300", "400", "500", "600", "700"], preload: false, adjustFontFallback: false });
const fRobotoSlab = Roboto_Slab({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fZillaSlab = Zilla_Slab({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700"], preload: false, adjustFontFallback: false });
const fArvo = Arvo({ subsets: ["latin"], weight: ["400", "700"], preload: false, adjustFontFallback: false });
const fJosefinSlab = Josefin_Slab({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fAleo = Aleo({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fCreteRound = Crete_Round({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fHeptaSlab = Hepta_Slab({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fSolway = Solway({ subsets: ["latin"], weight: ["300", "400", "500", "700", "800"], preload: false, adjustFontFallback: false });
const fRokkitt = Rokkitt({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fBioRhyme = BioRhyme({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fKreon = Kreon({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fPatuaOne = Patua_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fSanchez = Sanchez({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fBreeSerif = Bree_Serif({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fPodkova = Podkova({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fTrocchi = Trocchi({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fChakraPetch = Chakra_Petch({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700"], preload: false, adjustFontFallback: false });
const fOrbitron = Orbitron({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fOxanium = Oxanium({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fTektur = Tektur({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fSpaceMono = Space_Mono({ subsets: ["latin"], weight: ["400", "700"], preload: false, adjustFontFallback: false });
const fJetBrainsMono = JetBrains_Mono({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fMartianMono = Martian_Mono({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fGeistMono = Geist_Mono({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fIBMPlexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["100", "200", "300", "400", "500", "600", "700"], preload: false, adjustFontFallback: false });
const fDMMono = DM_Mono({ subsets: ["latin"], weight: ["300", "400", "500"], preload: false, adjustFontFallback: false });
const fFiraCode = Fira_Code({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fRedHatMono = Red_Hat_Mono({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fSometypeMono = Sometype_Mono({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fAzeretMono = Azeret_Mono({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fSplineSansMono = Spline_Sans_Mono({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fSyneMono = Syne_Mono({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fMajorMonoDisplay = Major_Mono_Display({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fShareTech = Share_Tech({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fShareTechMono = Share_Tech_Mono({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fRajdhani = Rajdhani({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700"], preload: false, adjustFontFallback: false });
const fAldrich = Aldrich({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fAudiowide = Audiowide({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fElectrolize = Electrolize({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fQuantico = Quantico({ subsets: ["latin"], weight: ["400", "700"], preload: false, adjustFontFallback: false });
const fSaira = Saira({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fSairaStencilOne = Saira_Stencil_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fNovaSquare = Nova_Square({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fIceland = Iceland({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fSixtyfour = Sixtyfour({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fSilkscreen = Silkscreen({ subsets: ["latin"], weight: ["400", "700"], preload: false, adjustFontFallback: false });
const fPixelifySans = Pixelify_Sans({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fJersey10 = Jersey_10({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fVT323 = VT323({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fPressStart2P = Press_Start_2P({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fDoto = Doto({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fJura = Jura({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fWallpoet = Wallpoet({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fStalinistOne = Stalinist_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fGugi = Gugi({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fTurretRoad = Turret_Road({ subsets: ["latin"], weight: ["200", "300", "400", "500", "700", "800"], preload: false, adjustFontFallback: false });
const fGenos = Genos({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fBlinker = Blinker({ subsets: ["latin"], weight: ["100", "200", "300", "400", "600", "700", "800", "900"], preload: false, adjustFontFallback: false });
const fBrunoAce = Bruno_Ace({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fBigShouldersStencil = Big_Shoulders_Stencil({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fStardosStencil = Stardos_Stencil({ subsets: ["latin"], weight: ["400", "700"], preload: false, adjustFontFallback: false });
const fAllertaStencil = Allerta_Stencil({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fExpletusSans = Expletus_Sans({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fMegrim = Megrim({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fMonoton = Monoton({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fBagelFatOne = Bagel_Fat_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fChango = Chango({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fRighteous = Righteous({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fFredoka = Fredoka({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fBaloo2 = Baloo_2({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fGrandstander = Grandstander({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fComfortaa = Comfortaa({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fVarelaRound = Varela_Round({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fQuicksand = Quicksand({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fChewy = Chewy({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fLuckiestGuy = Luckiest_Guy({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fShrikhand = Shrikhand({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fLobster = Lobster({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fPacifico = Pacifico({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fCaprasimo = Caprasimo({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fModak = Modak({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fCherryBombOne = Cherry_Bomb_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fRubikBubbles = Rubik_Bubbles({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fDynaPuff = DynaPuff({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fSniglet = Sniglet({ subsets: ["latin"], weight: ["400", "800"], preload: false, adjustFontFallback: false });
const fMochiyPopOne = Mochiy_Pop_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fPottaOne = Potta_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fRocknRollOne = RocknRoll_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fReggaeOne = Reggae_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fPoetsenOne = Poetsen_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fChicle = Chicle({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fGalindo = Galindo({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fBoogaloo = Boogaloo({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fFugazOne = Fugaz_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fRacingSansOne = Racing_Sans_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fKaushanScript = Kaushan_Script({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fPermanentMarker = Permanent_Marker({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fCaveatBrush = Caveat_Brush({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fGochiHand = Gochi_Hand({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fBangers = Bangers({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fLondrinaSolid = Londrina_Solid({ subsets: ["latin"], weight: ["100", "300", "400", "900"], preload: false, adjustFontFallback: false });
const fRampartOne = Rampart_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fTrainOne = Train_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fEmilysCandy = Emilys_Candy({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fVinaSans = Vina_Sans({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fOi = Oi({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fGluten = Gluten({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fNabla = Nabla({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fHonk = Honk({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fFoldit = Foldit({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fWorkbench = Workbench({ subsets: ["latin"], preload: false, adjustFontFallback: false });
const fBungeeShade = Bungee_Shade({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fRubikGlitch = Rubik_Glitch({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });
const fFasterOne = Faster_One({ subsets: ["latin"], weight: ["400"], preload: false, adjustFontFallback: false });

export type Font = { name: string; group: string; family: string; weights: number[] };

/** The first one is what the page opens with. */
export const fonts: Font[] = [
  { name: "Bricolage Grotesque", group: "Clean", family: fBricolageGrotesque.style.fontFamily, weights: [200, 300, 400, 500, 600, 700, 800] },
  { name: "Familjen Grotesk", group: "Clean", family: fFamiljenGrotesk.style.fontFamily, weights: [400, 500, 600, 700] },
  { name: "Alexandria", group: "Clean", family: fAlexandria.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Schibsted Grotesk", group: "Clean", family: fSchibstedGrotesk.style.fontFamily, weights: [400, 500, 600, 700, 800, 900] },
  { name: "Hanken Grotesk", group: "Clean", family: fHankenGrotesk.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Darker Grotesque", group: "Clean", family: fDarkerGrotesque.style.fontFamily, weights: [300, 400, 500, 600, 700, 800, 900] },
  { name: "Host Grotesk", group: "Clean", family: fHostGrotesk.style.fontFamily, weights: [300, 400, 500, 600, 700, 800] },
  { name: "Funnel Display", group: "Clean", family: fFunnelDisplay.style.fontFamily, weights: [300, 400, 500, 600, 700, 800] },
  { name: "Funnel Sans", group: "Clean", family: fFunnelSans.style.fontFamily, weights: [300, 400, 500, 600, 700, 800] },
  { name: "Onest", group: "Clean", family: fOnest.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Figtree", group: "Clean", family: fFigtree.style.fontFamily, weights: [300, 400, 500, 600, 700, 800, 900] },
  { name: "Manrope", group: "Clean", family: fManrope.style.fontFamily, weights: [200, 300, 400, 500, 600, 700, 800] },
  { name: "Sora", group: "Clean", family: fSora.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800] },
  { name: "Outfit", group: "Clean", family: fOutfit.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Urbanist", group: "Clean", family: fUrbanist.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Red Hat Display", group: "Clean", family: fRedHatDisplay.style.fontFamily, weights: [300, 400, 500, 600, 700, 800, 900] },
  { name: "Albert Sans", group: "Clean", family: fAlbertSans.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Lexend", group: "Clean", family: fLexend.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Gabarito", group: "Clean", family: fGabarito.style.fontFamily, weights: [400, 500, 600, 700, 800, 900] },
  { name: "Instrument Sans", group: "Clean", family: fInstrumentSans.style.fontFamily, weights: [400, 500, 600, 700] },
  { name: "Rethink Sans", group: "Clean", family: fRethinkSans.style.fontFamily, weights: [400, 500, 600, 700, 800] },
  { name: "Geist", group: "Clean", family: fGeist.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Inter", group: "Clean", family: fInter.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Inter Tight", group: "Clean", family: fInterTight.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "DM Sans", group: "Clean", family: fDMSans.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000] },
  { name: "Plus Jakarta Sans", group: "Clean", family: fPlusJakartaSans.style.fontFamily, weights: [200, 300, 400, 500, 600, 700, 800] },
  { name: "Space Grotesk", group: "Clean", family: fSpaceGrotesk.style.fontFamily, weights: [300, 400, 500, 600, 700] },
  { name: "Work Sans", group: "Clean", family: fWorkSans.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Public Sans", group: "Clean", family: fPublicSans.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Be Vietnam Pro", group: "Clean", family: fBeVietnamPro.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Epilogue", group: "Clean", family: fEpilogue.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Archivo", group: "Clean", family: fArchivo.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Golos Text", group: "Clean", family: fGolosText.style.fontFamily, weights: [400, 500, 600, 700, 800, 900] },
  { name: "Geologica", group: "Clean", family: fGeologica.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Wix Madefor Display", group: "Clean", family: fWixMadeforDisplay.style.fontFamily, weights: [400, 500, 600, 700, 800] },
  { name: "Reddit Sans", group: "Clean", family: fRedditSans.style.fontFamily, weights: [200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Parkinsans", group: "Clean", family: fParkinsans.style.fontFamily, weights: [300, 400, 500, 600, 700, 800] },
  { name: "SUSE", group: "Clean", family: fSUSE.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Afacad", group: "Clean", family: fAfacad.style.fontFamily, weights: [400, 500, 600, 700] },
  { name: "Radio Canada Big", group: "Clean", family: fRadioCanadaBig.style.fontFamily, weights: [400, 500, 600, 700] },
  { name: "Montserrat", group: "Clean", family: fMontserrat.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Poppins", group: "Clean", family: fPoppins.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Raleway", group: "Clean", family: fRaleway.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Kumbh Sans", group: "Clean", family: fKumbhSans.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Jost", group: "Clean", family: fJost.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "League Spartan", group: "Clean", family: fLeagueSpartan.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Questrial", group: "Clean", family: fQuestrial.style.fontFamily, weights: [400] },
  { name: "Karla", group: "Clean", family: fKarla.style.fontFamily, weights: [200, 300, 400, 500, 600, 700, 800] },
  { name: "Rubik", group: "Clean", family: fRubik.style.fontFamily, weights: [300, 400, 500, 600, 700, 800, 900] },
  { name: "Nunito", group: "Clean", family: fNunito.style.fontFamily, weights: [200, 300, 400, 500, 600, 700, 800, 900, 1000] },
  { name: "Mulish", group: "Clean", family: fMulish.style.fontFamily, weights: [200, 300, 400, 500, 600, 700, 800, 900, 1000] },
  { name: "Barlow", group: "Clean", family: fBarlow.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "IBM Plex Sans", group: "Clean", family: fIBMPlexSans.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700] },
  { name: "Overpass", group: "Clean", family: fOverpass.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Cabin", group: "Clean", family: fCabin.style.fontFamily, weights: [400, 500, 600, 700] },
  { name: "Josefin Sans", group: "Clean", family: fJosefinSans.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700] },
  { name: "Commissioner", group: "Clean", family: fCommissioner.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Anybody", group: "Clean", family: fAnybody.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Ysabeau", group: "Clean", family: fYsabeau.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000] },
  { name: "Mona Sans", group: "Clean", family: fMonaSans.style.fontFamily, weights: [200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Hubot Sans", group: "Clean", family: fHubotSans.style.fontFamily, weights: [200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Atkinson Hyperlegible Next", group: "Clean", family: fAtkinsonHyperlegibleNext.style.fontFamily, weights: [200, 300, 400, 500, 600, 700, 800] },
  { name: "Winky Sans", group: "Clean", family: fWinkySans.style.fontFamily, weights: [300, 400, 500, 600, 700, 800, 900] },
  { name: "Gantari", group: "Clean", family: fGantari.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Readex Pro", group: "Clean", family: fReadexPro.style.fontFamily, weights: [200, 300, 400, 500, 600, 700] },
  { name: "Livvic", group: "Clean", family: fLivvic.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 900] },
  { name: "Kanit", group: "Clean", family: fKanit.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Prompt", group: "Clean", family: fPrompt.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Exo 2", group: "Clean", family: fExo2.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Encode Sans", group: "Clean", family: fEncodeSans.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Libre Franklin", group: "Clean", family: fLibreFranklin.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Sen", group: "Clean", family: fSen.style.fontFamily, weights: [400, 500, 600, 700, 800] },
  { name: "Syne", group: "Clean", family: fSyne.style.fontFamily, weights: [400, 500, 600, 700, 800] },
  { name: "Unbounded", group: "Wide and heavy", family: fUnbounded.style.fontFamily, weights: [200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Krona One", group: "Wide and heavy", family: fKronaOne.style.fontFamily, weights: [400] },
  { name: "Michroma", group: "Wide and heavy", family: fMichroma.style.fontFamily, weights: [400] },
  { name: "Dela Gothic One", group: "Wide and heavy", family: fDelaGothicOne.style.fontFamily, weights: [400] },
  { name: "Climate Crisis", group: "Wide and heavy", family: fClimateCrisis.style.fontFamily, weights: [400] },
  { name: "Archivo Black", group: "Wide and heavy", family: fArchivoBlack.style.fontFamily, weights: [400] },
  { name: "Syncopate", group: "Wide and heavy", family: fSyncopate.style.fontFamily, weights: [400, 700] },
  { name: "Encode Sans Expanded", group: "Wide and heavy", family: fEncodeSansExpanded.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Zen Dots", group: "Wide and heavy", family: fZenDots.style.fontFamily, weights: [400] },
  { name: "Tilt Warp", group: "Wide and heavy", family: fTiltWarp.style.fontFamily, weights: [400] },
  { name: "Rammetto One", group: "Wide and heavy", family: fRammettoOne.style.fontFamily, weights: [400] },
  { name: "Bowlby One", group: "Wide and heavy", family: fBowlbyOne.style.fontFamily, weights: [400] },
  { name: "Titan One", group: "Wide and heavy", family: fTitanOne.style.fontFamily, weights: [400] },
  { name: "Paytone One", group: "Wide and heavy", family: fPaytoneOne.style.fontFamily, weights: [400] },
  { name: "Passion One", group: "Wide and heavy", family: fPassionOne.style.fontFamily, weights: [400, 700, 900] },
  { name: "Black Ops One", group: "Wide and heavy", family: fBlackOpsOne.style.fontFamily, weights: [400] },
  { name: "Rubik Mono One", group: "Wide and heavy", family: fRubikMonoOne.style.fontFamily, weights: [400] },
  { name: "Lilita One", group: "Wide and heavy", family: fLilitaOne.style.fontFamily, weights: [400] },
  { name: "Changa One", group: "Wide and heavy", family: fChangaOne.style.fontFamily, weights: [400] },
  { name: "Sigmar One", group: "Wide and heavy", family: fSigmarOne.style.fontFamily, weights: [400] },
  { name: "Coiny", group: "Wide and heavy", family: fCoiny.style.fontFamily, weights: [400] },
  { name: "Alfa Slab One", group: "Wide and heavy", family: fAlfaSlabOne.style.fontFamily, weights: [400] },
  { name: "Bungee", group: "Wide and heavy", family: fBungee.style.fontFamily, weights: [400] },
  { name: "Gasoek One", group: "Wide and heavy", family: fGasoekOne.style.fontFamily, weights: [400] },
  { name: "Black Han Sans", group: "Wide and heavy", family: fBlackHanSans.style.fontFamily, weights: [400] },
  { name: "Dongle", group: "Wide and heavy", family: fDongle.style.fontFamily, weights: [300, 400, 700] },
  { name: "Goblin One", group: "Wide and heavy", family: fGoblinOne.style.fontFamily, weights: [400] },
  { name: "Holtwood One SC", group: "Wide and heavy", family: fHoltwoodOneSC.style.fontFamily, weights: [400] },
  { name: "Ultra", group: "Wide and heavy", family: fUltra.style.fontFamily, weights: [400] },
  { name: "Anton", group: "Condensed", family: fAnton.style.fontFamily, weights: [400] },
  { name: "Anton SC", group: "Condensed", family: fAntonSC.style.fontFamily, weights: [400] },
  { name: "Big Shoulders", group: "Condensed", family: fBigShoulders.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Bebas Neue", group: "Condensed", family: fBebasNeue.style.fontFamily, weights: [400] },
  { name: "Oswald", group: "Condensed", family: fOswald.style.fontFamily, weights: [200, 300, 400, 500, 600, 700] },
  { name: "League Gothic", group: "Condensed", family: fLeagueGothic.style.fontFamily, weights: [400] },
  { name: "Barlow Condensed", group: "Condensed", family: fBarlowCondensed.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Saira Extra Condensed", group: "Condensed", family: fSairaExtraCondensed.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Saira Condensed", group: "Condensed", family: fSairaCondensed.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Antonio", group: "Condensed", family: fAntonio.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700] },
  { name: "Fjalla One", group: "Condensed", family: fFjallaOne.style.fontFamily, weights: [400] },
  { name: "Archivo Narrow", group: "Condensed", family: fArchivoNarrow.style.fontFamily, weights: [400, 500, 600, 700] },
  { name: "Roboto Condensed", group: "Condensed", family: fRobotoCondensed.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Sofia Sans Extra Condensed", group: "Condensed", family: fSofiaSansExtraCondensed.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000] },
  { name: "Sofia Sans Condensed", group: "Condensed", family: fSofiaSansCondensed.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000] },
  { name: "Fira Sans Extra Condensed", group: "Condensed", family: fFiraSansExtraCondensed.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Fira Sans Condensed", group: "Condensed", family: fFiraSansCondensed.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "IBM Plex Sans Condensed", group: "Condensed", family: fIBMPlexSansCondensed.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700] },
  { name: "Pathway Gothic One", group: "Condensed", family: fPathwayGothicOne.style.fontFamily, weights: [400] },
  { name: "Pathway Extreme", group: "Condensed", family: fPathwayExtreme.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Teko", group: "Condensed", family: fTeko.style.fontFamily, weights: [300, 400, 500, 600, 700] },
  { name: "Khand", group: "Condensed", family: fKhand.style.fontFamily, weights: [300, 400, 500, 600, 700] },
  { name: "Staatliches", group: "Condensed", family: fStaatliches.style.fontFamily, weights: [400] },
  { name: "Six Caps", group: "Condensed", family: fSixCaps.style.fontFamily, weights: [400] },
  { name: "Smooch Sans", group: "Condensed", family: fSmoochSans.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Bahiana", group: "Condensed", family: fBahiana.style.fontFamily, weights: [400] },
  { name: "Pragati Narrow", group: "Condensed", family: fPragatiNarrow.style.fontFamily, weights: [400, 700] },
  { name: "Yanone Kaffeesatz", group: "Condensed", family: fYanoneKaffeesatz.style.fontFamily, weights: [200, 300, 400, 500, 600, 700] },
  { name: "Mohave", group: "Condensed", family: fMohave.style.fontFamily, weights: [300, 400, 500, 600, 700] },
  { name: "Squada One", group: "Condensed", family: fSquadaOne.style.fontFamily, weights: [400] },
  { name: "Francois One", group: "Condensed", family: fFrancoisOne.style.fontFamily, weights: [400] },
  { name: "Asap Condensed", group: "Condensed", family: fAsapCondensed.style.fontFamily, weights: [200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Stint Ultra Condensed", group: "Condensed", family: fStintUltraCondensed.style.fontFamily, weights: [400] },
  { name: "Tulpen One", group: "Condensed", family: fTulpenOne.style.fontFamily, weights: [400] },
  { name: "Stick No Bills", group: "Condensed", family: fStickNoBills.style.fontFamily, weights: [200, 300, 400, 500, 600, 700, 800] },
  { name: "Gloock", group: "Serif", family: fGloock.style.fontFamily, weights: [400] },
  { name: "Young Serif", group: "Serif", family: fYoungSerif.style.fontFamily, weights: [400] },
  { name: "DM Serif Display", group: "Serif", family: fDMSerifDisplay.style.fontFamily, weights: [400] },
  { name: "DM Serif Text", group: "Serif", family: fDMSerifText.style.fontFamily, weights: [400] },
  { name: "Abril Fatface", group: "Serif", family: fAbrilFatface.style.fontFamily, weights: [400] },
  { name: "Bodoni Moda", group: "Serif", family: fBodoniModa.style.fontFamily, weights: [400, 500, 600, 700, 800, 900] },
  { name: "Playfair Display", group: "Serif", family: fPlayfairDisplay.style.fontFamily, weights: [400, 500, 600, 700, 800, 900] },
  { name: "Playfair", group: "Serif", family: fPlayfair.style.fontFamily, weights: [300, 400, 500, 600, 700, 800, 900] },
  { name: "Fraunces", group: "Serif", family: fFraunces.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Instrument Serif", group: "Serif", family: fInstrumentSerif.style.fontFamily, weights: [400] },
  { name: "Newsreader", group: "Serif", family: fNewsreader.style.fontFamily, weights: [200, 300, 400, 500, 600, 700, 800] },
  { name: "Literata", group: "Serif", family: fLiterata.style.fontFamily, weights: [200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Cormorant", group: "Serif", family: fCormorant.style.fontFamily, weights: [300, 400, 500, 600, 700] },
  { name: "Cormorant Garamond", group: "Serif", family: fCormorantGaramond.style.fontFamily, weights: [300, 400, 500, 600, 700] },
  { name: "EB Garamond", group: "Serif", family: fEBGaramond.style.fontFamily, weights: [400, 500, 600, 700, 800] },
  { name: "Libre Baskerville", group: "Serif", family: fLibreBaskerville.style.fontFamily, weights: [400, 500, 600, 700] },
  { name: "Libre Caslon Display", group: "Serif", family: fLibreCaslonDisplay.style.fontFamily, weights: [400] },
  { name: "Baskervville", group: "Serif", family: fBaskervville.style.fontFamily, weights: [400, 500, 600, 700] },
  { name: "Bitter", group: "Serif", family: fBitter.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Lora", group: "Serif", family: fLora.style.fontFamily, weights: [400, 500, 600, 700] },
  { name: "Merriweather", group: "Serif", family: fMerriweather.style.fontFamily, weights: [300, 400, 500, 600, 700, 800, 900] },
  { name: "Source Serif 4", group: "Serif", family: fSourceSerif4.style.fontFamily, weights: [200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Crimson Pro", group: "Serif", family: fCrimsonPro.style.fontFamily, weights: [200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Spectral", group: "Serif", family: fSpectral.style.fontFamily, weights: [200, 300, 400, 500, 600, 700, 800] },
  { name: "Marcellus", group: "Serif", family: fMarcellus.style.fontFamily, weights: [400] },
  { name: "Cinzel", group: "Serif", family: fCinzel.style.fontFamily, weights: [400, 500, 600, 700, 800, 900] },
  { name: "Prata", group: "Serif", family: fPrata.style.fontFamily, weights: [400] },
  { name: "Italiana", group: "Serif", family: fItaliana.style.fontFamily, weights: [400] },
  { name: "Gilda Display", group: "Serif", family: fGildaDisplay.style.fontFamily, weights: [400] },
  { name: "Yeseva One", group: "Serif", family: fYesevaOne.style.fontFamily, weights: [400] },
  { name: "Chonburi", group: "Serif", family: fChonburi.style.fontFamily, weights: [400] },
  { name: "Rozha One", group: "Serif", family: fRozhaOne.style.fontFamily, weights: [400] },
  { name: "Limelight", group: "Serif", family: fLimelight.style.fontFamily, weights: [400] },
  { name: "Gupter", group: "Serif", family: fGupter.style.fontFamily, weights: [400, 500, 700] },
  { name: "Caudex", group: "Serif", family: fCaudex.style.fontFamily, weights: [400, 700] },
  { name: "Petrona", group: "Serif", family: fPetrona.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Brygada 1918", group: "Serif", family: fBrygada1918.style.fontFamily, weights: [400, 500, 600, 700] },
  { name: "Besley", group: "Serif", family: fBesley.style.fontFamily, weights: [400, 500, 600, 700, 800, 900] },
  { name: "Hedvig Letters Serif", group: "Serif", family: fHedvigLettersSerif.style.fontFamily, weights: [400] },
  { name: "Noto Serif Display", group: "Serif", family: fNotoSerifDisplay.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Viaoda Libre", group: "Serif", family: fViaodaLibre.style.fontFamily, weights: [400] },
  { name: "Rufina", group: "Serif", family: fRufina.style.fontFamily, weights: [400, 700] },
  { name: "Oranienbaum", group: "Serif", family: fOranienbaum.style.fontFamily, weights: [400] },
  { name: "Cormorant SC", group: "Serif", family: fCormorantSC.style.fontFamily, weights: [300, 400, 500, 600, 700] },
  { name: "Castoro Titling", group: "Serif", family: fCastoroTitling.style.fontFamily, weights: [400] },
  { name: "Forum", group: "Serif", family: fForum.style.fontFamily, weights: [400] },
  { name: "Della Respira", group: "Serif", family: fDellaRespira.style.fontFamily, weights: [400] },
  { name: "Bona Nova", group: "Serif", family: fBonaNova.style.fontFamily, weights: [400, 700] },
  { name: "Gowun Batang", group: "Serif", family: fGowunBatang.style.fontFamily, weights: [400, 700] },
  { name: "Shippori Mincho", group: "Serif", family: fShipporiMincho.style.fontFamily, weights: [400, 500, 600, 700, 800] },
  { name: "Zen Antique", group: "Serif", family: fZenAntique.style.fontFamily, weights: [400] },
  { name: "Kaisei Tokumin", group: "Serif", family: fKaiseiTokumin.style.fontFamily, weights: [400, 500, 700, 800] },
  { name: "Inknut Antiqua", group: "Serif", family: fInknutAntiqua.style.fontFamily, weights: [300, 400, 500, 600, 700, 800, 900] },
  { name: "Vollkorn", group: "Serif", family: fVollkorn.style.fontFamily, weights: [400, 500, 600, 700, 800, 900] },
  { name: "Gelasio", group: "Serif", family: fGelasio.style.fontFamily, weights: [400, 500, 600, 700] },
  { name: "Domine", group: "Serif", family: fDomine.style.fontFamily, weights: [400, 500, 600, 700] },
  { name: "Roboto Serif", group: "Serif", family: fRobotoSerif.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "IBM Plex Serif", group: "Serif", family: fIBMPlexSerif.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700] },
  { name: "Roboto Slab", group: "Slab", family: fRobotoSlab.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Zilla Slab", group: "Slab", family: fZillaSlab.style.fontFamily, weights: [300, 400, 500, 600, 700] },
  { name: "Arvo", group: "Slab", family: fArvo.style.fontFamily, weights: [400, 700] },
  { name: "Josefin Slab", group: "Slab", family: fJosefinSlab.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700] },
  { name: "Aleo", group: "Slab", family: fAleo.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Crete Round", group: "Slab", family: fCreteRound.style.fontFamily, weights: [400] },
  { name: "Hepta Slab", group: "Slab", family: fHeptaSlab.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Solway", group: "Slab", family: fSolway.style.fontFamily, weights: [300, 400, 500, 700, 800] },
  { name: "Rokkitt", group: "Slab", family: fRokkitt.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "BioRhyme", group: "Slab", family: fBioRhyme.style.fontFamily, weights: [200, 300, 400, 500, 600, 700, 800] },
  { name: "Kreon", group: "Slab", family: fKreon.style.fontFamily, weights: [300, 400, 500, 600, 700] },
  { name: "Patua One", group: "Slab", family: fPatuaOne.style.fontFamily, weights: [400] },
  { name: "Sanchez", group: "Slab", family: fSanchez.style.fontFamily, weights: [400] },
  { name: "Bree Serif", group: "Slab", family: fBreeSerif.style.fontFamily, weights: [400] },
  { name: "Podkova", group: "Slab", family: fPodkova.style.fontFamily, weights: [400, 500, 600, 700, 800] },
  { name: "Trocchi", group: "Slab", family: fTrocchi.style.fontFamily, weights: [400] },
  { name: "Chakra Petch", group: "Technical", family: fChakraPetch.style.fontFamily, weights: [300, 400, 500, 600, 700] },
  { name: "Orbitron", group: "Technical", family: fOrbitron.style.fontFamily, weights: [400, 500, 600, 700, 800, 900] },
  { name: "Oxanium", group: "Technical", family: fOxanium.style.fontFamily, weights: [200, 300, 400, 500, 600, 700, 800] },
  { name: "Tektur", group: "Technical", family: fTektur.style.fontFamily, weights: [400, 500, 600, 700, 800, 900] },
  { name: "Space Mono", group: "Technical", family: fSpaceMono.style.fontFamily, weights: [400, 700] },
  { name: "JetBrains Mono", group: "Technical", family: fJetBrainsMono.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800] },
  { name: "Martian Mono", group: "Technical", family: fMartianMono.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800] },
  { name: "Geist Mono", group: "Technical", family: fGeistMono.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "IBM Plex Mono", group: "Technical", family: fIBMPlexMono.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700] },
  { name: "DM Mono", group: "Technical", family: fDMMono.style.fontFamily, weights: [300, 400, 500] },
  { name: "Fira Code", group: "Technical", family: fFiraCode.style.fontFamily, weights: [300, 400, 500, 600, 700] },
  { name: "Red Hat Mono", group: "Technical", family: fRedHatMono.style.fontFamily, weights: [300, 400, 500, 600, 700] },
  { name: "Sometype Mono", group: "Technical", family: fSometypeMono.style.fontFamily, weights: [400, 500, 600, 700] },
  { name: "Azeret Mono", group: "Technical", family: fAzeretMono.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Spline Sans Mono", group: "Technical", family: fSplineSansMono.style.fontFamily, weights: [300, 400, 500, 600, 700] },
  { name: "Syne Mono", group: "Technical", family: fSyneMono.style.fontFamily, weights: [400] },
  { name: "Major Mono Display", group: "Technical", family: fMajorMonoDisplay.style.fontFamily, weights: [400] },
  { name: "Share Tech", group: "Technical", family: fShareTech.style.fontFamily, weights: [400] },
  { name: "Share Tech Mono", group: "Technical", family: fShareTechMono.style.fontFamily, weights: [400] },
  { name: "Rajdhani", group: "Technical", family: fRajdhani.style.fontFamily, weights: [300, 400, 500, 600, 700] },
  { name: "Aldrich", group: "Technical", family: fAldrich.style.fontFamily, weights: [400] },
  { name: "Audiowide", group: "Technical", family: fAudiowide.style.fontFamily, weights: [400] },
  { name: "Electrolize", group: "Technical", family: fElectrolize.style.fontFamily, weights: [400] },
  { name: "Quantico", group: "Technical", family: fQuantico.style.fontFamily, weights: [400, 700] },
  { name: "Saira", group: "Technical", family: fSaira.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Saira Stencil One", group: "Technical", family: fSairaStencilOne.style.fontFamily, weights: [400] },
  { name: "Nova Square", group: "Technical", family: fNovaSquare.style.fontFamily, weights: [400] },
  { name: "Iceland", group: "Technical", family: fIceland.style.fontFamily, weights: [400] },
  { name: "Sixtyfour", group: "Technical", family: fSixtyfour.style.fontFamily, weights: [400] },
  { name: "Silkscreen", group: "Technical", family: fSilkscreen.style.fontFamily, weights: [400, 700] },
  { name: "Pixelify Sans", group: "Technical", family: fPixelifySans.style.fontFamily, weights: [400, 500, 600, 700] },
  { name: "Jersey 10", group: "Technical", family: fJersey10.style.fontFamily, weights: [400] },
  { name: "VT323", group: "Technical", family: fVT323.style.fontFamily, weights: [400] },
  { name: "Press Start 2P", group: "Technical", family: fPressStart2P.style.fontFamily, weights: [400] },
  { name: "Doto", group: "Technical", family: fDoto.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Jura", group: "Technical", family: fJura.style.fontFamily, weights: [300, 400, 500, 600, 700] },
  { name: "Wallpoet", group: "Technical", family: fWallpoet.style.fontFamily, weights: [400] },
  { name: "Stalinist One", group: "Technical", family: fStalinistOne.style.fontFamily, weights: [400] },
  { name: "Gugi", group: "Technical", family: fGugi.style.fontFamily, weights: [400] },
  { name: "Turret Road", group: "Technical", family: fTurretRoad.style.fontFamily, weights: [200, 300, 400, 500, 700, 800] },
  { name: "Genos", group: "Technical", family: fGenos.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Blinker", group: "Technical", family: fBlinker.style.fontFamily, weights: [100, 200, 300, 400, 600, 700, 800, 900] },
  { name: "Bruno Ace", group: "Technical", family: fBrunoAce.style.fontFamily, weights: [400] },
  { name: "Big Shoulders Stencil", group: "Technical", family: fBigShouldersStencil.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Stardos Stencil", group: "Technical", family: fStardosStencil.style.fontFamily, weights: [400, 700] },
  { name: "Allerta Stencil", group: "Technical", family: fAllertaStencil.style.fontFamily, weights: [400] },
  { name: "Expletus Sans", group: "Technical", family: fExpletusSans.style.fontFamily, weights: [400, 500, 600, 700] },
  { name: "Megrim", group: "Technical", family: fMegrim.style.fontFamily, weights: [400] },
  { name: "Monoton", group: "Technical", family: fMonoton.style.fontFamily, weights: [400] },
  { name: "Bagel Fat One", group: "Playful", family: fBagelFatOne.style.fontFamily, weights: [400] },
  { name: "Chango", group: "Playful", family: fChango.style.fontFamily, weights: [400] },
  { name: "Righteous", group: "Playful", family: fRighteous.style.fontFamily, weights: [400] },
  { name: "Fredoka", group: "Playful", family: fFredoka.style.fontFamily, weights: [300, 400, 500, 600, 700] },
  { name: "Baloo 2", group: "Playful", family: fBaloo2.style.fontFamily, weights: [400, 500, 600, 700, 800] },
  { name: "Grandstander", group: "Playful", family: fGrandstander.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Comfortaa", group: "Playful", family: fComfortaa.style.fontFamily, weights: [300, 400, 500, 600, 700] },
  { name: "Varela Round", group: "Playful", family: fVarelaRound.style.fontFamily, weights: [400] },
  { name: "Quicksand", group: "Playful", family: fQuicksand.style.fontFamily, weights: [300, 400, 500, 600, 700] },
  { name: "Chewy", group: "Playful", family: fChewy.style.fontFamily, weights: [400] },
  { name: "Luckiest Guy", group: "Playful", family: fLuckiestGuy.style.fontFamily, weights: [400] },
  { name: "Shrikhand", group: "Playful", family: fShrikhand.style.fontFamily, weights: [400] },
  { name: "Lobster", group: "Playful", family: fLobster.style.fontFamily, weights: [400] },
  { name: "Pacifico", group: "Playful", family: fPacifico.style.fontFamily, weights: [400] },
  { name: "Caprasimo", group: "Playful", family: fCaprasimo.style.fontFamily, weights: [400] },
  { name: "Modak", group: "Playful", family: fModak.style.fontFamily, weights: [400] },
  { name: "Cherry Bomb One", group: "Playful", family: fCherryBombOne.style.fontFamily, weights: [400] },
  { name: "Rubik Bubbles", group: "Playful", family: fRubikBubbles.style.fontFamily, weights: [400] },
  { name: "DynaPuff", group: "Playful", family: fDynaPuff.style.fontFamily, weights: [400, 500, 600, 700] },
  { name: "Sniglet", group: "Playful", family: fSniglet.style.fontFamily, weights: [400, 800] },
  { name: "Mochiy Pop One", group: "Playful", family: fMochiyPopOne.style.fontFamily, weights: [400] },
  { name: "Potta One", group: "Playful", family: fPottaOne.style.fontFamily, weights: [400] },
  { name: "RocknRoll One", group: "Playful", family: fRocknRollOne.style.fontFamily, weights: [400] },
  { name: "Reggae One", group: "Playful", family: fReggaeOne.style.fontFamily, weights: [400] },
  { name: "Poetsen One", group: "Playful", family: fPoetsenOne.style.fontFamily, weights: [400] },
  { name: "Chicle", group: "Playful", family: fChicle.style.fontFamily, weights: [400] },
  { name: "Galindo", group: "Playful", family: fGalindo.style.fontFamily, weights: [400] },
  { name: "Boogaloo", group: "Playful", family: fBoogaloo.style.fontFamily, weights: [400] },
  { name: "Fugaz One", group: "Playful", family: fFugazOne.style.fontFamily, weights: [400] },
  { name: "Racing Sans One", group: "Playful", family: fRacingSansOne.style.fontFamily, weights: [400] },
  { name: "Kaushan Script", group: "Playful", family: fKaushanScript.style.fontFamily, weights: [400] },
  { name: "Permanent Marker", group: "Playful", family: fPermanentMarker.style.fontFamily, weights: [400] },
  { name: "Caveat Brush", group: "Playful", family: fCaveatBrush.style.fontFamily, weights: [400] },
  { name: "Gochi Hand", group: "Playful", family: fGochiHand.style.fontFamily, weights: [400] },
  { name: "Bangers", group: "Playful", family: fBangers.style.fontFamily, weights: [400] },
  { name: "Londrina Solid", group: "Playful", family: fLondrinaSolid.style.fontFamily, weights: [100, 300, 400, 900] },
  { name: "Rampart One", group: "Playful", family: fRampartOne.style.fontFamily, weights: [400] },
  { name: "Train One", group: "Playful", family: fTrainOne.style.fontFamily, weights: [400] },
  { name: "Emilys Candy", group: "Playful", family: fEmilysCandy.style.fontFamily, weights: [400] },
  { name: "Vina Sans", group: "Playful", family: fVinaSans.style.fontFamily, weights: [400] },
  { name: "Oi", group: "Playful", family: fOi.style.fontFamily, weights: [400] },
  { name: "Gluten", group: "Playful", family: fGluten.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Nabla", group: "Playful", family: fNabla.style.fontFamily, weights: [400] },
  { name: "Honk", group: "Playful", family: fHonk.style.fontFamily, weights: [400] },
  { name: "Foldit", group: "Playful", family: fFoldit.style.fontFamily, weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { name: "Workbench", group: "Playful", family: fWorkbench.style.fontFamily, weights: [400] },
  { name: "Bungee Shade", group: "Playful", family: fBungeeShade.style.fontFamily, weights: [400] },
  { name: "Rubik Glitch", group: "Playful", family: fRubikGlitch.style.fontFamily, weights: [400] },
  { name: "Faster One", group: "Playful", family: fFasterOne.style.fontFamily, weights: [400] },
];

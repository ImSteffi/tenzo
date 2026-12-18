# Käte splat: fotodest heroni

Pildistamine: `PILDISTAMINE.md`. See fail räägib, mis saab fotodest edasi.

## Lühidalt

```bash
# WSL-is, repo juurest (/mnt/c/Users/Steven/Desktop/code/tenzo)
bash concepts/hand-splat/make.sh "/mnt/c/Users/Steven/Downloads/hand-splat/seeria-1" seeria-1
```

Siis vaata: `http://localhost:3000/landing/page?hands=seeria-1` ja kontrolli pilti `concepts/hand-splat/seeria-1-rig.png`.

Aega võtab umbes 5–15 minutit (COLMAP protsessoril, treenimine RTX 5090 peal).

## Mis seal toimub

1. **Fotod** (`make_splat.py`, samm 1): JPG/PNG/HEIC, pööratakse püsti, kuni 1600 px.
2. **Kus iga foto tehti** (samm 2): COLMAP läbi `pycolmap`-i, kõik paarid omavahel (fotosid on vähe), üks kaamera kõigile. Taust (tuba) aitab siin, sellepärast taust ei ole ühevärviline. Seejärel moonutuseta pildid.
3. **Mis on käsi ja telefon** (samm 3): BiRefNet (`rembg`, sama mudel mis `/code/img3d`), iga pildi kohta mask.
4. **Treenimine** (samm 4): `gsplat` 1.5.3 (img3d keskkonnast), ainult põhivärv (meie renderdaja muud ei joonista), iga sammu taga juhuslik taustavärv, nii et kõik maskist väljas jääb läbipaistvaks. Algpunktid ainult need COLMAP-i punktid, mis jäävad enamikus piltides maski sisse.
5. **Telefon roheliste splattide järgi** (samm 5): rohelise ekraani splattidest tuleb klaasi tasapind, suurus ja keskpunkt; tume kaamera auk näitab, kumb ots on vasak. Siis splat pööratakse ja skaleeritakse meetritesse (telefon `--phone-mm`, vaikimisi 146,6 mm), rohelised splatid ja kõik, mis on käte lõuendist kaugemal, lõigatakse ära.
6. **Pöidlad** (sama samm): klaasi ees olevad heledad splatid on pöidlad; tipp on kõige sissepoole ulatuv ots. Lülid (juur, sõrmeliiges, viimane liiges, tipp) **arvatakse** pöidla suuna ja tavaliste pikkuste järgi. Need tuleb `-rig.png` pealt üle vaadata ja vajadusel `.json`-is käsitsi nihutada.
7. **.sog**: `to-sog.sh` (splat-transform `/code/3D-platform/frontend/node_modules`-ist, nvm-i node'iga, nagu toa `scene.sog`).

Tulemus: `public/landing/hands/<nimi>.sog` + `<nimi>.json` (rig). Vahetöö jääb `~/hand-splat-work/<nimi>/` (COLMAP, maskid, .ply). Sama nimega uuesti käivitades alustatakse olemasolevast; `--redo prep,sfm,mask,train` teeb sammu uuesti.

## Rig (`<nimi>.json`)

Kõik faili enda koordinaatides, meetrites (renderdaja pöörab iga skänni 180° ümber z, nii et telefoni "paremale" on faili -x ja "alla" +y).

- `phone`: telefoni vasak ülanurk ning üks ühik paremale ja alla (ühikud nagu `hands.ts`: telefon 195 × 90, klaas 3,5 ühikut servast).
- `distance`: kaamera kaugus telefonist (m). Telefon on lehel täpselt seal, kus joonistatud telefon.
- `thumbs.left/right.joints`: 4 punkti juurest tipuni; `radius`: pöidla jämedus igas punktis (m); `blend`: kui kaugel liigesest kaalutakse kahe lüli vahel (m); `hinge` (valikuline): telg, mille ümber sõrmeliiges ja viimane liiges painduvad.
- `photographed`: kus pöidla tipp fotodel oli (telefoniühikutes). Lehe pöidla sihtmärgist arvutatakse nihe selle suhtes.

## Renderdaja

- `app/landing/page/live/held.ts`: laeb splati ja rigi, seob iga splati kahe luuga (pöidla 3 lüli kummalgi käel + liikumatu käsi), liigese juures sujuv kaalumine; pöidla tipp viiakse sihtmärki (summutatud vähimruutude IK, juur liigub kõige rohkem, lülidel nurgapiirid). Kuhu pöial ei ulatu, sinna liigub ta nii kaugele kui saab, mööda klaasi.
- Sihtmärgid annab `app/landing/page/hands.ts` (sama, mis liigutab joonistatud pöidlaid: päästik, joystick, libistus `swipe.ts` järgi).
- Ekraani ristküliku sees klaasi taga olevaid splatte ei joonistata (telefoni tagakülg, sõrmed), sest seal paistab läbi tuba.
- Käed on oma lõuendil joonistatud käte kohal, sama töölõime teine WebGL; kaamera ei liigu, seega liikumatud splatid sorteeritakse üks kord ja igas kaadris ainult pöidlad.

## Test

- Sünteetiline test-käsi: `node concepts/hand-splat/test-hands.mjs <väljund>` teeb .ply ja .json, `to-sog.sh` .sog-i. Valmis: `/landing/page?hands=test`.
- Otsast lõpuni (15.12): `test-hands.mjs --green` (roheline ekraan) + `test-photos.py` panevad käed Kopenhaageni toa splati sisse ja teevad juhendi järgi 36 "fotot". `make.sh` nende peal: kõik 36 paigutati, ~2 min treenimist, ekraan leiti (küljesuhe 2,25, peab olema 2,27), pöidla tipud ~4 ühiku täpsusega. Tulemus: `/landing/page?hands=test-photos`, pöidlad liiguvad.
- Toa fotod (`public/steven home/First floor/photos`, `--no-mask --no-rig`): COLMAP ja treenimine töötavad ka päris telefonifotodega.
- Mõõdetud peata Edge'is: käte poseerimine, sorteerimine ja joonistamine ~1,4 ms kaadris.

Leitud ja parandatud testi käigus: BiRefNet võib rohelise ekraani (ja pöidlad selle peal) taustaks pidada, seepärast täidetakse maski augud; ühtlane roheline annab vähe splatte, seepärast leitakse klaas fotode rohelisest (vokslid), normaal kaamerate suunast; COLMAP-i punkte on nahal vähe, seepärast lisatakse algpunkte maskide kestast.

## Teada asjad

- `hands.ts` libistus (paremalt 158 → 100 telefoniühikut) on päris pöidla jaoks liiga pikk: test-käsi ulatub ~155-ni. Kui päris rig on olemas, tuleb libistuse ulatus (`SWIPE`) ja puudutuse märgi koht sellele sobitada.
- Pöidla lülide asukohad arvatakse. Esimesel korral tuleb need pildi järgi üle vaadata.
- Päris fotodega pole seda veel tehtud (fotosid pole).
- Testis tuli telefon heros mõni protsent suurem kui joonistatud telefon ja klaasi servas on rohekas ääris. Päris fotodega vaadata, vajadusel `--phone-mm` või klaasi mõõdu protsentiilid.
- rembg jookseb protsessoril (onnxruntime ei leia CUDA 13 teeki), maskid võtavad ~3 min.

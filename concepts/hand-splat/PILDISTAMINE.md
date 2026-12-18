# Käte splat: pildistamise juhend

Eesmärk: 32–40 teravat fotot sinu kätest, mis hoiavad telefoni landscape'is nagu pildistades. Neist tehakse käte splat, kus hiljem liiguvad ainult pöidlad (vajutus päästikule, libistus üle ekraani). Kõik fotod peavad olema samast hetkest: **käed ei tohi vahepeal liikuda.**

## Vaja läheb
- **Telefon, mida hoiad.** Sellel peab olema roheline ekraan: saada endale `roheline-ekraan.png` (samas kaustas), ava see täisekraanil ja keera heledus umbes 50% peale (liiga hele ekraan värvib pöidlad roheliseks). Lülita automaatne lukustus välja.
- **Teine inimene** ja teine telefon, millega pildistada.
- **Laud ja tool.** Küünarnukid toetuvad lauale, siis püsivad käed paigal.

## Asend
- Hoia telefoni landscape'is, dünaamiline saar (kaamera auk) **vasakul**.
- Sõrmed on telefoni taga, pöidlad ees:
  - **parem pöial** ekraani paremas servas, keskel, seal kus on kaamera päästik;
  - **vasak pöial** ekraani vasakus alanurgas.
- Pöidlad puudutavad ekraani kergelt, mitte ei suru.
- Telefon on rindkere ees umbes 30 cm kaugusel, nagu pildistaksid toas midagi enda ees.
- Võta mugav asend, mida suudad 1–2 minutit hoida. Hinga rahulikult ja ära liiguta sõrmi.

## Valgus ja taust
- Ühtlane, pehme valgus: päevavalgus aknast või lae valgus. Ei otsest päikest ega teravaid varje.
- Taust võib olla tavaline tuba. Ühtlane valge sein on halvem, sest splat vajab ümbruses mustreid, et aru saada, kust iga foto tehti.
- Ära kanna sõrmuseid ega käekella. Varrukad üles küünarnukini või ühevärvilised.

## Kaamera seaded (pildistav telefon)
- Tavaline 1× objektiiv. Ei portreerežiimi, ei välku, Live Photo välja.
- Vajuta ja hoia ekraanil kätel, kuni ilmub "AE/AF lukk": fookus ja säri jäävad kõigil fotodel samaks.
- Iga foto peab olema terav. Kui mõni on udune, tee see uuesti.

## Fotod (umbes 36)
Pildistaja liigub käte ümber kaarega, 40–60 cm kauguselt. Käed ja telefon täidavad umbes 60% kaadrist ning jäävad alati kaadri keskele.

1. **Keskmine rida, käte kõrguselt:** kaar vasakult paremale, umbes 70° vasakule kuni 70° paremale, 12 fotot (iga 10–12° järel).
2. **Ülemine rida, umbes 30° ülevalt:** sama kaar, 12 fotot.
3. **Alumine rida, umbes 20° alt:** sama kaar, 8 fotot.
4. **Otse eest:** 4 fotot, kaks kaugemalt ja kaks lähemalt mõlemast pöidlast.

Kogu seeria peaks valmima alla 2 minuti. Kui käed liiguvad, alusta otsast. Tee **kaks seeriat**, et oleks varu.

## Lisaks: liigutuse video
Pärast fotosid filmi 10–15 sekundit otse eest: parem pöial vajutab 4 korda päästikut, siis libistab 4–5 korda paremalt vasakule üle ekraani, vasak pöial liigub veidi. Seda läheb vaja viitena, kuidas päris pöial liigub.

## Kuhu panna
Pane kõik fotod ja video kausta `C:\Users\Steven\Downloads\hand-splat` (iga seeria eraldi alamkausta) ja ütle uues sessioonis, et need on olemas.

## Mis edasi
1. Fotodest tehakse splat (`make.sh`, vt `TOOVOOG.md`). Siis vaatame, kas see on piisavalt terav.
2. Kui on, eraldatakse pöidlad lülideks ja meie renderdaja paneb need liikuma koos kaamera UI, päästiku ja ringivaatamise tõmmetega (`app/landing/page/swipe.ts`, `hands.ts`).
3. Kui ei ole, saavad samad fotod viiteks Higgsfieldi videoklippidele.

# Rörelse och strid i 0.25.8

Kör `npm start` i projektroten. Använd serverns adress om porten avviker. Testerna kräver Python, Playwright och Chromium. Inspelningarna kräver även FFmpeg. Kör i en separat testprofil.

```sh
python tools/motion.py http://127.0.0.1:8080/ 0
python tools/check.py http://127.0.0.1:8080/ bilder
python tools/check.py http://127.0.0.1:8080/ bilder --walk
python tools/check.py http://127.0.0.1:8080/ bilder --bosses
python tools/delete_save.py http://127.0.0.1:8080/
```

Byt 0 i första kommandot mot 1–9 för att spela in ett enskilt moment. Inspelningarna använder spelets motor, placerar ut figurerna och styr kameran. Simuleringen går i 60 steg per sekund med en sparad bild vart femte steg. Klippen saknar ljud. Bildtakten i klippen mäter inte hur snabbt spelet går på en vanlig dator.

| Prov | Omfattning |
|---|---|
| Rörelse | Sprint, utmattning, återhämtning, rullning, smygande, bommen, klättring, hö, låda, flöjt, ridning, markslag med hammaren, simning och dykning. |
| Strid | Laddat och tungt hugg, stöt, rull-, hopp- och sprintanfall, block, parering, motanfall, träffstopp, angriparnas vinklar, gard, röda krukor och skadetak vid tre bossars fasbyten. |
| Styrning | Tangenttryck i Chromium, simulerade handkontrollknappar och virtuella knapptryck. Ingen fysisk handkontroll eller mobil användes. |
| Områden och sparfiler | 108 ingångar i 44 områden, 540 markprov, början fram till Aetheria, äldre sparning och separat radering av två testfiler. |
| Film | Alla sju bossarnas entréer och fall. Testet aktiverar dödsscenerna direkt. Det är ingen genomspelning av alla bosskamper. |

# Testprotokoll för prototyp 0.24

Testerna kördes i en tillfällig webbläsarprofil med Playwright, Chromium 131 och SwiftShader. Scenproven använder spelets spelslinga med fasta tidssteg och reproducerbar slump. De använder även förflyttningar och anrop via window.__realm. De är delprov av kampanjen. Startkommandona står i README.

| Prov | Resultat och avgränsning |
|---|---|
| Start och prolog | Från titeln via öppningen, huset, hemön och Hollowbrook till Aetheria. Räddningen återgick till fritt spel. Det andra valet nådde titankampen. |
| Sparning | En sparfil från 0.21.3 i format v2 lästes in. Maren var räddad och Cello stod på marken vid lägret. Provet täcker inte alla kombinationer av sparade föremål och delvis lösta pussel. |
| Åtta vyer | Samma slumpfrö, klockslag, väder och manuella kameror i de sju områdena. Titelrenderingen mäts vid samma tidpunkt. Havsbilden använder en undervattenskamera. Simningen genom området ingår inte i detta prov. |
| Mark | 108 ingångar i 44 områden. En stråle mitt i varje ingång och fyra med 45 cm förskjutning. Totalt 540 av 540 träffar efter rättningar. Byn inkluderar den upphöjda vägen. |
| Gång | 108 av 108 korta gångprov med spelarkapseln. Efter 25 tidssteg för att landa får Cello 14 steg med styrning och 20 steg för att stanna. Vid varje ingång kontrolleras förflyttning och markkontakt eller simläge. Provet går inte längs varje staket eller hela vägen mellan ingångarna. |
| Val och slut | Båda grenarna i vart och ett av de fem valen. Esc stannade vid första valet. De tre epilogerna nådde eftertexterna, som avslutades med testanrop. Cello vaknade hemma, fick styrningen tillbaka och stod på golvet. Alla 32 kombinationer har inte körts. |
| Scener | Alla sex reliker med överlämning. Titanens nedslag och Serens ingripande i Willowmere. Två syner av Kronos. Sju bossentréer via förhandsvisningen i rätt arena och sju fall via bossens dödshändelse. Striderna spelades inte hela vägen till seger. |
| Inställningar och ljud | Grafikprofilen växlades och Retro mode slogs av och på. Web Audio skapade alla fyra rumssvar och spelade upp testklipp. Ingen subjektiv lyssningsbedömning har gjorts. |
| Tekniskt | Inga registrerade JavaScript- eller shaderfel i de godkända körningarna. Inga saknade speltillgångar i bildproven. JavaScript-filerna i src kontrollerades också med Node. |

## Modellprov

- 22 bildpar från 0.23 och 0.24 med samma kamera eller klippmanus. Elva detaljvyer, sju landskap och fyra berättelsebilder. Porträtten använder tillfälliga uppställningar. Maren står upp, asklingen är flyttad till Aetheria och Grumble visas på hemön. Löpbilden använder verklig hastighetsvektor och 18 steg om en sextiondels sekund. En kontroll kräver att benen svingar isär. Slump, partiklar och tider för laddning kan ändå ge mindre skillnader.
- Kroppens triangellista växlade från 43 329 till 24 696 och 13 430 och tillbaka utan byte av skelett. Alla fem materialkanaler rapporterade 2 048 pixlar i båda riktningarna. Titel och värld delade färgkarta. Inget byte till reservmodellen registrerades.
- I ett isolerat prov fick vänster fot ett simulerat markprov 7,5 cm över höger fot. Fotledernas höjdskillnad blev 9,0 cm. Det är en approximation. Avståndet från vänster knoge till sköldens centrum var 9,6 cm i vila, 7,5 cm i försvar och 9,6 cm efteråt.
- Gångprovet och delar av bossprovet kördes under utvecklingen av 0.24. Därefter ändrades bland annat klädfärger, djurens former och ljuset i dialoger. Det färdiga bygget kontrollerades med prolog-, mark-, scen-, bild- och riggproven. Loggar finns i tools/results.

## Bildfrekvens

Separat körning med den vanliga bildslingan vid hemmet, 960 × 540 i webbläsaren, adaptiv upplösning avstängd, tre uppvärmningsbilder och 45 mätbilder. Miljön använde processorn för all grafik. Den korta mätningen kan påverkas av shaderkompilering.

| Profil | Intern upplösning | Bilder/s |
|---|---|---|
| High | 960 × 540 | 2,6 |
| Low | 672 × 378 | 4,9 |

Målet på 60 bilder/s är inte verifierat. Kör tools/measure.py på måldatorn med längre mättid och kontrollera att den rapporterar datorns grafikprocessor. På mobil återstår prov av både bildfrekvens och pekstyrning.

## Kvarvarande arbete

- Cellos kropp är riggad och texturerad, med automatisk nätförenkling och UV-projektion. Manuell retopologi, separat ansiktskarta i 4K, kompletta hand- och fotlösningar, rörelseinspelning och individuellt skulpterade människor och djur återstår. Hår och tyg rör sig med kod.
- Materialen strömmas per område. Geometri, modellpaket och vissa ljud läses fortfarande vid start. Miljöernas materialkartor är JPEG. KTX2 och meshopt används för Cellos kropp. Övriga modeller, kaskadskuggor och full volymetrisk atmosfär återstår. Ljusstrålar är en skärmeffekt.
- Bossar och reliker delar kameramallar. Flera berättelseavsnitt använder fortfarande dialog och textkort. Valen ger ljus- och partikelreaktioner samt sina ursprungliga följder. Alla har ännu inte egen koreografi. Inga nyinspelade repliker eller läppsynk finns.
- Ingen ny spelmotor för fysik, större ombyggnad av strider, nya sidouppdrag eller förlängning av fängelsehålorna ingår i denna etapp. En obruten genomspelning och mätning av speltid per fängelsehåla återstår.

# Blotter Art Research Brief

Purpose: groundwork for print-prep software that creates legal, undosed blotter-style art using historical format conventions, visual tropes, and modern image generation.

Safety boundary: this brief covers art, paper, printing, perforation, collecting, and visual history only. It intentionally excludes any instructions for applying drugs to paper or preparing controlled substances.

## Working Definition

Blotter art is printed, stamped, or hand-drawn artwork on absorbent paper that is usually perforated into a grid of small squares. Historically, the format is associated with LSD distribution, but a large contemporary market exists for "vanity blotter": legal, undipped, collectible perforated paper created solely as art.

The medium is unusual because the format is both image and grid. A sheet can operate as:

- a single full-sheet picture split into small square fragments;
- a repeated tile or logo, one image per square;
- a hybrid, where local icons repeat while a larger composition emerges from the sheet.

## Confirmed Historical Arc

- Late 1960s: LSD counterculture, psychedelic poster art, underground comix, Grateful Dead concert culture, Ken Kesey and the Merry Pranksters, and San Francisco visual culture all feed the iconography around the medium.
- Around 1970: LSD begins appearing on perforated blotter paper. MAPS describes early underground production as secretive, with hand-cranked perforation machines used one direction at a time, then rotated 90 degrees for the cross cuts.
- 1970s-1980s: graphics become a batch identity system: designs can mark origin, maker, dosage reputation, or scene affiliation. The visual language borrows from psychedelic posters, underground comics, Op Art, cartoons, religion, occult imagery, and satire.
- 1980s-1990s: Mark McCloud, a San Francisco artist and former professor, becomes the key collector, archivist, and scene-maker. His Institute of Illegal Images becomes the best-known archive.
- 1990s onward: "vanity blotter" grows: signed, numbered, undosed sheets made for collectors. MAPS credits Tom Lyttle and collaborators with early signed editions by psychedelic/counterculture figures including Timothy Leary, Albert Hofmann, Ken Kesey, Robert Anton Wilson, Alexander Shulgin, and others.
- 2000s-2020s: contemporary editions use archival pigment printing, professional perforation, artist collaborations, and gallery/online collector markets. MIT Press published Erik Davis's Blotter: The Untold Story of an Acid Medium in 2024, in collaboration with McCloud's archive.

## Smithsonian Claim

I could not verify a Smithsonian Institution exhibition dedicated to blotter art from current search results. The strongest confirmed institutional/academic markers are MIT Press, Harvard Divinity School's Center for the Study of World Religions hosting Erik Davis, MAPS, and major media coverage such as WIRED and SFGate. Treat the "Smithsonian exhibit" claim as unconfirmed until a primary Smithsonian page or catalog record is found.

## The "Kessler Run" Clue

I found no evidence for a blotter-art object or movement called "Kessler Run." The likely intended references are:

- Ken Kesey, central 1960s counterculture figure linked to the Merry Pranksters and Acid Tests.
- Zane Kesey, Ken Kesey's son, who has printed/perforated contemporary legal blotter art through Key-Z Productions and collaborations.
- 1xRUN, the Detroit fine-art edition publisher that collaborated with Zane Kesey on Bicycle Day blotter print series.

So, for software naming and tribute research, "Kesey / 1xRUN / Bicycle Day editions" is the confirmed cluster. "Kessler Run" should be kept as a fuzzy alias only.

## Traditional Format Specs

The dominant collector format:

- Sheet size: 7.5 x 7.5 inches.
- Grid: 30 x 30.
- Total squares: 900.
- Individual square: 0.25 x 0.25 inch.
- Aspect ratio: 1:1.
- Perforation: full grid, typically vertical and horizontal cuts.

Other known formats:

- 9.5 x 11 inch sheets with borders and more than 900 squares appear in contemporary editions.
- Smaller mini sheets and partial panels are common in collector markets.
- Some vintage or unusual examples use nonstandard tab counts.

Print-prep implication:

- The software should default to a 7.5 inch square artboard with 0.25 inch grid.
- At 300 DPI, default canvas is 2250 x 2250 px and each square is 75 x 75 px.
- At 600 DPI, default canvas is 4500 x 4500 px and each square is 150 x 150 px.
- Export should include optional bleed, trim marks, perf overlay, numbered grid proof, and a "clean art only" version.

## Paper, Ink, Printing, and Perforation

Historically and commercially reported materials:

- Absorbent blotting paper; contemporary sellers describe heavy absorbent blotting paper.
- Common modern seller spec: 250 GSM blotting paper.
- Modern collector editions often use archival pigment print on perforated blotter paper.
- Some contemporary sellers specify plant-based or food-grade inks.
- MAPS notes four-color separation printing for many modern sheets.
- MAPS also records one producer using hemp-blend paper with soy-based edible inks.
- Early perforation could be done by hand-cranked machines; contemporary perforation is often professional die cutting or dedicated hand-operated machines.

Software implication:

- Generate CMYK-friendly output and warn about fine-line loss at 0.25 inch tile scale.
- Offer a proof mode that simulates perforation lines at real scale.
- Include paper profiles as metadata presets: "archival pigment", "absorbent 250 GSM", "plant-based ink", "soy/hemp homage".
- Never imply the output is suitable for ingestion or any controlled-substance use.

## Visual Language and Tropes

Core visual families:

- Psychedelic poster language: saturated color, contour waves, hand-lettered energy, radial balance, optical vibration.
- Underground comix: bold ink, irreverent characters, grotesque humor, Zap Comix-adjacent texture.
- Cartoon appropriation: Felix the Cat, Mighty Mouse, Goofy, Mickey as Sorcerer's Apprentice, Cheshire Cat, Snoopy, Bart Simpson, Beavis and Butt-Head, South Park, SpongeBob.
- Grateful Dead iconography: dancing bears, lightning skull/Steal Your Face motifs, roses, skeletons, concert-poster linework.
- Mystical/religious: Jesus, Buddha, Shiva, Dalai Lama, Eye of Horus, pentagrams, Tetragrammaton, Knights of Malta shields, pyramids, UFOs, astrology.
- Op Art and pattern: moire, fractals, kaleidoscopes, paisley, tessellation, mandalas, checkerboards.
- Political/satirical: FBI emblems, Gorbachev/Gorby acid, anti-authoritarian seals, fake institutional graphics.
- Science/history tributes: Albert Hofmann, Bicycle Day, molecular diagrams, lab/bicycle motifs.

Important design mechanic:

- Blotter art rewards images that survive fragmentation. A viewer sees the whole sheet, but each tab may become a small abstract/comic/icon fragment. The best designs work at both scales.

## Notable People, Archives, and Producers

- Mark McCloud: artist, former professor, central collector/archivist; founder of the Institute of Illegal Images.
- Erik Davis: author of Blotter: The Untold Story of an Acid Medium, currently the strongest comprehensive art-historical source.
- Tom Lyttle: writer/publisher and vanity blotter producer; MAPS article author.
- Jon Hanna: collaborator in signed fundraising blotter editions.
- Adam Stanhope: collector/publisher associated with The Bust Book and prosecution-evidence documentation.
- Alex Grey: Purple Jesus / Carbon Jesus imagery became an iconic early 1990s blotter story.
- Stanley Mouse and Alton Kelley: Grateful Dead-associated visual language; "Roses" signed blotter editions appear in MAPS account.
- Rick Griffin: psychedelic poster/Jesus/Alice imagery appears in blotter collections.
- Frank Kozik: Tribute to Preston Blair cited as a blotter image.
- Robert Crumb: Mr. Natural imagery cited in early blotter art.
- Mati Klarwein: Santana Abraxas artwork later appeared as blotter art.
- Zane Kesey: contemporary legal blotter printer/perforator; Key-Z Productions; collaborator with 1xRUN.
- Contemporary scene examples mentioned in sources/markets: Killer Acid, Ben Frost, Brandon Boyd, Denial, Glenn Barr, Leni Sinclair, Luke Chueh, Mike Giant, Niagara, Ricky Powell, Tavar Zawacki/Above, Ziero Muko, Jon Blackburn.

## Hall-of-Fame / Tribute Candidates

These are not necessarily public-domain or legally reusable. Treat them as inspiration categories unless licensing is secured.

- Purple Jesus / Carbon Jesus: Alex Grey-linked, early 1990s California lore, Mark McCloud story.
- Felix the Cat: classic early cartoon blotter motif; blue/yellow variants and reproductions circulate.
- Grateful Dead bears and roses: deeply tied to Deadhead/counterculture blotter aesthetics.
- Eye of Horus: cited by MAPS as a very old blotter-art example included with a special Bust Book edition.
- Mr. Natural: R. Crumb underground comix image, cited as early seized blotter.
- Mickey Sorcerer's Apprentice / Goofy / Cheshire Cat: early cartoon motifs.
- FBI Emblems / Gorby: satirical/political sheet lineage.
- Abraxas: psychedelic album-cover-to-blotter appropriation lineage.
- Bicycle Day / Hofmann bike: contemporary legal homage format.
- Tetragrammaton / Knights of Malta / occult shields: iconic mystical-symbol grid language.

## Copyright and Legal Notes for Software

- Many iconic references are copyrighted or trademarked. The software should avoid directly generating named characters or protected logos unless the user provides licensed artwork or chooses a parody/fair-use workflow with legal review.
- Build a "homage mode" that captures structure and period cues without copying protected characters: rubber-hose cartoon cat silhouette, dancing mascot energy, 1970s concert-poster roses, occult shield geometry, vintage cereal-box satire, etc.
- Include explicit metadata: "Undosed art print. No controlled substances. For collecting/framing only."
- Add export watermarks/labels only as optional margin text, not over the artwork.

## Software Feature Seeds

1. Artboard presets:
   - Classic: 7.5 in square, 30 x 30, 900 tabs.
   - Large edition: 9.5 x 11 in, configurable grid.
   - Mini panel: configurable rows/columns.

2. Generation modes:
   - Full-sheet image.
   - Per-tab repeating icon.
   - Nine-panel poster.
   - Kaleidoscope/mandala.
   - Faux-vintage collector sheet.
   - Signed/numbered vanity edition border.

3. Prompt builder:
   - Era: early 1970s, late 1980s, early 1990s, contemporary vanity blotter.
   - Motif family: cartoon homage, Deadhead, occult, Op Art, satire, science/Bicycle Day, cyberdelic.
   - Layout: full image, repeated micro-icons, checkerboard, radial, central medallion, border narrative.
   - Print constraints: 0.25 inch tab readability, high contrast, no tiny text, linework thickness.

4. Print/export:
   - High-res PNG/TIFF/PDF.
   - Separate layers: art, perf grid, bleed/trim, numbering, proof labels.
   - CMYK soft proof or ICC warning.
   - Real-scale preview.
   - Optional "per-tab crop sheet" for checking each square.

5. Quality checks:
   - Ensure no text becomes unreadable after grid overlay.
   - Check each 75 px or 150 px tile for blank/low-information cells.
   - Flag overly thin lines and moire that will vanish or alias in print.
   - Check protected-character/name prompts and offer safer homage alternatives.

## Sources Consulted

- MAPS, "LSD Blotter Art" by Thomas Lyttle, Summer 2004: https://maps.org/news/bulletin/lsd-blotter-art/
- MIT Press, Erik Davis, Blotter: The Untold Story of an Acid Medium: https://mitpress.mit.edu/9780262048507/blotter/
- Harvard CSWR event page on Erik Davis's Blotter: https://cswr.hds.harvard.edu/news/05/08/2024/psychedelics-and-future-religion-book-talk-blotter-untold-story-acid-medium
- WIRED, "Inside the LSD Museum That the DEA Somehow Hasn't Torn to the Ground": https://www.wired.com/2016/02/inside-the-lsd-museum-that-the-dea-somehow-hasnt-torn-to-the-ground/
- SFGate, "SF's Institute of Illegal Images is like an LSD museum": https://www.sfgate.com/sf-culture/article/institute-of-illegal-images-lsd-art-16615568.php
- MonsterFresh, "1xRUN & Zane Kesey Unveil Bicycle Day 2018 Blotter Print Series": https://monsterfresh.com/art/bicycle-day-lsd-acid-blotter-art/
- Leaf Nation, "Blotter Paper: The Art of LSD Lives On": https://leafmagazines.com/culture/blotter-paper-the-art-of-lsd-lives-on/
- Blotter Store, Grateful Dead Bears product specs: https://blotterstore.com/products/bears-blotter-art
- LSDBlotter.art, Felix the Cat Blue reproduction specs: https://www.lsdblotter.art/product/felix-the-cat-blue-blotter-art-reproduction-by-j-blackburn/

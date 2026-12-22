# Stretching catalog — content and sources

Prepared December 13, 2026 for the sixty-story Sprout Reading expansion.

## Delivered content

`src/stories-stretching.json` contains **eighteen original English passages**, matching the Stretching IDs, titles, categories, and settings in `src/catalog-expansion.json`. It adds **54 multiple-choice questions and 72 authored vocabulary entries**. The two existing Stretching stories remain outside this file; the integrator combines them with these eighteen.

Each new passage has six pages, 223–255 words, and no page longer than 46 words. The set contains 4,389 passage words. `wordCount` was computed with the project's actual `tokenize` function in `src/reading-engine.ts`; `readingMinutes` is `Math.ceil(wordCount / 60)`, an interface estimate rather than a fluency standard.

Five passages explain factual subjects. Thirteen are contemporary fiction. Fictional characters, conversations, classroom measurements, projects, and family memories are invented. Illustrative child/guide scenes in factual passages are not reports of actual visits.

“Stretching” is an adult-selected practice grouping. These texts have not been independently leveled, classroom-piloted, or certified as a curriculum. Literacy-editor and representation review remain release work.

## Factual passages and primary references

### The Baobab’s Long Story

The passage concerns the African baobab, `Adansonia digitata`, in Senegal. Its factual foundation covers native range, seasonal leaf loss, trunk water storage, bat visits/pollination, and shelter. It avoids speculative tree ages, medical uses, legendary claims, and treating all baobab species as identical.

- [Kew, Plants of the World Online: Adansonia digitata](https://powo.science.kew.org/taxon/558628-1) — taxonomy, native range including Senegal, and seasonally dry habitat.
- [SANBI, PlantZAfrica: Adansonia digitata](https://pza.sanbi.org/adansonia-digitata) — flower/pollination and tree characteristics. Southern African calendar months in this profile are not transferred to Senegal.
- [Di Lucchio and colleagues: Leaf phenology of thirteen African origins of baobab](https://pmc.ncbi.nlm.nih.gov/articles/PMC6262930/) — original research on leaf development and environmental conditions; supports a qualified seasonal account.
- [San Diego Zoo Wildlife Alliance: Baobab](https://animals.sandiegozoo.org/animals/baobab) — institutional plant profile covering stored water, leaf loss, nectar visitors, and habitat. Trunk storage is described as tissue moisture, not an open pool of drinking water.

### Why the Coral Reef Matters

The geographic frame is Belize. Reef-building coral animals, accumulated skeletons, coral/algae relationships, habitat, and bleaching are distinguished. The passage explicitly avoids equating bleaching with certain death.

- [NOAA: Are corals animals or plants?](https://oceanservice.noaa.gov/facts/coral.html) — coral biology, algae partnership, and bleaching/survival distinction.
- [US EPA: Basic information about coral reefs](https://www.epa.gov/coral-reefs/basic-information-about-coral-reefs) — skeletal structure, living surface, habitat, and connected communities.
- [US EPA: Threats to coral reefs](https://www.epa.gov/coral-reefs/threats-coral-reefs) — warming and pollution pressures.
- [UNESCO: Belize Barrier Reef Reserve System](https://whc.unesco.org/en/list/764) — the Belize reef setting. The passage does not reproduce tourism rankings or unsupported claims about one particular reef's present condition.

### Following the Monarchs

The main account is specifically the eastern North American migratory population, including central Mexican oyamel forests and successive generations during the northward expansion. It does not imply that all monarchs follow one route or that one butterfly completes every stage.

- [US Fish & Wildlife Service: Monarch](https://www.fws.gov/species/monarch-danaus-plexippus) — population distinctions, seasonal movements, milkweed, and adult nectar needs.
- [National Park Service: Continental Nomads](https://www.nps.gov/subjects/pollinators/migratingmonarchs.htm) — successive generations and the forest wintering context.
- [US Fish & Wildlife Service: Monarch migration map](https://www.fws.gov/media/monarch-butterfly-migration-map) — eastern population's central-Mexico wintering and northern breeding range.

### How a City Stays Cool

Singapore provides the setting for shade, plant cooling, reflective surfaces, and careful measurement. The passage makes no universal temperature-reduction promise and distinguishes pavement surface temperature from air temperature.

- [NParks annual report: Transforming Singapore into a City in Nature](https://www.nparks.gov.sg/portals/annualreport/chapters/transforming-singapore-into-a-city-in-nature/) — Singapore's tree cover, shade, and thermal-comfort work.
- [Ow and colleagues: Cooling impact of two tropical trees](https://www.tandfonline.com/doi/abs/10.1080/03071375.2024.2403288) — original research on shade/transpiration and outdoor thermal conditions.
- [NTU Singapore: Outdoor study of cool paint coatings](https://www.ntu.edu.sg/news/detail/cool-paint-coatings-help-city-dwellers-feel-up-to-1.5-degrees-celsius-cooler-study-finds) — research team's account of reflective coatings tested outdoors. Numerical effect sizes are deliberately omitted from the passage.
- [NIST: How to measure air temperature accurately](https://www.nist.gov/how-do-you-measure-it/how-do-you-measure-air-temperature-accurately) — sheltering sensors from direct radiation while allowing airflow. The student comparison is an illustrative activity, not a claim to meet professional weather-station siting standards.

### Stars over the Desert

The imagined observer and local guide are at a safe dark viewing site in Namibia. The science concerns light pollution, apparent brightness, star color, and Earth's rotation. No invented Indigenous constellations or claims that stars remain physically stationary are included.

- [NASA: Skywatching FAQ](https://science.nasa.gov/skywatching/faq/) — observing conditions, light pollution, and beginning with unaided eyes.
- [NASA: Stars in an Exoplanet World](https://science.nasa.gov/exoplanets/stars/) — light output, distance, color, and temperature.
- [NASA Goddard: Night sky questions](https://imagine.gsfc.nasa.gov/ask_astro/night_sky.html) — apparent nightly motion caused by Earth's rotation. The passage does not equate apparent brightness with distance alone.

## Scientific context in fiction

The fictional investigations use evidence, repeated measurements, and explicit uncertainty. They report invented classroom events, not measured findings from real schools.

- **The Day the River Changed:** [USGS: Turbidity and water](https://www.usgs.gov/water-science-school/science/turbidity-and-water) supports rain/runoff as a possible source of suspended material. The characters do not diagnose the cause or safety of a particular river from its color, and they do not touch or taste the water.
- **A Fair Test:** [National Weather Service observation guidance](https://www.weather.gov/media/directives/010_pdfs/pd01013015curr.pdf) supports accounting for obstruction effects on rain collection. The classroom exercise matches containers, height, and timing; it is not a professional precipitation-station installation guide.
- **The Water Watchers:** the children measure a leak with adult supervision; the school caretaker performs the repair. All observations and outcomes are fictional.

## Representation and editorial decisions

The settings follow the assigned contemporary communities rather than presenting one character as representative of an entire culture. The invitation story uses two bilingual versions, each pairing English with one additional home language; adult speakers check meaning. No actual unreviewed translation is presented.

**A Story Worth Saving** follows a Diné girl's grandfather recounting his personal first-bicycle memory. It contains no ceremonial material, sacred tradition, or invented cultural lore. He chooses whether to record, reviews the edit, and decides what may be shared.

The wheelchair-using child in **The Invention Club** is a named co-designer who sets requirements, tests the model, and receives credit. Other plots concern public transport, music, family objects, scientific observation, access, reading choices, and friendship. Artwork should follow the manifest's modern settings without adding stereotyped costumes or ceremonial motifs.

## Validation performed

A Node validation script imported the actual `tokenize` and `normalize` helpers and checked:

- Exactly eighteen unique IDs, in manifest order; exact titles, categories, and Stretching level.
- Word counts, rounded reading estimates, 200–280-word limit, five-to-seven-page limit, and sixty-word page cap.
- Three questions per story; three distinct options; valid correct-answer indexes.
- Every evidence excerpt is an exact contiguous substring of a story paragraph.
- Four vocabulary entries per story; every headword occurs in the passage after the same normalization the app uses.
- Correct-answer positions are distributed evenly: eighteen each at indexes 0, 1, and 2.

The author also reviewed question/answer coherence, inference support, explanations, plot distinctions, and the boundary between fictional scenes and factual claims. These checks establish structural consistency, not independent educational assessment. The parent integrator owns catalog merge, artwork mapping, runtime tests, and final verification.

/**
 * Recorded narration assets, keyed by story id. Mirrors story-covers.ts.
 * A story listed here is read aloud from its recorded narration (with
 * word-by-word timing) instead of the device text-to-speech voice.
 * Only included stories have a recording. Custom text never leaves the device.
 */
export type NarrationWord = { word: string; start: number; end: number };
export type NarrationParagraph = { paragraph: number; start: number; end: number; words: NarrationWord[] };
export type StoryNarrationAsset = { audio: number | string; duration: number; paragraphs: NarrationParagraph[] };

const aBetterRouteTimings = require('../assets/audio/a-better-route.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const aBridgeForBeetlesTimings = require('../assets/audio/a-bridge-for-beetles.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const aFairTestTimings = require('../assets/audio/a-fair-test.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const aHomeForPipTimings = require('../assets/audio/a-home-for-pip.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const aKindHelloTimings = require('../assets/audio/a-kind-hello.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const aLetterForGrandpaTimings = require('../assets/audio/a-letter-for-grandpa.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const aMarketFullOfMathTimings = require('../assets/audio/a-market-full-of-math.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const aMessageInTwoLanguagesTimings = require('../assets/audio/a-message-in-two-languages.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const aMoonlitLookTimings = require('../assets/audio/a-moonlit-look.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const aNestInTheTreeTimings = require('../assets/audio/a-nest-in-the-tree.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const aSnackToShareTimings = require('../assets/audio/a-snack-to-share.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const aStoryWorthSavingTimings = require('../assets/audio/a-story-worth-saving.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const followingTheMonarchsTimings = require('../assets/audio/following-the-monarchs.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const howACityStaysCoolTimings = require('../assets/audio/how-a-city-stays-cool.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const howButterfliesGrowTimings = require('../assets/audio/how-butterflies-grow.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const lightOnThePathTimings = require('../assets/audio/light-on-the-path.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const maxsFirstSwimTimings = require('../assets/audio/maxs-first-swim.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const meetThePenguinsTimings = require('../assets/audio/meet-the-penguins.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const miloAndTheMuseumTimings = require('../assets/audio/milo-and-the-museum.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const roomOnTheBenchTimings = require('../assets/audio/room-on-the-bench.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const starsOverTheDesertTimings = require('../assets/audio/stars-over-the-desert.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theBaobabsLongStoryTimings = require('../assets/audio/the-baobabs-long-story.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theBookBicycleTimings = require('../assets/audio/the-book-bicycle.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theBusyBeeTimings = require('../assets/audio/the-busy-bee.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theChessboardAtTheParkTimings = require('../assets/audio/the-chessboard-at-the-park.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theColorHuntTimings = require('../assets/audio/the-color-hunt.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theDayTheRiverChangedTimings = require('../assets/audio/the-day-the-river-changed.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theGardenOnTheBusTimings = require('../assets/audio/the-garden-on-the-bus.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theGardenSignTimings = require('../assets/audio/the-garden-sign.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theGreatPaperPlaneTestTimings = require('../assets/audio/the-great-paper-plane-test.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theInventionClubTimings = require('../assets/audio/the-invention-club.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theLastSeatOnTheFerryTimings = require('../assets/audio/the-last-seat-on-the-ferry.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theLibraryCatTimings = require('../assets/audio/the-library-cat.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theLittleBoatTimings = require('../assets/audio/the-little-boat.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theLongWayHomeTimings = require('../assets/audio/the-long-way-home.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theLostButtonTimings = require('../assets/audio/the-lost-button.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theMapInTheAtticTimings = require('../assets/audio/the-map-in-the-attic.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theMissingMittenTimings = require('../assets/audio/the-missing-mitten.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theMuseumOfSmallThingsTimings = require('../assets/audio/the-museum-of-small-things.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theNeighborhoodRadioTimings = require('../assets/audio/the-neighborhood-radio.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theNightTheLightsWentOutTimings = require('../assets/audio/the-night-the-lights-went-out.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theOwlAfterDarkTimings = require('../assets/audio/the-owl-after-dark.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theRainyDayBandTimings = require('../assets/audio/the-rainy-day-band.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theRedKiteTimings = require('../assets/audio/the-red-kite.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theRobotWithAJobTimings = require('../assets/audio/the-robot-with-a-job.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theRooftopGardenTimings = require('../assets/audio/the-rooftop-garden.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theSecretOfTheTidePoolTimings = require('../assets/audio/the-secret-of-the-tide-pool.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theSilentRehearsalTimings = require('../assets/audio/the-silent-rehearsal.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theSnowDayInventionTimings = require('../assets/audio/the-snow-day-invention.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theSoundOfATeamTimings = require('../assets/audio/the-sound-of-a-team.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theSoupDaySurpriseTimings = require('../assets/audio/the-soup-day-surprise.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theTeamWithNoCaptainTimings = require('../assets/audio/the-team-with-no-captain.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theTreeThatSharesTimings = require('../assets/audio/the-tree-that-shares.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const theWaterWatchersTimings = require('../assets/audio/the-water-watchers.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const tinySeedsBigChangeTimings = require('../assets/audio/tiny-seeds-big-change.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const waterForTheLittlePlantTimings = require('../assets/audio/water-for-the-little-plant.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const whatMakesAShadowTimings = require('../assets/audio/what-makes-a-shadow.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const whatTheRainRevealedTimings = require('../assets/audio/what-the-rain-revealed.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const wheelsThatHelpTimings = require('../assets/audio/wheels-that-help.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const whereRainComesFromTimings = require('../assets/audio/where-rain-comes-from.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

const whyTheCoralReefMattersTimings = require('../assets/audio/why-the-coral-reef-matters.timings.json') as {
  duration: number;
  paragraphs: NarrationParagraph[];
};

export const STORY_NARRATION: Record<string, StoryNarrationAsset> = {
  'a-better-route': {
    audio: require('../assets/audio/a-better-route.mp3'),
    duration: aBetterRouteTimings.duration,
    paragraphs: aBetterRouteTimings.paragraphs,
  },
  'a-bridge-for-beetles': {
    audio: require('../assets/audio/a-bridge-for-beetles.mp3'),
    duration: aBridgeForBeetlesTimings.duration,
    paragraphs: aBridgeForBeetlesTimings.paragraphs,
  },
  'a-fair-test': {
    audio: require('../assets/audio/a-fair-test.mp3'),
    duration: aFairTestTimings.duration,
    paragraphs: aFairTestTimings.paragraphs,
  },
  'a-home-for-pip': {
    audio: require('../assets/audio/a-home-for-pip.mp3'),
    duration: aHomeForPipTimings.duration,
    paragraphs: aHomeForPipTimings.paragraphs,
  },
  'a-kind-hello': {
    audio: require('../assets/audio/a-kind-hello.mp3'),
    duration: aKindHelloTimings.duration,
    paragraphs: aKindHelloTimings.paragraphs,
  },
  'a-letter-for-grandpa': {
    audio: require('../assets/audio/a-letter-for-grandpa.mp3'),
    duration: aLetterForGrandpaTimings.duration,
    paragraphs: aLetterForGrandpaTimings.paragraphs,
  },
  'a-market-full-of-math': {
    audio: require('../assets/audio/a-market-full-of-math.mp3'),
    duration: aMarketFullOfMathTimings.duration,
    paragraphs: aMarketFullOfMathTimings.paragraphs,
  },
  'a-message-in-two-languages': {
    audio: require('../assets/audio/a-message-in-two-languages.mp3'),
    duration: aMessageInTwoLanguagesTimings.duration,
    paragraphs: aMessageInTwoLanguagesTimings.paragraphs,
  },
  'a-moonlit-look': {
    audio: require('../assets/audio/a-moonlit-look.mp3'),
    duration: aMoonlitLookTimings.duration,
    paragraphs: aMoonlitLookTimings.paragraphs,
  },
  'a-nest-in-the-tree': {
    audio: require('../assets/audio/a-nest-in-the-tree.mp3'),
    duration: aNestInTheTreeTimings.duration,
    paragraphs: aNestInTheTreeTimings.paragraphs,
  },
  'a-snack-to-share': {
    audio: require('../assets/audio/a-snack-to-share.mp3'),
    duration: aSnackToShareTimings.duration,
    paragraphs: aSnackToShareTimings.paragraphs,
  },
  'a-story-worth-saving': {
    audio: require('../assets/audio/a-story-worth-saving.mp3'),
    duration: aStoryWorthSavingTimings.duration,
    paragraphs: aStoryWorthSavingTimings.paragraphs,
  },
  'following-the-monarchs': {
    audio: require('../assets/audio/following-the-monarchs.mp3'),
    duration: followingTheMonarchsTimings.duration,
    paragraphs: followingTheMonarchsTimings.paragraphs,
  },
  'how-a-city-stays-cool': {
    audio: require('../assets/audio/how-a-city-stays-cool.mp3'),
    duration: howACityStaysCoolTimings.duration,
    paragraphs: howACityStaysCoolTimings.paragraphs,
  },
  'how-butterflies-grow': {
    audio: require('../assets/audio/how-butterflies-grow.mp3'),
    duration: howButterfliesGrowTimings.duration,
    paragraphs: howButterfliesGrowTimings.paragraphs,
  },
  'light-on-the-path': {
    audio: require('../assets/audio/light-on-the-path.mp3'),
    duration: lightOnThePathTimings.duration,
    paragraphs: lightOnThePathTimings.paragraphs,
  },
  'maxs-first-swim': {
    audio: require('../assets/audio/maxs-first-swim.mp3'),
    duration: maxsFirstSwimTimings.duration,
    paragraphs: maxsFirstSwimTimings.paragraphs,
  },
  'meet-the-penguins': {
    audio: require('../assets/audio/meet-the-penguins.mp3'),
    duration: meetThePenguinsTimings.duration,
    paragraphs: meetThePenguinsTimings.paragraphs,
  },
  'milo-and-the-museum': {
    audio: require('../assets/audio/milo-and-the-museum.mp3'),
    duration: miloAndTheMuseumTimings.duration,
    paragraphs: miloAndTheMuseumTimings.paragraphs,
  },
  'room-on-the-bench': {
    audio: require('../assets/audio/room-on-the-bench.mp3'),
    duration: roomOnTheBenchTimings.duration,
    paragraphs: roomOnTheBenchTimings.paragraphs,
  },
  'stars-over-the-desert': {
    audio: require('../assets/audio/stars-over-the-desert.mp3'),
    duration: starsOverTheDesertTimings.duration,
    paragraphs: starsOverTheDesertTimings.paragraphs,
  },
  'the-baobabs-long-story': {
    audio: require('../assets/audio/the-baobabs-long-story.mp3'),
    duration: theBaobabsLongStoryTimings.duration,
    paragraphs: theBaobabsLongStoryTimings.paragraphs,
  },
  'the-book-bicycle': {
    audio: require('../assets/audio/the-book-bicycle.mp3'),
    duration: theBookBicycleTimings.duration,
    paragraphs: theBookBicycleTimings.paragraphs,
  },
  'the-busy-bee': {
    audio: require('../assets/audio/the-busy-bee.mp3'),
    duration: theBusyBeeTimings.duration,
    paragraphs: theBusyBeeTimings.paragraphs,
  },
  'the-chessboard-at-the-park': {
    audio: require('../assets/audio/the-chessboard-at-the-park.mp3'),
    duration: theChessboardAtTheParkTimings.duration,
    paragraphs: theChessboardAtTheParkTimings.paragraphs,
  },
  'the-color-hunt': {
    audio: require('../assets/audio/the-color-hunt.mp3'),
    duration: theColorHuntTimings.duration,
    paragraphs: theColorHuntTimings.paragraphs,
  },
  'the-day-the-river-changed': {
    audio: require('../assets/audio/the-day-the-river-changed.mp3'),
    duration: theDayTheRiverChangedTimings.duration,
    paragraphs: theDayTheRiverChangedTimings.paragraphs,
  },
  'the-garden-on-the-bus': {
    audio: require('../assets/audio/the-garden-on-the-bus.mp3'),
    duration: theGardenOnTheBusTimings.duration,
    paragraphs: theGardenOnTheBusTimings.paragraphs,
  },
  'the-garden-sign': {
    audio: require('../assets/audio/the-garden-sign.mp3'),
    duration: theGardenSignTimings.duration,
    paragraphs: theGardenSignTimings.paragraphs,
  },
  'the-great-paper-plane-test': {
    audio: require('../assets/audio/the-great-paper-plane-test.mp3'),
    duration: theGreatPaperPlaneTestTimings.duration,
    paragraphs: theGreatPaperPlaneTestTimings.paragraphs,
  },
  'the-invention-club': {
    audio: require('../assets/audio/the-invention-club.mp3'),
    duration: theInventionClubTimings.duration,
    paragraphs: theInventionClubTimings.paragraphs,
  },
  'the-last-seat-on-the-ferry': {
    audio: require('../assets/audio/the-last-seat-on-the-ferry.mp3'),
    duration: theLastSeatOnTheFerryTimings.duration,
    paragraphs: theLastSeatOnTheFerryTimings.paragraphs,
  },
  'the-library-cat': {
    audio: require('../assets/audio/the-library-cat.mp3'),
    duration: theLibraryCatTimings.duration,
    paragraphs: theLibraryCatTimings.paragraphs,
  },
  'the-little-boat': {
    audio: require('../assets/audio/the-little-boat.mp3'),
    duration: theLittleBoatTimings.duration,
    paragraphs: theLittleBoatTimings.paragraphs,
  },
  'the-long-way-home': {
    audio: require('../assets/audio/the-long-way-home.mp3'),
    duration: theLongWayHomeTimings.duration,
    paragraphs: theLongWayHomeTimings.paragraphs,
  },
  'the-lost-button': {
    audio: require('../assets/audio/the-lost-button.mp3'),
    duration: theLostButtonTimings.duration,
    paragraphs: theLostButtonTimings.paragraphs,
  },
  'the-map-in-the-attic': {
    audio: require('../assets/audio/the-map-in-the-attic.mp3'),
    duration: theMapInTheAtticTimings.duration,
    paragraphs: theMapInTheAtticTimings.paragraphs,
  },
  'the-missing-mitten': {
    audio: require('../assets/audio/the-missing-mitten.mp3'),
    duration: theMissingMittenTimings.duration,
    paragraphs: theMissingMittenTimings.paragraphs,
  },
  'the-museum-of-small-things': {
    audio: require('../assets/audio/the-museum-of-small-things.mp3'),
    duration: theMuseumOfSmallThingsTimings.duration,
    paragraphs: theMuseumOfSmallThingsTimings.paragraphs,
  },
  'the-neighborhood-radio': {
    audio: require('../assets/audio/the-neighborhood-radio.mp3'),
    duration: theNeighborhoodRadioTimings.duration,
    paragraphs: theNeighborhoodRadioTimings.paragraphs,
  },
  'the-night-the-lights-went-out': {
    audio: require('../assets/audio/the-night-the-lights-went-out.mp3'),
    duration: theNightTheLightsWentOutTimings.duration,
    paragraphs: theNightTheLightsWentOutTimings.paragraphs,
  },
  'the-owl-after-dark': {
    audio: require('../assets/audio/the-owl-after-dark.mp3'),
    duration: theOwlAfterDarkTimings.duration,
    paragraphs: theOwlAfterDarkTimings.paragraphs,
  },
  'the-rainy-day-band': {
    audio: require('../assets/audio/the-rainy-day-band.mp3'),
    duration: theRainyDayBandTimings.duration,
    paragraphs: theRainyDayBandTimings.paragraphs,
  },
  'the-red-kite': {
    audio: require('../assets/audio/the-red-kite.mp3'),
    duration: theRedKiteTimings.duration,
    paragraphs: theRedKiteTimings.paragraphs,
  },
  'the-robot-with-a-job': {
    audio: require('../assets/audio/the-robot-with-a-job.mp3'),
    duration: theRobotWithAJobTimings.duration,
    paragraphs: theRobotWithAJobTimings.paragraphs,
  },
  'the-rooftop-garden': {
    audio: require('../assets/audio/the-rooftop-garden.mp3'),
    duration: theRooftopGardenTimings.duration,
    paragraphs: theRooftopGardenTimings.paragraphs,
  },
  'the-secret-of-the-tide-pool': {
    audio: require('../assets/audio/the-secret-of-the-tide-pool.mp3'),
    duration: theSecretOfTheTidePoolTimings.duration,
    paragraphs: theSecretOfTheTidePoolTimings.paragraphs,
  },
  'the-silent-rehearsal': {
    audio: require('../assets/audio/the-silent-rehearsal.mp3'),
    duration: theSilentRehearsalTimings.duration,
    paragraphs: theSilentRehearsalTimings.paragraphs,
  },
  'the-snow-day-invention': {
    audio: require('../assets/audio/the-snow-day-invention.mp3'),
    duration: theSnowDayInventionTimings.duration,
    paragraphs: theSnowDayInventionTimings.paragraphs,
  },
  'the-sound-of-a-team': {
    audio: require('../assets/audio/the-sound-of-a-team.mp3'),
    duration: theSoundOfATeamTimings.duration,
    paragraphs: theSoundOfATeamTimings.paragraphs,
  },
  'the-soup-day-surprise': {
    audio: require('../assets/audio/the-soup-day-surprise.mp3'),
    duration: theSoupDaySurpriseTimings.duration,
    paragraphs: theSoupDaySurpriseTimings.paragraphs,
  },
  'the-team-with-no-captain': {
    audio: require('../assets/audio/the-team-with-no-captain.mp3'),
    duration: theTeamWithNoCaptainTimings.duration,
    paragraphs: theTeamWithNoCaptainTimings.paragraphs,
  },
  'the-tree-that-shares': {
    audio: require('../assets/audio/the-tree-that-shares.mp3'),
    duration: theTreeThatSharesTimings.duration,
    paragraphs: theTreeThatSharesTimings.paragraphs,
  },
  'the-water-watchers': {
    audio: require('../assets/audio/the-water-watchers.mp3'),
    duration: theWaterWatchersTimings.duration,
    paragraphs: theWaterWatchersTimings.paragraphs,
  },
  'tiny-seeds-big-change': {
    audio: require('../assets/audio/tiny-seeds-big-change.mp3'),
    duration: tinySeedsBigChangeTimings.duration,
    paragraphs: tinySeedsBigChangeTimings.paragraphs,
  },
  'water-for-the-little-plant': {
    audio: require('../assets/audio/water-for-the-little-plant.mp3'),
    duration: waterForTheLittlePlantTimings.duration,
    paragraphs: waterForTheLittlePlantTimings.paragraphs,
  },
  'what-makes-a-shadow': {
    audio: require('../assets/audio/what-makes-a-shadow.mp3'),
    duration: whatMakesAShadowTimings.duration,
    paragraphs: whatMakesAShadowTimings.paragraphs,
  },
  'what-the-rain-revealed': {
    audio: require('../assets/audio/what-the-rain-revealed.mp3'),
    duration: whatTheRainRevealedTimings.duration,
    paragraphs: whatTheRainRevealedTimings.paragraphs,
  },
  'wheels-that-help': {
    audio: require('../assets/audio/wheels-that-help.mp3'),
    duration: wheelsThatHelpTimings.duration,
    paragraphs: wheelsThatHelpTimings.paragraphs,
  },
  'where-rain-comes-from': {
    audio: require('../assets/audio/where-rain-comes-from.mp3'),
    duration: whereRainComesFromTimings.duration,
    paragraphs: whereRainComesFromTimings.paragraphs,
  },
  'why-the-coral-reef-matters': {
    audio: require('../assets/audio/why-the-coral-reef-matters.mp3'),
    duration: whyTheCoralReefMattersTimings.duration,
    paragraphs: whyTheCoralReefMattersTimings.paragraphs,
  },
};

type WordClockState = {
  active: boolean;
  hidden: boolean;
  focused: boolean;
  paused: boolean;
  speaking: boolean;
  browsing: boolean;
  switching: boolean;
  finished: boolean;
};

/** Count whole foreground seconds. A tick never moves the child to another step. */
export function createWordClock(onTick: () => void) {
  const state: WordClockState = {
    active: false, hidden: false, focused: true, paused: true,
    speaking: false, browsing: false, switching: false, finished: false,
  };
  let timer: ReturnType<typeof setInterval> | undefined;
  return (patch: Partial<WordClockState>) => {
    Object.assign(state, patch);
    const running = state.active && state.focused && !state.hidden && !state.paused &&
      !state.speaking && !state.browsing && !state.switching && !state.finished;
    if (running && timer === undefined) {
      const id = setInterval(() => {
        if (timer === id) onTick();
      }, 1000);
      timer = id;
    } else if (!running && timer !== undefined) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

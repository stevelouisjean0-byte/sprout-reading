import { cursor, speedFor, type Clip, type SoundEvents } from './audio-plan.ts';

export type SoundPlayer = {
  readonly isLoaded: boolean;
  readonly currentTime: number;
  muted: boolean; volume: number; shouldCorrectPitch: boolean;
  setPlaybackRate(rate: number, quality: 'high'): void;
  seekTo(seconds: number, before?: number, after?: number): Promise<unknown>;
  play(): void; pause(): void; remove(): void;
  addListener(event: 'playbackStatusUpdate', heard: (status: { error?: unknown; didJustFinish?: boolean }) => void): { remove(): void };
};
export type SoundDevice = {
  /** Routes sound to the speaker and opens the sound session. */
  open(): Promise<unknown>;
  /** Opens the session again if the device closed it. */
  wake(): Promise<unknown>;
  /** A player that holds the session open from its first sound until it is removed. */
  load(source: Clip['source']): SoundPlayer;
};

/** A cold recording can take a while. One that has started and then stands still is asked again, and soon given up. */
const LOAD_MS = 12_000, STALL_MS = 4_000, NUDGE_MS = 500, LOOK_MS = 30;
const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/**
 * Plays short pieces of longer recordings, one after another.
 *
 * An iPhone closes its sound session a tenth of a second after a player pauses, unless another player still holds it.
 * The next piece used to start inside that moment and was cut off, so a direction played and its word never did.
 * Now the last player is kept, silent, until a newer one has made a sound. The next piece is also loaded while the
 * one before it plays, so there is no wait between them.
 */
export function clipPlayer(device: SoundDevice) {
  let held: SoundPlayer | undefined;
  const drop = (player: SoundPlayer) => { try { player.remove(); } catch { /* The device already let it go. */ } };
  const hold = (player: SoundPlayer) => {
    try { player.pause(); } catch { /* An interrupted session */ }
    const before = held;
    held = player;
    if (before && before !== player) drop(before);
  };

  return function playClips(clips: Clip[], rate: number, events: SoundEvents): () => void {
    let closed = false;
    let watchdog: ReturnType<typeof setTimeout> | undefined, look: ReturnType<typeof setInterval> | undefined;
    const prepare = (clip: Clip) => {
      const player = device.load(clip.source);
      const piece = { clip, player, started: false, finished: false, broken: false, gone: false, ready: Promise.resolve(), leave() {
        if (piece.gone) return;
        piece.gone = true;
        listener.remove();
        if (piece.started) hold(player); else drop(player);
      } };
      const listener = player.addListener('playbackStatusUpdate', status => {
        if (status.error) piece.broken = true;
        if (status.didJustFinish) piece.finished = true;
      });
      piece.ready = (async () => {
        while (!piece.gone && !piece.broken && !player.isLoaded) await wait(15);
        if (piece.gone || piece.broken) return;
        // A cold player can ignore a seek requested before it is ready.
        if (clip.start > 0) await player.seekTo(clip.start, 0, 0);
        if (piece.gone) return;
        player.muted = false;
        player.volume = 1;
        player.shouldCorrectPitch = true;
        player.setPlaybackRate(speedFor(rate), 'high');
      })().catch(() => { piece.broken = true; });
      return piece;
    };
    let now: ReturnType<typeof prepare> | undefined, soon: ReturnType<typeof prepare> | undefined;

    function stop() {
      if (closed) return;
      closed = true;
      clearTimeout(watchdog);
      clearInterval(look);
      now?.leave();
      soon?.leave();
    }
    function fail() {
      if (closed) return;
      stop();
      events.fail();
    }
    const within = (ms: number) => { clearTimeout(watchdog); watchdog = setTimeout(fail, ms); };

    /** Follows the piece that is playing to its end. */
    const toTheEnd = (piece: ReturnType<typeof prepare>) => new Promise<void>(resolve => {
      const { clip, player } = piece;
      let last = player.currentTime, moved = Date.now(), char = -1;
      within(STALL_MS);
      look = setInterval(() => {
        try {
          const time = player.currentTime;
          if (piece.broken) { fail(); return; }
          if (piece.finished || time >= clip.end) { clearInterval(look); resolve(); return; }
          if (time !== last) { last = time; moved = Date.now(); within(STALL_MS); }
          else if (Date.now() - moved >= NUDGE_MS) {
            moved = Date.now();
            void device.wake().then(() => { if (!closed && now === piece) player.play(); }).catch(() => undefined);
          }
          const at = cursor(clip, time);
          if (at !== undefined && at !== char) { char = at; events.position(at); }
        } catch { fail(); }
      }, LOOK_MS);
    });

    within(LOAD_MS);
    void (async () => {
      await device.open();
      for (let i = 0; i < clips.length && !closed; i++) {
        const piece = now = soon ?? prepare(clips[i]);
        soon = undefined;
        await piece.ready;
        if (closed) return;
        if (piece.broken) { fail(); return; }
        piece.started = true;
        piece.player.play();
        if (i + 1 < clips.length) soon = prepare(clips[i + 1]);
        await toTheEnd(piece);
        if (closed) return;
        piece.leave();
        within(LOAD_MS);
      }
      if (closed) return;
      stop();
      events.end();
    })().catch(fail);
    return stop;
  };
}

// Debounced, retrying save for one open note. The note stays dirty until a write actually succeeds, so a failed
// write (database locked, disk busy) is retried instead of being forgotten.

export interface Saver {
  /** Text changed: save after `delay` ms. */
  touch(delay: number): void;
  /** Save now. Resolves when the attempt is over; check `dirty` to see whether it worked. */
  flush(): Promise<void>;
  /** Stop retrying (another editor has taken over the unsaved text). */
  cancel(): void;
  readonly dirty: boolean;
}

interface Options {
  read: () => string;
  write: (text: string) => Promise<void>;
  onSaved: () => void;
  /** `giveUp` is true when the retries are used up; the text is then still unsaved. */
  onError: (e: unknown, giveUp: boolean) => void;
  maxRetries?: number;
  backoff?: (attempt: number) => number;
}

export function createSaver({ read, write, onSaved, onError, maxRetries = 6, backoff = (n) => Math.min(500 * 2 ** n, 10_000) }: Options): Saver {
  let version = 0; // bumped on every edit
  let saved = 0; // newest version known to be written
  let inflight = 0; // version currently being written
  let attempts = 0;
  let cancelled = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let chain: Promise<void> = Promise.resolve();

  const flush = (): Promise<void> => {
    clearTimeout(timer);
    if (cancelled || version === saved || version === inflight) return chain;
    const v = (inflight = version);
    const text = read();
    chain = chain
      .then(() => write(text))
      .then(
        () => {
          saved = Math.max(saved, v);
          attempts = 0;
          onSaved();
        },
        (e) => {
          inflight = saved;
          const giveUp = attempts >= maxRetries;
          onError(e, giveUp);
          if (!giveUp && !cancelled) timer = setTimeout(() => void flush(), backoff(attempts++));
        },
      );
    return chain;
  };

  return {
    touch(delay) {
      version++;
      attempts = 0;
      clearTimeout(timer);
      timer = setTimeout(() => void flush(), delay);
    },
    flush,
    cancel() {
      cancelled = true;
      clearTimeout(timer);
    },
    get dirty() {
      return version !== saved;
    },
  };
}

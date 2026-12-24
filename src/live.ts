export interface LivePhoto {
  kind: 'photo';
  /** A JPEG data URL. */
  photo: string;
  name: string;
  verdict: string;
  points: number;
  /** The player asked for a softer flash, so the second screen shouldn't flash either. */
  soft: boolean;
}

export interface LiveTotal {
  kind: 'total';
  total: number;
  headline: string;
}

/** What the game tells the second screen while someone is playing. */
export type LiveMessage = LivePhoto | LiveTotal | { kind: 'clear' };

let channel: BroadcastChannel | undefined;

function getChannel(): BroadcastChannel | undefined {
  if (typeof BroadcastChannel === 'undefined') return undefined;
  channel ??= new BroadcastChannel('pindrop.live');
  return channel;
}

export function tellTheWall(message: LiveMessage): void {
  getChannel()?.postMessage(message);
}

export function onLiveMessage(listener: (message: LiveMessage) => void): void {
  getChannel()?.addEventListener('message', (event: MessageEvent<unknown>) => {
    if (isLiveMessage(event.data)) listener(event.data);
  });
}

/** Checks something that arrived from another window before anything uses it. */
export function isLiveMessage(value: unknown): value is LiveMessage {
  if (typeof value !== 'object' || value === null) return false;
  const message = value as Record<string, unknown>;

  if (message.kind === 'clear') return true;
  if (message.kind === 'photo') {
    return typeof message.photo === 'string'
      && message.photo.startsWith('data:image/jpeg')
      && typeof message.name === 'string'
      && typeof message.verdict === 'string'
      && typeof message.points === 'number'
      && Number.isFinite(message.points)
      && typeof message.soft === 'boolean';
  }
  if (message.kind === 'total') {
    return typeof message.total === 'number'
      && Number.isFinite(message.total)
      && typeof message.headline === 'string';
  }
  return false;
}

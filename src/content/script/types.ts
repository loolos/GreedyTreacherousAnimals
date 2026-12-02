import type { Command } from '../../domain/state';
import type { TextId } from '../text';
import type { StingId } from '../../audio/cues';

/** Who speaks a line. Only rabbit_mother and wolf have portraits. */
export type SpeakerId = 'narration' | 'sfx' | 'rabbit_mother' | 'wolf' | 'maomao' | 'tuantuan' | 'doudou' | 'kids';

/** One step of a scripted sequence. Sequences are plain data, interpreted by src/ui/sequence.ts. */
export type Step =
  /** A dialogue line. `expr` picks the portrait expression (ignored while a CG is shown). */
  | { readonly k: 'say'; readonly who: SpeakerId; readonly expr?: string; readonly text: TextId }
  /** Pan the camera to an actor and wait for it to arrive. */
  | { readonly k: 'camera'; readonly to: 'player' | 'wolf' }
  /** Show a full-screen story CG (logical asset id), or hide it with null. */
  | { readonly k: 'cg'; readonly asset: string | null }
  /** Apply a domain command (act changes, item rename …). */
  | { readonly k: 'command'; readonly cmd: Command }
  | { readonly k: 'wait'; readonly ms: number }
  /** The wolf flees off the map through the entrance. */
  /** Rabbit and wolf turn to face each other. */
  | { readonly k: 'faceOff' }
  | { readonly k: 'wolfRunsOff' }
  | { readonly k: 'openDoor' }
  /** The rabbit walks to the door and disappears inside. */
  | { readonly k: 'playerEntersHouse' }
  | { readonly k: 'toast'; readonly text: TextId }
  | { readonly k: 'fadeToBlack' }
  /** A short one-shot music cue (the scene music steps aside while it plays). */
  | { readonly k: 'sting'; readonly id: StingId };

export type Sequence = readonly Step[];

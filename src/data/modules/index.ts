// The words of a module's pages. Its settings are not here: they are read from the released module itself
// (scripts/describe.ts), and a block with no words here, or words for a block that is not there, stops the build.
export interface Section { h: string; say?: string; code?: string; points?: [string, string][]; table?: [string, string][]; pic?: { src: string; alt: string }; more?: [string, string] }
/** A page about one block, or (with no `block`) about something the module does. */
export interface Part { id: string; label: string; title: string; lead: string; block?: boolean; example?: string; sections?: Section[]; service?: string }
export interface Guide {
  href: string; product: string; ground: string; does: string; source: string; version?: string;
  /** The block `doze add` writes. */
  added: string;
  what: string; has: [string, string, string?][];
  example: string; use: string; outputs: [string, string][]; start: [string, string][]; limits: [string, string][];
  /** Words for a setting whose own description is not enough: `block.setting`. */
  args: Record<string, string>;
  groups: { name: string; parts: Part[] }[];
}
import { aws } from "./aws";
import { kafka } from "./kafka";
export const guides: Record<string, Guide> = { aws, kafka };

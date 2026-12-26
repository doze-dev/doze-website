// One capture: the file it is saved as (without .png) and the page it is of.
import type { Page } from "playwright";
import type { Aws } from "./client";

export type Shot = {
  file: string;
  path: string | ((aws: Aws) => string | Promise<string>);
  /** What to do on the page before the picture: open a section, scroll to a card, wait for a chart. */
  before?: (page: Page, aws: Aws) => Promise<unknown>;
  /** The viewport's height when the page needs another one than 900. */
  height?: number;
};

/** Scrolls until the words `text` (a heading, a tab) are `margin` under the console's top bar; the page's title stays there too, in
 * about 50 px, so what is read has to start below it. */
export async function scrollTo(page: Page, text: string | RegExp, margin = 84): Promise<void> {
  const at = page.locator("main").getByText(text, { exact: typeof text === "string" }).first();
  await at.waitFor();
  await at.evaluate((el, gap) => {
    const bar = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
    window.scrollTo(0, window.scrollY + el.getBoundingClientRect().top - bar - gap);
  }, margin);
}

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import postcss from "postcss";
import tailwindcss from "@tailwindcss/postcss";
import { expect, it } from "vitest";
import CompareTable from "@/components/credit-cards/CompareTable";
import CreditCardDetail from "@/components/credit-cards/CreditCardDetail";
import CreditCardTile from "@/components/credit-cards/CreditCardTile";
import { fixtureCards, landscapeCard, oldShapeCard, portraitCard } from "@/lib/__tests__/fixtures/credit-cards";

const out = process.env.QA_HARNESS_DIR ?? path.join(os.tmpdir(), "credit-cards-visual-harness");

function shell(title: string, content: string): string {
  return `<div class="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12"><header class="mb-8"><p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-inkblue">Synthetic visual QA</p><h1 class="mt-3 font-serif text-4xl">${title}</h1><p class="mt-3 max-w-3xl text-sm text-ink-soft">Sample Bank data and committed local card art. No production data is used.</p></header>${content}</div>`;
}

it("writes static visual harness pages from synthetic fixtures", async () => {
  const cssFile = path.resolve("app/globals.css");
  const compiled = await postcss([tailwindcss()]).process(fs.readFileSync(cssFile, "utf8"), { from: cssFile });
  fs.mkdirSync(out, { recursive: true });

  const page = (title: string, body: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title><style>${compiled.css}</style><style>*{animation:none!important;transition:none!important}</style></head><body class="flex min-h-screen flex-col bg-white font-sans antialiased"><main id="main" class="flex-1">${body}</main></body></html>`;
  const write = (name: string, html: string) => {
    const publicDir = path.resolve("public");
    const localArt = html.replace(
      /\/_next\/image\?url=([^&"\s]+)&amp;w=\d+&amp;q=\d+/g,
      (match, encoded: string) => {
        const decoded = decodeURIComponent(encoded);
        return decoded.startsWith("/media/") ? "file://" + path.join(publicDir, decoded) : match;
      },
    );
    fs.writeFileSync(path.join(out, name), localArt);
  };

  write(
    "hub.html",
    page(
      "Harness: hub",
      shell(
        "Credit cards, clearly explained.",
        `<section class="rounded-[2rem] border border-ledger-line bg-[#faf7f2] p-6"><p class="text-sm leading-7 text-ink-soft">Sourced fees, eligibility and network facts, with no approval promises.</p></section><section class="mt-10"><h2 class="font-serif text-2xl">All credit cards</h2><div class="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">${fixtureCards.map((card) => renderToStaticMarkup(<CreditCardTile card={card} src="hub-grid" />)).join("")}</div></section>`,
      ),
    ),
  );
  write(
    "detail-landscape.html",
    page("Harness: landscape detail", renderToStaticMarkup(<CreditCardDetail card={landscapeCard} sameIssuer={[portraitCard]} sameNeed={[oldShapeCard]} />)),
  );
  write(
    "detail-portrait.html",
    page("Harness: portrait detail", renderToStaticMarkup(<CreditCardDetail card={portraitCard} />)),
  );
  write(
    "compare.html",
    page("Harness: compare", shell("Compare credit cards", `<div class="mt-10">${renderToStaticMarkup(<CompareTable cards={[landscapeCard, portraitCard]} />)}</div>`)),
  );

  const generated = fs.readdirSync(out).filter((name) => name.endsWith(".html"));
  for (const name of ["compare.html", "detail-landscape.html", "detail-portrait.html", "hub.html"]) {
    expect(generated).toContain(name);
  }
});

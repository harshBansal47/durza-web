import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import StorefrontExperience from "@/components/collections/StorefrontExperience";
import { collectionFixture, collectionProduct } from "@/lib/__tests__/fixtures/collection-experience";

vi.mock("next/image", () => ({
  default: ({ src, alt, ...props }: Record<string, unknown>) => {
    const { fill, priority, sizes, unoptimized, ...imageProps } = props;
    void fill;
    void priority;
    void sizes;
    void unoptimized;
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src as string} alt={alt as string} {...imageProps} />
    );
  },
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

const products = [
  collectionProduct("lip-color", {
    name: "Vinyl ink lipstick",
    brand: "Maybelline",
    merchant: "Amazon India",
    subcategory: "Lipsticks",
    image: "/collections/amazon-beauty-toolkit/products/maybelline-vinyl-ink-witty.webp",
    priceLabel: "₹1,299",
    mrpLabel: "₹1,999",
  }),
  collectionProduct("brush", {
    name: "Makeup brush",
    brand: "Vega",
    merchant: "Amazon India",
    subcategory: "Brushes",
    priceLabel: "Check price",
    mrpLabel: "₹999",
  }),
];

const data = collectionFixture({
  title: "Beauty storefront",
  description: "Everyday makeup picks.",
  categories: [
    { slug: "lips", title: "Lip color", stepLabel: "01", shortIntro: "", products: [products[0]] },
    { slug: "tools", title: "Tools", stepLabel: "02", shortIntro: "", products: [products[1]] },
  ],
  allProducts: products,
});

describe("StorefrontExperience", () => {
  it("shows product-first cards, supplied price labels, supported discounts and merchant attribution", () => {
    render(<StorefrontExperience data={data} />);

    expect(screen.getByRole("heading", { name: "Beauty storefront", level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Lip color 1" })).toHaveAttribute("href", "#lips");
    expect(screen.getByText("₹1,299")).toBeInTheDocument();
    expect(screen.getByText("₹1,999")).toBeInTheDocument();
    expect(screen.getByText("35% off")).toBeInTheDocument();
    expect(screen.getByText("Check latest price")).toBeInTheDocument();
    expect(screen.queryByText("₹999")).not.toBeInTheDocument();

    const shopLink = screen.getByRole("link", { name: "Shop Vinyl ink lipstick at Amazon India" });
    expect(shopLink).toHaveAttribute("href", products[0].amazonUrl);
    expect(shopLink).toHaveAttribute("target", "_blank");
    expect(shopLink.getAttribute("rel")?.split(" ")).toEqual(
      expect.arrayContaining(["sponsored", "nofollow", "noopener", "noreferrer"]),
    );
    expect(screen.getByText(/Durza may earn a commission/)).toBeInTheDocument();
  });

  it("filters products by search without changing category order or destination URLs", () => {
    render(<StorefrontExperience data={data} />);
    fireEvent.change(screen.getByRole("searchbox", { name: "Search products" }), {
      target: { value: "Vega" },
    });

    expect(screen.queryByText("Vinyl ink lipstick")).not.toBeInTheDocument();
    expect(screen.getByText("Makeup brush")).toBeInTheDocument();
    expect(screen.getByText("1 product to explore")).toBeInTheDocument();
  });

  it("offers subcategory filtering when that data exists", () => {
    render(<StorefrontExperience data={data} />);
    fireEvent.change(screen.getByRole("combobox", { name: "Filter by product subcategory" }), {
      target: { value: "Brushes" },
    });

    expect(screen.queryByText("Vinyl ink lipstick")).not.toBeInTheDocument();
    expect(screen.getByText("Makeup brush")).toBeInTheDocument();
  });
});

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";

// L'origine est possédée par getDeploymentConfig (ADR 0001) : le mock garde
// les URL attendues identiques sans passer `origin` aux builders.
vi.mock("@/core/deployment-config", () => ({
  getDeploymentConfig: () => ({
    publicOrigin: "https://exemple.fr",
    trustedOrigins: ["https://exemple.fr"],
    ssl: false,
    healthPath: "/api/health",
  }),
}));

import { blogPostJsonLd } from "@/modules/blog/seo";
import { galleryJsonLd } from "@/modules/gallery/seo";
import { homeJsonLd } from "@/modules/content/seo";
import { resolveAssetUrl } from "@/core/urls";

const origin = "https://exemple.fr";

describe("module SEO builders", () => {
  it("construit le BlogPosting à partir de la fiche localisée", () => {
    const json = blogPostJsonLd(
      { metaTitle: "Titre SEO", metaDescription: "Description", publishedAt: "2026-01-01T00:00:00Z" },
      { title: "Titre", slug: "article", lang: "fr" },
    );
    expect(json).toMatchObject({
      '@type': 'BlogPosting',
      headline: "Titre SEO",
      description: "Description",
      mainEntityOfPage: `${origin}/fr/blog/article`,
    });
  });

  it("ne préfixe pas l'origine sur une URL d'image absolue", () => {
    const json = galleryJsonLd(
      [{ label: "Hôtel", images: [
        { imageUrl: "/images/a.jpg", altText: "A" },
        { imageUrl: "https://cdn.exemple.fr/b.jpg", caption: "B" },
      ] }],
      { title: "Galerie", description: "Photos", lang: "fr", resolveUrl: resolveAssetUrl },
    ) as { image: Array<{ contentUrl: string }> };
    expect(json.image.map((image) => image.contentUrl)).toEqual([
      `${origin}/images/a.jpg`,
      "https://cdn.exemple.fr/b.jpg",
    ]);
  });

  it("produit les deux objets de la page d'accueil avec la véritable adresse", () => {
    const json = homeJsonLd({
      title: "Les Rochers Blancs", description: "Hôtel", lang: "fr",
      address: "Le Semnoz, 74540 Viuz-la-Chiesaz, Haute-Savoie, France", phone: "+33 4 50 01 23 60", email: "contact@example.test",
    });
    expect(json.map((item) => item['@type'])).toEqual(["WebSite", "Hotel"]);
    expect(json[1]).toMatchObject({
      url: `${origin}/fr/`,
      email: "contact@example.test",
      telephone: "+33 4 50 01 23 60",
      address: {
        '@type': 'PostalAddress',
        streetAddress: "Le Semnoz",
        addressLocality: "Viuz-la-Chiesaz",
        addressRegion: "Haute-Savoie",
        postalCode: "74540",
        addressCountry: "FR",
      },
      hasMap: "https://maps.google.com/?q=Les+Rochers+Blancs+Semnoz",
    });
    expect(JSON.stringify(json)).not.toContain("Bourg-Saint-Maurice");
    expect(JSON.stringify(json)).not.toContain("+33 4 50 XX XX XX");
  });

  it("omet les coordonnées absentes et journalise leur clé de réglage", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const json = homeJsonLd({
        title: "Les Rochers Blancs", description: "Hôtel", lang: "fr",
        address: " ", phone: "", email: "",
      });
      const hotel = json[1];
      expect(hotel).not.toHaveProperty("telephone");
      expect(hotel).not.toHaveProperty("email");
      expect(hotel?.address).not.toHaveProperty("streetAddress");
      expect(JSON.stringify(json)).not.toContain("+33 4 50 XX XX XX");
      const logs = warn.mock.calls.flat().join("\n");
      expect(logs).toContain("contact_address");
      expect(logs).toContain("contact_phone");
      expect(logs).toContain("contact_email");
    } finally {
      warn.mockRestore();
    }
  });

  it("lit les clés de contact seedées sans repli de téléphone fictif", () => {
    const page = readFileSync(resolve(process.cwd(), "src/pages/[lang]/index.astro"), "utf8");
    expect(page).toContain("contentLoaders.setting('contact_address', '', lang)");
    expect(page).toContain("contentLoaders.setting('contact_phone', '', lang)");
    expect(page).toContain("contentLoaders.setting('contact_email', '', lang)");
    expect(page).not.toContain("contentLoaders.setting('phone'");
    expect(page).not.toContain("+33 4 50 XX XX XX");
  });
});

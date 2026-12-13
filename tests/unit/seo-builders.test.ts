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
import { serviceJsonLd, serviceListJsonLd } from "@/modules/services/seo";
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

  it("reste lisible quand les métadonnées SEO sont absentes", () => {
    const json = serviceJsonLd(
      { slug: "ski", name: "Ski", description: "Pistes" },
      { title: "Ski", slug: "ski", lang: "en" },
    );
    expect(json).toMatchObject({ '@type': 'Service', name: "Ski", description: "Pistes" });
    expect(serviceListJsonLd([{ slug: "ski", name: "Ski" }], { title: "Services", lang: "fr" }))
      .toMatchObject({ '@type': 'ItemList', itemListElement: [{ position: 1, name: "Ski" }] });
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

  it("produit les deux objets de la page d'accueil", () => {
    const json = homeJsonLd({
      title: "Les Rochers Blancs", description: "Hôtel", lang: "fr",
      address: "Route du Semnoz", phone: "+33 4 50", email: "contact@example.test",
    });
    expect(json.map((item) => item['@type'])).toEqual(["WebSite", "Hotel"]);
    expect(json[1]).toMatchObject({ url: `${origin}/fr/`, email: "contact@example.test" });
  });
});

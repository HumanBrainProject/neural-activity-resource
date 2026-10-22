import { describe, test, expect } from "vitest";
import { render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";

import ModalityCard from "../../src/components/ModalityCard";

// ModalityCard calls useNavigate, so it needs a router above it.
function renderCard(props) {
  const router = createMemoryRouter([{ path: "/", element: <ModalityCard {...props} /> }], {
    initialEntries: ["/"],
  });
  return render(<RouterProvider router={router} />);
}

describe("ModalityCard component", () => {
  test("shows the photograph, the count and a title linking to the view", () => {
    const { container } = renderCard({
      label: "Patch clamp recording",
      image: "/images/patch.jpg",
      path: "/patch-clamp",
      count: 385,
    });

    const image = container.querySelector("img.modality-card__image");
    expect(image.getAttribute("src")).toBe("/images/patch.jpg");
    // Decorative: the card is named by its title, so the image is not announced separately.
    expect(image.getAttribute("alt")).toBe("");

    const tag = container.querySelector("eds-tag");
    expect(tag.getAttribute("label")).toBe("385");
    // The default "brand" intent is brand-green text, which is illegible on a white card.
    expect(tag.getAttribute("intent")).toBe("primary");

    // React sets these as properties on the upgraded element rather than as attributes, which
    // matters for the title: as an attribute it would also give the card a browser tooltip.
    const title = container.querySelector("eds-card-title");
    expect(title.title).toBe("Patch clamp recording");
    expect(title.url).toBe("/patch-clamp");
    expect(title.getAttribute("title")).toBeNull();
    // Left to its default intent the title renders white, for the dark card EDS assumes.
    expect(title.intent).toBe("primary");
  });

  test("a modality with no view yet gets no url, so its title is not a link", () => {
    const { container } = renderCard({
      label: "EEG",
      image: "/images/eeg.png",
      count: "coming soon",
    });

    const title = container.querySelector("eds-card-title");
    expect(title.url).toBeUndefined();
    expect(container.querySelector("article").className).toContain("modality-card--inert");
    expect(container.querySelector("eds-tag").getAttribute("label")).toBe("coming soon");
  });
});

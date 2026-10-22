import { describe, test, expect } from "vitest";
import { render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";

import DatasetList from "../../src/components/DatasetList";

const datasets = [
  {
    id: "https://kg.ebrains.eu/api/instances/11111111-1111-1111-1111-111111111111",
    fullName: "Whole cell recordings of basket cells",
    author: [{ familyName: "Lovelace" }],
    isVersionOf: { fullName: "", author: [] },
    technique: ["patch clamp"],
    studiedSpecimen: [{}, {}],
    activities: [{}],
  },
  {
    id: "https://kg.ebrains.eu/api/instances/22222222-2222-2222-2222-222222222222",
    fullName: "Recordings of pyramidal cells",
    author: [{ familyName: "Hopper" }, { familyName: "Babbage" }],
    isVersionOf: { fullName: "", author: [] },
    technique: ["patch clamp", "current clamp"],
    studiedSpecimen: [{}],
    activities: [{}, {}, {}],
  },
];

// DatasetList calls useNavigate, so it needs a router above it.
function renderList() {
  const router = createMemoryRouter(
    [{ path: "/datasets", element: <DatasetList datasets={datasets} /> }],
    { initialEntries: ["/datasets"] }
  );
  return render(<RouterProvider router={router} />);
}

describe("DatasetList component", () => {
  test("hands the table its rows, most active dataset first", () => {
    const { container } = renderList();
    const table = container.querySelector("eds-table");

    expect(table).not.toBeNull();
    // eds-table draws the rows inside its shadow root, so the table's own data is what can be
    // asserted on here rather than the rendered text.
    expect(table.data).toHaveLength(2);
    expect(table.data.map((row) => row.Activities)).toEqual([3, 1]);
    expect(table.data[0].Name).toContain("Recordings of pyramidal cells");
    expect(table.data[0].Authors).toBe("Hopper & Babbage");
  });

  test("enables search and configures the name column as a link", () => {
    const { container } = renderList();
    const table = container.querySelector("eds-table");

    expect(table.searchEnabled).toBe(true);
    expect(table.config).toEqual({ Name: { format: "html" } });
    // Sorting would order the name column by its markup, so it stays off.
    expect(table.sortingEnabled).toBeFalsy();
    // Wide enough for the table layout; narrow screens get the card view instead.
    expect(table.view).toBe("table");
  });
});

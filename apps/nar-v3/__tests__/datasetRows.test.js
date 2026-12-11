import { describe, expect, test } from "vitest";
import { buildRows } from "../src/datasetRows";

function dataset(overrides) {
  return {
    id: "https://kg.ebrains.eu/api/instances/11111111-1111-1111-1111-111111111111",
    fullName: "A patch clamp dataset",
    author: [{ familyName: "Lovelace" }],
    isVersionOf: {
      fullName: "A patch clamp dataset, the version this one is of",
      author: [{ familyName: "Babbage" }],
    },
    technique: ["patch clamp", "whole cell recording"],
    studiedSpecimen: [{}, {}],
    activities: [{}],
    ...overrides,
  };
}

describe("buildRows", () => {
  test("orders datasets by decreasing activity count", () => {
    const rows = buildRows([
      dataset({ activities: [{}] }),
      dataset({ activities: [{}, {}, {}] }),
      dataset({ activities: [{}, {}] }),
    ]);
    expect(rows.map((row) => row.Activities)).toEqual([3, 2, 1]);
  });

  test("leaves the array it is given in its original order", () => {
    const datasets = [dataset({ activities: [{}] }), dataset({ activities: [{}, {}] })];
    buildRows(datasets);
    expect(datasets[0].activities).toHaveLength(1);
  });

  test("links the name to the dataset's own page by absolute path", () => {
    const rows = buildRows([
      dataset({
        id: "https://kg.ebrains.eu/api/instances/abc-123",
        fullName: "Cerebellar basket cells",
      }),
    ]);
    expect(rows[0].Name).toBe(
      '<a href="/datasets/abc-123" style="color: inherit">Cerebellar basket cells</a>'
    );
  });

  test("carries the link colour, which no stylesheet of ours can reach", () => {
    // The cell is written into the table's shadow root with innerHTML, where the browser's own
    // link colour would otherwise win.
    const rows = buildRows([dataset()]);
    expect(rows[0].Name).toContain('style="color: inherit"');
  });

  test("escapes markup in the name, which the table writes out as html", () => {
    const rows = buildRows([dataset({ fullName: 'Patch & clamp <"recordings">' })]);
    expect(rows[0].Name).toContain("Patch &amp; clamp &lt;&quot;recordings&quot;&gt;");
    expect(rows[0].Name).not.toContain('<"');
  });

  test("falls back to the name and authors of the dataset this is a version of", () => {
    const rows = buildRows([dataset({ fullName: null, author: [] })]);
    expect(rows[0].Name).toContain("A patch clamp dataset, the version this one is of");
    expect(rows[0].Authors).toBe("Babbage");
  });

  test("joins the techniques into one cell", () => {
    const rows = buildRows([dataset()]);
    expect(rows[0].Techniques).toBe("patch clamp, whole cell recording");
  });

  test("gives the counts as numbers, so the table compares them numerically", () => {
    const rows = buildRows([dataset()]);
    expect(rows[0].Subjects).toBe(2);
    expect(rows[0].Activities).toBe(1);
    expect(typeof rows[0].Subjects).toBe("number");
    expect(typeof rows[0].Activities).toBe("number");
  });

  test("leaves no cell empty, which would break the table's search", () => {
    // Searching calls toString() on every value in the row without a null check.
    const rows = buildRows([
      dataset({
        fullName: null,
        author: [],
        isVersionOf: { fullName: null, author: [] },
        technique: [],
        studiedSpecimen: [],
      }),
    ]);
    for (const value of Object.values(rows[0])) {
      expect(value ?? null).not.toBeNull();
    }
  });

  describe("author formatting", () => {
    const authorsOf = (author) => buildRows([dataset({ author })])[0].Authors;

    test("one author is named alone", () => {
      expect(authorsOf([{ familyName: "Lovelace" }])).toBe("Lovelace");
    });

    test("two authors are joined", () => {
      expect(authorsOf([{ familyName: "Lovelace" }, { familyName: "Hopper" }])).toBe(
        "Lovelace & Hopper"
      );
    });

    test("three or more are abbreviated", () => {
      expect(
        authorsOf([{ familyName: "Lovelace" }, { familyName: "Hopper" }, { familyName: "Babbage" }])
      ).toBe("Lovelace et al.");
    });

    test("no authors anywhere gives an empty cell", () => {
      const rows = buildRows([dataset({ author: [], isVersionOf: { fullName: "x", author: [] } })]);
      expect(rows[0].Authors).toBe("");
    });
  });
});

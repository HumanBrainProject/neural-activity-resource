/*
This file builds the rows of the dataset summary table from datasets as the Knowledge Graph
returns them.


Copyright 2026 Andrew P. Davison, CNRS

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
*/


import { escapeHtml, uuidFromUri } from "./utility";

function formatAuthors(authors) {
  if (authors && authors.length > 0) {
    if (authors.length == 1) {
      return authors[0].familyName;
    } else if (authors.length == 2) {
      return authors[0].familyName + " & " + authors[1].familyName;
    } else {
      return authors[0].familyName + " et al.";
    }
  } else {
    return "";
  }
}

// eds-table names its columns after the keys of each row object, so what it gets is display data
// rather than the datasets themselves. Rows arrive in order of decreasing activity count, since
// the table does not sort them itself.
function buildRows(datasets) {
  return [...datasets]
    .sort((a, b) => b.activities.length - a.activities.length)
    .map((dataset) => {
      const name = dataset.fullName || dataset.isVersionOf.fullName || "";
      const authors = dataset.author.length > 0 ? dataset.author : dataset.isVersionOf.author;
      return {
        // The Name column is configured as "html" so that it can hold a link, and the component
        // writes such cells into the DOM with innerHTML, so the name needs escaping. The path is
        // absolute because an anchor resolves its href against the current URL rather than
        // against the route, and a relative one would lose the /datasets prefix. The colour has
        // to travel with the markup: the cell ends up inside the table's shadow root, out of
        // reach of any stylesheet of ours, and the browser's own link colour beats inheritance.
        Name: `<a href="/datasets/${uuidFromUri(dataset.id)}" style="color: inherit">${escapeHtml(
          name
        )}</a>`,
        Authors: formatAuthors(authors),
        Techniques: dataset.technique.join(", "),
        // Counts stay numbers so that the table compares them as numbers. Every value has to be
        // non-null as well: searching calls toString() on each one without checking.
        Subjects: dataset.studiedSpecimen.length,
        Activities: dataset.activities.length,
      };
    });
}

export { buildRows };

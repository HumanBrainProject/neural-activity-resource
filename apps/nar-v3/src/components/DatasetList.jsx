/*
The DatasetList component displays a table with summary information
about datasets, and links to the individual dataset views.

Copyright 2024 Andrew P. Davison, CNRS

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

import { Box, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { EdsTable } from "@ebrains/react";

import { useEdsLinkClick } from "../edsLinks";
import { buildRows } from "../datasetRows";

function DatasetList(props) {
  const handleClick = useEdsLinkClick();
  const theme = useTheme();
  // eds-table lays its columns out at equal widths and never scrolls sideways, so five columns
  // of these lengths are unreadable on a narrow screen. Its card view puts one dataset in each
  // card, which is legible at any width, so that is what narrow screens get.
  const narrow = useMediaQuery(theme.breakpoints.down("md"));

  return (
    <Box onClick={handleClick}>
      {/* Sorting stays off. The Name cell holds markup and the table compares cells as strings,
          so ordering by that column would order by the href the markup starts with. */}
      <EdsTable
        data={buildRows(props.datasets)}
        config={{ Name: { format: "html" } }}
        view={narrow ? "card" : "table"}
        searchEnabled
        rowsPerPage={20}
      />
    </Box>
  );
}

export default DatasetList;

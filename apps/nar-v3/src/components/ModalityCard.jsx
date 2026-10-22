/*
The ModalityCard component is one tile on the home page: a photograph of a recording modality,
the number of datasets held for it, and a link to the view of those datasets.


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


import Grid from "@mui/material/Grid";
import { EdsTag } from "@ebrains/react";

import { useEdsLinkClick } from "../edsLinks";
import "./ModalityCard.css";

function ModalityCard(props) {
  const { label, image, path, count } = props;
  const handleClick = useEdsLinkClick();

  return (
    // The card carries its own grid cell, as it did when it lived in the home route. The grid
    // is the last of the layout still coming from MUI.
    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
      {/* eds-card-title renders a real anchor, so without this the card would reload the app. */}
      <article
        className={path ? "modality-card" : "modality-card modality-card--inert"}
        onClick={handleClick}
      >
        {/* The photographs are decorative; the card is named by its title. */}
        <img className="modality-card__image" src={image} alt="" />
        <div className="modality-card__body">
          {/* eds-tag defaults to the "brand" intent, which is brand-green text on whatever is
              behind it: about 1.4 to 1 against this white card. "primary" is the near-black. */}
          <EdsTag label={String(count)} size="small" intent="primary" title={`${label} count`} />
          {/* eds-card-title has no React wrapper, only the six whole-card components do, so the
              element is used directly. Given no url it renders plain text and no pointer. Its
              intent defaults to "secondary", which colours the text white for the green or black
              card EDS expects to be behind it; on this white one it has to be told otherwise. */}
          <eds-card-title title={label} url={path} size="small" intent="primary" />
        </div>
      </article>
    </Grid>
  );
}

export default ModalityCard;

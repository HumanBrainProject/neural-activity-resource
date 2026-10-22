/*
The home route is the entry point to the Neural Activity Resource app.
It has links to different ways of viewing the metadata in the EBRAINS Knowledge Graph.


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


import React from "react";
import { Await, useLoaderData } from "react-router";

import Grid from "@mui/material/Grid";
import Container from "@mui/material/Container";

import ModalityCard from "../components/ModalityCard";
import ProgressIndicator from "../components/ProgressIndicator";

// function getModalityCount(modality) {
//   console.log(modality);
//   if (modality === "patchclamp") {
//     return 1; //await count(patchClampRecordingsQuery);
//   }
//   return 0;
// }

// function getDatasetCount(auth, setCount) {
//   return 0;
// }

export default function Home() {
  const data = useLoaderData();

  return (
    <React.Suspense fallback={<ProgressIndicator />}>
      <Await resolve={data.counts} errorElement={<p>Error loading statistics.</p>}>
        {([patchClampCounts, datasetCounts]) => {
          return (
            <Container maxWidth="lg" sx={{ paddingTop: 8, paddingBottom: 8 }}>
              <Grid container spacing={4}>
                <ModalityCard
                  label="All neural activity datasets"
                  path="/datasets"
                  image="/images/dataset_search.png"
                  text=""
                  count={datasetCounts}
                />
                <ModalityCard
                  label="Patch clamp recording"
                  path="/patch-clamp"
                  image="/images/WholeCellPatchClamp-03.jpg"
                  count={patchClampCounts}
                />
                <ModalityCard
                  label="Extracellular recording"
                  image="/images/640px-Utah_array_pat5215088.jpg"
                  count={"coming soon"}
                />
                <ModalityCard
                  label="Intracellular sharp-electrode recording"
                  image="/images/320px-Microscope_for_Electrophysiological_Research_and_Recording_Equipment.jpg"
                  count={"coming soon"}
                />
                <ModalityCard
                  label="ECoG"
                  image="/images/electrocorticography.png"
                  count={"coming soon"}
                />
                <ModalityCard
                  label="EEG"
                  image="/images/Human_EEG_with_prominent_alpha-rhythm.png"
                  count={"coming soon"}
                />
                <ModalityCard
                  label="Two-photon calcium imaging"
                  image="/images/calcium_imaging.png"
                  count={"coming soon"}
                />
                <ModalityCard
                  label="fMRI"
                  image="/images/1206_FMRI.jpg"
                  count={"coming soon"}
                />
              </Grid>
            </Container>
          );
        }}
      </Await>
    </React.Suspense>
  );
}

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
import { Await, useLoaderData, Link as RouterLink } from "react-router";

import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CardMedia from "@mui/material/CardMedia";
import CardActionArea from "@mui/material/CardActionArea";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import Container from "@mui/material/Container";
import { EdsTag } from "@ebrains/react";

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

function ModalityCard(props) {
  const { label, image, path, count } = props;

  const content = (
    <>
      <CardMedia component="img" height="200" image={image} title={label} />
      <CardContent>
        <Typography gutterBottom variant="h5" component="h2">
          {label} <EdsTag label={String(count)} size="small" title={`${label} count`} />
        </Typography>
      </CardContent>
    </>
  );

  return (
    <Grid key={label} size={{ xs: 12, sm: 6, md: 4 }}>
      <Card sx={{ height: "100%" }}>
        {path ? (
          <CardActionArea component={RouterLink} to={path}>
            {content}
          </CardActionArea>
        ) : (
          // A modality with no view yet has nowhere to link to. Leaving it clickable
          // landed the visitor on the error page, which says nothing about the
          // modality being planned rather than broken.
          <Box sx={{ opacity: 0.55 }}>{content}</Box>
        )}
      </Card>
    </Grid>
  );
}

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

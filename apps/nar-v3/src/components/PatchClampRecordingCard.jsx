/*
The PatchClampRecordingCard component displays metadata about recordings
from an individual neuron using the patch clamp technique.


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



import { uuidFromUri } from "../utility.js";
import "./cards.css";

function getKGSearchUrl(uri) {
  const uuid = uuidFromUri(uri);
  return `https://search.kg.ebrains.eu/instances/${uuid}`;
}

function AgeDisplay(props) {
  const age = props.age;
  if (age) {
    if (age.value) {
      return (
        <span>
          {age.value} {age.unit}
        </span>
      );
    } else {
      return (
        <span>
          {age.minValue} {age.minValueUnit}-{age.maxValue} {age.maxValueUnit}
        </span>
      );
    }
  } else {
    return "";
  }
}

// Some tissue samples record no species of their own; the strain is then held by
// the subject the sample descends from, reached via the state it descended from.
function speciesName(tissueSample) {
  if (tissueSample.species?.name) {
    return tissueSample.species.name;
  }
  for (const state of tissueSample.studiedState || []) {
    const species = state.descendedFrom?.isStateOf?.species;
    if (species) {
      return species;
    }
  }
  return "not available";
}

// `origin` records the biological origin of the tissue sample, which openMINDS
// allows to be a cell type, an organ or an organism substance. Roughly half the
// patch clamp samples give an organ ("brain") rather than a cell type, so the
// label follows whatever the linked node actually is.
const ORIGIN_LABELS = {
  CellType: "Cell type",
  Organ: "Organ",
  OrganismSubstance: "Organism substance",
};

function originLabel(origin) {
  const types = Array.isArray(origin?.type) ? origin.type : [origin?.type];
  for (const type of types) {
    const label = ORIGIN_LABELS[String(type).split("/").pop()];
    if (label) {
      return label;
    }
  }
  return "Biological origin";
}

function PatchClampRecordingCard(props) {
  const tissueSample = props.tissueSample;
  const tissueSampleCollectionState = tissueSample.studiedState[0].descendedFrom;

  return (
    <div>
      <h1>{tissueSample.lookupLabel}</h1>

      <h2>
        Part of dataset:{" "}
        <a
          className="plain-link"
          href={getKGSearchUrl(tissueSample.belongsToDataset.id)}
          target="_blank"
          rel="noopener noreferrer"
        >
          {tissueSample.belongsToDataset.fullName ||
            tissueSample.belongsToDataset.isVersionOf.fullName}
        </a>
      </h2>

      <dl>
        <dt>Location</dt>
        <dd>{tissueSample.anatomicalLocation[0].name}</dd>
        <dt>Species/strain</dt>
        <dd>{speciesName(tissueSample)}</dd>
        <dt>{originLabel(tissueSample.origin)}</dt>
        <dd>{tissueSample.origin?.name ? tissueSample.origin.name : "not available"}</dd>
        <dt>Sex</dt>
        <dd>{tissueSample.biologicalSex ? tissueSample.biologicalSex: "not available"}</dd>
        <dt>Age</dt>
        <dd>
          <AgeDisplay age={tissueSample.studiedState[0].age} />
        </dd>
        <dt>Additional remarks</dt>
        <dd>{tissueSample.studiedState[0].additionalRemarks}</dd>
        <dt>Part of collection:</dt>
        <dd>
          {tissueSampleCollectionState.lookupLabel}
          {tissueSampleCollectionState.isStateOf?.type
            ? ` (${tissueSampleCollectionState.isStateOf.type})`
            : ""}
        </dd>
        <dt>Techniques</dt>
        <dd>{tissueSample.belongsToDataset.technique.join(", ")}</dd>
      </dl>
    </div>
  );
}

export default PatchClampRecordingCard;

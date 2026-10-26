/*
The DatasetCard component is the main component for displaying dataset versions.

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

import { useState } from "react";
import Markdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import { EdsLink } from "@ebrains/react";

import { getKGSearchUrl } from "../utility";
import SubjectCard from "./SubjectCard";
import SlicePreparationCard from "./SlicePreparationCard";
import SliceCard from "./SliceCard";
import CellPatchingCard from "./CellPatchingCard";
import PatchedCellCard from "./PatchedCellCard";
import RecordingCard from "./RecordingCard";
import DataFileCard from "./DataFileCard";
import "./cards.css";

function DatasetCard(props) {
  const dataset = props.dataset;
  const subjects = dataset.studiedSpecimen;

  const [subjectIndex, _setSubjectIndex] = useState(0);
  const [sliceIndex, _setSliceIndex] = useState(0);
  const [fileIndex, _setFileIndex] = useState(0);
  const [stimulationIndex, _setStimulationIndex] = useState(0);

  const getSlicePreparation = (subjectIndex) => {
    const state = subjects[subjectIndex].studiedState[0];
    if (state.slicePreparation) {
      return state.slicePreparation[0];
    } else {
      return null;
    }
  };

  const getSlices = (subjectIndex) => {
    const slicePrep = getSlicePreparation(subjectIndex);
    if (slicePrep) {
      return slicePrep.output;
    } else {
      return null;
    }
  };

  const getCellPatching = (subjectIndex, sliceIndex) => {
    const slices = getSlices(subjectIndex);
    if (slices) {
      const slice = slices[sliceIndex];
      return slice.cellPatching[0];
    } else {
      return null;
    }
  };

  const getPatchedCell = (subjectIndex, sliceIndex) => {
    const cellPatching = getCellPatching(subjectIndex, sliceIndex);
    if (cellPatching) {
      return cellPatching.output[0];
    } else {
      return null;
    }
  };

  const getRecordingActivity = (subjectIndex, sliceIndex) => {
    const patchedCell = getPatchedCell(subjectIndex, sliceIndex);
    if (patchedCell) {
      return patchedCell.recordingActivity[0];
    } else {
      return null;
    }
  };

  const getStimulationActivities = (subjectIndex, sliceIndex) => {
    const patchedCell = getPatchedCell(subjectIndex, sliceIndex);
    if (patchedCell) {
      return patchedCell.stimulationActivity;
    } else {
      return null;
    }
  };

  const getDataFiles = (subjectIndex, sliceIndex, stimulationIndex) => {
    const stimulationActivities = getStimulationActivities(subjectIndex, sliceIndex);
    if (stimulationActivities) {
      const stimulationActivity = stimulationActivities[stimulationIndex];
      if (stimulationActivity) {
        return stimulationActivity.output;
      } else {
        return null;
      }
    } else {
      return null;
    }
  };

  const setSubjectIndex = (index) => {
    if (index >= 0 && index < subjects.length) {
      _setSubjectIndex(index);
      setSliceIndex(0);
    }
  };

  const setSliceIndex = (index) => {
    if (
      index >= 0 &&
      index < subjects[subjectIndex].studiedState[0].slicePreparation[0].output.length
    ) {
      _setSliceIndex(index);
      setStimulationIndex(0);
    }
  };

  const setStimulationIndex = (index) => {
    const stimulations = getStimulationActivities(subjectIndex, sliceIndex);
    if (
      index >= 0 &&
      index < stimulations.length
    ) {
      _setStimulationIndex(index);
      setFileIndex(0);
    }
  };

  const setFileIndex = (index) => {
    const dataFiles = getDataFiles(subjectIndex, sliceIndex, stimulationIndex);
    if (
      index >= 0 &&
      index < dataFiles.length
    ) {
      _setFileIndex(index);
    }
  };

  const formatAuthors = (dataset) => {
    const authors = dataset.author.length > 0 ? dataset.author : dataset.isVersionOf.author;
    return authors.map((person) => `${person.givenName} ${person.familyName}`).join(", ");
  };

  console.log(dataset);

  return (
    <div>
      <h1>{dataset.fullName || dataset.isVersionOf.fullName}</h1>
      {/* These links sat inside the heading, so anything reading the document outline heard the
          dataset's title with the link labels run on to the end of it. Both leave the site, and
          eds-link's `external` gives them rel="noopener noreferrer" as well as a new tab; the
          arrow says so before the link is followed. */}
      <div className="flex flex-wrap items-center gap-x-16 gap-y-8 mb-16">
        <EdsLink
          url={getKGSearchUrl(dataset["@id"] || dataset.id)}
          label="View in KG Search"
          intent="secondary"
          icon="arrow-up-right"
          external
        />
        {(dataset.learningResource || []).map((resource, i, all) => (
          <EdsLink
            key={resource.IRI}
            url={resource.IRI}
            label={all.length > 1 ? `Data reuse example ${i + 1}` : "Data reuse example"}
            intent="secondary"
            icon="arrow-up-right"
            external
          />
        ))}
      </div>
      <p className="dataset-authors">{formatAuthors(dataset)}</p>
      <div className="flex items-center gap-x-16">
        <div>
          <b>Licence: </b>
          {dataset.license}
        </div>
        <div>
          <b>Ethics assessment: </b>
          {dataset.ethicsAssessment}
        </div>
        <div>
          <b>Version: </b>
          {dataset.versionIdentifier}
        </div>
        <div>
          <b>Released: </b>
          {dataset.releaseDate}
        </div>
      </div>
      {/* Descriptions are Markdown and sometimes contain HTML, an <img> of a logo for
          instance, which react-markdown escapes unless told otherwise. They are curated:
          anyone who is not a curator sees released datasets only. */}
      <div className="dataset-description">
        <Markdown rehypePlugins={[rehypeRaw]}>
          {dataset.description || dataset.isVersionOf.description}
        </Markdown>
      </div>

      {subjects ? (
        <div className="flex flex-col items-center gap-y-16 dataset-hierarchy">
          <SubjectCard subjects={subjects} index={subjectIndex} setIndex={setSubjectIndex} />

          <SlicePreparationCard activity={getSlicePreparation(subjectIndex)} />

          <SliceCard slices={getSlices(subjectIndex)} index={sliceIndex} setIndex={setSliceIndex} />

          <CellPatchingCard activity={getCellPatching(subjectIndex, sliceIndex)} />

          <PatchedCellCard cell={getPatchedCell(subjectIndex, sliceIndex)} />

          <RecordingCard
            recording={getRecordingActivity(subjectIndex, sliceIndex)}
            stimulations={getStimulationActivities(subjectIndex, sliceIndex)}
            index={stimulationIndex}
            setIndex={setStimulationIndex}
          />

          <DataFileCard fileObjects={getDataFiles(subjectIndex, sliceIndex, stimulationIndex)} index={fileIndex} setIndex={setFileIndex} />
        </div>
      ) : (
        ""
      )}
    </div>
  );
}

export default DatasetCard;

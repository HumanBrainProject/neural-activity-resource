/*
The RecordingCard component displays metadata about
electrophysiology recording and stimulation activities.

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


import Connection from "./Connection";
import KeyValueTable from "./KeyValueTable";
import { NavigateNext, NavigatePrevious } from "./Navigation";
import { formatQuant } from "../utility";
import "./cards.css";

function RecordingCard(props) {
  const recording = props.recording;
  let stimulation = null;
  if (props.stimulations) {
    stimulation = props.stimulations[props.index];
  }

  if (recording) {
    const recordingData = {
      Description: recording.description,
    };
    const stimulationData = {
      Type: "Current injection",
      Description: stimulation.stimulus[0].lookupLabel,
      "Epoch duration": formatQuant(stimulation.stimulus[0].epoch),
      Identifier: stimulation.stimulus[0].internalIdentifier,
    };
    const stimulusSpec = JSON.parse(stimulation.stimulus[0].specification.configuration);

    return (
      <>
        <Connection />
        <div className="flex gap-x-8">
          <div className="flex flex-col justify-center card-nav">
            {props.index > 0 ? (
              <NavigatePrevious onClick={() => props.setIndex(props.index - 1)} />
            ) : (
              ""
            )}
          </div>
          <div className="activity-card bg-inverse border border-softer rounded-xs p-16">
            <h2>Recording</h2>
            <p>{recording.label}</p>
            <KeyValueTable boldKeys data={recordingData} />

            <h2>Stimulation</h2>
            <p>{stimulation.label}</p>
            <KeyValueTable boldKeys data={stimulationData} />

            <h3>Specification</h3>
            <KeyValueTable boldKeys data={stimulusSpec} />
          </div>
          <div className="flex flex-col justify-center card-nav">
            {props.index < props.stimulations.length - 1 ? (
              <NavigateNext onClick={() => props.setIndex(props.index + 1)} />
            ) : (
              ""
            )}
          </div>
        </div>
      </>
    );
  } else {
    return "";
  }
}

export default RecordingCard;

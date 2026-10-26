/*
The SliceCard component displays metadata about tissue slices.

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
import ControlledTerm from "./ControlledTerm";
import { NavigateNext, NavigatePrevious } from "./Navigation";
import "./cards.css";


function SliceCard(props) {
  if (props.slices) {
    const slice = props.slices[props.index].slice;

    if (slice) {
      const data = {
        Location: (
          <>
            {slice.anatomicalLocation.map((item) => (
              <ControlledTerm key={item.name} term={item} />
            ))}
          </>
        ),
      };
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
            <div className="entity-card bg-inverse border border-softer rounded-lg p-16">
              <h2>Slice #{slice.internalIdentifier}</h2>
              <p>
                ({props.index + 1} of {props.slices.length})
              </p>
              <KeyValueTable boldKeys data={data} />
            </div>
            <div className="flex flex-col justify-center card-nav">
              {props.index < props.slices.length - 1 ? (
                <NavigateNext onClick={() => props.setIndex(props.index + 1)} />
              ) : (
                ""
              )}
            </div>
          </div>
        </>
      );
    }
  }
  return "";
}

export default SliceCard;

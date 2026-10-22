/*
The Controlled Term component provides a rich display of information
about a term from the openMINDS controlled terminologies.

At present, it displays the standardised name of the term.

TODO: add links to external resources, such an ontology definitions.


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


import Markdown from "react-markdown";

import Tooltip from "./Tooltip";

function ControlledTerm(props) {
  if (props.term) {
    if (props.term.definition || props.term.description) {
      const parts = [props.term.definition, props.term.description].filter(Boolean);
      const tooltipContent = parts.join("\n\n");
      return (
        <Tooltip content={<Markdown>{tooltipContent}</Markdown>}>
          <span className="controlled-term">{props.term.name}</span>
        </Tooltip>
      );
    } else {
      return props.term.name;
    }
  } else {
    return "";
  }
}

export default ControlledTerm;

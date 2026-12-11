/*
The curator indicator in the application header: a person, drawn solid when the signed-in user
has curator permissions and faded when they do not.

The design system ships ten icons -- arrows, chevrons, a checkmark and thumbs -- and none of them
is a person, so this one is drawn here rather than taken from a library.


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


function CuratorIcon(props) {
  return (
    // The tooltip beside it carries the meaning, so the drawing itself is not announced.
    <svg
      className={props.faded ? "opacity-50" : undefined}
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M12 14c-4.4 0-8 2.7-8 6v1h16v-1c0-3.3-3.6-6-8-6Z" />
    </svg>
  );
}

export default CuratorIcon;

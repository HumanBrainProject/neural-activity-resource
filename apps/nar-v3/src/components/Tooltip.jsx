/*
A tooltip whose content can be interacted with.

See Tooltip.css for why the design system's eds-tooltip does not serve either of the places this
application needs one.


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


import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import "./Tooltip.css";

function Tooltip(props) {
  const [open, setOpen] = useState(false);
  const [shift, setShift] = useState(0);
  const bubble = useRef(null);
  const closing = useRef(null);
  const id = useId();

  function show() {
    clearTimeout(closing.current);
    setOpen(true);
  }

  // Closing is delayed so that the pointer can travel from the trigger into the bubble, which it
  // has to be able to do: the content can contain links.
  function hide() {
    clearTimeout(closing.current);
    closing.current = setTimeout(() => setOpen(false), 200);
  }

  useEffect(() => () => clearTimeout(closing.current), []);

  // The bubble starts at the trigger's left edge and is as wide as its content, which runs off
  // the side of the window when the trigger is near it. Measured before painting, so the bubble
  // is never seen in the wrong place.
  useLayoutEffect(() => {
    if (!open || !bubble.current) {
      return;
    }
    const margin = 8;
    const overflow = bubble.current.getBoundingClientRect().right - (window.innerWidth - margin);
    setShift(overflow > 0 ? -overflow : 0);
  }, [open]);

  return (
    <span className="tooltip" onMouseEnter={show} onMouseLeave={hide}>
      <span
        className="tooltip__trigger"
        tabIndex={0}
        aria-describedby={open ? id : undefined}
        onFocus={show}
        onBlur={hide}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setOpen(false);
          }
        }}
      >
        {props.children}
      </span>
      {open && (
        <span
          ref={bubble}
          id={id}
          role="tooltip"
          className="tooltip__bubble rounded-xs bg-strongest text-inverse f-ui-03-light"
          style={{ transform: `translateX(${shift}px)` }}
        >
          {props.content}
        </span>
      )}
    </span>
  );
}

export default Tooltip;

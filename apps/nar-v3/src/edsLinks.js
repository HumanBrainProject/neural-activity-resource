/*
This file provides a click handler for links rendered by EBRAINS design system components.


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


import { useNavigate } from "react-router";

// EDS components render real anchors and emit no click event of their own, so following one would
// reload the whole app and refetch everything from the KG. Clicks inside a shadow root are
// composed and so arrive at a handler on a wrapping light-DOM element, which is enough to take the
// destination off the event and hand it to the router instead. Returns a handler to put on that
// element; only the pathname is carried over, which is all the app's own links need.
function useEdsLinkClick() {
  const navigate = useNavigate();

  return function handleClick(event) {
    // A click asking for a new tab or window is the browser's to handle, and the anchor has a
    // real href for it to use. Only a plain left click should be turned into a navigation.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    // React hands us a synthetic event, which has no composedPath of its own; the native one
    // underneath does, and it is what reaches across the shadow boundary.
    const anchor = event.nativeEvent
      .composedPath()
      .find((element) => element.tagName === "A" && element.getAttribute("href"));
    if (!anchor) {
      return;
    }
    const url = new URL(anchor.href, window.location.origin);
    // Leave anything pointing off-site to the browser.
    if (url.origin !== window.location.origin) {
      return;
    }
    event.preventDefault();
    navigate(url.pathname);
  };
}

export { useEdsLinkClick };

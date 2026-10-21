/*
This file provides several components used in navigating the app:

  Navigation - a "breadcrumb" style bar showing where the user is in the app
  NavigateNext - a CSS button for moving to the next item in a list
  NavigatePrevious - a CSS button for moving to the previous item in a list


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


import { Toolbar } from "@mui/material";
import { EdsBreadcrumb } from "@ebrains/react";
import { useLocation, useNavigate } from "react-router";

function Navigation(props) {
  const location = useLocation();
  const navigate = useNavigate();
  const pathnames = location.pathname.split("/").slice(1);

  // The last crumb is where we already are, so it gets no url and eds-link renders it as
  // plain text rather than a link.
  const items = [{ label: "Home", url: "/" }];
  for (let i = 0; i < pathnames.length; i++) {
    const isLast = i === pathnames.length - 1;
    items.push({
      label: props.location[i],
      ...(isLast ? {} : { url: "/" + pathnames.slice(0, i + 1).join("/") }),
    });
  }

  // eds-breadcrumb renders real anchors and emits no click event of its own, so following one
  // would reload the whole app and refetch everything from the KG. Clicks inside a shadow root
  // are composed and so arrive here, which is enough to take the destination off the event and
  // hand it to the router instead.
  function handleClick(event) {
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
  }

  return (
    <Toolbar onClick={handleClick}>
      <EdsBreadcrumb items={items} aria-label="breadcrumb" />
    </Toolbar>
  );
}

function NavigateNext(props) {
  return <div className="pointer-right" onClick={props.onClick} />;
}

function NavigatePrevious(props) {
  return <div className="pointer-left" onClick={props.onClick} />;
}

export { Navigation, NavigateNext, NavigatePrevious };
export default Navigation;

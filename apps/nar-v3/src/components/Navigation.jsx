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


import { EdsBreadcrumb } from "@ebrains/react";

import "../shell.css";
import { useLocation } from "react-router";

import { useEdsLinkClick } from "../edsLinks";

function Navigation(props) {
  const location = useLocation();
  const handleClick = useEdsLinkClick();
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

  return (
    <div className="breadcrumb-bar" onClick={handleClick}>
      <EdsBreadcrumb items={items} aria-label="breadcrumb" />
    </div>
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

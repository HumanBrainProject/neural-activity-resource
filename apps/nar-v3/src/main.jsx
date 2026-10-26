/*
This is the main entry point to the Neural Activity Resource app,
which is built with React Router v6, using the data loader pattern.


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


import React, { useState } from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import { EdsHeader, EdsFooter, EdsSwitch } from "@ebrains/react";

// EBRAINS fonts, design tokens and utility classes, then the styles for the markup the app
// renders itself. output.css carries a Tailwind preflight, so base.css has to follow it: the
// preflight flattens the bare headings the cards use, and base.css gives them a scale again.
// The deep paths are required: the package's "main" points at a file it doesn't ship.
import "@ebrains/assets/styles/output.css";
import "./base.css";
import "./shell.css";

import CuratorIcon from "./components/CuratorIcon";
import Tooltip from "./components/Tooltip";
import Home from "./routes/home";
import ErrorPage from "./error-page";
import { initAuth, checkPermissions } from "./auth";
import { getCuratorView, setCuratorView } from "./viewMode";
import Datasets from "./routes/datasets";
import Dataset from "./routes/dataset";
import PatchClampIndex from "./routes/patchClampRecordings";
import PatchClamp from "./routes/patchClampRecording";
import { getLoader as statsLoader } from "./routes/loaders/home";
import { getLoader as datasetsLoader } from "./routes/loaders/datasets";
import { getLoader as datasetLoader } from "./routes/loaders/dataset";
import { getLoader as patchClampIndexLoader } from "./routes/loaders/patchClampRecordings";
import { getLoader as patchClampLoader } from "./routes/loaders/patchClampRecording";

function getRouter(auth) {
  return createBrowserRouter([
    {
      path: "/",
      element: <Home />,
      errorElement: <ErrorPage />,
      loader: statsLoader(auth),
    },
    {
      path: "datasets/",
      element: <Datasets />,
      loader: datasetsLoader(auth),
    },
    {
      path: "datasets/:datasetId",
      element: <Dataset />,
      loader: datasetLoader(auth),
    },
    {
      path: "patch-clamp/",
      element: <PatchClampIndex />,
      loader: patchClampIndexLoader(auth),
    },
    {
      path: "patch-clamp/:expId",
      element: <PatchClamp />,
      loader: patchClampLoader(auth),
    },
  ]);
}

export default function App(props) {
  const auth = props.auth;
  const [curatorView, showCuratorView] = useState(getCuratorView);

  // The router is built once: the loaders close over `auth`, and rebuilding it on every
  // render would throw away the navigation state as soon as the toggle below is used.
  const [router] = useState(() => getRouter(auth));

  function handleCuratorViewChange(event) {
    // eds-switch emits its own "uiswitch" event carrying { value }, rather than a DOM
    // change event on an input, so the new state comes from the detail.
    const enabled = event.detail.value;
    // The loaders read the preference when they run, so revalidating is what makes the
    // change visible: it re-runs the current route's loaders against the new stage.
    setCuratorView(enabled);
    showCuratorView(enabled);
    router.revalidate();
  }

  return (
    <React.StrictMode>
      {/* variant="strong" is the black bar: it sets the header's bg-strongest class, which
            resolves to --brand-black from vars.css, and puts its own text in white. No `links`,
            so eds-header renders no primary navigation; getting around the app is the job of the
            breadcrumbs in Navigation.jsx. */}
      <EdsHeader url="https://ebrains.eu" variant="strong">
        {/* eds-header projects this into the region at its right-hand end. Slotted content
              stays in the light DOM, so it inherits the page's near-black body colour rather
              than the white the header uses inside its shadow root: on the black bar that would
              be invisible, hence the explicit colour here. */}
        <div slot="actions" className="flex items-center text-inverse header-actions">
          {auth.isCurator && (
            // The header gives its actions region a fixed 250px, which is narrower than the
            // switch and its two labels together, so each label wraps onto two lines. Keeping
            // them on one line works from medium screens up, but below that the switch then
            // runs into the EBRAINS wordmark, so there the wrapping is the better of the two.
            // white-space is inherited, and inherited properties cross into a shadow root, so
            // setting it here reaches the labels inside eds-switch.
            <div className="curator-toggle">
              <EdsSwitch
                checked={curatorView}
                labelOff="User view"
                labelOn="Curator view"
                variant="toggle"
                onUiswitch={handleCuratorViewChange}
              />
            </div>
          )}
          <Tooltip content={auth.isCurator ? "Curator" : "Not a curator"}>
            <CuratorIcon faded={!auth.isCurator} />
          </Tooltip>
        </div>
      </EdsHeader>
      {/* eds-header carries the EBRAINS identity but has no slot for an application name, so
            the app's own title gets a strip of its own beneath it. */}
      <div className="app-title-strip">
        <div className="container page-container">
          <p className="app-title">
            {/* This strip sits outside RouterProvider, so there is no router context for a
                  RouterLink to read. A real href keeps the link openable in a new tab, while a
                  plain click goes through the router rather than reloading the app. */}
            <a
              href="/"
              onClick={(event) => {
                event.preventDefault();
                router.navigate("/");
              }}
            >
              Neural Activity Resource
            </a>
          </p>
        </div>
      </div>
      {/* The footer is a solid dark band, so the page needs room below its last element
            before it begins. Nothing inside the routes provides that. */}
      <main className="app-main">
        <div className="container page-container">
          <RouterProvider router={router} />
        </div>
      </main>
      <EdsFooter
        columns={[
          {
            heading: "EBRAINS",
            links: [
              { label: "EBRAINS", href: "https://ebrains.eu", external: true },
              {
                label: "Knowledge Graph",
                href: "https://search.kg.ebrains.eu",
                external: true,
              },
            ],
          },
          {
            heading: "This service",
            links: [
              {
                label: "Source code",
                href: "https://gitlab.ebrains.eu/data-services/neural-activity-resource",
                external: true,
              },
              { label: "Support", href: "https://ebrains.eu/support", external: true },
            ],
          },
          {
            heading: "Legal",
            links: [
              {
                label: "KG terms of use",
                href: "https://docs.kg.ebrains.eu/search-terms-of-use.html",
                external: true,
              },
              {
                label: "Terms & policies",
                href: "https://ebrains.eu/terms-policies",
                external: true,
              },
              {
                label: "Data privacy",
                href: "https://ebrains.eu/data-privacy",
                external: true,
              },
            ],
          },
        ]}
      />
    </React.StrictMode>
  );
}

async function renderApp(auth) {
  await checkPermissions(auth);
  ReactDOM.createRoot(document.getElementById("root")).render(<App auth={auth} />);
}

// In development, if VITE_DEV_TOKEN is set in .env.local, use it directly.
// Otherwise fall through to the normal Keycloak login flow.
// See .env.local.example for setup instructions.
if (import.meta.env.DEV && import.meta.env.VITE_DEV_TOKEN) {
  window.addEventListener("DOMContentLoaded", () =>
    renderApp({ token: import.meta.env.VITE_DEV_TOKEN })
  );
} else {
  window.addEventListener("DOMContentLoaded", () => initAuth(renderApp));
}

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

// EBRAINS fonts and design tokens. vars.css is @font-face rules plus :root custom properties
// only; output.css adds a Tailwind preflight that would reset the bare <h1>-<h3> headings the
// cards use. The deep path is required: the package's "main" points at a file it doesn't ship.
import "@ebrains/assets/styles/vars.css";

import {
  Avatar,
  Box,
  CssBaseline,
  AppBar,
  Link,
  Switch,
  Toolbar,
  Tooltip,
  Typography,
  Container,
} from "@mui/material";
import ManageAccountsIcon from "@mui/icons-material/ManageAccounts";
import { createTheme, ThemeProvider } from "@mui/material/styles";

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

// Colours and font stacks come from the EBRAINS design tokens in @ebrains/assets, named in a
// comment beside each one. They are written out as literals rather than as var(--token) because
// MUI derives `light`, `dark` and `contrastText` from each `main` colour, and it cannot compute
// those from a CSS custom property.
const theme = createTheme({
  typography: {
    // --plex-sans. EDS sets body and interface text in IBM Plex Sans, display headings in Inter.
    fontFamily: '"IBM Plex Sans", Inter, Helvetica, Arial, sans-serif',
    // The EDS heading scale starts at 42px and climbs to 83px, which suits a landing page rather
    // than the dense provenance cards, so keep the sizes and take only the font family.
    h2: {
      fontSize: "1.6rem",
    },
    h3: {
      fontSize: "1.3rem",
    },
    h4: {
      fontSize: "1.2rem",
    },
  },
  palette: {
    primary: {
      main: "#07140D", // --brand-black, which EDS uses for primary surfaces and text
    },
    secondary: {
      main: "#00FF9D", // --brand-green, reserved for accents and calls to action
    },
    background: {
      default: "#f8f8f8", // --grey-100
    },
    text: {
      primary: "#07140D", // --brand-black
      secondary: "#6e6e6e", // --grey-600
    },
    success: {
      main: "#007734", // --green-800
    },
    warning: {
      main: "#636313", // --yellow-900
    },
    error: {
      main: "#d01111", // --red-700
    },
  },
});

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
    const enabled = event.target.checked;
    // The loaders read the preference when they run, so revalidating is what makes the
    // change visible: it re-runs the current route's loaders against the new stage.
    setCuratorView(enabled);
    showCuratorView(enabled);
    router.revalidate();
  }

  return (
    <React.StrictMode>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <AppBar
          position="relative"
          sx={{ backgroundImage: "linear-gradient(to right, #00395d, #5cc766)" }}
        >
          <Toolbar>
            <Avatar sx={{ mr: 2 }} alt="EBRAINS" src="/favicon.png" />
            <Typography variant="h6" color="inherit" noWrap>
              <Link underline="hover" color="inherit" to="/">
                EBRAINS: Neural Activity Resource (alpha)
              </Link>
            </Typography>
            <Box sx={{ ml: "auto", display: "flex", alignItems: "center" }}>
              {auth.isCurator && (
                <Box sx={{ display: "flex", alignItems: "center", mr: 1 }}>
                  {/* The label for the side you are not on is dimmed, so which view is
                      active can be read at a glance rather than from the switch alone. */}
                  <Typography variant="body2" sx={{ opacity: curatorView ? 0.5 : 1 }}>
                    User view
                  </Typography>
                  <Switch
                    checked={curatorView}
                    onChange={handleCuratorViewChange}
                    color="default"
                    slotProps={{ input: { "aria-label": "Curator view" } }}
                  />
                  <Typography variant="body2" sx={{ opacity: curatorView ? 1 : 0.5 }}>
                    Curator view
                  </Typography>
                </Box>
              )}
              <Tooltip title={auth.isCurator ? "Curator" : "Not a curator"}>
                <ManageAccountsIcon sx={{ opacity: auth.isCurator ? 1 : 0.4 }} />
              </Tooltip>
            </Box>
          </Toolbar>
        </AppBar>
        <main>
          <Container maxWidth="xl">
            <RouterProvider router={router} />
          </Container>
        </main>
      </ThemeProvider>
    </React.StrictMode>
  )

}

async function renderApp(auth) {
  await checkPermissions(auth);
  ReactDOM.createRoot(document.getElementById("root")).render(
    <App auth={auth} />
  );
}

// In development, if VITE_DEV_TOKEN is set in .env.local, use it directly.
// Otherwise fall through to the normal Keycloak login flow.
// See .env.local.example for setup instructions.
if (import.meta.env.DEV && import.meta.env.VITE_DEV_TOKEN) {
  window.addEventListener("DOMContentLoaded", () => renderApp({ token: import.meta.env.VITE_DEV_TOKEN }));
} else {
  window.addEventListener("DOMContentLoaded", () => initAuth(renderApp));
}

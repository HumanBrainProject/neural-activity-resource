/*
This file contains functions for authentication.

It is based on code written by the Collaboratory team at EBRAINS AISBL, formerly at EPFL.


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


import Keycloak from "keycloak-js";

// We start by configuring the Keycloak javascript client
// It needs to know your app id in order to authenticate users for it
const keycloak = new Keycloak({
  url: "https://iam.ebrains.eu/auth",
  realm: "hbp",
  clientId: "neural-activity-resource",
});
const YOUR_APP_SCOPES = "team email profile"; // full list at https://iam.ebrains.eu/auth/realms/hbp/.well-known/openid-configuration

function initAuth(main) {
  console.log("DOM content is loaded, initialising Keycloak client...");
  keycloak
    // keycloak-js defaults to the standard authorization code flow with PKCE, which issues a
    // refresh token. ensureValidToken depends on there being one.
    .init()
    .then(() => checkAuth(main))
    .catch(console.log);
}

async function ensureValidToken(auth) {
  // In development `auth` is a plain object holding the token from .env.local and there is no
  // Keycloak behind it, so there is nothing to renew.
  if (typeof auth.updateToken !== "function") {
    return;
  }
  try {
    // This renews the token when it is close to running out.
    await auth.updateToken(30);
  } catch (err) {
    // The refresh token has expired as well, or the session was ended elsewhere. There is no
    // way back without signing in again; Keycloak returns to the page the user is on.
    console.warn("Could not renew the access token, signing in again.", err);
    await auth.login({ scope: YOUR_APP_SCOPES });
  }
}

function checkAuth(main) {
  console.log("Keycloak client is initialised, verifying authentication...");

  // Is the user anonymous or authenticated?
  const isAuthenticated = keycloak.authenticated;
  const isAnonymous = !keycloak.authenticated;
  // Is this app a standalone app, a framed app or a delegate?
  const isParent = window.opener == null;
  const isIframe = window !== window.parent;
  const isMainFrame = window === window.parent;
  const isStandaloneApp = isMainFrame && isParent;
  const isFramedApp = isIframe && isParent;
  const isDelegate = window.opener != null;
  // Posting and listening to messages
  const postMessageToParentTab = (message, parentTabOrigin) =>
    window.opener.postMessage(message, parentTabOrigin);
  const listenToMessage = (callback) => window.addEventListener("message", callback);
  const AUTH_MESSAGE = "clb.authenticated";
  const myAppOrigin = window.location.origin;
  // Manipulating URLs and tabs
  const openTab = (url) => window.open(url);
  const getCurrentURL = () => new URL(window.location);
  const closeCurrentTab = () => window.close();

  const login = (scopes) => keycloak.login({ scope: scopes });

  // A standalone app should simply login if the user is not authenticated
  // and do its business logic otherwise
  if (isStandaloneApp) {
    console.log("This is a standalone app...");
    if (isAnonymous) {
      console.log("...which is not authenticated, starting login...");
      return login(YOUR_APP_SCOPES);
    }
    if (isAuthenticated) {
      console.log("...which is authenticated, starting business logic...");
      return main(keycloak);
    }
  }

  // A framed app should open a delegate to do the authentication for it and listen to its messages and verify them
  // If the user is authenticated, it should do its business logic
  if (isFramedApp) {
    console.log("This is a framed app...");
    if (isAnonymous) {
      console.log("...which is not authenticated, delegating to new tab...");
      listenToMessage(verifyMessage);
      return openTab(getCurrentURL());
    }
    if (isAuthenticated) {
      console.log("...which is authenticated, starting business logic...");
      return main(keycloak);
    }
  }

  // A delegate should login if the user is not authenticated
  // Otherwise, it should inform its opener that the user is authenticated and close itself
  if (isDelegate) {
    console.log("This is a delegate tab...");
    if (isAnonymous) {
      console.log("...which is not authenticated, starting login...");
      return login(YOUR_APP_SCOPES);
    }
    if (isAuthenticated) {
      console.log("...which is authenticated, warn parent and close...");
      postMessageToParentTab(AUTH_MESSAGE, myAppOrigin);
      return closeCurrentTab();
    }
  }
}

function verifyMessage(event) {
  console.log("Message receveived, verifying it...");

  const AUTH_MESSAGE = "clb.authenticated";
  const receivedMessage = event.data;
  const messageOrigin = event.origin;
  const myAppOrigin = window.location.origin;
  // const reload = () => window.location.reload(); // TODO: remove?
  const login = (scopes) => keycloak.login({ scope: scopes });

  // Stop if the message is not the auth message
  if (receivedMessage !== AUTH_MESSAGE) return;

  // Stop if the message is not coming from our app origin
  if (messageOrigin !== myAppOrigin) return;

  // Login otherwise
  return login(YOUR_APP_SCOPES);
}

function checkPermissions(auth) {
  const config = {
    headers: {
      Authorization: "Bearer " + auth.token,
    },
  };

  const userInfoUrl = import.meta.env.DEV
    ? "/dev-userinfo"
    : "https://corsproxy.apps.ebrains.eu/https://iam.ebrains.eu/auth/realms/hbp/protocol/openid-connect/userinfo";
  return fetch(userInfoUrl, config)
    .then((response) => {
      if (!response.ok) {
        throw new Error(`userinfo request returned ${response.status}`);
      }
      return response.json();
    })
    .then((userInfo) => {
      // An expired or rejected token still yields a JSON body, but one without
      // `roles`, so read the groups defensively rather than assuming the shape.
      const groups = userInfo.roles?.group || [];
      auth.isCurator =
        groups.includes("group-dataset-curators") && groups.includes("group-in-depth-curators");
      console.log(auth.isCurator ? "User is a curator" : "User is not a curator");
    })
    .catch((err) => {
      // The app is rendered only once this promise settles, so a failure here
      // must not reject: treat the user as a non-curator and carry on.
      console.warn("Could not determine curator status, assuming not a curator.", err);
      auth.isCurator = false;
    });
}

export { initAuth, checkPermissions, ensureValidToken }
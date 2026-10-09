/*
This file holds the "curator view" preference and decides which Knowledge Graph stage
to query. Curators can see IN_PROGRESS metadata, but it is often useful for them to see
the app as an ordinary visitor sees it, so curator view is a preference they turn on
rather than something that follows automatically from their permissions.

The preference lives here, outside the component tree and outside the auth object, so
that route loaders can read it when they run rather than when they are constructed.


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

const STORAGE_KEY = "nar.curatorView";

function readStoredPreference() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true";
  } catch (err) {
    // Private browsing, or site data blocked: fall back to the default.
    console.warn("Could not read the curator view preference.", err);
    return false;
  }
}

// Curator view is off unless it has been turned on: everyone starts on the public view.
let curatorView = readStoredPreference();

function getCuratorView() {
  return curatorView;
}

function setCuratorView(enabled) {
  curatorView = enabled;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(enabled));
  } catch (err) {
    // Not being able to remember the choice is not worth failing over.
    console.warn("Could not store the curator view preference.", err);
  }
}

// Lists and detail pages ask for both stages and merge the results, since IN_PROGRESS
// is sometimes less complete than RELEASED. See getKGItem in datastore.js.
function stageForItems(auth) {
  return auth.isCurator && curatorView ? ["IN_PROGRESS", "RELEASED"] : "RELEASED";
}

// `count` in datastore.js passes the stage straight into the query string and has no
// handling for arrays, so the home page statistics can only ask for a single stage.
function stageForCounts(auth) {
  return auth.isCurator && curatorView ? "IN_PROGRESS" : "RELEASED";
}

export { getCuratorView, setCuratorView, stageForItems, stageForCounts };

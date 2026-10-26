/*
This file contains functions for retrieving data from the KG Core API of the
EBRAINS Knowledge Graph. It also contains a cache, to reduce the number of requests.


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

import { kgUrl, kgDefaultStage } from "./globals";
import { ensureValidToken } from "./auth";
import { mergeItems } from "./utility";
//import examplePatchClampData from "./example_data/example_patch_clamp_dataset.json";

function isEmpty(obj) {
  return Object.keys(obj).length === 0;
}

let cache = {
  "datasets summary": {},
  "datasets detail": {},
  "datasets techniques": {},
  "patch clamp recordings summary": {},
  "patch clamp recordings detail": {},
};
//cache["datasets detail"][uuidFromUri(examplePatchClampData["@id"])] = examplePatchClampData;
//cache["datasets detail"]["example"] = examplePatchClampData;
// (those two lines predate the per-stage buckets below, and would need a stage key to work)

function stageKey(stage) {
  return Array.isArray(stage) ? stage.join("+") : stage;
}

// Each cache label holds one bucket per stage. Without this, data fetched as a curator
// would be served to the same label when the stage changes, and vice versa.
function bucketFor(cacheLabel, stage) {
  const key = stageKey(stage);
  if (!cache[cacheLabel][key]) {
    cache[cacheLabel][key] = {};
  }
  return cache[cacheLabel][key];
}

function buildRequestConfig(auth, method = "GET", body = {}) {
  if (auth.token) {
    let config = {
      headers: {
        Authorization: "Bearer " + auth.token,
        "Content-Type": "application/json",
      },
      method: method,
    };
    if (body) {
      config.body = body;
    }
    return config;
  } else {
    return null;
  }
}

// Callers pass `searchFilters` as an object, and an empty one is still truthy, so every
// query so far has carried a literal "searchFilters=[object Object]" in its query string.
// No caller passes a non-empty object yet, so rather than guess at the encoding the KG
// expects, send the parameter only when there is something in it.
function withSearchFilters(searchParams, searchFilters) {
  if (searchFilters && Object.keys(searchFilters).length > 0) {
    return { ...searchParams, searchFilters };
  }
  return searchParams;
}

async function queryKG(kgQuery, searchParams, auth) {
  // Every query to the Knowledge Graph passes through here, so this is where the access token
  // is renewed when it is close to expiring.
  await ensureValidToken(auth);
  const searchParamStr = new URLSearchParams(searchParams).toString();
  let url = `${kgUrl}/queries?${searchParamStr}`;
  const config = buildRequestConfig(auth, "POST", JSON.stringify(kgQuery));
  if (config) {
    const response = await fetch(url, config);
    if (!response.ok) {
      // Returning null here showed up as a count of zero or an empty table, with nothing
      // to say the query had failed. Throwing lets the errorElement on each route's
      // <Await> report it instead.
      throw new Error(
        `KG query failed: ${response.status} ${response.statusText} (${searchParamStr})`
      );
    }
    const result = await response.json();
    return result;
  } else {
    return null;
  }
}

async function getKGItem(cacheLabel, kgQuery, instanceId, auth, stage = kgDefaultStage) {
  console.log("getKGItem " + cacheLabel + instanceId);
  const cached = bucketFor(cacheLabel, stage);
  if (!cached[instanceId]) {
    if (Array.isArray(stage)) {
      // Curators pass stage as an array (e.g. ["IN_PROGRESS", "RELEASED"]) so that
      // we can fetch the same item under both stages in parallel and merge the results.
      // This is necessary because IN_PROGRESS sometimes returns less complete data
      // than RELEASED — for example, nested arrays that are empty in IN_PROGRESS but
      // populated in RELEASED. mergeItems fills those gaps while keeping IN_PROGRESS
      // values wherever they are present, so curators see the union of both.
      const results = await Promise.all(
        stage.map((s) => queryKG(kgQuery, { stage: s, instanceId }, auth))
      );
      const items = results.map((r) => r?.data?.[0]);
      cached[instanceId] = mergeItems(items[0], items[1]);
    } else {
      const searchParams = { stage: stage, instanceId: instanceId };
      const result = await queryKG(kgQuery, searchParams, auth);
      if (result) {
        cached[instanceId] = result.data[0];
      }
    }
  }
  return cached[instanceId];
}

async function getKGData(
  cacheLabel,
  kgQuery,
  auth,
  searchFilters,
  stage = kgDefaultStage,
  size = 1000,
  from = 0
) {
  console.log("getKGData " + cacheLabel);
  const cached = bucketFor(cacheLabel, stage);
  if (isEmpty(cached)) {
    // if the cache is empty we need to fill it
    console.log(kgUrl);
    if (Array.isArray(stage)) {
      const fetchForStage = async (s) => {
        const searchParams = withSearchFilters(
          { returnTotalResults: true, stage: s, size, from },
          searchFilters
        );
        const result = await queryKG(kgQuery, searchParams, auth);
        return result ? result.data : [];
      };
      const [primaryItems, fallbackItems] = await Promise.all(stage.map(fetchForStage));
      const primaryById = Object.fromEntries(primaryItems.map((i) => [i.id, i]));
      const fallbackById = Object.fromEntries(fallbackItems.map((i) => [i.id, i]));
      const allIds = new Set([...Object.keys(primaryById), ...Object.keys(fallbackById)]);
      for (const id of allIds) {
        cached[id] = mergeItems(primaryById[id], fallbackById[id]);
      }
    } else {
      const searchParams = withSearchFilters(
        {
          returnTotalResults: true,
          stage: stage,
          size: size,
          from: from,
        },
        searchFilters
      );
      const result = await queryKG(kgQuery, searchParams, auth);
      if (result) {
        const items = result.data;
        for (const index in items) {
          cached[items[index].id] = items[index];
        }
      }
    }
  }
  const itemArray = Object.values(cached);
  console.log(itemArray);
  return itemArray;
}

async function count(kgQuery, auth, searchFilters, stage = kgDefaultStage) {
  const searchParams = withSearchFilters(
    {
      returnTotalResults: true,
      stage: stage,
      size: 1,
      from: 0,
    },
    searchFilters
  );
  const result = await queryKG(kgQuery, searchParams, auth);
  if (result) {
    return result.total;
  } else {
    return 0;
  }
}

export { queryKG, getKGItem, getKGData, count };

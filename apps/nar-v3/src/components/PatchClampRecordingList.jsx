/*
The PatchClampRecordinList component displays a list of neurons
whose activity has been recorded using the patch clamp technique.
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
import { useState, useMemo, useRef } from "react";
import { useNavigate } from "react-router";
import * as d3 from "d3";

function uuidFromUri(uri) {
  const parts = uri.split("/");
  return parts[parts.length - 1];
}

function getAnatomicalLocation(tissueSample) {
  return tissueSample.anatomicalLocation || "Uncategorized location";
}

// Some tissue samples carry no species of their own; the strain is recorded only
// on the subject the sample descends from.
function getSpeciesFromSubject(tissueSample) {
  for (const state of tissueSample.studiedState || []) {
    const species = state.descendedFrom?.subject?.species;
    if (species) {
      return species;
    }
  }
  return null;
}

function getSpecies(tissueSample) {
  return tissueSample.species || getSpeciesFromSubject(tissueSample) || "Uncategorized species";
}

function getDatasetShortName(tissueSample) {
  return tissueSample.belongsToDataset?.shortName || "Uncategorized datasets";
}

function getTechniques(tissueSample) {
  const techniques = tissueSample.belongsToDataset?.technique;
  if (!techniques || techniques.length === 0) {
    return "Uncategorized technique";
  }
  return techniques; 
}

// to filter
const FILTER_FUNCTION = {
  species: getSpecies,
  dataset: getDatasetShortName,
  anatomicalLocation: getAnatomicalLocation,
  technique: getTechniques,
};

const FILTER_PROPERTIES = [
  { key: "species", label: "Species" },
  { key: "dataset", label: "Datasets" },
  { key: "technique", label: "Techniques" },
  { key: "anatomicalLocation", label: "Anatomical Locations" },
];

/* group for clusters */
/* Search bar */
function matchesSearch(tissueSample, searchText) {
  if (!searchText) return true;
  const query = searchText.toLowerCase();
  const fieldsToSearch = [
    tissueSample.lookupLabel,
    tissueSample.belongsToDataset?.shortName,
    tissueSample.anatomicalLocation,
    tissueSample.species || getSpeciesFromSubject(tissueSample),
  ];
  return fieldsToSearch.some((field) => field && field.toLowerCase().includes(query));
}
// A seed derived from the group names, so that the same grouping always produces
// the same layout: the plot no longer reshuffles itself on every keystroke.
function seedFromKeys(keys) {
  let hash = 0;
  for (const char of keys.join("\u0000")) {
    hash = (hash * 31 + char.codePointAt(0)) % 2147483647;
  }
  return hash / 2147483647;
}

function buildScatterClusters(groups) {
  const keys = Object.keys(groups);
  if (keys.length === 0) return [];

  const random = d3.randomLcg(seedFromKeys(keys));

  const totalCount = keys.reduce((sum, k) => sum + groups[k].length, 0) || 1;

  const AREA_PER_POINT = 20;
  const targetTotalArea = totalCount * AREA_PER_POINT;
  const minRadius = Math.max(6, 20 / Math.sqrt(keys.length));

  const bubbleNodes = keys.map((key) => {
    const share = groups[key].length / totalCount;
    const bubbleRadius = Math.max(minRadius, Math.sqrt((share * targetTotalArea) / Math.PI));
    return {
      key,
      bubbleRadius,
      x: 30 + random() * 40,
      y: 30 + random() * 40,
    };
  });

  d3.forceSimulation(bubbleNodes)
    .force("center", d3.forceCenter(50, 50).strength(0.06))
    .force("collide", d3.forceCollide((d) => d.bubbleRadius).strength(1))
    .stop()
    .tick(400);

    const minX = d3.min(bubbleNodes, (n) => n.x - n.bubbleRadius);
  const maxX = d3.max(bubbleNodes, (n) => n.x + n.bubbleRadius);
  const minY = d3.min(bubbleNodes, (n) => n.y - n.bubbleRadius);
  const maxY = d3.max(bubbleNodes, (n) => n.y + n.bubbleRadius);

  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const scale = Math.min(80 / spanX, 80 / spanY); 

  bubbleNodes.forEach((n) => {
    n.x = 10 + (n.x - minX) * scale + (80 - spanX * scale) / 2;
    n.y = 10 + (n.y - minY) * scale + (80 - spanY * scale) / 2;
    n.bubbleRadius = n.bubbleRadius * scale;
  });

  return bubbleNodes.map((bubble) => {
    const items = groups[bubble.key].map((tissueSample) => {
      const angle = random() * 2 * Math.PI;
      const radius = Math.sqrt(random()) * (bubble.bubbleRadius - 2) * 2.5;
      return {
        x: bubble.x + radius * Math.cos(angle),
        y: bubble.y + radius * Math.sin(angle),
        label: tissueSample.lookupLabel,
        groupLabel: bubble.key,
        tissueSample,
      };
    });

    return { name: bubble.key, items };
  });
}

const WIDTH = 980;
const HEIGHT = 500;
const MARGIN = 100;
const POINT_RADIUS = 5;

function ClusterHalo({ points, color }) {
  if (points.length === 0) return null;

  if (points.length < 4) {
    const cx = d3.mean(points, (p) => p.x);
    const cy = d3.mean(points, (p) => p.y);
    const r = d3.max(points, (p) => Math.hypot(p.x - cx, p.y - cy) + POINT_RADIUS) || 30;
    return <circle 
    r={r + 26} 
    cx={cx} 
    cy={cy} 
    fill={color} 
    opacity={0.1} />;
  }
  const coords = points.map((p) => [p.x, p.y]);
  const hull = d3.polygonHull(coords);
  
  if (!hull) return null;
  const centroid = d3.polygonCentroid(hull);
  const inflated = hull.map(([x, y]) => {
    const dx = x - centroid[0];
    const dy = y - centroid[1];
    const len = Math.hypot(dx, dy) || 1;
    const pad = 32;
    return [x + (dx / len) * pad, y + (dy / len) * pad];
  });
  const line = d3.line().curve(d3.curveCatmullRomClosed.alpha(0.65));
  return <path 
  d={line(inflated)} 
  fill={color} 
  opacity={0.1} />;
}

function PatchClampRecordingList(props) {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState("species");
  const [searchText, setSearchText] = useState("");

  const tissueSamples = props.tissueSamples;

  const containerRef = useRef(null);
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const [selectedClusters, setSelectedClusters] = useState([]);
  const [isLegendOpen, setIsLegendOpen] = useState(true);
  const [showClusterCompareTable, setShowClusterCompareTable] = useState(false);
  const [tooltipPos, setTooltipPos] = useState(null);
  const [panelPoint, setPanelPoint] = useState(null);
  const [comparisonList, setComparisonList] = useState([]);

  const [isTableOpen, setIsTableOpen] = useState(true);
  const [showCompareTable, setShowCompareTable] = useState(false);

    const filteredSamples = useMemo(
      () => tissueSamples.filter((ts) => matchesSearch(ts, searchText)),
      [tissueSamples, searchText]
    );
  
  
  const keyFn = FILTER_FUNCTION[selectedCategory];

  const groups = useMemo(() => {
    const g = {};
    for (const tissueSample of filteredSamples) {
      const result = keyFn(tissueSample);
      const keys = Array.isArray(result) ? result : [result];
      for (const key of keys) {
        if (!g[key]) g[key] = [];
        g[key].push(tissueSample);
      }
    }
    return g;
  }, [filteredSamples, keyFn]);

    
  const scatterClusters = useMemo(() => buildScatterClusters(groups), [groups]);

  // The colour scale is built from every tissue sample, not just the ones left
  // after a search, so each cluster keeps the same colour as the selection
  // changes. Deriving it from the filtered clusters made searching recolour the
  // clusters that remained, because scaleOrdinal assigns by position in the domain.
  const colorScale = useMemo(() => {
    const names = [...new Set(tissueSamples.map(keyFn))];
    return d3.scaleOrdinal(d3.schemeTableau10).domain(names);
  }, [tissueSamples, keyFn]);

  const xScale = useMemo(
    () => d3.scaleLinear().domain([0, 100]).range([MARGIN, WIDTH - MARGIN]),
    []
  );
  const yScale = useMemo(
    () => d3.scaleLinear().domain([0, 100]).range([MARGIN, HEIGHT - MARGIN]),
    []
  );
  // The grouping can place a tissue sample in more than one cluster, since a
  // dataset usually lists several techniques. The scatter plot shows it once per
  // cluster, but the table lists each sample once, with a dot for every cluster
  // it belongs to.
  const tableRows = useMemo(() => {
    const bySample = new Map();
    for (const cluster of scatterClusters) {
      if (selectedClusters.length > 0 && !selectedClusters.includes(cluster.name)) {
        continue;
      }
      for (const point of cluster.items) {
        const id = point.tissueSample.id;
        if (!bySample.has(id)) {
          bySample.set(id, { tissueSample: point.tissueSample, points: [], clusterNames: [] });
        }
        const row = bySample.get(id);
        row.points.push(point);
        row.clusterNames.push(cluster.name);
      }
    }
    return [...bySample.values()];
  }, [scatterClusters, selectedClusters]);

  // Hovering matches on the tissue sample rather than the individual point, so
  // that hovering a table row highlights every point that sample contributes.
  function isHovered(point) {
    return hoveredPoint?.tissueSample.id === point.tissueSample.id;
  }

  function isDimmed(point) {
    return selectedClusters.length > 0 && !selectedClusters.includes(point.groupLabel);
  }
  const handleMouseMove = (e, point) => {
    const rect = containerRef.current.getBoundingClientRect();
    setTooltipPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    setHoveredPoint(point);
  };

  function toggleClusterSelection(name) {
    setSelectedClusters((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
  );
  }
  // Computed once per grouping rather than on every render of every comparison
  // cell, which previously rescanned all samples for each cluster and category.
  const clusterStats = useMemo(() => {
    const otherCategoryKeys = FILTER_PROPERTIES.filter((o) => o.key !== selectedCategory);
    const statsFor = (samples) => {
      const uniqueValuesByCategory = {};
      otherCategoryKeys.forEach((option) => {
        const keyFnOther = FILTER_FUNCTION[option.key];
        const values = new Set();
        samples.forEach((tissueSample) => {
          const result = keyFnOther(tissueSample);
          const items = Array.isArray(result) ? result : [result];
          items.forEach((v) => values.add(v));
        });
        uniqueValuesByCategory[option.key] = { label: option.label, values: Array.from(values) };
      });
      return { count: samples.length, uniqueValuesByCategory };
    };
    const stats = { byCluster: {}, empty: statsFor([]) };
    for (const [clusterName, samples] of Object.entries(groups)) {
      stats.byCluster[clusterName] = statsFor(samples);
    }
    return stats;
  }, [groups, selectedCategory]);

  function getClusterStats(clusterName) {
    return clusterStats.byCluster[clusterName] || clusterStats.empty;
  }
  function isInComparison(tissueSample) {
    return comparisonList.some((ts) => ts.id === tissueSample.id);
  }

  function toggleComparison(tissueSample) {
    setComparisonList((prev) =>
      isInComparison(tissueSample)
        ? prev.filter((ts) => ts.id !== tissueSample.id)
        : [...prev, tissueSample]
    );
  }


  return (
    <div style={{ padding: "24px", background: "#EFF1EA", borderRadius: 16 }}>
      {/* Title */}
      <div style={{ marginBottom: "20px" }}>
        <h2 style={{ fontSize: 22, fontWeight: 600, margin: "0 0 6px 0" }}>
          Tissue sample of patch clamp recordings
        </h2>
        <p style={{ fontSize: 14, color: "#5B6459", margin: 0, lineHeight: 1.5, maxWidth: 640 }}>
          Each point represents a tissue sample, grouped according to the chosen filter in the cluster of points and in the table below.
          Search for a tissue sample by name, dataset, location or species, then click on a point or row in the table
          to view its details. 
          Select multiple tissue samples or groups to compare them.        
        </p>
      </div>

      {/* Search bar */}
      <div style={{ marginBottom: "20px" }}>
        <input
          type="text"
          placeholder="Search by name, dataset, location, species..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          style={{
            width: "100%",
            maxWidth: "400px",
            padding: "8px 12px",
            borderRadius: "8px",
            border: "1px solid #ccc",
            fontSize: "14px",
            marginBottom: "12px",
            display: "block",
          }}
        />
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {FILTER_PROPERTIES.map((option) => (
            <button
              key={option.key}
              onClick={() => setSelectedCategory(option.key)}
              style={{
                padding: "6px 14px",
                borderRadius: "20px",
                border: selectedCategory === option.key ? "2px solid #1B241E" : "1px solid #ccc",
                backgroundColor: selectedCategory === option.key ? "#1B241E" : "white",
                color: selectedCategory === option.key ? "white" : "#1B241E",
                cursor: "pointer",
                fontSize: "13px",
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      {/* filter selection */}
      <div style={{ border: "1px solid #D8DAD0", borderRadius: 10, marginBottom: "16px", overflow: "hidden" }}>
        <button
          onClick={() => setIsLegendOpen((prev) => !prev)}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "10px 14px",
            background: "#F5F5F0",
            border: "none",
            cursor: "pointer",
            fontSize: "13px",
            fontWeight: 600,
            color: "#1B241E",
          }}
        >
          <span>{FILTER_PROPERTIES.find((o) => o.key === selectedCategory)?.label}</span>
          <span style={{ fontSize: 12 }}>{isLegendOpen ? "▾" : "▸"}</span>
        </button>
        {isLegendOpen && (
          <div style={{ padding: "14px" }}>
            {scatterClusters.map((cluster) => {
              const isSelected = selectedClusters.includes(cluster.name);
              return (
                <button
                  key={cluster.name}
                  onClick={() => toggleClusterSelection(cluster.name)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    border: "none",
                    borderRadius: "8px",
                    padding: "7px 10px",
                    marginRight: "8px",
                    marginBottom: "8px",
                    background: isSelected ? `${colorScale(cluster.name)}22` : "transparent",
                    opacity: selectedClusters.length > 0 && !isSelected ? 0.45 : 1,
                    cursor: "pointer",
                  }}
                >
                  <span
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: "50%",
                      backgroundColor: colorScale(cluster.name),
                      display: "inline-block",
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ fontSize: 14, color: "#1B241E" }}>{cluster.name}</span>
                  <span style={{ fontSize: 12, color: "#8A9188" }}>{cluster.items.length}</span>
                </button>
              );
            })}
            {/* Compare cluster button */}
            <div style={{ marginTop: "8px" }}>
              <button
                disabled={selectedClusters.length < 2}
                onClick={() => setShowClusterCompareTable(true)}
                style={{
                  padding: "6px 14px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  cursor: selectedClusters.length < 2 ? "not-allowed" : "pointer",
                  opacity: selectedClusters.length < 2 ? 0.4 : 1,
                  border: "1px solid #1B241E",
                  background: "#1B241E",
                  color: "white",
                }}
              >
                Compare clusters ({selectedClusters.length})
              </button>
              {selectedClusters.length > 0 && (
                <button
                  onClick={() => {
                    setSelectedClusters([]);
                    setShowClusterCompareTable(false);
                  }}
                  style={{
                    marginLeft: "8px",
                    padding: "6px 14px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    cursor: "pointer",
                    border: "1px solid #ddd",
                    background: "white",
                    color: "#1B241E",
                  }}
                >
                  Clear selection
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      {/* Comparison cluster table */}
      {showClusterCompareTable && selectedClusters.length >= 2 && (
        <div style={{ marginBottom: "16px", overflowX: "auto" }}>
          <table style={{ borderCollapse: "collapse", width: "100%", fontSize: "13.5px" }}>
            <thead>
              <tr>
                <th style={compareRowHeadStyle}></th>
                {selectedClusters.map((clusterName) => (
                  <th key={clusterName} style={compareCellStyle}>
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        backgroundColor: colorScale(clusterName),
                        display: "inline-block",
                        marginRight: "6px",
                      }}
                    />
                    {clusterName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th style={compareRowHeadStyle}>Number of tissue samples</th>
                {selectedClusters.map((clusterName) => (
                  <td key={clusterName} style={compareCellStyle}>{getClusterStats(clusterName).count}</td>
                ))}
              </tr>
              {FILTER_PROPERTIES.filter((o) => o.key !== selectedCategory).map((option) => (
                <tr key={option.key}>
                  <th style={compareRowHeadStyle}>{option.label}</th>
                  {selectedClusters.map((clusterName) => (
                    <td key={clusterName} style={compareCellStyle}>
                      {getClusterStats(clusterName).uniqueValuesByCategory[option.key].values.join(", ") || "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* scatter plot*/}
      <div
        style={{
          display: "flex",
          border: "1px solid #D8DAD0",
          borderRadius: 12,
          overflow: "hidden",
          background: "#EFF1EA",
        }}
      >
        <div ref={containerRef} style={{ position: "relative", flex: "1 1 auto", overflowX: "auto" }}>
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            width={WIDTH}
            height={HEIGHT}
            style={{ display: "block", maxWidth: "100%" }}
          >
            {/* halo cluster in the scatter plot */}
            {scatterClusters.map((cluster) => (
              <ClusterHalo
                key={`halo-${cluster.name}`}
                points={cluster.items.map((p) => ({ x: xScale(p.x), y: yScale(p.y) }))}
                color={colorScale(cluster.name)}
              />
            ))}

            {scatterClusters.map((cluster) =>
              cluster.items.map((point) => {
                const isHover = isHovered(point);
                return (
                  <circle
                    key={`${cluster.name}-${point.tissueSample.id}`}
                    style={{ cursor: "pointer" }}
                    tabIndex={0}
                    role="button"
                    aria-label={`Open ${point.label}`}
                    cx={xScale(point.x)}
                    cy={yScale(point.y)}
                    r={isHover ? POINT_RADIUS + 3 : POINT_RADIUS}
                    fill={colorScale(cluster.name)}
                    opacity={isDimmed(point) ? 0.15 : isHover ? 1 : 0.82}
                    stroke={isHover ? "#1B241E" : "none"}
                    strokeWidth={1.5}
                    onMouseMove={(e) => handleMouseMove(e, point)}
                    onMouseLeave={() => {
                      setHoveredPoint(null);
                      setTooltipPos(null);
                    }}
                    onFocus={() => setHoveredPoint(point)}
                    onBlur={() => setHoveredPoint(null)}
                    onClick={() => setPanelPoint(point)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") setPanelPoint(point);
                    }}
                  />
                );
              })
            )}

          </svg>
          {hoveredPoint && tooltipPos && (
            <div
              style={{
                position: "absolute",
                left: Math.min(tooltipPos.x + 14, WIDTH - 190),
                top: tooltipPos.y + 14,
                background: "#1B241E",
                color: "#EFF1EA",
                borderRadius: 10,
                padding: "10px 13px",
                fontSize: 12.5,
                pointerEvents: "none",
                maxWidth: 190,
                boxShadow: "0 8px 20px rgba(0,0,0,0.18)",
              }}
            >
              <div style={{ fontSize: 14.5, fontWeight: 600, marginBottom: 2 }}>
                {hoveredPoint.label}
              </div>
              <div style={{ opacity: 0.75 }}>{hoveredPoint.groupLabel}</div>
            </div>
          )}

        </div>
        {/* lateral window next to the scatter plot */}
        {panelPoint && (
          <div
            style={{
              flex: "0 0 260px",
              borderLeft: "1px solid #D8DAD0",
              padding: "20px",
              display: "flex",
              flexDirection: "column",
              background: "#EFF1EA",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    backgroundColor: colorScale(panelPoint.groupLabel),
                    display: "inline-block",
                  }}
                />
                <span style={{ fontSize: 13, color: "#6b6a66" }}>{panelPoint.groupLabel}</span>
              </div>
              <button
                onClick={() => setPanelPoint(null)}
                style={{ border: "none", background: "none", cursor: "pointer", fontSize: 13, color: "#6b6a66", padding: 0 }}
              >
                Close ✕
              </button>
            </div>

            <div style={{ flex: "1 1 auto" }}>
              <p style={{ margin: "0 0 8px 0", fontSize: 22, fontWeight: 600, lineHeight: 1.15 }}>
                {panelPoint.label}
              </p>
              <p style={{ margin: 0, fontSize: 14, color: "#5B6459", lineHeight: 1.5 }}>
                {getDatasetShortName(panelPoint.tissueSample)}
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <button
                onClick={() => toggleComparison(panelPoint.tissueSample)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  border: "1px solid #ddd",
                  backgroundColor: isInComparison(panelPoint.tissueSample) ? "#1B241E11" : "white",
                  color: "#1B241E",
                  cursor: "pointer",
                  fontSize: "13px",
                }}
              >
                {isInComparison(panelPoint.tissueSample) ? "− Remove from comparison" : "+ Add to comparison"}
              </button>

              <button
                onClick={() => navigate(uuidFromUri(panelPoint.tissueSample.id))}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  border: "1px solid #ddd",
                  backgroundColor: "white",
                  color: "#1B241E",
                  cursor: "pointer",
                  fontSize: "13px",
                }}
              >
                Open page →
              </button>
            </div>
          </div>
        )}
      </div>
      {/* selection bar of tissue samples for comparison */}
      {comparisonList.length > 0 && (
        <div
          style={{
            marginTop: "16px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            flexWrap: "wrap",
            padding: "12px 14px",
            border: "1px solid #e1e0d9",
            borderRadius: "10px",
          }}
        >
          <span style={{ fontSize: 13, color: "#5c6472" }}>Selection :</span>
          {comparisonList.map((tissueSample) => (
            <span
              key={tissueSample.id}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "12.5px",
                border: "1px solid #e1e0d9",
                borderRadius: "999px",
                padding: "4px 6px 4px 10px",
              }}
            >
              {tissueSample.lookupLabel}
              <button
                onClick={() => toggleComparison(tissueSample)}
                style={{ background: "none", border: "none", color: "#9aa0aa", cursor: "pointer", fontSize: 12 }}
              >
                ✕
              </button>
            </span>
          ))}
          <span style={{ flex: 1 }} />
          <button
            onClick={() => {
              setComparisonList([]);
              setShowCompareTable(false);
            }}
            style={{ height: 32, padding: "0 14px", borderRadius: 8, fontSize: 13, cursor: "pointer", border: "1px solid #ddd", background: "white" }}
          >
            Clean
          </button>
          <button
            disabled={comparisonList.length < 2}
            onClick={() => setShowCompareTable(true)}
            style={{
              height: 32,
              padding: "0 14px",
              borderRadius: 8,
              fontSize: 13,
              cursor: comparisonList.length < 2 ? "not-allowed" : "pointer",
              opacity: comparisonList.length < 2 ? 0.4 : 1,
              border: "1px solid #1B241E",
              background: "#1B241E",
              color: "white",
            }}
          >
            Compare
          </button>
        </div>
      )}
      {/* Comparison table */}
      {showCompareTable && comparisonList.length >= 2 && (
        <div style={{ marginTop: "20px", overflowX: "auto" }}>
          <table style={{ borderCollapse: "collapse", width: "100%", fontSize: "13.5px" }}>
            <thead>
              <tr>
                <th style={compareRowHeadStyle}></th>
                {comparisonList.map((tissueSample) => (
                  <th key={tissueSample.id} style={compareCellStyle}>
                    {tissueSample.lookupLabel}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th style={compareRowHeadStyle}>Datasets</th>
                {comparisonList.map((tissueSample) => (
                  <td key={tissueSample.id} style={compareCellStyle}>{getDatasetShortName(tissueSample)}</td>
                ))}
              </tr>
              <tr>
                <th style={compareRowHeadStyle}>Anatomical Location</th>
                {comparisonList.map((tissueSample) => (
                  <td key={tissueSample.id} style={compareCellStyle}>{getAnatomicalLocation(tissueSample)}</td>
                ))}
              </tr>
              <tr>
                <th style={compareRowHeadStyle}>Species</th>
                {comparisonList.map((tissueSample) => (
                  <td key={tissueSample.id} style={compareCellStyle}>{getSpecies(tissueSample)}</td>
                ))}
              </tr>
              <tr>
                <th style={compareRowHeadStyle}>Technique</th>
                {comparisonList.map((tissueSample) => (
                  <td key={tissueSample.id} style={compareCellStyle}>
                    {tissueSample.belongsToDataset?.technique?.join(", ") || "Uncategorized technique"}
                  </td>
                ))}
              </tr>
              <tr>
                <th style={compareRowHeadStyle}>Page</th>
                {comparisonList.map((tissueSample) => (
                  <td key={tissueSample.id} style={compareCellStyle}>
                    <button
                      onClick={() => navigate(uuidFromUri(tissueSample.id))}
                      style={{ background: "none", border: "none", color: "#185fa5", cursor: "pointer", padding: 0, fontSize: "13.5px" }}
                    >
                      Open →
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
      
      {/* Dynamic table below the scatter plot */}
      <div style={{ border: "1px solid #D8DAD0", borderRadius: 10, marginTop: "16px", overflow: "hidden" }}>
        <button
          onClick={() => setIsTableOpen((prev) => !prev)}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "10px 14px",
            background: "#F5F5F0",
            border: "none",
            cursor: "pointer",
            fontSize: "13px",
            fontWeight: 600,
            color: "#1B241E",
          }}
        >
          <span>Tissue samples table</span>
          <span style={{ fontSize: 12 }}>{isTableOpen ? "▾" : "▸"}</span>
        </button>

        {isTableOpen && (
          <div style={{ overflowX: "auto" }}>
            <table style={{ borderCollapse: "collapse", width: "100%", fontSize: "13.5px" }}>
              <thead>
                <tr>
                  <th style={compareRowHeadStyle}>Name</th>
                  <th style={compareRowHeadStyle}>Species</th>
                  <th style={compareRowHeadStyle}>Datasets</th>
                  <th style={compareRowHeadStyle}>Anatomical Location</th>
                  <th style={compareRowHeadStyle}>Technique</th>
                  <th style={compareRowHeadStyle}></th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row) => {
                  const tissueSample = row.tissueSample;
                  const isRowHovered = isHovered(row.points[0]);
                  return (
                        <tr
                          key={tissueSample.id}
                          onMouseEnter={() => setHoveredPoint(row.points[0])}
                          onMouseLeave={() => setHoveredPoint(null)}
                          onClick={() => setPanelPoint(row.points[0])}
                          style={{
                            cursor: "pointer",
                            background: isRowHovered ? "#F5F5F0" : "transparent",
                          }}
                        >
                          <td style={compareCellStyle}>
                            {row.clusterNames.map((clusterName) => (
                              <span
                                key={clusterName}
                                title={clusterName}
                                style={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: "50%",
                                  backgroundColor: colorScale(clusterName),
                                  display: "inline-block",
                                  marginRight: "4px",
                                }}
                              />
                            ))}
                            <span style={{ marginLeft: "4px" }}>{tissueSample.lookupLabel}</span>
                          </td>
                          <td style={compareCellStyle}>{getSpecies(tissueSample)}</td>
                          <td style={compareCellStyle}>{getDatasetShortName(tissueSample)}</td>
                          <td style={compareCellStyle}>{getAnatomicalLocation(tissueSample)}</td>
                          <td style={compareCellStyle}>
                            {tissueSample.belongsToDataset?.technique?.join(", ") || "Uncategorized technique"}
                          </td>
                          <td style={compareCellStyle}>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleComparison(tissueSample);
                              }}
                              style={{
                                background: "none",
                                border: "none",
                                color: isInComparison(tissueSample) ? "#be123c" : "#185fa5",
                                cursor: "pointer",
                                padding: 0,
                                fontSize: "13px",
                              }}
                            >
                              {isInComparison(tissueSample) ? "− Remove" : "+ Compare"}
                            </button>
                          </td>
                        </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}

// table cell layout
const compareCellStyle = {
  border: "1px solid #e1e0d9",
  padding: "10px 12px",
  textAlign: "left",
  verticalAlign: "top",
};

const compareRowHeadStyle = {
  ...compareCellStyle,
  color: "#9aa0aa",
  fontWeight: 400,
  width: "150px",
};

export default PatchClampRecordingList;
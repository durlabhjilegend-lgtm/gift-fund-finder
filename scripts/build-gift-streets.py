"""Build the offline map from the public GIFT City OSM extract."""
import argparse
import json
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = "https://api.openstreetmap.org/api/0.6/map?bbox=72.677,23.157,72.691,23.169"
LANDMARKS = {
    "386478178": "GIFT One",
    "386478179": "GIFT Two",
    "544503667": "GIFT Fire Station",
    "922077110": "World Trade Centre",
    "922160514": "Brigade IFC",
}

def tags(element):
    return {node.get("k"): node.get("v") for node in element.findall("tag")}

def kind(properties):
    highway = properties.get("highway")
    if properties.get("natural") == "water" or properties.get("water"):
        return "water"
    if "building" in properties:
        return "building"
    if highway in {"primary", "secondary", "tertiary", "tertiary_link"}:
        return "main"
    if highway in {"residential", "service", "unclassified", "living_street"}:
        return "street"
    if highway in {"path", "footway", "pedestrian", "cycleway"}:
        return "path"
    if properties.get("leisure") in {"park", "garden", "pitch"} or properties.get("landuse") in {"grass", "recreation_ground", "meadow", "forest"}:
        return "green"
    return None

def read_map(path):
    root = ET.parse(path).getroot()
    if root.tag != "osm" or root.find("bounds") is None:
        raise ValueError("Expected a bounded OpenStreetMap XML extract")
    bounds = root.find("bounds").attrib
    nodes = {n.get("id"): [round(float(n.get("lon")), 6), round(float(n.get("lat")), 6)] for n in root.findall("node")}
    layers = {name: [] for name in ("green", "water", "path", "street", "main", "building")}
    labels = []
    for way in root.findall("way"):
        points = [nodes[node.get("ref")] for node in way.findall("nd")]
        layer = kind(tags(way))
        if layer and len(points) > 1:
            if layer in {"green", "water", "building"} and points[0] != points[-1]:
                continue
            layers[layer].append(points)
        name = LANDMARKS.get(way.get("id"))
        if name:
            ring = points[:-1] if points[0] == points[-1] else points
            center = [round(sum(point[i] for point in ring)/len(ring), 6) for i in range(2)]
            labels.append([name, *center])
    return {
        "source": SOURCE,
        "retrieved": "2026-12-11",
        "bounds": [float(bounds[key]) for key in ("minlon", "minlat", "maxlon", "maxlat")],
        "layers": layers,
        "labels": labels,
    }

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("osm_export", type=Path)
    args = parser.parse_args()
    result = read_map(args.osm_export)
    payload = json.dumps(result, ensure_ascii=False, separators=(",", ":"))
    output = ROOT / "app/data/gift-streets.js"
    output.write_text("globalThis.GIFT_STREETS = " + payload + ";\n", encoding="utf-8")
    print(sum(map(len,result["layers"].values())), "OSM features written to", output.name)

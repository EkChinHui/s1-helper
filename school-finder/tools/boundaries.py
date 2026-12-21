"""Simplify URA Master Plan 2019 Subzone Boundary (No Sea) into planning areas.
Download d_8594ae9ff96d0c708bc2af633048edfb from data.gov.sg, install shapely
and run python tools/boundaries.py /path/to/data.geojson from school-finder.
"""
from pathlib import Path
import json
import sys
from collections import defaultdict
from shapely import set_precision, force_2d, union_all
from shapely.geometry import shape

areas = defaultdict(list)
for f in json.loads(Path(sys.argv[1]).read_text())["features"]:
    areas[f["properties"]["PLN_AREA_N"]].append(force_2d(shape(f["geometry"])))
result = []
for name, parts in sorted(areas.items()):
    geometry = set_precision(union_all(parts).simplify(.00038), .0001)
    polygons = getattr(geometry, "geoms", [geometry])
    polygons = [[[y, x] for x,y in p.exterior.coords] for p in polygons if p.area > .000002]
    center = geometry.representative_point()
    if polygons:
        result.append([name.title(), [round(center.y,4),round(center.x,4)], polygons])
Path("src/areas.json").write_text(json.dumps(result, separators=(",",":")))

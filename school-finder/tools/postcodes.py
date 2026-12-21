"""Build the optional local lookup. Requires openpyxl and New_output.xlsx from
https://github.com/Zarilex09/Singapore_Addresses/tree/197a96e6e98be21456101cd3573f9f0eaa7a78c0
Run from school-finder with python tools/postcodes.py /path/to/New_output.xlsx
"""
import struct
import sys
from pathlib import Path
from openpyxl import load_workbook

sheet = load_workbook(sys.argv[1], read_only=True, data_only=True).active
points = {}
for row in sheet.iter_rows(min_row=2, values_only=True):
    postal, lat, lon = str(row[5]), row[8], row[9]
    if postal.isdigit() and len(postal) == 6 and lat and lon and 1.1 < lat < 1.5 and 103.5 < lon < 104.1:
        points.setdefault(int(postal), (round((lat-1)*10000),round((lon-103)*10000)))
print(len(points), points.get(569206))
with Path("public/postcodes.bin").open("wb") as f:
    for key, (y, x) in sorted(points.items()):
        f.write(struct.pack("<IHH", key, y, x))

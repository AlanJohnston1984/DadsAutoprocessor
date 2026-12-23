#!/usr/bin/env python3
"""Create a PixInsight installation ZIP and SHA-1 update index."""
from pathlib import Path
from datetime import date
import argparse
import hashlib
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
SRC = Path("src/scripts/DadsAutoprocessor/DadsAutoprocessor.js")
DEST = ROOT / "updates"

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("version", help="Release version, e.g. 1.0.0")
    parser.add_argument("--date", default=date.today().isoformat(),
                        help="Release date as YYYY-MM-DD")
    args = parser.parse_args()
    if not re.fullmatch(r"\d+\.\d+\.\d+", args.version):
        parser.error("version must have form X.Y.Z")
    release_date = date.fromisoformat(args.date)
    source = (ROOT / SRC).read_bytes()
    # Prevent revising an existing release under the same name.
    DEST.mkdir(exist_ok=True)
    filename = f"DadsAutoprocessor-v{args.version}.zip"
    package = DEST / filename
    info = ZipInfo(SRC.as_posix(), (release_date.year, release_date.month, release_date.day, 0, 0, 0))
    info.compress_type = ZIP_DEFLATED
    info.external_attr = 0o100644 << 16
    import io
    buf = io.BytesIO()
    with ZipFile(buf, "w") as z:
        z.writestr(info, source)
    data = buf.getvalue()
    if package.exists() and package.read_bytes() != data:
        parser.error(f"{filename} already exists with different contents; increment the version")
    package.write_bytes(data)
    digest = hashlib.sha1(data).hexdigest()
    xri = ET.Element("xri", version="1.0")
    ET.SubElement(ET.SubElement(xri, "description"), "p").text = "Dad's Autoprocessor - automated RGB astrophotography processing."
    # This release targets the PixInsight 1.9.6 series. Build 1723+ is required by the solver library.
    platform = ET.SubElement(xri, "platform", os="all", arch="noarch", version="1.9.6:1.9.6")
    item = ET.SubElement(platform, "package", fileName=filename, sha1=digest,
                         type="script", releaseDate=release_date.strftime("%Y%m%d"))
    ET.SubElement(item, "title").text = f"Dad's Autoprocessor v{args.version}"
    ET.SubElement(ET.SubElement(item, "description"), "p").text = "Requires PixInsight 1.9.6 build 1723 or later, BlurXTerminator, NoiseXTerminator and StarNet2. Includes optional RGB balancing, early stop points and copyable processing summary."
    ET.indent(xri, space="  ")
    ET.ElementTree(xri).write(DEST / "updates.xri", encoding="UTF-8", xml_declaration=True)
    print(f"Created {package.name}\nSHA-1: {digest}")

if __name__ == "__main__":
    main()

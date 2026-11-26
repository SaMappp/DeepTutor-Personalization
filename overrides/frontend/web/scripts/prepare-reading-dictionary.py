# SPDX-License-Identifier: Apache-2.0
"""Build same-origin English-Chinese lookup assets from a local ECDICT snapshot."""

import argparse
import csv
import hashlib
import json
from pathlib import Path
import re
import shutil
import string
import unicodedata


SOURCE_COMMIT = "39cfb9672c0906b63569e0453c2e6abfb9ab182a"
CSV_SHA256 = "d1ecbdf9ee2b920afb6f430ca6b6bb9f559588cf0dff86e04bd255f9390843cc"
LICENSE_SHA256 = "f8552dd246f61a4e064569eae6194a01c6b3d63b03bf27c6ca863593c549ed0f"
WORD = re.compile(r"[a-z][a-z0-9' -]{0,62}")
HAN = re.compile(r"[\u3400-\u9fff]")
PART_OF_SPEECH = re.compile(r"^(?:[a-z]{1,5}\.\s*)+")


def meaning(translation):
    senses = []
    for entry in re.split(r"\\n|\r?\n", translation):
        entry = PART_OF_SPEECH.sub("", entry.strip())
        if entry.startswith(("[网络]", "[网络释义]")):
            continue
        for sense in re.split(r"[；;]", entry):
            sense = sense.strip(" ，,。")
            if 0 < len(sense) <= 52 and HAN.search(sense) and sense not in senses:
                senses.append(sense)
            if len(senses) == 2:
                return "；".join(senses)
    return "；".join(senses)


def build(source, license_path, output):
    with source.open("rb") as handle:
        if hashlib.file_digest(handle, "sha256").hexdigest() != CSV_SHA256:
            raise ValueError(f"Expected ECDICT ecdict.csv from {SOURCE_COMMIT}.")
    if hashlib.sha256(license_path.read_bytes()).hexdigest() != LICENSE_SHA256:
        raise ValueError(f"Expected the ECDICT MIT license from {SOURCE_COMMIT}.")

    shards = {letter: {} for letter in string.ascii_lowercase}
    with source.open(encoding="utf-8-sig", newline="") as handle:
        for row in csv.DictReader(handle):
            word = unicodedata.normalize("NFKC", row["word"]).lower().strip()
            if not WORD.fullmatch(word):
                continue
            ranks = [int(row[key]) for key in ("bnc", "frq") if row[key].isdigit() and int(row[key])]
            if not (row["tag"] or row["oxford"] == "1" or any(rank <= 60_000 for rank in ranks)):
                continue
            translation = meaning(row["translation"])
            if translation:
                shards[word[0]].setdefault(word, translation)

    output.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(license_path, output / "LICENSE")
    (output / "SOURCE.txt").write_text(
        f"ECDICT, skywind3000 | https://github.com/skywind3000/ECDICT/tree/{SOURCE_COMMIT}\n"
        "Derived contents: English headwords and up to two short Chinese senses.\n",
        encoding="utf-8",
    )
    for letter, words in shards.items():
        (output / f"{letter}.json").write_text(
            json.dumps(words, sort_keys=True, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )
    print(f"Prepared {sum(map(len, shards.values())):,} entries in {output}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path)
    parser.add_argument("license", type=Path)
    parser.add_argument(
        "--output", type=Path, default=Path(__file__).resolve().parents[1] / "public/reading-dictionary",
    )
    args = parser.parse_args()
    build(args.csv, args.license, args.output)

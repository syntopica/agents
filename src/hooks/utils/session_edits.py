"""Tell whether a session edited source files since the last silent decision.

Usage: session_edits.py <transcript> <offset file> <project directory>

Prints the offsets to remember and exits 0 when a source file was edited, or 10
when nothing was, or only documents and backlog files. Edits made by a shell
command (`sed -i`, a heredoc) are not seen: the transcript does not name them.
"""

import json
import os
import re
import sys
from pathlib import Path

NOTHING_EDITED = 10
EDIT_TOOLS = {"Edit", "Write", "MultiEdit", "apply_patch"}
EDIT_LINE = re.compile(
    rb'"(?:name|tool_name)"\s*:\s*"(?:Edit|Write|MultiEdit|apply_patch)"'
)
PATCHED_FILE = re.compile(
    r"^\*\*\* (?:(?:Add|Update|Delete) File|Move to): (.+?)\s*$", re.MULTILINE
)


def edit_calls(node):
    """Yield the edit calls inside a transcript entry.

    A transcript also lists the tools a session was offered. Those entries carry
    a description and are not calls.
    """
    if isinstance(node, list):
        for item in node:
            yield from edit_calls(item)
    elif isinstance(node, dict):
        name = node.get("name") or node.get("tool_name")
        if isinstance(name, str) and name in EDIT_TOOLS:
            if "description" not in node:
                yield node
            return
        for value in node.values():
            yield from edit_calls(value)


def edited_paths(call):
    """Return the paths an edit call names, or an empty list when unknown."""
    given = call.get("input") or call.get("tool_input") or call.get("arguments")
    if isinstance(given, dict):
        path = given.get("file_path")
        if isinstance(path, str):
            return [path]
        given = "\n".join(v for v in given.values() if isinstance(v, str))
    return PATCHED_FILE.findall(given) if isinstance(given, str) else []


def is_document(path, project):
    if path.endswith(".md"):
        return True
    backlog = os.path.join(project, "todo", "")
    return os.path.normpath(os.path.join(project, path)).startswith(backlog)


def line_edits_source(line, project):
    """Judge one transcript line. An edit that names no path counts as source."""
    for call in edit_calls(json.loads(line)):
        paths = edited_paths(call)
        if not paths or not all(is_document(path, project) for path in paths):
            return True
    return False


def scan(transcript, offset, project):
    """Return (source edited, offset after the last complete line)."""
    edited = False
    with open(transcript, "rb") as fh:
        if offset > os.fstat(fh.fileno()).st_size:
            offset = 0  # replaced or truncated
        fh.seek(offset)
        for line in fh:
            if not edited and EDIT_LINE.search(line):
                try:
                    edited = line_edits_source(line, project)
                except ValueError:
                    if not line.endswith(b"\n"):
                        break  # still being written: read it next time
                    edited = True
            offset += len(line)
    return edited, offset


def read_offsets(offset_file, transcript):
    try:
        saved = json.loads(Path(offset_file).read_text())
    except (OSError, ValueError):
        return {}
    if isinstance(saved, int):  # written before subagents were read
        return {transcript: saved}
    if not isinstance(saved, dict):
        return {}
    return {k: v for k, v in saved.items() if isinstance(v, int) and v >= 0}


def main():
    transcript, offset_file, project = sys.argv[1:4]
    # A subagent writes its calls to its own file beside the main transcript.
    subagents = Path(transcript.removesuffix(".jsonl"), "subagents")
    files = [transcript, *map(str, sorted(subagents.rglob("agent-*.jsonl")))]
    offsets = read_offsets(offset_file, transcript)
    results = {
        file: scan(file, offsets.get(file, 0), os.path.normpath(project))
        for file in files
    }
    print(json.dumps({file: offset for file, (_, offset) in results.items()}))
    if not any(edited for edited, _ in results.values()):
        sys.exit(NOTHING_EDITED)


main()

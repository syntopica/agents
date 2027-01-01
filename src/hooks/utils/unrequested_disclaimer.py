"""Report a disclaimer that a tool call has just written and nobody asked for."""

import json
import re
import sys

ADVICE_EN = r"(?:legal|tax|financial|professional|medical)"
ADVICE_ES = r"(?:jur[ií]dic|legal|fiscal|financier|profesional|m[ée]dic)\w*"
DISCLAIMER = re.compile(
    rf"(?:\b(?:not|isn['’]t|nor|never)\s+(?:be\s+|constitute\s+|a\s+substitute\s+for\s+)?{ADVICE_EN}(?:\s+or\s+{ADVICE_EN})?\s+advice\b"
    rf"|\b(?:does\s+not|doesn['’]t)\s+(?:constitute|replace)\s+(?:\w+\s+)?{ADVICE_EN}\s+advice\b"
    rf"|\bno\s+(?:es|constituye|sustituye\s+(?:al?|el|la)?)\s*(?:un\s+|una\s+)?(?:asesoramiento|asesor[ií]a|consejo)\s+{ADVICE_ES}"
    rf"|\bni\s+sustituye\s+al?\s+(?:tu\s+|su\s+|la\s+)?(?:gestor|asesor|abogad)\w*"
    rf"|\bno\s+sustituye\s+al?\s+(?:tu\s+|su\s+|la\s+|un\s+|una\s+)?(?:gestor|asesor|abogad)\w*"
    rf"|\bconsult\s+(?:a|an|your)\s+(?:qualified\s+)?(?:lawyer|attorney|tax\s+advis[eo]r|professional)\b)",
    re.IGNORECASE,
)
# A Bash call is read only when it writes text somewhere.
WRITES = re.compile(r"<<-?\s*['\"]?\w|(?<![0-9&])>>?\s*[\w./~$\"']|\btadu\s+(?:add|set|close)\b|\bgit\s+commit\b")
# Talking about the disclaimers (a rule, a test, a search) is not writing one.
QUOTED = tuple("\"'`“«/|")


def find_new_disclaimer(new, old=""):
    """Return the first disclaimer in `new` that `old` does not carry."""
    had = {match.group(0).lower() for match in DISCLAIMER.finditer(re.sub(r"\s+", " ", old))}
    text = re.sub(r"\s+", " ", new)
    for match in DISCLAIMER.finditer(text):
        quoted = text[: match.start()].endswith(QUOTED)
        if match.group(0).lower() not in had and not quoted:
            return match.group(0)
    return None


def written_texts(tool, tool_input):
    """Yield (new, old) for each text the call wrote."""
    if tool == "Write":
        yield tool_input.get("content") or "", ""
    elif tool == "Edit":
        yield tool_input.get("new_string") or "", tool_input.get("old_string") or ""
    elif tool == "MultiEdit":
        for edit in tool_input.get("edits") or []:
            yield edit.get("new_string") or "", edit.get("old_string") or ""
    elif tool == "Bash" and WRITES.search(tool_input.get("command") or ""):
        yield tool_input["command"], ""


def main():
    payload = json.load(sys.stdin)
    found = next(
        (
            hit
            for new, old in written_texts(payload.get("tool_name"), payload.get("tool_input") or {})
            if (hit := find_new_disclaimer(new, old))
        ),
        None,
    )
    if found is None:
        return
    context = (
        f'This call wrote a disclaimer: "{found}". Unless the user asked for it or it quotes an '
        "existing document, take it out now and do not replace it with a softer one."
    )
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PostToolUse", "additionalContext": context}}))


main()

"""Deny a pkill or pgrep call with an option after its pattern.

Reads one PreToolUse payload on stdin and prints the denial, or nothing. The
reason for the rule is in ../pkill-option-order-guard.sh.
"""

import json
import re
import sys

SHELLS = {"bash", "sh", "zsh", "dash", "ksh"}
KEYWORDS = {"then", "do", "else", "elif", "if", "while", "until", "!", "{", "coproc"}
REDIRECTION = re.compile(r"\d*(&>|[<>])")
ASSIGNMENT = re.compile(r"[A-Za-z_]\w*(\[[^]]*\])?\+?=")
# Wrapper -> (options whose value is the next word, words before the command).
WRAPPERS = {
    "caffeinate": ({"-t", "-w"}, 0),
    "command": (set(), 0),
    "doas": ({"-u", "-C"}, 0),
    "env": ({"-u", "-C", "-P", "--unset", "--chdir"}, 0),
    "exec": ({"-a"}, 0),
    "gtimeout": ({"-k", "-s", "--kill-after", "--signal"}, 1),
    "nice": ({"-n", "--adjustment"}, 0),
    "nohup": (set(), 0),
    "setsid": (set(), 0),
    "stdbuf": ({"-i", "-o", "-e", "--input", "--output", "--error"}, 0),
    "sudo": (
        {"-u", "-g", "-h", "-p", "-C", "-T", "-D", "-R", "-U", "-r", "-t"}
        | {"--user", "--group", "--host", "--prompt", "--chdir", "--chroot"},
        0,
    ),
    "time": ({"-f", "-o"}, 0),
    "timeout": ({"-k", "-s", "--kill-after", "--signal"}, 1),
    "xargs": (
        {"-I", "-n", "-P", "-L", "-s", "-E", "-J", "-R", "-S", "-d", "-a"},
        0,
    ),
}
TAKES_A_VALUE = set("FGPUdgtu")


def parse(text):
    """Split shell text into its simple commands, substitutions included.

    Each command is {"words", "bodies"}: its words without quotes, and the text
    of the heredocs that reach it, directly or through a pipe. Comments are
    dropped.
    """
    commands = []
    pending = []

    def read_heredocs(pos):
        for command, delimiter, quoted, strip_tabs in pending:
            lines = []
            cursor = pos
            while cursor < len(text):
                end = text.find("\n", cursor)
                end = len(text) if end < 0 else end
                line = text[cursor:end]
                cursor = end + 1
                if (line.lstrip("\t") if strip_tabs else line) == delimiter:
                    body = "\n".join(lines)
                    command["bodies"].append(body)
                    if not quoted:
                        # The shell expands this body as double-quoted text.
                        expanded = parse('"' + body.replace('"', '\\"') + '"')
                        commands.extend(expanded[:-1])
                    pos = cursor
                    break
                lines.append(line)
            # Without a closing line it was no heredoc (`$((1 << 2))`), and
            # skipping the rest would hide the commands that follow.
        pending.clear()
        return pos

    def read_heredoc_start(pos, command):
        match = re.compile(
            r"<<(-?)[ \t]*(?:'([^'\n]*)'|\"([^\"\n]*)\"|([^\s;&|()<>`]+))"
        ).match(text, pos)
        if not match:
            return pos + 2
        word = next(g for g in match.groups()[1:] if g is not None)
        quoted = match[4] is None or "\\" in word
        pending.append((command, word.replace("\\", ""), quoted, match[1] == "-"))
        return match.end()

    def read_double_quoted(pos):
        value = ""
        while pos < len(text) and text[pos] != '"':
            if text[pos] == "\\" and pos + 1 < len(text):
                following = text[pos + 1]
                if following != "\n":
                    value += following if following in '"\\$`' else "\\" + following
                pos += 2
            elif text.startswith("$(", pos):
                pos = read_commands(pos + 2, ")")
                value += "$()"
            elif text[pos] == "`":
                pos = read_commands(pos + 1, "`")
                value += "$()"
            else:
                value += text[pos]
                pos += 1
        return value, pos + 1

    def read_ansi_quoted(pos):
        value = ""
        while pos < len(text) and text[pos] != "'":
            if text[pos] == "\\" and pos + 1 < len(text):
                pos += 1
                value += {"n": "\n", "t": "\t"}.get(text[pos], text[pos])
            else:
                value += text[pos]
            pos += 1
        return value, pos + 1

    def read_commands(pos, closer=None):
        """Read up to `closer` and return the position after it."""
        command = {"words": [], "bodies": []}
        word = None

        def end_word():
            nonlocal word
            if word is not None:
                command["words"].append(word)
            word = None

        def end_command(piped=False):
            nonlocal command
            end_word()
            if command["words"]:
                commands.append(command)
            command = {"words": [], "bodies": command["bodies"] if piped else []}

        while pos < len(text):
            char = text[pos]
            if char == closer:
                end_command()
                return pos + 1
            if text.startswith("\\\n", pos):
                pos += 2
            elif char == "\\":
                word = (word or "") + text[pos + 1 : pos + 2]
                pos += 2
            elif char == "'":
                end = text.find("'", pos + 1)
                end = len(text) if end < 0 else end
                word = (word or "") + text[pos + 1 : end]
                pos = end + 1
            elif char == '"':
                value, pos = read_double_quoted(pos + 1)
                word = (word or "") + value
            elif text.startswith("$'", pos):
                value, pos = read_ansi_quoted(pos + 2)
                word = (word or "") + value
            elif text[pos : pos + 2] in {"$(", "<(", ">("}:
                pos = read_commands(pos + 2, ")")
                word = (word or "") + "$()"
            elif char == "`":
                pos = read_commands(pos + 1, "`")
                word = (word or "") + "$()"
            elif char == "(":
                end_command()
                pos = read_commands(pos + 1, ")")
            elif char == "#" and word is None:
                end = text.find("\n", pos)
                pos = len(text) if end < 0 else end
            elif char == "\n":
                end_command()
                pos = read_heredocs(pos + 1)
            elif text.startswith("<<<", pos):
                end_word()
                pos += 3
            elif text.startswith("<<", pos):
                end_word()
                pos = read_heredoc_start(pos, command)
            elif text[pos : pos + 2] in {">&", "<&", "&>"}:
                word = (word or "") + text[pos : pos + 2]
                pos += 2
            elif text.startswith("||", pos):
                end_command()
                pos += 2
            elif char == "|":
                end_command(piped=True)
                pos += 1
            elif char in ";&)":
                end_command()
                pos += 1
            elif char in " \t\r":
                end_word()
                pos += 1
            else:
                word = (word or "") + char
                pos += 1
        end_command()
        return pos

    read_commands(0)
    return commands


def skip_options(words, with_value):
    """Drop the leading options of a wrapper, with their values."""
    i = 0
    while i < len(words) and words[i].startswith("-") and len(words[i]) > 1:
        option = words[i]
        i += 1
        if option == "--":
            break
        if option.startswith("--"):
            i += option in with_value
            continue
        # In `-nu root` the last letter takes the next word; in `-uroot` the
        # first one already has its value.
        letters = ["-" + letter for letter in option[1:]]
        first = next((n for n, x in enumerate(letters) if x in with_value), None)
        i += first == len(letters) - 1
    return words[i:]


def unwrap(words):
    """Return the words of the command that runs behind keywords and wrappers."""
    while words:
        name = words[0].rsplit("/", 1)[-1]
        if words[0] in KEYWORDS or ASSIGNMENT.match(words[0]):
            words = words[1:]
        elif words[0] == "function":
            words = words[2:]
        elif REDIRECTION.match(words[0]):
            words = words[2 if words[0][-1] in "<>&" else 1 :]
        elif name in WRAPPERS:
            with_value, positionals = WRAPPERS[name]
            words = skip_options(words[1:], with_value)[positionals:]
        else:
            return [name, *words[1:]]
    return []


def scripts_of(words, bodies):
    """Return the shell text a command receives to run."""
    name, args = words[0], words[1:]
    if name == "eval":
        return [" ".join(args)]
    if name not in SHELLS:
        return []
    from_argument = False
    while args and args[0][:1] in {"-", "+"} and len(args[0]) > 1:
        option, args = args[0], args[1:]
        if option == "--":
            break
        if option.startswith("--"):
            args = args[option in {"--rcfile", "--init-file"} :]
            continue
        from_argument = from_argument or "c" in option
        args = args[option[-1] in "oO" :]
    return args[:1] if from_argument else bodies


def misplaced(args):
    """Return the first option after the pattern, or None."""
    i = 0
    while i < len(args) and args[i].startswith("-") and len(args[i]) > 1:
        option = args[i]
        if option == "--":
            return None
        # `-P 1` and `-fP 1` take the next word; `-P1` carries its value and an
        # all-capitals word such as `-HUP` is a signal.
        takes_next = (
            option[-1] in TAKES_A_VALUE
            and not any(c in TAKES_A_VALUE for c in option[1:-1])
            and not option[1:].isupper()
        )
        i += 2 if takes_next or option in {"-F", "-G", "-P", "-U"} else 1
    return next((a for a in args[i + 1 :] if a.startswith("-") and len(a) > 1), None)


def find_misplaced_option(text):
    """Return the first misplaced option of any pkill or pgrep in the text."""
    for command in parse(text):
        words = unwrap(command["words"])
        if not words and "sudo" in command["words"]:
            words = ["sh"]  # `sudo -s` starts a shell
        if not words:
            continue
        if words[0] in {"pkill", "pgrep"}:
            option = misplaced(words[1:])
            if option is not None:
                return option
        for script in scripts_of(words, command["bodies"]):
            option = find_misplaced_option(script)
            if option is not None:
                return option
    return None


def main():
    payload = json.load(sys.stdin)
    if payload.get("tool_name") != "Bash":
        return
    command = (payload.get("tool_input") or {}).get("command") or ""
    if "pkill" not in command and "pgrep" not in command:
        return
    option = find_misplaced_option(command)
    if option is None:
        return
    reason = (
        f"`{option}` comes after the pattern. On macOS pkill and pgrep read it as one "
        "more pattern, so this would match every process with that text in its "
        "arguments, databases and other sessions included. Put every option before "
        "the pattern (`pkill -P <ppid> -f <pattern>`), or better, resolve the exact "
        "pid, check it is not empty, and `kill` that pid."
    )
    print(
        json.dumps(
            {
                "hookSpecificOutput": {
                    "hookEventName": "PreToolUse",
                    "permissionDecision": "deny",
                    "permissionDecisionReason": reason,
                }
            }
        )
    )


main()

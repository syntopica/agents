# Reviewing operational screens

Start with populated demo data. If a date window makes the demo sparse, keep
that state and add a separate, clearly identified synthetic example. Never
populate a shared account for a visual review. Use a local fixture for each
state. Keep real customer data out of screenshots sent to another service.

## Follow each value

Track a field from input to list, summary, detail, picker, dialog and output
where applicable. Include the longest legal value, a 200-character unbroken
name, a multiline description of several thousand characters, accented and
pasted text, emoji, empty and missing values. Try zero, negative, decimal comma
and 9,999,999,999.00 amounts in the display locale. Exercise hundreds of rows
and a hundred lines in a document. Keep out-of-range values in the fixture.

Use the local Codeality UI stress pass where available. Confirm what it actually
changed. Automatic row substitution misses standalone details, inputs and
repeated copies of a value. Exercise those separately. A static capture cannot
demonstrate expansion or keyboard access.

Inspect the rendered phone, intermediate widths, 1280 by 800 and 1366 by 768.
Open the longest record. Read every digit and currency symbol, expand the full
name and notes by touch and keyboard, and check that identity, primary actions
and return navigation remain reachable. Check the first and last rows with
sticky actions visible. Report viewport, scenario, failed interaction and
evidence. Distinguish application behavior from a simulated prototype.

## Follow each setting

For each setting name its owner, lifetime, entry point and affected records.
Keep long-lived company or account defaults in configuration, frequent view
controls by the task, and exceptions on the specific record or document. Show
the current source, the scope of any change and the way back. Include a
discoverable route to advanced settings without repeating every control.

Example in a local fixture: set a company term of 60 days, override one client
to 15 and make one draft payable immediately. Check a second draft, another
client and an existing document. Remove the override and verify inheritance.
Change the personal view and confirm no document or other user's view changed.
Repeat after reopening. If a prototype resets on reload, say so explicitly.

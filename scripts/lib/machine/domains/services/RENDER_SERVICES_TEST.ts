import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { renderLaunchAgent } from '../../renderers/launchd/renderLaunchAgent'
import { renderSystemdService } from '../../renderers/systemd/renderSystemdService'
import { renderSystemdTimer } from '../../renderers/systemd/renderSystemdTimer'
import { createServiceDefinition } from './fixtures/createServiceDefinition'
import { createUnscheduledService } from './fixtures/createUnscheduledService'

void test('the launch agent expands the home directory as a shell token, not a literal path', () => {
  const rendered = renderLaunchAgent(createServiceDefinition())

  assert.match(rendered, /cd &quot;\$HOME\/p\/agents&quot;/)
  assert.equal(rendered.includes('/Users/'), false)
})

void test('shell operators are xml escaped so the plist stays parseable', () => {
  const rendered = renderLaunchAgent(createServiceDefinition())

  assert.match(rendered, /&amp;&amp;/)
  assert.equal(rendered.includes(' && '), false)
})

void test('the weekly schedule renders as a calendar interval', () => {
  const rendered = renderLaunchAgent(createServiceDefinition())

  assert.match(rendered, /<key>Weekday<\/key>\n {4}<integer>0<\/integer>/)
  assert.match(rendered, /<key>Hour<\/key>\n {4}<integer>6<\/integer>/)
})

void test('a service without a schedule renders no calendar interval', () => {
  const rendered = renderLaunchAgent(
    createUnscheduledService({ runAtLoad: true }),
  )

  assert.equal(rendered.includes('StartCalendarInterval'), false)
  assert.match(rendered, /<key>RunAtLoad<\/key>\n {2}<true\/>/)
})

void test('the same description renders a systemd unit with the systemd home specifier', () => {
  const rendered = renderSystemdService(createServiceDefinition())

  assert.match(rendered, /WorkingDirectory=%h\/p\/agents/)
  assert.equal(rendered.includes('$HOME'), false)
  assert.equal(rendered.includes('/Users/'), false)
})

void test('the same schedule renders as an OnCalendar timer', () => {
  assert.match(
    String(renderSystemdTimer(createServiceDefinition())),
    /OnCalendar=Sun \*-\*-\* 06:30:00/,
  )
})

void test('a daily schedule renders without a weekday', () => {
  const timer = renderSystemdTimer(
    createServiceDefinition({ schedule: { hour: 6, minute: 30 } }),
  )

  assert.match(String(timer), /OnCalendar=\*-\*-\* 06:30:00/)
})

void test('a service without a schedule renders no timer at all', () => {
  assert.equal(renderSystemdTimer(createUnscheduledService()), undefined)
})

void test('an interval schedule renders as StartInterval, not a calendar slot', () => {
  const rendered = renderLaunchAgent(
    createServiceDefinition({ schedule: { intervalSeconds: 21_600 } }),
  )

  assert.match(
    rendered,
    /<key>StartInterval<\/key>\n {2}<integer>21600<\/integer>/,
  )
  assert.equal(rendered.includes('StartCalendarInterval'), false)
})

void test('an interval timer also fires once after boot, so a machine that was off catches up', () => {
  const timer = String(
    renderSystemdTimer(
      createServiceDefinition({ schedule: { intervalSeconds: 21_600 } }),
    ),
  )

  assert.match(timer, /OnBootSec=21600s/)
  assert.match(timer, /OnUnitActiveSec=21600s/)
  assert.equal(timer.includes('OnCalendar'), false)
})

void test('a service kept alive is not a oneshot, which systemd refuses to restart', () => {
  const kept = renderSystemdService(
    createUnscheduledService({ keepAlive: true }),
  )
  assert.match(kept, /^Type=simple$/mu)
  assert.match(kept, /^Restart=always$/mu)

  assert.match(
    renderSystemdService(createServiceDefinition()),
    /^Type=oneshot$/mu,
  )
})

void test('systemd hands the command to the shell unchanged', () => {
  const rendered = renderSystemdService(
    createUnscheduledService({
      workingDirectory: '100%/p',
      command: String.raw`echo "$(date +%F)" 'a\tb' "${'$'}{f}"`,
      logPath: 'log-%.txt',
    }),
  )

  assert.match(rendered, /^WorkingDirectory=%h\/100%%\/p$/mu)
  assert.ok(
    rendered.includes(
      String.raw`ExecStart=/bin/sh -lc 'cd "%h/100%%/p" && echo "$$(date +%%F)" \'a\\tb\' "$${'$'}{f}" >> "%h/log-%%.txt" 2>&1'`,
    ),
    rendered,
  )
})

void test('systemd accepts the units this renderer writes', async (context) => {
  if (spawnSync('systemd-analyze', ['--version']).status !== 0) {
    context.skip('no systemd on this machine')
    return
  }

  const directory = await mkdtemp(join(tmpdir(), 'systemd-units-'))
  const file = join(directory, 'probe.service')
  await writeFile(
    file,
    renderSystemdService(
      createUnscheduledService({
        keepAlive: true,
        runAtLoad: true,
        command: `echo "$(date +%F)" 'x'`,
      }),
    ),
  )

  const { status, stderr } = spawnSync(
    'systemd-analyze',
    ['verify', '--user', '--recursive-errors=no', file],
    {
      encoding: 'utf8',
      env: { ...process.env, HOME: directory, XDG_RUNTIME_DIR: directory },
    },
  )
  assert.equal(status, 0, stderr)
  assert.equal(stderr, '')
})

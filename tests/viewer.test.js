import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

test('standalone Geode can plant quartz, bloom and reset offline', async t => {
    const dir = await mkdtemp(join(tmpdir(), 'atelier-'))
    t.after(() => rm(dir, { recursive: true, force: true }))
    const browser = await chromium.launch({
        executablePath: process.env.CHROME_PATH,
        args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    })
    t.after(() => browser.close())
    const source = await browser.newPage()
    await source.route('**/*', route => {
        const { pathname } = new URL(route.request().url())
        if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html>' })
        if (!/^\/proc\/(scenes\/)?[\w-]+\.js$/.test(pathname)) return route.abort()
        return route.fulfill({ path: fileURLToPath(new URL('..' + pathname, import.meta.url)) })
    })
    await source.goto('http://localhost/')
    const html = await source.evaluate(async () => {
        const { worlds, defaults } = await import('/proc/worlds.js')
        const { exportViewer } = await import('/proc/export.js')
        const scene = worlds.find(w => w.id === 'geode')
        const state = { ...defaults(scene), speed: 0, touches: [[2, 0, -6, 0]] }
        return (await exportViewer(scene, state, 3)).text()
    })
    await source.close()
    const file = join(dir, 'world.html')
    await writeFile(file, html)
    const page = await browser.newPage({ offline: true, hasTouch: true, viewport: { width: 192, height: 108 } })
    // Draw on demand at a fixed time. Water and dust must not account for any differences.
    await page.addInitScript(() => {
        window.requestAnimationFrame = fn => { window.nextFrame = fn }
    })
    await page.goto(pathToFileURL(file).href)
    const frame = button => page.evaluate(id => {
        if (id) document.getElementById(id).click()
        window.nextFrame(0)
        const status = document.getElementById('status')
        if (!status.hidden) throw Error(status.textContent)
        return document.getElementById('view').toDataURL()
    }, button)
    const home = await frame()
    await page.touchscreen.tap(96, 103)
    const planted = await frame()
    assert.equal(await page.textContent('#pause'), 'Pause')
    assert.ok(planted !== home, 'Tap should add a crystal to the foreground')
    assert.ok(await frame('demo') !== planted, 'Bloom should change the image')
    assert.equal(await page.textContent('#demo'), 'Stop')
    await page.evaluate(() => {
        const slider = document.getElementById('quick')
        slider.value = '0.6'
        slider.dispatchEvent(new Event('input'))
    })
    assert.equal(await page.textContent('#demo'), 'Bloom', 'Scrubbing should stop the sequence')
    assert.ok(await frame('reset') === home, 'Reset should restore the saved view and crystals')
    assert.equal(await page.inputValue('#quick'), '1')
    assert.equal(await page.textContent('#demo'), 'Bloom')
    assert.equal(await page.textContent('#pause'), 'Play')
})

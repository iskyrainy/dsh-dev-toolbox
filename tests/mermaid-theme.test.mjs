import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildMermaidConfig, buildMermaidThemeVariables, cssColor, mixColors, parseCssColor,
} from '../src/lib/mermaid-theme.js'

const DARK_TOKENS = {
  bgBase: 'rgb(21, 21, 23)',
  labelPrimary: 'rgb(249, 250, 251)',
  labelSecondary: 'rgb(207, 211, 214)',
  brandPrimary: 'rgb(249, 250, 251)',
  borderL2: 'rgba(255, 255, 255, 0.06)',
  success: 'rgb(34, 197, 94)',
  warn: 'rgb(245, 158, 11)',
  error: 'rgb(242, 90, 90)',
  idle: 'rgb(84, 85, 87)',
}

const LIGHT_TOKENS = {
  bgBase: 'rgb(255, 255, 255)',
  labelPrimary: 'rgb(15, 17, 21)',
  labelSecondary: 'rgb(97, 102, 107)',
  brandPrimary: 'rgb(15, 17, 21)',
  borderL2: 'rgba(0, 0, 0, 0.06)',
  success: 'rgb(34, 197, 94)',
  warn: 'rgb(245, 158, 11)',
  error: 'rgb(236, 19, 19)',
  idle: 'rgb(212, 212, 212)',
}

function luminance(color) {
  const parsed = parseCssColor(color)
  const channels = [parsed.r, parsed.g, parsed.b].map((value) => {
    const channel = value / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

function contrastRatio(left, right) {
  const a = luminance(left)
  const b = luminance(right)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

test('parseCssColor reads hex, rgb, rgba, and percentage alpha', () => {
  assert.deepEqual(parseCssColor('rgb(15, 17, 21)'), { r: 15, g: 17, b: 21, a: 1 })
  assert.deepEqual(parseCssColor('rgba(0, 0, 0, 0.04)'), { r: 0, g: 0, b: 0, a: 0.04 })
  assert.deepEqual(parseCssColor('#abc'), { r: 170, g: 187, b: 204, a: 1 })
  assert.deepEqual(parseCssColor('rgb(1 2 3 / 50%)'), { r: 1, g: 2, b: 3, a: 0.5 })
  assert.equal(parseCssColor('not-a-color'), null)
})

test('cssColor and mixColors produce Mermaid-safe colors', () => {
  assert.equal(cssColor({ r: 1.4, g: 2.6, b: 3, a: 1 }), 'rgb(1, 3, 3)')
  assert.equal(mixColors('rgb(0, 0, 0)', 'rgb(255, 255, 255)', 0.5), 'rgb(128, 128, 128)')
  assert.equal(mixColors('not-a-color', 'rgb(0, 0, 0)', 0.5), 'not-a-color')
  assert.equal(mixColors('rgba(0, 0, 0, 0.5)', 'rgb(255, 255, 255)', 0.5), 'rgba(128, 128, 128, 0.75)')
})

test('buildMermaidThemeVariables follows the supplied host tokens', () => {
  const variables = buildMermaidThemeVariables({ colorScheme: 'dark', tokens: DARK_TOKENS })
  assert.equal(variables.darkMode, true)
  assert.equal(variables.background, DARK_TOKENS.bgBase)
  assert.equal(variables.primaryTextColor, DARK_TOKENS.labelPrimary)
  assert.equal(variables.lineColor, mixColors(DARK_TOKENS.labelSecondary, DARK_TOKENS.bgBase, 0.8))
  assert.equal(variables.pie1, mixColors(DARK_TOKENS.brandPrimary, DARK_TOKENS.bgBase, 0.34))
  for (const key of ['primaryColor', 'clusterBkg', 'noteBkgColor', 'taskBkgColor', 'classText']) {
    assert.equal(typeof variables[key], 'string', key)
  }
})

test('buildMermaidThemeVariables has fallbacks without tokens', () => {
  const light = buildMermaidThemeVariables({ colorScheme: 'light', tokens: {} })
  const dark = buildMermaidThemeVariables({ colorScheme: 'dark', tokens: {} })
  assert.equal(light.darkMode, false)
  assert.equal(dark.darkMode, true)
  assert.equal(typeof light.background, 'string')
  assert.equal(typeof dark.background, 'string')
})

test('buildMermaidThemeVariables rejects unparseable colors instead of reusing them', () => {
  const variables = buildMermaidThemeVariables({
    colorScheme: 'light',
    tokens: { ...LIGHT_TOKENS, bgBase: 'oklch(1 0 0)', labelPrimary: 'oklch(0 0 0)' },
  })
  assert.equal(parseCssColor(variables.background) !== null, true)
  assert.equal(parseCssColor(variables.primaryColor) !== null, true)
  assert.notEqual(variables.primaryColor, variables.primaryTextColor)
})

test('pie section labels keep readable contrast in both themes', () => {
  for (const [scheme, tokens] of [['light', LIGHT_TOKENS], ['dark', DARK_TOKENS]]) {
    const variables = buildMermaidThemeVariables({ colorScheme: scheme, tokens })
    for (let index = 1; index <= 12; index += 1) {
      const ratio = contrastRatio(variables[`pie${index}`], variables.pieSectionTextColor)
      assert.ok(ratio >= 4.5, `${scheme} pie${index} has contrast ${ratio.toFixed(2)}`)
    }
  }
})

test('buildMermaidConfig disables HTML labels and error rendering', () => {
  const config = buildMermaidConfig({ colorScheme: 'dark', tokens: DARK_TOKENS, fontFamily: 'Test Sans' })
  assert.equal(config.theme, 'base')
  assert.equal(config.darkMode, true)
  assert.equal(config.securityLevel, 'strict')
  assert.equal(config.htmlLabels, false)
  assert.equal(config.suppressErrorRendering, true)
  assert.equal(config.startOnLoad, false)
  assert.equal(config.fontFamily, 'Test Sans')
  assert.match(config.themeCSS, /Test Sans/)
  assert.equal(config.flowchart.htmlLabels, false)
  assert.equal(config.journey.textPlacement, 'old')
})

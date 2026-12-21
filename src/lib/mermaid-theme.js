/**
 * Derive Mermaid's theme variables from the host theme tokens. The diagram is
 * artwork inside a themed page, so its palette follows the current host theme
 * instead of using Mermaid's standalone defaults.
 */

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

/** Parse the rgb()/rgba()/hex values that computed CSS custom properties yield. */
export function parseCssColor(value) {
  const text = String(value ?? '').trim()
  const hex = /^#([0-9a-f]{3,8})$/i.exec(text)
  if (hex) {
    const digits = hex[1]
    if (digits.length === 3 || digits.length === 4) {
      const channels = digits.split('').map((digit) => parseInt(digit + digit, 16))
      return {
        r: channels[0],
        g: channels[1],
        b: channels[2],
        a: channels.length === 4 ? channels[3] / 255 : 1,
      }
    }
    if (digits.length === 6 || digits.length === 8) {
      return {
        r: parseInt(digits.slice(0, 2), 16),
        g: parseInt(digits.slice(2, 4), 16),
        b: parseInt(digits.slice(4, 6), 16),
        a: digits.length === 8 ? parseInt(digits.slice(6, 8), 16) / 255 : 1,
      }
    }
    return null
  }
  const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+)(%?))?\s*\)$/i.exec(text)
  if (!rgb) return null
  const alpha = rgb[4] === undefined ? 1 : Number(rgb[4]) / (rgb[5] === '%' ? 100 : 1)
  return {
    r: clamp(Number(rgb[1]), 0, 255),
    g: clamp(Number(rgb[2]), 0, 255),
    b: clamp(Number(rgb[3]), 0, 255),
    a: clamp(alpha, 0, 1),
  }
}

export function cssColor(color) {
  const value = color.a < 1 ? `rgba(${Math.round(color.r)}, ${Math.round(color.g)}, ${Math.round(color.b)}, ${Number(color.a.toFixed(3))})` : `rgb(${Math.round(color.r)}, ${Math.round(color.g)}, ${Math.round(color.b)})`
  return value
}

/** Mix `amount` of `from` into `to`; returns `from` when parsing is impossible. */
export function mixColors(from, to, amount) {
  const a = parseCssColor(from)
  const b = parseCssColor(to)
  if (!a || !b) return from
  const ratio = clamp(amount, 0, 1)
  return cssColor({
    r: a.r * ratio + b.r * (1 - ratio),
    g: a.g * ratio + b.g * (1 - ratio),
    b: a.b * ratio + b.b * (1 - ratio),
    a: a.a * ratio + b.a * (1 - ratio),
  })
}

function pick(tokens, key, fallback) {
  const value = tokens[key]
  // Unparseable values fall back to a known sRGB color so every downstream
  // mix stays readable; a custom theme with alpha-only shades can otherwise
  // collapse node text and fill to the same color.
  return typeof value === 'string' && parseCssColor(value) ? value.trim() : fallback
}

/** Build Mermaid theme variables from the host tokens. */
export function buildMermaidThemeVariables({ colorScheme = 'light', tokens = {} } = {}) {
  const dark = colorScheme === 'dark'
  const bg = pick(tokens, 'bgBase', dark ? 'rgb(21, 21, 23)' : 'rgb(255, 255, 255)')
  const ink = pick(tokens, 'labelPrimary', dark ? 'rgb(249, 250, 251)' : 'rgb(15, 17, 21)')
  const muted = pick(tokens, 'labelSecondary', dark ? 'rgb(207, 211, 214)' : 'rgb(97, 102, 107)')
  const brand = pick(tokens, 'brandPrimary', ink)
  const success = pick(tokens, 'success', 'rgb(34, 197, 94)')
  const warn = pick(tokens, 'warn', 'rgb(245, 158, 11)')
  const error = pick(tokens, 'error', dark ? 'rgb(242, 90, 90)' : 'rgb(236, 19, 19)')
  const idle = pick(tokens, 'idle', dark ? 'rgb(84, 85, 87)' : 'rgb(212, 212, 212)')
  const border = pick(tokens, 'borderL2', mixColors(ink, bg, 0.2))

  const primaryFill = mixColors(ink, bg, 0.07)
  const secondaryFill = mixColors(ink, bg, 0.13)
  const clusterFill = mixColors(brand, bg, 0.05)
  const line = mixColors(muted, bg, 0.8)
  const noteFill = mixColors(warn, bg, 0.16)
  const criticalFill = mixColors(error, bg, 0.12)
  const activeFill = mixColors(brand, bg, 0.17)
  const doneFill = mixColors(success, bg, 0.12)
  const edgeLabelBg = bg
  const pieSources = [brand, success, warn, error, idle, brand, success, warn, error, muted, idle, brand]
  const pieRatios = dark
    ? [0.34, 0.34, 0.34, 0.34, 0.45, 0.28, 0.28, 0.28, 0.28, 0.38, 0.35, 0.25]
    : [0.42, 0.42, 0.42, 0.42, 0.6, 0.35, 0.35, 0.35, 0.35, 0.48, 0.42, 0.3]
  const pieFills = pieSources.map((color, index) => mixColors(color, bg, pieRatios[index]))

  const variables = {
    darkMode: dark,
    background: bg,
    primaryColor: primaryFill,
    primaryTextColor: ink,
    primaryBorderColor: border,
    secondaryColor: secondaryFill,
    tertiaryColor: bg,
    secondaryTextColor: ink,
    tertiaryTextColor: ink,
    lineColor: line,
    textColor: ink,
    mainBkg: primaryFill,
    secondBkg: secondaryFill,
    nodeBorder: border,
    nodeTextColor: ink,
    clusterBkg: clusterFill,
    clusterBorder: border,
    titleColor: ink,
    edgeLabelBackground: edgeLabelBg,
    labelTextColor: ink,
    labelBoxBkgColor: primaryFill,
    labelBoxBorderColor: border,
    loopTextColor: ink,
    noteBkgColor: noteFill,
    noteBorderColor: mixColors(warn, bg, 0.5),
    noteTextColor: ink,
    actorBkg: primaryFill,
    actorBorder: border,
    actorTextColor: ink,
    actorLineColor: line,
    signalColor: line,
    signalTextColor: ink,
    activationBkgColor: secondaryFill,
    activationBorderColor: border,
    sequenceNumberColor: bg,
    sectionBkgColor: bg,
    altSectionBkgColor: clusterFill,
    sectionBkgColor2: bg,
    taskBkgColor: primaryFill,
    taskBorderColor: border,
    taskTextColor: ink,
    taskTextLightColor: ink,
    taskTextOutsideColor: ink,
    taskTextClickableColor: ink,
    activeTaskBkgColor: activeFill,
    activeTaskBorderColor: brand,
    doneTaskBkgColor: doneFill,
    doneTaskBorderColor: border,
    critBkgColor: criticalFill,
    critBorderColor: error,
    todayLineColor: brand,
    gridColor: line,
    excludeBkgColor: bg,
    classText: ink,
    attributeBackgroundColorOdd: primaryFill,
    attributeBackgroundColorEven: bg,
    pieTitleTextColor: ink,
    pieSectionTextColor: ink,
    pieLegendTextColor: ink,
    pieStrokeColor: bg,
    pieOuterStrokeColor: border,
    gitBranchLabel0: ink,
    gitBranchLabel1: ink,
    gitBranchLabel2: ink,
    gitBranchLabel3: ink,
    commitLabelColor: ink,
    commitLabelBackground: bg,
  }
  pieFills.forEach((value, index) => {
    variables[`pie${index + 1}`] = value
  })
  return variables
}

/** Build the complete Mermaid initialize config for one render. */
export function buildMermaidConfig({ colorScheme = 'light', tokens = {}, fontFamily = 'system-ui, sans-serif' } = {}) {
  const themeVariables = buildMermaidThemeVariables({ colorScheme, tokens })
  return {
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'base',
    darkMode: colorScheme === 'dark',
    htmlLabels: false,
    suppressErrorRendering: true,
    fontFamily,
    themeVariables,
    flowchart: { htmlLabels: false, useMaxWidth: false, curve: 'basis' },
    sequence: { useMaxWidth: false, mirrorActors: false, wrap: true },
    class: { htmlLabels: false, useMaxWidth: false },
    state: { useMaxWidth: false },
    er: { useMaxWidth: false },
    gantt: { useMaxWidth: false, barHeight: 24, barGap: 4 },
    pie: { useMaxWidth: false, useWidth: 560 },
    journey: { useMaxWidth: false, textPlacement: 'old' },
    themeCSS: `.label, .nodeLabel, .edgeLabel, .titleText, .taskText, .sectionTitle, text { font-family: ${fontFamily}; }`,
  }
}

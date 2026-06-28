// server/tests/search.test.js
// Unit tests for the relevance ranking search algorithm.
// Run with: node server/tests/search.test.js
//
// These tests verify the scoring logic independently from the Express routes
// so they can be run without starting the server.

const { tokenize, scoreField, scoreItem, searchProducts, searchArticles } = require('../utils/search')

let passed = 0
let failed = 0

function assert(description, condition) {
  if (condition) {
    console.log(`  PASS  ${description}`)
    passed++
  } else {
    console.error(`  FAIL  ${description}`)
    failed++
  }
}

function assertEqual(description, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected)
  if (ok) {
    console.log(`  PASS  ${description}`)
    passed++
  } else {
    console.error(`  FAIL  ${description}`)
    console.error(`        expected: ${JSON.stringify(expected)}`)
    console.error(`        actual:   ${JSON.stringify(actual)}`)
    failed++
  }
}

// ---------------------------------------------------------------------------
// tokenize
// ---------------------------------------------------------------------------
console.log('\ntokenize()')

assertEqual('splits on whitespace',
  tokenize('cnc trucks'),
  ['cnc', 'trucks'])

assertEqual('lowercases all tokens',
  tokenize('CNC Trucks'),
  ['cnc', 'trucks'])

assertEqual('strips punctuation',
  tokenize('cnc-trucks!'),
  ['cnctracks', 'cnc', 'trucks'].slice(0, 0).concat(['cnc', 'trucks']))

// Re-run without the slice trick
assert('strips punctuation and splits',
  JSON.stringify(tokenize('cnc-trucks!')) === JSON.stringify(['cnc', 'trucks']))

assertEqual('filters empty tokens',
  tokenize('  cnc  '),
  ['cnc'])

assertEqual('caps at MAX_TERMS (8)',
  tokenize('a b c d e f g h i j').length,
  8)

assertEqual('returns empty array for blank query',
  tokenize('   '),
  [])

// ---------------------------------------------------------------------------
// scoreField
// ---------------------------------------------------------------------------
console.log('\nscoreField()')

assert('returns 0 for no match',
  scoreField('aluminum trucks', 'cnc', 40) === 0)

assert('returns base weight for a contained match',
  scoreField('aluminum trucks', 'truck', 40) === 40)

assert('adds prefix bonus when field starts with term',
  scoreField('trucks aluminum', 'truck', 40) === 40 + 15)

assert('returns 0 for null field',
  scoreField(null, 'truck', 40) === 0)

assert('returns 0 for empty field',
  scoreField('', 'truck', 40) === 0)

// ---------------------------------------------------------------------------
// scoreItem
// ---------------------------------------------------------------------------
console.log('\nscoreItem()')

const sampleProduct = {
  name: 'Low Pro Trucks',
  tags: ['trucks', 'aluminum', 'cnc'],
  description: 'CNC-machined aluminum trucks for fingerboarding.'
}

assert('returns 0 when no terms match',
  scoreItem(sampleProduct, ['wheels'], 'wheels') === 0)

assert('returns positive score for name match',
  scoreItem(sampleProduct, ['trucks'], 'trucks') > 0)

assert('name match scores higher than description-only match',
  scoreItem(sampleProduct, ['trucks'], 'trucks') >
  scoreItem({ name: 'Product', tags: [], description: 'has trucks in description' }, ['trucks'], 'trucks'))

assert('AND semantics: both terms must match for nonzero score',
  scoreItem(sampleProduct, ['trucks', 'wheels'], 'trucks wheels') === 0)

assert('AND semantics: all terms matching returns positive score',
  scoreItem(sampleProduct, ['trucks', 'cnc'], 'trucks cnc') > 0)

assert('exact match bonus applied when query equals name',
  scoreItem(sampleProduct, ['low', 'pro', 'trucks'], 'low pro trucks') >
  scoreItem(sampleProduct, ['low', 'pro', 'trucks'], 'low pro trucks other'))

// ---------------------------------------------------------------------------
// searchProducts
// ---------------------------------------------------------------------------
console.log('\nsearchProducts()')

const catalog = [
  { name: 'Low Pro Trucks', tags: ['trucks', 'aluminum', 'cnc'], description: 'CNC-machined trucks.' },
  { name: 'Urethane Wheels', tags: ['wheels', 'urethane'], description: 'Cast urethane wheels.' },
  { name: 'CNC Park Ledge', tags: ['park', 'cnc', 'ledge'], description: 'Machined ledge block.' },
  { name: 'Bearing Set', tags: ['bearings', 'abec'], description: 'ABEC-7 precision bearings.' }
]

const truckResults = searchProducts(catalog, 'trucks')
assert('returns only matching items',
  truckResults.every(r => r._score > 0))

assert('trucks query does not return bearing or wheel results',
  !truckResults.some(r => r.name === 'Bearing Set' || r.name === 'Urethane Wheels'))

const cncResults = searchProducts(catalog, 'cnc')
assert('cnc matches trucks and ledge but not wheels',
  cncResults.length === 2)

assert('name match ranks above tag-only match for same term', (() => {
  const parkLedgeScore = cncResults.find(r => r.name === 'CNC Park Ledge')?._score || 0
  const trucksScore    = cncResults.find(r => r.name === 'Low Pro Trucks')?._score || 0
  // CNC Park Ledge has 'cnc' in the name (prefix match), Low Pro Trucks has it only in tags
  return parkLedgeScore > trucksScore
})())

assert('empty query returns full catalog',
  searchProducts(catalog, '').length === catalog.length)

assert('whitespace-only query returns full catalog',
  searchProducts(catalog, '   ').length === catalog.length)

// ---------------------------------------------------------------------------
// searchArticles
// ---------------------------------------------------------------------------
console.log('\nsearchArticles()')

const articles = [
  { title: 'Why I CNC My Own Trucks', tags: ['cnc', 'fingerboarding'], excerpt: 'Machined aluminum trucks for fingerboarding.' },
  { title: 'DSP Tuning Basics', tags: ['car-audio', 'dsp'], excerpt: 'Getting started with DSP equalization.' },
  { title: 'CNC Router Upgrades', tags: ['cnc', 'machines'], excerpt: 'Spindle and VFD selection for the LR4.' }
]

const cncArticles = searchArticles(articles, 'cnc')
assert('returns only articles matching cnc',
  cncArticles.length === 2)

assert('dsp article excluded from cnc search',
  !cncArticles.some(a => a.title === 'DSP Tuning Basics'))

const dspResults = searchArticles(articles, 'dsp')
assert('dsp returns exactly one result',
  dspResults.length === 1 && dspResults[0].title === 'DSP Tuning Basics')

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------
console.log(`\n${'─'.repeat(40)}`)
console.log(`Results: ${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)

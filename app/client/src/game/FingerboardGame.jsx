// client/src/game/FingerboardGame.jsx
// Phaser 3 endless runner embedded in React, rebuilt for the /arcade page.
//
// REBUILD (final): The Milestone 1 version was an auto jump demo with no fail
// state. This version is a better timing/score game:
//
//   - One-button control (Space or tap = ollie). Flips and grind stances are
//     randomized automatically so every jump looks and scores differently.
//   - Rails and ledges (same physics, different sprite) spawn at randomized
//     lengths. You have to ollie the FRONT edge. Clip it on the ground and you
//     crash (game over). Clear it and land on TOP to ride the grind for points.
//   - Ramps ride the board UP the incline (no speed boost), carrying it over.
//   - Scoring: trick in multiplier (flip onto the obstacle x random grind
//     stance) x grind points (accumulate while riding; longer rail = more) x
//     trick out multiplier (flip off the end). Roll off the end for a clean
//     bank, or tap to pop off early for a trick out bonus.
//   - Speed ramps up slightly every ~5s so a clean run lasts ~30-60s before it
//     gets genuinely hard. Short, repeatable, RNG varied runs.
//   - Full game over screen with a persistent local high score table.
//
// Architecture: useRef holds the container and Phaser.Game instance to prevent
// double init under React StrictMode; the useEffect cleanup destroys the game
// on unmount. Textures are drawn procedurally (no external image assets).
// Physics use delta time Euler integration so behavior is frame rate independent.
// Variable length rails/ledges use Phaser tileSprite so one game object covers
// any length and collision is a simple width check.

import { useEffect, useRef } from 'react'
import Phaser from 'phaser'

// ---- Tunables (named constants, no magic numbers in the logic) --------------
const PLAYER_X       = 120
const GRAVITY        = 1500
const OLLIE_VELOCITY = -560
const BASE_SCROLL    = 250
const SPEED_STEP     = 18
const SPEED_INTERVAL = 5000
const MAX_SCROLL     = 460

const BOARD_W    = 60
const OBSTACLE_H = 30      // top surface height above ground for rails/ledges

// The flip table. Every ollie pulls one of these at random. spin is how far the
// sprite rotates for the visual, mult is the score multiplier the trick is
// worth. A plain Ollie is the neutral 1.0x baseline, the flashier flips pay more.
const FLIP_TRICKS = [
  { name: 'Ollie',    spin: 0,    mult: 1.0 },
  { name: 'Kickflip', spin: 360,  mult: 1.5 },
  { name: 'Heelflip', spin: -360, mult: 1.5 },
  { name: 'Shuvit',   spin: 180,  mult: 1.3 },
  { name: '360 Flip', spin: 720,  mult: 2.2 },
  { name: 'Hardflip', spin: 540,  mult: 2.0 }
]

// The grind table. When you land on an obstacle a random stance is rolled and
// its multiplier folds into the trick in score, so the same grind can be worth
// noticeably more or less depending on what you happen to land in.
const GRIND_STANCES = [
  { name: '50-50',      mult: 1.0 },
  { name: 'Nosegrind',  mult: 1.4 },
  { name: 'Boardslide', mult: 1.6 },
  { name: 'Crooked',    mult: 1.5 },
  { name: 'Smith',      mult: 1.8 }
]

// localStorage key for the top five table. localStorage rather than session
// storage so a personal best survives closing the tab and coming back later.
const HIGHSCORE_KEY = 'armadamfg-arcade-highscores'

// GameScene is the whole game. Phaser drives it by calling create() once when
// the scene starts and then update() on every frame. Everything else in here
// is a helper that those two call into. State lives on `this` rather than in
// React because the game loop runs far too often to involve React rendering.
class GameScene extends Phaser.Scene {
  constructor() { super({ key: 'GameScene' }) }

  // create() runs once at scene start. It draws the static scenery, builds the
  // procedural textures, sets every run variable back to its starting value,
  // lays out the HUD, and wires up the one input the game listens for. Because
  // a wipeout just restarts the scene, create() doubles as the reset path, so
  // anything that needs to be fresh on a new run gets initialised right here.
  create() {
    const W = this.scale.width
    const H = this.scale.height
    this.W = W; this.H = H
    // The ground sits a little above the bottom edge so the dark baseboard
    // strip has somewhere to live. Everything vertical is measured off this.
    this.GROUND_Y = H - 48

    this.drawGrid()
    this.add.rectangle(W / 2, this.GROUND_Y + 1, W, 2, 0x4A7A52, 0.6)  // ground line
    this.add.rectangle(W / 2, H - 10, W, 20, 0x0d1a0e)                  // baseboard
    this.createTextures()

    // Run state. scroll is the world speed in pixels per second, speedTimer
    // counts toward the next speed bump, score accumulates over the run, and
    // gameOver gates the loop so nothing keeps moving after a wipeout.
    this.scroll = BASE_SCROLL
    this.speedTimer = 0
    this.score = 0
    this.gameOver = false

    // Board physics. The board only ever moves vertically, the world scrolls
    // past it horizontally, so all it tracks is its height, vertical velocity,
    // whether it is in the air, which obstacle it is currently riding, and the
    // flip that is mid spin so a grind can score the trick it landed with.
    this.boardY = this.GROUND_Y - 12
    this.boardVY = 0
    this.airborne = false
    this.onObstacle = null
    this.pendingTrick = null

    // Grind scoring is staged while riding and only banked on dismount.
    // stagedPoints builds up during the grind, trickIn captures the flip and
    // stance you landed with, trickOut captures the flip you pop off with.
    this.stagedPoints = 0
    this.trickIn = 1
    this.trickOut = 1

    this.board = this.add.image(PLAYER_X, this.boardY, 'board').setDepth(5)

    // Obstacles live in a plain array we walk every frame. spawnTimer counts
    // toward the next spawn, nextSpawn is the randomized gap until then.
    this.obstacles = []
    this.spawnTimer = 0
    this.nextSpawn = 1600

    // HUD: live score, current speed multiplier, a one shot trick flash that
    // floats up and fades, and the opening control hint that fades after 3s.
    this.scoreText = this.add.text(W - 16, 14, 'SCORE 0', {
      fontFamily: 'monospace', fontSize: '13px', color: '#C5D9C8', letterSpacing: 2
    }).setOrigin(1, 0).setDepth(20)
    this.speedText = this.add.text(W - 16, 32, 'SPD 1.0x', {
      fontFamily: 'monospace', fontSize: '9px', color: 'rgba(197,217,200,0.5)', letterSpacing: 2
    }).setOrigin(1, 0).setDepth(20)
    this.flash = this.add.text(PLAYER_X, this.GROUND_Y - 70, '', {
      fontFamily: 'monospace', fontSize: '12px', color: '#E0A430', letterSpacing: 2
    }).setOrigin(0.5).setDepth(20).setAlpha(0)
    this.hint = this.add.text(W / 2, H / 2 - 6, 'SPACE  or  TAP  to  ollie', {
      fontFamily: 'monospace', fontSize: '10px', color: 'rgba(243,237,224,0.4)', letterSpacing: 4
    }).setOrigin(0.5).setDepth(20)
    this.time.delayedCall(3000, () => this.tweens.add({ targets: this.hint, alpha: 0, duration: 700 }))

    // The entire game is one button. Keyboard space and a pointer tap both
    // route into onInput so desktop and touch behave identically.
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE)
    this.input.on('pointerdown', () => this.onInput())
  }

  // drawGrid lays down the faint background grid. It is purely cosmetic, a nod
  // to the loading screen and the rest of the brand, and never interacts with
  // gameplay. One graphics object draws every line so it stays cheap.
  drawGrid() {
    const g = this.add.graphics()
    g.lineStyle(0.5, 0x4A7A52, 0.07)
    for (let x = 0; x < this.W; x += 40) { g.moveTo(x, 0); g.lineTo(x, this.H) }
    for (let y = 0; y < this.H; y += 40) { g.moveTo(0, y); g.lineTo(this.W, y) }
    g.strokePath()
  }

  // createTextures draws every sprite the game needs at runtime instead of
  // loading image files, so the game ships with zero art assets and nothing to
  // download. Each block paints into an offscreen graphics object, bakes it
  // into a named texture, then throws the graphics away. The rail and ledge are
  // drawn as a single narrow tile because they get tiled to any length later.
  createTextures() {
    const b = this.make.graphics({ x: 0, y: 0, add: false })
    b.fillStyle(0xC4956A); b.fillRoundedRect(0, 0, BOARD_W, 9, 2)
    b.fillStyle(0xAD7A50); b.fillRect(0, 0, 9, 9); b.fillRect(BOARD_W - 9, 0, 9, 9)
    b.fillStyle(0xBBBBBB); b.fillRect(8, 9, 11, 4); b.fillRect(BOARD_W - 19, 9, 11, 4)
    b.fillStyle(0x7A9E80); b.fillCircle(11, 15, 5); b.fillCircle(BOARD_W - 11, 15, 5)
    b.fillStyle(0x1C1812); b.fillCircle(11, 15, 2); b.fillCircle(BOARD_W - 11, 15, 2)
    b.generateTexture('board', BOARD_W, 22); b.destroy()

    // Rail unit (tiled horizontally for length), 24px wide tile
    const rl = this.make.graphics({ x: 0, y: 0, add: false })
    rl.fillStyle(0x8B82B0); rl.fillRect(0, 0, 24, 7)
    rl.fillStyle(0x6B6290); rl.fillRect(2, 7, 3, 23)
    rl.generateTexture('railTile', 24, OBSTACLE_H); rl.destroy()

    // Ledge unit (terra concrete), 24px wide tile, same physics
    const lg = this.make.graphics({ x: 0, y: 0, add: false })
    lg.fillStyle(0x9C5F3C); lg.fillRect(0, 0, 24, OBSTACLE_H)
    lg.fillStyle(0xB56A44); lg.fillRect(0, 0, 24, 6)
    lg.generateTexture('ledgeTile', 24, OBSTACLE_H); lg.destroy()

    // Ramp
    const r = this.make.graphics({ x: 0, y: 0, add: false })
    r.fillStyle(0x8B8476); r.fillTriangle(0, 46, 52, 46, 52, 0)
    r.lineStyle(1, 0xC4B8A4, 0.7); r.strokeTriangle(0, 46, 52, 46, 52, 0)
    r.generateTexture('ramp', 52, 46); r.destroy()
  }

  // onInput is the single decision point for every press and tap. What a press
  // does depends entirely on context. On the ground it launches an ollie, while
  // riding an obstacle it pops you off early for a trick out bonus, and once the
  // run is over it does nothing here (the game over screen owns the restart).
  onInput() {
    if (this.gameOver) return
    if (!this.airborne && !this.onObstacle) {
      this.launchOllie()
    } else if (this.onObstacle) {
      this.dismount(true)  // pop off early with a trick out
    }
  }

  // launchOllie kicks the board into the air with a fixed upward velocity and
  // rolls a random flip from the table. The flip is stored as pendingTrick so
  // that if you land it on an obstacle the grind can fold its multiplier in.
  // Anything other than a plain ollie also spins the sprite and flashes a label.
  launchOllie() {
    this.airborne = true
    this.boardVY = OLLIE_VELOCITY
    const trick = Phaser.Utils.Array.GetRandom(FLIP_TRICKS)
    this.pendingTrick = trick
    if (trick.spin !== 0) {
      // Spin the sprite by the trick's degree count, then snap it back flat so
      // a half rotation like a shuvit does not leave the board sitting crooked.
      this.tweens.add({
        targets: this.board, angle: `+=${trick.spin}`, duration: 420,
        ease: 'Cubic.easeOut', onComplete: () => this.board.setAngle(0)
      })
    }
    if (trick.name !== 'Ollie') this.showFlash(trick.name)
  }

  // showFlash pops a short label above the board (a trick name, a points bank)
  // that drifts upward and fades. Pure feedback, it touches no game state.
  showFlash(text, color = '#E0A430') {
    this.flash.setText(text).setColor(color).setAlpha(1)
    this.flash.y = this.GROUND_Y - 70
    this.tweens.add({ targets: this.flash, y: this.GROUND_Y - 95, alpha: 0, duration: 800, ease: 'Quad.easeOut' })
  }

  // update() is the game loop, called by Phaser once per frame with the total
  // time and the delta since the last frame. Every moving thing advances here.
  // It works in delta time (dt is the frame gap in seconds) so the game behaves
  // the same whether the device runs at 30, 60, or 144 frames per second. The
  // order matters: read input, ramp the speed, move the board, run obstacle
  // collisions, spawn new obstacles, then tick the passive score.
  update(time, delta) {
    if (this.gameOver) return
    const dt = delta / 1000

    // JustDown fires once on the frame the key goes down, not every frame it is
    // held, so holding space cannot spam ollies.
    if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) this.onInput()

    // Every SPEED_INTERVAL the world speeds up a notch, capped at MAX_SCROLL.
    // This is the difficulty curve, a clean run gets steadily harder.
    this.speedTimer += delta
    if (this.speedTimer >= SPEED_INTERVAL) {
      this.speedTimer = 0
      this.scroll = Math.min(this.scroll + SPEED_STEP, MAX_SCROLL)
    }
    this.speedText.setText(`SPD ${(this.scroll / BASE_SCROLL).toFixed(1)}x`)

    // Airborne board: integrate gravity, then clamp to the ground on landing.
    // This is plain Euler integration, velocity feeds height, gravity feeds
    // velocity, both scaled by dt.
    if (this.airborne) {
      this.boardVY += GRAVITY * dt
      this.boardY += this.boardVY * dt
      if (this.boardY >= this.GROUND_Y - 12) {
        this.boardY = this.GROUND_Y - 12
        this.boardVY = 0
        this.airborne = false
        this.board.setAngle(0)
        this.pendingTrick = null
      }
    }

    // Riding an obstacle: bank points over time and pin the board to the top
    // surface. When the obstacle has scrolled fully past the player, the ride
    // ends on its own as a clean dismount.
    if (this.onObstacle) {
      const ob = this.onObstacle
      this.stagedPoints += this.scroll * dt * 0.6  // longer ride = more points
      this.boardY = ob.spr.y - ob.spr.displayHeight - 1
      // Rolled off the far (left) end, clean auto dismount
      if (ob.spr.x + ob.width < PLAYER_X - BOARD_W / 2) {
        this.dismount(false)
      }
    }

    this.board.y = this.boardY

    // Spawn the next obstacle once the timer passes the randomized gap. The gap
    // is scaled by BASE_SCROLL over current speed so faster runs do not bunch
    // obstacles impossibly close together, the spacing in pixels stays sane.
    this.spawnTimer += delta
    if (this.spawnTimer >= this.nextSpawn) {
      this.spawnTimer = 0
      this.nextSpawn = Phaser.Math.Between(1500, 2900) * (BASE_SCROLL / this.scroll)
      this.spawnObstacle()
    }

    // Walk obstacles back to front so destroying one mid loop does not skip the
    // next. Each gets scrolled left, run through its collision handler, and
    // culled once it is well off the left edge.
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const ob = this.obstacles[i]
      ob.spr.x -= this.scroll * dt
      if (ob.type === 'ramp') this.handleRamp(ob)
      else this.handleRailLedge(ob)

      if (ob.spr.x + ob.width < -40) {
        ob.spr.destroy()
        this.obstacles.splice(i, 1)
      }
    }

    // A slow trickle of points just for surviving, separate from grind banking.
    this.score += this.scroll * dt * 0.02
    this.scoreText.setText(`SCORE ${Math.floor(this.score)}`)
  }

  // handleRamp rides the board up the incline of a ramp rather than treating it
  // as something to clear. It figures out how far along the ramp the player is,
  // computes the surface height at that point, and lifts the board to sit on it.
  // Near the tip it gives a gentle pop so you sail off the top instead of
  // dropping straight down. Ramps never end a run, they are the safe obstacle.
  handleRamp(ob) {
    const left = ob.spr.x
    const right = ob.spr.x + ob.width
    const bx = PLAYER_X
    if (bx > left && bx < right && !this.onObstacle) {
      const t = (right - bx) / ob.width                  // 0 at base, 1 at tip
      const surfaceY = this.GROUND_Y - 12 - t * 40
      if (this.boardY >= surfaceY - 4) {
        this.boardY = surfaceY
        this.boardVY = Math.min(this.boardVY, 0)
        if (t > 0.85 && !this.airborne) {
          this.airborne = true
          this.boardVY = OLLIE_VELOCITY * 0.8
        }
      }
    }
  }

  // handleRailLedge is where a run is won or lost. Rails and ledges share this
  // logic, only the sprite differs. The rule is simple and unforgiving: if the
  // board overlaps the obstacle while on the ground, you clipped the front edge
  // and crash. If you are in the air and descending onto the top within a small
  // tolerance band, you land the grind. Anything else just misses harmlessly.
  handleRailLedge(ob) {
    if (this.onObstacle === ob) return
    const topY = ob.spr.y - ob.spr.displayHeight
    const frontEdge = ob.spr.x
    const backEdge = ob.spr.x + ob.width
    const bx = PLAYER_X
    const overlapping = frontEdge < bx + BOARD_W / 2 && backEdge > bx - BOARD_W / 2
    if (!overlapping) return

    if (!this.airborne) {
      this.crash()                  // grounded into the front edge, wipe out
    } else {
      // Only count it as a landing when falling (vy >= 0) and the board's
      // underside is within a forgiving window around the top surface.
      const boardBottom = this.boardY + 11
      if (this.boardVY >= 0 && boardBottom >= topY - 6 && boardBottom <= topY + 14) {
        this.startGrind(ob)         // descending onto the top, grind
      }
    }
  }

  // startGrind locks the board onto an obstacle and sets up the scoring. The
  // trick in multiplier is the flip you arrived with times a random grind
  // stance, captured once at the moment you land. From here points accrue in
  // update() until you dismount. pendingTrick is cleared so it cannot be
  // double counted on the way out.
  startGrind(ob) {
    this.onObstacle = ob
    this.airborne = false
    this.boardVY = 0
    this.board.setAngle(0)
    const stance = Phaser.Utils.Array.GetRandom(GRIND_STANCES)
    const inFlip = this.pendingTrick || FLIP_TRICKS[0]
    this.trickIn = inFlip.mult * stance.mult
    this.trickOut = 1
    this.stagedPoints = 0
    this.pendingTrick = null
    this.showFlash(stance.name, '#C5D9C8')
  }

  // dismount ends a grind and banks the points. It is called two ways: with
  // popped true when you tap to pop off early, which rolls a trick out flip and
  // launches you back into the air, and with popped false when the obstacle
  // simply scrolled out from under you, a clean roll off. The banked total is
  // staged points times the trick in multiplier times the trick out multiplier,
  // so a stylish entry and exit can multiply a long grind into a big number.
  dismount(popped) {
    if (!this.onObstacle) return
    this.onObstacle = null

    if (popped) {
      const trick = Phaser.Utils.Array.GetRandom(FLIP_TRICKS)
      this.trickOut = trick.mult
      this.airborne = true
      this.boardVY = OLLIE_VELOCITY * 0.85
      this.pendingTrick = trick
      if (trick.spin !== 0) {
        this.tweens.add({ targets: this.board, angle: `+=${trick.spin}`, duration: 400,
          ease: 'Cubic.easeOut', onComplete: () => this.board.setAngle(0) })
      }
    }

    const banked = Math.floor(this.stagedPoints * this.trickIn * this.trickOut)
    this.score += banked
    if (banked > 0) this.showFlash(`+${banked}  x${(this.trickIn * this.trickOut).toFixed(1)}`, '#E0A430')

    // Reset the staging so the next grind starts from a clean slate.
    this.stagedPoints = 0
    this.trickIn = 1
    this.trickOut = 1
  }

  // spawnObstacle drops a new obstacle off the right edge of the screen. A dice
  // roll picks the type: roughly 30% ramps, then the rest split between rails
  // and ledges. Rails and ledges get a randomized length built by tiling the
  // single tile texture, so one game object covers any length and the collision
  // code only ever needs a width number to reason about it.
  spawnObstacle() {
    const startX = this.W + 60
    const roll = Math.random()

    if (roll < 0.30) {
      const spr = this.add.image(startX, this.GROUND_Y - 44, 'ramp').setOrigin(0, 1).setDepth(3)
      this.obstacles.push({ spr, type: 'ramp', width: 52 })
    } else {
      const isLedge = roll > 0.65
      const tileKey = isLedge ? 'ledgeTile' : 'railTile'
      const width = Phaser.Math.Between(2, 5) * 48     // randomized length
      // tileSprite repeats the tile texture across `width`, one object, any length
      const spr = this.add.tileSprite(startX, this.GROUND_Y, width, OBSTACLE_H, tileKey)
        .setOrigin(0, 1).setDepth(3)
      this.obstacles.push({ spr, type: isLedge ? 'ledge' : 'rail', width })
    }
  }

  // crash ends the run. It tints the board, tumbles it with a quick tween for a
  // bit of wipeout drama, and hands off to the game over screen. The gameOver
  // flag set here is what stops update() from doing anything further.
  crash() {
    if (this.gameOver) return
    this.gameOver = true
    this.board.setTint(0xB56A44)
    this.tweens.add({ targets: this.board, angle: 90, y: this.boardY + 20, alpha: 0.6, duration: 500 })
    this.showGameOver()
  }

  // showGameOver draws the end screen and manages the high score table. Scores
  // are kept in localStorage so they persist between visits, unlike the cart
  // which only lives for the session. It reads the existing top five, checks
  // whether this run is a new best, merges and re sorts, trims back to five,
  // and writes it back. Then it renders the overlay and arms a one shot space
  // or tap listener that restarts the scene, which runs create() fresh again.
  showGameOver() {
    const W = this.W, H = this.H
    const finalScore = Math.floor(this.score)

    let scores = []
    try { scores = JSON.parse(localStorage.getItem(HIGHSCORE_KEY)) || [] } catch { scores = [] }
    const isRecord = scores.length === 0 || finalScore > Math.max(...scores, 0)
    scores.push(finalScore)
    scores.sort((a, b) => b - a)
    scores = scores.slice(0, 5)
    try { localStorage.setItem(HIGHSCORE_KEY, JSON.stringify(scores)) } catch { /* ignore */ }

    this.add.rectangle(W / 2, H / 2, W, H, 0x0B1209, 0.88).setDepth(50)
    this.add.text(W / 2, H / 2 - 60, 'WIPED OUT', {
      fontFamily: 'monospace', fontSize: '20px', color: '#B56A44', letterSpacing: 4
    }).setOrigin(0.5).setDepth(51)
    this.add.text(W / 2, H / 2 - 32, `SCORE  ${finalScore}`, {
      fontFamily: 'monospace', fontSize: '15px', color: '#F3EDE0', letterSpacing: 2
    }).setOrigin(0.5).setDepth(51)
    if (isRecord) {
      this.add.text(W / 2, H / 2 - 12, '* NEW BEST *', {
        fontFamily: 'monospace', fontSize: '10px', color: '#E0A430', letterSpacing: 3
      }).setOrigin(0.5).setDepth(51)
    }
    const board = scores.map((s, i) => `${i + 1}.  ${s}`).join('    ')
    this.add.text(W / 2, H / 2 + 14, board, {
      fontFamily: 'monospace', fontSize: '10px', color: 'rgba(197,217,200,0.7)', letterSpacing: 1
    }).setOrigin(0.5).setDepth(51)
    const restart = this.add.text(W / 2, H / 2 + 44, 'TAP / SPACE TO RIDE AGAIN', {
      fontFamily: 'monospace', fontSize: '11px', color: '#7A9E80', letterSpacing: 2
    }).setOrigin(0.5).setDepth(51)
    this.tweens.add({ targets: restart, alpha: 0.4, duration: 700, yoyo: true, repeat: -1 })

    const restartFn = () => this.scene.restart()
    this.input.keyboard.once('keydown-SPACE', restartFn)
    this.input.once('pointerdown', restartFn)
  }
}

// FingerboardGame is the thin React wrapper that hosts the Phaser game. React
// owns the div, Phaser owns everything drawn inside it. The two refs are the
// bridge: containerRef is the DOM node Phaser mounts into, gameRef holds the
// live Phaser.Game instance so the cleanup can tear it down.
//
// The guard `gameRef.current` at the top of the effect is the important part.
// React StrictMode runs effects twice in development, and without the guard
// that would spin up two Phaser games stacked on top of each other. Checking
// the ref first means the second pass sees a game already exists and bails.
// The cleanup destroys the game on unmount so leaving the arcade page does not
// leak a running game loop in the background.
export default function FingerboardGame() {
  const containerRef = useRef(null)
  const gameRef = useRef(null)

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return
    const config = {
      type: Phaser.AUTO,
      parent: containerRef.current,
      backgroundColor: '#0B1209',
      physics: { default: 'arcade', arcade: { gravity: { y: 0 }, debug: false } },
      scene: [GameScene],
      // RESIZE mode lets the canvas fill the container width responsively while
      // holding a fixed 260px height, so it fits any screen without distortion.
      scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_HORIZONTALLY, width: '100%', height: 260 }
    }
    gameRef.current = new Phaser.Game(config)
    return () => { if (gameRef.current) { gameRef.current.destroy(true); gameRef.current = null } }
  }, [])

  return <div ref={containerRef} style={{ width: '100%', height: '260px', cursor: 'pointer', display: 'block' }} />
}

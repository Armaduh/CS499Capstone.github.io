import { useEffect, useRef } from 'react'
import Phaser from 'phaser'

class GameScene extends Phaser.Scene {
  constructor() { super({ key: 'GameScene' }) }

  create() {
    const W = this.scale.width
    const H = this.scale.height
    this.W = W
    this.H = H
    this.GROUND_Y = H - 48

    this.drawGrid()
    this.add.rectangle(W / 2, this.GROUND_Y + 1, W, 2, 0x4A7A52, 0.6)
    this.add.rectangle(W / 2, H - 10, W, 20, 0x0d1a0e)

    this.createTextures()

    this.boardY = this.GROUND_Y - 12
    this.boardVY = 0
    this.jumping = false
    this.canFlip = false

    this.board = this.add.image(120, this.boardY, 'board')

    this.obstacles = []
    this.spawnTimer = 0
    this.nextSpawn = 2400

    this.dist = 0
    this.scoreText = this.add.text(W - 16, 14, 'DIST: 0m', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#4A7A52',
      letterSpacing: 3
    }).setOrigin(1, 0)

    this.hint = this.add.text(W / 2, H / 2 - 10, 'SPACE  or  TAP  to  ollie', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: 'rgba(243,237,224,0.35)',
      letterSpacing: 4
    }).setOrigin(0.5)

    this.time.delayedCall(3200, () => {
      this.tweens.add({ targets: this.hint, alpha: 0, duration: 700 })
    })

    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE)
    this.input.on('pointerdown', () => this.handleInput())
  }

  drawGrid() {
    const g = this.add.graphics()
    g.lineStyle(0.5, 0x4A7A52, 0.07)
    for (let x = 0; x < this.W; x += 40) { g.moveTo(x, 0); g.lineTo(x, this.H) }
    for (let y = 0; y < this.H; y += 40) { g.moveTo(0, y); g.lineTo(this.W, y) }
    g.strokePath()
  }

  createTextures() {
    // Board (side view)
    const b = this.make.graphics({ x: 0, y: 0, add: false })
    b.fillStyle(0xC4956A); b.fillRoundedRect(0, 0, 60, 9, 2)
    b.fillStyle(0xAD7A50); b.fillRect(0, 0, 9, 9); b.fillRect(51, 0, 9, 9)
    b.fillStyle(0xBBBBBB); b.fillRect(8, 9, 11, 4); b.fillRect(41, 9, 11, 4)
    b.fillStyle(0x7A9E80); b.fillCircle(11, 15, 5); b.fillCircle(49, 15, 5)
    b.fillStyle(0x1C1812); b.fillCircle(11, 15, 2); b.fillCircle(49, 15, 2)
    b.generateTexture('board', 60, 22)
    b.destroy()

    // Ramp
    const r = this.make.graphics({ x: 0, y: 0, add: false })
    r.fillStyle(0x8B8476); r.fillTriangle(0, 46, 52, 46, 52, 0)
    r.lineStyle(1, 0xC4B8A4, 0.7); r.strokeTriangle(0, 46, 52, 46, 52, 0)
    r.generateTexture('ramp', 52, 46)
    r.destroy()

    // Rail (lavender)
    const rl = this.make.graphics({ x: 0, y: 0, add: false })
    rl.fillStyle(0x6B6290); rl.fillRect(5, 8, 4, 22); rl.fillRect(69, 8, 4, 22)
    rl.fillStyle(0x8B82B0); rl.fillRoundedRect(0, 0, 78, 8, 2)
    rl.lineStyle(1, 0xADA6CC, 0.6); rl.strokeRoundedRect(0, 0, 78, 8, 2)
    rl.generateTexture('rail', 78, 32)
    rl.destroy()
  }

  handleInput() {
    if (!this.jumping) {
      this.boardVY = -500
      this.jumping = true
      this.canFlip = true
    } else if (this.canFlip) {
      this.canFlip = false
      this.tweens.add({
        targets: this.board,
        angle: '+=360',
        duration: 270,
        ease: 'Quad.easeOut',
        onComplete: () => this.board.setAngle(0)
      })
    }
  }

  update(time, delta) {
    const dt = delta / 1000

    if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) this.handleInput()

    // Player physics
    if (this.jumping) {
      this.boardVY += 980 * dt
      this.boardY += this.boardVY * dt
      if (this.boardY >= this.GROUND_Y - 12) {
        this.boardY = this.GROUND_Y - 12
        this.boardVY = 0
        this.jumping = false
        this.canFlip = false
        this.board.setAngle(0)
      }
      this.board.y = this.boardY
    }

    // Spawn
    this.spawnTimer += delta
    if (this.spawnTimer >= this.nextSpawn) {
      this.spawnTimer = 0
      this.nextSpawn = Phaser.Math.Between(1900, 3400)
      this.spawnObstacle()
    }

    // Scroll obstacles — no pooling in v1, straight create/destroy
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i]
      obs.img.x -= 260 * dt

      if (obs.type === 'ramp') {
        const tip = obs.img.x + 52
        if (tip > 105 && tip < 138 && !this.jumping) {
          this.boardVY = -540
          this.jumping = true
          this.canFlip = true
        }
      }

      if (obs.img.x < -120) {
        obs.img.destroy()
        this.obstacles.splice(i, 1)
      }
    }

    this.dist += delta / 1000 * 6
    this.scoreText.setText(`DIST: ${Math.floor(this.dist)}m`)
  }

  spawnObstacle() {
    const type = Math.random() > 0.42 ? 'rail' : 'ramp'
    const startX = this.W + 80

    if (type === 'ramp') {
      const img = this.add.image(startX, this.GROUND_Y - 44, 'ramp').setOrigin(0, 1)
      this.obstacles.push({ img, type: 'ramp' })
    } else {
      const img = this.add.image(startX, this.GROUND_Y - 32, 'rail').setOrigin(0, 1)
      this.obstacles.push({ img, type: 'rail' })
    }
  }
}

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
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_HORIZONTALLY,
        width: '100%',
        height: 200
      }
    }

    gameRef.current = new Phaser.Game(config)

    return () => {
      if (gameRef.current) {
        gameRef.current.destroy(true)
        gameRef.current = null
      }
    }
  }, [])

  return (
    <div
      ref={containerRef}
      style={{ width: '100%', height: '200px', cursor: 'pointer', display: 'block' }}
    />
  )
}

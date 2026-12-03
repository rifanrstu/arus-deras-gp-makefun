// input.js — keyboard and mouse controls.
// Arrows / WASD drive, Space is the handbrake for drifting, Enter or a
// mouse click starts and restarts, P pauses, M mutes.

export class Input {
  constructor(canvas) {
    this.left = false;
    this.right = false;
    this.up = false;
    this.down = false;
    this.handbrake = false;
    this.confirmPressed = false;
    this.pausePressed = false;
    this.mutePressed = false;
    this.mouseSteer = null;
    this.clicked = false;

    window.addEventListener('keydown', (event) => this.setKey(event, true));
    window.addEventListener('keyup', (event) => this.setKey(event, false));
    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseSteer = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    });
    canvas.addEventListener('mousedown', () => {
      this.clicked = true;
      this.confirmPressed = true;
    });
    canvas.addEventListener('touchstart', () => {
      this.clicked = true;
      this.confirmPressed = true;
      this.up = true;
    }, { passive: true });
    canvas.addEventListener('touchend', () => {
      this.up = false;
    });
  }

  setKey(event, isDown) {
    const code = event.code;
    if (code === 'ArrowLeft' || code === 'KeyA') this.left = isDown;
    else if (code === 'ArrowRight' || code === 'KeyD') this.right = isDown;
    else if (code === 'ArrowUp' || code === 'KeyW') this.up = isDown;
    else if (code === 'ArrowDown' || code === 'KeyS') this.down = isDown;
    else if (code === 'Space') {
      this.handbrake = isDown;
      if (isDown) event.preventDefault();
    } else if ((code === 'Enter' || code === 'NumpadEnter') && isDown) {
      this.confirmPressed = true;
    } else if (code === 'KeyP' && isDown) {
      this.pausePressed = true;
    } else if (code === 'KeyM' && isDown) {
      this.mutePressed = true;
    }
    if (code.startsWith('Arrow')) event.preventDefault();
  }

  steerAxis() {
    let axis = 0;
    if (this.left) axis -= 1;
    if (this.right) axis += 1;
    if (axis === 0 && this.mouseSteer !== null && Math.abs(this.mouseSteer) > 0.55) {
      axis = this.mouseSteer * 0.7;
    }
    return axis;
  }

  takeConfirm() {
    const was = this.confirmPressed;
    this.confirmPressed = false;
    return was;
  }

  takePause() {
    const was = this.pausePressed;
    this.pausePressed = false;
    return was;
  }

  takeMute() {
    const was = this.mutePressed;
    this.mutePressed = false;
    return was;
  }
}

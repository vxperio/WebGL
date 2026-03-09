const { mat4, vec3 } = window.glMatrix;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class OrbitController {
  constructor(canvas) {
    // Kontroler kamery: orbit (LPM), pan (PPM), zoom (kolo myszy).
    this.canvas = canvas;
    this.yaw = 0.9;
    this.pitch = -0.35;
    this.distance = 8.0;
    this.target = vec3.fromValues(0, 0, 0);
    this.pan = vec3.fromValues(0, 0, 0);

    this._dragging = false;
    this._button = 0;
    this._lastX = 0;
    this._lastY = 0;

    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    canvas.addEventListener("mousedown", (e) => {
      this._dragging = true;
      this._button = e.button;
      this._lastX = e.clientX;
      this._lastY = e.clientY;
    });

    window.addEventListener("mouseup", () => (this._dragging = false));

    window.addEventListener("mousemove", (e) => {
      if (!this._dragging) return;

      const dx = e.clientX - this._lastX;
      const dy = e.clientY - this._lastY;
      this._lastX = e.clientX;
      this._lastY = e.clientY;

      const rotSpeed = 0.005;
      const panSpeed = 0.002 * this.distance;

      if (this._button === 0) {
        this.yaw += dx * rotSpeed;
        this.pitch += dy * rotSpeed;
        this.pitch = clamp(this.pitch, -1.45, 1.45);
      } else if (this._button === 2) {
        this.pan[0] -= dx * panSpeed;
        this.pan[1] += dy * panSpeed;
      }
    });

    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.distance *= 1.0 + e.deltaY * 0.0015;
      this.distance = clamp(this.distance, 2.0, 40.0);
    }, { passive: false });
  }

  getViewMatrix(outView) {
    // Przeliczenie pozycji kamery na macierz widoku.
    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);
    const cy = Math.cos(this.yaw);
    const sy = Math.sin(this.yaw);

    const camPos = vec3.fromValues(
      this.target[0] + this.pan[0] + this.distance * cp * sy,
      this.target[1] + this.pan[1] + this.distance * sp,
      this.target[2] + this.pan[2] + this.distance * cp * cy
    );

    const center = vec3.fromValues(
      this.target[0] + this.pan[0],
      this.target[1] + this.pan[1],
      this.target[2] + this.pan[2]
    );

    mat4.lookAt(outView, camPos, center, [0, 1, 0]);
    return outView;
  }

  getCameraPosition(out) {
    // Zwraca aktualna pozycje kamery w przestrzeni swiata.
    const { vec3 } = window.glMatrix;

    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);
    const cy = Math.cos(this.yaw);
    const sy = Math.sin(this.yaw);

    out[0] = this.target[0] + this.pan[0] + this.distance * cp * sy;
    out[1] = this.target[1] + this.pan[1] + this.distance * sp;
    out[2] = this.target[2] + this.pan[2] + this.distance * cp * cy;

    return out;
  }
}

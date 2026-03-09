export class Scene {
  constructor() {
    // Lista obiektow sceny i aktualnie wybrany obiekt.
    this.objects = [];
    this.selectedIndex = -1;
    this.nextId = 1;
  }

  addObject(obj) {
    // Dodaje obiekt i ustawia go jako aktywny.
    this.objects.push(obj);
    this.selectedIndex = this.objects.length - 1;
  }

  deleteSelected() {
    // Usuwa aktywny obiekt i aktualizuje indeks selekcji.
    if (this.selectedIndex < 0) return;
    this.objects.splice(this.selectedIndex, 1);
    if (this.objects.length === 0) this.selectedIndex = -1;
    else this.selectedIndex = Math.min(this.selectedIndex, this.objects.length - 1);
  }

  get selected() {
    // Wygodny dostep do aktywnego obiektu.
    if (this.selectedIndex < 0) return null;
    return this.objects[this.selectedIndex] ?? null;
  }
}

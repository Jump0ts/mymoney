export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Measurable {
  measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) => void;
}

// Donde se ve un elemento ahora mismo, en coordenadas de la ventana.
export const measureRect = (view: Measurable) =>
  new Promise<Rect>((resolve) => {
    view.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }));
  });

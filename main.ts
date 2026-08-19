import { labelFor, phaseFor, STROKES } from "./strokes";

const SVG_NS = "http://www.w3.org/2000/svg";

// Per-stroke stagger when a slider move reveals/hides more than one stroke at
// once (dragging, not just arrow-keying) — capped so a big jump (0 -> 16)
// still settles quickly instead of feeling laggy.
const STAGGER_MS = 45;
const MAX_DELAY_MS = 360;

const canvas = document.querySelector<SVGSVGElement>("#shrimp-canvas");
const slider = document.querySelector<HTMLInputElement>("#stroke-slider");
const countLabel = document.querySelector<HTMLElement>("#stroke-count");
const phaseLabel = document.querySelector<HTMLElement>("#phase-label");

if (canvas && slider && countLabel && phaseLabel) {
  const elements = STROKES.map((stroke) => {
    const el = document.createElementNS(
      SVG_NS,
      stroke.shape.kind === "circle" ? "circle" : "path",
    );
    if (stroke.shape.kind === "circle") {
      el.setAttribute("cx", String(stroke.shape.cx));
      el.setAttribute("cy", String(stroke.shape.cy));
      el.setAttribute("r", String(stroke.shape.r));
      el.setAttribute("fill", stroke.fill ?? "currentColor");
    } else {
      el.setAttribute("d", stroke.shape.d);
      el.setAttribute("fill", "none");
      el.setAttribute("stroke", "currentColor");
      el.setAttribute("stroke-width", String(stroke.width));
      el.setAttribute("stroke-linecap", "round");
      el.setAttribute("stroke-linejoin", "round");
    }
    el.dataset.strokeId = stroke.id;
    if (stroke.offset) {
      el.setAttribute("transform", `translate(${stroke.offset.dx}, ${stroke.offset.dy})`);
    }
    canvas.appendChild(el);
    return el;
  });

  // Draw-on setup: paths reveal via stroke-dashoffset (the ink travelling
  // along the stroke's own path), circles via scale+opacity (dasharray
  // doesn't apply to circles).
  elements.forEach((el) => {
    if (el instanceof SVGPathElement) {
      const length = el.getTotalLength();
      el.style.strokeDasharray = String(length);
      el.style.strokeDashoffset = String(length);
    } else {
      el.style.opacity = "0";
      el.style.transform = "scale(0)";
    }
    el.classList.add("stroke-anim");
  });

  slider.max = String(STROKES.length);

  let previousCount = 0;

  const setDelay = (el: SVGElement, position: number) => {
    el.style.transitionDelay = `${Math.min(position * STAGGER_MS, MAX_DELAY_MS)}ms`;
  };

  const reveal = (el: SVGElement) => {
    if (el instanceof SVGPathElement) {
      el.style.strokeDashoffset = "0";
    } else {
      el.style.opacity = "1";
      el.style.transform = "scale(1)";
    }
  };

  const hide = (el: SVGElement) => {
    if (el instanceof SVGPathElement) {
      el.style.strokeDashoffset = el.style.strokeDasharray;
    } else {
      el.style.opacity = "0";
      el.style.transform = "scale(0)";
    }
  };

  const render = (count: number) => {
    if (count > previousCount) {
      // Revealing count - previousCount strokes: draw on in order.
      for (let index = previousCount; index < count; index++) {
        const el = elements[index];
        setDelay(el, index - previousCount);
        reveal(el);
      }
    } else if (count < previousCount) {
      // Hiding previousCount - count strokes: most recently drawn retracts
      // first, walking backward.
      for (let index = previousCount - 1; index >= count; index--) {
        const el = elements[index];
        setDelay(el, previousCount - 1 - index);
        hide(el);
      }
    }
    previousCount = count;

    countLabel.textContent = `${count} / ${STROKES.length}`;
    const phase = phaseFor(count, STROKES.length);
    phaseLabel.textContent = labelFor(phase);
    phaseLabel.dataset.phase = phase;
    canvas.dataset.visibleCount = String(count);
  };

  slider.addEventListener("input", () => {
    render(Number(slider.value));
  });

  render(Number(slider.value));
}

import createFetchMock from "vitest-fetch-mock";
import { vi } from "vitest";

const fetchMocker = createFetchMock(vi);

fetchMocker.enableMocks();
fetchMocker.dontMock();

// Stub browser APIs not implemented by jsdom but called by plotly.js at load time
HTMLCanvasElement.prototype.getContext = vi.fn();
URL.createObjectURL = vi.fn();

// The EBRAINS design system components are Stencil web components, which attach their styles
// through shadowRoot.adoptedStyleSheets. jsdom does not implement it, so reading it returns
// undefined and every component throws while mounting. The styles play no part in any
// assertion, so an array that accepts writes is all that is needed.
if (typeof ShadowRoot !== "undefined" && !("adoptedStyleSheets" in ShadowRoot.prototype)) {
  Object.defineProperty(ShadowRoot.prototype, "adoptedStyleSheets", {
    configurable: true,
    get() {
      return this._adoptedStyleSheets || (this._adoptedStyleSheets = []);
    },
    set(sheets) {
      this._adoptedStyleSheets = sheets;
    },
  });
}

// jsdom does not implement matchMedia, which useMediaQuery subscribes to. Nothing here depends
// on a query matching, so it always answers no and never fires.
if (!window.matchMedia) {
  window.matchMedia = (query) => ({
    media: query,
    matches: false,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  });
}

export function portfolio(document: {
  createElement: Document["createElement"];
  querySelector: (selector: string) => Element;
}): { mobileGlass: MediaQueryList; updateGlassRefraction: () => void };

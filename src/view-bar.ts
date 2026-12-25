/** The `<kazoku-view-controls for="...">` bound to this view, when there is one. */
export function viewBarOf(element: HTMLElement): Element | null {
  if (!element.hasAttribute("data-kazoku-bar") || !element.id) return null;
  return (element.getRootNode() as Document | ShadowRoot).querySelector?.(`kazoku-view-controls[for="${CSS.escape(element.id)}"]`) ?? null;
}

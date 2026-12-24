/** A property set before the tag was registered is the object's own and hides the class's accessor: hands each such value to its setter. */
export function upgradeProperties(element: HTMLElement): void {
  const own = element as unknown as Record<string, unknown>;
  for (const name of Object.keys(own)) {
    let proto = Object.getPrototypeOf(element) as object;
    while (!Object.hasOwn(proto, name) && Object.getPrototypeOf(proto)) proto = Object.getPrototypeOf(proto) as object;
    if (!Object.getOwnPropertyDescriptor(proto, name)?.set) continue;
    const value = own[name];
    delete own[name];
    own[name] = value;
  }
}

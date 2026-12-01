export type PcId = string & { readonly __brand: "PcId" };
export type SwitchId = string & { readonly __brand: "SwitchId" };
export type InterfaceId = string & { readonly __brand: "InterfaceId" };
export type PortId = string & { readonly __brand: "PortId" };
export type LinkId = string & { readonly __brand: "LinkId" };

export function asPcId(value: string): PcId {
  return value as PcId;
}

export function asSwitchId(value: string): SwitchId {
  return value as SwitchId;
}

export function asInterfaceId(value: string): InterfaceId {
  return value as InterfaceId;
}

export function asPortId(value: string): PortId {
  return value as PortId;
}

export function asLinkId(value: string): LinkId {
  return value as LinkId;
}

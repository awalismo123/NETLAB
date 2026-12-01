import {
  ENGINE_VERSION,
  TOPOLOGY_SCHEMA_VERSION,
  engineError,
  hasOnlyKeys,
  isNonEmptyString,
  isRecord,
  type EngineError,
} from "../core/errors";
import {
  asInterfaceId,
  asLinkId,
  asPcId,
  asPortId,
  asSwitchId,
  type InterfaceId,
  type LinkId,
  type PcId,
  type PortId,
  type SwitchId,
} from "../core/ids";
import { err, ok, type Result } from "../core/result";
import {
  createEthernetInterface,
  type AdministrativeState,
  type EthernetInterface,
} from "./ethernet-interface";
import { parseIPv4Address, parseSubnetMask, type IPv4Address, type IPv4SubnetMask } from "./ipv4";

export interface PcTopologyInput {
  readonly type: "pc";
  readonly id: string;
  readonly interfaceId: string;
  readonly mac: string;
  readonly ipv4: string;
  readonly subnetMask: string | number;
  readonly adminState?: AdministrativeState;
}

export interface SwitchPortInput {
  readonly id: string;
  readonly adminState?: AdministrativeState;
}

export interface SwitchTopologyInput {
  readonly type: "switch";
  readonly id: string;
  readonly ports: readonly SwitchPortInput[];
}

export type TopologyDeviceInput = PcTopologyInput | SwitchTopologyInput;

export interface EthernetLinkInput {
  readonly type: "ethernet-link";
  readonly id: string;
  readonly pcId: string;
  readonly pcInterfaceId: string;
  readonly switchId: string;
  readonly switchPortId: string;
  readonly state?: AdministrativeState;
}

export interface TopologyInput {
  readonly engineVersion?: string;
  readonly topologySchemaVersion?: number;
  readonly devices: readonly TopologyDeviceInput[];
  readonly links: readonly EthernetLinkInput[];
}

export interface StaticIPv4Configuration {
  readonly address: IPv4Address;
  readonly subnetMask: IPv4SubnetMask;
}

export interface PcRuntime {
  readonly id: PcId;
  readonly interface: EthernetInterface;
  readonly ipv4: StaticIPv4Configuration;
}

export interface SwitchPortRuntime {
  readonly id: PortId;
  readonly adminState: AdministrativeState;
}

export interface EthernetLinkRuntime {
  readonly id: LinkId;
  readonly pcId: PcId;
  readonly pcInterfaceId: InterfaceId;
  readonly switchId: SwitchId;
  readonly switchPortId: PortId;
  readonly state: AdministrativeState;
}

export interface ValidatedTopology {
  readonly engineVersion: string;
  readonly topologySchemaVersion: number;
  readonly pcs: readonly PcRuntime[];
  readonly switch: {
    readonly id: SwitchId;
    readonly ports: readonly SwitchPortRuntime[];
  };
  readonly links: readonly EthernetLinkRuntime[];
}

export function createDefaultTopology(): TopologyInput {
  return {
    engineVersion: ENGINE_VERSION,
    topologySchemaVersion: TOPOLOGY_SCHEMA_VERSION,
    devices: [
      {
        type: "pc",
        id: "pc-a",
        interfaceId: "pc-a-eth0",
        mac: "02:00:00:00:00:0a",
        ipv4: "192.168.10.10",
        subnetMask: "255.255.255.0",
      },
      {
        type: "pc",
        id: "pc-b",
        interfaceId: "pc-b-eth0",
        mac: "02:00:00:00:00:0b",
        ipv4: "192.168.10.20",
        subnetMask: "255.255.255.0",
      },
      {
        type: "switch",
        id: "switch-1",
        ports: [{ id: "switch-1-port-1" }, { id: "switch-1-port-2" }],
      },
    ],
    links: [
      {
        type: "ethernet-link",
        id: "link-a",
        pcId: "pc-a",
        pcInterfaceId: "pc-a-eth0",
        switchId: "switch-1",
        switchPortId: "switch-1-port-1",
      },
      {
        type: "ethernet-link",
        id: "link-b",
        pcId: "pc-b",
        pcInterfaceId: "pc-b-eth0",
        switchId: "switch-1",
        switchPortId: "switch-1-port-2",
      },
    ],
  };
}

export function validateTopology(input: unknown): Result<ValidatedTopology, EngineError> {
  if (!isRecord(input)) {
    return err(engineError("invalid_topology", "The topology must be an object.", "topology"));
  }

  const unsupportedKey = findUnsupportedTopLevelKey(input);
  if (unsupportedKey) {
    return err(unsupportedTopLevelError(unsupportedKey));
  }
  if (!hasOnlyKeys(input, ["engineVersion", "topologySchemaVersion", "devices", "links"])) {
    return err(
      engineError("invalid_topology", "The MVP topology contains an unknown field.", "topology"),
    );
  }
  if (input.engineVersion !== undefined && input.engineVersion !== ENGINE_VERSION) {
    return err(
      engineError(
        "unsupported_version",
        "The topology uses an unsupported engine version.",
        "topology.engineVersion",
      ),
    );
  }
  if (
    input.topologySchemaVersion !== undefined &&
    input.topologySchemaVersion !== TOPOLOGY_SCHEMA_VERSION
  ) {
    return err(
      engineError(
        "unsupported_version",
        "The topology uses an unsupported schema version.",
        "topology.topologySchemaVersion",
      ),
    );
  }
  if (!Array.isArray(input.devices) || !Array.isArray(input.links)) {
    return err(
      engineError("invalid_topology", "The topology needs devices and links arrays.", "topology"),
    );
  }
  if (input.devices.length !== 3) {
    return err(
      engineError(
        "invalid_topology",
        "The MVP topology must contain exactly two PCs and one switch.",
        "topology.devices",
      ),
    );
  }
  if (input.links.length !== 2) {
    return err(
      engineError(
        "invalid_topology",
        "The MVP topology must contain exactly two Ethernet links.",
        "topology.links",
      ),
    );
  }

  const parsedDevices = parseDevices(input.devices);
  if (!parsedDevices.ok) {
    return parsedDevices;
  }
  const { pcs, switchDevice } = parsedDevices.value;
  const parsedLinks = parseLinks(input.links, pcs, switchDevice);
  if (!parsedLinks.ok) {
    return parsedLinks;
  }

  const pcIds = new Set(pcs.map((pc) => pc.id));
  if (pcIds.size !== 2) {
    return err(engineError("duplicate_identifier", "PC IDs must be unique.", "topology.devices"));
  }
  const macs = new Set(pcs.map((pc) => pc.interface.mac));
  if (macs.size !== 2) {
    return err(
      engineError(
        "duplicate_mac",
        "PC interface MAC addresses must be unique.",
        "topology.devices",
      ),
    );
  }
  const addresses = new Set(pcs.map((pc) => pc.ipv4.address));
  if (addresses.size !== 2) {
    return err(
      engineError("duplicate_ipv4", "PC IPv4 addresses must be unique.", "topology.devices"),
    );
  }

  return ok({
    engineVersion: input.engineVersion ?? ENGINE_VERSION,
    topologySchemaVersion: input.topologySchemaVersion ?? TOPOLOGY_SCHEMA_VERSION,
    pcs,
    switch: switchDevice,
    links: parsedLinks.value,
  });
}

export function canonicalTopology(topology: ValidatedTopology): TopologyInput {
  const devices: TopologyDeviceInput[] = [
    ...[...topology.pcs]
      .sort((left, right) => left.id.localeCompare(right.id))
      .map((pc): PcTopologyInput => ({
        type: "pc",
        id: pc.id,
        interfaceId: pc.interface.id,
        mac: pc.interface.mac,
        ipv4: pc.ipv4.address,
        subnetMask: pc.ipv4.subnetMask.value,
        ...(pc.interface.adminState === "down" ? { adminState: "down" } : {}),
      })),
    {
      type: "switch",
      id: topology.switch.id,
      ports: [...topology.switch.ports]
        .sort((left, right) => left.id.localeCompare(right.id))
        .map((port) => ({
          id: port.id,
          ...(port.adminState === "down" ? { adminState: "down" } : {}),
        })),
    },
  ];

  return {
    engineVersion: topology.engineVersion,
    topologySchemaVersion: topology.topologySchemaVersion,
    devices,
    links: [...topology.links]
      .sort((left, right) => left.id.localeCompare(right.id))
      .map((link): EthernetLinkInput => ({
        type: "ethernet-link",
        id: link.id,
        pcId: link.pcId,
        pcInterfaceId: link.pcInterfaceId,
        switchId: link.switchId,
        switchPortId: link.switchPortId,
        ...(link.state === "down" ? { state: "down" } : {}),
      })),
  };
}

function parseDevices(
  devices: readonly unknown[],
): Result<
  { readonly pcs: readonly PcRuntime[]; readonly switchDevice: ValidatedTopology["switch"] },
  EngineError
> {
  const pcs: PcRuntime[] = [];
  let switchDevice: ValidatedTopology["switch"] | undefined;
  const identifiers = new Set<string>();

  for (const [index, rawDevice] of devices.entries()) {
    if (!isRecord(rawDevice) || typeof rawDevice.type !== "string") {
      return err(
        engineError(
          "invalid_topology",
          "Every device needs a type and ID.",
          `topology.devices[${index}]`,
        ),
      );
    }
    if (rawDevice.type === "pc") {
      const pcResult = parsePc(rawDevice, index);
      if (!pcResult.ok) {
        return pcResult;
      }
      if (identifiers.has(pcResult.value.id)) {
        return err(
          engineError(
            "duplicate_identifier",
            "Device IDs must be unique.",
            `topology.devices[${index}].id`,
          ),
        );
      }
      identifiers.add(pcResult.value.id);
      pcs.push(pcResult.value);
      continue;
    }
    if (rawDevice.type === "switch") {
      if (switchDevice) {
        return err(
          engineError(
            "invalid_topology",
            "The MVP topology must contain one switch.",
            `topology.devices[${index}]`,
          ),
        );
      }
      const switchResult = parseSwitch(rawDevice, index);
      if (!switchResult.ok) {
        return switchResult;
      }
      if (identifiers.has(switchResult.value.id)) {
        return err(
          engineError(
            "duplicate_identifier",
            "Device IDs must be unique.",
            `topology.devices[${index}].id`,
          ),
        );
      }
      identifiers.add(switchResult.value.id);
      switchDevice = switchResult.value;
      continue;
    }
    return err(unsupportedDeviceError(rawDevice.type, `topology.devices[${index}].type`));
  }

  if (pcs.length !== 2 || !switchDevice) {
    return err(
      engineError(
        "invalid_topology",
        "The MVP topology must contain exactly two PCs and one switch.",
        "topology.devices",
      ),
    );
  }

  return ok({ pcs, switchDevice });
}

function parsePc(
  rawDevice: Record<string, unknown>,
  index: number,
): Result<PcRuntime, EngineError> {
  if ("gateway" in rawDevice || "defaultGateway" in rawDevice) {
    return err(
      engineError(
        "unsupported_gateway",
        "The MVP does not support default gateways.",
        `topology.devices[${index}]`,
      ),
    );
  }
  if ("routes" in rawDevice) {
    return err(
      engineError(
        "unsupported_route",
        "The MVP does not support route tables.",
        `topology.devices[${index}]`,
      ),
    );
  }
  if (
    !hasOnlyKeys(rawDevice, [
      "type",
      "id",
      "interfaceId",
      "mac",
      "ipv4",
      "subnetMask",
      "adminState",
    ])
  ) {
    return err(
      engineError(
        "invalid_topology",
        "A PC contains an unsupported field.",
        `topology.devices[${index}]`,
      ),
    );
  }
  if (
    typeof rawDevice.id !== "string" ||
    typeof rawDevice.interfaceId !== "string" ||
    typeof rawDevice.mac !== "string" ||
    typeof rawDevice.ipv4 !== "string" ||
    (typeof rawDevice.subnetMask !== "string" && typeof rawDevice.subnetMask !== "number")
  ) {
    return err(
      engineError(
        "invalid_topology",
        "A PC needs interface, MAC, IPv4, and subnet mask values.",
        `topology.devices[${index}]`,
      ),
    );
  }
  if (!isNonEmptyString(rawDevice.id) || !isNonEmptyString(rawDevice.interfaceId)) {
    return err(
      engineError(
        "invalid_identifier",
        "PC and interface IDs cannot be empty.",
        `topology.devices[${index}]`,
      ),
    );
  }

  const adminState = readState(rawDevice.adminState);
  if (rawDevice.adminState !== undefined && !adminState) {
    return err(
      engineError(
        "invalid_input",
        "PC interface state must be up or down.",
        `topology.devices[${index}].adminState`,
      ),
    );
  }
  const interfaceResult = createEthernetInterface({
    id: rawDevice.interfaceId,
    mac: rawDevice.mac,
    adminState: adminState ?? "up",
    linkState: "up",
  });
  if (!interfaceResult.ok) {
    return interfaceResult;
  }
  const addressResult = parseIPv4Address(rawDevice.ipv4);
  const maskResult = parseSubnetMask(rawDevice.subnetMask);
  if (!addressResult.ok) {
    return addressResult;
  }
  if (!maskResult.ok) {
    return maskResult;
  }

  return ok({
    id: asPcId(rawDevice.id),
    interface: interfaceResult.value,
    ipv4: { address: addressResult.value, subnetMask: maskResult.value },
  });
}

function parseSwitch(
  rawDevice: Record<string, unknown>,
  index: number,
): Result<ValidatedTopology["switch"], EngineError> {
  if (!hasOnlyKeys(rawDevice, ["type", "id", "ports"])) {
    return err(
      engineError(
        "invalid_topology",
        "A switch contains an unsupported field.",
        `topology.devices[${index}]`,
      ),
    );
  }
  if (
    typeof rawDevice.id !== "string" ||
    !isNonEmptyString(rawDevice.id) ||
    !Array.isArray(rawDevice.ports)
  ) {
    return err(
      engineError(
        "invalid_topology",
        "A switch needs an ID and ports array.",
        `topology.devices[${index}]`,
      ),
    );
  }
  if (rawDevice.ports.length !== 2) {
    return err(
      engineError(
        "invalid_topology",
        "The MVP switch must contain exactly two ports.",
        `topology.devices[${index}].ports`,
      ),
    );
  }

  const ports: SwitchPortRuntime[] = [];
  const ids = new Set<string>();
  for (const [portIndex, rawPort] of rawDevice.ports.entries()) {
    if (
      !isRecord(rawPort) ||
      !hasOnlyKeys(rawPort, ["id", "adminState"]) ||
      typeof rawPort.id !== "string"
    ) {
      return err(
        engineError(
          "invalid_topology",
          "Each switch port needs an ID and optional state.",
          `topology.devices[${index}].ports[${portIndex}]`,
        ),
      );
    }
    if (!isNonEmptyString(rawPort.id) || ids.has(rawPort.id)) {
      return err(
        engineError(
          "duplicate_identifier",
          "Switch port IDs must be unique and non-empty.",
          `topology.devices[${index}].ports[${portIndex}].id`,
        ),
      );
    }
    const adminState = readState(rawPort.adminState);
    if (rawPort.adminState !== undefined && !adminState) {
      return err(
        engineError(
          "invalid_input",
          "Switch port state must be up or down.",
          `topology.devices[${index}].ports[${portIndex}].adminState`,
        ),
      );
    }
    ids.add(rawPort.id);
    ports.push({ id: asPortId(rawPort.id), adminState: adminState ?? "up" });
  }

  return ok({ id: asSwitchId(rawDevice.id), ports });
}

function parseLinks(
  links: readonly unknown[],
  pcs: readonly PcRuntime[],
  switchDevice: ValidatedTopology["switch"],
): Result<readonly EthernetLinkRuntime[], EngineError> {
  const pcMap = new Map(pcs.map((pc) => [pc.id, pc]));
  const portIds = new Set(switchDevice.ports.map((port) => port.id));
  const linkedPcs = new Set<PcId>();
  const linkedPorts = new Set<PortId>();
  const linkIds = new Set<string>();
  const result: EthernetLinkRuntime[] = [];

  for (const [index, rawLink] of links.entries()) {
    if (
      !isRecord(rawLink) ||
      !hasOnlyKeys(rawLink, [
        "type",
        "id",
        "pcId",
        "pcInterfaceId",
        "switchId",
        "switchPortId",
        "state",
      ])
    ) {
      return err(
        engineError(
          "invalid_link",
          "An Ethernet link contains an unsupported field.",
          `topology.links[${index}]`,
        ),
      );
    }
    if (
      rawLink.type !== "ethernet-link" ||
      typeof rawLink.id !== "string" ||
      typeof rawLink.pcId !== "string" ||
      typeof rawLink.pcInterfaceId !== "string" ||
      typeof rawLink.switchId !== "string" ||
      typeof rawLink.switchPortId !== "string" ||
      !isNonEmptyString(rawLink.id) ||
      !isNonEmptyString(rawLink.pcId) ||
      !isNonEmptyString(rawLink.pcInterfaceId) ||
      !isNonEmptyString(rawLink.switchId) ||
      !isNonEmptyString(rawLink.switchPortId)
    ) {
      return err(
        engineError(
          "invalid_link",
          "An Ethernet link has incomplete endpoint fields.",
          `topology.links[${index}]`,
        ),
      );
    }
    const state = readState(rawLink.state);
    if (rawLink.state !== undefined && !state) {
      return err(
        engineError(
          "invalid_link",
          "Link state must be up or down.",
          `topology.links[${index}].state`,
        ),
      );
    }
    const pcId = asPcId(rawLink.pcId);
    const portId = asPortId(rawLink.switchPortId);
    const pc = pcMap.get(pcId);
    if (!pc) {
      return err(
        engineError(
          "unknown_device",
          "Each link must connect a known PC.",
          `topology.links[${index}].pcId`,
        ),
      );
    }
    if (rawLink.switchId !== switchDevice.id) {
      return err(
        engineError(
          "unknown_device",
          "Each link must connect to the single MVP switch.",
          `topology.links[${index}].switchId`,
        ),
      );
    }
    if (pc.interface.id !== rawLink.pcInterfaceId) {
      return err(
        engineError(
          "unknown_interface",
          "A link must use the PC's modeled Ethernet interface.",
          `topology.links[${index}].pcInterfaceId`,
        ),
      );
    }
    if (!portIds.has(portId)) {
      return err(
        engineError(
          "unknown_port",
          "A link must use a declared switch port.",
          `topology.links[${index}].switchPortId`,
        ),
      );
    }
    if (linkIds.has(rawLink.id) || linkedPcs.has(pcId) || linkedPorts.has(portId)) {
      return err(
        engineError(
          "duplicate_identifier",
          "Each PC, switch port, and link must be connected once.",
          `topology.links[${index}]`,
        ),
      );
    }
    linkIds.add(rawLink.id);
    linkedPcs.add(pcId);
    linkedPorts.add(portId);
    result.push({
      id: asLinkId(rawLink.id),
      pcId,
      pcInterfaceId: asInterfaceId(rawLink.pcInterfaceId),
      switchId: switchDevice.id,
      switchPortId: portId,
      state: state ?? "up",
    });
  }

  if (linkedPcs.size !== 2 || linkedPorts.size !== 2) {
    return err(
      engineError(
        "invalid_topology",
        "Both PCs and both switch ports need one Ethernet link.",
        "topology.links",
      ),
    );
  }

  return ok(result);
}

function readState(value: unknown): AdministrativeState | undefined {
  return value === "up" || value === "down" ? value : undefined;
}

function findUnsupportedTopLevelKey(input: Record<string, unknown>): string | undefined {
  for (const key of ["routers", "routes", "gateways", "vlans", "trunks"]) {
    if (key in input) {
      return key;
    }
  }
  return undefined;
}

function unsupportedTopLevelError(key: string): EngineError {
  if (key === "vlans" || key === "trunks") {
    return engineError("unsupported_vlan", `The MVP does not support ${key}.`, `topology.${key}`);
  }
  if (key === "routers") {
    return engineError(
      "unsupported_router",
      "The MVP does not support routers.",
      "topology.routers",
    );
  }
  if (key === "gateways") {
    return engineError(
      "unsupported_gateway",
      "The MVP does not support default gateways.",
      "topology.gateways",
    );
  }
  return engineError(
    "unsupported_route",
    "The MVP does not support route tables.",
    "topology.routes",
  );
}

function unsupportedDeviceError(type: string, path: string): EngineError {
  if (type === "router") {
    return engineError("unsupported_router", "The MVP does not support routers.", path);
  }
  if (type === "vlan" || type === "trunk") {
    return engineError("unsupported_vlan", "The MVP does not support VLAN or trunk devices.", path);
  }
  return engineError("unsupported_device", `The MVP does not support device type ${type}.`, path);
}

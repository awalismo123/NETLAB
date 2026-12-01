import { engineError, isNonEmptyString, isRecord, type EngineError } from "../core/errors";
import { err, ok, type Result } from "../core/result";
import { asInterfaceId, type InterfaceId } from "../core/ids";
import { isUnicastMac, parseMacAddress, type MacAddress } from "./mac";

export type AdministrativeState = "up" | "down";

export interface EthernetInterfaceInput {
  readonly id: string;
  readonly mac: string;
  readonly adminState?: AdministrativeState;
  readonly linkState?: AdministrativeState;
}

export interface EthernetInterface {
  readonly id: InterfaceId;
  readonly mac: MacAddress;
  readonly adminState: AdministrativeState;
  readonly linkState: AdministrativeState;
}

export function createEthernetInterface(
  input: EthernetInterfaceInput,
): Result<EthernetInterface, EngineError> {
  if (!isRecord(input) || !isNonEmptyString(input.id)) {
    return err(
      engineError("invalid_identifier", "An Ethernet interface needs a stable ID.", "interface.id"),
    );
  }

  const macResult = parseMacAddress(input.mac);
  if (!macResult.ok) {
    return macResult;
  }
  if (!isUnicastMac(macResult.value)) {
    return err(
      engineError(
        "invalid_mac",
        "An Ethernet interface must use a unicast MAC address.",
        "interface.mac",
      ),
    );
  }

  const adminState = input.adminState ?? "up";
  const linkState = input.linkState ?? "up";
  if (!isAdministrativeState(adminState) || !isAdministrativeState(linkState)) {
    return err(
      engineError("invalid_input", "Interface state must be up or down.", "interface.state"),
    );
  }

  return ok({
    id: asInterfaceId(input.id),
    mac: macResult.value,
    adminState,
    linkState,
  });
}

export function isInterfaceAvailable(networkInterface: EthernetInterface): boolean {
  return networkInterface.adminState === "up" && networkInterface.linkState === "up";
}

function isAdministrativeState(value: string): value is AdministrativeState {
  return value === "up" || value === "down";
}

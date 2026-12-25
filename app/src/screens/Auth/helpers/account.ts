import {
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";
import { Destination, type Account } from "@yellow-trip/contract/schemas";
import { api } from "../../../api/client";
export function destination(
  input: string,
  region?: CountryCode,
): Account | undefined {
  const raw = input.trim();
  if (!region) {
    const result = Destination.safeParse({
      channel: "email",
      address: raw.toLowerCase(),
    });
    return result.success ? result.data : undefined;
  }
  if (!/^[0-9 ()-]+$/.test(raw)) return;
  const phone = parsePhoneNumberFromString(raw, {
    defaultCountry: region,
    extract: false,
  });
  if (phone?.isValid() && (!phone.country || phone.country === region))
    return { channel: "sms", address: phone.number };
}
export type CodeRequest = {
  account: Account;
  deadline: number;
  challengeId: string;
};
const last = new Map<string, CodeRequest>();
export function remaining(request: CodeRequest) {
  return Math.max(0, Math.ceil((request.deadline - Date.now()) / 1000));
}
export async function requestCode(account: Account) {
  for (const [address, previous] of last)
    if (!remaining(previous)) last.delete(address);
  const cached = last.get(account.address);
  if (cached && remaining(cached)) return cached;
  const { challengeId, retryAfter } = await api.code(account);
  const request = {
    account,
    challengeId,
    deadline: Date.now() + retryAfter * 1000,
  };
  last.set(account.address, request);
  return request;
}
export function forgetCode(request: CodeRequest) {
  last.delete(request.account.address);
}
export function mask({ channel, address }: Account) {
  if (channel === "email") {
    const [name, host] = address.split("@");
    return name.slice(0, Math.min(2, name.length - 1)) + "***@" + host;
  }
  const number = parsePhoneNumberFromString(address)!;
  return (
    "+" +
    number.countryCallingCode +
    " " +
    number.nationalNumber.slice(0, 2) +
    " *** " +
    number.nationalNumber.slice(-3)
  );
}

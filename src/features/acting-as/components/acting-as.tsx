import { listActingOptions } from "../server/service";
import { ActingAsBar } from "./acting-as-bar";

export async function ActingAs() {
  let options;
  try {
    options = await listActingOptions();
  } catch {
    return null;
  }
  return <ActingAsBar {...options} />;
}

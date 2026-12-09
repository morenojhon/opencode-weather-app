import type { Config, Unit } from "../types/Config.ts";
import type { Prompter } from "../presentation/input.ts";
import { setUnit as saveUnit } from "../storage/settingsStorage.ts";
import { renderSettingsMenu } from "../presentation/menu.ts";
import { showError, showSuccess } from "../presentation/output.ts";
import { cyan } from "../utils/colors.ts";
import { unitLabel } from "../utils/format.ts";

export async function setUnit(prompter: Prompter, config: Config): Promise<Config> {
  console.log(renderSettingsMenu(config.unit));
  const answer = (await prompter.ask(cyan("  Nueva unidad (Enter para cancelar): ")))?.trim();
  if (answer === "1" || answer === "2") {
    const unit: Unit = answer === "1" ? "c" : "f";
    const updated = await saveUnit(unit);
    showSuccess(`Unidad establecida en ${unitLabel(unit)}.`);
    return updated;
  }
  if (answer) {
    showError("Opción inválida.");
  }
  return config;
}

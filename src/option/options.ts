import "@awesome.me/webawesome/dist/styles/themes/default.css";
import "@awesome.me/webawesome/dist/components/button/button.js";
import "@awesome.me/webawesome/dist/components/switch/switch.js";
import "@awesome.me/webawesome/dist/components/tab/tab.js"
import "@awesome.me/webawesome/dist/components/tab-group/tab-group.js"
import "@awesome.me/webawesome/dist/components/tab-panel/tab-panel.js"
import "@awesome.me/webawesome/dist/components/icon/icon.js"
import "@awesome.me/webawesome/dist/components/select/select.js"
import "@awesome.me/webawesome/dist/components/option/option.js"
import "@awesome.me/webawesome/dist/components/tooltip/tooltip.js"

import { getChromeConfig, playButtonCheckChangeAudio } from "./util";

async function init() {
    // 开关控件
    const settingSwitches = document.getElementsByClassName("settingSwitch");
    for (const switchElement of settingSwitches) {
        const targetSettingKey = switchElement.getAttribute("settingKey")!;
        getChromeConfig<boolean>(targetSettingKey, false).then(isChecked => {
            (switchElement as HTMLInputElement).checked = isChecked;
        });
        switchElement.addEventListener("change", () => {
            chrome.storage.local.set({ [targetSettingKey]: (switchElement as HTMLInputElement).checked });
            playButtonCheckChangeAudio((switchElement as HTMLInputElement).checked);
        });
    }
    //select控件
    const settingSelects = document.getElementsByClassName("settingSelect");
    for (const selectElement of settingSelects) {
        const targetSettingKey = selectElement.getAttribute("settingKey")!;
        getChromeConfig<string>(targetSettingKey, "unset").then(result => {
            (selectElement as HTMLSelectElement).value = result;
        });
        selectElement.addEventListener("change", () => {
            chrome.storage.local.set({ [targetSettingKey]: (selectElement as HTMLSelectElement).value });
            playButtonCheckChangeAudio((selectElement as HTMLSelectElement).value !== "unset");
        });
    }
}
init();
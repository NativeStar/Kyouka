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
import "@awesome.me/webawesome/dist/components/callout/callout.js"
import "@awesome.me/webawesome/dist/components/divider/divider.js"
import "@awesome.me/webawesome/dist/components/input/input.js";

import "./components/userScriptItem";
import { DefaultExtensionConfig, VERSION_CODE } from "../types";
import { getChromeConfig, playButtonCheckChangeAudio, playEffectAudio } from "./util";
import { UserScriptManager } from "./userScript/manager";
import type WaButton from "@awesome.me/webawesome/dist/components/button/button.js";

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
    // 用户脚本列表
    const userScriptListElement = document.getElementById("userScriptList")! as HTMLDivElement;
    const userScripts = await UserScriptManager.listUserScripts();
    for (const userScript of userScripts) {
        const userScriptItem = document.createElement("user-script-list-item");
        userScriptItem.setAttribute("scriptName", userScript.name);
        userScriptItem.setAttribute("scriptDescription", userScript.description)
        userScriptItem.setAttribute("scriptId", userScript.id)
        userScriptItem.setAttribute("scriptVersion", userScript.versionName);
        userScriptItem.setAttribute("scriptVersionCode", userScript.versionCode.toString())
        userScriptItem.setAttribute("scriptEnabled", userScript.enabled.toString())
        userScriptListElement.append(userScriptItem);
    }
    //导入脚本按钮
    const importScriptButton = document.getElementById("importScriptButton") as WaButton
    importScriptButton.addEventListener("click", async () => {
        if (!("showOpenFilePicker" in window)) {
            alert("当前浏览器不支持showOpenFilePicker")
            return
        }
        if (!await UserScriptManager.isChromeUserScriptEnabled()) {
            alert('请先在Chrome中启用"允许用户脚本"功能');
            return
        }
        try {
            const pickFile = await showOpenFilePicker()
            if (pickFile.length === 0) {
                return
            } else if (pickFile.length > 1) {
                alert("请仅选择一个文件")
                return
            }
            const targetFile = pickFile[0];
            if (!targetFile) return
            importScriptButton.loading = true
            const file = await targetFile.getFile()
            if (!file.name.endsWith(".js")) {
                alert("请选择一个js文件\nts mjs等格式也是不支持的");
                importScriptButton.loading = false
                return
            }
            const fileText = await file.text()
            const scriptMetadata = await UserScriptManager.parseRawUserScriptCode(fileText);
            if (!scriptMetadata) {
                importScriptButton.loading = false
                if (confirm("所选脚本不是有效的Kyouka UserScript\n详情请参考官网脚本教程\n是否需要打开相关教程?")) {
                    open("https://github.com/NativeStar/Kyouka/blob/master/userScriptDoc.md", "_blank")
                }
                return
            }
            const isScriptInstalled = await UserScriptManager.isInstalled(scriptMetadata.id);
            if (!confirm(`确定${isScriptInstalled ? "更新" : "安装"}此脚本?\n脚本名: ${scriptMetadata.name}\n描述: ${scriptMetadata.description}\n脚本版本: ${scriptMetadata.versionName}(${scriptMetadata.versionCode})`)) {
                importScriptButton.loading = false
                return
            }
            if (isScriptInstalled) {
                const oldScriptData = await UserScriptManager.getInstalledScriptData(scriptMetadata.id)
                if (oldScriptData) {
                    if (oldScriptData.versionCode > scriptMetadata.versionCode) {
                        //降级警告
                        if (!confirm("警告:所选脚本版本号低于当前已安装的版本\n降级可能导致脚本功能出现异常\n确定继续?")) {
                            importScriptButton.loading = false
                            return
                        }
                    }
                }
            }
            await UserScriptManager.installUserScript(fileText, scriptMetadata, isScriptInstalled)
            if (isScriptInstalled) {
                // 更新 修改外显
                const targetScriptElement = document.querySelector(`user-script-list-item[scriptid="${scriptMetadata.id}"]`);
                if (targetScriptElement) {
                    targetScriptElement.setAttribute("scriptName", scriptMetadata.name);
                    targetScriptElement.setAttribute("scriptDescription", scriptMetadata.description)
                    targetScriptElement.setAttribute("scriptVersion", scriptMetadata.versionName);
                    targetScriptElement.setAttribute("scriptVersionCode", scriptMetadata.versionCode.toString())
                }
            } else {
                //添加 创建新外显
                const userScriptItem = document.createElement("user-script-list-item");
                userScriptItem.setAttribute("scriptName", scriptMetadata.name);
                userScriptItem.setAttribute("scriptDescription", scriptMetadata.description)
                userScriptItem.setAttribute("scriptId", scriptMetadata.id)
                userScriptItem.setAttribute("scriptVersion", scriptMetadata.versionName);
                userScriptItem.setAttribute("scriptVersionCode", scriptMetadata.versionCode.toString())
                userScriptItem.setAttribute("scriptEnabled", "true")
                userScriptListElement.append(userScriptItem);

            }
        } catch (e) {
            if ((e as Error).message.includes("The user aborted a request.")) return
            console.error(e);
            alert("发生异常 详见控制台")
        } finally {
            importScriptButton.loading = false
        }
    });
    // 检查用户脚本是否允许
    UserScriptManager.isChromeUserScriptEnabled().then(async (isEnabled) => {
        if (!isEnabled) {
            document.getElementById("userScriptList")!.style.display = "none";
            document.getElementById("enableChromeUserScriptTip")!.hidden = false
            document.getElementById("importScriptButton")!.hidden = true
        }
    });
    // 版本号文本
    document.getElementById("versionElement")!.textContent = chrome.runtime.getManifest().version
    // 检查更新按钮
    const checkUpdateButton = document.getElementById("checkUpdateButton") as WaButton
    checkUpdateButton.addEventListener("click", async () => {
        checkUpdateButton.loading = true
        try {
            const rawResp = await fetch("https://raw.githubusercontent.com/NativeStar/Kyouka/master/update.json", { cache: "no-store" })
            const updateJson = await rawResp.json()
            if (updateJson.versionCode > VERSION_CODE) {
                open("https://github.com/NativeStar/Kyouka/releases", "_blank")
            } else {
                alert("当前已经是最新版本")
            }
        } catch (error) {
            alert("检查更新失败 请检查网络\n确保浏览器能够连接到Github")
        } finally {
            checkUpdateButton.loading = false
        }
    });
    // 位置模拟配置显示初始化
    (async () => {
        const inputsList = document.getElementsByClassName("mockLocationConfigInput")
        const mockLocationConfig = await getChromeConfig<typeof DefaultExtensionConfig.mockLocationConfig>("mockLocationConfig", {
            latitude: 0,
            longitude: 0,
            altitude: null,
            accuracy: 100,
            altitudeAccuracy: null,
            heading: null,
            speed: null
        }, true);
        for (let element of inputsList) {
            const cfgKey = element.getAttribute("cfg");
            if (!cfgKey || !(cfgKey in mockLocationConfig)) continue
            const cfgValue = mockLocationConfig[cfgKey as keyof typeof mockLocationConfig]
            if (cfgValue == null) continue
            (element as HTMLInputElement).value = cfgValue.toString()
        }
    })();
    // 位置模拟配置保存
    document.getElementById("saveLocationMockConfig")!.addEventListener("click", () => {
        const inputsList = document.getElementsByClassName("mockLocationConfigInput")
        const tempMockLocationConfig: typeof DefaultExtensionConfig.mockLocationConfig = {
            latitude: 0,
            longitude: 0,
            altitude: null,
            accuracy: 100,
            altitudeAccuracy: null,
            heading: null,
            speed: null
        };
        for (let element of inputsList) {
            const cfgKey = element.getAttribute("cfg");
            if (!cfgKey || !(cfgKey in tempMockLocationConfig)) continue
            const cfgValue = (element as HTMLInputElement).value
            if (cfgValue === null || cfgValue === "") {
                (tempMockLocationConfig[cfgKey as keyof typeof tempMockLocationConfig] as number | null) = null
            } else {
                (tempMockLocationConfig[cfgKey as keyof typeof tempMockLocationConfig] as number | null) = parseFloat(cfgValue)
            }
        }
        chrome.storage.local.set({ ["mockLocationConfig"]: tempMockLocationConfig });
        playEffectAudio()
        alert("保存成功")
    })
}
init();
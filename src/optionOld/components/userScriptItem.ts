import type { UserScriptPersist } from "../../types";
// TODO 网站缓存清理功能
export class UserScriptItem extends HTMLElement {
    private scriptNameText: HTMLSpanElement | null = null;
    private scriptEnableStateChangeButton: HTMLButtonElement | null = null;
    constructor() {
        super();
    }
    connectedCallback() {
        const container = document.createElement("div");
        container.style.display = "flex";
        container.style.flexDirection = "row"
        const scriptName = this.getAttribute("scriptName")!;
        const scriptVersion = this.getAttribute("scriptVersion")!;
        const scriptDescription = this.getAttribute("scriptDescription")!;
        const scriptEnabled = this.getAttribute("scriptEnabled") === "true";
        const scriptNameElement = document.createElement("span");
        const scriptDescriptionElement = document.createElement("span");
        this.scriptNameText = scriptNameElement;
        scriptNameElement.textContent = `${scriptName} ${scriptVersion}`;
        scriptDescriptionElement.textContent = scriptDescription;
        scriptDescriptionElement.style.marginLeft = "1.5%"
        scriptNameElement.style.fontWeight = "bold";
        if (!scriptEnabled) {
            scriptNameElement.style.color = "red";
        }
        const unregisterButton = document.createElement("button");
        unregisterButton.textContent = "删除";
        unregisterButton.addEventListener("click", () => this.unregisterSelfScript());
        unregisterButton.style.marginLeft = "auto";
        const enableStateChangeButton = document.createElement("button");
        this.scriptEnableStateChangeButton = enableStateChangeButton;
        enableStateChangeButton.textContent = scriptEnabled ? "禁用" : "启用";
        enableStateChangeButton.addEventListener("click", () => this.changeEnableState());
        enableStateChangeButton.style.marginLeft = "auto";
        container.style.margin = "0.5%";
        container.append(scriptNameElement, scriptDescriptionElement, enableStateChangeButton, unregisterButton);
        this.append(container);
    }
    private async unregisterSelfScript() {
        const scriptId = this.getAttribute("scriptId")!;
        await chrome.userScripts.unregister({
            ids: [scriptId]
        })
        chrome.storage.local.get(["userScripts"], result => {
            const userScripts = result.userScripts;
            if (userScripts) {
                const newUserScripts = (userScripts as UserScriptPersist[]).filter(userScript => userScript.id !== scriptId);
                chrome.storage.local.set({ userScripts: newUserScripts });
            }
        })
        this.remove();
    }
    private async changeEnableState() {
        const scriptId = this.getAttribute("scriptId")!;
        const scriptEnabled = this.getAttribute("scriptEnabled") === "true";
        if (scriptEnabled) {
            await chrome.userScripts.unregister({
                ids: [scriptId]
            })
        } else {
            const rawUserScripts = await chrome.storage.local.get(["userScripts"]);
            if (rawUserScripts.userScripts) {
                const targetUserScript = (rawUserScripts.userScripts as UserScriptPersist[]).find(userScript => userScript.id === scriptId);
                if (targetUserScript) {
                    await chrome.userScripts.register([{
                        id: targetUserScript.id,
                        world: "MAIN",
                        js: [{ code: targetUserScript.code }],
                        runAt: "document_end",
                        matches: targetUserScript.scope
                    }])
                }
            }
        }
        chrome.storage.local.get(["userScripts"], result => {
            const userScripts = result.userScripts;
            if (userScripts) {
                const newUserScripts = (userScripts as UserScriptPersist[]).map(userScript => {
                    if (userScript.id === scriptId) {
                        userScript.enabled = !userScript.enabled;
                    }
                    return userScript;
                })
                console.log(newUserScripts);
                chrome.storage.local.set({ userScripts: newUserScripts });
            }
        })
        this.setAttribute("scriptEnabled", (!scriptEnabled).toString());
        if (this.scriptNameText && this.scriptEnableStateChangeButton) {
            this.scriptNameText.style.color = scriptEnabled ? "red" : "black";
            this.scriptEnableStateChangeButton.textContent = scriptEnabled ? "启用" : "禁用";
        }
    }
}
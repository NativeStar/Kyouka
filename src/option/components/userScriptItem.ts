import type { WaSwitch, WaToast } from "@awesome.me/webawesome/dist/ssr/all.js";
import { UserScriptManager } from "../userScript/manager";
import { playEffectAudio, showConfirm } from "../util";

export class UserScriptListItem extends HTMLElement {
    private scriptName: string = "";
    private scriptDescription: string = "";
    private scriptId: string = "";
    private scriptEnabled: boolean = false;
    private scriptVersionName: string = "";
    private scriptVersionCode: number = 0;
    private scriptSwitchElement: WaSwitch | null = null;
    private scriptNameElement: HTMLSpanElement | null = null;
    private scriptDescriptionElement: HTMLSpanElement | null = null;
    private scriptVersionElement: HTMLSpanElement | null = null;

    constructor() {
        super();
    }
    connectedCallback() {
        this.scriptName = this.getAttribute("scriptName")!;
        this.scriptDescription = this.getAttribute("scriptDescription")!;
        this.scriptId = this.getAttribute("scriptId")!;
        this.scriptEnabled = this.getAttribute("scriptEnabled") === "true";
        this.scriptVersionName = this.getAttribute("scriptVersion")!;
        this.scriptVersionCode = parseInt(this.getAttribute("scriptVersionCode")!);
        const container = document.createElement("div");
        container.style.display = "flex";
        container.style.flexDirection = "row";
        container.style.alignItems = "center";
        // 开关
        const scriptSwitch: WaSwitch = document.createElement("wa-switch");
        this.scriptSwitchElement = scriptSwitch;
        scriptSwitch.checked = this.scriptEnabled;
        scriptSwitch.addEventListener("change", async () => {
            scriptSwitch.disabled = true;
            await UserScriptManager[scriptSwitch.checked ? "enableUserScript" : "disableUserScript"](this.scriptId);
            scriptSwitch.disabled = false;
            playEffectAudio()
        });
        // 脚本名
        const scriptNameElement = document.createElement("strong");
        this.scriptNameElement = scriptNameElement;
        // 固定长度
        scriptNameElement.style.overflow = "ellipsis";
        scriptNameElement.style.width = "16%";
        scriptNameElement.textContent = this.scriptName;
        // 脚本版本
        const scriptVersionElement = document.createElement("span");
        this.scriptVersionElement = scriptVersionElement;
        scriptVersionElement.textContent = `${this.scriptVersionName}(${this.scriptVersionCode})`;
        scriptVersionElement.style.overflow = "ellipsis";
        scriptVersionElement.style.width = "6%";
        // 脚本描述
        const scriptDescriptionElement = document.createElement("span");
        this.scriptDescriptionElement = scriptDescriptionElement;
        scriptDescriptionElement.textContent = this.scriptDescription;
        scriptDescriptionElement.style.overflow = "ellipsis";
        scriptDescriptionElement.style.width = "70%";
        // 删除按钮
        const deleteButton = document.createElement("wa-button");
        deleteButton.setAttribute("variant", "danger");
        deleteButton.setAttribute("appearance", "outlined");
        //删除按钮里边的图形
        const deleteButtonIcon = document.createElement("wa-icon");
        deleteButtonIcon.setAttribute("name", "trash");
        deleteButtonIcon.setAttribute("size", "small");
        deleteButton.addEventListener("click", async () => {
            if (!await showConfirm(`确定删除"${this.scriptName}" ?`)) {
                return;
            }
            deleteButton.loading = true;
            await UserScriptManager.deleteUserScript(this.scriptId);
            this.remove();
            playEffectAudio()
            const toast = document.getElementById("waToast")! as WaToast
            toast.create("删除成功", {
                icon: "check",
                variant: "success",
                size: "s",
                duration: 5000
            })
        });
        deleteButton.append(deleteButtonIcon);
        // 分割线
        const dividerElement = document.createElement("wa-divider");
        // 合成
        container.append(scriptSwitch, scriptNameElement, scriptVersionElement, scriptDescriptionElement, deleteButton);
        this.append(container, dividerElement);
    }
    static get observedAttributes() {
        return [
            "scriptname",
            "scriptdescription",
            "scriptenabled",
            "scriptversion",
            "scriptversioncode"
        ];
    }
    attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
        if (oldValue === newValue) return
        switch (name) {
            case "scriptname":
                this.scriptName = newValue!;
                if (this.scriptNameElement) {
                    this.scriptNameElement.textContent = this.scriptName;
                }
                break;
            case "scriptdescription":
                this.scriptDescription = newValue!;
                if (this.scriptDescriptionElement) {
                    this.scriptDescriptionElement.textContent = this.scriptDescription;
                }
                break;
            case "scriptenabled":
                this.scriptEnabled = newValue === "true";
                if (this.scriptSwitchElement) {
                    this.scriptSwitchElement.checked = this.scriptEnabled;
                }
                break;
            case "scriptversion":
                this.scriptVersionName = newValue!;
                if (this.scriptVersionElement) {
                    this.scriptVersionElement.textContent = `${this.scriptVersionName}(${this.scriptVersionCode})`;
                }
                break
            case "scriptversioncode":
                this.scriptVersionCode = parseInt(newValue!);
                if (this.scriptVersionElement) {
                    this.scriptVersionElement.textContent = `${this.scriptVersionName}(${this.scriptVersionCode})`;
                }
                break
        }
    }
}
if (!customElements.get("user-script-list-item")) {
    customElements.define("user-script-list-item", UserScriptListItem);
}
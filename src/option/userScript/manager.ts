import type { UserScriptMetadata, UserScriptPersist } from "../../types"
import { parseRawUserScript } from "./parser"
import { wrapperUserScript } from "./wrapper";
export class UserScriptManager {
    static async isChromeUserScriptEnabled() {
        try {
            await chrome.userScripts.getScripts();
            return true;
        } catch (error) {
            return false;
        }
    }
    /**
     * 获取扩展storage存储的脚本列表
     * @returns 
     */
    private static async listStorageScripts(): Promise<UserScriptPersist[]> {
        try {
            const storageAllKeys = await chrome.storage.local.getKeys();
            const userScriptKeys = storageAllKeys.filter(key => key.startsWith("userScript:"));
            const tempUserScriptData = [];
            for (const key of userScriptKeys) {
                const scriptData = await chrome.storage.local.get(key) as { [key: string]: UserScriptPersist }
                const newScript = scriptData[key]
                newScript && tempUserScriptData.push(newScript)
            }
            return tempUserScriptData;
        } catch (error) {
            console.error(error);
            return [];
        }
    }
    static async listUserScripts(): Promise<UserScriptPersist[]> {
        try {
            const localStorageScriptList = await UserScriptManager.listStorageScripts();
            // 使用chrome的脚本启用状态覆盖持久化写入的脚本状态 避免又出现矛盾
            const activatedScripts = await UserScriptManager.listActivatedUserScripts();
            return localStorageScriptList.map(script => {
                const scriptInfo: UserScriptPersist = {
                    ...script,
                    enabled: activatedScripts.includes(script.id)
                }
                return scriptInfo;
            })
        } catch (error) {
            console.error(error);
            return [];
        }
    }
    static async getInstalledScriptData(scriptId: string): Promise<UserScriptPersist | null> {
        const allScriptsList = await UserScriptManager.listStorageScripts();
        return allScriptsList.find(script => script.id === scriptId) || null;
    }
    static async listActivatedUserScripts(): Promise<string[]> {
        try {
            const activatedScripts = await chrome.userScripts.getScripts()
            return activatedScripts.map((s) => s.id);
        } catch (error) {
            console.error(error);
            return [];
        }
    }
    static async enableUserScript(scriptId: string): Promise<void> {
        // 检查是否未启用
        const activatedScripts = await UserScriptManager.listActivatedUserScripts();
        if (activatedScripts.includes(scriptId)) {
            return;
        }
        const allScriptsList = await UserScriptManager.listUserScripts();
        const currentScript = allScriptsList.find(script => script.id === scriptId);
        if (!currentScript) {
            console.warn("Failed to get saved user script!");
            return;
        }
        await chrome.userScripts.register([
            {
                id: currentScript.id,
                world: "MAIN",
                js: [{ code: currentScript.code }],
                runAt: "document_start",
                matches: currentScript.scope
            }
        ]);
        // 更新本地存储状态
        await chrome.storage.local.set({
            [`userScript:${currentScript.id}`]: {
                ...currentScript,
                enabled: true
            }
        });
    }
    static async disableUserScript(scriptId: string): Promise<void> {
        // 检查是否已启用
        const activatedScripts = await UserScriptManager.listActivatedUserScripts();
        if (!activatedScripts.includes(scriptId)) {
            return;
        }
        const allScriptsList = await UserScriptManager.listUserScripts();
        const currentScript = allScriptsList.find(script => script.id === scriptId);
        if (!currentScript) {
            console.warn("Failed to get saved user script!");
            return;
        }
        await chrome.userScripts.unregister({ ids: [scriptId] });
        await chrome.storage.local.set({
            [`userScript:${currentScript.id}`]: {
                ...currentScript,
                enabled: false
            }
        });
    }
    static async deleteUserScript(scriptId: string): Promise<void> {
        // 如果目标脚本已启用则先注销
        const activatedScripts = await UserScriptManager.listActivatedUserScripts();
        if (activatedScripts.includes(scriptId)) {
            await chrome.userScripts.unregister({ ids: [scriptId] });
        }
        // 删除脚本
        await chrome.storage.local.remove(`userScript:${scriptId}`);
    }
    static async isRegistered(scriptId: string): Promise<boolean> {
        const activatedScripts = await UserScriptManager.listActivatedUserScripts();
        return activatedScripts.includes(scriptId);
    }
    static async isInstalled(scriptId: string): Promise<boolean> {
        const allScriptsList = await UserScriptManager.listStorageScripts();
        return allScriptsList.some(script => script.id === scriptId);
    }
    static async parseRawUserScriptCode(code: string) {
        return parseRawUserScript(code);
    }
    static async installUserScript(rawCode: string, metadata: UserScriptMetadata, isUpdate: boolean) {
        const wrappedCode = wrapperUserScript(rawCode);
        const userScriptsPersist = await UserScriptManager.listStorageScripts();
        // 已安装 未启用 只更新持久化的代码
        if (isUpdate && !await UserScriptManager.isRegistered(metadata.id)) {
            chrome.storage.managed
            await chrome.storage.local.set({
                [`userScript:${metadata.id}`]: {
                    ...metadata,
                    code: wrappedCode,
                    enabled: false
                }
            })
            return
        }
        await chrome.userScripts[isUpdate ? "update" : "register"]([
            {
                id: metadata.id,
                matches: metadata.scope,
                js: [{ code: wrappedCode }],
                world: "MAIN",
                runAt: "document_start",
                allFrames: metadata.allFrames ?? false
            }
        ]);
        await chrome.storage.local.set({
            [`userScript:${metadata.id}`]: {
                ...metadata,
                code: wrappedCode,
                enabled: true
            }
        })
    }
}
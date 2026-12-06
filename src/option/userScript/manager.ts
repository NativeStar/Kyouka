import type { UserScriptMetadata, UserScriptPersist } from "../../types"
import { parseRawUserScript } from "./parser"
import { wrapperUserScript } from "./wrapper";
// TODO 重做UserScript持久化
// TODO 尝试移除存储限制?
export class UserScriptManager {
    static async isChromeUserScriptEnabled() {
        try {
            await chrome.userScripts.getScripts();
            return true;
        } catch (error) {
            return false;
        }
    }
    static async listUserScripts(): Promise<UserScriptPersist[]> {
        try {
            const rawScriptList = await chrome.storage.local.get(["userScripts"]);
            if (!rawScriptList.userScripts) {
                return [];
            }
            // 使用正在的chrome状态覆盖持久化写入的脚本状态 避免又出现冲突
            const scriptList = rawScriptList.userScripts as UserScriptPersist[];
            const activatedScripts = await UserScriptManager.listActivatedUserScripts();
            return scriptList.map(script => {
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
        const rawScriptList = await chrome.storage.local.get(["userScripts"]);
        if (!rawScriptList.userScripts) {
            console.warn("Failed to get saved user script list!");
            return;
        }
        const scriptList = rawScriptList.userScripts as UserScriptPersist[];
        const currentScript = scriptList.find(script => script.id === scriptId);
        if (!currentScript) {
            console.warn("Failed to get saved user script!");
            return;
        }
        await chrome.userScripts.register([
            {
                id: currentScript.id,
                world: "MAIN",
                js: [{ code: currentScript.code }],
                runAt: "document_end",
                matches: currentScript.scope
            }
        ])
    }
    static async disableUserScript(scriptId: string): Promise<void> {
        // 检查是否已启用
        const activatedScripts = await UserScriptManager.listActivatedUserScripts();
        if (!activatedScripts.includes(scriptId)) {
            return;
        }
        await chrome.userScripts.unregister({ ids: [scriptId] });
    }
    static async deleteUserScript(scriptId: string): Promise<void> {
        // 检查是否已启用
        const activatedScripts = await UserScriptManager.listActivatedUserScripts();
        if (activatedScripts.includes(scriptId)) {
            await chrome.userScripts.unregister({ ids: [scriptId] });
        }
        // 删除脚本
        const rawScriptList = await chrome.storage.local.get(["userScripts"]);
        if (rawScriptList.userScripts) {
            const updatedScriptList = (rawScriptList.userScripts as UserScriptPersist[]).filter((s: UserScriptPersist) => s.id !== scriptId);
            await chrome.storage.local.set({ userScripts: updatedScriptList });
        }
    }
    static async isRegistered(scriptId: string): Promise<boolean> {
        const activatedScripts = await UserScriptManager.listActivatedUserScripts();
        return activatedScripts.includes(scriptId);
    }
    static async parseRawUserScriptCode(code: string) {
        return parseRawUserScript(code);
    }
    static async installUserScript(rawCode: string, metadata: UserScriptMetadata, isUpdate: boolean) {
        const wrappedCode = wrapperUserScript(rawCode);
        const { userScripts: userScriptsPersist = [] } = await chrome.storage.local.get("userScripts") as { userScripts: UserScriptPersist[] }
        // 已安装 未启用 只更新持久化的代码
        if (isUpdate && !await UserScriptManager.isRegistered(metadata.id)) {
            for (let i = 0; i < userScriptsPersist.length; i++) {
                if (userScriptsPersist[i]?.id === metadata.id) {
                    userScriptsPersist[i] = { ...metadata, code: wrappedCode, enabled: false }
                    break
                }
            }
            await chrome.storage.local.set({ userScripts: userScriptsPersist })
            return
        }
        await chrome.userScripts[isUpdate ? "update" : "register"]([
            {
                id: metadata.id,
                matches: metadata.scope,
                js: [{ code: wrappedCode }],
                world: "MAIN",
                runAt: "document_end"
            }
        ]);
        if (!isUpdate) {
            userScriptsPersist.push({ ...metadata, code: wrappedCode, enabled: true })
            await chrome.storage.local.set({ userScripts: userScriptsPersist })
        } else {
            for (let i = 0; i < userScriptsPersist.length; i++) {
                if (userScriptsPersist[i]?.id === metadata.id) {
                    userScriptsPersist[i] = { ...metadata, code: wrappedCode, enabled: true }
                    break
                }
            }
        }
        await chrome.storage.local.set({ userScripts: userScriptsPersist })
    }
}
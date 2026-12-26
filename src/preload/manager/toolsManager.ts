import { Hooker } from "js-hooker";
import { type PreHookOption, type ExtensionConfig } from "../../types";
import { AbstractTool } from "../classes/abstractTool";
import { BlockClipboardWrite } from "../tools/blockClipboardWrite";
import { BlockConsoleOutput } from "../tools/blockConsoleOutput";
import { BlockError } from "../tools/blockError";
import { BlockStringCodeExecute } from "../tools/blockStringCodeExecute";
import { ConsoleDetectBypass } from "../tools/consoleDetectBypass";
import { PrintLogStack } from "../tools/printLogStack";
import { StringDetectBypass } from "../tools/stringDetectBypass";
import { AllowContextMenu } from "../tools/allowContextMenu";
import { DisableCacheApi } from "../tools/disableCacheApi";
import { BlockServiceWorker } from "../tools/blockServiceWorker";
import { BlockStorageOperation } from "../tools/blockStorageOperation";
import { ChangeLanguageLocation } from "../tools/changeLanguageLocation";
import { isRunningInWorker } from "../util";
import { MockLocation } from "../tools/mockLocation";
import { EnchantConsoleDetectBypass } from "../tools/enchantConsoleDetectBypass";
export class ToolManager {
    private toolsConfigList = {
        bypassConsoleDetect: new ConsoleDetectBypass(),
        blockClipboardWrite: new BlockClipboardWrite(),
        blockConsole: new BlockConsoleOutput(),
        blockError: new BlockError(),
        blockStringCodeExecute: new BlockStringCodeExecute(),
        stringDetectBypass: new StringDetectBypass(),
        printStackInLogs: new PrintLogStack(),
        allowContextMenu: new AllowContextMenu(),
        disableCacheApi: new DisableCacheApi(),
        blockServiceWorker: new BlockServiceWorker(),
        blockStorageOperation: new BlockStorageOperation(),
        changeLanguageLocation: new ChangeLanguageLocation(),
        mockLocation: new MockLocation(),
        enchantConsoleDetectBypass: new EnchantConsoleDetectBypass(),
    } as const;
    private preHooksMethodList: PreHookOption[];
    private hooker: Hooker;
    private runningInWorker = false;
    constructor(hooker: Hooker) {
        this.hooker = hooker;
        this.runningInWorker = isRunningInWorker();
        const isInIframe = globalThis.self !== globalThis.top
        const tools: AbstractTool[] = Object.values(this.toolsConfigList);
        this.preHooksMethodList = tools.flatMap(toolInstance => {
            if (!toolInstance.isSupportWorker && this.runningInWorker) return [];
            if (!toolInstance.isSupportIframe && isInIframe) return [];
            return toolInstance.preHookMethodList;
        });
        //preHook
        //避免重复hook
        const hookedIds = new Set<string>();
        for (const preHookOption of this.preHooksMethodList) {
            if (hookedIds.has(preHookOption.id)) continue;
            //TODO 实现其他类型hook
            if (preHookOption.useAsyncHook) {
                this.hooker.hookAsyncMethod(preHookOption.parent, preHookOption.methodName, { id: preHookOption.id })
            } else {
                this.hooker.hookMethod(preHookOption.parent, preHookOption.methodName, { id: preHookOption.id })
            }
            hookedIds.add(preHookOption.id);
        }
        //执行自定义preload
        for (const toolInstance of tools) {
            toolInstance.onPreload();
        }
    }
    initWithConfig(config: ExtensionConfig) {
        const toolKeys = Object.keys(this.toolsConfigList) as (keyof typeof this.toolsConfigList)[];
        const isInIframe = globalThis.self !== globalThis.top
        for (const key of toolKeys) {
            //目前只有这个不是bool 暂时应付下
            if (key === "changeLanguageLocation") {
                config[key] !== "unset" && this.toolsConfigList[key].onMount(config, this.hooker);
                continue
            }
            const toolInstance = this.toolsConfigList[key];
            if (isInIframe && !toolInstance.isSupportIframe) continue
            // 初始化工具
            if (config[key]) {
                // this.toolsConfigList[key].onMount(config as never, this.hooker);
                if (!toolInstance.isSupportWorker && this.runningInWorker) continue
                toolInstance.onMount(config as never, this.hooker);
            } else {
                if (!toolInstance.isSupportWorker && this.runningInWorker) continue
                toolInstance.onUnmount();
            }
        }
        //释放占位hook
        for (const preHookInstance of this.preHooksMethodList) {
            this.hooker.unhook(preHookInstance.type, preHookInstance.parent, preHookInstance.methodName, preHookInstance.id, true);
        }
    }
}
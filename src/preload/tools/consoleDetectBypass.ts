import { type Hooker } from "js-hooker";
import { type ExtensionConfig, type PreHookOption } from "../../types";
import { AbstractTool } from "../classes/abstractTool";
import { isRunningInWorker } from "../util";
import { EnchantConsoleDetectBypass } from "./enchantConsoleDetectBypass"
const isInWorker = isRunningInWorker();
let originConsoleWarn: typeof console.warn | null = null
//不移出来某些情况下会崩溃
function isSensitiveType(item: any, isEnchantBypassEnabled: boolean) {
    if (isEnchantBypassEnabled && item instanceof Error) {
        if (originConsoleWarn) {
            originConsoleWarn("Kyouka:这可能是一种罕见的控制台检测方案 该日志内含一个Error对象 一旦对象显示即触发检测 请自行决定是否查看", EnchantConsoleDetectBypass.wrapErrorMessage(item))
        }
        return true
    }
    if (isInWorker) {
        if (item instanceof Function || item instanceof RegExp || item instanceof Date || item instanceof Array) {
            return true
        }
    } else {
        if (item instanceof Function || item instanceof RegExp || item instanceof Date || item instanceof HTMLElement || item instanceof Array) {
            return true
        }
    }
    return false
}
export class ConsoleDetectBypass extends AbstractTool {
    private unmountController: AbortController = new AbortController();
    static logsBeforeMethodInvokeFunction(args: any[], abortController: AbortController, isEnchantBypassEnabled: boolean) {
        for (let i = 0; i < args.length; i++) {
            if (isSensitiveType(args[i], isEnchantBypassEnabled)) {
                args[i] = null
            }
        }
        // 全都是空了 不打印 避免刷屏
        if (args.every(item => item === null)) abortController.abort();
    }
    private checkKeyEvent(event: KeyboardEvent) {
        if (event.key === "F12") {
            event.stopPropagation();
            event.stopImmediatePropagation();
        }
    }
    onMount(config: ExtensionConfig, hooker: Hooker): void {
        hooker.hookMethod(console, "table", {
            beforeMethodInvoke(_args, abortController) {
                // 正常极少用+性能太差 直接屏蔽
                abortController.abort();
            },
        });
        hooker.hookMethod(console, "debug", {
            beforeMethodInvoke: (args, abortController) => ConsoleDetectBypass.logsBeforeMethodInvokeFunction(args, abortController, config.enchantConsoleDetectBypass)
        })
        hooker.hookMethod(console, "log", {
            beforeMethodInvoke: (args, abortController) => ConsoleDetectBypass.logsBeforeMethodInvokeFunction(args, abortController, config.enchantConsoleDetectBypass)
        });
        hooker.hookMethod(console, "info", {
            beforeMethodInvoke: (args, abortController) => ConsoleDetectBypass.logsBeforeMethodInvokeFunction(args, abortController, config.enchantConsoleDetectBypass)
        });
        hooker.hookMethod(console, "warn", {
            beforeMethodInvoke: (args, abortController) => ConsoleDetectBypass.logsBeforeMethodInvokeFunction(args, abortController, config.enchantConsoleDetectBypass)
        });
        hooker.hookMethod(console, "error", {
            beforeMethodInvoke: (args, abortController) => ConsoleDetectBypass.logsBeforeMethodInvokeFunction(args, abortController, config.enchantConsoleDetectBypass)
        });
        hooker.hookMethod(console, "dir", {
            beforeMethodInvoke(_args, abortController) {
                abortController.abort();
            },
        });
        hooker.hookMethod(console, "dirxml", {
            beforeMethodInvoke(_args, abortController) {
                abortController.abort();
            }
        });
        hooker.hookMethod(console, "clear", {
            beforeMethodInvoke(_args, abortController) {
                abortController.abort();
            }
        });
        originConsoleWarn = hooker.originReference.console.warn
    }
    onPreload(): void {
        if (!isRunningInWorker()) {
            window.addEventListener("keydown", (event) => {
                this.checkKeyEvent(event);
            }, { capture: true, signal: this.unmountController.signal });
            document.addEventListener("keydown", (event) => {
                this.checkKeyEvent(event);
            }, { capture: true, signal: this.unmountController.signal });
        }
    }
    onUnmount(): void {
        this.unmountController.abort();
    }
    override get preHookMethodList(): PreHookOption[] {
        return [
            {
                parent: console,
                methodName: "table",
                id: "pre#console.table",
                type: "method"
            },
            {
                parent: console,
                methodName: "debug",
                id: "pre#console.debug",
                type: "method"
            },
            {
                parent: console,
                methodName: "log",
                id: "pre#console.log",
                type: "method"
            },
            {
                parent: console,
                methodName: "info",
                id: "pre#console.info",
                type: "method"
            },
            {
                parent: console,
                methodName: "warn",
                id: "pre#console.warn",
                type: "method"
            },
            {
                parent: console,
                methodName: "error",
                id: "pre#console.error",
                type: "method"
            },
            {
                parent: console,
                methodName: "dir",
                id: "pre#console.dir",
                type: "method"
            },
            {
                parent: console,
                methodName: "dirxml",
                id: "pre#console.dirxml",
                type: "method"
            },
            {
                parent: console,
                methodName: "clear",
                id: "pre#console.clear",
                type: "method"
            }
        ]
    }
}